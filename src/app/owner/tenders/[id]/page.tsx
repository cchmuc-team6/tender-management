import Link from "next/link";
import {
  addQuestion, deleteQuestion, inviteVendor, saveDescription, saveFields, saveStage,
} from "@/app/actions";
import { ActionForm } from "@/components/forms";
import { FieldInput, FieldView, groupFields } from "@/components/rfx-fields";
import {
  Breadcrumb, Card, H2, LinkButton, Muted, Pill, StageTabs, SubmitButton, inputClass, labelClass, type PillKind,
} from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { fieldsForStage, formatDate, readField } from "@/lib/fields";
import {
  STAGE_LABEL, attachments, canEdit, validityPill, consents, criteria, getTender, participations, questions, responses, stageName, stages,
} from "@/lib/tenders";

export const instant = false;

const STATUS_PILL: Record<string, { kind: PillKind; label: string }> = {
  INVITED: { kind: "warn", label: "Not confirmed" },
  CONFIRMED: { kind: "done", label: "Confirmed" },
  DECLINED: { kind: "bad", label: "Declined" },
  DRAFT: { kind: "idle", label: "Draft" },
  SUBMITTED: { kind: "active", label: "Submitted" },
  EVALUATED: { kind: "done", label: "Checked by Claude" },
};

