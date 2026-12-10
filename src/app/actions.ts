"use server";

import { randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  checkCredentials, createSetupToken, endSession, findSetup, hashSecret, homeOf, requireUser, startSession,
} from "@/lib/auth";
import { db, inTransaction, now } from "@/lib/db";
import { fieldsForStage, isRequired, parseInput, writeFields, type FieldConfig, type FieldValue } from "@/lib/fields";
import { NDA_VERSION } from "@/lib/seed";
import { canEdit, getTender, participation, questions, type Question } from "@/lib/tenders";

/**
 * Server actions without Claude. Every action checks the signed-in user and the access to the tender itself,
 * because actions can be called directly by POST (Next.js data security guide).
 */
export type FormState = { error?: string; ok?: string; link?: string } | undefined;

const str = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

// ---------- Accounts ----------

export async function signIn(_prev: FormState, form: FormData): Promise<FormState> {
  const result = checkCredentials(str(form, "email"), str(form, "password"));
  if (!result.ok) return { error: result.error };
  await startSession(result.user.user_id);
  redirect(homeOf(result.user.role));
}

export async function signOut() {
  await endSession();
  redirect("/sign-in");
}

export async function setPassword(_prev: FormState, form: FormData): Promise<FormState> {
  const setup = findSetup(str(form, "token"));
  if (!setup) return { error: "This link is invalid, already used or expired. Ask the tender owner for a new one." };
  const password = str(form, "password");
  if (password.length < 10) return { error: "Please use at least 10 characters." };
  if (password !== str(form, "confirm")) return { error: "The two passwords differ." };
  const database = db();
  inTransaction(database, () => {
    database.prepare("UPDATE user SET password_hash = ?, failed_login_count = 0, locked_until = NULL WHERE user_id = ?").run(hashSecret(password), setup.user_id);
    database.prepare("UPDATE password_setup SET used_at = ? WHERE setup_id = ?").run(now(), setup.setup_id);
  });
  await startSession(setup.user_id);
  redirect("/vendor");
}

// ---------- Tender owner: tender form ----------

async function ownerOf(rfxId: string) {
  const user = await requireUser("TENDER_OWNER");
  const rfx = getTender(user, rfxId);
  if (!canEdit(user, rfx)) throw new Error("Only the tender owner can change this tender.");
  return { user, rfx };
}

export async function saveFields(rfxId: string, stageType: string, _prev: FormState, form: FormData): Promise<FormState> {
  await ownerOf(rfxId);
  const values = new Map<FieldConfig, FieldValue>();
  const errors: string[] = [];
  for (const field of fieldsForStage(stageType)) {
    const parsed = parseInput(field, form.get(field.field_name));
    if ("error" in parsed) errors.push(parsed.error);
    else if (parsed.value === null && isRequired(field, stageType)) errors.push(`${field.label} is required in ${stageType}.`);
    else values.set(field, parsed.value);
  }
  if (errors.length) return { error: errors.join(" ") };
  writeFields(rfxId, values);
  revalidatePath(`/owner/tenders/${rfxId}`);
  return { ok: "Saved." };
}

export async function saveDescription(rfxId: string, form: FormData) {
  await ownerOf(rfxId);
  db().prepare("UPDATE rfx SET project_description = ? WHERE rfx_id = ?").run(str(form, "project_description"), rfxId);
  revalidatePath(`/owner/tenders/${rfxId}`);
}

export async function saveStage(rfxId: string, stageId: number, form: FormData) {
  await ownerOf(rfxId);
  const status = str(form, "status");
  if (!["DRAFT", "OPEN", "CLOSED"].includes(status)) throw new Error("Invalid status");
  const deadline = str(form, "deadline") || null;
  db()
    .prepare("UPDATE rfx_stage SET status = ?, deadline = ?, enabled = ? WHERE stage_id = ? AND rfx_id = ?")
    .run(status, deadline, form.get("enabled") === "on" ? 1 : 0, stageId, rfxId);
  if (form.get("current") === "on") db().prepare("UPDATE rfx SET current_stage_id = ? WHERE rfx_id = ?").run(stageId, rfxId);
  revalidatePath(`/owner/tenders/${rfxId}`);
}

