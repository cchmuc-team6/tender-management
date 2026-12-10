import { NextResponse } from "next/server";
import { getTender, publishTender } from "@/lib/db";
import { errorResponse } from "@/lib/errors";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const { id, invites } = (await req.json()) as {
      id: number;
      invites: { vendor_id: number; score: number; reason: string }[];
    };
    const tender = getTender(Number(id));
    if (!tender) return NextResponse.json({ error: "Tender not found." }, { status: 404 });
    if (!Array.isArray(invites) || invites.length === 0) {
      return NextResponse.json({ error: "Select at least one vendor." }, { status: 400 });
    }
    publishTender(tender.id, invites.map((i) => ({ vendor_id: Number(i.vendor_id), score: Number(i.score), reason: String(i.reason) })));
    return NextResponse.json({ ok: true, id: tender.id, invited: invites.length });
  } catch (e) {
    return errorResponse(e);
  }
}
