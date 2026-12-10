import type { DatabaseSync } from "node:sqlite";
import { demoPassword, hashSecret } from "./auth";

/**
 * Demo data: fictional solar park procurement (see DECISIONS.md, scenario of the team). No real company data.
 * Accounts: owner@example.com (Tender Owner), client@example.com (Client), vendor.a@example.com and
 * vendor.c@example.com (Vendors with password), vendor.b@example.com (Vendor without password: set-up link test).
 */

// field_name, label, group, storage, type, unit, options, visible in, required in
type FieldRow = [string, string, string, "COLUMN" | "JSON", string, string | null, string | null, string, string];
const ALL = "ALL";
const SPEC = "RFS,RFP,RFQ";
const FIELDS: FieldRow[] = [
  ["title", "Title", "General", "COLUMN", "TEXT", null, null, ALL, "RFI,RFS,RFP,RFQ"],
  ["location", "Location", "General", "COLUMN", "TEXT", null, null, ALL, ""],
  ["work_package", "Work package", "General", "COLUMN", "CHOICE", null, "EPC|MODULES|INVERTERS|MOUNTING|GRID|STORAGE|O_AND_M", ALL, ""],
  ["currency", "Currency", "General", "COLUMN", "CHOICE", null, "EUR|USD|CHF", ALL, ""],
  ["scope_summary", "Scope summary", "RFI · Information", "COLUMN", "TEXT", null, null, "RFI", "RFI"],
  ["min_references", "Minimum references", "RFI · Information", "COLUMN", "TEXT", null, null, "RFI", ""],
  ["shortlist_size", "Planned shortlist size", "RFI · Information", "COLUMN", "NUMBER", "vendors", null, "RFI", ""],
  ["technical_specification", "Technical specification", "RFS · Specification", "COLUMN", "TEXT", null, null, SPEC, ""],
  ["capacity_mwp", "Plant capacity", "RFS · Specification", "JSON", "NUMBER", "MWp", null, SPEC, "RFS"],
  ["grid_capacity_mwac", "Grid feed-in capacity", "RFS · Specification", "JSON", "NUMBER", "MWac", null, SPEC, ""],
  ["site_area_ha", "Site area", "RFS · Specification", "JSON", "NUMBER", "ha", null, SPEC, ""],
  ["layout", "Layout", "RFS · Specification", "JSON", "CHOICE", null, "Fixed tilt|Single-axis tracker", SPEC, ""],
  ["module_class", "Module class", "RFS · Specification", "JSON", "TEXT", null, null, SPEC, ""],
  ["inverter_type", "Inverter type", "RFS · Specification", "JSON", "CHOICE", null, "String|Central", SPEC, ""],
  ["grid_voltage_kv", "Grid connection voltage", "RFS · Specification", "JSON", "NUMBER", "kV", null, SPEC, ""],
  ["storage_mwh", "Battery storage", "RFS · Specification", "JSON", "NUMBER", "MWh", null, SPEC, ""],
  ["required_pr_pct", "Required performance ratio", "RFS · Specification", "JSON", "NUMBER", "%", null, SPEC, ""],
  ["max_degradation_pct", "Max. degradation", "RFS · Specification", "JSON", "NUMBER", "%/year", null, SPEC, ""],
  ["required_norms", "Required norms", "RFS · Specification", "JSON", "TEXT", null, null, SPEC, ""],
  ["contract_type", "Contract type", "RFP · Proposal", "COLUMN", "CHOICE", null, "EPC_LUMP_SUM|O_AND_M|FRAMEWORK", "RFP,RFQ", "RFP"],
  ["contract_term", "Contract term", "RFP · Proposal", "COLUMN", "TEXT", null, null, "RFP,RFQ", ""],
  ["planned_start", "Planned start", "RFP · Proposal", "COLUMN", "DATE", null, null, "RFP,RFQ", ""],
  ["commissioning_date", "Commissioning (COD)", "RFP · Proposal", "COLUMN", "DATE", null, null, "RFP,RFQ", "RFP"],
  ["required_guarantees", "Required guarantees", "RFP · Proposal", "COLUMN", "TEXT", null, null, "RFP,RFQ", ""],
  ["min_warranty_years", "Min. warranty", "RFP · Proposal", "COLUMN", "NUMBER", "years", null, "RFP,RFQ", ""],
  ["penalty_rules", "Penalties", "RFP · Proposal", "COLUMN", "TEXT", null, null, "RFP,RFQ", ""],
  ["evaluation_method", "Evaluation method", "RFP · Proposal", "COLUMN", "TEXT", null, null, "RFP,RFQ", ""],
  ["budget", "Budget", "RFP · Proposal", "COLUMN", "NUMBER", "EUR", null, "RFP,RFQ", ""],
  ["quantity", "Quantity", "RFQ · Quotation", "COLUMN", "NUMBER", null, null, "RFQ", ""],
  ["unit", "Unit", "RFQ · Quotation", "COLUMN", "TEXT", null, null, "RFQ", ""],
  ["pricing_model", "Pricing model", "RFQ · Quotation", "COLUMN", "CHOICE", null, "Lump sum|Unit price|Cost plus", "RFQ", ""],
  ["target_price_eur_wp", "Target price", "RFQ · Quotation", "JSON", "NUMBER", "EUR/Wp", null, "RFQ", ""],
  ["payment_terms", "Payment terms", "RFQ · Quotation", "COLUMN", "TEXT", null, null, "RFQ", ""],
  ["delivery_terms", "Delivery terms", "RFQ · Quotation", "COLUMN", "TEXT", null, null, "RFQ", ""],
  ["price_validity_days", "Price validity", "RFQ · Quotation", "COLUMN", "NUMBER", "days", null, "RFQ", ""],
  ["requires_approvals", "Approvals (Zulassungen) required", "Required attachments", "COLUMN", "BOOL", null, null, ALL, ""],
  ["requires_certificates", "Certificates (Zertifikate) required", "Required attachments", "COLUMN", "BOOL", null, null, ALL, ""],
  ["requires_supporting_docs", "Supporting documents required", "Required attachments", "COLUMN", "BOOL", null, null, ALL, ""],
  ["sealed_until_deadline", "Keep submissions sealed until the deadline", "Rules", "COLUMN", "BOOL", null, null, ALL, ""],
  ["lock_at_deadline", "Lock submissions at the deadline", "Rules", "COLUMN", "BOOL", null, null, ALL, ""],
  ["require_nda", "Require NDA and conflict-of-interest confirmation", "Rules", "COLUMN", "BOOL", null, null, ALL, ""],
  ["allow_joint_bids", "Allow joint bids", "Rules", "COLUMN", "BOOL", null, null, ALL, ""],
  ["funding_status", "Funding status", "Funding", "COLUMN", "CHOICE", null, "TO_CLARIFY|NOT_REQUIRED|APPROVED", ALL, ""],
  ["funding_programme", "Funding programme", "Funding", "COLUMN", "TEXT", null, null, ALL, ""],
];