export async function addQuestion(rfxId: string, stageId: number, form: FormData) {
  await ownerOf(rfxId);
  const text = str(form, "question_text");
  const type = str(form, "answer_type") as Question["answer_type"];
  if (!text || !["TEXT", "NUMBER", "PRICE", "DATE", "YES_NO", "DOCUMENT"].includes(type)) return;
  const criterion = Number(str(form, "criterion_id")) || null;
  const order = questions(stageId).length + 1;
  db()
    .prepare(
      `INSERT INTO stage_question (rfx_id, stage_id, criterion_id, question_text, answer_type, acceptance_criterion, priority, source, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'MANUAL', ?)`,
    )
    .run(rfxId, stageId, criterion, text, type, str(form, "acceptance_criterion") || null, str(form, "priority") === "SHOULD" ? "SHOULD" : "MUST", order);
  revalidatePath(`/owner/tenders/${rfxId}`);
}

export async function deleteQuestion(rfxId: string, questionId: number) {
  await ownerOf(rfxId);
  const used = db().prepare("SELECT COUNT(*) AS n FROM answer WHERE question_id = ?").get(questionId) as { n: number };
  if (used.n > 0) throw new Error("This question already has answers and cannot be deleted.");
  db().prepare("DELETE FROM stage_question WHERE question_id = ? AND rfx_id = ?").run(questionId, rfxId);
  revalidatePath(`/owner/tenders/${rfxId}`);
}

export async function inviteVendor(rfxId: string, form: FormData) {
  await ownerOf(rfxId);
  const orgId = Number(str(form, "vendor_org_id"));
  const org = db().prepare("SELECT org_id FROM organization WHERE org_id = ? AND org_type = 'VENDOR'").get(orgId);
  if (!org) return;
  db().prepare("INSERT OR IGNORE INTO vendor_participation (rfx_id, vendor_org_id, status) VALUES (?, ?, 'INVITED')").run(rfxId, orgId);
  revalidatePath(`/owner/tenders/${rfxId}`);
}

// ---------- Tender owner: vendors and accounts ----------

