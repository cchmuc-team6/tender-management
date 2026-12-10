import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { isMock } from "@/lib/tender";
import { ChatFlow } from "./chat-flow";

// Reads the session and env per request: render at request time, no prerendering.
export const instant = false;

/** Entry point for a new tender: documents in, Claude drafts, asks at most 3 questions and suggests vendors. */
export default async function ChatTender() {
  await requireUser("TENDER_OWNER");
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Start a new tender with Claude</h1>
          <p className="text-[#566074]">Drop in your documents. Claude drafts the tender, asks at most 3 questions and suggests vendors.</p>
        </div>
        <div className="flex items-center gap-3">
          {isMock() && (
            <span className="rounded-full border border-[#E6CF6B] bg-[#FFF3C4] px-3 py-0.5 text-xs font-semibold">
              Mock mode: Claude is not called
            </span>
          )}
          <Link href="/owner/tenders/new" className="text-[#1F3A93] underline">
            Advanced form (all fields and stages)
          </Link>
        </div>
      </div>
      <ChatFlow />
      <p className="max-w-[860px] text-xs text-[#566074]">
        <strong>Where your data goes:</strong> uploaded documents are sent once to the Claude API (Anthropic) for analysis
        and are not stored. The drafted tender and vendor invitations are stored in a SQLite database on this server only.
      </p>
    </>
  );
}
