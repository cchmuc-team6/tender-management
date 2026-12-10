/**
 * Browser helpers. They tell "server not reachable" apart from "server error" and always surface the server's message.
 */
import type { StreamEvent } from "./stream-events";
import { TEXT } from "./texts";

export class FetchError extends Error {}

/** fetch that throws a FetchError with a readable message for network failures and non-2xx answers. */
export async function fetchOrThrow(url: string, init?: RequestInit): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch {
    throw new FetchError(TEXT.serverUnreachable);
  }
  if (!response.ok) {
    let message = TEXT.serverError(String(response.status));
    try {
      const body = (await response.json()) as { error?: string };
      if (body.error) message = TEXT.serverError(body.error);
    } catch {
      /* body was not JSON */
    }
    throw new FetchError(message);
  }
  return response;
}

/** POSTs JSON and returns the parsed JSON answer; throws FetchError on failure. */
export async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetchOrThrow(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return (await response.json()) as T;
}

/**
 * Reads an NDJSON stream from streamClaude and calls onEvent per line.
 * If the stream ends without "done" or "error", it reports an interrupted connection as an error event.
 */
export async function readStream(response: Response, onEvent: (event: StreamEvent) => void): Promise<void> {
  if (!response.body) {
    onEvent({ type: "error", message: TEXT.streamInterrupted });
    return;
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finished = false;
  const handle = (line: string) => {
    if (!line.trim()) return;
    const event = JSON.parse(line) as StreamEvent;
    if (event.type === "done" || event.type === "error") finished = true;
    onEvent(event);
  };
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      lines.forEach(handle);
    }
    handle(buffer + decoder.decode());
  } catch {
    /* network dropped mid-stream; reported below */
  }
  if (!finished) onEvent({ type: "error", message: TEXT.streamInterrupted });
}
