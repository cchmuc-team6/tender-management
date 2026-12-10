import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { seed } from "./seed";

/**
 * SQLite via node:sqlite (built into Node 22, no native dependency). Schema follows docs/data-model.md (v6.1).
 *
 * - File: data/app.db (override with DB_FILE). On Fly the disk is ephemeral: after a restart the demo data
 *   is seeded again on first use.
 * - Schema: SQL string below, applied on every start (IF NOT EXISTS).
 * - Seed: `seed()` runs when `organization` is empty, and again after `resetData()`.
 */
const FILE = process.env.DB_FILE ?? path.join(process.cwd(), "data", "app.db");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS organization (
  org_id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  org_type TEXT NOT NULL CHECK (org_type IN ('CLIENT','VENDOR','CONSULTANCY')),
  created_by_user_id INTEGER,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS user (
  user_id INTEGER PRIMARY KEY,
  org_id INTEGER NOT NULL REFERENCES organization(org_id),
  role TEXT NOT NULL CHECK (role IN ('TENDER_OWNER','CLIENT','VENDOR')),
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_by_user_id INTEGER,
  last_login_at TEXT,
  failed_login_count INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT
);
CREATE TABLE IF NOT EXISTS password_setup (
  setup_id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES user(user_id),
  token_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT
);
CREATE TABLE IF NOT EXISTS rfx (
  rfx_id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  client_org_id INTEGER NOT NULL REFERENCES organization(org_id),
  owner_user_id INTEGER NOT NULL REFERENCES user(user_id),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('DRAFT','ACTIVE','AWARDED','CANCELLED')),
  current_stage_id INTEGER,
  project_description TEXT,
  location TEXT,
  work_package TEXT,
  currency TEXT DEFAULT 'EUR',
  language TEXT DEFAULT 'en',
  ai_filled_at TEXT,
  created_at TEXT NOT NULL,
  scope_summary TEXT,
  min_references TEXT,
  shortlist_size INTEGER,
  technical_specification TEXT,
  contract_type TEXT,
  contract_term TEXT,
  planned_start TEXT,
  commissioning_date TEXT,
  required_guarantees TEXT,
  min_warranty_years INTEGER,
  penalty_rules TEXT,
  evaluation_method TEXT,
  quantity REAL,
  unit TEXT,
  pricing_model TEXT,
  budget REAL,
  payment_terms TEXT,
  delivery_terms TEXT,
  price_validity_days INTEGER,
  spec_json TEXT NOT NULL DEFAULT '{}',
  requires_approvals INTEGER NOT NULL DEFAULT 0,
  requires_certificates INTEGER NOT NULL DEFAULT 0,
  requires_supporting_docs INTEGER NOT NULL DEFAULT 0,
  sealed_until_deadline INTEGER NOT NULL DEFAULT 0,
  lock_at_deadline INTEGER NOT NULL DEFAULT 0,
  require_nda INTEGER NOT NULL DEFAULT 1,
  allow_joint_bids INTEGER NOT NULL DEFAULT 0,
  funding_status TEXT CHECK (funding_status IN ('TO_CLARIFY','NOT_REQUIRED','APPROVED')),
  funding_programme TEXT,
  awarded_org_id INTEGER REFERENCES organization(org_id),
  award_reason TEXT,
  standstill_days INTEGER,
  awarded_at TEXT
);
CREATE TABLE IF NOT EXISTS rfx_stage (
  stage_id INTEGER PRIMARY KEY,
  rfx_id TEXT NOT NULL REFERENCES rfx(rfx_id),
  stage_type TEXT NOT NULL CHECK (stage_type IN ('RFI','RFS','RFP','RFQ','CUSTOM')),
  custom_name TEXT,
  sequence INTEGER NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1,
  deadline TEXT,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','OPEN','CLOSED'))
);
CREATE TABLE IF NOT EXISTS evaluation_criterion (
  criterion_id INTEGER PRIMARY KEY,
  rfx_id TEXT NOT NULL REFERENCES rfx(rfx_id),
  stage_id INTEGER NOT NULL REFERENCES rfx_stage(stage_id),
  name TEXT NOT NULL,
  weight REAL NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS stage_question (
  question_id INTEGER PRIMARY KEY,
  rfx_id TEXT NOT NULL REFERENCES rfx(rfx_id),
  stage_id INTEGER NOT NULL REFERENCES rfx_stage(stage_id),
  criterion_id INTEGER REFERENCES evaluation_criterion(criterion_id),
  question_text TEXT NOT NULL,
  answer_type TEXT NOT NULL CHECK (answer_type IN ('TEXT','NUMBER','PRICE','DATE','YES_NO','DOCUMENT')),
  acceptance_criterion TEXT,
  priority TEXT NOT NULL DEFAULT 'MUST' CHECK (priority IN ('MUST','SHOULD')),
  source TEXT NOT NULL DEFAULT 'MANUAL' CHECK (source IN ('AI','MANUAL')),
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS field_config (
  field_config_id INTEGER PRIMARY KEY,
  field_name TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  field_group TEXT NOT NULL,
  storage TEXT NOT NULL CHECK (storage IN ('COLUMN','JSON')),
  field_type TEXT NOT NULL CHECK (field_type IN ('TEXT','NUMBER','DATE','BOOL','CHOICE')),
  unit TEXT,
  options TEXT,
  visible_in_stages TEXT NOT NULL,
  required_in_stages TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS vendor_participation (
  participation_id INTEGER PRIMARY KEY,
  rfx_id TEXT NOT NULL REFERENCES rfx(rfx_id),
  vendor_org_id INTEGER NOT NULL REFERENCES organization(org_id),
  status TEXT NOT NULL DEFAULT 'INVITED' CHECK (status IN ('INVITED','CONFIRMED','DECLINED')),
  responded_by_user_id INTEGER REFERENCES user(user_id),
  responded_at TEXT,
  UNIQUE (rfx_id, vendor_org_id)
);
CREATE TABLE IF NOT EXISTS participation_consent (
  consent_id INTEGER PRIMARY KEY,
  participation_id INTEGER NOT NULL REFERENCES vendor_participation(participation_id),
  user_id INTEGER NOT NULL REFERENCES user(user_id),
  consent_type TEXT NOT NULL CHECK (consent_type IN ('NDA','NO_CONFLICT_OF_INTEREST')),
  document_version TEXT NOT NULL,
  accepted_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS vendor_document (
  document_id INTEGER PRIMARY KEY,
  org_id INTEGER NOT NULL REFERENCES organization(org_id),
  doc_type TEXT NOT NULL CHECK (doc_type IN ('OFFER','CERTIFICATE','APPROVAL','SUPPORTING_DOC')),
  title TEXT NOT NULL,
  file_name TEXT,
  file_path TEXT,
  mime_type TEXT,
  extracted_text TEXT,
  valid_until TEXT,
  uploaded_by_user_id INTEGER REFERENCES user(user_id),
  uploaded_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS vendor_response (
  response_id INTEGER PRIMARY KEY,
  rfx_id TEXT NOT NULL REFERENCES rfx(rfx_id),
  stage_id INTEGER NOT NULL REFERENCES rfx_stage(stage_id),
  vendor_org_id INTEGER NOT NULL REFERENCES organization(org_id),
  submitted_by_user_id INTEGER REFERENCES user(user_id),
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','SUBMITTED','EVALUATED')),
  submitted_at TEXT,
  ai_total_score REAL,
  ai_summary TEXT,
  ai_evaluated_at TEXT,
  UNIQUE (stage_id, vendor_org_id)
);
CREATE TABLE IF NOT EXISTS answer (
  answer_id INTEGER PRIMARY KEY,
  response_id INTEGER NOT NULL REFERENCES vendor_response(response_id),
  question_id INTEGER NOT NULL REFERENCES stage_question(question_id),
  answer_text TEXT,
  answer_number REAL,
  answer_date TEXT,
  document_id INTEGER REFERENCES vendor_document(document_id),
  answered_at TEXT NOT NULL,
  UNIQUE (response_id, question_id)
);
CREATE TABLE IF NOT EXISTS response_attachment (
  attachment_id INTEGER PRIMARY KEY,
  response_id INTEGER NOT NULL REFERENCES vendor_response(response_id),
  document_id INTEGER NOT NULL REFERENCES vendor_document(document_id),
  attached_at TEXT NOT NULL,
  UNIQUE (response_id, document_id)
);
CREATE TABLE IF NOT EXISTS ai_assessment (
  assessment_id INTEGER PRIMARY KEY,
  answer_id INTEGER NOT NULL REFERENCES answer(answer_id),
  result TEXT NOT NULL CHECK (result IN ('MET','PARTIAL','NOT_MET','UNCLEAR')),
  rationale TEXT NOT NULL,
  evidence_quote TEXT,
  ai_model TEXT,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS criterion_score (
  score_id INTEGER PRIMARY KEY,
  response_id INTEGER NOT NULL REFERENCES vendor_response(response_id),
  criterion_id INTEGER NOT NULL REFERENCES evaluation_criterion(criterion_id),
  ai_score REAL,
  ai_rationale TEXT,
  final_score REAL,
  scored_by_user_id INTEGER REFERENCES user(user_id),
  scored_at TEXT,
  UNIQUE (response_id, criterion_id)
);
CREATE TABLE IF NOT EXISTS vendor_profile (
  org_id INTEGER PRIMARY KEY REFERENCES organization(org_id),
  city TEXT NOT NULL,
  country TEXT NOT NULL,
  categories TEXT NOT NULL,
  capabilities TEXT NOT NULL,
  certifications TEXT NOT NULL,
  employees INTEGER NOT NULL,
  min_project_eur REAL NOT NULL,
  max_project_eur REAL NOT NULL
);
CREATE TABLE IF NOT EXISTS chat_draft (
  draft_id INTEGER PRIMARY KEY,
  owner_user_id INTEGER NOT NULL REFERENCES user(user_id),
  data_json TEXT NOT NULL,
  questions_json TEXT NOT NULL,
  answers_json TEXT,
  source_files TEXT NOT NULL,
  rfx_id TEXT REFERENCES rfx(rfx_id),
  created_at TEXT NOT NULL
);
`;

/** Tables in delete order (children first), used by resetData. */
const TABLES = [
  "chat_draft", "vendor_profile", "criterion_score", "ai_assessment", "response_attachment", "answer", "vendor_response", "vendor_document",
  "participation_consent", "vendor_participation", "stage_question", "evaluation_criterion", "rfx_stage",
  "field_config", "rfx", "password_setup", "user", "organization",
];

// Next.js dev reloads modules; keep one connection on globalThis.
const g = globalThis as unknown as { __db?: DatabaseSync };

export function db(): DatabaseSync {
  if (g.__db) return g.__db;
  mkdirSync(path.dirname(FILE), { recursive: true });
  const database = new DatabaseSync(FILE);
  database.exec("PRAGMA foreign_keys = ON;");
  database.exec(SCHEMA);
  const { n } = database.prepare("SELECT COUNT(*) AS n FROM organization").get() as { n: number };
  if (n === 0) inTransaction(database, () => seed(database));
  g.__db = database;
  return database;
}

export function inTransaction<T>(database: DatabaseSync, work: () => T): T {
  database.exec("BEGIN");
  try {
    const result = work();
    database.exec("COMMIT");
    return result;
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}

/** Empties every table and loads the seed again (reset button, start of a test run). */
export function resetData() {
  const database = db();
  inTransaction(database, () => {
    for (const name of TABLES) database.exec(`DELETE FROM "${name}"`);
    seed(database);
  });
}

export const now = () => new Date().toISOString();
