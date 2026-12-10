import { NextResponse } from "next/server";
import { resetData } from "@/lib/db";

export const runtime = "nodejs";

/** Demo helper: delete all tenders and re-seed the vendor pool. */
export async function POST() {
  resetData();
  return NextResponse.json({ ok: true });
}
