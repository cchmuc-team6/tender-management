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

Numbering note: D3, D4 and T2 to T4 are already used on other team branches
(`claude/brave-turing-iudm5z`, `claude/gracious-wright-t0ki8g`), so the data model entries start at D5 and T5.

### D5: One RFx record across all stages, portal like Power Pages

- **Decision:** One `RFx` record per tender ID holds all fields of all stages (RFI, RFS, RFP, RFQ).
  The Tender Owner works like in Dynamics / Power Pages: a view lists tenders and vendors; opening a
  record shows the form (fields of the selected stage) and the documents. Stages are configured per
  tender in `RFxStage` (on/off, order, deadline, status).
- **Decided by:** Team.
- **Consequence:** `FieldConfig` decides which fields the form shows and requires per stage. Lists
  (questions, answers, documents, scores) are child tables. See `docs/data-model.md`.
- **Open:** Branch `claude/gracious-wright-t0ki8g` (its D3) proposes a chat-first flow that hides the
  stages. The team still has to decide which flow the demo shows.

### D6: General RFx fields as columns, domain fields in `spec_json`

- **Decision:** Fields every tender needs are columns of `RFx`. Domain fields of the demo scenario
  (solar park: MWp, MWac, kV, performance ratio, required norms, ...) live in one JSON column
  `spec_json`. `FieldConfig` describes every field: storage (column or JSON), type, unit, choices, stages.
- **Decided by:** Team.
- **Consequence:** Another domain needs a new field configuration, not a schema change. SQLite's
  built-in JSON functions are enough; the code validates JSON values against `FieldConfig`.

### D7: Questions to vendors per stage

- **Decision:** Each stage has its own questions to the vendors (`StageQuestion`), optionally with an
  acceptance criterion and linked to a weighted evaluation criterion. Vendors answer per question (`Answer`).
- **Decided by:** Team.
- **Consequence:** The fixed fields of the UI draft's submission screen (proposal title, price, start
  date, ...) become RFP questions. Comparing vendors means comparing answers to the same question.

### D8: Claude fills the RFx and checks every answer

- **Decision:** Claude fills the RFx from the project description and drafts the stage questions with
  acceptance criteria. After a vendor submits, Claude checks each answer against its acceptance
  criterion (`AIAssessment`: result, rationale, quote) and proposes a score per evaluation criterion
  (`CriterionScore.ai_score`).
- **Decided by:** Team.
- **Consequence:** The Tender Owner sees vendors side by side with Claude's assessment.

### D9: Three roles on the user, access through the organization

- **Decision:** Roles are `TENDER_OWNER`, `CLIENT` (Auftraggeber) and `VENDOR`, stored on the user;
  every user belongs to an organization. Tender Owner sees the tenders he owns; Client sees the tenders
  of his organization; Vendor sees only tenders his organization takes part in, and only own responses.
- **Decided by:** Team.
- **Consequence:** No role or membership tables; access follows from `RFx.owner_user_id`,
  `RFx.client_org_id` and `VendorParticipation`. More roles (evaluator, finance, ...) are a next step;
  the UI draft's team screens are not needed for the demo.

### D10: One sign-in, the role decides the menu

- **Decision:** No "who are you" start screen. Everyone signs in the same way; the role decides which
  menu entries appear on the left.
- **Decided by:** Team.
- **Consequence:** Replaces P2 (role choice without sign-in) once real accounts exist.

### D11: Tender Owner creates vendor organizations and users

- **Decision:** The Tender Owner creates the vendor organization and its user. The vendor sets the
  password through a one-time link (`PasswordSetup`). Passwords and tokens are stored only as salted hashes.
- **Decided by:** Team.
- **Consequence:** Nobody but the vendor knows the password. For the demo the link is shown on screen;
  no email is sent. Password reset is a next step.

### D12: NDA confirmation is traceable

- **Decision:** Before a vendor sees the documents, the vendor user confirms the NDA and the absence of
  a conflict of interest. Each confirmation stores user, time and document version (`ParticipationConsent`).
- **Decided by:** Team.
- **Consequence:** Records are written once and never changed.

### A1: Client has read-only access (assumption)

- **Decision:** The Client sees the same view and form as the Tender Owner, read-only.
- **Decided by:** Assumption, to be confirmed by the team.
- **Consequence:** Only the Tender Owner edits, scores and awards.

