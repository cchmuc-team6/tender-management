import { callLogSnapshot } from "@/lib/call-log";
import { errorJson } from "@/lib/errors";

export async function GET() {
  try {
    return Response.json(await callLogSnapshot());
  } catch (error) {
    return errorJson(error);
  }
}
