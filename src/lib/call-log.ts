import { createHash, randomUUID } from "node:crypto";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { costFor, type Cost, type Usage } from "./pricing";

const FOLDER = path.join(process.cwd(), "protokoll");
const MAX_ENTRIES = 100;

export type CallLogEntry = {
  id: string;
  time: string;
  purpose: string;
  model: string | null;
  durationMs: number;
  usage: Usage | null;
  cost: Cost | null;
  stopReason: string | null;
  error?: string;
  request: unknown;
  response?: unknown;
};

type Store = { since: string; entries: CallLogEntry[] };
const g = globalThis as unknown as { __callLog?: Store };
const store: Store = (g.__callLog ??= { since: new Date().toISOString(), entries: [] });

type ApiResponse = {
  model?: string;
  stop_reason?: string | null;
  usage?: {
    input_tokens?: number;
    output_tokens?: number;
    cache_read_input_tokens?: number | null;
    cache_creation_input_tokens?: number | null;
  };
};

/** Replaces base64 file contents with size and SHA-256, so the log stays small and holds no document content. */
export function withoutFileContent(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withoutFileContent);
  if (value && typeof value === "object") {
    const object = value as Record<string, unknown>;
    if (object.type === "base64" && typeof object.data === "string") {
      const bytes = Buffer.from(object.data, "base64");
      return { ...object, data: `<${bytes.length} bytes, sha256 ${createHash("sha256").update(bytes).digest("hex")}>` };
    }
    return Object.fromEntries(Object.entries(object).map(([k, v]) => [k, withoutFileContent(v)]));
  }
  return value;
}

/** Records one Claude call: log line, ring buffer for /protokoll, JSON file in protokoll/. Never throws. */
export async function logCall(data: {
  purpose: string;
  request: unknown;
  response?: unknown;
  error?: string;
  durationMs: number;
}): Promise<void> {
  try {
    const answer = data.response as ApiResponse | undefined;
    const u = answer?.usage;
    const usage: Usage | null = u
      ? {
          input: u.input_tokens ?? 0,
          cacheRead: u.cache_read_input_tokens ?? 0,
          cacheWrite: u.cache_creation_input_tokens ?? 0,
          output: u.output_tokens ?? 0,
        }
      : null;
    const model = answer?.model ?? null;
    const entry: CallLogEntry = {
      id: randomUUID(),
      time: new Date().toISOString(),
      purpose: data.purpose,
      model,
      durationMs: data.durationMs,
      usage,
      cost: model && usage ? costFor(model, usage) : null,
      stopReason: answer?.stop_reason ?? null,
      error: data.error,
      request: withoutFileContent(data.request),
      response: data.response,
    };
    console.log(
      `[claude] ${entry.purpose} ${entry.durationMs} ms, model=${model ?? "-"} in=${usage?.input ?? "-"} ` +
        `cache_read=${usage?.cacheRead ?? "-"} cache_write=${usage?.cacheWrite ?? "-"} ` +
        `out=${usage?.output ?? "-"}, stop=${entry.stopReason ?? "-"}` +
        (entry.error ? `, ERROR: ${entry.error}` : ""),
    );
    store.entries.unshift(entry);
    store.entries.length = Math.min(store.entries.length, MAX_ENTRIES);
    await mkdir(FOLDER, { recursive: true });
    await writeFile(
      path.join(FOLDER, `${entry.time.replace(/[:.]/g, "-")}_${entry.id.slice(0, 8)}.json`),
      JSON.stringify(entry, null, 2),
    );
  } catch (error) {
    console.error("[call-log] could not be written:", error);
  }
}

export type Totals = { calls: number; request: number; response: number; total: number; unpriced: number };

function sum(entries: Pick<CallLogEntry, "cost">[]): Totals {
  const t: Totals = { calls: 0, request: 0, response: 0, total: 0, unpriced: 0 };
  for (const e of entries) {
    t.calls++;
    if (!e.cost) {
      t.unpriced++;
      continue;
    }
    t.request += e.cost.request;
    t.response += e.cost.response;
    t.total += e.cost.total;
  }
  return t;
}

export type CallLogSnapshot = { since: string; memory: Totals; files: Totals | null; entries: CallLogEntry[] };

/** Snapshot for the /protokoll page; locally it also sums all files in protokoll/ (on Fly the disk is ephemeral). */
export async function callLogSnapshot(): Promise<CallLogSnapshot> {
  let files: Totals | null = null;
  if (!process.env.FLY_APP_NAME) {
    try {
      const names = (await readdir(FOLDER)).filter((n) => n.endsWith(".json"));
      const contents = await Promise.all(
        names.map(async (n) => {
          try {
            return JSON.parse(await readFile(path.join(FOLDER, n), "utf8")) as CallLogEntry;
          } catch {
            return { cost: null };
          }
        }),
      );
      files = sum(contents);
    } catch {
      files = null;
    }
  }
  return { since: store.since, memory: sum(store.entries), files, entries: store.entries };
}
