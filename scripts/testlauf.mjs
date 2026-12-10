// Test run template: plays cases against a running app, checks keywords/length, lets Claude judge each answer
// against the expected answer, sums the app's costs from /api/protokoll and writes testlauf-<date>.md.
// Usage: node --env-file=.env.local scripts/testlauf.mjs [baseUrl]   (default http://localhost:3000)
// Per problem you only replace RESET and CASES below; the rest stays.
import { writeFileSync } from "node:fs";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";

const BASE = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const auth = process.env.BASIC_AUTH_USER
  ? { Authorization: `Basic ${Buffer.from(`${process.env.BASIC_AUTH_USER}:${process.env.BASIC_AUTH_PASSWORD}`).toString("base64")}` }
  : {};
const JUDGE_MODEL = "claude-opus-5-5";
// USD per million tokens, as of 2026-12-06 (https://platform.claude.com/docs/en/about-claude/pricing); same as src/lib/pricing.ts
const OPUS = { input: 4, cacheWrite: 5, cacheRead: 0.2, output: 20 };
const JUDGE_SYSTEM =
  "You check the output of an app against an expected answer. " +
  "correct = matches the expected answer in substance and meets all form requirements; partial = core is right but something is missing or imprecise; " +
  "wrong = core missed (wrong point, problem overlooked or invented, form requirement clearly violated). Be strict, but do not judge by wording. " +
  "Write the reason in the language of the expected answer.";

// ---- Per problem: reset and cases -------------------------------------------------------------------------
const RESET = null; // e.g. { path: "/api/reset", body: {} }; null if the app has no state to reset

const CASES = [
  // The 3 cases of the domain expert (E11) plus own edge cases. `run` returns the answer text.
  {
    name: "Example: opening hours",
    task: "Answer the user's question about opening hours",
    expected: "On Saturdays the bakery is open 7:00-13:00.",
    mustMention: ["13"], // keywords that must appear
    mustNotMention: [], // keywords that must not appear
    maxWords: 60,
    run: () => callStream("/api/example/stream", { question: "Until when are you open on Saturday?" }),
    // JSON routes: run: () => callJson("/api/example/extract", { ... }),
  },
];
// ----------------------------------------------------------------------------------------------------------

const claude = new Anthropic();
const started = new Date();
let judgeCost = 0;

const Verdict = z.object({
  verdict: z.enum(["correct", "partial", "wrong"]),
  reason: z.string().describe("One or two sentences"),
});

async function judge(task, expected, actual) {
  const message = await claude.beta.messages.parse({
    model: JUDGE_MODEL,
    max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(Verdict) },
    system: JUDGE_SYSTEM,
    messages: [{ role: "user", content: `Task: ${task}\n\nExpected:\n${expected}\n\nActual:\n${actual}` }],
  });
  const u = message.usage;
  judgeCost +=
    ((u.input_tokens ?? 0) * OPUS.input + (u.cache_creation_input_tokens ?? 0) * OPUS.cacheWrite +
      (u.cache_read_input_tokens ?? 0) * OPUS.cacheRead + (u.output_tokens ?? 0) * OPUS.output) / 1e6;
  if (message.stop_reason === "refusal" || !message.parsed_output) return { verdict: "wrong", reason: `Judge gave no verdict (${message.stop_reason})` };
  return message.parsed_output;
}

function call(path, init = {}) {
  return fetch(`${BASE}${path}`, { ...init, headers: { ...auth, ...(init.headers ?? {}) } });
}

/** POST JSON to a route that answers JSON (e.g. built on `parseClaude`); returns the body as pretty JSON text. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- helper for JSON routes, used by the replaced cases
async function callJson(path, body) {
  const response = await call(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const json = await response.json();
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${json.error}`);
  return JSON.stringify(json, null, 2);
}

/** POST JSON to a route built on `streamClaude` (NDJSON); returns the concatenated text events. */
async function callStream(path, body) {
  const response = await call(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${(await response.json()).error}`);
  let text = "";
  for (const line of (await response.text()).split("\n").filter(Boolean)) {
    const event = JSON.parse(line);
    if (event.type === "text") text += event.text;
    if (event.type === "error") throw new Error(event.message);
  }
  return text;
}

if (RESET) {
  const response = await call(RESET.path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(RESET.body ?? {}) });
  if (!response.ok) throw new Error(`Reset failed: ${response.status} ${await response.text()}`);
}

const rows = [];
for (const c of CASES) {
  const t = Date.now();
  let text = "";
  let error = "";
  try {
    text = await c.run();
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }
  const ms = Date.now() - t;
  const words = text.split(/\s+/).filter(Boolean).length;
  const lower = text.toLowerCase();
  const missing = (c.mustMention ?? []).filter((k) => !lower.includes(k.toLowerCase()));
  const extra = (c.mustNotMention ?? []).filter((k) => lower.includes(k.toLowerCase()));
  const checks = [];
  if (error) checks.push(`error: ${error}`);
  if (missing.length) checks.push(`missing: ${missing.join(", ")}`);
  if (extra.length) checks.push(`unwanted: ${extra.join(", ")}`);
  if (c.maxWords && words > c.maxWords) checks.push(`${words} words > ${c.maxWords}`);
  const v = error ? { verdict: "wrong", reason: error } : await judge(c.task, c.expected, text);
  rows.push({ name: c.name, keywordOk: checks.length === 0, checks: checks.join("; ") || `ok (${words} words)`, ...v, ms, detail: text });
  console.log(`${v.verdict.padEnd(8)} ${c.name}`);
}

// Costs of the app's own Claude calls during this run, from /api/protokoll.
const log = await (await call("/api/protokoll")).json();
const appCalls = log.entries.filter((e) => new Date(e.time) >= started);
const appCost = appCalls.reduce((s, e) => s + (e.cost?.total ?? 0), 0);
const appMs = appCalls.reduce((s, e) => s + e.durationMs, 0);

const count = (v) => rows.filter((r) => r.verdict === v).length;
const date = started.toISOString().slice(0, 10);
const md = [
  `# Test run ${date}`,
  "",
  `- Target: ${BASE}, start ${started.toISOString()}`,
  `- **Judge (Claude, ${JUDGE_MODEL}): ${count("correct")}/${rows.length} correct**, ${count("partial")} partial, ${count("wrong")} wrong`,
  `- Keyword and length check: ${rows.filter((r) => r.keywordOk).length}/${rows.length}`,
  `- App cost: ${appCalls.length} Claude calls, $${appCost.toFixed(4)}, ${(appMs / 1000).toFixed(1)} s Claude time`,
  `- Judge cost: $${judgeCost.toFixed(4)}`,
  `- Total duration: ${((Date.now() - started.getTime()) / 1000).toFixed(0)} s`,
  "",
  "| Case | Verdict | Reason | Check | Duration |",
  "| --- | --- | --- | --- | --- |",
  ...rows.map((r) => `| ${r.name} | ${r.verdict} | ${r.reason.replace(/\|/g, "/").replace(/\n/g, " ")} | ${r.checks.replace(/\|/g, "/")} | ${(r.ms / 1000).toFixed(1)} s |`),
  "",
  "## Answers",
  "",
  ...rows.filter((r) => r.detail).map((r) => `### ${r.name}\n\n\`\`\`\n${r.detail}\n\`\`\`\n`),
].join("\n");
writeFileSync(`testlauf-${date}.md`, md);
console.log(md.split("\n").slice(0, 9).join("\n"));
