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
