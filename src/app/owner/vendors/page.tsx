import { createVendor, newSetupLink } from "@/app/actions";
import { ActionForm } from "@/components/forms";
import { Card, H2, Muted, PageTitle, Pill, inputClass, labelClass } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/fields";

export const instant = false;

/** The tender owner creates vendor organizations and their user (DECISIONS.md D11). */
export default async function Vendors() {
  await requireUser("TENDER_OWNER");
  const rows = db()
    .prepare(
      `SELECT o.org_id, o.name AS org_name, o.created_at, u.user_id, u.name, u.email, u.password_hash IS NOT NULL AS has_password,
         u.last_login_at, (SELECT COUNT(*) FROM vendor_participation p WHERE p.vendor_org_id = o.org_id) AS tenders
       FROM organization o LEFT JOIN user u ON u.org_id = o.org_id WHERE o.org_type = 'VENDOR' ORDER BY o.name, u.name`,
    )
    .all() as { org_id: number; org_name: string; created_at: string; user_id: number | null; name: string | null; email: string | null; has_password: number; last_login_at: string | null; tenders: number }[];
  return (
    <>
      <PageTitle title="Vendors" intro="Create a vendor organization with its user. The user gets a one-time link and sets the password; nobody else knows it." />
      <Card className="overflow-x-auto p-0" label="Vendor organizations">
        <table className="w-full min-w-[720px] text-left">
          <thead className="bg-[#F8F9FB] text-xs uppercase tracking-wide text-[#566074]">
            <tr>
              <th className="p-3">Organization</th>
              <th className="p-3">User</th>
              <th className="p-3">Access</th>
              <th className="p-3">Tenders</th>
              <th className="p-3">Set-up link</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={`${r.org_id}-${r.user_id}`} className="border-t border-[#ECEEF2] align-top">
                <td className="p-3 font-semibold">{r.org_name}</td>
                <td className="p-3">
                  {r.name}
                  <br />
                  <span className="text-[#566074]">{r.email}</span>
                </td>
                <td className="p-3">
                  {r.has_password ? <Pill kind="done">Active</Pill> : <Pill kind="warn">Password not set</Pill>}
                  {r.last_login_at && <div className="text-xs text-[#566074]">Last sign-in {formatDate(r.last_login_at)}</div>}
                </td>
                <td className="p-3">{r.tenders}</td>
                <td className="p-3">
                  {r.user_id && (
                    <ActionForm action={newSetupLink} theme="owner" submitLabel="New link" secondary className="flex flex-col gap-2">
                      <input type="hidden" name="user_id" value={r.user_id} />
                    </ActionForm>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Card label="New vendor">
        <H2>New vendor</H2>
        <Muted className="mb-3">Then invite the vendor to a tender on the tender&apos;s page.</Muted>
        <ActionForm action={createVendor} theme="owner" submitLabel="Create vendor and link" className="grid gap-3 md:grid-cols-3">
          <label className={labelClass}>
            Company
            <input name="org_name" required className={inputClass} />
          </label>
          <label className={labelClass}>
            Contact name
            <input name="contact_name" required className={inputClass} />
          </label>
          <label className={labelClass}>
            Email
            <input name="email" type="email" required className={inputClass} />
          </label>
        </ActionForm>
      </Card>
    </>
  );
}
