import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import type { Vendor } from "./db";

// All Claude calls happen here, server-side. The API key never reaches the browser.
const MODEL = "claude-opus-5-5";
export const MAX_QUESTIONS = 3;
export const isMock = () => process.env.MOCK_CLAUDE === "1";

let client: Anthropic | null = null;
const getClient = () => (client ??= new Anthropic());

// ---------- Schemas ----------

export const TenderDraftSchema = z.object({
  title: z.string().describe("Short, specific tender title"),
  summary: z.string().describe("2-3 sentences: what is bought and why"),
  category: z.string().describe("Main category, e.g. 'software development', 'facility management'"),
  scope: z.array(z.string()).describe("Deliverables / services in scope"),
  requirements: z.array(z.string()).describe("Must-have requirements for vendors (certifications, skills, constraints)"),
  budget_eur: z.number().nullable().describe("Total budget in EUR, null if unknown"),
  deadline: z.string().nullable().describe("Submission or delivery deadline as YYYY-MM-DD, null if unknown"),
  location: z.string().nullable().describe("Place of delivery / performance, null if unknown"),
  duration: z.string().nullable().describe("Contract duration, null if unknown"),
  evaluation_criteria: z.array(z.string()).describe("How offers will be compared, e.g. 'Price 40%'"),
});
export type TenderDraft = z.infer<typeof TenderDraftSchema>;

const QuestionSchema = z.object({
  id: z.string(),
  question: z.string().describe("One short question in plain language"),
  why: z.string().describe("One short sentence: why the answer matters for the tender"),
  options: z.array(z.string()).describe("2-4 likely answers the owner can click"),
});
export type Question = z.infer<typeof QuestionSchema>;

const AnalysisSchema = z.object({
  message: z.string().describe("Friendly 1-2 sentence summary of what you understood from the documents"),
  draft: TenderDraftSchema,
  questions: z.array(QuestionSchema).describe(`0 to ${MAX_QUESTIONS} questions, most important first`),
});
export type Analysis = z.infer<typeof AnalysisSchema>;

const FinalizeSchema = z.object({
  message: z.string().describe("1-2 sentences for the owner: what changed and who fits best"),
  tender: TenderDraftSchema,
  matches: z.array(
    z.object({
      vendor_id: z.number().int(),
      score: z.number().int().describe("Fit 0-100"),
      reason: z.string().describe("One sentence why this vendor fits or what is missing"),
    }),
  ),
});
export type Finalized = z.infer<typeof FinalizeSchema>;

// ---------- Prompts ----------

const ANALYZE_SYSTEM = `You help a tender owner turn a pile of documents into a publishable tender.
The owner is busy and does not know procurement jargon. Never mention RFI, RFP, RFQ, RFS or other procedure types.

1. Read every document. Extract a complete tender draft. Fill fields only from the documents; use null or empty lists for what is missing. Do not invent numbers.
2. Decide what is still ABSOLUTELY needed before vendors can be invited and can make a serious offer.
   Typical gaps: budget, deadline, location, a hard must-have requirement, or a contradiction between documents.
3. Ask at most ${MAX_QUESTIONS} questions. Ask fewer (even zero) if the documents already cover it. Never ask about something the documents answer.
   Each question: plain language, one topic, answerable in a few words, with 2-4 clickable likely answers.
Write in the language of the documents (English if unsure).`;

const FINALIZE_SYSTEM = `You finish a tender and pick the vendors to invite.
1. Merge the owner's answers into the draft tender. The owner's answers override the documents. Keep the tender concise.
2. Score every vendor in the pool for fit (0-100): category and capabilities match the scope, certifications match requirements,
   the budget lies within the vendor's project range, and location is plausible. Be honest: a vendor from an unrelated field scores below 30.
3. Return a match entry for every vendor whose score is 40 or higher, best first. Use only vendor ids from the pool.
Never mention RFI, RFP, RFQ or other procedure types. Write in the language of the tender.`;

// ---------- Documents ----------

export type UploadedFile = { name: string; type: string; data: Buffer };

async function toContentBlocks(files: UploadedFile[]): Promise<Anthropic.Beta.BetaContentBlockParam[]> {
  const blocks: Anthropic.Beta.BetaContentBlockParam[] = [];
  for (const f of files) {
    const lower = f.name.toLowerCase();
    if (f.type === "application/pdf" || lower.endsWith(".pdf")) {
      blocks.push({ type: "document", title: f.name, source: { type: "base64", media_type: "application/pdf", data: f.data.toString("base64") } });
    } else if (/^image\/(png|jpeg|gif|webp)$/.test(f.type)) {
      blocks.push({ type: "image", source: { type: "base64", media_type: f.type as "image/png", data: f.data.toString("base64") } });
      blocks.push({ type: "text", text: `(The image above is the file "${f.name}".)` });
    } else if (lower.endsWith(".docx")) {
      const mammoth = await import("mammoth");
      const { value } = await mammoth.extractRawText({ buffer: f.data });
      blocks.push({ type: "document", title: f.name, source: { type: "text", media_type: "text/plain", data: value || "(empty)" } });
    } else {
      // .txt, .md, .csv, .json, .eml and other text formats
      blocks.push({ type: "document", title: f.name, source: { type: "text", media_type: "text/plain", data: f.data.toString("utf8") || "(empty)" } });
    }
  }
  return blocks;
}

