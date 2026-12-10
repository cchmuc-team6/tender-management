# Decisions

Each entry: what was decided, who decided it (team, organizer rule or assumption), and its consequence.

## Domain

### D1: Workshop building blocks are the starting scope

- **Decision:** The card sorting from the workshop (`docs/tender-building-blocks.md`) is the first
  context for *what* we build.
- **Decided by:** Team.
- **Consequence:** Scope questions start from these stakeholders, roles and artifacts; the open
  points listed there still need answers.

### D2: Pitch sentence

- **Decision:** "Simple, fast tender management for all players."
- **Decided by:** Team.
- **Consequence:** Tagline at the top of `README.md`; opens the demo.

### D3: Meaning of the four tender request types

- **Decision:** The tool supports the four request types from the workshop, with these meanings:
  - **RfI (Request for Information):** non-binding market survey; who are the vendors and what can
    they do. Usually without prices; used to shortlist vendors.
  - **RfS (Request for Specification):** clarify and fix the requirements / specification of the
    service. We follow the workshop card ("Specification"), not the other common reading
    "Request for Solution".
  - **RfP (Request for Proposal):** formal proposal against defined requirements (solution,
    approach, team, references, price); evaluated on several criteria.
  - **RfQ (Request for Quotation):** price quote for a fully specified scope; price is the main
    criterion.
- **Decided by:** Assumption (based on the workshop cards in `docs/tender-building-blocks.md`);
  to be confirmed by the team.
- **Consequence:** Each type can get its own template, fields and evaluation criteria in the tool.
  Still open: whether the types run as a fixed sequence (e.g. RfI → RfS → RfP → RfQ) or are
  chosen per tender, and which evidence (approvals, supporting documents, certificates) each type
  requires.

### D4: Demo scenario is a solar power plant (PV) procurement

- **Decision:** The demo uses the procurement of a ground-mounted solar power plant as its example
  tender. The client (AG) is the project developer / plant owner buying the plant and its
  services; the state support auction (EEG tender by the Bundesnetzagentur) is out of scope.
- **Why:** A PV plant has several parallel work packages (EPC, modules, inverters, mounting
  structure / trackers, grid connection, battery storage, O&M), clear comparable numbers
  (price per Wp, yield forecast P50/P90, performance ratio, degradation, warranties) and well
  defined evidence (e.g. IEC 61215 / IEC 61730 for modules, IEC 62446 for commissioning, unit
  and plant certificates under VDE-AR-N 4110 / 4120 for grid connection). This fits the
  "Evidence" box of the workshop building blocks and lets the demo show all four request types:
  - **RfI:** which EPC contractors or module makers have capacity and references.
  - **RfS:** the specification (size in MWp/MWac, layout, component classes, grid connection,
    required performance ratio).
  - **RfP:** full EPC or O&M proposals with concept, schedule, guarantees and price.
  - **RfQ:** price quotes for fully specified components (e.g. modules in EUR/Wp).
- **Decided by:** Team.
- **Consequence:** Demo data, templates and Claude prompts are written for this scenario first
  (e.g. "20 MWp ground-mounted PV in Bavaria, 20 kV grid connection"). Claude features to show:
  draft an RfS from a short project description, compare incoming offers, and check required
  certificates for gaps. Demo data is fictional; no real company data. Other domains are
  possible later but not built for the demo.
- **Applied (prototype):** `src/lib/demo-data.ts` and the page texts now use this scenario: Tender A1
  "Solarpark Hofwiesen 20 MWp: EPC contract" (RFP), A2 O&M services (RFI), A3 transformer stations
  20 kV (RFQ), A0 yield assessment and soil survey (awarded). Company ABC and Vendors A to C keep
  the workshop names. The name "Solarpark Hofwiesen", all prices (EUR/kWp), performance ratios
  and certificate gaps are invented for the demo (assumption).

### D5: README problem statement and data overview

- **Decision:** The README states the problem as scattered tender work (e-mail, shared drives,
  spreadsheets) for tender owners and vendors, describes the demo flow with the PV scenario, and
  lists in one table where each kind of data is processed and stored.
- **Decided by:** Assumption (drafted by Claude from the workshop context and the code); to be
  confirmed by the team.
- **Consequence:** The problem sentence and the data table are ready for the demo; the team only
  adds its names. The data table must be updated when the prototype starts saving data.

### D6: Product name and pitch

