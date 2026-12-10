# Tender Management

> Simple, fast tender management for all players.

Built by Team 6 at the Claude Impact Lab Munich (10 December 2026).

## Problem

Today's tender portals are complex: a tender owner needs a lot of time to learn them before
publishing a single tender. We help tender owners go from "a pile of documents" to "a published
tender with the right vendors invited" in a few minutes, without procedure jargon.

First context for *what* we build: the building blocks from the workshop in
[docs/tender-building-blocks.md](docs/tender-building-blocks.md).

## What it does

Demo line: start screen → **Start a new tender with Claude** (`/owner/tenders/new`). One chat, three steps:

1. **Upload**: drop in whatever you have (PDF, Word, text, CSV, images) plus an optional note.
2. **Answer at most 3 questions**: Claude drafts the tender and asks only what is absolutely needed
   to publish (budget, deadline, a hard must-have). Each question has clickable answers; type your own or skip.
3. **Pick vendors and publish**: Claude merges the answers into the tender and scores every vendor in
   the pool (0-100) with a one-line reason. Good fits (60%+) are preselected; one click publishes.

The published tender then appears at the top of the owner's tender list (`/owner`).
The other portal screens are a click-through frame with sample data.

## How Claude is used

- New tender (chat), two calls in `src/lib/tender.ts` on top of `parseClaude`:
  - `POST /api/tenders/analyze`: reads all documents (PDFs and images natively, Word via text
    extraction), drafts the tender and picks the 0-3 most critical open questions.
  - `POST /api/tenders/finalize`: merges the owner's answers into the tender and scores each vendor
    in the pool with a reason.
- Evaluation screen: "Ask Claude for a recommendation" sends the score sheet and the notes from
  the tender file to Claude (`src/app/api/evaluation/recommend/route.ts`). Claude returns a
  recommended vendor, a draft of the reasons for the award decision and risks to clarify first.
  The tender owner stays in charge and can change everything.

## Data and privacy

- **Uploaded documents** are sent once to the Claude API (Anthropic) and are **not stored**; only
  their file names are kept. The request log (`/protokoll`) keeps sizes and hashes, not contents.
- **Tender drafts, answers and invitations** are stored in SQLite (`data/app.db`) on the app server.
- **Vendor pool**: 14 fictional vendors seeded in `src/lib/db.ts`. `POST /api/reset` empties all
  tables and seeds the pool again.
- The chat page states this below the chat.

## Getting started

Current state: the chat flow for a new tender (DECISIONS.md, D5) inside a click-through prototype
of the TenderPortal UI with sample data (P1).

Requirements: Node.js 22 or newer (the skeleton uses the built-in `node:sqlite`).

```bash
npm install
npm run dev
```

Open http://localhost:3000. No `.env.local` is needed: every screen works without it.

Optional, only for the Claude features (new tender chat, "Ask Claude for a recommendation" on
the evaluation screen, and the skeleton example at `/example`):

```bash
cp .env.example .env.local   # then set ANTHROPIC_API_KEY
```

Restart `npm run dev` afterwards. To click through the chat without a key, start with
`MOCK_CLAUDE=1 npm run dev` (canned answers, marked "Mock mode"; never for the demo). Without the key, these buttons show a clear message instead
of a result. Leave `BASIC_AUTH_*` empty to run without login locally.

### Sample documents

`samples/` holds invented test documents for the chat (no real company data):

- `solar-park-requirements.pdf`: one-page statement of requirements for a solar park on a former landfill (main demo case).
- `mayor-note.jpg`: photo-style handwritten note with budget cap and deadline; upload it together with the PDF to show that Claude reads images too.
- `short-request.txt`: short plain-text fallback.

### Screens

Start at http://localhost:3000 and pick a role; there is no real sign-in.

| Screen | URL |
| --- | --- |
| Start (pick a role) | http://localhost:3000/ |
| Sign in, tender owner | http://localhost:3000/owner/sign-in |
| Sign in, vendor | http://localhost:3000/vendor/sign-in |
| Tender owner: tender list | http://localhost:3000/owner |
| Tender owner: Tender A1 detail | http://localhost:3000/owner/tenders/a1 |
| Tender owner: evaluation and award (calls Claude) | http://localhost:3000/owner/tenders/a1/evaluation |
| Tender owner: new tender, chat with Claude (demo line) | http://localhost:3000/owner/tenders/new |
| Tender owner: published tender | http://localhost:3000/owner/tenders/published/1 |
| Tender owner: advanced setup (stages, rules) | http://localhost:3000/owner/tenders/setup |
| Tender owner: team and roles | http://localhost:3000/owner/team |
| Vendor: my tenders | http://localhost:3000/vendor |
| Vendor: terms of participation (Tender A2) | http://localhost:3000/vendor/tenders/a2/terms |
| Vendor: submission (Tender A1) | http://localhost:3000/vendor/tenders/a1 |
| Vendor: company team | http://localhost:3000/vendor/team |
| Claude calls and costs (request log) | http://localhost:3000/protokoll |

## Libraries

- Next.js, React, TypeScript, Tailwind CSS
- `@anthropic-ai/sdk` (Claude API), `zod` (structured outputs)
- `mammoth` (Word to text)
- Node's built-in `node:sqlite`
- Playwright (demo recording), ESLint

## Team

_TODO: Team members._

## License

MIT, see [LICENSE](LICENSE).
