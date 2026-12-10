import { draftTender } from "@/lib/ai";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";

const MAX_FILE = 10 * 1024 * 1024;

/** Creates a tender: Claude fills fields, stages, criteria and questions from the project description (multipart form). */
export async function POST(request: Request) {
  const user = await currentUser();
  if (!user || user.role !== "TENDER_OWNER") return Response.json({ error: "Only a tender owner can create tenders." }, { status: 403 });
  const form = await request.formData();
  const title = String(form.get("title") ?? "").trim();
  const description = String(form.get("description") ?? "").trim();
  const clientOrgId = Number(form.get("client_org_id"));
  const client = db().prepare("SELECT 1 FROM organization WHERE org_id = ? AND org_type = 'CLIENT'").get(clientOrgId);
  if (!title || !client) return Response.json({ error: "Please give a title and pick the client." }, { status: 400 });
  const files = [];
  for (const entry of form.getAll("files")) {
    if (!(entry instanceof File) || entry.size === 0) continue;
    if (entry.size > MAX_FILE) return Response.json({ error: `${entry.name} is larger than 10 MB.` }, { status: 400 });
    files.push({ name: entry.name, mime: entry.type || "text/plain", data: Buffer.from(await entry.arrayBuffer()) });
  }
  if (!description && files.length === 0) {
    return Response.json({ error: "Please paste the project description or attach a file." }, { status: 400 });
  }
  const result = await draftTender({ title, clientOrgId, ownerUserId: user.user_id, description, files });
  if (!result.ok) return result.response;
  return Response.json({ rfxId: result.rfxId });
}
