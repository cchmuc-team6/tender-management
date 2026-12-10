import { connection } from "next/server";
import { notFound } from "next/navigation";
import { TenderCard, type Tender } from "@/components/tender-card";
import { Breadcrumb, Card, H2, Muted } from "@/components/ui";
import { getInvitations, getTender } from "@/lib/db";
import { ROUTES } from "@/lib/demo-data";


// Reads the database or env per request: render at request time, no prerendering.
export const instant = false;

/** A tender published through the chat flow, with the invited vendors and Claude's reasons. */
export default async function PublishedTender({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await connection();
  const tender = getTender(Number(id));
  if (!tender || tender.status !== "published") notFound();
  const invitations = getInvitations(tender.id);
  return (
    <>
      <Breadcrumb href={ROUTES.ownerHome} label="Tenders" current={`Tender #${tender.id}`} />
      <div>
        <h1 className="text-2xl font-bold">{tender.title}</h1>
        <Muted>
          Published {tender.published_at} UTC, drafted by Claude from {tender.source_files.length} document(s)
        </Muted>
      </div>
      <TenderCard tender={tender.data as Tender} />
      <Card>
        <H2>Invited vendors ({invitations.length})</H2>
        <ul className="mt-3 flex flex-col gap-2">
          {invitations.map((i) => (
            <li key={i.vendor_id} className="flex items-start gap-3 rounded-lg border border-[#DDE1E8] p-3">
              <div className="flex-1">
                <strong>{i.vendor_name}</strong>
                <div className="text-[#566074]">{i.reason}</div>
              </div>
              <span className="rounded-lg bg-[#D9F1EC] px-2 py-1 font-bold text-[#1F8A70]">{i.score}%</span>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
