import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";

/** Turn any error into a short message the chat can show. */
export function errorResponse(e: unknown) {
  console.error(e);
  let msg = e instanceof Error ? e.message : "Something went wrong.";
  if (e instanceof Anthropic.AuthenticationError) msg = "The Claude API key is missing or invalid (ANTHROPIC_API_KEY in .env).";
  else if (e instanceof Anthropic.RateLimitError) msg = "Claude is busy right now. Please try again in a minute.";
  else if (e instanceof Anthropic.BadRequestError) msg = `Claude could not read the request: ${e.message}`;
  else if (e instanceof Anthropic.APIConnectionError) msg = "Could not reach the Claude API.";
  else if (e instanceof Anthropic.APIError) msg = `Claude API error (${e.status}).`;
  return NextResponse.json({ error: msg }, { status: 500 });
}
