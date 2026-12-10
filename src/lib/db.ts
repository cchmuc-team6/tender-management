import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

/**
 * Everything the app stores lives here. Uploaded documents are NOT stored, only the tender Claude drafts from them.
 *
 * Building block: SQLite via node:sqlite (built into Node 22, no native dependency).
 *
 * - File: data/app.db (override with DB_FILE). On Fly the disk is ephemeral: the file is gone after a restart,
 *   so the demo data is seeded again on first use. Real persistence would need a Fly volume.
 * - Schema: SQL string below, applied on every start (use IF NOT EXISTS).
 * - Seed: `seed()` runs when `SEED_TABLE` is empty, and again after `resetData()` (reset button, test run).
 * - Usage in a route: `const rows = db().prepare("SELECT * FROM vendors").all();`
 * - Every table that holds personal data goes into the data table in the README.
 */
const FILE = process.env.DB_FILE ?? path.join(process.cwd(), "data", "app.db");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS vendors (
  id            INTEGER PRIMARY KEY,
  name          TEXT NOT NULL,
  city          TEXT NOT NULL,
  country       TEXT NOT NULL,
  categories    TEXT NOT NULL, -- JSON array
  capabilities  TEXT NOT NULL,
  certifications TEXT NOT NULL, -- JSON array
  employees     INTEGER NOT NULL,
  min_project_eur INTEGER NOT NULL,
  max_project_eur INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS tenders (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  status      TEXT NOT NULL DEFAULT 'draft', -- draft | published
  title       TEXT NOT NULL,
  data        TEXT NOT NULL,                 -- JSON: TenderDraft
  questions   TEXT NOT NULL DEFAULT '[]',    -- JSON: questions Claude asked
  answers     TEXT NOT NULL DEFAULT '[]',    -- JSON: owner's answers
  source_files TEXT NOT NULL DEFAULT '[]',   -- JSON: file names only
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  published_at TEXT
);

CREATE TABLE IF NOT EXISTS invitations (
  tender_id INTEGER NOT NULL REFERENCES tenders(id) ON DELETE CASCADE,
  vendor_id INTEGER NOT NULL REFERENCES vendors(id),
  score     INTEGER NOT NULL,
  reason    TEXT NOT NULL,
  invited_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (tender_id, vendor_id)
);
`;

// Fictional vendor pool for the demo.
const SEED_VENDORS: Omit<Vendor, "id">[] = [
  { name: "Isarcode GmbH", city: "Munich", country: "DE", categories: ["software development", "web & mobile apps", "UX design"], capabilities: "Custom web and mobile applications, React/Next.js, Java backends, agile teams of 3-15 developers, public sector portals.", certifications: ["ISO 27001", "BSI C5 aware"], employees: 85, min_project_eur: 50_000, max_project_eur: 2_000_000 },
  { name: "Nordwolke Cloud Services", city: "Hamburg", country: "DE", categories: ["cloud hosting", "IT operations", "data migration"], capabilities: "EU-sovereign cloud hosting in German data centres, Kubernetes operations, 24/7 managed services, migrations from on-premise.", certifications: ["ISO 27001", "BSI C5", "TISAX"], employees: 220, min_project_eur: 30_000, max_project_eur: 5_000_000 },
  { name: "DataPrisma Analytics", city: "Berlin", country: "DE", categories: ["data & AI", "software development", "consulting"], capabilities: "Data platforms, dashboards, machine learning and LLM integrations, GDPR-compliant data processing.", certifications: ["ISO 27001"], employees: 40, min_project_eur: 25_000, max_project_eur: 800_000 },
  { name: "Alpenblick Facility Management", city: "Rosenheim", country: "DE", categories: ["facility management", "cleaning", "building services"], capabilities: "Office cleaning, caretaker services, maintenance of HVAC and lifts, winter service for sites in Bavaria.", certifications: ["ISO 9001", "ISO 14001"], employees: 410, min_project_eur: 20_000, max_project_eur: 3_000_000 },
  { name: "Brückner Bau AG", city: "Augsburg", country: "DE", categories: ["construction", "renovation", "civil engineering"], capabilities: "Office and school renovation, structural works, energy-efficient refurbishment, general contractor up to 15 M EUR.", certifications: ["ISO 9001", "SCC**"], employees: 650, min_project_eur: 250_000, max_project_eur: 15_000_000 },
  { name: "Grünwerk Energietechnik", city: "Regensburg", country: "DE", categories: ["energy & sustainability", "building services", "engineering"], capabilities: "Solar PV, heat pumps, energy audits, EV charging infrastructure for municipalities and companies.", certifications: ["ISO 50001", "ISO 9001"], employees: 120, min_project_eur: 40_000, max_project_eur: 4_000_000 },
  { name: "Sicherwerk Security Services", city: "Munich", country: "DE", categories: ["security services", "facility management"], capabilities: "Site security, reception and access control, event security, alarm monitoring.", certifications: ["DIN 77200", "ISO 9001"], employees: 900, min_project_eur: 15_000, max_project_eur: 2_500_000 },
  { name: "Kontor Strategy Partners", city: "Frankfurt", country: "DE", categories: ["consulting", "procurement advisory", "change management"], capabilities: "Strategy and organisation consulting, procurement process redesign, PMO for public and private clients.", certifications: ["ISO 9001"], employees: 60, min_project_eur: 30_000, max_project_eur: 1_500_000 },
  { name: "Wortwerk Kommunikation", city: "Cologne", country: "DE", categories: ["marketing & communication", "events", "UX design"], capabilities: "Campaigns, corporate design, websites, citizen communication and event organisation.", certifications: [], employees: 35, min_project_eur: 10_000, max_project_eur: 600_000 },
  { name: "Transalpin Logistik", city: "Nuremberg", country: "DE", categories: ["logistics", "moving services", "warehousing"], capabilities: "Office relocation, IT equipment moves, warehousing and last-mile delivery across Southern Germany and Austria.", certifications: ["ISO 9001", "ISO 14001"], employees: 300, min_project_eur: 10_000, max_project_eur: 2_000_000 },
  { name: "Tafelrunde Catering", city: "Munich", country: "DE", categories: ["catering", "events"], capabilities: "Canteen operation, event catering up to 2,000 guests, organic and regional menus.", certifications: ["Bio certified", "ISO 22000"], employees: 180, min_project_eur: 10_000, max_project_eur: 1_200_000 },
  { name: "Lernfeld Academy", city: "Stuttgart", country: "DE", categories: ["training", "consulting", "change management"], capabilities: "Employee training programmes, digital skills, e-learning content production, train-the-trainer.", certifications: ["AZAV"], employees: 25, min_project_eur: 5_000, max_project_eur: 400_000 },
  { name: "Bitwacht Cyber Defense", city: "Munich", country: "DE", categories: ["cybersecurity", "IT operations", "consulting"], capabilities: "Penetration testing, SOC as a service, ISO 27001 implementation, incident response.", certifications: ["ISO 27001", "BSI APT-Response"], employees: 70, min_project_eur: 15_000, max_project_eur: 1_500_000 },
  { name: "Donau Hardware Solutions", city: "Ingolstadt", country: "DE", categories: ["IT hardware", "IT operations"], capabilities: "Laptops, workplace equipment, rollout and asset management, device-as-a-service leasing.", certifications: ["ISO 9001", "ISO 14001"], employees: 140, min_project_eur: 20_000, max_project_eur: 6_000_000 },
];

export type Vendor = {
  id: number;
  name: string;
  city: string;
  country: string;
  categories: string[];
  capabilities: string;
  certifications: string[];
  employees: number;
  min_project_eur: number;
  max_project_eur: number;
};

/** Table whose emptiness triggers the seed. */
const SEED_TABLE = "vendors";

function seed(database: DatabaseSync) {
  const insert = database.prepare(
    `INSERT INTO vendors (id, name, city, country, categories, capabilities, certifications, employees, min_project_eur, max_project_eur)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  SEED_VENDORS.forEach((v, i) =>
    insert.run(i + 1, v.name, v.city, v.country, JSON.stringify(v.categories), v.capabilities, JSON.stringify(v.certifications), v.employees, v.min_project_eur, v.max_project_eur),
  );
}

