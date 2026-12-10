import { notFound } from "next/navigation";
import type { User } from "./auth";
import type { PillKind } from "@/components/ui";
import { db } from "./db";
import { formatDate } from "./fields";

/**
 * Read access to tenders, always through the signed-in user (DECISIONS.md D9):
 * Tender Owner sees the tenders he owns, Client sees the tenders of his organization (read only),
 * Vendor sees tenders his organization takes part in, and only its own responses.
 */
export type Rfx = Record<string, unknown> & {
  rfx_id: string;
  title: string;
  client_org_id: number;
  owner_user_id: number;
  status: string;
  current_stage_id: number | null;
  project_description: string | null;
  require_nda: number;
  spec_json: string;
  awarded_org_id: number | null;
  award_reason: string | null;
  standstill_days: number | null;
  awarded_at: string | null;
  funding_status: string | null;
};
export type Stage = {
  stage_id: number;
  rfx_id: string;
  stage_type: string;
  custom_name: string | null;
  sequence: number;
  enabled: number;
  deadline: string | null;
  status: "DRAFT" | "OPEN" | "CLOSED";
};
export type Question = {
  question_id: number;
  stage_id: number;
  criterion_id: number | null;
  question_text: string;
  answer_type: "TEXT" | "NUMBER" | "PRICE" | "DATE" | "YES_NO" | "DOCUMENT";
  acceptance_criterion: string | null;
  priority: "MUST" | "SHOULD";
  source: "AI" | "MANUAL";
  sort_order: number;
};
export type Criterion = { criterion_id: number; stage_id: number; name: string; weight: number; sort_order: number };
export type Participation = {
  participation_id: number;
  vendor_org_id: number;
  vendor_name: string;
  status: "INVITED" | "CONFIRMED" | "DECLINED";
  responded_at: string | null;
};
export type Response = {
  response_id: number;
  stage_id: number;
  vendor_org_id: number;
  vendor_name: string;
  status: "DRAFT" | "SUBMITTED" | "EVALUATED";
  submitted_at: string | null;
  ai_total_score: number | null;
  ai_summary: string | null;
  ai_evaluated_at: string | null;
};
export type Answer = {
  answer_id: number;
  response_id: number;
  question_id: number;
  answer_text: string | null;
  answer_number: number | null;
  answer_date: string | null;
  document_id: number | null;
  document_title: string | null;
};
export type Assessment = { answer_id: number; result: "MET" | "PARTIAL" | "NOT_MET" | "UNCLEAR"; rationale: string; evidence_quote: string | null };
export type Score = {
  response_id: number;
  criterion_id: number;
  ai_score: number | null;
  ai_rationale: string | null;
  final_score: number | null;
  scored_at: string | null;
};
export type Doc = {
  document_id: number;
  org_id: number;
  doc_type: string;
  title: string;
  file_name: string | null;
  mime_type: string | null;
  valid_until: string | null;
  uploaded_at: string;
};

export const stageName = (s: Pick<Stage, "stage_type" | "custom_name">) =>
  s.stage_type === "CUSTOM" ? s.custom_name ?? "Custom" : s.stage_type;

export const STAGE_LABEL: Record<string, string> = {
  RFI: "Information",
  RFS: "Specification",
  RFP: "Proposal",
  RFQ: "Quotation",
  CUSTOM: "Custom stage",
};

/** Tenders the user may see. */
export function listTenders(user: User): (Rfx & { client_name: string; stage_type: string | null; deadline: string | null })[] {
  const where =
    user.role === "TENDER_OWNER"
      ? "r.owner_user_id = ?"
      : user.role === "CLIENT"
        ? "r.client_org_id = ?"
        : "r.rfx_id IN (SELECT rfx_id FROM vendor_participation WHERE vendor_org_id = ?)";
  const param = user.role === "TENDER_OWNER" ? user.user_id : user.org_id;
  return db()
    .prepare(
      `SELECT r.*, o.name AS client_name, s.stage_type, s.deadline
       FROM rfx r JOIN organization o ON o.org_id = r.client_org_id LEFT JOIN rfx_stage s ON s.stage_id = r.current_stage_id
       WHERE ${where} ORDER BY r.rfx_id`,
    )
    .all(param) as never;
}

/** One tender if the user may see it; otherwise 404 (no hint that it exists). */
export function getTender(user: User, rfxId: string): Rfx & { client_name: string; owner_name: string } {
  const rfx = db()
    .prepare(
      `SELECT r.*, o.name AS client_name, u.name AS owner_name FROM rfx r
       JOIN organization o ON o.org_id = r.client_org_id JOIN user u ON u.user_id = r.owner_user_id WHERE r.rfx_id = ?`,
    )
    .get(rfxId) as (Rfx & { client_name: string; owner_name: string }) | undefined;
  if (!rfx || !canSee(user, rfx)) notFound();
  return rfx;
}

export function canSee(user: User, rfx: Pick<Rfx, "rfx_id" | "owner_user_id" | "client_org_id">): boolean {
  if (user.role === "TENDER_OWNER") return rfx.owner_user_id === user.user_id;
  if (user.role === "CLIENT") return rfx.client_org_id === user.org_id;
  return participation(rfx.rfx_id, user.org_id) !== null;
}

