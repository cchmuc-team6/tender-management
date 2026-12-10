import { currentUser } from "@/lib/auth";
import { getDraft, publishDraft } from "@/lib/chat-store";
import { errorJson } from "@/lib/errors";
import { TEXT } from "@/lib/texts";

/** Step 3 of the chat: create the RFX tender (open RFP stage) and invite the selected vendors. */
export async function POST(request: Request) {
  const user = await currentUser();
  if (!user || user.role !== "TENDER_OWNER") return Response.json({ error: "Only a tender owner can create tenders." }, { status: 403 });
  let body: { id?: unknown; invites?: { vendor_id: unknown }[] };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: TEXT.invalidJson }, { status: 400 });
  }
  try {
    const draft = getDraft(Number(body.id), user.user_id);
    if (!draft) return Response.json({ error: "Tender not found." }, { status: 404 });
    const invites = body.invites;
    if (!Array.isArray(invites) || invites.length === 0) {
      return Response.json({ error: "Select at least one vendor." }, { status: 400 });
    }
    const rfxId = publishDraft(draft, invites.map((i) => Number(i.vendor_id)));
    return Response.json({ ok: true, rfxId, invited: invites.length });
  } catch (error) {
    return errorJson(error);
  }
}
