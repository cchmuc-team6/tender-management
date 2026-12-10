import { award, setFinalScores } from "@/app/actions";
import { ActionForm, ClaudeButton } from "@/components/forms";
import { Breadcrumb, Card, H2, Muted, Pill, RESULT_PILL, SubmitButton, inputClass, labelClass } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/fields";
import {
  answers, assessments, canEdit, criteria, getTender, questions, responses, scores, stageName, stages, weightedTotal, type Answer,
} from "@/lib/tenders";

export const instant = false;

function answerText(a: Answer | undefined): string {
  if (!a) return "–";
  if (a.document_title) return `📎 ${a.document_title}`;
  if (a.answer_text) return a.answer_text;
  if (a.answer_number != null) return a.answer_number.toLocaleString("en-GB");
  if (a.answer_date) return formatDate(a.answer_date);
  return "–";
}

/**
 * Evaluation of one stage: Claude's check per answer, Claude's proposed score per criterion and the owner's final
 * score (assumption A2), weighted total and ranking, then the award.
 */
export default async function Evaluation({ params, searchParams }: PageProps<"/owner/tenders/[id]/evaluation">) {
  const user = await requireUser("TENDER_OWNER", "CLIENT");
  const { id } = await params;
  const rfx = getTender(user, id);
  const editable = canEdit(user, rfx);
  const all = stages(rfx.rfx_id);
  const sp = await searchParams;
  const stage = all.find((s) => String(s.stage_id) === sp.stage) ?? all.find((s) => s.stage_id === rfx.current_stage_id) ?? all[0];
  if (!stage) return <Muted>This tender has no stages.</Muted>;
  const crit = criteria(stage.stage_id);
  const qs = questions(stage.stage_id);
  const resps = responses(user, rfx.rfx_id).filter((r) => r.stage_id === stage.stage_id && r.status !== "DRAFT");
  const data = resps.map((r) => {
    const ans = answers(r.response_id);
    const ass = assessments(r.response_id);
    const sc = scores(r.response_id);
    return { r, ans, ass, sc, total: weightedTotal(crit, sc) };
  });
  const ranked = [...data].filter((d) => d.total != null).sort((a, b) => (b.total ?? 0) - (a.total ?? 0));
  const rank = (responseId: number) => ranked.findIndex((d) => d.r.response_id === responseId) + 1;

  return (
    <>
      <Breadcrumb href={`/owner/tenders/${rfx.rfx_id}?stage=${stage.stage_id}`} label={rfx.rfx_id} current="Evaluation" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Evaluation: {stageName(stage)}</h1>
          <Muted>
            Claude checks every answer against its acceptance criterion and proposes a score per criterion. You set the final score; the weighted total ranks the vendors.
          </Muted>
        </div>
        <nav aria-label="Stages" className="flex flex-wrap gap-2">
          {all.map((s) => (
            <a
              key={s.stage_id}
              href={`/owner/tenders/${rfx.rfx_id}/evaluation?stage=${s.stage_id}`}
              className="rounded-full border px-3 py-1 font-semibold"
              style={{ borderColor: s.stage_id === stage.stage_id ? "#1F3A93" : "#C5CBD6", color: "#1F3A93" }}
            >
              {stageName(s)}
            </a>
          ))}
        </nav>
      </div>

      {data.length === 0 ? (
        <Card>
          <Muted>No submitted responses in this stage yet.</Muted>
        </Card>
      ) : (
        <>
          <Card label="Claude's check per vendor">
            <H2>Claude&apos;s check per vendor</H2>
            <div className="mt-3 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {data.map(({ r }) => (
                <div key={r.response_id} className="flex flex-col gap-2 rounded-xl border border-[#ECEEF2] p-4">
                  <div className="flex items-center gap-2">
                    <strong className="flex-1">{r.vendor_name}</strong>
                    {r.status === "EVALUATED" ? <Pill kind="done">Checked</Pill> : <Pill kind="warn">Not checked yet</Pill>}
                  </div>
                  <Muted>Submitted {r.submitted_at ? new Date(r.submitted_at).toLocaleString("en-GB") : "–"}</Muted>
                  {r.ai_summary && <p>{r.ai_summary}</p>}
                  {r.ai_evaluated_at && <Muted className="text-xs">Checked {new Date(r.ai_evaluated_at).toLocaleString("en-GB")}</Muted>}
                  {editable && (
                    <ClaudeButton
                      url={`/api/responses/${r.response_id}/assess`}
                      theme="owner"
                      primary={r.status !== "EVALUATED"}
                      label={r.status === "EVALUATED" ? "Check again with Claude" : "Check with Claude"}
                      busyLabel="Claude is checking…"
                    />
                  )}
                </div>
              ))}
            </div>
          </Card>

          <Card label="Answers" className="overflow-x-auto">
            <H2>Answers compared</H2>
            <table className="mt-3 w-full min-w-[820px] text-left align-top">
              <thead className="text-xs uppercase tracking-wide text-[#566074]">
                <tr>
                  <th className="w-1/4 py-2 pr-3">Question and acceptance criterion</th>
                  {data.map(({ r }) => (
                    <th key={r.response_id} className="py-2 pr-3">
                      {r.vendor_name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {qs.map((q) => (
                  <tr key={q.question_id} className="border-t border-[#ECEEF2] align-top">
                    <td className="py-3 pr-3">
                      <strong>{q.question_text}</strong>
                      <div className="text-xs text-[#566074]">{q.acceptance_criterion ?? "no acceptance criterion"}</div>
                    </td>
                    {data.map(({ r, ans, ass }) => {
                      const a = ans.find((x) => x.question_id === q.question_id);
                      const check = a ? ass.find((x) => x.answer_id === a.answer_id) : undefined;
                      return (
                        <td key={r.response_id} className="py-3 pr-3">
                          <div className="whitespace-pre-line">{answerText(a)}</div>
                          {check && (
                            <div className="mt-2 flex flex-col gap-1 rounded-lg bg-[#F8F9FB] p-2 text-xs">
                              <span>
                                <Pill kind={RESULT_PILL[check.result].kind}>{RESULT_PILL[check.result].label}</Pill>
                              </span>
                              <span>{check.rationale}</span>
                              {check.evidence_quote && <q className="text-[#566074]">{check.evidence_quote}</q>}
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          {crit.length > 0 && (
            <Card label="Scores" className="overflow-x-auto">
              <H2>Scores (0 to 10)</H2>
              <Muted>Claude&apos;s proposal is shown in grey; enter your final score to overrule it.</Muted>
              <form action={setFinalScores.bind(null, rfx.rfx_id)}>
                <table className="mt-3 w-full min-w-[720px] text-left">
                  <thead className="text-xs uppercase tracking-wide text-[#566074]">
                    <tr>
                      <th className="py-2 pr-3">Criterion</th>
                      <th className="py-2 pr-3">Weight</th>
                      {data.map(({ r }) => (
                        <th key={r.response_id} className="py-2 pr-3">
                          {r.vendor_name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {crit.map((c) => (
                      <tr key={c.criterion_id} className="border-t border-[#ECEEF2] align-top">
                        <td className="py-3 pr-3 font-semibold">{c.name}</td>
                        <td className="py-3 pr-3">{c.weight} %</td>
                        {data.map(({ r, sc }) => {
                          const s = sc.find((x) => x.criterion_id === c.criterion_id);
                          return (
                            <td key={r.response_id} className="py-3 pr-3">
                              <div className="flex items-center gap-2">
                                {editable ? (
                                  <input
                                    name={`score_${r.response_id}_${c.criterion_id}`}
                                    defaultValue={s?.final_score ?? ""}
                                    placeholder={s?.ai_score != null ? String(s.ai_score) : "–"}
                                    inputMode="decimal"
                                    aria-label={`Final score ${c.name}, ${r.vendor_name}`}
                                    className="min-h-9 w-16 rounded-lg border border-[#C5CBD6] px-2"
                                  />
                                ) : (
                                  <strong>{s?.final_score ?? "–"}</strong>
                                )}
                                <span className="text-xs text-[#566074]">Claude {s?.ai_score ?? "–"}</span>
                              </div>
                              {s?.ai_rationale && <div className="mt-1 text-xs text-[#566074]">{s.ai_rationale}</div>}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                    <tr className="border-t-2 border-[#DDE1E8]">
                      <td className="py-3 pr-3 font-bold">Weighted total</td>
                      <td />
                      {data.map(({ r, total }) => (
                        <td key={r.response_id} className="py-3 pr-3">
                          <strong className="text-lg">{total ?? "–"}</strong>
                          {total != null && <span className="ml-2"><Pill kind={rank(r.response_id) === 1 ? "done" : "idle"}>Rank {rank(r.response_id)}</Pill></span>}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
                {editable && (
                  <div className="mt-3">
                    <SubmitButton theme="owner" primary={false}>
                      Save final scores
                    </SubmitButton>
                  </div>
                )}
              </form>
            </Card>
          )}

          <Card label="Award">
            <H2>Award</H2>
            {rfx.status === "AWARDED" ? (
              <div className="mt-2 flex flex-col gap-1">
                <p>
                  Awarded on {formatDate(rfx.awarded_at)} to <strong>{data.find((d) => d.r.vendor_org_id === rfx.awarded_org_id)?.r.vendor_name ?? `organization ${rfx.awarded_org_id}`}</strong>, standstill {rfx.standstill_days} days.
                </p>
                <p className="whitespace-pre-line text-[#566074]">{rfx.award_reason}</p>
              </div>
            ) : editable ? (
              <ActionForm action={award.bind(null, rfx.rfx_id)} theme="owner" submitLabel="Award and notify all vendors" className="mt-3 grid gap-3 md:grid-cols-2">
                <label className={labelClass}>
                  Vendor
                  <select name="awarded_org_id" defaultValue={ranked[0]?.r.vendor_org_id} className={inputClass}>
                    {data.map(({ r, total }) => (
                      <option key={r.vendor_org_id} value={r.vendor_org_id}>
                        {r.vendor_name}
                        {total != null ? ` (${total})` : ""}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={labelClass}>
                  Standstill period (days)
                  <input name="standstill_days" type="number" min={0} defaultValue={10} className={inputClass} />
                </label>
                <label className={`${labelClass} md:col-span-2`}>
                  Reasons for the decision (sent to all vendors)
                  <textarea name="award_reason" rows={4} className={`${inputClass} py-2`} />
                </label>
              </ActionForm>
            ) : (
              <Muted className="mt-2">Not awarded yet.</Muted>
            )}
          </Card>
        </>
      )}
    </>
  );
}