### A2: Tender Owner confirms Claude's scores (assumption)

- **Decision:** Claude's scores are proposals; the Tender Owner sets the final score
  (`CriterionScore.final_score`, `scored_by_user_id`).
- **Decided by:** Assumption, to be confirmed by the team.
- **Consequence:** Human in the loop for the award; traceable who decided.

### D13: README problem statement and data overview

- **Decision:** The README states the problem as scattered tender work (e-mail, shared drives,
  spreadsheets) for tender owners and vendors, describes the demo flow with the PV scenario, and
  lists in one table where each kind of data is processed and stored.
- **Decided by:** Assumption (drafted by Claude from the workshop context and the code); to be
  confirmed by the team.
- **Consequence:** The problem sentence and the data table are ready for the demo; the team only
  adds its names. The data table must be updated when the prototype starts saving data.

### D14: Product name and pitch

- **Decision:** The product is called **Tender in the Pocket**. The pitch addresses tender owners,
  vendors, consultants and management separately; the two-minute demo script follows the
  organizers' structure (problem, product running, built with Claude, what comes next).
  Script in `docs/pitch.md`.
- **Decided by:** Team (name); pitch text drafted by Claude (assumption, to be confirmed).
- **Consequence:** README, pitch and demo use the new name. The app UI
  was renamed as well (header, start screen, sign-in, browser title).

### D15: Pitch as a page inside the app, only the evaluation runs live

- **Decision:** The pitch is the route `/pitch` in the app, not a slide file: six full-screen
  sections (title, problem, scenario, live evaluation, built with Claude, next steps), navigated
  with the arrow keys. Only the evaluation section calls Claude live, through the same API route as
  the evaluation screen; everything else is static.
- **Decided by:** Team, knowing the organizer rule "no slides" for the demo; to be cleared with the
  organizers before it is used in the jury demo.
- **Consequence:** The live part needs `ANTHROPIC_API_KEY` on the server; without it the section
  shows a clear message. "Open the app" leads from the pitch into the product.
- **Update (merge into `demo-merged`):** `/pitch` was removed together with the click-through
  prototype (P7): it read the prototype's sample data and its evaluation route, which no longer exist.
  The pitch script stays in `docs/pitch.md`.

### D16: Abbreviation TiPo

- **Decision:** **TiPo** is the short form of **Tender in the Pocket**. Written as "Tender in the
  Pocket (TiPo)" at first mention in a document, "TiPo" after that.
- **Decided by:** Team.
- **Consequence:** The README title and problem statement introduce it. The app UI keeps the full
  name; the deprecated `docs/pitch.md` is not changed.
- **Update:** The short form was first "TeiPo" and is now "TiPo" everywhere (app, README, pitch
  deck and script; files renamed to `docs/tipo-pitch-deck.pdf` and `docs/tipo-pitch-script.md`).
  Spelling chosen by Claude (assumption) from the team's request "change teipo to tipo".

### D17: The assistant is called TiPo in the app

- **Decision:** Every visible "Claude" in the app is replaced by "TiPo": buttons, headings, status
  texts, error messages and the privacy notices. The privacy notices now say data is sent "to TiPo"
  and no longer name Claude or Anthropic.
- **Decided by:** Team (Claude advised keeping the provider in the privacy notices).
- **Consequence:** In the app, users no longer see that their data goes to the Anthropic API. This
  conflicts with the product rule "show where data is processed and stored" in `CLAUDE.md`; the
  README sections "How Claude is used" and "Data and privacy" still name Claude and Anthropic, and the
  demo has to say that TiPo runs on Claude. Code identifiers (`claude.ts`, `parseClaude`,
  `ClaudeButton`), `ANTHROPIC_API_KEY`, dev scripts and earlier decisions keep the name Claude.

### D18: Pitch deck for audiences outside the jury

- **Decision:** An 8-slide deck `docs/tipo-pitch-deck.pdf` presents TiPo to people outside the
  jury: problem, how TiPo works, screenshots of the chat, the solar park tender and the evaluation,
  data and privacy, team and next steps. In the deck TiPo is the AI; it does not name Claude.
  The title slide no longer names the team and the event (Team 6, Claude Impact Lab Munich).
