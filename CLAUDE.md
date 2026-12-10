# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Purpose

Team 6 project at the Claude Impact Lab Munich (10 December 2026): a tender management tool,
built on the day by the team. The problem statement and scope are maintained in `README.md`.

Read `docs/tender-building-blocks.md` first: it is the starting context for *what* we build
(stakeholders, roles and artifacts of the tender process from the workshop).

## Event rules (from the organizers)

- Build from 9:30, repo submission by **16:45**, live demos from 17:00.
- One GitHub repo per team; it must be **public** at submission. It stays private until then.
- `LICENSE` (MIT) is mandatory.
- No API keys, passwords or company data in the repo. Secrets go in `.env` (listed in `.gitignore`),
  and `.env.example` documents the variables.
- All code is built on the day by the team.
- Demo: two minutes, live, no slides. It covers the problem and who it helps (one sentence),
  the product running, how it was built with Claude, and what comes next.
  The jury judges whether it really works and solves the problem.

## Product rules

- Claude is part of the product: the app calls the Claude API at runtime, not only during development.
- Show where data is processed and stored; data privacy matters to the target users.
- Keep the demo path working at all times. After 16:30, no new features, only fixes.

## Working style

- Language for code, commits and docs: English.
- Record every decision in `DECISIONS.md`: what was decided, who decided it
  (team, organizer rule or assumption) and its consequence. Write entries while building.
- Keep `README.md` current: problem, how Claude is used, setup, libraries.
- Commit with the team member's own name and GitHub noreply email as author (ask if unknown),
  so contributions are attributed to them on GitHub and not to a generic Claude account.

## Repository layout

- `docs/`: domain context (`tender-building-blocks.md`), how the skeleton works (`skeleton.md`) and the
  data model (`data-model.md`, interactive diagram `data-model.html`).
- `images/`: images from the presentations (`intro/` for the kickoff).
- `src/lib/`: shared building blocks from the skeleton: `claude.ts` (Claude calls with error handling),
  `call-log.ts` (request log in `protokoll/`), `db.ts` (SQLite), `errors.ts`, `texts.ts` (all user-facing texts).
- `src/app/`: pages and API routes; `api/example/*` and `example.tsx` show the patterns and can be replaced.
- `src/proxy.ts`: Basic Auth in front of every page and API route.
- `scripts/`: pre-push check, Playwright demo recording, test run template.

## Stack

Decided by the team (see `DECISIONS.md`, T1).

- **App:** Next.js with TypeScript (App Router), Node 22.
- **Claude:** official `@anthropic-ai/sdk`, called server-side from API routes only;
  the key stays in `.env` (`ANTHROPIC_API_KEY`), never in the browser.
- **Database:** SQLite via Node's built-in `node:sqlite` (no extra package, no native build).
  - One module `src/lib/db.ts`: schema as SQL string, seed data when tables are empty,
    `resetData()` to empty all tables for the demo.
  - File `data/app.db`, ignored by git.
  - On Fly.io the disk is ephemeral: after a restart the data is seeded again (fine for the demo).
- **Hosting:** Fly.io, public URL behind Basic Auth.
