import { uploadDocument } from "@/app/actions";
import { ActionForm } from "@/components/forms";
import { Card, H2, Muted, PageTitle, Pill, inputClass, labelClass } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/fields";
import { library, validityPill } from "@/lib/tenders";

export const instant = false;

/** Document library of the vendor organization: upload once, attach to any tender. */
export default async function Library() {
  const user = await requireUser("VENDOR");
  const docs = library(user.org_id);
  return (
    <>
      <PageTitle title="Document library" intro="Approvals (Zulassungen), certificates (Zertifikate) and supporting documents. Upload once, attach to any tender." />
      <Card className="overflow-x-auto p-0" label="Documents">
        <table className="w-full min-w-[640px] text-left">
          <thead className="bg-[#F8F9FB] text-xs uppercase tracking-wide text-[#566074]">
            <tr>
              <th className="p-3">Document</th>
              <th className="p-3">Type</th>
              <th className="p-3">Validity</th>
              <th className="p-3">Uploaded</th>
            </tr>
          </thead>
          <tbody>
            {docs.map((d) => {
              const v = validityPill(d.valid_until);
              return (
                <tr key={d.document_id} className="border-t border-[#ECEEF2]">
                  <td className="p-3">
                    <strong>{d.title}</strong>
                    <br />
                    <span className="text-xs text-[#566074]">{d.file_name}</span>
                  </td>
                  <td className="p-3">{d.doc_type}</td>
                  <td className="p-3">
                    <Pill kind={v.kind}>{v.label}</Pill>
                  </td>
                  <td className="p-3">{formatDate(d.uploaded_at)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      <Card label="Upload">
        <H2>Upload document</H2>
        <Muted className="mb-3">PDF or text, max. 10 MB. Stored in the app&apos;s database folder on the server; sent to Claude only when a response you submit is checked.</Muted>
        <ActionForm action={uploadDocument} theme="vendor" submitLabel="Upload" className="grid gap-3 md:grid-cols-2">
          <label className={labelClass}>
            Title
            <input name="title" className={inputClass} placeholder="e.g. ISO 9001 certificate" />
          </label>
          <label className={labelClass}>
            Type
            <select name="doc_type" className={inputClass}>
              <option value="CERTIFICATE">Certificate (Zertifikat)</option>
              <option value="APPROVAL">Approval (Zulassung)</option>
              <option value="SUPPORTING_DOC">Supporting document</option>
              <option value="OFFER">Offer document</option>
            </select>
          </label>
          <label className={labelClass}>
            Valid until (if any)
            <input name="valid_until" type="date" className={inputClass} />
          </label>
          <label className={labelClass}>
            File
            <input name="file" type="file" required accept=".pdf,.txt,.md" className="font-normal" />
          </label>
        </ActionForm>
      </Card>
    </>
  );
}
