import Link from "next/link";
import { Card, H2, Muted, Pill, PrimaryButton, SecondaryButton } from "@/components/ui";
import { ROUTES, VENDOR_LIBRARY, VENDOR_NOTIFICATIONS, VENDOR_TENDERS } from "@/lib/demo-data";

export default function VendorHome() {
  return (
    <>
      <div>
        <h1 className="text-2xl font-bold">My tenders</h1>
        <Muted>Tenders you were invited to. You only ever see your own submissions.</Muted>
      </div>

      <section
        aria-label="Invitations"
        className="flex flex-wrap items-center gap-4 rounded-2xl border-2 border-[#0B6B63] bg-[#E2F3F1] p-5"
      >
        <div className="flex-1">
          <div className="text-xs font-bold tracking-wide text-[#0B5A53]">NEW INVITATION</div>
          <div className="text-lg font-bold">Tender A2: Solarpark Hofwiesen: O&amp;M services 2027-2037</div>
          <div className="text-[#566074]">Invited by Company ABC. Please respond by 15 Dec 2026.</div>
        </div>
        <PrimaryButton role="vendor" href={ROUTES.vendorTerms}>
          Accept participation
        </PrimaryButton>
        <SecondaryButton role="vendor">Decline</SecondaryButton>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card label="Active tenders">
          <H2>Active tenders</H2>
          <ul className="mt-3 flex flex-col gap-3">
            {VENDOR_TENDERS.map((t) => (
              <li key={t.name} className="rounded-xl border border-[#DDE1E8] p-4">
                <div className="flex items-start justify-between gap-3">
                  <span>
                    <strong>{t.name}</strong>
                    <br />
                    <span className="text-[#566074]">{t.sub}</span>
                  </span>
                  <Pill pill={t.phase} />
                </div>
                <div className="mt-3 flex flex-wrap items-end gap-4">
                  <span className="flex-1">
                    <span className="text-xs text-[#566074]">Your status</span>
                    <br />
                    {t.status}
                  </span>
                  <span>
                    <span className="text-xs text-[#566074]">Deadline</span>
                    <br />
                    {t.deadline}
                  </span>
                  <Link href={t.href} className="font-semibold text-[#0B6B63] underline">
                    Open tender
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card label="Document library">
          <H2>Document library</H2>
          <Muted className="mt-1">Zulassungen, Zertifikate and supporting documents. Upload once, attach to any tender.</Muted>
          <ul className="mt-3 flex flex-col">
            {VENDOR_LIBRARY.map((d) => (
              <li key={d.name} className="flex items-center gap-3 border-t border-[#ECEEF2] py-3 first:border-t-0">
                <span className="flex-1">
                  <strong>{d.name}</strong>
                  <br />
                  <span className="text-[#566074]">{d.type}</span>
                </span>
                <Pill pill={d.pill} />
              </li>
            ))}
          </ul>
          <div className="mt-3">
            <SecondaryButton role="vendor">Upload document</SecondaryButton>
          </div>
        </Card>
      </div>

      <Card label="Notifications">
        <H2>Notifications</H2>
        <ul className="mt-3 flex flex-col gap-2">
          {VENDOR_NOTIFICATIONS.map((n) => (
            <li key={n} className="rounded-lg bg-[#F8F9FB] p-3">
              {n}
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
