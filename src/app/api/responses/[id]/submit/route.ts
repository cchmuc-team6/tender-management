import { assessResponse } from "@/lib/ai";
import { currentUser } from "@/lib/auth";
import { db, now } from "@/lib/db";
import { questions } from "@/lib/tenders";

/**
 * A vendor submits a response; right after that Claude checks it against the acceptance criteria (DECISIONS.md D8).
 * If Claude is not reachable the response stays submitted and the tender owner can start the check later.
 */
export async function POST(_request: Request, ctx: RouteContext<"/api/responses/[id]/submit">) {
  const user = await currentUser();
  if (!user || user.role !== "VENDOR") return Response.json({ error: "Only vendors submit responses." }, { status: 403 });
  const responseId = Number((await ctx.params).id);
  const database = db();
  const resp = database
    .prepare(
      `SELECT r.response_id, r.status, r.stage_id, s.status AS stage_status FROM vendor_response r
       JOIN rfx_stage s ON s.stage_id = r.stage_id WHERE r.response_id = ? AND r.vendor_org_id = ?`,
    )
    .get(responseId, user.org_id) as { response_id: number; status: string; stage_id: number; stage_status: string } | undefined;
  if (!resp) return Response.json({ error: "Response not found." }, { status: 404 });
  if (resp.status !== "DRAFT") return Response.json({ error: "Already submitted." }, { status: 409 });
  if (resp.stage_status !== "OPEN") return Response.json({ error: "This stage is closed." }, { status: 409 });

  const answered = new Set(
    (database
      .prepare(
        `SELECT question_id FROM answer WHERE response_id = ?
         AND (answer_text IS NOT NULL OR answer_number IS NOT NULL OR answer_date IS NOT NULL OR document_id IS NOT NULL)`,
      )
      .all(responseId) as { question_id: number }[]).map((a) => a.question_id),
  );
  const missing = questions(resp.stage_id).filter((q) => q.priority === "MUST" && !answered.has(q.question_id));
  if (missing.length) {
    return Response.json({ error: `Please answer all required questions first (${missing.length} open). Save the draft, then submit.` }, { status: 400 });
  }

  database
    .prepare("UPDATE vendor_response SET status = 'SUBMITTED', submitted_at = ?, submitted_by_user_id = ? WHERE response_id = ?")
    .run(now(), user.user_id, responseId);
  const check = await assessResponse(responseId);
  if (!check.ok) {
    const { error } = (await check.response.json()) as { error: string };
    return Response.json({ submitted: true, warning: `Submitted. The automatic check by Claude failed: ${error}` });
  }
  return Response.json({ submitted: true });
}
