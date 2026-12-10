/**
 * Fixed sample data for the click-through prototype (no database yet).
 * Content follows the UI draft `docs/pm/tender-portal-ui-draft.html`.
 */

export type PillKind = "idle" | "done" | "active" | "warn" | "bad";
export type Pill = { label: string; kind: PillKind };
export type Role = "owner" | "vendor";

const pill = (label: string, kind: PillKind): Pill => ({ label, kind });

export const ROUTES = {
  start: "/",
  ownerSignIn: "/owner/sign-in",
  vendorSignIn: "/vendor/sign-in",
  ownerHome: "/owner",
  ownerTender: "/owner/tenders/a1",
  ownerEvaluation: "/owner/tenders/a1/evaluation",
  ownerSetup: "/owner/tenders/new",
  ownerStages: "/owner/tenders/setup",
  ownerPublished: (id: number) => `/owner/tenders/published/${id}`,
  ownerTeam: "/owner/team",
  vendorHome: "/vendor",
  vendorTerms: "/vendor/tenders/a2/terms",
  vendorTender: "/vendor/tenders/a1",
  vendorTeam: "/vendor/team",
} as const;

export type NavItem = { label: string; href: string };

export const NAV: Record<Role, NavItem[]> = {
  owner: [
    { label: "Tenders", href: ROUTES.ownerHome },
    { label: "Vendors", href: "#" },
    { label: "Document templates", href: "#" },
    { label: "Funding (Fördermittel)", href: "#" },
    { label: "Team and roles", href: ROUTES.ownerTeam },
  ],
  vendor: [
    { label: "My tenders", href: ROUTES.vendorHome },
    { label: "Company profile", href: ROUTES.vendorTeam },
    { label: "Document library", href: "#" },
    { label: "Messages", href: "#" },
  ],
};

export const USER: Record<Role, { initials: string; name: string; sub: string }> = {
  owner: { initials: "TO", name: "Tender Owner", sub: "Company ABC" },
  vendor: { initials: "VA", name: "Vendor A", sub: "Bid manager" },
};

// ---------- Tender owner ----------

export const OWNER_KPIS = [
  { value: "4", label: "Open tenders" },
  { value: "11", label: "Vendors invited" },
  { value: "7", label: "Responses to review" },
  { value: "2", label: "Deadlines this week" },
];

export const OWNER_TENDERS = [
  {
    name: "Tender A1",
    sub: "Facility management services 2027",
    client: "Company ABC",
    phase: pill("RFP", "active"),
    vendors: "3 invited, 2 confirmed",
    deadline: "18 Dec 2026 (RFP)",
    funding: pill("To be clarified", "warn"),
    href: ROUTES.ownerTender,
  },
  {
    name: "Tender A2",
    sub: "IT support framework",
    client: "Company ABC",
    phase: pill("RFI", "active"),
    vendors: "5 invited, 5 confirmed",
    deadline: "08 Jan 2027 (RFI)",
    funding: pill("Not required", "idle"),
    href: "#",
  },
  {
    name: "Tender A3",
    sub: "Office refurbishment",
    client: "Company ABC",
    phase: pill("RFQ", "active"),
    vendors: "3 invited, 3 confirmed",
    deadline: "15 Dec 2026 (RFQ)",
    funding: pill("Approved", "done"),
    href: "#",
  },
  {
    name: "Tender A0",
    sub: "Catering services",
    client: "Company ABC",
    phase: pill("Awarded", "done"),
    vendors: "4 invited, 4 confirmed",
    deadline: "Closed",
    funding: pill("Not required", "idle"),
    href: "#",
  },
];

export const OWNER_ALERTS = [
  { text: "Vendor B has not confirmed participation in Tender A1.", action: "Send reminder", href: "#" },
  { text: "Vendor C: Zertifikate missing for Tender A1.", action: "Open vendor response", href: ROUTES.ownerTender },
  { text: "RFQ deadline of Tender A3 is in 5 days.", action: "Open tender", href: "#" },
];

export type Step = { n: number; code: string; name: string; state: string; status: "done" | "active" | "idle" };

