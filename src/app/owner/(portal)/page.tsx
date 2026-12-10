import { connection } from "next/server";
import Link from "next/link";
import { Card, H2, Muted, Pill, PrimaryButton } from "@/components/ui";
import { listPublished } from "@/lib/db";
import { OWNER_ALERTS, OWNER_KPIS, OWNER_TENDERS, ROUTES, type Pill as PillData } from "@/lib/demo-data";


type Row = { name: string; sub: string; client: string; phase: PillData; vendors: string; deadline: string; funding: PillData; href: string };

/** Tenders published through the chat flow, shown above the sample rows. */
function publishedRows(): Row[] {
  return listPublished().map((t) => {
    const data = t.data as { deadline?: string | null };
    return {
      name: `Tender #${t.id}`,
      sub: t.title,
      client: "Company ABC",
      phase: { label: "Published", kind: "active" },
      vendors: `${t.invitations.length} invited`,
      deadline: data.deadline ?? "open",
      funding: { label: "Not checked", kind: "idle" },
      href: ROUTES.ownerPublished(t.id),
    };
  });
}

// Reads the database or env per request: render at request time, no prerendering.
export const instant = false;

export default async function OwnerHome() {
  await connection();
  const rows: Row[] = [...publishedRows(), ...OWNER_TENDERS];
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Tenders</h1>
          <Muted>Everything you own or co-manage with Beratungsfirma XY.</Muted>
        </div>
        <PrimaryButton role="owner" href={ROUTES.ownerSetup}>
          + New tender with Claude
        </PrimaryButton>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {OWNER_KPIS.map((k) => (
          <div key={k.label} className="rounded-2xl border border-[#DDE1E8] bg-white p-4">
            <div className="text-3xl font-bold">{k.value}</div>
            <div className="text-[#566074]">{k.label}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <Card label="Tender list" className="overflow-x-auto">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <H2>All tenders</H2>
            <label className="flex items-center gap-2 text-[#566074]">
              Search
              <input
                type="search"
                placeholder="Tender or vendor"
                className="min-h-10 rounded-lg border border-[#C5CBD6] px-3 text-[#101A2E]"
              />
            </label>
          </div>
          <table className="mt-4 w-full min-w-[760px] text-left">
            <thead className="text-xs uppercase tracking-wide text-[#566074]">
              <tr>
                <th className="py-2 pr-3">Tender</th>
                <th className="py-2 pr-3">Auftraggeber</th>
                <th className="py-2 pr-3">Phase</th>
                <th className="py-2 pr-3">Vendors</th>
                <th className="py-2 pr-3">Next deadline</th>
                <th className="py-2">Fördermittel</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.name} className="border-t border-[#ECEEF2] hover:bg-[#F8F9FB]">
                  <td className="py-3 pr-3">
                    <Link href={t.href} className="block">
                      <strong>{t.name}</strong>
                      <br />
                      <span className="text-[#566074]">{t.sub}</span>
                    </Link>
                  </td>
                  <td className="py-3 pr-3">{t.client}</td>
                  <td className="py-3 pr-3">
                    <Pill pill={t.phase} />
                  </td>
                  <td className="py-3 pr-3">{t.vendors}</td>
                  <td className="py-3 pr-3">{t.deadline}</td>
                  <td className="py-3">
                    <Pill pill={t.funding} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card label="Needs attention">
          <H2>Needs your attention</H2>
          <ul className="mt-3 flex flex-col gap-3">
            {OWNER_ALERTS.map((a) => (
              <li key={a.text} className="rounded-lg border-l-4 border-[#E0A100] bg-[#FFF8EA] p-3">
                <div>{a.text}</div>
                <Link href={a.href} className="mt-1 inline-block font-semibold text-[#1F3A93] underline">
                  {a.action}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
