import Link from "next/link";
import { respondToInvitation } from "@/app/actions";
import { Card, H2, LinkButton, Muted, PageTitle, Pill, SubmitButton } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/fields";
import { library, listTenders, participation, stageName, validityPill } from "@/lib/tenders";

export const instant = false;

/** Vendor home: new invitations, active tenders with own status, document library at a glance. */
export default async function MyTenders() {
  const user = await requireUser("VENDOR");
  const tenders = listTenders(user).map((t) => ({ t, p: participation(t.rfx_id, user.org_id)! }));
  const invited = tenders.filter(({ p }) => p.status === "INVITED");
  const active = tenders.filter(({ p }) => p.status === "CONFIRMED");
  const docs = library(user.org_id);
  const ownStatus = (rfxId: string, stageId: number | null) =>
    stageId
      ? (db().prepare("SELECT status FROM vendor_response WHERE stage_id = ? AND vendor_org_id = ?").get(stageId, user.org_id) as { status: string } | undefined)?.status
      : undefined;

  return (
    <>
      <PageTitle title="My tenders" intro="Tenders you were invited to. You only ever see your own submissions." />
      {invited.map(({ t }) => (
        <Card key={t.rfx_id} label="New invitation" className="border-[#0B6B63]">
          <div className="text-xs font-bold uppercase tracking-wide text-[#0B5A53]">New invitation</div>
          <H2>
            {t.rfx_id}: {t.title}
          </H2>
          <Muted>
            Invited by {t.client_name}. {t.deadline ? `Current stage ${t.stage_type}, deadline ${formatDate(t.deadline)}.` : ""}
          </Muted>
          <div className="mt-3 flex flex-wrap gap-2">
            <form action={respondToInvitation.bind(null, t.rfx_id, true)}>
              <SubmitButton theme="vendor">Accept participation</SubmitButton>
            </form>
            <form action={respondToInvitation.bind(null, t.rfx_id, false)}>
              <SubmitButton theme="vendor" primary={false}>
                Decline
              </SubmitButton>
            </form>
          </div>
        </Card>
      ))}
      <Card label="Active tenders">
        <H2>Active tenders</H2>
        {active.length === 0 && <Muted className="mt-2">No active tenders.</Muted>}
        <ul className="mt-3 flex flex-col gap-3">
          {active.map(({ t }) => {
            const status = ownStatus(t.rfx_id, t.current_stage_id);
            return (
              <li key={t.rfx_id} className="flex flex-wrap items-center gap-4 rounded-xl border border-[#ECEEF2] p-4">
                <div className="min-w-60 flex-1">
                  <strong>{t.rfx_id}</strong>
                  <br />
                  <span className="text-[#566074]">
                    {t.title}, {t.client_name}
                  </span>
                </div>
                {t.stage_type && <Pill kind="active">{stageName({ stage_type: t.stage_type, custom_name: null })}</Pill>}
                <div>
                  <div className="text-xs uppercase text-[#566074]">Your status</div>
                  {status === "EVALUATED" || status === "SUBMITTED" ? "Submitted" : status === "DRAFT" ? "Draft in progress" : "Not started"}
                </div>
                <div>
                  <div className="text-xs uppercase text-[#566074]">Deadline</div>
                  {formatDate(t.deadline)}
                </div>
                <LinkButton theme="vendor" href={`/vendor/tenders/${t.rfx_id}`} primary={false}>
                  Open tender
                </LinkButton>
              </li>
            );
          })}
        </ul>
      </Card>
      <Card label="Document library">
        <div className="flex items-center gap-3">
          <H2>Document library</H2>
          <div className="flex-1" />
          <Link href="/vendor/library" className="font-semibold text-[#0B5A53] underline">
            Manage
          </Link>
        </div>
        <ul className="mt-3 grid gap-2 md:grid-cols-2">
          {docs.map((d) => {
            const v = validityPill(d.valid_until);
            return (
              <li key={d.document_id} className="flex items-center gap-2 rounded-lg bg-[#F8F9FB] p-3">
                <span className="flex-1">
                  <strong>{d.title}</strong>
                  <br />
                  <span className="text-xs text-[#566074]">{d.doc_type}</span>
                </span>
                <Pill kind={v.kind}>{v.label}</Pill>
              </li>
            );
          })}
        </ul>
      </Card>
    </>
  );
}
