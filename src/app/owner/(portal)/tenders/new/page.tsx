import { connection } from "next/server";
import Link from "next/link";
import { Muted } from "@/components/ui";
import { ROUTES } from "@/lib/demo-data";
import { isMock } from "@/lib/tender";
import { ChatFlow } from "./chat-flow";


// Reads the database or env per request: render at request time, no prerendering.
export const instant = false;

export default async function NewTender() {
  await connection();
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">New tender</h1>
          <Muted>Drop in your documents. Claude drafts the tender, asks at most 3 questions and suggests vendors.</Muted>
        </div>
        <div className="flex items-center gap-3">
          {isMock() && (
            <span className="rounded-full border border-[#E6CF6B] bg-[#FFF3C4] px-3 py-0.5 text-xs font-semibold">
              Mock mode: Claude is not called
            </span>
          )}
          <Link href={ROUTES.ownerStages} className="text-[#1F3A93] underline">
            Advanced setup (stages, rules)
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
