import { analyzeDocuments, type UploadedFile } from "@/lib/tender";
import { currentUser } from "@/lib/auth";
import { createDraft } from "@/lib/chat-store";
import { errorJson } from "@/lib/errors";

export const maxDuration = 300;

const MAX_TOTAL_BYTES = 20 * 1024 * 1024;

/** Step 1 of the chat: documents in, tender draft and at most 3 questions out. Documents are not stored. */
export async function POST(request: Request) {
  const user = await currentUser();
  if (!user || user.role !== "TENDER_OWNER") return Response.json({ error: "Only a tender owner can create tenders." }, { status: 403 });
  try {
    const form = await request.formData();
    const note = String(form.get("note") ?? "").slice(0, 4000);
    const files: UploadedFile[] = [];
    let total = 0;
    for (const entry of form.getAll("files")) {
      if (!(entry instanceof File) || entry.size === 0) continue;
      total += entry.size;
      files.push({ name: entry.name, type: entry.type, data: Buffer.from(await entry.arrayBuffer()) });
    }
    if (files.length === 0 && !note.trim()) {
      return Response.json({ error: "Please add at least one document or describe what you need." }, { status: 400 });
    }
    if (total > MAX_TOTAL_BYTES) {
      return Response.json({ error: "The documents are larger than 20 MB in total." }, { status: 400 });
    }
    const result = await analyzeDocuments(files, note);
    if (!result.ok) return result.response;
    const analysis = result.data;
    const id = createDraft(user.user_id, analysis.draft, analysis.questions, files.map((f) => f.name));
    return Response.json({ id, ...analysis });
  } catch (error) {
    return errorJson(error);
  }
}
