/**
 * Lines of the NDJSON stream between server and browser (one JSON object per line).
 * Errors travel as their own event type, never as a marker inside the answer text.
 */
export type StreamEvent =
  | { type: "text"; text: string }
  | { type: "tool"; name: string; input: unknown }
  | { type: "error"; message: string }
  | { type: "done"; stopReason: string | null };
