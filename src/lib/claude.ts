import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { logCall } from "./call-log";
import { describeError, errorJson, errorText } from "./errors";
import type { StreamEvent } from "./stream-events";
import { TEXT } from "./texts";

/**
 * The one place where the app talks to Claude. Two building blocks:
 * - streamClaude: streams text to the browser as NDJSON (chat, long answers), optionally with tools.
 * - parseClaude: one call with structured output validated by a Zod schema (extraction, classification).
 * Both log every call (src/lib/call-log.ts) and turn every failure into a readable message.
 */
export const client = new Anthropic();
export const MODEL = "claude-opus-5-5";

/** Shared by every call: server-side refusal fallback (beta), routed by refusal category. */
const FALLBACK: { betas: Anthropic.Beta.AnthropicBeta[]; fallbacks: "default" } = {
  betas: ["server-side-fallback-2026-07-01"],
  fallbacks: "default",
};

type StreamRequest = Parameters<typeof client.beta.messages.stream>[0];
type ParseRequest = Parameters<typeof client.beta.messages.parse>[0];

/** Request without the parts the building blocks set themselves; model and max_tokens may be overridden. */
export type ClaudeParams = Omit<StreamRequest, "model" | "max_tokens" | "betas" | "fallbacks" | "tools" | "stream"> & {
  model?: string;
  max_tokens?: number;
};

export type ToolSpec = { name: string; description: string; schema: z.ZodObject };

/**
 * A tool Claude can call to hand structured data to the app (e.g. "hand over to office", "create ticket").
 * Use it instead of searching the answer text with a regex. The input is validated against the schema.
 */
export function defineTool<S extends z.ZodObject>(spec: { name: string; description: string; schema: S }) {
  return spec;
}

function toApiTool(tool: ToolSpec): Anthropic.Beta.BetaTool {
  const { $schema: _ignored, ...schema } = z.toJSONSchema(tool.schema) as Record<string, unknown>;
  void _ignored;
  return {
    name: tool.name,
    description: tool.description,
    input_schema: schema as Anthropic.Beta.BetaTool.InputSchema,
    strict: true,
    eager_input_streaming: true,
  };
}

/** Readable problem for a stop reason that means "no usable answer", otherwise null. */
function stopProblem(stopReason: string | null | undefined): string | null {
  if (stopReason === "refusal") return TEXT.refused;
  if (stopReason === "max_tokens") return TEXT.truncated;
  return null;
}

/**
 * Streams Claude's answer as NDJSON (see StreamEvent).
 * Waits for the first event before answering, so a missing key or rate limit still becomes a JSON error with status.
 * After the text: one "tool" event per valid tool call, then "done" (or "error").
 */
export async function streamClaude(
  params: ClaudeParams,
  options: { purpose: string; tools?: ToolSpec[]; redact?: (request: StreamRequest) => unknown },
): Promise<Response> {
  const tools = options.tools ?? [];
  const request = {
    max_tokens: 64000,
    ...params,
    model: params.model ?? MODEL,
    ...FALLBACK,
    ...(tools.length ? { tools: tools.map(toApiTool) } : {}),
  } satisfies StreamRequest;
  const logged = options.redact ? options.redact(request) : request;
  const start = Date.now();
  const stream = client.beta.messages.stream(request);
  const iterator = stream[Symbol.asyncIterator]();

  let first: IteratorResult<Anthropic.Beta.BetaRawMessageStreamEvent>;
  try {
    first = await iterator.next();
  } catch (error) {
    await logCall({ purpose: options.purpose, request: logged, error: errorText(error), durationMs: Date.now() - start });
    return errorJson(error);
  }

  const encoder = new TextEncoder();
  let closed = false;
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: StreamEvent) => {
        if (!closed) controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };
      const forward = (event: Anthropic.Beta.BetaRawMessageStreamEvent) => {
        if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
          send({ type: "text", text: event.delta.text });
        }
      };
      try {
        if (!first.done) forward(first.value);
        for (let r = await iterator.next(); !r.done; r = await iterator.next()) forward(r.value);
        const message = await stream.finalMessage();
        await logCall({ purpose: options.purpose, request: logged, response: message, durationMs: Date.now() - start });

        // Check the stop reason before using tool calls: a truncated call must not run.
        const problem = stopProblem(message.stop_reason);
        if (problem) {
          send({ type: "error", message: problem });
          return;
        }
        for (const block of message.content) {
          if (block.type !== "tool_use") continue;
          const parsed = tools.find((t) => t.name === block.name)?.schema.safeParse(block.input);
          if (parsed?.success) send({ type: "tool", name: block.name, input: parsed.data });
          else send({ type: "error", message: TEXT.toolInputInvalid(block.name) });
        }
        send({ type: "done", stopReason: message.stop_reason });
      } catch (error) {
        if (closed) return; // browser went away, stream was aborted on purpose
        await logCall({ purpose: options.purpose, request: logged, error: errorText(error), durationMs: Date.now() - start });
        send({ type: "error", message: describeError(error).message });
      } finally {
        if (!closed) {
          closed = true;
          controller.close();
        }
      }
    },
    cancel() {
      closed = true;
      stream.abort();
    },
  });

  return new Response(body, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}

export type ParseResult<T> =
  | { ok: true; data: T; message: Anthropic.Beta.BetaMessage }
  | { ok: false; response: Response };

/**
 * One call with structured output: Claude's answer is validated against the Zod schema.
 * On failure it returns a ready JSON error response: `if (!result.ok) return result.response;`
 */
export async function parseClaude<S extends z.ZodType>(
  params: ClaudeParams,
  schema: S,
  options: { purpose: string; redact?: (request: ParseRequest) => unknown },
): Promise<ParseResult<z.infer<S>>> {
  const request = {
    max_tokens: 16000,
    ...params,
    model: params.model ?? MODEL,
    ...FALLBACK,
    output_config: { ...params.output_config, format: betaZodOutputFormat(schema) },
  } satisfies ParseRequest;
  const logged = options.redact ? options.redact(request) : request;
  const start = Date.now();
  try {
    const message = await client.beta.messages.parse(request);
    await logCall({ purpose: options.purpose, request: logged, response: message, durationMs: Date.now() - start });
    const problem = stopProblem(message.stop_reason);
    if (problem) {
      return { ok: false, response: Response.json({ error: problem }, { status: message.stop_reason === "refusal" ? 422 : 502 }) };
    }
    if (message.parsed_output == null) {
      return { ok: false, response: Response.json({ error: TEXT.incomplete }, { status: 502 }) };
    }
    return { ok: true, data: message.parsed_output as z.infer<S>, message };
  } catch (error) {
    await logCall({ purpose: options.purpose, request: logged, error: errorText(error), durationMs: Date.now() - start });
    return { ok: false, response: errorJson(error) };
  }
}
