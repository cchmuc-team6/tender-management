# Tender in the Pocket

> Simple, fast tender management for all players.

A tender management tool, built by Team 6 at the Claude Impact Lab Munich (10 December 2026).
Two-minute pitch and demo script: [docs/pitch.md](docs/pitch.md).

## Problem

Tenders run through e-mail, shared drives and spreadsheets: the tender owner loses track of which
vendor answered which request (RfI, RfS, RfP, RfQ), which certificates are missing or expire, and
why a vendor was chosen. Vendors lose time on the same paperwork in every tender. Tender in the Pocket gives
both sides one place for the whole process, and Claude does the reading and comparing.

First context for *what* we build: the building blocks from the workshop in
[docs/tender-building-blocks.md](docs/tender-building-blocks.md).

## What it does

Demo scenario (`DECISIONS.md`, D4): Company ABC, a fictional project developer, procures the
ground-mounted solar power plant "Solarpark Hofwiesen" (20 MWp, Bavaria). All names and figures
are fictional.

1. **Tender owner, tender list** (`/owner`): all tenders of the plant (EPC contract, O&M services,
   transformer stations, yield assessment) with stage, vendors, deadlines and alerts such as a
   missing inverter unit certificate.
2. **Tender A1 detail** (`/owner/tenders/a1`): the stages RFI → RFP → RFS → RFQ, the status of each
   vendor's response, approvals and certificates, the project description, clarification questions
   and the audit trail.
3. **Evaluation and award** (`/owner/tenders/a1/evaluation`): weighted scores for price (EUR/kWp),
   technical concept and guaranteed performance ratio, references (MWp built) and certificates.
   "Ask Claude for a recommendation" drafts the award reasons and lists the risks to resolve first.
4. **Vendor view** (`/vendor/tenders/a1`): Vendor A prepares its proposal, sees which attachments
   are missing or expire before the award, and asks questions to the tender owner.

## How Claude is used

- Evaluation screen: "Ask Claude for a recommendation" sends the score sheet and the notes from
  the tender file to Claude (`src/app/api/evaluation/recommend/route.ts`). Claude returns a
  recommended vendor, a draft of the reasons for the award decision and risks to clarify first.
  The tender owner stays in charge and can change everything.
- All calls go through `src/lib/claude.ts` (official `@anthropic-ai/sdk`, server-side only,
  structured output checked with `zod`). Every call is listed with tokens and cost at `/protokoll`.

Planned next (`DECISIONS.md`, D4): draft an RfS from a short project description, compare incoming
offers, and check required certificates for gaps.

## Data and privacy

| What | Where it is processed | Where it is stored |
| --- | --- | --- |
| Tenders, vendors, scores, texts | In the app (Next.js server and browser) | In code only (`src/lib/demo-data.ts`); fictional sample data |
| Inputs on the screens (stages, checkboxes, award choice) | In the browser | Nowhere: a reload resets them |
| Award recommendation | Sent from the server to the Anthropic API (Claude); only the sample score sheet and notes, nothing typed in the browser | Not stored by the app beyond the request log |
| Request log (prompts, answers, tokens, cost) | On the server | In memory and in `protokoll/` on the server's disk (last 100 calls, file contents replaced by size and hash); ignored by git |
| `ANTHROPIC_API_KEY`, Basic Auth credentials | On the server only, never in the browser | `.env.local` locally, Fly.io secrets when hosted; never in the repo |
| SQLite database (`data/app.db`) | Prepared by the skeleton, not used by the prototype yet | Server disk; ignored by git |

Hosting: Fly.io, region Frankfurt (`fra`), every page and API route behind Basic Auth
(`src/proxy.ts`).

## Getting started

Current state: a click-through prototype of the Tender in the Pocket UI with fixed sample data
(see `DECISIONS.md`, P1).

Requirements: Node.js 22 or newer (the skeleton uses the built-in `node:sqlite`).

```bash
npm install
npm run dev
```

Open http://localhost:3000. No `.env.local` is needed: every screen works without it.

Optional, only for the Claude features ("Ask Claude for a recommendation" on the evaluation
screen, and the skeleton example at `/example`):

```bash
cp .env.example .env.local   # then set ANTHROPIC_API_KEY
```

Restart `npm run dev` afterwards. Without the key, these buttons show a clear message instead
of a result. Leave `BASIC_AUTH_*` empty to run without login locally.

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
| Tender owner: set up tender | http://localhost:3000/owner/tenders/new |
| Tender owner: team and roles | http://localhost:3000/owner/team |
| Vendor: my tenders | http://localhost:3000/vendor |
| Vendor: terms of participation (Tender A2) | http://localhost:3000/vendor/tenders/a2/terms |
| Vendor: submission (Tender A1) | http://localhost:3000/vendor/tenders/a1 |
| Vendor: company team | http://localhost:3000/vendor/team |
| Claude calls and costs (request log) | http://localhost:3000/protokoll |
| Pitch with live evaluation (arrow keys, calls Claude) | http://localhost:3000/pitch |

## Libraries

- [Next.js](https://nextjs.org) 16 with React 19 and TypeScript: app and API routes
- [`@anthropic-ai/sdk`](https://github.com/anthropics/anthropic-sdk-typescript): Claude API
- [zod](https://zod.dev): schemas for Claude's structured output
- [Tailwind CSS](https://tailwindcss.com) 4: styling
- `node:sqlite` (built into Node.js 22): optional database, no extra package
- [Playwright](https://playwright.dev): browser tests and demo recording (development only)
- ESLint: linting (development only)

## Team

Team 6 at the Claude Impact Lab Munich, 10 December 2026.

- Stefan: product owner and pitch
- Jaime: quality manager and process owner
- Micha: domain expert
- Uli: product manager

_More names to be added by the team._

## License

MIT, see [LICENSE](LICENSE).
