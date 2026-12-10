/**
 * Every text the user sees from the shared building blocks, in one place.
 * Switch the language for the demo here (e.g. German for a Munich business), not in the code.
 */
export const TEXT = {
  noApiKey: "Claude is not configured: set ANTHROPIC_API_KEY in .env.local and restart the server (see README). All other screens work without it.",
  invalidApiKey: "Claude rejected the API key. Check ANTHROPIC_API_KEY on the server.",
  rateLimited: "Too many requests to Claude, please wait a moment.",
  badRequest: (detail: string) => `Claude rejected the request: ${detail}`,
  apiError: (status: number | undefined, detail: string) => `Claude API error ${status ?? ""}: ${detail}`,
  sdkMisconfigured: (detail: string) => `Claude access is misconfigured: ${detail}`,
  unexpected: (detail: string) => `Unexpected error: ${detail}`,
  refused: "Claude declined to answer this request.",
  truncated: "The answer was cut off (token limit). Please try a shorter request.",
  incomplete: "The answer was incomplete. Please try again.",
  toolInputInvalid: (tool: string) => `Claude's call of "${tool}" did not match its schema and was ignored.`,
  invalidJson: "The request is not valid JSON.",
  serverUnreachable: "Server not reachable. Check the network and try again.",
  serverError: (detail: string) => `Server error: ${detail}`,
  streamInterrupted: "The connection broke off before the answer was complete.",
};
