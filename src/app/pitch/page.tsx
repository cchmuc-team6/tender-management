"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Logo, Pill } from "@/components/ui";
import { FetchError, postJson } from "@/lib/client-fetch";
import { EVALUATION, ROUTES, weightedTotals } from "@/lib/demo-data";

/**
 * Pitch view inside the app (DECISIONS.md, D7): a few full-screen sections, navigated with the arrow keys.
 * Everything is static except the evaluation section, which calls Claude live through the same API route
 * as the evaluation screen (/api/evaluation/recommend).
 */

type Recommendation = { recommendedVendor: string; reasons: string; risks: string[] };

const BLUE = "#1F3A93";
const TEAL = "#0B6B63";

function Kicker({ children }: { children: ReactNode }) {
  return <div className="text-sm font-bold uppercase tracking-widest text-[#566074]">{children}</div>;
}

function Title({ children }: { children: ReactNode }) {
  return <h2 className="text-4xl font-bold leading-tight md:text-5xl">{children}</h2>;
}

function TitleSlide() {
  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <Logo role="owner" size={72} />
      <h1 className="text-5xl font-bold tracking-tight md:text-7xl">Tender in the Pocket</h1>
      <p className="text-2xl text-[#3F4856]">Simple, fast tender management for all players.</p>
      <p className="text-[#566074]">Team 6 · Claude Impact Lab Munich · 10 December 2026</p>
    </div>
  );
}

function ProblemSlide() {
  const groups = [
    { who: "Tender owners", pain: "Offers, questions and certificates are scattered across e-mail, drives and spreadsheets." },
    { who: "Vendors", pain: "Every tender asks for the same documents in a new format; deadlines get missed." },
    { who: "Consultants", pain: "They work inside the client's process but see too much or too little." },
  ];
  return (
    <div className="flex max-w-5xl flex-col gap-8">
      <Kicker>The problem</Kicker>
      <Title>
        Building a solar park means running a dozen tenders at once, and today they run on e-mail and spreadsheets.
      </Title>
      <div className="grid gap-4 md:grid-cols-3">
        {groups.map((g) => (
          <div key={g.who} className="rounded-2xl border border-[#DDE1E8] bg-white p-5">
            <div className="text-lg font-bold">{g.who}</div>
            <p className="mt-2 text-[#3F4856]">{g.pain}</p>
          </div>
        ))}
      </div>
      <p className="text-xl">
        <strong>Tender in the Pocket</strong> gives every side one place, from the first RfI to the award, and Claude
        does the reading, checking and comparing.
      </p>
    </div>
  );
}

function ScenarioSlide() {
  const stages = [
    { code: "RfI", name: "Information", text: "Who can build it?" },
    { code: "RfS", name: "Specification", text: "What exactly do we build?" },
    { code: "RfP", name: "Proposal", text: "Concept, guarantees, price" },
    { code: "RfQ", name: "Quotation", text: "Price for a fixed scope" },
  ];
  return (
    <div className="flex max-w-5xl flex-col gap-8">
      <Kicker>Demo scenario</Kicker>
      <Title>Solarpark Hofwiesen: 20 MWp ground-mounted PV in Bavaria</Title>
      <p className="text-xl text-[#3F4856]">
        Company ABC, a project developer, buys the plant through four tenders: EPC contract, O&amp;M services,
        transformer stations and a yield assessment. Every tender runs through the four request types.
      </p>
      <div className="grid gap-4 md:grid-cols-4">
        {stages.map((s) => (
          <div key={s.code} className="rounded-2xl border border-[#DDE1E8] bg-white p-5">
            <div className="text-2xl font-bold" style={{ color: BLUE }}>
              {s.code}
            </div>
            <div className="font-semibold">{s.name}</div>
            <p className="mt-1 text-[#566074]">{s.text}</p>
          </div>
        ))}
      </div>
      <p className="text-[#566074]">All names and figures are fictional.</p>
    </div>
  );
}

