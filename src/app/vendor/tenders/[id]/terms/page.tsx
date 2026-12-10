import { acceptTerms } from "@/app/actions";
import { ActionForm } from "@/components/forms";
import { Card, Muted, PageTitle } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { NDA_VERSION } from "@/lib/seed";
import { getTender } from "@/lib/tenders";

export const instant = false;

/** Before seeing the documents, the vendor user confirms NDA and no conflict of interest (DECISIONS.md D12). */
export default async function Terms({ params }: PageProps<"/vendor/tenders/[id]/terms">) {
  const user = await requireUser("VENDOR");
  const { id } = await params;
  const rfx = getTender(user, id);
  return (
    <>
      <PageTitle title={`${rfx.rfx_id}: ${rfx.title}`} intro="Before you see the documents, please confirm both points." />
      <Card>
        <ActionForm action={acceptTerms.bind(null, rfx.rfx_id)} theme="vendor" submitLabel="Confirm and continue">
          <label className="flex items-start gap-3">
            <input type="checkbox" name="nda" className="mt-0.5 h-5 w-5 accent-[#0B6B63]" />
            <span>
              I accept the confidentiality agreement (NDA) for this tender ({NDA_VERSION}).
            </span>
          </label>
          <label className="flex items-start gap-3">
            <input type="checkbox" name="conflict" className="mt-0.5 h-5 w-5 accent-[#0B6B63]" />
            <span>I confirm there is no conflict of interest with {rfx.client_name}.</span>
          </label>
          <Muted>Your confirmation is stored with your name ({user.name}), the time and the NDA version, and cannot be changed afterwards.</Muted>
        </ActionForm>
      </Card>
    </>
  );
}