export const OWNER_STEPS: Step[] = [
  { n: 1, code: "RFI", name: "Information", state: "Done, closed 20 Nov", status: "done" },
  { n: 2, code: "RFP", name: "Proposal", state: "Open, due 18 Dec 2026", status: "active" },
  { n: 3, code: "RFS", name: "Specification", state: "Draft, opens 11 Jan 2027", status: "idle" },
  { n: 4, code: "RFQ", name: "Quotation", state: "Draft, opens 01 Feb 2027", status: "idle" },
];

export const VENDOR_RESPONSE_COLUMNS = ["RFI", "RFP", "Zulassungen", "Zertifikate", "Supporting docs"];

export const VENDOR_RESPONSES = [
  {
    name: "Vendor A",
    sub: "Confirmed",
    cells: [pill("Received", "done"), pill("Not submitted", "idle"), pill("Received", "done"), pill("Expires early", "warn"), pill("Missing", "bad")],
  },
  {
    name: "Vendor B",
    sub: "Not confirmed",
    cells: [pill("No response", "bad"), pill("Not submitted", "idle"), pill("Pending", "idle"), pill("Pending", "idle"), pill("Pending", "idle")],
  },
  {
    name: "Vendor C",
    sub: "Confirmed",
    cells: [pill("Received", "done"), pill("Not submitted", "idle"), pill("Received", "done"), pill("Missing", "bad"), pill("Received", "done")],
  },
];

export const OWNER_DOCS = [
  { name: "Projektbeschreibung", meta: "Version 3, all vendors", pill: pill("Published", "done") },
  { name: "RFI", meta: "2 of 3 responses", pill: pill("Closed", "idle") },
  { name: "RFP", meta: "0 of 3 submitted", pill: pill("Open", "active") },
  { name: "RFS", meta: "Not yet released", pill: pill("Draft", "warn") },
  { name: "RFQ", meta: "Not yet released", pill: pill("Draft", "warn") },
];

export const OWNER_QUESTIONS = [
  { from: "Vendor question, 3 days ago", text: "Does the scope include the parking garage?" },
  { from: "Vendor question, yesterday", text: "Is a joint bid with a subcontractor allowed?" },
];

export const AUDIT_TRAIL = [
  { when: "10 Dec 2026, 09:12", who: "Vendor A", what: "Downloaded RFP request" },
  { when: "09 Dec 2026, 16:40", who: "Vendor A", what: "Uploaded Zertifikate" },
  { when: "02 Nov 2026, 14:20", who: "Tender Owner", what: "Published Projektbeschreibung, version 3" },
  { when: "25 Nov 2026, 10:00", who: "Tender Owner", what: "Published RFI answers to all vendors" },
  { when: "20 Nov 2026, 00:00", who: "System", what: "RFI closed, submissions locked" },
];

export const EVALUATION = {
  vendors: ["Vendor A", "Vendor B", "Vendor C"],
  criteria: [
    { name: "Price", weight: 40, scores: [8, 6, 7] },
    { name: "Quality of approach", weight: 30, scores: [7, 8, 6] },
    { name: "References", weight: 20, scores: [9, 7, 8] },
    { name: "Certificates and approvals", weight: 10, scores: [10, 7, 9] },
  ],
  /** Facts from the tender file that matter for the award, beyond the scores. */
  notes: [
    "Vendor A: ISO 14001 certificate expires 01 Feb 2027, before the planned award in Mar 2027; supporting documents missing.",
    "Vendor B: has not confirmed participation and gave no RFI response.",
    "Vendor C: Zertifikate missing.",
  ],
};

/** Weighted total per vendor (scores out of 10, weights in percent). */
export function weightedTotals(): number[] {
  return EVALUATION.vendors.map((_, i) =>
    EVALUATION.criteria.reduce((sum, c) => sum + c.weight * c.scores[i], 0) / 100,
  );
}