function EvaluationSlide() {
  const totals = weightedTotals();
  const best = totals.indexOf(Math.max(...totals));
  const [result, setResult] = useState<Recommendation | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function askClaude() {
    setBusy(true);
    setError("");
    try {
      const { result } = await postJson<{ result: Recommendation }>("/api/evaluation/recommend", {});
      setResult(result);
    } catch (e) {
      setError(e instanceof FetchError ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex w-full max-w-6xl flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <Kicker>Live: evaluation of Tender A1, EPC contract</Kicker>
        <Pill pill={{ label: "Claude runs live", kind: "active" }} />
      </div>
      <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
        <div className="overflow-x-auto rounded-2xl border border-[#DDE1E8] bg-white p-5">
          <table className="w-full min-w-[520px] text-left">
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
                  <td className="py-2.5 pr-3 font-semibold">{c.name}</td>
                  <td className="py-2.5 pr-3">{c.weight} %</td>
                  {c.scores.map((s, i) => (
                    <td key={EVALUATION.vendors[i]} className="py-2.5 pr-3">
                      {s}
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="border-t-2 border-[#DDE1E8] text-lg">
                <td className="py-3 pr-3 font-bold">Weighted total</td>
                <td />
                {totals.map((t, i) => (
                  <td key={EVALUATION.vendors[i]} className="py-3 pr-3 font-bold" style={{ color: i === best ? BLUE : undefined }}>
                    {t.toFixed(1)}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
          <ul className="mt-4 flex flex-col gap-1.5 text-sm text-[#3F4856]">
            {EVALUATION.notes.slice(1).map((n) => (
              <li key={n}>• {n}</li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-4 rounded-2xl border-2 bg-white p-5" style={{ borderColor: BLUE }}>
          <button
            type="button"
            onClick={askClaude}
            disabled={busy}
            className="min-h-12 rounded-lg px-5 text-lg font-semibold text-white disabled:opacity-60"
            style={{ background: BLUE }}
          >
            {busy ? "Claude is reviewing the tender file…" : result ? "Ask Claude again" : "Ask Claude for a recommendation"}
          </button>
          {error && <p className="rounded-lg bg-[#FDE7E7] p-3 text-[#8F1D1D]">{error}</p>}
          {!result && !error && (
            <p className="text-[#566074]">
              Claude reads the score sheet and the notes from the tender file, recommends a vendor, drafts the award
              reasons and names the risks to resolve first.
            </p>
          )}
          {result && (
            <>
              <div>
                <div className="text-sm font-semibold text-[#566074]">Recommended vendor</div>
                <div className="text-3xl font-bold" style={{ color: BLUE }}>
                  {result.recommendedVendor}
                </div>
              </div>
              <div>
                <div className="text-sm font-semibold text-[#566074]">Draft reasons for the award</div>
                <p className="mt-1">{result.reasons}</p>
              </div>
              {result.risks.length > 0 && (
                <div className="rounded-lg bg-[#FFF8EA] p-3">
                  <strong>Clarify before the award</strong>
                  <ul className="mt-1 list-disc pl-5">
                    {result.risks.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
          <p className="mt-auto text-xs text-[#566074]">
            The tender owner decides; Claude drafts. Only the sample sheet is sent to the Claude API, server-side; the
            call is logged at /protokoll.
          </p>
        </div>
      </div>
    </div>
  );
}

function BuiltSlide() {
  const rows = [
    ["Built today with Claude Code", "Next.js and TypeScript, from a prepared skeleton to a working app in one day."],
    ["Claude at runtime", "The app calls the Claude API on the server only, with structured output checked by zod."],
    ["Every call visible", "Prompt, answer, tokens and cost of each call are listed in the request log."],
    ["Data stays controlled", "Fictional sample data; API key never in the browser; hosted in Frankfurt behind a login."],
  ];
  return (
    <div className="flex max-w-5xl flex-col gap-8">
      <Kicker>How we built it</Kicker>
      <Title>Built with Claude, and Claude is part of the product</Title>
      <div className="grid gap-4 md:grid-cols-2">
        {rows.map(([head, text]) => (
          <div key={head} className="rounded-2xl border border-[#DDE1E8] bg-white p-5">
            <div className="text-lg font-bold">{head}</div>
            <p className="mt-2 text-[#3F4856]">{text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function NextSlide() {
  const next = [
    "Claude drafts the specification (RfS) from a short project description.",
    "Claude compares incoming offers line by line against the specification.",
    "Claude checks every certificate and flags gaps and expiry dates automatically.",
  ];
  return (
    <div className="flex max-w-5xl flex-col gap-8">
      <Kicker>What comes next</Kicker>
      <Title>From click-through prototype to the tender assistant in your pocket</Title>
      <ol className="flex flex-col gap-3 text-xl">
        {next.map((n, i) => (
          <li key={n} className="flex gap-4">
            <span
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-bold text-white"
              style={{ background: TEAL }}
            >
              {i + 1}
            </span>
            {n}
          </li>
        ))}
      </ol>
      <p className="text-2xl font-bold">Tender in the Pocket: your whole tender, in your pocket.</p>
    </div>
  );
}

const SLIDES: { name: string; render: () => ReactNode }[] = [
  { name: "Title", render: () => <TitleSlide /> },
  { name: "Problem", render: () => <ProblemSlide /> },
  { name: "Scenario", render: () => <ScenarioSlide /> },
  { name: "Live evaluation", render: () => <EvaluationSlide /> },
  { name: "Built with Claude", render: () => <BuiltSlide /> },
  { name: "Next", render: () => <NextSlide /> },
];

export default function Pitch() {
  const [index, setIndex] = useState(0);
  const go = useCallback((delta: number) => setIndex((i) => Math.min(SLIDES.length - 1, Math.max(0, i + delta))), []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "BUTTON"].includes(target.tagName) && e.key === " ") return;
      if (["ArrowRight", "PageDown", " "].includes(e.key)) {
        e.preventDefault();
        go(1);
      } else if (["ArrowLeft", "PageUp"].includes(e.key)) {
        e.preventDefault();
        go(-1);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F5F8] text-[#101A2E]">
      <main className="flex flex-1 items-center justify-center px-6 py-10 md:px-12">{SLIDES[index].render()}</main>
      <footer className="flex flex-wrap items-center gap-3 border-t border-[#DDE1E8] bg-white px-6 py-3 text-sm">
        <span className="font-bold">Tender in the Pocket</span>
        <span className="text-[#566074]">
          {index + 1} / {SLIDES.length} · {SLIDES[index].name}
        </span>
        <div className="flex-1" />
        <Link href={ROUTES.ownerHome} className="font-semibold underline" style={{ color: BLUE }}>
          Open the app
        </Link>
        <button
          type="button"
          onClick={() => go(-1)}
          disabled={index === 0}
          aria-label="Previous section"
          className="min-h-10 min-w-10 rounded-lg border border-[#C5CBD6] px-3 font-semibold disabled:opacity-40"
        >
          ←
        </button>
        <button
          type="button"
          onClick={() => go(1)}
          disabled={index === SLIDES.length - 1}
          aria-label="Next section"
          className="min-h-10 min-w-10 rounded-lg border border-[#C5CBD6] px-3 font-semibold disabled:opacity-40"
        >
          →
        </button>
      </footer>
    </div>
  );
}
