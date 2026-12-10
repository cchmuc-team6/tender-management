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
- **Consequence:** Replaces the form-heavy portal flow. Claude may ask fewer than 3 questions (even
  none) when the documents are complete. The workshop artifacts in `docs/` stay as domain background.

### D4: Vendor matching by Claude over a fictional pool

- **Decision:** Claude scores every vendor in the pool (0-100, with a reason); vendors from 60% are
  preselected, from 40% shown. The pool is 14 fictional vendors seeded in `src/lib/db.ts`.
- **Decided by:** Team (pool content: assumption for the demo).
- **Consequence:** No real company data in the repo. Matching sends the whole pool in one prompt,
  which is fine for a demo pool but needs pre-filtering for a large real pool.

## Technical

### T1: Stack

- **Decision:** Next.js with TypeScript (App Router, Node 22); official `@anthropic-ai/sdk`,
  server-side only; SQLite via built-in `node:sqlite` in `data/app.db`; Fly.io behind Basic Auth.
- **Decided by:** Team (agreed verbally).
- **Consequence:** No extra database package or server; data is reset on Fly restarts and
  re-seeded, which is enough for the demo. Details in `CLAUDE.md`, section "Stack".

### T2: Two structured Claude calls, documents not stored

- **Decision:** `analyze` and `finalize` are two `claude-opus-5-5` calls with Zod-validated structured
  output, server-side only, with server-side refusal fallback enabled. PDFs and images go to Claude
  natively; `.docx` is converted to text with mammoth. Uploaded files are not stored, only their names.
- **Decided by:** Team.
- **Consequence:** Predictable JSON for the UI; the question limit is enforced in code too. Each
  step takes a few seconds to a minute depending on document size.

### T3: Mock mode for offline UI testing

- **Decision:** `MOCK_CLAUDE=1` returns canned results instead of calling Claude; the header shows a
  "Mock mode" badge.
- **Decided by:** Assumption (for testing without an API key).
- **Consequence:** The demo must run with mock mode off, so Claude really runs at runtime.

### T4: Basic Auth via Next.js proxy

- **Decision:** `src/proxy.ts` enforces Basic Auth when `BASIC_AUTH_USER` and `BASIC_AUTH_PASSWORD` are set.
- **Decided by:** Team (stack decision T1: Fly.io behind Basic Auth).
- **Consequence:** Local development runs without auth; set both variables as Fly secrets.