- **Decided by:** Team; text drafted by Claude.
- **Consequence:** Not used in the jury demo (organizer rule "no slides"). The "Next" list on the
  last slide is a proposal for the team to confirm. Screenshots show the demo data without a TiPo
  check, because no API key was available when they were taken.
- **Update:** `docs/tipo-pitch-script.md` is the spoken script for this deck (about 3 to 4 minutes,
  one section per slide). It replaces `docs/pitch.md` for this audience; `docs/pitch.md` stays
  deprecated.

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

### T5: Data model in SQLite

- **Decision:** SQLite schema as in `docs/data-model.md` (version 6.1, 16 tables). Password and token
  hashes use `scrypt` from `node:crypto`; `spec_json` uses SQLite's built-in JSON functions.
- **Decided by:** Team.
- **Consequence:** `src/lib/db.ts` implements this schema when the prototype moves from sample data
  (P3) to the database. No extra package is needed.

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

### P7: First working version replaces the click-through prototype

- **Decision:** The app now runs on the v6.1 data model in SQLite (`src/lib/db.ts`, seed in
  `src/lib/seed.ts`) with real sign-in, the three roles, stage forms from FieldConfig, questions,
  vendor answers with attachments, NDA records, evaluation and award. The prototype screens
  (P1–P4) and `src/lib/demo-data.ts` are removed; P2 (role choice without sign-in) is replaced by D10.
- **Decided by:** Team (request "first version based on the mockup, we want to test it").
- **Consequence:** Data is saved. Demo accounts use `DEMO_PASSWORD`. Two columns beyond the data
  model: `vendor_document.mime_type` (to send uploads to Claude) and `vendor_response.ai_summary`.

## Chat flow (merged from branch `demo-chat-flow`)

The entries below were decided on the chat branch and renumbered C1 to C8 to avoid clashes with the
data-model entries above. References inside them to D-, T- or P-numbers mean the numbering of that branch.

### C0: The chat flow feeds the data-model app

