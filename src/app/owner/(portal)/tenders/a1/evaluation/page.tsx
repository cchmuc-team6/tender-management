"use client";

import { useState } from "react";
import { Breadcrumb, Card, H2, Muted, PrimaryButton, SecondaryButton } from "@/components/ui";
import { FetchError, postJson } from "@/lib/client-fetch";
import { EVALUATION, ROUTES, weightedTotals } from "@/lib/demo-data";

type Recommendation = { recommendedVendor: string; reasons: string; risks: string[] };

export default function OwnerEvaluation() {
  const totals = weightedTotals();
  const ranks = totals.map((v) => totals.filter((x) => x > v).length + 1);
  const [award, setAward] = useState(totals.indexOf(Math.max(...totals)));
  const [reasons, setReasons] = useState("");
  const [risks, setRisks] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function askClaude() {
    setBusy(true);
    setError("");
    try {
      const { result } = await postJson<{ result: Recommendation }>("/api/evaluation/recommend", {});
      const i = EVALUATION.vendors.indexOf(result.recommendedVendor);
      if (i >= 0) setAward(i);
      setReasons(result.reasons);
      setRisks(result.risks);
    } catch (e) {
      setError(e instanceof FetchError ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="flex flex-col gap-1">
        <Breadcrumb href={ROUTES.ownerTender} label="Tender A1" current="Evaluation" />
        <h1 className="text-2xl font-bold">Evaluation: RFP</h1>
        <Muted>Score each vendor per criterion. The weighted total ranks them.</Muted>
      </div>

      <section className="rounded-xl border border-[#F2D48A] bg-[#FFF8EA] p-4">
        <strong>Preview with sample scores.</strong> Real submissions stay sealed until 18 Dec 2026.
      </section>

      <Card label="Scores" className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left">
          <thead className="text-xs uppercase tracking-wide text-[#566074]">
            <tr>
              <th className="py-2 pr-3">Criterion</th>
              <th className="py-2 pr-3">Weight</th>
              {EVALUATION.vendors.map((v) => (
                <th key={v} className="py-2 pr-3">
                  {v}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {EVALUATION.criteria.map((c) => (
              <tr key={c.name} className="border-t border-[#ECEEF2]">
                <td className="py-3 pr-3 font-semibold">{c.name}</td>
                <td className="py-3 pr-3">{c.weight} %</td>
                {c.scores.map((s, i) => (
                  <td key={EVALUATION.vendors[i]} className="py-3 pr-3">
                    {s} / 10
                  </td>
                ))}
              </tr>
            ))}
            <tr className="border-t-2 border-[#DDE1E8]">
              <td className="py-3 pr-3 font-bold">Weighted total</td>
              <td />
              {totals.map((t, i) => (
                <td key={EVALUATION.vendors[i]} className="py-3 pr-3">
                  <strong>{t.toFixed(1)}</strong>
                  <br />
                  <span className="text-[#566074]">Rank {ranks[i]}</span>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </Card>

      <Card label="Award" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <H2>Award</H2>
          <button
            type="button"
            onClick={askClaude}
            disabled={busy}
            className="min-h-11 rounded-lg border border-[#1F3A93] px-4 font-semibold text-[#1F3A93] disabled:opacity-50"
          >
            {busy ? "Claude is reviewing…" : "Ask Claude for a recommendation"}
          </button>
        </div>
        <Muted>
          Unsuccessful vendors are notified with your reasons. The contract can only be signed after the standstill
          period.
        </Muted>
        {error && <p className="rounded-lg bg-[#FDE7E7] p-3 text-[#8F1D1D]">{error}</p>}
        <div className="flex flex-wrap gap-4">
          {EVALUATION.vendors.map((v, i) => (
            <label key={v} className="flex min-h-9 items-center gap-2">
              <input
                type="radio"
                name="award"
                checked={award === i}
                onChange={() => setAward(i)}
                className="h-5 w-5 accent-[#1F3A93]"
              />
              {v} ({totals[i].toFixed(1)})
            </label>
          ))}
        </div>
        {risks.length > 0 && (
          <div className="rounded-lg bg-[#FFF8EA] p-3">
            <strong>Clarify before the award (Claude)</strong>
            <ul className="mt-1 list-disc pl-5">
              {risks.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="grid gap-4 md:grid-cols-[200px_1fr]">
          <label className="flex flex-col gap-1.5 font-semibold">
            Standstill period (days)
            <input type="text" defaultValue="10" className="min-h-11 rounded-lg border border-[#C5CBD6] px-3 font-normal" />
          </label>
          <label className="flex flex-col gap-1.5 font-semibold">
            Reasons for the decision
            <textarea
              rows={5}
              value={reasons}
              onChange={(e) => setReasons(e.target.value)}
              placeholder="Why this vendor, and why the others were not selected."
              className="rounded-lg border border-[#C5CBD6] p-3 font-normal"
            />
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <PrimaryButton role="owner">Award and notify all vendors</PrimaryButton>
          <SecondaryButton role="owner">Save draft</SecondaryButton>
        </div>
        <p className="text-xs text-[#566074]">
          &quot;Ask Claude&quot; sends the score sheet and notes above to Anthropic&apos;s Claude API; the call is logged on
          this server (/protokoll).
        </p>
      </Card>
    </>
  );
}
