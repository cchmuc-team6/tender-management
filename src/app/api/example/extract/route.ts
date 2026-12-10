// EXAMPLE – replace on the day. Shows parseClaude: structured output validated by a Zod schema.
import { z } from "zod";
import { parseClaude } from "@/lib/claude";
import { TEXT } from "@/lib/texts";

const Extract = z.object({
  summary: z.string().describe("One sentence"),
  people: z.array(z.string()).describe("Names mentioned in the text"),
  dates: z.array(z.string()).describe("Dates as YYYY-MM-DD"),
  openQuestions: z.array(z.string()),
});

export async function POST(request: Request) {
  let text: unknown;
  try {
    ({ text } = (await request.json()) as { text?: unknown });
  } catch {
    return Response.json({ error: TEXT.invalidJson }, { status: 400 });
  }
  if (typeof text !== "string" || !text.trim()) {
    return Response.json({ error: "Please enter a text." }, { status: 400 });
  }
  const result = await parseClaude(
    {
      system: "Extract the requested fields. Use only what the text says; leave lists empty if nothing fits.",
      output_config: { effort: "low" },
      messages: [{ role: "user", content: text }],
    },
    Extract,
    { purpose: "example-extract" },
  );
  if (!result.ok) return result.response;
  return Response.json({ result: result.data });
}