/** Only the owner of a tender may change it. */
export function canEdit(user: User, rfx: Pick<Rfx, "owner_user_id">): boolean {
  return user.role === "TENDER_OWNER" && rfx.owner_user_id === user.user_id;
}

export function stages(rfxId: string, enabledOnly = false): Stage[] {
  return db()
    .prepare(`SELECT * FROM rfx_stage WHERE rfx_id = ? ${enabledOnly ? "AND enabled = 1" : ""} ORDER BY sequence`)
    .all(rfxId) as Stage[];
}

export function questions(stageId: number): Question[] {
  return db().prepare("SELECT * FROM stage_question WHERE stage_id = ? ORDER BY sort_order, question_id").all(stageId) as Question[];
}

export function criteria(stageId: number): Criterion[] {
  return db().prepare("SELECT * FROM evaluation_criterion WHERE stage_id = ? ORDER BY sort_order").all(stageId) as Criterion[];
}

export function participations(rfxId: string): Participation[] {
  return db()
    .prepare(
      `SELECT p.participation_id, p.vendor_org_id, o.name AS vendor_name, p.status, p.responded_at
       FROM vendor_participation p JOIN organization o ON o.org_id = p.vendor_org_id WHERE p.rfx_id = ? ORDER BY o.name`,
    )
    .all(rfxId) as Participation[];
}

export function participation(rfxId: string, orgId: number): Participation | null {
  return (
    (db()
      .prepare(
        `SELECT p.participation_id, p.vendor_org_id, o.name AS vendor_name, p.status, p.responded_at
         FROM vendor_participation p JOIN organization o ON o.org_id = p.vendor_org_id WHERE p.rfx_id = ? AND p.vendor_org_id = ?`,
      )
      .get(rfxId, orgId) as Participation | undefined) ?? null
  );
}

export function consents(participationId: number): { consent_type: string; accepted_at: string; user_name: string; document_version: string }[] {
  return db()
    .prepare(
      `SELECT c.consent_type, c.accepted_at, c.document_version, u.name AS user_name FROM participation_consent c
       JOIN user u ON u.user_id = c.user_id WHERE c.participation_id = ? ORDER BY c.accepted_at`,
    )
    .all(participationId) as never;
}

/** Responses of a tender; for vendors only their own. */
export function responses(user: User, rfxId: string): Response[] {
  const own = user.role === "VENDOR" ? "AND r.vendor_org_id = ?" : "";
  const params: (string | number)[] = user.role === "VENDOR" ? [rfxId, user.org_id] : [rfxId];
  return db()
    .prepare(
      `SELECT r.*, o.name AS vendor_name FROM vendor_response r JOIN organization o ON o.org_id = r.vendor_org_id
       WHERE r.rfx_id = ? ${own} ORDER BY o.name`,
    )
    .all(...params) as Response[];
}

export function answers(responseId: number): Answer[] {
  return db()
    .prepare(
      `SELECT a.*, d.title AS document_title FROM answer a LEFT JOIN vendor_document d ON d.document_id = a.document_id
       WHERE a.response_id = ?`,
    )
    .all(responseId) as Answer[];
}

export function assessments(responseId: number): Assessment[] {
  return db()
    .prepare(
      `SELECT s.answer_id, s.result, s.rationale, s.evidence_quote FROM ai_assessment s
       JOIN answer a ON a.answer_id = s.answer_id WHERE a.response_id = ?`,
    )
    .all(responseId) as Assessment[];
}

export function scores(responseId: number): Score[] {
  return db().prepare("SELECT * FROM criterion_score WHERE response_id = ?").all(responseId) as Score[];
}

export function attachments(responseId: number): Doc[] {
  return db()
    .prepare(
      `SELECT d.* FROM response_attachment a JOIN vendor_document d ON d.document_id = a.document_id
       WHERE a.response_id = ? ORDER BY d.title`,
    )
    .all(responseId) as Doc[];
}

export function library(orgId: number): Doc[] {
  return db().prepare("SELECT * FROM vendor_document WHERE org_id = ? ORDER BY doc_type, title").all(orgId) as Doc[];
}

/** Weighted total (0-10) from final scores, falling back to Claude's proposal. */
export function weightedTotal(crit: Criterion[], sc: Score[]): number | null {
  const totalWeight = crit.reduce((s, c) => s + c.weight, 0);
  if (!totalWeight) return null;
  let sum = 0;
  for (const c of crit) {
    const s = sc.find((x) => x.criterion_id === c.criterion_id);
    const value = s?.final_score ?? s?.ai_score;
    if (value == null) return null;
    sum += value * c.weight;
  }
  return Math.round((sum / totalWeight) * 10) / 10;
}

/** Validity of a vendor document for display: expired, expiring within 6 months, or valid. */
export function validityPill(validUntil: string | null): { kind: PillKind; label: string } {
  if (!validUntil) return { kind: "done", label: "No expiry" };
  const days = (new Date(validUntil).getTime() - Date.now()) / 86400_000;
  if (days < 0) return { kind: "bad", label: `Expired ${formatDate(validUntil)}` };
  if (days < 180) return { kind: "warn", label: `Expires ${formatDate(validUntil)}` };
  return { kind: "done", label: `Valid until ${formatDate(validUntil)}` };
}