export async function createVendor(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("TENDER_OWNER");
  const orgName = str(form, "org_name");
  const name = str(form, "contact_name");
  const email = str(form, "email").toLowerCase();
  if (!orgName || !name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Please fill in company, contact name and a valid email." };
  const database = db();
  if (database.prepare("SELECT 1 FROM user WHERE email = ?").get(email)) return { error: "A user with this email already exists." };
  const token = inTransaction(database, () => {
    const org = database
      .prepare("INSERT INTO organization (name, org_type, created_by_user_id, created_at) VALUES (?, 'VENDOR', ?, ?)")
      .run(orgName, user.user_id, now());
    const created = database
      .prepare("INSERT INTO user (org_id, role, name, email, created_by_user_id) VALUES (?, 'VENDOR', ?, ?, ?)")
      .run(Number(org.lastInsertRowid), name, email, user.user_id);
    return createSetupToken(Number(created.lastInsertRowid));
  });
  revalidatePath("/owner/vendors");
  return { ok: `${orgName} created. Send this one-time link to ${name}; it is shown only once and valid for 7 days.`, link: `/set-password/${token}` };
}

export async function newSetupLink(_prev: FormState, form: FormData): Promise<FormState> {
  await requireUser("TENDER_OWNER");
  const userId = Number(str(form, "user_id"));
  const target = db().prepare("SELECT u.name FROM user u WHERE u.user_id = ? AND u.role = 'VENDOR'").get(userId) as { name: string } | undefined;
  if (!target) return { error: "Unknown vendor user." };
  db().prepare("UPDATE password_setup SET used_at = ? WHERE user_id = ? AND used_at IS NULL").run(now(), userId);
  return { ok: `New one-time link for ${target.name} (shown only once):`, link: `/set-password/${createSetupToken(userId)}` };
}

// ---------- Tender owner: evaluation ----------

export async function setFinalScores(rfxId: string, form: FormData) {
  const { user } = await ownerOf(rfxId);
  const database = db();
  for (const [key, raw] of form.entries()) {
    const match = /^score_(\d+)_(\d+)$/.exec(key);
    if (!match) continue;
    const [responseId, criterionId] = [Number(match[1]), Number(match[2])];
    const owned = database
      .prepare("SELECT 1 FROM vendor_response r JOIN evaluation_criterion c ON c.stage_id = r.stage_id WHERE r.response_id = ? AND c.criterion_id = ? AND r.rfx_id = ?")
      .get(responseId, criterionId, rfxId);
    if (!owned) continue;
    const text = String(raw).trim();
    const value = text === "" ? null : Math.max(0, Math.min(10, Number(text.replace(",", "."))));
    if (value !== null && !Number.isFinite(value)) continue;
    database
      .prepare(
        `INSERT INTO criterion_score (response_id, criterion_id, final_score, scored_by_user_id, scored_at) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT (response_id, criterion_id) DO UPDATE SET final_score = excluded.final_score,
           scored_by_user_id = excluded.scored_by_user_id, scored_at = excluded.scored_at`,
      )
      .run(responseId, criterionId, value, user.user_id, now());
  }
  revalidatePath(`/owner/tenders/${rfxId}/evaluation`);
}

export async function award(rfxId: string, _prev: FormState, form: FormData): Promise<FormState> {
  await ownerOf(rfxId);
  const orgId = Number(str(form, "awarded_org_id"));
  const reason = str(form, "award_reason");
  const standstill = Number(str(form, "standstill_days")) || 10;
  const ok = db().prepare("SELECT 1 FROM vendor_participation WHERE rfx_id = ? AND vendor_org_id = ?").get(rfxId, orgId);
  if (!ok) return { error: "Please pick a vendor of this tender." };
  if (reason.length < 20) return { error: "Please write the reasons for the decision (they go to all vendors)." };
  db()
    .prepare("UPDATE rfx SET awarded_org_id = ?, award_reason = ?, standstill_days = ?, awarded_at = ?, status = 'AWARDED' WHERE rfx_id = ?")
    .run(orgId, reason, standstill, now(), rfxId);
  revalidatePath(`/owner/tenders/${rfxId}/evaluation`);
  return { ok: "Awarded. Vendors would now be notified (not sent in the demo)." };
}

// ---------- Vendor ----------

async function vendorOf(rfxId: string) {
  const user = await requireUser("VENDOR");
  const p = participation(rfxId, user.org_id);
  if (!p) throw new Error("Not invited to this tender.");
  return { user, p };
}

export async function respondToInvitation(rfxId: string, accept: boolean) {
  const { user, p } = await vendorOf(rfxId);
  if (!accept) {
    db().prepare("UPDATE vendor_participation SET status = 'DECLINED', responded_by_user_id = ?, responded_at = ? WHERE participation_id = ?").run(user.user_id, now(), p.participation_id);
    revalidatePath("/vendor");
    return;
  }
  redirect(`/vendor/tenders/${rfxId}/terms`);
}

export async function acceptTerms(rfxId: string, _prev: FormState, form: FormData): Promise<FormState> {
  const { user, p } = await vendorOf(rfxId);
  if (form.get("nda") !== "on" || form.get("conflict") !== "on") return { error: "Please confirm both points to continue." };
  const database = db();
  inTransaction(database, () => {
    for (const type of ["NDA", "NO_CONFLICT_OF_INTEREST"]) {
      database
        .prepare("INSERT INTO participation_consent (participation_id, user_id, consent_type, document_version, accepted_at) VALUES (?, ?, ?, ?, ?)")
        .run(p.participation_id, user.user_id, type, NDA_VERSION, now());
    }
    database
      .prepare("UPDATE vendor_participation SET status = 'CONFIRMED', responded_by_user_id = ?, responded_at = ? WHERE participation_id = ?")
      .run(user.user_id, now(), p.participation_id);
  });
  redirect(`/vendor/tenders/${rfxId}`);
}

/** Saves the answers of the vendor's draft for a stage (creates the response on first save). */
export async function saveAnswers(rfxId: string, stageId: number, _prev: FormState, form: FormData): Promise<FormState> {
  const { user, p } = await vendorOf(rfxId);
  if (p.status !== "CONFIRMED") return { error: "Please confirm your participation first." };
  const database = db();
  const stage = database.prepare("SELECT status FROM rfx_stage WHERE stage_id = ? AND rfx_id = ?").get(stageId, rfxId) as { status: string } | undefined;
  if (stage?.status !== "OPEN") return { error: "This stage is not open for submissions." };
  const existing = database.prepare("SELECT response_id, status FROM vendor_response WHERE stage_id = ? AND vendor_org_id = ?").get(stageId, user.org_id) as
    | { response_id: number; status: string }
    | undefined;
  if (existing && existing.status !== "DRAFT") return { error: "Already submitted. Submitted answers cannot be changed." };
  const errors: string[] = [];
  inTransaction(database, () => {
    const responseId =
      existing?.response_id ??
      Number(database.prepare("INSERT INTO vendor_response (rfx_id, stage_id, vendor_org_id, status) VALUES (?, ?, ?, 'DRAFT')").run(rfxId, stageId, user.org_id).lastInsertRowid);
    for (const q of questions(stageId)) {
      const raw = str(form, `q_${q.question_id}`);
      let text: string | null = null, num: number | null = null, date: string | null = null, docId: number | null = null;
      if (raw !== "") {
        if (q.answer_type === "NUMBER" || q.answer_type === "PRICE") {
          num = Number(raw.replace(/\s/g, "").replace(",", "."));
          if (!Number.isFinite(num)) { errors.push(`"${q.question_text}": please enter a number.`); continue; }
        } else if (q.answer_type === "DATE") date = raw;
        else if (q.answer_type === "DOCUMENT") {
          docId = Number(raw);
          const own = database.prepare("SELECT 1 FROM vendor_document WHERE document_id = ? AND org_id = ?").get(docId, user.org_id);
          if (!own) { errors.push(`"${q.question_text}": unknown document.`); continue; }
        } else text = raw;
      }
      database
        .prepare(
          `INSERT INTO answer (response_id, question_id, answer_text, answer_number, answer_date, document_id, answered_at) VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT (response_id, question_id) DO UPDATE SET answer_text = excluded.answer_text, answer_number = excluded.answer_number,
             answer_date = excluded.answer_date, document_id = excluded.document_id, answered_at = excluded.answered_at`,
        )
        .run(responseId, q.question_id, text, num, date, docId, now());
    }
    database.prepare("DELETE FROM response_attachment WHERE response_id = ?").run(responseId);
    for (const id of form.getAll("attach").map(Number)) {
      const own = database.prepare("SELECT 1 FROM vendor_document WHERE document_id = ? AND org_id = ?").get(id, user.org_id);
      if (own) database.prepare("INSERT OR IGNORE INTO response_attachment (response_id, document_id, attached_at) VALUES (?, ?, ?)").run(responseId, id, now());
    }
  });
  revalidatePath(`/vendor/tenders/${rfxId}`);
  return errors.length ? { error: errors.join(" ") } : { ok: `Draft saved at ${new Date().toLocaleTimeString("en-GB")}.` };
}

const UPLOAD_DIR = path.join(process.cwd(), "data", "uploads");
const MAX_UPLOAD = 10 * 1024 * 1024;

export async function uploadDocument(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("VENDOR");
  const file = form.get("file");
  const title = str(form, "title");
  const type = str(form, "doc_type");
  if (!(file instanceof File) || file.size === 0) return { error: "Please choose a file." };
  if (file.size > MAX_UPLOAD) return { error: "The file is larger than 10 MB." };
  if (!["OFFER", "CERTIFICATE", "APPROVAL", "SUPPORTING_DOC"].includes(type)) return { error: "Please pick a document type." };
  const data = Buffer.from(await file.arrayBuffer());
  mkdirSync(UPLOAD_DIR, { recursive: true });
  const stored = path.join(UPLOAD_DIR, `${randomBytes(8).toString("hex")}-${file.name.replace(/[^A-Za-z0-9._-]+/g, "_")}`);
  writeFileSync(stored, data);
  const isText = file.type.startsWith("text/") || /\.(txt|md|csv)$/i.test(file.name);
  db()
    .prepare(
      `INSERT INTO vendor_document (org_id, doc_type, title, file_name, file_path, mime_type, extracted_text, valid_until, uploaded_by_user_id, uploaded_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(user.org_id, type, title || file.name, file.name, stored, file.type || "application/octet-stream",
      isText ? data.toString("utf8").slice(0, 200_000) : null, str(form, "valid_until") || null, user.user_id, now());
  revalidatePath("/vendor/library");
  return { ok: `${title || file.name} uploaded.` };
}
