import { Breadcrumb, Card, H2, Muted, Pill, PrimaryButton, SecondaryButton, StepBar } from "@/components/ui";
import {
  AUDIT_TRAIL,
  OWNER_DOCS,
  OWNER_QUESTIONS,
  OWNER_STEPS,
  ROUTES,
  VENDOR_RESPONSE_COLUMNS,
  VENDOR_RESPONSES,
} from "@/lib/demo-data";

export default function OwnerTender() {
  return (
    <>
      <div className="flex flex-col gap-2">
        <Breadcrumb href={ROUTES.ownerHome} label="Tenders" current="Tender A1" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">Tender A1: Solarpark Hofwiesen 20 MWp: EPC contract</h1>
          <div className="flex flex-wrap gap-2">
            <SecondaryButton role="owner" href={ROUTES.ownerSetup}>
              Edit tender and stages
            </SecondaryButton>
            <SecondaryButton role="owner">Export tender file</SecondaryButton>
            <PrimaryButton role="owner">Invite vendor</PrimaryButton>
          </div>
        </div>
        <Muted>Company ABC · Beratungsfirma XY · Vendor A, B, C</Muted>
      </div>

      <StepBar steps={OWNER_STEPS} role="owner" />

      <Card label="Vendor responses" className="overflow-x-auto">
        <div className="flex flex-wrap items-center gap-3">
          <H2>Vendor responses</H2>
          <span className="rounded-full bg-[#FFF1D6] px-2.5 py-0.5 text-xs font-semibold text-[#6B4100]">
            RFP submissions sealed until 18 Dec 2026
          </span>
          <div className="flex-1" />
          <PrimaryButton role="owner" href={ROUTES.ownerEvaluation}>
            Evaluate vendors
          </PrimaryButton>
        </div>
        <table className="mt-4 w-full min-w-[760px] text-left">
          <thead className="text-xs uppercase tracking-wide text-[#566074]">
            <tr>
              <th className="py-2 pr-3">Vendor</th>
              {VENDOR_RESPONSE_COLUMNS.map((c) => (
                <th key={c} className="py-2 pr-3">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {VENDOR_RESPONSES.map((v) => (
              <tr key={v.name} className="border-t border-[#ECEEF2]">
                <td className="py-3 pr-3">
                  <strong>{v.name}</strong>
                  <br />
                  <span className={v.sub === "Confirmed" ? "text-[#566074]" : "text-[#6B4100]"}>{v.sub}</span>
                </td>
                {v.cells.map((c, i) => (
                  <td key={VENDOR_RESPONSE_COLUMNS[i]} className="py-3 pr-3">
                    <Pill pill={c} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="flex flex-col gap-5">
          <Card>
            <H2>Projektbeschreibung</H2>
            <p className="mt-2">
              Turnkey construction of the ground-mounted PV plant Solarpark Hofwiesen (20 MWp / 16 MWac) in Bavaria
              for Company ABC, commissioning by Q4 2027. Scope covers design, modules, inverters, mounting structure,
              20 kV grid connection and commissioning tests (IEC 62446).
            </p>
            <Muted className="mt-2">Version 3, published 02 Nov 2026, visible to all invited vendors.</Muted>
            <div className="mt-3 flex gap-4 font-semibold text-[#1F3A93]">
              <a href="#" className="underline">
                Edit description
              </a>
              <a href="#" className="underline">
                Version history
              </a>
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <H2>Fördermittel</H2>
              <Pill pill={{ label: "To be clarified", kind: "warn" }} />
            </div>
            <p className="mt-2">
              Not decided yet: bid in the EEG solar auction of the Bundesnetzagentur or sell the power via a PPA.
              This sets the commissioning deadline and the conditions vendors must meet.
            </p>
            <div className="mt-3">
              <SecondaryButton role="owner">Link funding programme</SecondaryButton>
            </div>
          </Card>
          <Card>
            <H2>Deadline control</H2>
            <p className="mt-2">
              RFP closes on 18 Dec 2026 and locks automatically. Vendors get reminders 7 and 2 days before.
            </p>
            <div className="mt-3">
              <SecondaryButton role="owner">Extend deadline for all vendors</SecondaryButton>
            </div>
            <Muted className="mt-2 text-xs">An extension needs a reason and is written to the audit trail.</Muted>
          </Card>
        </div>
        <div className="flex flex-col gap-5">
          <Card>
            <H2>Tender documents</H2>
            <ul className="mt-3 flex flex-col">
              {OWNER_DOCS.map((d) => (
                <li key={d.name} className="flex items-center gap-3 border-t border-[#ECEEF2] py-3 first:border-t-0">
                  <span className="flex-1">
                    <strong>{d.name}</strong>
                    <br />
                    <span className="text-[#566074]">{d.meta}</span>
                  </span>
                  <Pill pill={d.pill} />
                  <a href="#" className="font-semibold text-[#1F3A93] underline">
                    Open
                  </a>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <H2>Clarification questions</H2>
            <Muted className="mt-1">Answers are published to all vendors without naming the asker.</Muted>
            <ul className="mt-3 flex flex-col gap-3">
              {OWNER_QUESTIONS.map((q) => (
                <li key={q.text} className="rounded-lg bg-[#F8F9FB] p-3">
                  <div className="text-xs text-[#566074]">{q.from}</div>
                  <div className="font-semibold">{q.text}</div>
                  <a href="#" className="mt-1 inline-block font-semibold text-[#1F3A93] underline">
                    Write answer
                  </a>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <Card label="Audit trail">
        <div className="flex items-center justify-between">
          <H2>Audit trail</H2>
          <SecondaryButton role="owner">Export log</SecondaryButton>
        </div>
        <div className="mt-3 flex flex-col">
          {AUDIT_TRAIL.map((e) => (
            <div
              key={e.when + e.what}
              className="grid grid-cols-[160px_120px_1fr] gap-3 border-t border-[#ECEEF2] py-2 first:border-t-0"
            >
              <span className="text-[#566074]">{e.when}</span>
              <strong>{e.who}</strong>
              <span>{e.what}</span>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
