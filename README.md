# Tender Management

> Simple, fast tender management for all players.

Built by Team 6 at the Claude Impact Lab Munich (10 December 2026).

## Problem

_TODO: One sentence on the problem and who it helps._

First context for *what* we build: the building blocks from the workshop in
[docs/tender-building-blocks.md](docs/tender-building-blocks.md).

## What it does

_TODO: Short description of the demo flow._

## How Claude is used

Claude is called server-side only (`src/lib/ai.ts`, via `parseClaude` in `src/lib/claude.ts`);
the API key never reaches the browser.

- **Draft a tender** (`/owner/tenders/new`): the tender owner pastes a project description and can
  attach PDFs or images. Claude fills the RFx fields, the four stages (RFI, RFS, RFP, RFQ), the
  evaluation criteria with weights and the questions to vendors with measurable acceptance criteria.
  Everything stays editable in the form.
- **Check every vendor answer** (runs automatically when a vendor submits; the owner can re-run
  "Check with Claude" on the evaluation page): Claude checks each answer and attachment against
  its acceptance criterion and the project description (Met / Partly / Not met / Unclear, with a
  reason), proposes a score of 0 to 10 per criterion and writes a short summary.
- The tender owner sets the final scores; Claude only proposes (`DECISIONS.md`, A2).

## Data and privacy

- All data lives in one SQLite file `data/app.db` on the server (ignored by git); uploads in
  `data/uploads`. On Fly.io the disk is ephemeral: after a restart the demo data is seeded again.
- Data sent to Claude: the tender texts and the vendor's answers and attachments, only when a
  draft or a check runs. Every call is logged (purpose, tokens, cost) at `/protokoll`.
- Passwords and one-time set-up links are stored only as scrypt hashes; sessions are signed
  cookies; 5 wrong passwords lock an account for 15 minutes.
- Each vendor sees only its own tenders and responses; other vendors never see a submission.

## Getting started

Requirements: Node.js 22 or newer (the app uses the built-in `node:sqlite`).

```bash
npm install
cp .env.example .env.local   # set ANTHROPIC_API_KEY and DEMO_PASSWORD
npm run dev
```

Open http://localhost:3000 and sign in. Without `ANTHROPIC_API_KEY` the app runs; only the Claude
steps show a clear message. Without `DEMO_PASSWORD` a random password is printed to the server log.
Delete `data/` to start again with fresh demo data.

### Demo accounts (all fictional)

| Account | Role | Sees |
| --- | --- | --- |
| owner@example.com | Tender owner (Beratungsfirma XY) | Tenders, vendors, evaluation, award |
| client@example.com | Client (Company ABC) | Its tenders, read-only |
| vendor.a@example.com | Vendor A | Its tenders, answers, document library |
| vendor.c@example.com | Vendor C | Same, for Vendor C |
| vendor.b@example.com | Vendor B | No password yet: the owner creates a one-time link on "Vendors" |

### Demo path

1. Owner: open RFX-2026-001 (solar park, RFP stage open). Stage tabs show the fields of each stage.
2. Vendor C: answer the RFP questions, attach documents, submit; Claude checks the answers.
3. Owner: "Evaluate vendors" shows answers side by side, Claude's checks and proposed scores;
   set final scores and award.
4. Vendor B: set the password via the link, accept participation, confirm NDA and no conflict
   of interest (stored with name, time and NDA version).

## Libraries

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, zod, `@anthropic-ai/sdk`,
Node's built-in `node:sqlite` and `node:crypto` (scrypt). Playwright for the demo recording.

## Team

_TODO: Team members._

## License

MIT, see [LICENSE](LICENSE).
