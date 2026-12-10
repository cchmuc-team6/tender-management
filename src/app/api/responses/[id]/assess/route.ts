import { assessResponse } from "@/lib/ai";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";

/** The tender owner starts (or repeats) Claude's check of a submitted response. */
export async function POST(_request: Request, ctx: RouteContext<"/api/responses/[id]/assess">) {
  const user = await currentUser();
  if (!user || user.role !== "TENDER_OWNER") return Response.json({ error: "Only the tender owner can start the check." }, { status: 403 });
  const responseId = Number((await ctx.params).id);
  const own = db()
    .prepare(
      `SELECT r.status FROM vendor_response r JOIN rfx x ON x.rfx_id = r.rfx_id WHERE r.response_id = ? AND x.owner_user_id = ?`,
    )
    .get(responseId, user.user_id) as { status: string } | undefined;
  if (!own) return Response.json({ error: "Response not found." }, { status: 404 });
  if (own.status === "DRAFT") return Response.json({ error: "The vendor has not submitted yet." }, { status: 409 });
  const result = await assessResponse(responseId);
  if (!result.ok) return result.response;
  return Response.json({ ok: true });
}
