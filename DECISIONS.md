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
- **Decided by:** Assumption (task from the coordinator, Fred's go).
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

### P7: Chat-first tender creation as a standalone UI prototype

- **Decision:** The idea "upload documents, answer at most three questions, publish to matching
  vendors" is kept as a single HTML file in `prototypes/tender-chat/`, separate from the Next.js app.
  Extraction and vendor matching are simulated with sample data.
- **Decided by:** Assumption (a quick way to test the idea before wiring it to the Claude API).
- **Consequence:** It is not part of the demo path yet. To make it real, the extraction step must
  call Claude server-side through `src/lib/claude.ts`, and the vendors must come from the app's data.
