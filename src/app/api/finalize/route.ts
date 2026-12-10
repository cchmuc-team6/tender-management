import { NextResponse } from "next/server";
import { finalizeTender, type Question, type TenderDraft } from "@/lib/claude";
import { getTender, listVendors, updateDraft } from "@/lib/db";
import { errorResponse } from "@/lib/errors";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(req: Request) {
  try {
    const { id, answers } = (await req.json()) as { id: number; answers: Record<string, string> };
    const tender = getTender(Number(id));
    if (!tender) return NextResponse.json({ error: "Tender not found." }, { status: 404 });
    const questions = tender.questions as Question[];
    const qa = questions.map((q) => ({ question: q.question, answer: String(answers?.[q.id] ?? "").slice(0, 2000) }));
    const vendors = listVendors();
    const result = await finalizeTender(tender.data as TenderDraft, qa, vendors);
    updateDraft(tender.id, result.tender.title, result.tender, qa);
    const byId = new Map(vendors.map((v) => [v.id, v]));
    const matches = result.matches.map((m) => ({ ...m, vendor: byId.get(m.vendor_id)! }));
    return NextResponse.json({ id: tender.id, message: result.message, tender: result.tender, matches });
  } catch (e) {
    return errorResponse(e);
  }
}