// ---------- Calls ----------

async function callStructured<T>(
  system: string,
  content: Anthropic.Beta.BetaContentBlockParam[],
  schema: z.ZodType<T>,
  effort: "low" | "medium" | "high",
): Promise<T> {
  const response = await getClient().beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    system,
    // If a safety classifier declines, the API retries on a fallback model inside the same call.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort, format: betaZodOutputFormat(schema) },
    messages: [{ role: "user", content }],
  });
  if (response.stop_reason === "refusal") throw new Error("Claude declined to process these documents.");
  if (response.stop_reason === "max_tokens") throw new Error("The answer was too long. Try fewer or shorter documents.");
  if (!response.parsed_output) throw new Error("Claude returned an unexpected format. Please try again.");
  return response.parsed_output as T;
}

export async function analyzeDocuments(files: UploadedFile[], note: string): Promise<Analysis> {
  if (isMock()) return mockAnalysis(files);
  const content = await toContentBlocks(files);
  content.push({
    type: "text",
    text: `Today is ${new Date().toISOString().slice(0, 10)}.\n${note ? `The owner adds: ${note}\n` : ""}Draft the tender and ask your questions.`,
  });
  const result = await callStructured(ANALYZE_SYSTEM, content, AnalysisSchema, "medium");
  result.questions = result.questions.slice(0, MAX_QUESTIONS).map((q, i) => ({ ...q, id: `q${i + 1}` }));
  return result;
}

export async function finalizeTender(
  draft: TenderDraft,
  qa: { question: string; answer: string }[],
  vendors: Vendor[],
): Promise<Finalized> {
  if (isMock()) return mockFinalize(draft, qa, vendors);
  const pool = vendors.map((v) => ({
    id: v.id, name: v.name, location: `${v.city}, ${v.country}`, categories: v.categories, capabilities: v.capabilities,
    certifications: v.certifications, employees: v.employees, project_range_eur: [v.min_project_eur, v.max_project_eur],
  }));
  const text = [
    `<draft_tender>\n${JSON.stringify(draft, null, 2)}\n</draft_tender>`,
    `<owner_answers>\n${qa.map((x) => `Q: ${x.question}\nA: ${x.answer || "(skipped)"}`).join("\n\n") || "(none)"}\n</owner_answers>`,
    `<vendor_pool>\n${JSON.stringify(pool, null, 2)}\n</vendor_pool>`,
  ].join("\n\n");
  const result = await callStructured(FINALIZE_SYSTEM, [{ type: "text", text }], FinalizeSchema, "medium");
  const ids = new Set(vendors.map((v) => v.id));
  const seen = new Set<number>();
  result.matches = result.matches
    .filter((m) => ids.has(m.vendor_id) && !seen.has(m.vendor_id) && seen.add(m.vendor_id))
    .map((m) => ({ ...m, score: Math.max(0, Math.min(100, Math.round(m.score))) }))
    .sort((a, b) => b.score - a.score);
  return result;
}

// ---------- Mock mode (MOCK_CLAUDE=1): offline UI testing only, clearly flagged in the UI ----------

function mockAnalysis(files: UploadedFile[]): Analysis {
  return {
    message: `[Mock] I read ${files.length} document(s): you want a new citizen service portal for the city.`,
    draft: {
      title: "Citizen service portal for the City of Freising",
      summary: "The city needs a web portal where citizens can book appointments and submit forms online.",
      category: "software development",
      scope: ["Web portal with appointment booking", "Online forms with upload", "Hosting and operation for 3 years"],
      requirements: ["Hosting in Germany", "Accessibility (BITV 2.0)"],
      budget_eur: null,
      deadline: null,
      location: "Freising, Germany",
      duration: "3 years",
      evaluation_criteria: ["Price 40%", "Quality of concept 40%", "References 20%"],
    },
    questions: [
      { id: "q1", question: "What is your budget for this?", why: "Vendors size their offer to it.", options: ["< 100k EUR", "100-300k EUR", "300k-1M EUR"] },
      { id: "q2", question: "When must the portal go live?", why: "Sets the delivery deadline.", options: ["Q2 2027", "Q4 2027", "Flexible"] },
      { id: "q3", question: "Is ISO 27001 certification a must for the vendor?", why: "Filters vendors who can handle citizen data.", options: ["Yes, mandatory", "Nice to have", "No"] },
    ],
  };
}

function mockFinalize(draft: TenderDraft, qa: { question: string; answer: string }[], vendors: Vendor[]): Finalized {
  const scored = vendors
    .map((v) => {
      const hit = v.categories.some((c) => draft.category.includes(c) || c.includes(draft.category));
      const cloud = v.categories.includes("cloud hosting");
      const score = hit ? 88 : cloud ? 71 : v.categories.includes("cybersecurity") ? 52 : 15;
      return { vendor_id: v.id, score, reason: `[Mock] ${hit ? "Builds exactly this kind of portal." : cloud ? "Could host and operate the portal." : "Partial fit."}` };
    })
    .filter((m) => m.score >= 40)
    .sort((a, b) => b.score - a.score);
  return {
    message: "[Mock] I added your answers and found matching vendors.",
    tender: { ...draft, requirements: [...draft.requirements, ...qa.filter((x) => x.answer).map((x) => `${x.question} → ${x.answer}`)] },
    matches: scored,
  };
}