export const NDA_VERSION = "NDA v1 (2026-11)";

export function seed(database: DatabaseSync) {
  const t = "2026-11-02T09:00:00.000Z";
  const run = (sql: string, ...params: (string | number | null)[]) =>
    Number(database.prepare(sql).run(...params).lastInsertRowid);

  FIELDS.forEach((f, i) =>
    run(
      `INSERT INTO field_config (field_name, label, field_group, storage, field_type, unit, options, visible_in_stages, required_in_stages, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ...f,
      i + 1,
    ),
  );

  // Organizations and accounts
  const org = (name: string, type: string, by: number | null) =>
    run("INSERT INTO organization (name, org_type, created_by_user_id, created_at) VALUES (?, ?, ?, ?)", name, type, by, t);
  const clientOrg = org("Company ABC", "CLIENT", null);
  const ownerOrg = org("Beratungsfirma XY", "CONSULTANCY", null);
  const password = hashSecret(demoPassword());
  const user = (orgId: number, role: string, name: string, email: string, hash: string | null, by: number | null) =>
    run(
      "INSERT INTO user (org_id, role, name, email, password_hash, created_by_user_id) VALUES (?, ?, ?, ?, ?, ?)",
      orgId, role, name, email, hash, by,
    );
  const owner = user(ownerOrg, "TENDER_OWNER", "Tina Owner", "owner@example.com", password, null);
  user(clientOrg, "CLIENT", "Chris Client", "client@example.com", password, null);
  const vendorA = org("Vendor A", "VENDOR", owner);
  const vendorB = org("Vendor B", "VENDOR", owner);
  const vendorC = org("Vendor C", "VENDOR", owner);
  const userA = user(vendorA, "VENDOR", "Anna Bidmanager", "vendor.a@example.com", password, owner);
  user(vendorB, "VENDOR", "Ben Sales", "vendor.b@example.com", null, owner);
  const userC = user(vendorC, "VENDOR", "Clara Projects", "vendor.c@example.com", password, owner);

  // Vendor document libraries (contents are short invented texts)
  const doc = (orgId: number, type: string, title: string, text: string, validUntil: string | null, by: number) =>
    run(
      `INSERT INTO vendor_document (org_id, doc_type, title, file_name, mime_type, extracted_text, valid_until, uploaded_by_user_id, uploaded_at)
       VALUES (?, ?, ?, ?, 'text/plain', ?, ?, ?, ?)`,
      orgId, type, title, `${title.replace(/[^A-Za-z0-9]+/g, "-")}.txt`, text, validUntil, by, t,
    );
  const aCert = doc(vendorA, "CERTIFICATE", "Module certificate IEC 61215 / IEC 61730",
    "Certificate of conformity. Module type SunMax 580 bifacial. Tested to IEC 61215:2021 and IEC 61730:2023. Valid until 01 Feb 2027.",
    "2027-02-01", userA);
  const aLicence = doc(vendorA, "APPROVAL", "Trade licence",
    "Trade licence for electrical installation works, registered with the chamber of crafts. No expiry.", "2029-12-31", userA);
  const aRefs = doc(vendorA, "SUPPORTING_DOC", "Reference list ground-mounted PV",
    "References: Solarpark Nordfeld 18 MWp (COD 2024), Solarpark Lindenau 24 MWp (COD 2025), Solarpark Moosbach 8 MWp (COD 2023).",
    null, userA);
  doc(vendorC, "CERTIFICATE", "Module certificate IEC 61215 / IEC 61730",
    "Certificate of conformity. Module type Helios 600. Tested to IEC 61215:2021 and IEC 61730:2023. Valid until 30 Jun 2028.",
    "2028-06-30", userC);
  doc(vendorC, "SUPPORTING_DOC", "Reference list",
    "References: Solarpark Oberried 12 MWp (COD 2025), rooftop portfolio 4 MWp (2024).", null, userC);

  // Tender A1: EPC contract, currently in RFP
  const rfx1 = "RFX-2026-001";
  run(
    `INSERT INTO rfx (rfx_id, title, client_org_id, owner_user_id, status, project_description, location, work_package, currency,
       created_at, scope_summary, min_references, shortlist_size, technical_specification, contract_type, contract_term,
       planned_start, commissioning_date, required_guarantees, min_warranty_years, penalty_rules, evaluation_method, budget,
       spec_json, requires_approvals, requires_certificates, requires_supporting_docs, sealed_until_deadline, lock_at_deadline,
       require_nda, allow_joint_bids, funding_status)
     VALUES (?, ?, ?, ?, 'ACTIVE', ?, ?, 'EPC', 'EUR', ?, ?, ?, 3, ?, 'EPC_LUMP_SUM', ?, ?, ?, ?, 5, ?, ?, 12000000, ?, 1, 1, 1, 0, 1, 1, 0, 'TO_CLARIFY')`,
    rfx1, "Solarpark Hofwiesen 20 MWp: EPC contract", clientOrg, owner,
    "Company ABC plans a ground-mounted solar park of about 20 MWp on 22 ha of farmland near Hofwiesen (Bavaria, fictional). " +
      "We need one EPC contractor for design, procurement, construction and commissioning, including the 20 kV grid connection " +
      "to the local substation. Commissioning by end of September 2027. Budget about 12 million EUR net.",
    "Hofwiesen, Bavaria (fictional)", t,
    "Design, supply, construction and commissioning of a 20 MWp ground-mounted PV plant including grid connection.",
    "At least two ground-mounted PV plants of 10 MWp or more built in the last 5 years",
    "Bifacial modules, single-axis trackers, string inverters, 20 kV medium-voltage connection with own transformer station.",
    "From contract signature until 2 years after commissioning (defects liability)", "2027-03-15", "2027-09-30",
    "Performance ratio guarantee for 2 years; availability >= 99 %", "Delay penalty 0.1 % of contract value per day, max. 5 %",
    "Weighted scoring: price 40 %, technical concept 30 %, references 20 %, certificates 10 %",
    JSON.stringify({
      capacity_mwp: 20, grid_capacity_mwac: 16, site_area_ha: 22, layout: "Single-axis tracker", module_class: "Bifacial, >= 22 % efficiency",
      inverter_type: "String", grid_voltage_kv: 20, storage_mwh: 0, required_pr_pct: 84, max_degradation_pct: 0.4,
      required_norms: "IEC 61215 / IEC 61730 (modules), IEC 62446 (commissioning), VDE-AR-N 4110 (grid connection)",
    }),
  );
  const stage = (rfx: string, type: string, seq: number, deadline: string, status: string) =>
    run("INSERT INTO rfx_stage (rfx_id, stage_type, sequence, enabled, deadline, status) VALUES (?, ?, ?, 1, ?, ?)", rfx, type, seq, deadline, status);
  const rfi1 = stage(rfx1, "RFI", 1, "2026-11-20", "CLOSED");
  stage(rfx1, "RFS", 2, "2026-12-01", "CLOSED");
  const rfp1 = stage(rfx1, "RFP", 3, "2026-12-18", "OPEN");
  stage(rfx1, "RFQ", 4, "2027-01-29", "DRAFT");
  database.prepare("UPDATE rfx SET current_stage_id = ? WHERE rfx_id = ?").run(rfp1, rfx1);

  const criterion = (rfx: string, stageId: number, name: string, weight: number, order: number) =>
    run("INSERT INTO evaluation_criterion (rfx_id, stage_id, name, weight, sort_order) VALUES (?, ?, ?, ?, ?)", rfx, stageId, name, weight, order);
  const cPrice = criterion(rfx1, rfp1, "Price", 40, 1);
  const cTech = criterion(rfx1, rfp1, "Technical concept and guarantees", 30, 2);
  const cRefs = criterion(rfx1, rfp1, "References", 20, 3);
  const cCert = criterion(rfx1, rfp1, "Certificates and approvals", 10, 4);

  const question = (rfx: string, stageId: number, crit: number | null, text: string, type: string, accept: string | null, order: number) =>
    run(
      `INSERT INTO stage_question (rfx_id, stage_id, criterion_id, question_text, answer_type, acceptance_criterion, priority, source, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, 'MUST', 'MANUAL', ?)`,
      rfx, stageId, crit, text, type, accept, order,
    );
  const qRfi1 = question(rfx1, rfi1, null, "How many MWp of ground-mounted PV have you built in the last 5 years?", "NUMBER", null, 1);
  const qRfi2 = question(rfx1, rfi1, null, "Do you have free capacity for construction in 2027?", "YES_NO", null, 2);
  const qPrice = question(rfx1, rfp1, cPrice, "Total EPC price (EUR, net)", "PRICE", "Within the budget of 12,000,000 EUR net", 1);
  const qWp = question(rfx1, rfp1, cPrice, "Resulting price per Wp (EUR/Wp)", "NUMBER", "At most 0.60 EUR/Wp", 2);
  const qPr = question(rfx1, rfp1, cTech, "Guaranteed performance ratio in year 1 (%)", "NUMBER", "At least 84 %", 3);
  const qCod = question(rfx1, rfp1, cTech, "Guaranteed commissioning date (COD)", "DATE", "On or before 30 Sep 2027", 4);
  const qConcept = question(rfx1, rfp1, cTech, "Describe your construction concept, schedule and the 20 kV grid connection", "TEXT",
    "Covers schedule with milestones, tracker installation and the 20 kV connection incl. transformer station", 5);
  const qRefs = question(rfx1, rfp1, cRefs, "References: ground-mounted PV plants of 10 MWp or more built in the last 5 years", "TEXT",
    "At least two references of 10 MWp or more", 6);
  question(rfx1, rfp1, cCert, "Attach the module certificate (IEC 61215 / IEC 61730)", "DOCUMENT",
    "Valid certificate covering both norms, valid beyond the planned award in March 2027", 7);

  // Participation and NDA records
  const participate = (rfx: string, orgId: number, status: string, by: number | null) =>
    run(
      "INSERT INTO vendor_participation (rfx_id, vendor_org_id, status, responded_by_user_id, responded_at) VALUES (?, ?, ?, ?, ?)",
      rfx, orgId, status, by, by ? t : null,
    );
  const consent = (participation: number, userId: number) => {
    for (const type of ["NDA", "NO_CONFLICT_OF_INTEREST"]) {
      run("INSERT INTO participation_consent (participation_id, user_id, consent_type, document_version, accepted_at) VALUES (?, ?, ?, ?, ?)",
        participation, userId, type, NDA_VERSION, t);
    }
  };
  consent(participate(rfx1, vendorA, "CONFIRMED", userA), userA);
  participate(rfx1, vendorB, "INVITED", null);
  consent(participate(rfx1, vendorC, "CONFIRMED", userC), userC);

  // Responses: RFI from A and C, RFP from A (submitted, not yet checked by Claude)
  const response = (rfx: string, stageId: number, orgId: number, by: number) =>
    run(
      "INSERT INTO vendor_response (rfx_id, stage_id, vendor_org_id, submitted_by_user_id, status, submitted_at) VALUES (?, ?, ?, ?, 'SUBMITTED', ?)",
      rfx, stageId, orgId, by, t,
    );
  const answer = (resp: number, q: number, text: string | null, num: number | null, date: string | null, docId: number | null) =>
    run(
      "INSERT INTO answer (response_id, question_id, answer_text, answer_number, answer_date, document_id, answered_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      resp, q, text, num, date, docId, t,
    );
  const rA = response(rfx1, rfi1, vendorA, userA);
  answer(rA, qRfi1, null, 50, null, null);
  answer(rA, qRfi2, "Yes", null, null, null);
  const rC = response(rfx1, rfi1, vendorC, userC);
  answer(rC, qRfi1, null, 16, null, null);
  answer(rC, qRfi2, "Yes", null, null, null);

  const pA = response(rfx1, rfp1, vendorA, userA);
  answer(pA, qPrice, null, 11400000, null, null);
  answer(pA, qWp, null, 0.57, null, null);
  answer(pA, qPr, null, 85.5, null, null);
  answer(pA, qCod, null, null, "2027-09-15", null);
  answer(pA, qConcept,
    "Construction in three phases from March 2027: earthworks and piling (8 weeks), tracker and module installation (14 weeks), " +
      "electrical works and commissioning (6 weeks). Own transformer station 20 kV, connection to substation Hofwiesen-Süd by our grid partner.",
    null, null, null);
  answer(pA, qRefs, "Solarpark Nordfeld 18 MWp (COD 2024), Solarpark Lindenau 24 MWp (COD 2025). See attached reference list.", null, null, null);
  const qCertId = (database.prepare("SELECT question_id FROM stage_question WHERE stage_id = ? AND answer_type = 'DOCUMENT'").get(rfp1) as { question_id: number }).question_id;
  answer(pA, qCertId, null, null, null, aCert);
  for (const d of [aCert, aLicence, aRefs]) {
    run("INSERT INTO response_attachment (response_id, document_id, attached_at) VALUES (?, ?, ?)", pA, d, t);
  }

  // Tender A2: O&M services, open RFI
  const rfx2 = "RFX-2026-002";
  run(
    `INSERT INTO rfx (rfx_id, title, client_org_id, owner_user_id, status, project_description, location, work_package, currency,
       created_at, scope_summary, min_references, spec_json, requires_certificates, require_nda, funding_status)
     VALUES (?, ?, ?, ?, 'ACTIVE', ?, ?, 'O_AND_M', 'EUR', ?, ?, ?, ?, 1, 1, 'NOT_REQUIRED')`,
    rfx2, "Solarpark Hofwiesen: O&M services", clientOrg, owner,
    "Operation and maintenance of the planned 20 MWp solar park Hofwiesen for 10 years from commissioning.",
    "Hofwiesen, Bavaria (fictional)", t,
    "Market survey for O&M services: monitoring, preventive and corrective maintenance, vegetation management.",
    "O&M of at least 50 MWp in total",
    JSON.stringify({ capacity_mwp: 20 }),
  );
  const rfi2 = stage(rfx2, "RFI", 1, "2027-01-08", "OPEN");
  stage(rfx2, "RFP", 2, "2027-03-01", "DRAFT");
  database.prepare("UPDATE rfx SET current_stage_id = ? WHERE rfx_id = ?").run(rfi2, rfx2);
  question(rfx2, rfi2, null, "How many MWp of PV do you operate and maintain today?", "NUMBER", null, 1);
  question(rfx2, rfi2, null, "Which monitoring system do you use, and what is your guaranteed response time for faults?", "TEXT", null, 2);
  participate(rfx2, vendorA, "INVITED", null);
  participate(rfx2, vendorC, "INVITED", null);
}