/** Form of one tender (record view): stage tabs, fields of the stage, questions, vendors and documents. */
export default async function TenderForm({ params, searchParams }: PageProps<"/owner/tenders/[id]">) {
  const user = await requireUser("TENDER_OWNER", "CLIENT");
  const { id } = await params;
  const rfx = getTender(user, id);
  const editable = canEdit(user, rfx);
  const allStages = stages(rfx.rfx_id);
  const sp = await searchParams;
  const selected = allStages.find((s) => String(s.stage_id) === sp.stage) ?? allStages.find((s) => s.stage_id === rfx.current_stage_id) ?? allStages[0];
  const parts = participations(rfx.rfx_id);
  const resps = responses(user, rfx.rfx_id);
  const fields = selected ? fieldsForStage(selected.stage_type) : [];
  const qs = selected ? questions(selected.stage_id) : [];
  const crit = selected ? criteria(selected.stage_id) : [];
  const vendorOrgs = db()
    .prepare("SELECT org_id, name FROM organization WHERE org_type = 'VENDOR' AND org_id NOT IN (SELECT vendor_org_id FROM vendor_participation WHERE rfx_id = ?) ORDER BY name")
    .all(rfx.rfx_id) as { org_id: number; name: string }[];

  return (
    <>
      <div className="flex flex-col gap-2">
        <Breadcrumb href="/owner" label="Tenders" current={rfx.rfx_id} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">
            {rfx.rfx_id}: {rfx.title}
          </h1>
          {selected && (
            <LinkButton theme="owner" href={`/owner/tenders/${rfx.rfx_id}/evaluation?stage=${selected.stage_id}`}>
              Evaluate vendors
            </LinkButton>
          )}
        </div>
        <Muted>
          Client {rfx.client_name} · Tender owner {rfx.owner_name} · Vendors: {parts.map((p) => p.vendor_name).join(", ") || "none yet"}
          {rfx.ai_filled_at ? ` · Drafted by Claude on ${formatDate(String(rfx.ai_filled_at))}` : ""}
          {!editable && " · Read only"}
        </Muted>
        {rfx.status === "AWARDED" && (
          <Pill kind="done">Awarded on {formatDate(rfx.awarded_at)}</Pill>
        )}
      </div>

      <StageTabs
        theme="owner"
        items={allStages.map((s) => ({
          key: String(s.stage_id),
          code: stageName(s),
          label: STAGE_LABEL[s.stage_type],
          state: `${s.enabled ? s.status.charAt(0) + s.status.slice(1).toLowerCase() : "Switched off"}${s.deadline ? `, due ${formatDate(s.deadline)}` : ""}`,
          href: `/owner/tenders/${rfx.rfx_id}?stage=${s.stage_id}`,
          selected: s.stage_id === selected?.stage_id,
          status: s.status,
          current: s.stage_id === rfx.current_stage_id,
        }))}
      />

      {selected && (
        <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
          <Card label={`Form ${stageName(selected)}`}>
            <H2>
              Tender form: {stageName(selected)} · {STAGE_LABEL[selected.stage_type]}
            </H2>
            <Muted className="mb-4">Fields shown for this stage (field configuration). * = required in this stage.</Muted>
            {editable ? (
              <ActionForm action={saveFields.bind(null, rfx.rfx_id, selected.stage_type)} theme="owner" submitLabel="Save form">
                {groupFields(fields).map(([group, list]) => (
                  <fieldset key={group} className="grid gap-3 rounded-xl border border-[#ECEEF2] p-4 md:grid-cols-2">
                    <legend className="px-1 text-xs font-bold uppercase tracking-wide text-[#566074]">{group}</legend>
                    {list.map((f) => (
                      <FieldInput key={f.field_name} field={f} value={readField(rfx, f)} stageType={selected.stage_type} />
                    ))}
                  </fieldset>
                ))}
              </ActionForm>
            ) : (
              <div className="flex flex-col gap-4">
                {groupFields(fields).map(([group, list]) => (
                  <fieldset key={group} className="grid gap-3 rounded-xl border border-[#ECEEF2] p-4 md:grid-cols-2">
                    <legend className="px-1 text-xs font-bold uppercase tracking-wide text-[#566074]">{group}</legend>
                    {list.map((f) => (
                      <FieldView key={f.field_name} field={f} value={readField(rfx, f)} />
                    ))}
                  </fieldset>
                ))}
              </div>
            )}
          </Card>

          <div className="flex flex-col gap-5">
            <Card label="Stage settings">
              <H2>Stage settings</H2>
              {editable ? (
                <form action={saveStage.bind(null, rfx.rfx_id, selected.stage_id)} className="mt-3 flex flex-col gap-3">
                  <label className={labelClass}>
                    Status
                    <select name="status" defaultValue={selected.status} className={inputClass}>
                      <option value="DRAFT">Draft (vendors do not see it)</option>
                      <option value="OPEN">Open for submissions</option>
                      <option value="CLOSED">Closed</option>
                    </select>
                  </label>
                  <label className={labelClass}>
                    Deadline
                    <input type="date" name="deadline" defaultValue={selected.deadline ?? ""} className={inputClass} />
                  </label>
                  <label className="flex items-center gap-3 font-semibold">
                    <input type="checkbox" name="enabled" defaultChecked={Boolean(selected.enabled)} className="h-5 w-5 accent-[#1F3A93]" />
                    Stage switched on
                  </label>
                  <label className="flex items-center gap-3 font-semibold">
                    <input type="checkbox" name="current" defaultChecked={selected.stage_id === rfx.current_stage_id} className="h-5 w-5 accent-[#1F3A93]" />
                    Current stage of the tender
                  </label>
                  <div>
                    <SubmitButton theme="owner" primary={false}>
                      Save stage
                    </SubmitButton>
                  </div>
                </form>
              ) : (
                <Muted className="mt-2">
                  {selected.status} · deadline {formatDate(selected.deadline)}
                </Muted>
              )}
            </Card>
            <Card label="Project description">
              <H2>Project description</H2>
              {editable ? (
                <form action={saveDescription.bind(null, rfx.rfx_id)} className="mt-3 flex flex-col gap-3">
                  <textarea name="project_description" defaultValue={rfx.project_description ?? ""} rows={8} className={`${inputClass} py-2`} />
                  <div>
                    <SubmitButton theme="owner" primary={false}>
                      Save description
                    </SubmitButton>
                  </div>
                </form>
              ) : (
                <p className="mt-2 whitespace-pre-line">{rfx.project_description}</p>
              )}
            </Card>
          </div>
        </div>
      )}

      {selected && (
        <Card label="Questions to vendors">
          <div className="flex flex-wrap items-center gap-3">
            <H2>Questions to vendors in {stageName(selected)}</H2>
            <Muted>Claude checks every answer against its acceptance criterion after submission.</Muted>
          </div>
          {crit.length > 0 && (
            <p className="mt-2 text-[#566074]">
              Evaluation criteria: {crit.map((c) => `${c.name} ${c.weight} %`).join(" · ")}
            </p>
          )}
          <ol className="mt-4 flex flex-col gap-3">
            {qs.map((q, i) => (
              <li key={q.question_id} className="rounded-xl border border-[#ECEEF2] p-3">
                <div className="flex flex-wrap items-start gap-2">
                  <strong className="flex-1">
                    {i + 1}. {q.question_text}
                  </strong>
                  <Pill kind="idle">{q.answer_type}</Pill>
                  <Pill kind={q.priority === "MUST" ? "active" : "idle"}>{q.priority}</Pill>
                  {q.source === "AI" && <Pill kind="warn">drafted by Claude</Pill>}
                  {editable && (
                    <form action={deleteQuestion.bind(null, rfx.rfx_id, q.question_id)}>
                      <button type="submit" className="text-xs font-semibold text-[#8F1D1D] underline">
                        Delete
                      </button>
                    </form>
                  )}
                </div>
                <div className="mt-1 text-[#566074]">
                  Acceptance criterion: {q.acceptance_criterion ?? "none"}
                  {q.criterion_id && ` · feeds "${crit.find((c) => c.criterion_id === q.criterion_id)?.name}"`}
                </div>
              </li>
            ))}
            {qs.length === 0 && <Muted>No questions in this stage yet.</Muted>}
          </ol>
          {editable && (
            <form action={addQuestion.bind(null, rfx.rfx_id, selected.stage_id)} className="mt-4 grid gap-3 rounded-xl bg-[#F8F9FB] p-4 md:grid-cols-2">
              <label className={`${labelClass} md:col-span-2`}>
                New question
                <input name="question_text" required className={inputClass} />
              </label>
              <label className={labelClass}>
                Answer type
                <select name="answer_type" className={inputClass}>
                  {["TEXT", "NUMBER", "PRICE", "DATE", "YES_NO", "DOCUMENT"].map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label className={labelClass}>
                Priority
                <select name="priority" className={inputClass}>
                  <option>MUST</option>
                  <option>SHOULD</option>
                </select>
              </label>
              <label className={labelClass}>
                Acceptance criterion (measurable)
                <input name="acceptance_criterion" className={inputClass} />
              </label>
              <label className={labelClass}>
                Evaluation criterion
                <select name="criterion_id" className={inputClass}>
                  <option value="">–</option>
                  {crit.map((c) => (
                    <option key={c.criterion_id} value={c.criterion_id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <div>
                <SubmitButton theme="owner" primary={false}>
                  Add question
                </SubmitButton>
              </div>
            </form>
          )}
        </Card>
      )}

      <Card label="Vendors" className="overflow-x-auto">
        <H2>Vendors and responses{selected ? ` (${stageName(selected)})` : ""}</H2>
        <table className="mt-3 w-full min-w-[760px] text-left">
          <thead className="text-xs uppercase tracking-wide text-[#566074]">
            <tr>
              <th className="py-2 pr-3">Vendor</th>
              <th className="py-2 pr-3">Participation</th>
              <th className="py-2 pr-3">NDA / no conflict</th>
              <th className="py-2 pr-3">Response</th>
              <th className="py-2 pr-3">Documents</th>
            </tr>
          </thead>
          <tbody>
            {parts.map((p) => {
              const cs = consents(p.participation_id);
              const resp = resps.find((r) => r.vendor_org_id === p.vendor_org_id && r.stage_id === selected?.stage_id);
              const docs = resp ? attachments(resp.response_id) : [];
              return (
                <tr key={p.participation_id} className="border-t border-[#ECEEF2] align-top">
                  <td className="py-3 pr-3 font-semibold">{p.vendor_name}</td>
                  <td className="py-3 pr-3">
                    <Pill kind={STATUS_PILL[p.status].kind}>{STATUS_PILL[p.status].label}</Pill>
                  </td>
                  <td className="py-3 pr-3">
                    {cs.length === 0 ? (
                      <span className="text-[#566074]">–</span>
                    ) : (
                      cs.map((c) => (
                        <div key={c.consent_type} className="text-xs">
                          {c.consent_type === "NDA" ? "NDA" : "No conflict"}: {c.user_name}, {new Date(c.accepted_at).toLocaleString("en-GB")} ({c.document_version})
                        </div>
                      ))
                    )}
                  </td>
                  <td className="py-3 pr-3">
                    {resp ? (
                      <>
                        <Pill kind={STATUS_PILL[resp.status].kind}>{STATUS_PILL[resp.status].label}</Pill>
                        {resp.ai_total_score != null && <div className="mt-1 text-xs">Claude score {resp.ai_total_score} / 10</div>}
                      </>
                    ) : (
                      <Pill kind="idle">No response</Pill>
                    )}
                  </td>
                  <td className="py-3 pr-3">
                    {docs.length === 0 ? (
                      <span className="text-[#566074]">–</span>
                    ) : (
                      <ul className="flex flex-col gap-1">
                        {docs.map((d) => {
                          const v = validityPill(d.valid_until);
                          return (
                            <li key={d.document_id} className="flex flex-wrap items-center gap-2">
                              <span>{d.title}</span>
                              <Pill kind={v.kind}>{v.label}</Pill>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {editable && (
          <form action={inviteVendor.bind(null, rfx.rfx_id)} className="mt-4 flex flex-wrap items-end gap-3">
            <label className={labelClass}>
              Invite a vendor
              <select name="vendor_org_id" className={inputClass} disabled={vendorOrgs.length === 0}>
                {vendorOrgs.map((o) => (
                  <option key={o.org_id} value={o.org_id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </label>
            <SubmitButton theme="owner" primary={false}>
              Invite
            </SubmitButton>
            <Link href="/owner/vendors" className="font-semibold text-[#1F3A93] underline">
              Create a new vendor
            </Link>
          </form>
        )}
      </Card>
    </>
  );
}
