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

- Evaluation screen: "Ask Claude for a recommendation" sends the score sheet and the notes from
  the tender file to Claude (`src/app/api/evaluation/recommend/route.ts`). Claude returns a
  recommended vendor, a draft of the reasons for the award decision and risks to clarify first.
  The tender owner stays in charge and can change everything.

_TODO: More places as the product grows._

## Data and privacy

_TODO: Where data is processed and stored._

## Getting started

Current state: a click-through prototype of the TenderPortal UI with fixed sample data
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

## Libraries

_TODO: List of libraries and frameworks used._

## Team

_TODO: Team members._

## License

MIT, see [LICENSE](LICENSE).
