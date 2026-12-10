import Link from "next/link";
import { Card, H2, LinkButton, Muted, PageTitle, Pill } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { daysUntil, formatDate } from "@/lib/fields";
import { listTenders, participations, stageName } from "@/lib/tenders";

export const instant = false;

const FUNDING: Record<string, { kind: "warn" | "idle" | "done"; label: string }> = {
  TO_CLARIFY: { kind: "warn", label: "To be clarified" },
  NOT_REQUIRED: { kind: "idle", label: "Not required" },
  APPROVED: { kind: "done", label: "Approved" },
};

/** View: all tenders the user may see, with vendors and the next deadline. */
export default async function Tenders() {
  const user = await requireUser("TENDER_OWNER", "CLIENT");
  const tenders = listTenders(user);
  const rows = tenders.map((t) => ({ t, parts: participations(t.rfx_id) }));
  const ids = tenders.map((t) => t.rfx_id);
  const placeholders = ids.map(() => "?").join(",") || "''";
  const toReview = (db()
    .prepare(`SELECT COUNT(*) AS n FROM vendor_response WHERE status = 'SUBMITTED' AND rfx_id IN (${placeholders})`)
    .get(...ids) as { n: number }).n;
  const soon = tenders.filter((t) => { const d = daysUntil(t.deadline); return d !== null && d >= 0 && d <= 7; }).length;
  const attention = rows.flatMap(({ t, parts }) =>
    parts.filter((p) => p.status === "INVITED").map((p) => ({ text: `${p.vendor_name} has not confirmed participation in ${t.rfx_id}.`, href: `/owner/tenders/${t.rfx_id}` })),
  );
  const unchecked = db()
    .prepare(
      `SELECT DISTINCT r.rfx_id, o.name FROM vendor_response r JOIN organization o ON o.org_id = r.vendor_org_id
       WHERE r.status = 'SUBMITTED' AND r.rfx_id IN (${placeholders})`,
    )
    .all(...ids) as { rfx_id: string; name: string }[];
  for (const u of unchecked) attention.push({ text: `${u.name}: response in ${u.rfx_id} is not yet checked by Claude.`, href: `/owner/tenders/${u.rfx_id}/evaluation` });

  const kpis = [
    { value: tenders.filter((t) => t.status === "ACTIVE").length, label: "Open tenders" },
    { value: rows.reduce((s, r) => s + r.parts.length, 0), label: "Vendors invited" },
    { value: toReview, label: "Responses to check" },
    { value: soon, label: "Deadlines in 7 days" },
  ];

  return (
    <>
      <PageTitle title="Tenders" intro={user.role === "CLIENT" ? `Tenders of ${user.org_name}. You can follow every step; changes are made by the tender owner.` : "Everything you own as tender owner."}>
        {user.role === "TENDER_OWNER" && (
          <div className="flex flex-wrap gap-2">
            <LinkButton theme="owner" href="/owner/tenders/chat">
              Start a new tender with Claude
            </LinkButton>
            <LinkButton theme="owner" href="/owner/tenders/new" primary={false}>
              Advanced form
            </LinkButton>
          </div>
        )}
      </PageTitle>
      <section aria-label="Key figures" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-xl border border-[#DDE1E8] bg-white p-4">
            <div className="text-3xl font-bold">{k.value}</div>
            <div className="text-[#566074]">{k.label}</div>
          </div>
        ))}
      </section>
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <Card className="overflow-x-auto p-0" label="All tenders">
          <table className="w-full min-w-[720px] text-left">
            <thead className="bg-[#F8F9FB] text-xs uppercase tracking-wide text-[#566074]">
              <tr>
                <th className="p-3">Tender</th>
                <th className="p-3">Client</th>
                <th className="p-3">Stage</th>
                <th className="p-3">Vendors</th>
                <th className="p-3">Next deadline</th>
                <th className="p-3">Funding</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ t, parts }) => (
                <tr key={t.rfx_id} className="border-t border-[#ECEEF2]">
                  <td className="p-3">
                    <Link href={`/owner/tenders/${t.rfx_id}`} className="font-semibold underline">
                      {t.rfx_id}
                    </Link>
                    <br />
                    <span className="text-[#566074]">{t.title}</span>
                  </td>
                  <td className="p-3">{t.client_name}</td>
                  <td className="p-3">
                    {t.status === "AWARDED" ? <Pill kind="done">Awarded</Pill> : t.stage_type ? <Pill kind="active">{stageName({ stage_type: t.stage_type, custom_name: null })}</Pill> : "–"}
                  </td>
                  <td className="p-3">
                    {parts.length} invited, {parts.filter((p) => p.status === "CONFIRMED").length} confirmed
                  </td>
                  <td className="p-3">{t.status === "AWARDED" ? "Closed" : formatDate(t.deadline)}</td>
                  <td className="p-3">{t.funding_status ? <Pill kind={FUNDING[t.funding_status].kind}>{FUNDING[t.funding_status].label}</Pill> : "–"}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-[#566074]">
                    No tenders yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </Card>
        <Card label="Needs your attention">
          <H2>Needs your attention</H2>
          {attention.length === 0 ? (
            <Muted className="mt-3">Nothing open.</Muted>
          ) : (
            <ul className="mt-3 flex flex-col gap-3">
              {attention.map((a) => (
                <li key={a.text} className="border-t border-[#ECEEF2] pt-3 first:border-0 first:pt-0">
                  {a.text}{" "}
                  <Link href={a.href} className="font-semibold text-[#1F3A93] underline">
                    Open
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