- **Decision:** The product is called **Tender in the Pocket**. The pitch addresses tender owners,
  vendors, consultants and management separately; the two-minute demo script follows the
  organizers' structure (problem, product running, built with Claude, what comes next).
  Script in `docs/pitch.md`.
- **Decided by:** Team (name); pitch text drafted by Claude (assumption, to be confirmed).
- **Consequence:** README, pitch and demo use the new name. The app UI
  was renamed as well (header, start screen, sign-in, browser title).

### D7: Pitch as a page inside the app, only the evaluation runs live

- **Decision:** The pitch is the route `/pitch` in the app, not a slide file: six full-screen
  sections (title, problem, scenario, live evaluation, built with Claude, next steps), navigated
  with the arrow keys. Only the evaluation section calls Claude live, through the same API route as
  the evaluation screen; everything else is static.
- **Decided by:** Team, knowing the organizer rule "no slides" for the demo; to be cleared with the
  organizers before it is used in the jury demo.
- **Consequence:** The live part needs `ANTHROPIC_API_KEY` on the server; without it the section
  shows a clear message. "Open the app" leads from the pitch into the product.

## Technical

### T1: Stack

- **Decision:** Next.js with TypeScript (App Router, Node 22); official `@anthropic-ai/sdk`,
  server-side only; SQLite via built-in `node:sqlite` in `data/app.db`; Fly.io behind Basic Auth.
- **Decided by:** Team (agreed verbally).
- **Consequence:** No extra database package or server; data is reset on Fly restarts and
  re-seeded, which is enough for the demo. Details in `CLAUDE.md`, section "Stack".

### T2: Start from a prepared skeleton

- **Decision:** The app starts from a Next.js skeleton that one team member prepared before the event
  (Claude building blocks, request log, Basic Auth, Fly config, optional SQLite, Playwright templates).
  It is brought in as one separate commit and only contains boilerplate, no product logic.
- **Decided by:** Team, by merging the pull request that adds it.
- **Consequence:** Working app and deployment path within minutes; everything built for the tender
  use case comes in later commits. The organizers allowed boilerplate and templates (mail of 5 Dec).
  How it works: `docs/skeleton.md`.

## Prototype

### P1: Click-through prototype of the UI draft

- **Decision:** A clickable prototype of the TenderPortal UI draft
  (`docs/pm/tender-portal-ui-draft.html` on branch `claude/confident-maxwell-psi6ci`, 12 screens).
  Each screen is its own Next.js route (`/owner/...`, `/vendor/...`), navigation follows the draft.
  It is not the final application.
- **Decided by:** Assumption (task and go-ahead from the coordinator).
- **Consequence:** The team can click through both roles and discuss scope on real pages;
  buttons without a target in the draft do nothing.

### P2: Role choice without sign-in

- **Decision:** The start screen picks the role; the sign-in form accepts anything and opens the
  role's home page.
- **Decided by:** Assumption.
- **Consequence:** No accounts or sessions yet; Basic Auth from the skeleton still guards the
  deployed app.

### P3: Sample data in code, no database

- **Decision:** All tenders, vendors, scores and texts come from `src/lib/demo-data.ts`; SQLite
  is not used by the prototype. Inputs (stages, checkboxes, award choice) only live in the page.
- **Decided by:** Assumption.
- **Consequence:** Nothing is saved; a reload resets every screen. The data model
  (`docs/data-model.md` on branch `claude/inspiring-dirac-rnhwd4`) is not wired in yet.

### P4: One Claude call on the evaluation screen

- **Decision:** "Ask Claude for a recommendation" sends the sample score sheet and notes to
  Claude (structured output via `parseClaude`) and pre-fills the award reasons and the risks.
- **Decided by:** Assumption (the task allowed one call where cheap).
- **Consequence:** Claude is part of the product from the start. Without `ANTHROPIC_API_KEY` the
  app still runs; only this button shows a message. Only sample data is sent, nothing from the
  browser.

### P5: The prototype starts without any configuration

- **Decision:** `npm install && npm run dev` is enough; `.env.local` is optional and only needed
  for the Claude features. `package.json` requires Node 22 or newer.
- **Decided by:** Coordinator.
- **Consequence:** Every team member can start it without asking; setup is in `README.md`.

### P6: Skeleton example moved to `/example`

- **Decision:** The skeleton's start page (streaming and extraction example) moved from `/` to
  `/example`; `/` is now the TenderPortal start screen.
- **Decided by:** Assumption.
- **Consequence:** The example still proves the Claude building blocks and can be deleted later.
