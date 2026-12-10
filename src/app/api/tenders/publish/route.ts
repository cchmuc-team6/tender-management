import { getTender, publishTender } from "@/lib/db";
import { errorJson } from "@/lib/errors";
import { TEXT } from "@/lib/texts";


/** Step 3 of the chat: publish the tender and store the invitations for the selected vendors. */
export async function POST(request: Request) {
  let body: { id?: unknown; invites?: { vendor_id: unknown; score: unknown; reason: unknown }[] };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: TEXT.invalidJson }, { status: 400 });
  }
  try {
    const tender = getTender(Number(body.id));
    if (!tender) return Response.json({ error: "Tender not found." }, { status: 404 });
    const invites = body.invites;
    if (!Array.isArray(invites) || invites.length === 0) {
      return Response.json({ error: "Select at least one vendor." }, { status: 400 });
    }
    publishTender(
      tender.id,
      invites.map((i) => ({ vendor_id: Number(i.vendor_id), score: Number(i.score), reason: String(i.reason) })),
    );
    return Response.json({ ok: true, id: tender.id, invited: invites.length });
  } catch (error) {
    return errorJson(error);
  }
}
