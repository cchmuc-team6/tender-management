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

## Repository layout

- `docs/`: domain context (`tender-building-blocks.md`).
- `docs/pm/`: product and project management material (PRDs, stories, roadmap, notes).
- `images/`: images from the presentations (`intro/` for the kickoff).
- Application code: to be decided by the team.

## Stack

To be decided by the team. Record the choice in `DECISIONS.md` and update this section.
