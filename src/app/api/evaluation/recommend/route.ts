import { z } from "zod";
import { parseClaude } from "@/lib/claude";
import { EVALUATION, weightedTotals } from "@/lib/demo-data";

const Recommendation = z.object({
  recommendedVendor: z.string().describe("Exactly one of the vendor names"),
  reasons: z
    .string()
    .describe("Draft of the reasons for the award decision, 3 to 5 sentences, covering the winner and why the others were not selected"),
  risks: z.array(z.string()).describe("Open points to clarify before the award, e.g. expiring certificates; empty if none"),
});

/**
 * Asks Claude for an award recommendation from the evaluation sheet (sample data, nothing from the browser).
 * The tender owner stays in charge: the answer only pre-fills the reasons field.
 */
export async function POST() {
  const totals = weightedTotals();
  const sheet = [
    `Vendors: ${EVALUATION.vendors.join(", ")}`,
    "Scores (0-10) per criterion and weight:",
    ...EVALUATION.criteria.map(
      (c) => `- ${c.name} (${c.weight} %): ${c.scores.map((s, i) => `${EVALUATION.vendors[i]} ${s}`).join(", ")}`,
    ),
    `Weighted totals: ${totals.map((t, i) => `${EVALUATION.vendors[i]} ${t.toFixed(1)}`).join(", ")}`,
    "Notes from the tender file:",
    ...EVALUATION.notes.map((n) => `- ${n}`),
  ].join("\n");

  const result = await parseClaude(
    {
      system:
        "You support a tender owner in the procurement of an EPC contract for a ground-mounted solar power plant (RFP stage). Recommend one vendor for the award " +
        "based on the weighted scores and the notes. Write neutral, factual reasons that can be sent to all vendors. " +
        "Name compliance risks that must be resolved before the award. Use only the facts given.",
      output_config: { effort: "low" },
      messages: [{ role: "user", content: sheet }],
    },
    Recommendation,
    { purpose: "evaluation-recommend" },
  );
  if (!result.ok) return result.response;
  return Response.json({ result: result.data });
}
