import { redirect } from "next/navigation";
import { saveAnswers } from "@/app/actions";
import { ActionForm, ClaudeButton } from "@/components/forms";
import { FieldView, groupFields } from "@/components/rfx-fields";
import { Breadcrumb, Card, H2, Muted, Notice, Pill, StageTabs, inputClass } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { daysUntil, fieldsForStage, formatDate, readField } from "@/lib/fields";
import {
  STAGE_LABEL, answers, attachments, consents, getTender, library, participation, questions, responses, stageName, stages, validityPill,
  type Answer, type Question,
} from "@/lib/tenders";

export const instant = false;

const NOT_SHOWN = new Set(["Rules", "Funding"]);

function AnswerInput({ q, a, docs }: { q: Question; a: Answer | undefined; docs: { document_id: number; title: string }[] }) {
  const name = `q_${q.question_id}`;
  switch (q.answer_type) {
    case "TEXT":
      return <textarea name={name} defaultValue={a?.answer_text ?? ""} rows={4} className={`${inputClass} py-2`} />;
    case "NUMBER":
    case "PRICE":
      return <input name={name} inputMode="decimal" defaultValue={a?.answer_number ?? ""} className={inputClass} />;
    case "DATE":
      return <input name={name} type="date" defaultValue={a?.answer_date ?? ""} className={inputClass} />;
    case "YES_NO":
      return (
        <select name={name} defaultValue={a?.answer_text ?? ""} className={inputClass}>
          <option value="">–</option>
          <option>Yes</option>
          <option>No</option>
        </select>
      );
    case "DOCUMENT":
      return (
        <select name={name} defaultValue={a?.document_id ?? ""} className={inputClass}>
          <option value="">– pick from your document library –</option>
          {docs.map((d) => (
            <option key={d.document_id} value={d.document_id}>
              {d.title}
            </option>
          ))}
        </select>
      );
  }
}

