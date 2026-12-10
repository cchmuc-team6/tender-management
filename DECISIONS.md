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

### D3: Chat-first flow, at most 3 questions, no procedure types

- **Decision:** A tender starts by uploading documents into a chat. Claude drafts the tender and asks at
  most 3 questions, only what is absolutely needed to publish. The owner then picks vendors from the
  pool and publishes. RfI / RfP / RfQ / RfS are not shown to the user.
- **Decided by:** Team.
- **Consequence:** Replaces the form-heavy setup for a new tender. Claude may ask fewer than 3
  questions (even none) when the documents are complete. The workshop artifacts in `docs/` stay as
  domain background.

### D4: Vendor matching by Claude over a fictional pool

- **Decision:** Claude scores every vendor in the pool (0-100, with a reason); vendors from 60% are
  preselected, from 40% shown. The pool is 14 fictional vendors seeded in `src/lib/db.ts`.
- **Decided by:** Team (pool content: assumption for the demo).
- **Consequence:** No real company data in the repo. Matching sends the whole pool in one prompt,
  which is fine for a demo pool but needs pre-filtering for a large real pool.

### D5: The chat flow is the demo line

- **Decision:** The live demo shows the chat flow: start screen, "Start a new tender with Claude",
  upload, at most 3 questions, vendor scores, publish, the tender in the owner's list.
  The other portal screens (P1) stay as the frame around it, but are not part of the 2-minute demo.
- **Decided by:** Team.
- **Consequence:** The chat replaces "New tender" (`/owner/tenders/new`); the old setup form moved
  to `/owner/tenders/setup` ("Advanced setup"). Work goes into keeping this path stable first.

### D6: The tender builds itself beside the chat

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

### T3: Two structured Claude calls, documents not stored

- **Decision:** `analyze` and `finalize` (`src/lib/tender.ts`) are two `parseClaude` calls with
  Zod-validated structured output, server-side only. PDFs and images go to Claude natively; `.docx` is
  converted to text with mammoth. Uploaded files are not stored, only their names; the request log
  (`/protokoll`) keeps only sizes and hashes of the documents.
- **Decided by:** Team.
- **Consequence:** Predictable JSON for the UI; the question limit is enforced in code too. Each
  step takes a few seconds to a minute depending on document size. Upload limit 20 MB in total
  (the proxy buffers at most 21 MB).

### T4: Mock mode for offline UI testing

- **Decision:** `MOCK_CLAUDE=1` returns canned results instead of calling Claude; the chat page shows
  a "Mock mode" badge.
- **Decided by:** Assumption (for testing without an API key).
- **Consequence:** The demo must run with mock mode off, so Claude really runs at runtime.

### T5: No streaming in the chat flow

- **Decision:** The draft and the questions arrive as one structured answer, not streamed.
- **Decided by:** Assumption (coordinator's condition: only if it fits in 15 minutes without a
  longer total time).
- **Consequence:** The UI shows a "Reading your documents…" indicator while Claude works.
  Streaming would need the draft as a tool call after streamed text; possible later.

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
- **Consequence:** Nothing is saved; a reload resets every screen. Exception since D5: the chat
  flow stores tenders, vendors and invitations in SQLite, and published tenders appear in the
  owner's list above the sample rows. The data model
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

### P8: Invented sample documents for the demo

- **Decision:** `samples/` contains a one-page PDF, a photo-style note and a short text file for the solar park
  case, all invented. The PDF plus the note is the demo input.
- **Decided by:** Team.
- **Consequence:** Anyone can run the chat on Fly without bringing documents. Claude combines both files
  (it asks whether the budget cap from the note also covers the optional maintenance from the PDF).

### T6: Low effort for both chat steps

- **Decision:** `analyzeDocuments` and `finalizeTender` call Claude with `effort: "low"` instead of `"medium"`.
- **Decided by:** Team (the demo has two minutes).
- **Consequence:** Measured with the sample PDF and note: analyze 10 s instead of 16.5 s, finalize 7.5 s instead
  of 13 s. The questions stayed specific to the case.
