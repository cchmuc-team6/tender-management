import { resetData } from "@/lib/db";


/** Demo helper: delete all tenders and invitations and seed the vendor pool again. */
export async function POST() {
  resetData();
  return Response.json({ ok: true });
}
