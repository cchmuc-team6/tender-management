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
