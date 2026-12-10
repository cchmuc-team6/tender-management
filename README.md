# Tender Management

> Simple, fast tender management for all players.

Built by Team 6 at the Claude Impact Lab Munich (10 December 2026).

## Problem

Today's tender portals are complex: a tender owner needs a lot of time to learn them before
publishing a single tender. We help tender owners go from "a pile of documents" to "a published
tender with the right vendors invited" in a few minutes, without learning procedure jargon
(RfI, RfP, RfQ, RfS are gone from the user's view).

First context for *what* we build: the building blocks from the workshop in
[docs/tender-building-blocks.md](docs/tender-building-blocks.md).

## What it does

One chat, three steps:

1. **Upload**: drop in whatever you have (PDF, Word, text, CSV, images) plus an optional note.
2. **Answer at most 3 questions**: Claude drafts the tender from the documents and asks only what is
   absolutely needed to publish (for example budget, deadline, a hard must-have). Each question comes
   with clickable answers; you can type your own or skip.
3. **Pick vendors and publish**: Claude merges your answers into the tender and scores every vendor in
   the pool for fit, with a one-line reason. Good fits (60%+) are preselected; one click publishes.

Published tenders and their invited vendors are listed under **Published** (`/tenders`).

## How Claude is used

Two calls per tender, both server-side in `src/lib/claude.ts` (model `claude-opus-5-5`, structured
outputs validated with Zod):

| Step | API route | What Claude does |
|------|-----------|------------------|
| Analyze | `POST /api/analyze` | Reads all documents (PDFs and images natively, Word via text extraction), drafts the tender, and picks the 0-3 most critical open questions. |
| Finalize | `POST /api/finalize` | Merges the owner's answers into the tender and scores each vendor in the pool (0-100) with a reason. |

The API key stays on the server (`.env`); the browser only talks to our API routes.

## Data and privacy

- **Uploaded documents** are sent once to the Claude API (Anthropic) for analysis and are **not stored**
  by the app; only their file names are kept.
- **Tender drafts, answers, and invitations** are stored in SQLite (`data/app.db`) on the app server.
- **Vendor pool** is fictional seed data in `src/lib/db.ts`.
- The UI footer states this on every page.

## Getting started

Requires Node 22.5+.

```bash
npm install
cp .env.example .env   # add your ANTHROPIC_API_KEY
npm run dev            # http://localhost:3000
```

Environment variables (see `.env.example`):

- `ANTHROPIC_API_KEY`: required.
- `BASIC_AUTH_USER` / `BASIC_AUTH_PASSWORD`: optional; when set, the whole app is behind Basic Auth.
- `MOCK_CLAUDE=1`: optional, offline UI testing only. Returns canned answers instead of calling Claude;
  the header shows a yellow "Mock mode" badge so it can't be confused with the real product.

Reset demo data: `curl -X POST http://localhost:3000/api/reset` (deletes all tenders, re-seeds vendors).

## Libraries

- [Next.js](https://nextjs.org/) 16 (App Router) with React 19 and TypeScript
- [@anthropic-ai/sdk](https://github.com/anthropics/anthropic-sdk-typescript): Claude API
- [Zod](https://zod.dev/): schemas for Claude's structured output
- [mammoth](https://github.com/mwilliamson/mammoth.js): text extraction from `.docx`
- `node:sqlite` (built into Node): database

## Team

_TODO: Team members._

## License

MIT, see [LICENSE](LICENSE).
