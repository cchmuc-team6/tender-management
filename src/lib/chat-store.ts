import { db, inTransaction, now } from "./db";
import type { Question, TenderDraft } from "./tender";

/**
 * Bridge between the chat flow and the v6.1 data model (DECISIONS.md T6).
 * - Vendor pool: VENDOR organizations with a `vendor_profile` (categories, certifications, project range) for matching.
 * - Chat drafts: the draft and the questions between the chat steps (`chat_draft`).
 * - Publish: turns a finished draft into an RFX tender with one open RFP stage and invites the chosen vendors.
 */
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

// Fictional vendor pool for the demo. Vendor A and Vendor C (seeded with logins) get solar EPC profiles.
const SEED_VENDORS: Omit<Vendor, "id" | "name">[] & { name: string }[] = [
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

const SEEDED_PROFILES: Record<string, Omit<Vendor, "id" | "name">> = {
  "Vendor A": { city: "Munich", country: "DE", categories: ["energy & sustainability", "solar EPC", "engineering"], capabilities: "EPC contractor for ground-mounted solar parks 5-30 MWp incl. trackers and 20 kV grid connection; references Nordfeld 18 MWp, Lindenau 24 MWp.", certifications: ["ISO 9001", "IEC 61215 / IEC 61730 modules"], employees: 160, min_project_eur: 1_000_000, max_project_eur: 20_000_000 },
  "Vendor C": { city: "Freiburg", country: "DE", categories: ["energy & sustainability", "solar EPC"], capabilities: "Ground-mounted and rooftop PV, design and construction up to 15 MWp, own installation teams in Southern Germany.", certifications: ["ISO 9001", "IEC 61215 / IEC 61730 modules"], employees: 90, min_project_eur: 500_000, max_project_eur: 12_000_000 },
};

/** Creates the pool once (also after a reset): profiles for Vendor A/C and new VENDOR organizations for the rest. */
function ensurePool() {
  const database = db();
  const { n } = database.prepare("SELECT COUNT(*) AS n FROM vendor_profile").get() as { n: number };
  if (n > 0) return;
  inTransaction(database, () => {
    const insert = database.prepare(
      `INSERT INTO vendor_profile (org_id, city, country, categories, capabilities, certifications, employees, min_project_eur, max_project_eur)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    const add = (orgId: number, v: Omit<Vendor, "id" | "name">) =>
      insert.run(orgId, v.city, v.country, JSON.stringify(v.categories), v.capabilities, JSON.stringify(v.certifications), v.employees, v.min_project_eur, v.max_project_eur);
    for (const [name, profile] of Object.entries(SEEDED_PROFILES)) {
      const row = database.prepare("SELECT org_id FROM organization WHERE name = ? AND org_type = 'VENDOR'").get(name) as { org_id: number } | undefined;
      if (row) add(row.org_id, profile);
    }
    for (const { name, ...profile } of SEED_VENDORS) {
      const info = database
        .prepare("INSERT INTO organization (name, org_type, created_at) VALUES (?, 'VENDOR', ?)")
        .run(name, now());
      add(Number(info.lastInsertRowid), profile);
    }
  });
}

type VendorRow = Omit<Vendor, "categories" | "certifications"> & { categories: string; certifications: string };

export function listVendors(): Vendor[] {
  ensurePool();
  const rows = db()
    .prepare(
      `SELECT o.org_id AS id, o.name, p.city, p.country, p.categories, p.capabilities, p.certifications, p.employees,
              p.min_project_eur, p.max_project_eur
       FROM vendor_profile p JOIN organization o ON o.org_id = p.org_id ORDER BY o.org_id`,
    )
    .all() as unknown as VendorRow[];
  return rows.map((r) => ({ ...r, categories: JSON.parse(r.categories), certifications: JSON.parse(r.certifications) }));
}

export type ChatDraft = { id: number; owner_user_id: number; data: TenderDraft; questions: Question[]; rfx_id: string | null };

export function createDraft(ownerUserId: number, data: TenderDraft, questions: Question[], sourceFiles: string[]): number {
  const info = db()
    .prepare("INSERT INTO chat_draft (owner_user_id, data_json, questions_json, source_files, created_at) VALUES (?, ?, ?, ?, ?)")
    .run(ownerUserId, JSON.stringify(data), JSON.stringify(questions), JSON.stringify(sourceFiles), now());
  return Number(info.lastInsertRowid);
}

/** The draft if it belongs to the owner; otherwise null. */
export function getDraft(id: number, ownerUserId: number): ChatDraft | null {
  const row = db().prepare("SELECT * FROM chat_draft WHERE draft_id = ? AND owner_user_id = ?").get(id, ownerUserId) as
    | { draft_id: number; owner_user_id: number; data_json: string; questions_json: string; rfx_id: string | null }
    | undefined;
  if (!row) return null;
  return { id: row.draft_id, owner_user_id: row.owner_user_id, data: JSON.parse(row.data_json), questions: JSON.parse(row.questions_json), rfx_id: row.rfx_id };
}

export function updateDraft(id: number, data: TenderDraft, answers: unknown) {
  db().prepare("UPDATE chat_draft SET data_json = ?, answers_json = ? WHERE draft_id = ?").run(JSON.stringify(data), JSON.stringify(answers), id);
}

/** "Price 40%" → { name: "Price", weight: 40 }; without a percentage every criterion gets the same weight. */
function parseCriteria(list: string[]): { name: string; weight: number }[] {
  const parsed = list.map((c) => {
    const m = c.match(/(\d+(?:[.,]\d+)?)\s*%/);
    const name = c.replace(/[(:\-–]?\s*\d+(?:[.,]\d+)?\s*%\)?/, "").trim() || c;
    return { name, weight: m ? Number(m[1].replace(",", ".")) : 0 };
  });
  if (parsed.length === 0) return [{ name: "Price", weight: 50 }, { name: "Quality", weight: 50 }];
  if (parsed.some((c) => c.weight === 0)) return parsed.map((c) => ({ ...c, weight: Math.round(100 / parsed.length) }));
  return parsed;
}

function nextRfxId(): string {
  const year = new Date().getFullYear();
  const rows = db().prepare("SELECT rfx_id FROM rfx WHERE rfx_id LIKE ?").all(`RFX-${year}-%`) as { rfx_id: string }[];
  const max = rows.reduce((m, r) => Math.max(m, Number(r.rfx_id.split("-")[2]) || 0), 0);
  return `RFX-${year}-${String(max + 1).padStart(3, "0")}`;
}

/**
 * Publishes a chat draft as an RFX tender: fields from the draft, one open RFP stage with the submission deadline, the completion date as commissioning date,
 * weighted criteria, one question per requirement plus the total price, and an invitation per chosen vendor.
 */
export function publishDraft(draft: ChatDraft, vendorIds: number[]): string {
  if (draft.rfx_id) return draft.rfx_id;
  const database = db();
  const t = draft.data;
  const client = database.prepare("SELECT org_id FROM organization WHERE org_type = 'CLIENT' ORDER BY org_id LIMIT 1").get() as { org_id: number };
  const rfxId = nextRfxId();
  inTransaction(database, () => {
    const description = [t.summary, t.scope.length ? `Scope:\n${t.scope.map((s) => `- ${s}`).join("\n")}` : ""].filter(Boolean).join("\n\n");
    database
      .prepare(
        `INSERT INTO rfx (rfx_id, title, client_org_id, owner_user_id, status, project_description, location, currency, created_at,
           ai_filled_at, scope_summary, technical_specification, contract_term, evaluation_method, budget)
         VALUES (?, ?, ?, ?, 'ACTIVE', ?, ?, 'EUR', ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(rfxId, t.title, client.org_id, draft.owner_user_id, description, t.location, now(), now(), t.summary,
        t.requirements.join("\n"), t.duration, t.evaluation_criteria.join(", "), t.budget_eur);
    const stageId = Number(
      database
        .prepare("INSERT INTO rfx_stage (rfx_id, stage_type, sequence, enabled, deadline, status) VALUES (?, 'RFP', 1, 1, ?, 'OPEN')")
        .run(rfxId, t.submission_deadline ?? null).lastInsertRowid,
    );
    database
      .prepare("UPDATE rfx SET current_stage_id = ?, commissioning_date = ? WHERE rfx_id = ?")
      .run(stageId, t.completion_date ?? null, rfxId);
    const criteria = parseCriteria(t.evaluation_criteria).map((c, i) => ({
      ...c,
      id: Number(
        database
          .prepare("INSERT INTO evaluation_criterion (rfx_id, stage_id, name, weight, sort_order) VALUES (?, ?, ?, ?, ?)")
          .run(rfxId, stageId, c.name, c.weight, i + 1).lastInsertRowid,
      ),
    }));
    const priceCriterion = criteria.find((c) => /price|cost|preis/i.test(c.name))?.id ?? null;
    const otherCriterion = criteria.find((c) => c.id !== priceCriterion)?.id ?? null;
    const question = database.prepare(
      `INSERT INTO stage_question (rfx_id, stage_id, criterion_id, question_text, answer_type, acceptance_criterion, priority, source, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, 'MUST', 'AI', ?)`,
    );
    question.run(rfxId, stageId, priceCriterion, "Total price (EUR, net)", "PRICE",
      t.budget_eur ? `Within the budget of ${t.budget_eur.toLocaleString("en-GB")} EUR net` : null, 1);
    t.requirements.forEach((r, i) =>
      question.run(rfxId, stageId, otherCriterion, `How do you meet this requirement: ${r}`, "TEXT", r, i + 2),
    );
    const invite = database.prepare("INSERT OR IGNORE INTO vendor_participation (rfx_id, vendor_org_id, status) VALUES (?, ?, 'INVITED')");
    const isVendor = database.prepare("SELECT 1 FROM organization WHERE org_id = ? AND org_type = 'VENDOR'");
    for (const id of vendorIds) if (isVendor.get(id)) invite.run(rfxId, id);
    database.prepare("UPDATE chat_draft SET rfx_id = ? WHERE draft_id = ?").run(rfxId, draft.id);
  });
  return rfxId;
}
