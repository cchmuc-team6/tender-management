import { readFileSync } from "node:fs";
import type Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { MODEL, parseClaude } from "./claude";
import { db, inTransaction, now } from "./db";
import { allFields, formatValue, parseInput, readField, writeFields, type FieldConfig, type FieldValue } from "./fields";
import { answers, attachments, criteria, questions, type Rfx, type Stage } from "./tenders";

/**
 * The two places where the product calls Claude at runtime (DECISIONS.md D8):
 * 1. draftTender: fill the RFx, evaluation criteria and questions per stage from a project description.
 * 2. assessResponse: check every answer of a submitted vendor response against its acceptance criterion and
 *    propose a score per evaluation criterion. The Tender Owner confirms the scores (A2).
 * Both return { ok: false, response } with a ready JSON error when Claude is not reachable.
 */

const STAGE_TYPES = ["RFI", "RFS", "RFP", "RFQ"] as const;
const ANSWER_TYPES = ["TEXT", "NUMBER", "PRICE", "DATE", "YES_NO", "DOCUMENT"] as const;

const Draft = z.object({
  fields: z
    .array(z.object({ field_name: z.string(), value: z.string().describe("Value as text; numbers without unit, dates as YYYY-MM-DD, booleans as true/false") }))
    .describe("Values for the listed form fields that the description supports; leave out fields you cannot fill"),
  stages: z.array(z.enum(STAGE_TYPES)).describe("Stages this tender should use, in order"),
  criteria: z
    .array(z.object({ stage_type: z.enum(STAGE_TYPES), name: z.string(), weight: z.number().describe("Percent; weights of one stage add up to 100") }))
    .describe("Evaluation criteria per stage that is evaluated (usually RFP and RFQ)"),
  questions: z
    .array(
      z.object({
        stage_type: z.enum(STAGE_TYPES),
        question_text: z.string(),
        answer_type: z.enum(ANSWER_TYPES),
        acceptance_criterion: z.string().nullable().describe("Measurable condition the answer must meet; null for open RFI questions"),
        priority: z.enum(["MUST", "SHOULD"]),
        criterion_name: z.string().nullable().describe("Name of the evaluation criterion of the same stage this question feeds, or null"),
      }),
    )
    .describe("3 to 7 questions to vendors per used stage"),
});

export type DraftInput = { title: string; clientOrgId: number; ownerUserId: number; description: string; files: { name: string; mime: string; data: Buffer }[] };

/** Creates a new tender filled by Claude. Returns the new rfx_id. */
export async function draftTender(input: DraftInput): Promise<{ ok: true; rfxId: string } | { ok: false; response: Response }> {
  const fields = allFields().filter((f) => f.field_name !== "title");
  const fieldList = fields
    .map((f) => `- ${f.field_name} (${f.label}; ${f.field_type}${f.unit ? `, unit ${f.unit}` : ""}${f.options ? `, one of ${f.options}` : ""}; group ${f.field_group})`)
    .join("\n");
  const content: Anthropic.Beta.BetaContentBlockParam[] = [
    {
      type: "text",
      text:
        `Tender title: ${input.title}\nToday: ${now().slice(0, 10)}\n\nProject description:\n${input.description || "(see attached files)"}\n\n` +
        `Form fields you can fill:\n${fieldList}`,
    },
    ...fileBlocks(input.files),
  ];
  const result = await parseClaude(
    {
      system:
        "You help a tender owner prepare a procurement (tender) in a portal. From the project description, fill the form " +
        "fields, choose the stages (RFI = market survey without prices, RFS = fix the specification, RFP = binding proposal " +
        "evaluated on several criteria, RFQ = price quote for a fully specified scope), define weighted evaluation criteria " +
        "and write clear questions to vendors per stage. Acceptance criteria must be measurable so that answers can be checked " +
        "later. Use only facts from the description; do not invent numbers that are not given or clearly implied.",
      output_config: { effort: "medium" },
      messages: [{ role: "user", content }],
    },
    Draft,
    { purpose: "draft-tender" },
  );
  if (!result.ok) return result;
  const draft = result.data;

  const database = db();
  const rfxId = nextRfxId();
  inTransaction(database, () => {
    database
      .prepare(
        `INSERT INTO rfx (rfx_id, title, client_org_id, owner_user_id, status, project_description, created_at, ai_filled_at)
         VALUES (?, ?, ?, ?, 'ACTIVE', ?, ?, ?)`,
      )
      .run(rfxId, input.title, input.clientOrgId, input.ownerUserId, input.description || input.files.map((f) => f.name).join(", "), now(), now());
    const values = new Map<FieldConfig, FieldValue>();
    for (const { field_name, value } of draft.fields) {
      const field = fields.find((f) => f.field_name === field_name);
      if (!field) continue;
      const parsed = parseInput(field, field.field_type === "BOOL" ? (value === "true" ? "on" : "") : value);
      if ("value" in parsed) values.set(field, parsed.value);
    }
    writeFields(rfxId, values);

    const used = STAGE_TYPES.filter((s) => draft.stages.includes(s));
    const stageIds = new Map<string, number>();
    (used.length ? used : STAGE_TYPES).forEach((type, i) => {
      const info = database
        .prepare("INSERT INTO rfx_stage (rfx_id, stage_type, sequence, enabled, status) VALUES (?, ?, ?, 1, 'DRAFT')")
        .run(rfxId, type, i + 1);
      stageIds.set(type, Number(info.lastInsertRowid));
    });
    database.prepare("UPDATE rfx SET current_stage_id = ? WHERE rfx_id = ?").run([...stageIds.values()][0], rfxId);

    const criterionIds = new Map<string, number>();
    draft.criteria.forEach((c, i) => {
      const stageId = stageIds.get(c.stage_type);
      if (!stageId) return;
      const info = database
        .prepare("INSERT INTO evaluation_criterion (rfx_id, stage_id, name, weight, sort_order) VALUES (?, ?, ?, ?, ?)")
        .run(rfxId, stageId, c.name, c.weight, i + 1);
      criterionIds.set(`${c.stage_type}:${c.name}`, Number(info.lastInsertRowid));
    });
    draft.questions.forEach((q, i) => {
      const stageId = stageIds.get(q.stage_type);
      if (!stageId) return;
      database
        .prepare(
          `INSERT INTO stage_question (rfx_id, stage_id, criterion_id, question_text, answer_type, acceptance_criterion, priority, source, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'AI', ?)`,
        )
        .run(rfxId, stageId, criterionIds.get(`${q.stage_type}:${q.criterion_name}`) ?? null, q.question_text, q.answer_type,
          q.acceptance_criterion, q.priority, i + 1);
    });
  });
  return { ok: true, rfxId };
}

