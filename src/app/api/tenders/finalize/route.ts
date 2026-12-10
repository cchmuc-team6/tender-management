import { finalizeTender } from "@/lib/tender";
import { currentUser } from "@/lib/auth";
import { getDraft, listVendors, updateDraft } from "@/lib/chat-store";
import { errorJson } from "@/lib/errors";
import { TEXT } from "@/lib/texts";

export const maxDuration = 300;

/** Step 2 of the chat: merge the owner's answers into the draft and score every vendor in the pool. */
export async function POST(request: Request) {
  const user = await currentUser();
  if (!user || user.role !== "TENDER_OWNER") return Response.json({ error: "Only a tender owner can create tenders." }, { status: 403 });
  let body: { id?: unknown; answers?: Record<string, unknown> };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: TEXT.invalidJson }, { status: 400 });
  }
  try {
    const tender = getDraft(Number(body.id), user.user_id);
    if (!tender) return Response.json({ error: "Tender not found." }, { status: 404 });
    const questions = tender.questions;
    const qa = questions.map((q) => ({ question: q.question, answer: String(body.answers?.[q.id] ?? "").slice(0, 2000) }));
    const vendors = listVendors();
    const result = await finalizeTender(tender.data, qa, vendors);
    if (!result.ok) return result.response;
    const { message, tender: final, matches } = result.data;
    updateDraft(tender.id, final, qa);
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