- **Decision:** The chat flow is the entry point for a new tender ("Start a new tender with Claude" on the
  owner's start page, `/owner/tenders/chat`). "Publish" creates an RFX tender in the v6.1 data model: fields
  from the draft (title, description, location, budget, contract term, evaluation method), one open RFP stage
  with the deadline, weighted evaluation criteria parsed from the draft ("Price 40%"), one question per
  must-have plus the total price (all marked "drafted by Claude"), and an invitation per chosen vendor.
  The owner then lands on the tender's detail page; vendor answers, Claude's check, evaluation and award
  run as before. The old form stays as "Advanced form" (`/owner/tenders/new`).
- **Decided by:** Team.
- **Consequence:**
  - The vendor pool for matching lives in `vendor_profile` (categories, certifications, project range) on
    VENDOR organizations; Vendor A and Vendor C (seeded with logins) get solar EPC profiles so that the demo
    can continue as a vendor. The 14 fictional pool vendors are added as organizations without users.
  - Drafts between the chat steps are stored in `chat_draft` (owner only); uploaded documents are not stored.
  - Chat API routes require a signed-in tender owner. Bridge code: `src/lib/chat-store.ts`.
  - Sign-in is prefilled with the owner's email for the demo; the password is `DEMO_PASSWORD`.

### C1: Chat-first flow, at most 3 questions, no procedure types

- **Decision:** A tender starts by uploading documents into a chat. Claude drafts the tender and asks at
  most 3 questions, only what is absolutely needed to publish. The owner then picks vendors from the
  pool and publishes. RfI / RfP / RfQ / RfS are not shown to the user.
- **Decided by:** Team.
- **Consequence:** Replaces the form-heavy setup for a new tender. Claude may ask fewer than 3
  questions (even none) when the documents are complete. The workshop artifacts in `docs/` stay as
  domain background.

### C2: Vendor matching by Claude over a fictional pool

- **Decision:** Claude scores every vendor in the pool (0-100, with a reason); vendors from 60% are
  preselected, from 40% shown. The pool is 14 fictional vendors seeded in `src/lib/db.ts`.
- **Decided by:** Team (pool content: assumption for the demo).
- **Consequence:** No real company data in the repo. Matching sends the whole pool in one prompt,
  which is fine for a demo pool but needs pre-filtering for a large real pool.

### C3: The tender builds itself beside the chat

- **Decision:** The chat flow takes over the presentation of the `prototype-tender-chat` branch
  (`prototypes/tender-chat/index.html`): chat on the left, a "Tender draft" pane on the right that starts
  with "Your tender builds itself here", fills in section by section once Claude answers, marks missing
  facts as "open, I will ask", flashes the sections the owner's answers changed and lists the matched
  vendors with score bars and a publish button. Only the presentation is taken over; the logic stays
  the real one (`src/lib/tender.ts`, `/api/tenders/analyze|finalize|publish`). Left out: source tags per
  fact, editable fields, sample documents, budget presets and the post-publish vendor status.
- **Decided by:** Team.
- **Consequence:** The waits (measured about 18 s for analyze and 13 s for finalize) are filled by a
  "Claude is reading your documents" bubble with timed step labels and a seconds counter, plus skeleton
  lines in the pane. The labels advance on a timer, not on real progress; no extra Claude call, no streaming (T5).

### C4: Two structured Claude calls, documents not stored

- **Decision:** `analyze` and `finalize` (`src/lib/tender.ts`) are two `parseClaude` calls with
  Zod-validated structured output, server-side only. PDFs and images go to Claude natively; `.docx` is
  converted to text with mammoth. Uploaded files are not stored, only their names; the request log
  (`/protokoll`) keeps only sizes and hashes of the documents.
- **Decided by:** Team.
- **Consequence:** Predictable JSON for the UI; the question limit is enforced in code too. Each
  step takes a few seconds to a minute depending on document size. Upload limit 20 MB in total
  (the proxy buffers at most 21 MB).

### C5: Mock mode for offline UI testing

- **Decision:** `MOCK_CLAUDE=1` returns canned results instead of calling Claude; the chat page shows
  a "Mock mode" badge.
- **Decided by:** Assumption (for testing without an API key).
- **Consequence:** The demo must run with mock mode off, so Claude really runs at runtime.

### C6: No streaming in the chat flow

- **Decision:** The draft and the questions arrive as one structured answer, not streamed.
- **Decided by:** Assumption (coordinator's condition: only if it fits in 15 minutes without a
  longer total time).
- **Consequence:** The UI shows a "Reading your documents…" indicator while Claude works.
  Streaming would need the draft as a tool call after streamed text; possible later.

### C8: Invented sample documents for the demo

- **Decision:** `samples/` contains a one-page PDF, a photo-style note and a short text file for the solar park
  case, all invented. The PDF plus the note is the demo input.
- **Decided by:** Team.
- **Consequence:** Anyone can run the chat on Fly without bringing documents. Claude combines both files
  (it asks whether the budget cap from the note also covers the optional maintenance from the PDF).

### C7: Low effort for both chat steps

- **Decision:** `analyzeDocuments` and `finalizeTender` call Claude with `effort: "low"` instead of `"medium"`.
- **Decided by:** Team (the demo has two minutes).
- **Consequence:** Measured with the sample PDF and note: analyze 10 s instead of 16.5 s, finalize 7.5 s instead
  of 13 s. The questions stayed specific to the case.

### C9: Submission deadline and completion date are separate; deadlines lie in the future

- **Decision:** The chat draft has two dates instead of one `deadline`: `submission_deadline` (offers due)
  and `completion_date` (delivery, go-live or commissioning). The server passes today's date to both
  Claude calls; a submission deadline that is not after today is set to null, so Claude asks for it.
  An answer about the deadline goes into `submission_deadline`. On publish it becomes the deadline of
  the RFP stage, and `completion_date` becomes `commissioning_date`.
- **Decided by:** Team, from the review of PR #7 (past deadline proposed; "Deadline" showed the
  commissioning date and the answer to the deadline question was lost).
- **Consequence:** Drafts saved before this change show both dates as open. `bin/` (Eclipse output)
  is excluded in `tsconfig.json`, otherwise a stale copy of `src` breaks the type check.

### D-pitch: `docs/pitch.md` marked as deprecated

- **Decision:** `docs/pitch.md` describes the earlier click-through prototype. It is marked as deprecated and no
  longer linked from the README; the README section "What it does" describes the demo path.
- **Decided by:** Team.
- **Consequence:** Readers of the repo are not sent to pages that no longer exist.
