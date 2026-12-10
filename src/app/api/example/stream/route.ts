// EXAMPLE – replace on the day. Shows streamClaude with a tool instead of a regex on the answer text.
import { z } from "zod";
import { defineTool, streamClaude } from "@/lib/claude";
import { TEXT } from "@/lib/texts";

const handOver = defineTool({
  name: "hand_over_to_human",
  description: "Call this when you cannot answer from the given information and a person must take over.",
  schema: z.object({
    question: z.string().describe("The user's question in one sentence"),
    reason: z.string().describe("Why you cannot answer it"),
  }),
});

const SYSTEM = `You answer questions about the opening hours of a small bakery: Mon–Fri 6:00–18:00, Sat 7:00–13:00, closed Sunday.
Answer in at most two sentences. If the question is about anything else, say so briefly and call hand_over_to_human.`;

export async function POST(request: Request) {
  let question: unknown;
  try {
    ({ question } = (await request.json()) as { question?: unknown });
  } catch {
    return Response.json({ error: TEXT.invalidJson }, { status: 400 });
  }
  if (typeof question !== "string" || !question.trim()) {
    return Response.json({ error: "Please enter a question." }, { status: 400 });
  }
  return streamClaude(
    { system: SYSTEM, output_config: { effort: "low" }, messages: [{ role: "user", content: question }] },
    { purpose: "example-stream", tools: [handOver] },
  );
}