/** The vendor's view of a tender: facts of the stage, questions to answer, attachments, submit. */
export default async function VendorTender({ params, searchParams }: PageProps<"/vendor/tenders/[id]">) {
  const user = await requireUser("VENDOR");
  const { id } = await params;
  const rfx = getTender(user, id);
  const p = participation(rfx.rfx_id, user.org_id)!;
  if (p.status === "DECLINED") {
    return <Notice kind="info">You declined to take part in {rfx.rfx_id}.</Notice>;
  }
  if (p.status === "INVITED" || (rfx.require_nda && consents(p.participation_id).length === 0)) redirect(`/vendor/tenders/${rfx.rfx_id}/terms`);

  // Vendors only see stages that are switched on and released.
  const visible = stages(rfx.rfx_id, true).filter((s) => s.status !== "DRAFT");
  const sp = await searchParams;
  const stage = visible.find((s) => String(s.stage_id) === sp.stage) ?? visible.find((s) => s.stage_id === rfx.current_stage_id) ?? visible[0];
  const docs = library(user.org_id);
  const resp = stage ? responses(user, rfx.rfx_id).find((r) => r.stage_id === stage.stage_id) : undefined;
  const ans = resp ? answers(resp.response_id) : [];
  const attached = new Set(resp ? attachments(resp.response_id).map((d) => d.document_id) : []);
  const qs = stage ? questions(stage.stage_id) : [];
  const fields = stage ? fieldsForStage(stage.stage_type).filter((f) => !NOT_SHOWN.has(f.field_group)) : [];
  const editable = stage?.status === "OPEN" && (!resp || resp.status === "DRAFT");
  const required = [
    rfx.requires_approvals ? "approvals (Zulassungen)" : null,
    rfx.requires_certificates ? "certificates (Zertifikate)" : null,
    rfx.requires_supporting_docs ? "supporting documents" : null,
  ].filter(Boolean);
  const daysLeft = daysUntil(stage?.deadline);
  const signedBy = db().prepare("SELECT name FROM user WHERE user_id = (SELECT submitted_by_user_id FROM vendor_response WHERE response_id = ?)").get(resp?.response_id ?? 0) as { name: string } | undefined;

  return (
    <>
      <Breadcrumb href="/vendor" label="My tenders" current={rfx.rfx_id} />
      <div>
        <h1 className="text-2xl font-bold">
          {rfx.rfx_id}: {rfx.title}
        </h1>
        <Muted>
          Issued by {rfx.client_name}. You are taking part as {user.org_name}.
        </Muted>
      </div>
      {visible.length > 0 && stage && (
        <StageTabs
          theme="vendor"
          items={visible.map((s) => ({
            key: String(s.stage_id),
            code: stageName(s),
            label: STAGE_LABEL[s.stage_type],
            state: `${s.status === "OPEN" ? "Open" : "Closed"}${s.deadline ? `, due ${formatDate(s.deadline)}` : ""}`,
            href: `/vendor/tenders/${rfx.rfx_id}?stage=${s.stage_id}`,
            selected: s.stage_id === stage.stage_id,
            status: s.status,
            current: s.stage_id === rfx.current_stage_id,
          }))}
        />
      )}
      {!stage ? (
        <Card>
          <Muted>No stage is open yet. You will see it here once the tender owner releases it.</Muted>
        </Card>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
          <Card label={`Your ${stageName(stage)}`}>
            <div className="flex flex-wrap items-center gap-3">
              <H2>Your {stageName(stage)} response</H2>
              {resp ? (
                <Pill kind={resp.status === "DRAFT" ? "idle" : "done"}>{resp.status === "DRAFT" ? "Draft" : "Submitted"}</Pill>
              ) : (
                <Pill kind="idle">Not started</Pill>
              )}
            </div>
            {resp && resp.status !== "DRAFT" && (
              <Notice kind="ok">
                Submitted {resp.submitted_at ? new Date(resp.submitted_at).toLocaleString("en-GB") : ""}
                {signedBy ? ` by ${signedBy.name}` : ""}. Thank you. The tender owner will contact you; other vendors never see your submission.
              </Notice>
            )}
            {!editable && stage.status !== "OPEN" && (!resp || resp.status === "DRAFT") && <Notice kind="info">This stage is closed.</Notice>}
            {editable ? (
              <ActionForm action={saveAnswers.bind(null, rfx.rfx_id, stage.stage_id)} theme="vendor" submitLabel="Save draft" secondary>
                <ol className="mt-3 flex flex-col gap-4">
                  {qs.map((q, i) => (
                    <li key={q.question_id} className="flex flex-col gap-1">
                      <label className="font-semibold" htmlFor={`q_${q.question_id}`}>
                        {i + 1}. {q.question_text}
                        {q.priority === "MUST" && <span className="text-[#8F1D1D]"> *</span>}
                      </label>
                      {q.acceptance_criterion && <span className="text-xs text-[#566074]">Requirement: {q.acceptance_criterion}</span>}
                      <AnswerInput q={q} a={ans.find((a) => a.question_id === q.question_id)} docs={docs} />
                    </li>
                  ))}
                </ol>
                <fieldset className="rounded-xl border border-[#ECEEF2] p-4">
                  <legend className="px-1 font-semibold">Attachments from your document library</legend>
                  {required.length > 0 && <Muted className="mb-2">Required for this tender: {required.join(", ")}.</Muted>}
                  <div className="flex flex-col gap-2">
                    {docs.map((d) => {
                      const v = validityPill(d.valid_until);
                      return (
                        <label key={d.document_id} className="flex flex-wrap items-center gap-3">
                          <input type="checkbox" name="attach" value={d.document_id} defaultChecked={attached.has(d.document_id)} className="h-5 w-5 accent-[#0B6B63]" />
                          <span>
                            {d.title} <span className="text-xs text-[#566074]">({d.doc_type})</span>
                          </span>
                          <Pill kind={v.kind}>{v.label}</Pill>
                        </label>
                      );
                    })}
                    {docs.length === 0 && <Muted>Your library is empty. Upload documents under Document library.</Muted>}
                  </div>
                </fieldset>
              </ActionForm>
            ) : (
              <ol className="mt-3 flex flex-col gap-3">
                {qs.map((q, i) => {
                  const a = ans.find((x) => x.question_id === q.question_id);
                  return (
                    <li key={q.question_id}>
                      <strong>
                        {i + 1}. {q.question_text}
                      </strong>
                      <div className="whitespace-pre-line">
                        {a?.document_title ?? a?.answer_text ?? (a?.answer_number != null ? a.answer_number.toLocaleString("en-GB") : a?.answer_date ? formatDate(a.answer_date) : "–")}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
            {editable && resp && (
              <div className="mt-5 flex flex-col gap-2 border-t border-[#ECEEF2] pt-4">
                <Muted>Save your draft first. After submitting, answers cannot be changed; Claude then checks the response for the tender owner.</Muted>
                <ClaudeButton
                  url={`/api/responses/${resp.response_id}/submit`}
                  theme="vendor"
                  label="Submit response"
                  busyLabel="Submitting…"
                  confirmText="Submit now? Your answers cannot be changed afterwards."
                />
              </div>
            )}
            {editable && !resp && <Muted className="mt-3">Save a draft to be able to submit.</Muted>}
          </Card>
          <div className="flex flex-col gap-5">
            {daysLeft !== null && stage.status === "OPEN" && (
              <div className="rounded-2xl p-5 text-white" style={{ background: "#0B6B63" }}>
                <div className="text-xs font-bold uppercase tracking-wide">Time left for {stageName(stage)}</div>
                <div className="text-3xl font-bold">{daysLeft > 0 ? `${daysLeft} days` : "Deadline passed"}</div>
                <div>Deadline {formatDate(stage.deadline)}</div>
              </div>
            )}
            <Card label="Project description">
              <H2>Project description</H2>
              <p className="mt-2 whitespace-pre-line">{rfx.project_description}</p>
            </Card>
            <Card label="Tender facts">
              <H2>Tender facts</H2>
              <div className="mt-3 flex flex-col gap-3">
                {groupFields(fields).map(([group, list]) => (
                  <div key={group}>
                    <div className="mb-1 text-xs font-bold uppercase tracking-wide text-[#0B5A53]">{group}</div>
                    <div className="grid gap-2">
                      {list.map((f) => (
                        <FieldView key={f.field_name} field={f} value={readField(rfx, f)} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
