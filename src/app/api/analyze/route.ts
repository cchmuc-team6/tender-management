import { NextResponse } from "next/server";
import { analyzeDocuments, type UploadedFile } from "@/lib/claude";
import { createDraft } from "@/lib/db";
import { errorResponse } from "@/lib/errors";

export const runtime = "nodejs";
export const maxDuration = 300;

const MAX_TOTAL_BYTES = 25 * 1024 * 1024;

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const note = String(form.get("note") ?? "").slice(0, 4000);
    const files: UploadedFile[] = [];
    let total = 0;
    for (const entry of form.getAll("files")) {
      if (!(entry instanceof File) || entry.size === 0) continue;
      total += entry.size;
      files.push({ name: entry.name, type: entry.type, data: Buffer.from(await entry.arrayBuffer()) });
    }
    if (files.length === 0 && !note.trim()) {
      return NextResponse.json({ error: "Please add at least one document or describe what you need." }, { status: 400 });
    }
    if (total > MAX_TOTAL_BYTES) {
      return NextResponse.json({ error: "The documents are larger than 25 MB in total." }, { status: 400 });
    }
    // Documents are sent to Claude and then discarded; only the draft is stored.
    const analysis = await analyzeDocuments(files, note);
    const id = createDraft(analysis.draft.title, analysis.draft, analysis.questions, files.map((f) => f.name));
    return NextResponse.json({ id, ...analysis });
  } catch (e) {
    return errorResponse(e);
  }
}
