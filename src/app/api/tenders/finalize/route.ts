import { finalizeTender, type Question, type TenderDraft } from "@/lib/tender";
import { getTender, listVendors, updateDraft } from "@/lib/db";
import { errorJson } from "@/lib/errors";
import { TEXT } from "@/lib/texts";

export const maxDuration = 300;

/** Step 2 of the chat: merge the owner's answers into the draft and score every vendor in the pool. */
export async function POST(request: Request) {
  let body: { id?: unknown; answers?: Record<string, unknown> };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: TEXT.invalidJson }, { status: 400 });
  }
  try {
    const tender = getTender(Number(body.id));
    if (!tender) return Response.json({ error: "Tender not found." }, { status: 404 });
    const questions = tender.questions as Question[];
    const qa = questions.map((q) => ({ question: q.question, answer: String(body.answers?.[q.id] ?? "").slice(0, 2000) }));
    const vendors = listVendors();
    const result = await finalizeTender(tender.data as TenderDraft, qa, vendors);
    if (!result.ok) return result.response;
    const { message, tender: final, matches } = result.data;
    updateDraft(tender.id, final.title, final, qa);
    const byId = new Map(vendors.map((v) => [v.id, v]));
    return Response.json({
      id: tender.id,
      message,
      tender: final,
      matches: matches.map((m) => ({ ...m, vendor: byId.get(m.vendor_id)! })),
    });
  } catch (error) {
    return errorJson(error);
  }
}
