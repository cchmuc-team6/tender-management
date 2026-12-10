/**
 * Prices in USD per million tokens.
 * As of 2026-12-06, source: https://platform.claude.com/docs/en/about-claude/pricing
 */
export const PRICES_AS_OF = "2026-12-06";
export const PRICES_SOURCE = "https://platform.claude.com/docs/en/about-claude/pricing";

type Price = { input: number; cacheWrite: number; cacheRead: number; output: number };

export type Usage = { input: number; cacheRead: number; cacheWrite: number; output: number };
export type Cost = { request: number; response: number; total: number };

function priceFor(model: string, totalInput: number): Price | null {
  if (model.startsWith("claude-opus-5-5")) return { input: 4, cacheWrite: 5, cacheRead: 0.2, output: 20 };
  if (model.startsWith("claude-sonnet-5-5")) return { input: 2, cacheWrite: 2.5, cacheRead: 0.1, output: 10 };
  if (model.startsWith("claude-haiku-5-5")) {
    return totalInput <= 100_000
      ? { input: 0.1, cacheWrite: 0.125, cacheRead: 0.01, output: 0.5 }
      : { input: 0.5, cacheWrite: 0.625, cacheRead: 0.05, output: 2.5 };
  }
  return null;
}

/** Cost of one call, billed by response.model. Unknown model: null ("price unknown"), never an estimate. */
export function costFor(model: string, u: Usage): Cost | null {
  const p = priceFor(model, u.input + u.cacheRead + u.cacheWrite);
  if (!p) return null;
  const request = (u.input * p.input + u.cacheWrite * p.cacheWrite + u.cacheRead * p.cacheRead) / 1e6;
  const response = (u.output * p.output) / 1e6;
  return { request, response, total: request + response };
}
