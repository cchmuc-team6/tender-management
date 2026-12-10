import { Breadcrumb, Card, H2, Muted, Pill, PrimaryButton, SecondaryButton, StepBar } from "@/components/ui";
import { ROUTES, VENDOR_ATTACHMENTS, VENDOR_DOCS, VENDOR_STEPS } from "@/lib/demo-data";

const input = "min-h-11 rounded-lg border border-[#C5CBD6] px-3 font-normal";

export default function VendorTender() {
  const complete = VENDOR_ATTACHMENTS.filter((a) => a.pill.kind !== "bad").length;
  return (
    <>
      <div className="flex flex-col gap-1">
        <Breadcrumb href={ROUTES.vendorHome} label="My tenders" current="Tender A1" />
        <h1 className="text-2xl font-bold">Tender A1: Solarpark Hofwiesen 20 MWp: EPC contract</h1>
        <Muted>Issued by Company ABC. You are taking part as Vendor A.</Muted>
      </div>

      <section
        aria-label="Document update"
        className="flex flex-wrap items-center gap-4 rounded-xl border border-[#F2D48A] bg-[#FFF8EA] p-4"
      >
        <div className="flex-1">
          <strong>Projektbeschreibung was updated to version 3.</strong>
          <br />
          <span className="text-[#566074]">Changed on 02 Nov 2026: grid connection changed to 20 kV, cable route to the substation added.</span>
        </div>
        <a href="#" className="font-semibold text-[#0B6B63] underline">
          View changes
        </a>
        <PrimaryButton role="vendor">Confirm I have read it</PrimaryButton>
      </section>

      <StepBar steps={VENDOR_STEPS} role="vendor" />

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-5">
          <Card label="Your RFP">
            <div className="flex items-center justify-between">
              <H2>Your RFP</H2>
              <Pill pill={{ label: "Draft, saved 09 Dec", kind: "idle" }} />
            </div>
            <div className="mt-4 flex flex-col gap-4">
              <label className="flex flex-col gap-1.5 font-semibold">
                Proposal title
                <input type="text" defaultValue="Solarpark Hofwiesen EPC, proposal Vendor A" className={input} />
              </label>
              <label className="flex flex-col gap-1.5 font-semibold">
                Executive summary
                <textarea
                  rows={4}
                  placeholder="Describe your technical concept, module and inverter choice, schedule and guaranteed performance ratio."
                  className="rounded-lg border border-[#C5CBD6] p-3 font-normal"
                />
              </label>
              <div className="grid gap-4 md:grid-cols-2">
                <label className="flex flex-col gap-1.5 font-semibold">
                  Price (EUR/kWp, net)
                  <input type="text" placeholder="e.g. 505" className={input} />
                </label>
                <label className="flex flex-col gap-1.5 font-semibold">
                  Commissioning date
                  <input type="text" placeholder="DD.MM.YYYY" className={input} />
                </label>
              </div>
            </div>
          </Card>

          <Card label="Required attachments">
            <div className="flex items-center justify-between">
              <H2>Required attachments</H2>
              <span className="text-[#566074]">
                {complete} of {VENDOR_ATTACHMENTS.length} complete
              </span>
            </div>
            <div className="mt-2 h-2 rounded-full bg-[#ECEEF2]">
              <div
                className="h-2 rounded-full bg-[#0B6B63]"
                style={{ width: `${(complete / VENDOR_ATTACHMENTS.length) * 100}%` }}
              />
            </div>
            <ul className="mt-3 flex flex-col">
              {VENDOR_ATTACHMENTS.map((a) => (
                <li key={a.name} className="flex items-center gap-3 border-t border-[#ECEEF2] py-3 first:border-t-0">
                  <span className="flex-1">
                    <strong>{a.name}</strong>
                    <br />
                    <span className="text-[#566074]">{a.detail}</span>
                  </span>
                  <Pill pill={a.pill} />
                  <a href="#" className="font-semibold text-[#0B6B63] underline">
                    {a.action}
                  </a>
                </li>
              ))}
            </ul>
          </Card>

          <div className="flex flex-wrap items-center gap-3">
            <PrimaryButton role="vendor">Submit proposal</PrimaryButton>
            <SecondaryButton role="vendor">Save draft</SecondaryButton>
            <span className="text-[#566074]">You can edit and resubmit until 18 Dec 2026.</span>
          </div>
        </div>

        <div className="flex flex-col gap-5">
          <section className="rounded-2xl bg-[#0B6B63] p-5 text-white">
            <div className="text-xs font-bold tracking-wide opacity-80">TIME LEFT FOR RFP</div>
            <div className="text-4xl font-bold">8 days</div>
            <div className="opacity-80">Deadline 18 Dec 2026</div>
          </section>
          <Card>
            <H2>Tender documents</H2>
            <ul className="mt-3 flex flex-col">
              {VENDOR_DOCS.map((d) => (
                <li key={d.name} className="flex items-center gap-3 border-t border-[#ECEEF2] py-3 first:border-t-0">
                  <span className="flex-1">
                    <strong>{d.name}</strong>
                    <br />
                    <span className="text-[#566074]">{d.meta}</span>
                  </span>
                  <a href="#" className="font-semibold text-[#0B6B63] underline">
                    Download
                  </a>
                </li>
              ))}
            </ul>
          </Card>
          <Card className="flex flex-col gap-3">
            <H2>Questions to the tender owner</H2>
            <label className="flex flex-col gap-1.5 font-semibold">
              Your question
              <textarea
                rows={2}
                placeholder="Ask about scope, schedule or format."
                className="rounded-lg border border-[#C5CBD6] p-3 font-normal"
              />
            </label>
            <div>
              <SecondaryButton role="vendor">Send question</SecondaryButton>
            </div>
            <div className="rounded-lg bg-[#F8F9FB] p-3">
              <div>Does the scope include the 3.2 km 20 kV cable route to the substation?</div>
              <Pill pill={{ label: "Awaiting answer", kind: "warn" }} />
            </div>
            <Muted className="text-xs">
              Other vendors never see your submission. Published answers are shared with all vendors anonymously.
            </Muted>
          </Card>
        </div>
      </div>
    </>
  );
}
