import Anthropic from "@anthropic-ai/sdk";
import { TEXT } from "./texts";

/** Maps any error to a readable message and HTTP status: specific SDK errors first, generic fallback last. */
export function describeError(error: unknown): { message: string; status: number } {
  // No key configured: our service is not set up (503). Key present but rejected by Anthropic: bad upstream (502).
  if (error instanceof Anthropic.CredentialsError) return { message: TEXT.noApiKey, status: 503 };
  if (error instanceof Anthropic.AuthenticationError) return { message: TEXT.invalidApiKey, status: 502 };
  if (error instanceof Anthropic.RateLimitError) return { message: TEXT.rateLimited, status: 429 };
  if (error instanceof Anthropic.BadRequestError) return { message: TEXT.badRequest(error.message), status: 400 };
  if (error instanceof Anthropic.APIError) {
    return { message: TEXT.apiError(error.status, error.message).trim(), status: 502 };
  }
  if (error instanceof Anthropic.AnthropicError) return { message: TEXT.sdkMisconfigured(error.message), status: 500 };
  console.error("[error] unexpected:", error instanceof Error ? error.stack : error);
  return { message: TEXT.unexpected(error instanceof Error ? error.message : String(error)), status: 500 };
}

/** JSON error response `{ error }` with a fitting status; every API route answers like this, never with HTML. */
export function errorJson(error: unknown): Response {
  const { message, status } = describeError(error);
  return Response.json({ error: message }, { status });
}

export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