function nextRfxId(): string {
  const year = new Date().getFullYear();
  const rows = db().prepare("SELECT rfx_id FROM rfx WHERE rfx_id LIKE ?").all(`RFX-${year}-%`) as { rfx_id: string }[];
  const max = rows.reduce((m, r) => Math.max(m, Number(r.rfx_id.split("-")[2]) || 0), 0);
  return `RFX-${year}-${String(max + 1).padStart(3, "0")}`;
}

const Assessment = z.object({
  answers: z.array(
    z.object({
      question_id: z.number().int(),
      result: z.enum(["MET", "PARTIAL", "NOT_MET", "UNCLEAR"]),
      rationale: z.string().describe("One or two sentences, factual"),
      evidence_quote: z.string().nullable().describe("Short quote from the answer or an attached document that supports the result"),
    }),
  ),
  criteria: z.array(
    z.object({
      criterion_id: z.number().int(),
      score: z.number().describe("0 to 10"),
      rationale: z.string(),
    }),
  ),
  summary: z.string().describe("Two or three sentences for the tender owner: strengths, gaps, risks such as expiring certificates"),
});

/** Claude checks a submitted response; stores assessments and proposed scores. */
export async function assessResponse(responseId: number): Promise<{ ok: true } | { ok: false; response: Response }> {
  const database = db();
  const resp = database
    .prepare(
      `SELECT r.*, o.name AS vendor_name FROM vendor_response r JOIN organization o ON o.org_id = r.vendor_org_id WHERE r.response_id = ?`,
    )
    .get(responseId) as { rfx_id: string; stage_id: number; vendor_name: string } | undefined;
  if (!resp) return { ok: false, response: Response.json({ error: "Response not found." }, { status: 404 }) };
  const rfx = database.prepare("SELECT * FROM rfx WHERE rfx_id = ?").get(resp.rfx_id) as Rfx;
  const stage = database.prepare("SELECT * FROM rfx_stage WHERE stage_id = ?").get(resp.stage_id) as Stage;
  const qs = questions(stage.stage_id);
  const crit = criteria(stage.stage_id);
  const ans = answers(responseId);
  const docs = attachments(responseId);

  const facts = allFields()
    .map((f) => [f, readField(rfx, f)] as const)
    .filter(([, v]) => v !== null && v !== "")
    .map(([f, v]) => `- ${f.label}: ${formatValue(f, v)}`)
    .join("\n");
  const qa = qs
    .map((q) => {
      const a = ans.find((x) => x.question_id === q.question_id);
      const value = !a
        ? "(no answer)"
        : a.document_title ?? a.answer_text ?? (a.answer_number != null ? String(a.answer_number) : a.answer_date ?? "(empty)");
      return `Question ${q.question_id} [${q.answer_type}${q.criterion_id ? `, criterion ${q.criterion_id}` : ""}]: ${q.question_text}\n` +
        `  Acceptance criterion: ${q.acceptance_criterion ?? "none"}\n  Answer: ${value}`;
    })
    .join("\n");
  const critText = crit.map((c) => `- Criterion ${c.criterion_id}: ${c.name} (${c.weight} %)`).join("\n") || "(none)";
  const docText = docs
    .map((d) => {
      const row = database.prepare("SELECT extracted_text FROM vendor_document WHERE document_id = ?").get(d.document_id) as { extracted_text: string | null };
      return `### ${d.title} (${d.doc_type}, valid until ${d.valid_until ?? "no expiry"})\n${row.extracted_text ?? "(binary file, attached below if PDF)"}`;
    })
    .join("\n\n");
  const pdfs = docs.filter((d) => d.mime_type === "application/pdf");
  const content: Anthropic.Beta.BetaContentBlockParam[] = [
    {
      type: "text",
      text:
        `Tender ${rfx.rfx_id}: ${rfx.title}\nStage: ${stage.stage_type}, deadline ${stage.deadline ?? "none"}\nToday: ${now().slice(0, 10)}\n\n` +
        `Tender facts:\n${facts}\n\nEvaluation criteria:\n${critText}\n\nVendor: ${resp.vendor_name}\n\nQuestions and answers:\n${qa}\n\n` +
        `Attached documents:\n${docText || "(none)"}`,
    },
    ...pdfs.flatMap((d) => {
      const path = (database.prepare("SELECT file_path FROM vendor_document WHERE document_id = ?").get(d.document_id) as { file_path: string | null }).file_path;
      return path ? fileBlocks([{ name: d.title, mime: "application/pdf", data: readFileSync(path) }]) : [];
    }),
  ];
  const result = await parseClaude(
    {
      system:
        "You check a vendor's tender response for the tender owner. For every question, compare the answer with its acceptance " +
        "criterion and the tender facts: MET, PARTIAL, NOT_MET, or UNCLEAR when the answer or evidence is missing. Check " +
        "attached certificates for the required norms and for expiry before the planned award. Then propose a score from 0 " +
        "to 10 per evaluation criterion, based on the answers that feed it. Be factual and quote the evidence. You recommend; " +
        "the tender owner decides.",
      output_config: { effort: "medium" },
      messages: [{ role: "user", content }],
    },
    Assessment,
    { purpose: "assess-response" },
  );
  if (!result.ok) return result;
  const data = result.data;

  inTransaction(database, () => {
    const answerIds = ans.map((a) => a.answer_id);
    if (answerIds.length) {
      database.prepare(`DELETE FROM ai_assessment WHERE answer_id IN (${answerIds.map(() => "?").join(",")})`).run(...answerIds);
    }
    for (const item of data.answers) {
      const a = ans.find((x) => x.question_id === item.question_id);
      if (!a) continue;
      database
        .prepare("INSERT INTO ai_assessment (answer_id, result, rationale, evidence_quote, ai_model, created_at) VALUES (?, ?, ?, ?, ?, ?)")
        .run(a.answer_id, item.result, item.rationale, item.evidence_quote, MODEL, now());
    }
    for (const item of data.criteria) {
      if (!crit.some((c) => c.criterion_id === item.criterion_id)) continue;
      const score = Math.max(0, Math.min(10, Math.round(item.score * 10) / 10));
      database
        .prepare(
          `INSERT INTO criterion_score (response_id, criterion_id, ai_score, ai_rationale) VALUES (?, ?, ?, ?)
           ON CONFLICT (response_id, criterion_id) DO UPDATE SET ai_score = excluded.ai_score, ai_rationale = excluded.ai_rationale`,
        )
        .run(responseId, item.criterion_id, score, item.rationale);
    }
    const sc = database.prepare("SELECT criterion_id, ai_score FROM criterion_score WHERE response_id = ?").all(responseId) as { criterion_id: number; ai_score: number }[];
    const totalWeight = crit.reduce((s, c) => s + c.weight, 0);
    const total = totalWeight
      ? Math.round((crit.reduce((s, c) => s + (sc.find((x) => x.criterion_id === c.criterion_id)?.ai_score ?? 0) * c.weight, 0) / totalWeight) * 10) / 10
      : null;
    database
      .prepare("UPDATE vendor_response SET status = 'EVALUATED', ai_total_score = ?, ai_summary = ?, ai_evaluated_at = ? WHERE response_id = ?")
      .run(total, data.summary, now(), responseId);
  });
  return { ok: true };
}

/** PDFs and images go to Claude natively; text files as text. */
function fileBlocks(files: { name: string; mime: string; data: Buffer }[]): Anthropic.Beta.BetaContentBlockParam[] {
  return files.map((f) => {
    if (f.mime === "application/pdf") {
      return { type: "document", title: f.name, source: { type: "base64", media_type: "application/pdf", data: f.data.toString("base64") } };
    }
    if (/^image\/(png|jpeg|gif|webp)$/.test(f.mime)) {
      return { type: "image", source: { type: "base64", media_type: f.mime as "image/png", data: f.data.toString("base64") } };
    }
    return { type: "text", text: `File ${f.name}:\n${f.data.toString("utf8").slice(0, 200_000)}` };
  });
}