// Next.js dev reloads modules; keep one connection on globalThis.
const g = globalThis as unknown as { __db?: DatabaseSync };

export function db(): DatabaseSync {
  if (g.__db) return g.__db;
  mkdirSync(path.dirname(FILE), { recursive: true });
  const database = new DatabaseSync(FILE);
  database.exec("PRAGMA foreign_keys = ON;");
  database.exec(SCHEMA);
  const { n } = database.prepare(`SELECT COUNT(*) AS n FROM ${SEED_TABLE}`).get() as { n: number };
  if (n === 0) seed(database);
  g.__db = database;
  return database;
}

/** Empties every table and loads the seed again (reset button, start of a test run). */
export function resetData() {
  const database = db();
  const tables = database
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY rowid")
    .all() as { name: string }[];
  database.exec("BEGIN");
  try {
    // Reverse creation order, so tables that reference others are emptied first (foreign keys).
    for (const { name } of tables.reverse()) database.exec(`DELETE FROM "${name}"`);
    seed(database);
    database.exec("COMMIT");
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}

type VendorRow = Omit<Vendor, "categories" | "certifications"> & { categories: string; certifications: string };

export function listVendors(): Vendor[] {
  const rows = db().prepare("SELECT * FROM vendors ORDER BY id").all() as unknown as VendorRow[];
  return rows.map((r) => ({ ...r, categories: JSON.parse(r.categories), certifications: JSON.parse(r.certifications) }));
}

export type TenderRecord = {
  id: number;
  status: "draft" | "published";
  title: string;
  data: unknown;
  questions: unknown;
  answers: unknown;
  source_files: string[];
  created_at: string;
  published_at: string | null;
};

export function createDraft(title: string, data: unknown, questions: unknown, sourceFiles: string[]): number {
  const res = db()
    .prepare("INSERT INTO tenders (title, data, questions, source_files) VALUES (?, ?, ?, ?)")
    .run(title, JSON.stringify(data), JSON.stringify(questions), JSON.stringify(sourceFiles));
  return Number(res.lastInsertRowid);
}

export function getTender(id: number): TenderRecord | null {
  const r = db().prepare("SELECT * FROM tenders WHERE id = ?").get(id) as Record<string, string | number | null> | undefined;
  if (!r) return null;
  return {
    ...(r as unknown as TenderRecord),
    data: JSON.parse(r.data as string),
    questions: JSON.parse(r.questions as string),
    answers: JSON.parse(r.answers as string),
    source_files: JSON.parse(r.source_files as string),
  };
}

export function updateDraft(id: number, title: string, data: unknown, answers: unknown) {
  db().prepare("UPDATE tenders SET title = ?, data = ?, answers = ? WHERE id = ?").run(title, JSON.stringify(data), JSON.stringify(answers), id);
}

export function publishTender(id: number, invites: { vendor_id: number; score: number; reason: string }[]) {
  const d = db();
  d.exec("BEGIN");
  try {
    d.prepare("UPDATE tenders SET status = 'published', published_at = datetime('now') WHERE id = ?").run(id);
    const ins = d.prepare("INSERT OR REPLACE INTO invitations (tender_id, vendor_id, score, reason) VALUES (?, ?, ?, ?)");
    for (const i of invites) ins.run(id, i.vendor_id, i.score, i.reason);
    d.exec("COMMIT");
  } catch (e) {
    d.exec("ROLLBACK");
    throw e;
  }
}

export type PublishedTender = TenderRecord & {
  invitations: { vendor_id: number; vendor_name: string; score: number; reason: string }[];
};

export function listPublished(): PublishedTender[] {
  const d = db();
  const ids = d.prepare("SELECT id FROM tenders WHERE status = 'published' ORDER BY published_at DESC, id DESC").all() as { id: number }[];
  const inv = d.prepare(
    `SELECT i.vendor_id, v.name AS vendor_name, i.score, i.reason
     FROM invitations i JOIN vendors v ON v.id = i.vendor_id
     WHERE i.tender_id = ? ORDER BY i.score DESC`,
  );
  return ids.map(({ id }) => ({
    ...getTender(id)!,
    invitations: inv.all(id) as unknown as PublishedTender["invitations"],
  }));
}

export function getInvitations(tenderId: number): PublishedTender["invitations"] {
  return db()
    .prepare(
      `SELECT i.vendor_id, v.name AS vendor_name, i.score, i.reason
       FROM invitations i JOIN vendors v ON v.id = i.vendor_id
       WHERE i.tender_id = ? ORDER BY i.score DESC`,
    )
    .all(tenderId) as unknown as PublishedTender["invitations"];
}
