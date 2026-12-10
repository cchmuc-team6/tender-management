import { Breadcrumb, PageTitle } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { NewTenderForm } from "./new-tender-form";

export const instant = false;

/** New tender: the owner gives a title and the project description; Claude fills the rest (DECISIONS.md D8). */
export default async function NewTender() {
  await requireUser("TENDER_OWNER");
  // node:sqlite rows have a null prototype, which React cannot pass to a client component: copy into plain objects.
  const rows = db().prepare("SELECT org_id, name FROM organization WHERE org_type = 'CLIENT' ORDER BY name").all() as { org_id: number; name: string }[];
  const clients = rows.map((r) => ({ org_id: r.org_id, name: r.name }));
  return (
    <>
      <Breadcrumb href="/owner" label="Tenders" current="New tender" />
      <PageTitle
        title="New tender"
        intro="Paste the project description or attach it (PDF, text). Claude fills the form, proposes stages, evaluation criteria and questions to vendors. You check and change everything afterwards."
      />
      <NewTenderForm clients={clients} />
    </>
  );
}
