# Hackathon skeleton: Next.js + Claude

Boilerplate prepared **before** the hackathon so a team gets from problem to a working, deployed demo in minutes.
It contains no solution: no prompts, data model, domain logic or domain UI. Everything built on the day goes into
separate commits on top of the tag `skeleton-v2`, so `git diff skeleton-v1` shows exactly what the team built.

## What is in it

| Part | File | What it gives you |
| --- | --- | --- |
| Claude call (streaming) | `src/lib/claude.ts` → `streamClaude` | Waits for the first event (so a missing key or rate limit becomes a JSON error with status), streams NDJSON (`text`, `tool`, `error`, `done`), logs the call, aborts when the browser leaves |
| Claude call (structured) | `src/lib/claude.ts` → `parseClaude` | One call with output validated by a Zod schema; failures return a ready JSON error response |
| Tools instead of regex | `defineTool` in `src/lib/claude.ts` | Claude hands structured data to the app (e.g. "hand over to a human") as a validated `tool` event, not as text you have to parse |
| Errors | `src/lib/errors.ts`, `src/lib/client-fetch.ts` | SDK errors from specific to generic; every API route answers `{ error }` JSON; the browser tells "server not reachable" from "server error" |
| Call log + costs | `src/lib/call-log.ts`, `src/lib/pricing.ts`, page `/protokoll` | Every Claude call with duration, tokens (incl. cache) and cost in USD; request/response as JSON in `protokoll/`; base64 file contents replaced by size and SHA-256 |
| Login | `src/proxy.ts` | Basic Auth in front of every page and API route, so bots cannot trigger paid calls |
| Database (optional) | `src/lib/db.ts` | SQLite via `node:sqlite` (no native dependency): schema as SQL string, seed when empty, `resetData()`; file `data/app.db`. Delete the file if you need no database |
| Texts | `src/lib/texts.ts` | All user-facing messages of the building blocks in one place (switch language here) |
| Deployment | `Dockerfile`, `fly.toml` | Next.js standalone build on Fly.io (region `fra`, stops when idle) |
| Demo video (template) | `playwright.config.ts`, `scripts/demo.spec.ts` | Pinned `@playwright/test`; baseURL from `DEMO_URL`, Basic Auth from `.env.local`, video on. Replace the steps with your demo scenario. `npx playwright install chromium` once |
| Test run (template) | `scripts/testlauf.mjs` | Cases against the running app, keyword/length check, Claude as judge (correct/partial/wrong), cost sum from `/api/protokoll`, report `testlauf-<date>.md`. Per problem only `RESET` and `CASES` change |
| Push guard | `scripts/check-before-push.sh` | Fails if secrets, `.env` files, call logs or browser profiles are in the repo or its history |
| Example | `src/app/page.tsx`, `src/app/example.tsx`, `src/app/api/example/` | Smoke test of both building blocks. **Replace on the day.** |


## Run locally

```bash
npm install
cp .env.example .env.local   # set ANTHROPIC_API_KEY; leave BASIC_AUTH_* empty to run without login locally
npm run dev                  # http://localhost:3000, call log at /protokoll
```

Without a key the example shows "No API key. Set ANTHROPIC_API_KEY on the server." (status 503; a rejected key gives 502) instead of crashing; that is the expected first check.

## Build your app on top

1. Server: create a route under `src/app/api/<name>/route.ts` and call `streamClaude(...)` or `parseClaude(...)`.
   Validate the request body first and answer `Response.json({ error }, { status: 400 })` on bad input.
2. Browser: `fetchOrThrow` + `readStream` for streaming, `postJson` for JSON; show `error` events and thrown messages.
3. Model `claude-opus-5-5` with the server-side refusal fallback is the default; set `output_config.effort`
   per route (`low` for chat, higher for hard extraction). Override `model` only on purpose.
4. Every new place that stores data goes into the table below, right away.
5. Delete the example files when your first real route works.

## Optional: database, demo video, test run

- Database: `src/lib/db.ts` (SQLite, `data/app.db`). Replace the example schema and seed, call `db()` in routes,
  `resetData()` for a reset button. Delete the file if you do not need it.
- Test run: put the cases into `scripts/testlauf.mjs`, then `node --env-file=.env.local scripts/testlauf.mjs [baseUrl]`.
- Demo video: fill `scripts/demo.spec.ts`, then `DEMO_URL=https://<app>.fly.dev npx playwright test`; the video lands in `test-results/`.

## Deploy to Fly.io

```bash
flyctl auth login                                   # in your own terminal, needs a browser
# set a unique name in fly.toml (app = "..."), then:
flyctl apps create <name> --org personal
grep -E '^(ANTHROPIC_API_KEY|BASIC_AUTH_|APP_NAME)' .env.local | flyctl secrets import --stage
flyctl deploy --remote-only --ha=false              # builds on Fly, about 2 minutes
```

In production the app refuses every request (503) until `BASIC_AUTH_USER` and `BASIC_AUTH_PASSWORD` are set.
Stop: `flyctl scale count 0`; start again: `flyctl scale count 1`.

## Before pushing to a public remote

```bash
scripts/check-before-push.sh
```

## Where does which data live

Fill in per app; the rows below are what the skeleton itself does.

| Place | What | How long |
| --- | --- | --- |
| Browser | Inputs and answers of the current page | Until reload |
| Server memory | Last 100 Claude calls for `/protokoll` | Until restart (Fly stops idle machines) |
| Anthropic (Claude API) | Everything sent in a request (prompt, user input, files) | Per Anthropic's API data retention; not used for training by default |
| Server log (stdout; on Fly: `flyctl logs`) | One line per call: purpose, duration, tokens, errors; no content | Per Fly log retention |
| `data/app.db` on the server (only if `src/lib/db.ts` is used) | The app's own records, e.g. cases and assessments (may be personal data) | Locally until deleted; on Fly until restart (ephemeral disk), then seeded again |
| `protokoll/` on the server | Request and response of every call as JSON (input and answer in plain text; file contents replaced by size and hash) | Locally until deleted; on Fly until restart (ephemeral disk) |
| Fly.io | Docker image, secrets (API key, Basic Auth) | Until the app is deleted |

Delete the log: locally `rm -rf protokoll/` (database: `rm -rf data/`); on Fly restart the machine (`flyctl machine restart -a <name>`).

## Libraries

- Next.js 16 (App Router), React 19, Tailwind CSS 4, TypeScript
- `@anthropic-ai/sdk` (official Anthropic SDK), `zod` (schemas for structured output and tools)
- Hosting: Fly.io, Docker multi-stage build