export const OWNER_TEAM = {
  members: [
    { name: "You", role: "Tender owner", access: "Everything, including award", status: pill("Active", "done") },
    { name: "Legal reviewer", role: "Reviewer", access: "Reads all documents, comments, no scoring", status: pill("Active", "done") },
    { name: "Evaluator 1", role: "Evaluator", access: "Scores submissions, cannot award", status: pill("Active", "done") },
    {
      name: "Beratungsfirma XY",
      role: "Consultant",
      access: "Edits documents and answers questions, cannot see prices or award",
      status: pill("Invited", "warn"),
    },
  ],
  roles: [
    { name: "Tender owner", text: "Creates tenders, sets stages, awards." },
    { name: "Evaluator", text: "Scores submissions after the deadline." },
    { name: "Reviewer", text: "Read-only with comments." },
    { name: "Consultant", text: "External advisor with restricted access." },
  ],
};

// ---------- Vendor ----------

export const VENDOR_TENDERS = [
  {
    name: "Tender A1",
    sub: "Facility management services 2027, Company ABC",
    phase: pill("RFP", "active"),
    status: "Proposal in progress, 2 of 3 attachments ready",
    deadline: "18 Dec 2026, 8 days left",
    href: ROUTES.vendorTender,
  },
  {
    name: "Tender A3",
    sub: "Office refurbishment, Company ABC",
    phase: pill("RFQ", "active"),
    status: "Quotation not started",
    deadline: "15 Dec 2026, 5 days left",
    href: "#",
  },
];

export const VENDOR_LIBRARY = [
  { name: "Trade licence", type: "Zulassung", pill: pill("Valid", "done") },
  { name: "ISO 9001", type: "Zertifikat, valid until Mar 2028", pill: pill("Valid", "done") },
  { name: "ISO 14001", type: "Zertifikat, expires 01 Feb 2027", pill: pill("Expiring soon", "warn") },
  { name: "Liability insurance", type: "Supporting document", pill: pill("Valid", "done") },
];

export const VENDOR_NOTIFICATIONS = [
  "Tender A1: Projektbeschreibung updated to version 3. Please confirm you have read it.",
  "Tender A1: your question is still waiting for an answer.",
  "Tender A3: RFQ deadline is in 5 days.",
];

export const VENDOR_STEPS: Step[] = [
  { n: 1, code: "RFI", name: "Information", state: "Submitted 14 Nov", status: "done" },
  { n: 2, code: "RFP", name: "Proposal", state: "In progress, due 18 Dec", status: "active" },
  { n: 3, code: "RFS", name: "Specification", state: "Locked until 11 Jan 2027", status: "idle" },
  { n: 4, code: "RFQ", name: "Quotation", state: "Locked until 01 Feb 2027", status: "idle" },
];

export const VENDOR_ATTACHMENTS = [
  { name: "Zulassungen", detail: "Trade licence, from your library", pill: pill("Attached", "done"), action: "Change" },
  {
    name: "Zertifikate",
    detail: "ISO 14001 expires 01 Feb 2027, before the planned award in Mar 2027",
    pill: pill("Expires before award", "warn"),
    action: "Change",
  },
  { name: "Supporting documents", detail: "No files yet", pill: pill("Missing", "bad"), action: "Upload" },
];

export const VENDOR_DOCS = [
  { name: "Projektbeschreibung", meta: "Version 3, PDF" },
  { name: "RFP request", meta: "Evaluation criteria and format" },
  { name: "RFI answers", meta: "Published 25 Nov" },
];

export const VENDOR_TEAM = {
  members: [
    { name: "You", role: "Bid manager", access: "Edits and submits proposals", status: pill("Active", "done") },
    { name: "Finance colleague", role: "Finance", access: "Pricing fields only", status: pill("Active", "done") },
    { name: "Legal colleague", role: "Legal", access: "NDA, terms and certificates", status: pill("Invited", "warn") },
    { name: "Sales director", role: "Viewer", access: "Read only", status: pill("Active", "done") },
  ],
  roles: [
    { name: "Bid manager", text: "Manages tenders and submits proposals." },
    { name: "Finance", text: "Fills in prices and commercial terms." },
    { name: "Legal", text: "Handles NDA, terms and certificates." },
    { name: "Viewer", text: "Read-only access." },
  ],
};
