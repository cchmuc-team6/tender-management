# Tender in the Pocket (TeiPo)

> Simple, fast tender management for all players.

A tender management tool, built by the TeiPo DevTeam at the Claude Impact Lab Munich (10 December 2026).

## Problem

Tenders run through e-mail, shared drives and spreadsheets: the tender owner loses track of which
vendor answered which request (RfI, RfS, RfP, RfQ), which certificates are missing or expire, and
why a vendor was chosen. Vendors lose time on the same paperwork in every tender. Tender in the Pocket (TeiPo) gives
both sides one place for the whole process, and Claude does the reading and comparing.

First context for *what* we build: the building blocks from the workshop in
[docs/tender-building-blocks.md](docs/tender-building-blocks.md).

## What it does

A tender owner drops the documents they have (requirements PDF, a photo of a handwritten note, emails)
into a chat. Claude drafts the tender beside the chat, asks at most three questions and suggests matching
vendors. One click publishes it as a full tender with stage, criteria and questions to vendors; vendors
answer in the portal, Claude checks every answer, and the owner evaluates and awards.

## How Claude is used

Claude is called server-side only (`src/lib/ai.ts`, via `parseClaude` in `src/lib/claude.ts`);
the API key never reaches the browser.

- **Start a tender in a chat** (`/owner/tenders/chat`, `src/lib/tender.ts`): Claude reads the uploaded
  documents (PDF, images, Word, text), drafts the tender and asks at most 3 questions; after the answers it
  merges them in and scores every vendor of the pool (0-100, with a reason). "Publish" stores the tender
  with an open RFP stage, criteria and questions and invites the chosen vendors (`src/lib/chat-store.ts`).
- **Draft a tender with the advanced form** (`/owner/tenders/new`): the tender owner pastes a project description and can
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
- Documents uploaded in the chat are sent once to Claude and not stored; the draft and the vendor
  invitations are stored in SQLite.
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

Open http://localhost:3000 and sign in (the owner email is prefilled). Without `ANTHROPIC_API_KEY` the app runs; only the Claude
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

1. Owner: "Start a new tender with Claude", upload `samples/solar-park-requirements.pdf` and
   `samples/mayor-note.jpg`, answer the questions, keep the suggested vendors, publish. The new
   tender opens with its RFP stage, criteria and questions; Vendor A and Vendor C are invited.
2. Owner: open RFX-2026-001 (solar park, RFP stage open). Stage tabs show the fields of each stage.
3. Vendor C: answer the RFP questions, attach documents, submit; Claude checks the answers.
4. Owner: "Evaluate vendors" shows answers side by side, Claude's checks and proposed scores;
   set final scores and award.
5. Vendor B: set the password via the link, accept participation, confirm NDA and no conflict
   of interest (stored with name, time and NDA version).

## Libraries

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, zod, `@anthropic-ai/sdk`, mammoth (Word files in the chat),
Node's built-in `node:sqlite` and `node:crypto` (scrypt). Playwright for the demo recording.

## Team

TeiPo DevTeam at the Claude Impact Lab Munich, 10 December 2026.

- Stefan: product owner and pitch
- Jaime: quality manager and process owner
- Micha: domain expert
- Uygar: product manager
- Fred ([@hauschel](https://github.com/hauschel)): coordinator – turned the team's ideas into a build plan at the start,
  then kept the team building and deploying in short iterations; set up the app skeleton and hosting with Claude

Most commits were written with Claude Code, so GitHub's contributor list shows "claude"
instead of the people who wrote them.

## How we planned

At the start we mapped the tender process on cards: the tender owner and the consultancy on top, the tender
portal with its workflow in the middle, the vendors below with the documents they submit (approvals, certificates,
supporting documents), and the request types RfI, RfP, RfS and RfQ on the left. From this board we built and
deployed in short iterations.

![Planning board from the morning of the hackathon](docs/planning-board.jpg)

## License

MIT, see [LICENSE](LICENSE).
