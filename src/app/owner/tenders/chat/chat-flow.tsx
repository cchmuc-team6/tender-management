"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { TenderDraft as Tender } from "@/lib/tender";
import "./chat.css";

type Question = { id: string; question: string; why: string; options: string[] };
type Vendor = { id: number; name: string; city: string; country: string; categories: string[]; certifications: string[] };
type Match = { vendor_id: number; score: number; reason: string; vendor: Vendor };
type Msg = { from: "bot" | "user"; text: string; sub?: string; error?: boolean };
type Phase = "upload" | "analyzing" | "asking" | "matching" | "failed" | "review" | "publishing" | "done";
type SectionKey = "head" | "facts" | "scope" | "requirements" | "criteria";

const ACCEPT = ".pdf,.docx,.txt,.md,.csv,.json,.eml,.png,.jpg,.jpeg,.webp";
const SECTIONS: SectionKey[] = ["head", "facts", "scope", "requirements", "criteria"];
const REVEAL_MS = 450;

/**
 * What Claude is doing during each wait. The labels advance on a timer (measured: analyze ~18 s, finalize ~13 s);
 * the last label keeps spinning until the real answer arrives. No extra Claude call, no streaming.
 */
const WORK: Record<"analyzing" | "matching", { title: string; steps: string[]; every: number }> = {
  analyzing: {
    title: "Claude is reading your documents",
    steps: ["Reading every document", "Extracting scope and requirements", "Looking for budget, dates and location", "Spotting what is still missing", "Writing at most 3 questions"],
    every: 3500,
  },
  matching: {
    title: "Claude is finishing your tender",
    steps: ["Merging your answers into the draft", "Checking every vendor in the pool", "Comparing skills, certifications and budget range", "Ranking the best fits"],
    every: 3200,
  },
};

const STATUS: Record<Phase, string> = {
  upload: "Waiting for documents",
  analyzing: "Reading documents",
  asking: "Draft · questions open",
  matching: "Matching vendors",
  failed: "Matching failed",
  review: "Ready to publish",
  publishing: "Publishing",
  done: "Published",
};

const eur = (n: number) => new Intl.NumberFormat("en-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);

/** Per-section fingerprint: after finalize, only sections whose content changed flash. */
function signature(t: Tender, key: SectionKey): string {
  switch (key) {
    case "head":
      return JSON.stringify([t.title, t.summary, t.category]);
    case "facts":
      return JSON.stringify([t.budget_eur, t.submission_deadline, t.completion_date, t.location, t.duration]);
    case "scope":
      return JSON.stringify(t.scope);
    case "requirements":
      return JSON.stringify(t.requirements);
    case "criteria":
      return JSON.stringify(t.evaluation_criteria);
  }
}

/** Chat-first "new tender" flow: chat on the left, the tender draft builds itself on the right. */
export function ChatFlow() {
  const [phase, setPhase] = useState<Phase>("upload");
  const [messages, setMessages] = useState<Msg[]>([
    {
      from: "bot",
      text: "Hi! Drop in everything you have about what you want to buy: briefs, specs, emails, budget sheets, photos.\nI will draft the tender on the right, ask you at most 3 questions, and suggest the right vendors.",
    },
  ]);
  const [files, setFiles] = useState<File[]>([]);
  const [note, setNote] = useState("");
  const [over, setOver] = useState(false);
  const router = useRouter();
  const [tenderId, setTenderId] = useState<number | null>(null);
  const [rfxId, setRfxId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Tender | null>(null);
  const [shown, setShown] = useState(0);
  const [flash, setFlash] = useState<Set<SectionKey>>(new Set());
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [qIndex, setQIndex] = useState(0);
  const [answerText, setAnswerText] = useState("");
  const [matches, setMatches] = useState<Match[]>([]);
  const [shownVendors, setShownVendors] = useState(0);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [workStep, setWorkStep] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const endRef = useRef<HTMLDivElement>(null);
  const paneEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, phase, workStep]);

  const waiting = phase === "analyzing" || phase === "matching" ? phase : null;

  // Progress labels and the seconds counter while Claude works.
  useEffect(() => {
    if (!waiting) return;
    const started = Date.now();
    const timer = setInterval(() => {
      const ms = Date.now() - started;
      setElapsed(Math.floor(ms / 1000));
      setWorkStep(Math.min(WORK[waiting].steps.length - 1, Math.floor(ms / WORK[waiting].every)));
    }, 250);
    return () => {
      clearInterval(timer);
      setWorkStep(0);
      setElapsed(0);
    };
  }, [waiting]);

  // Reveal the draft section by section once it is there.
  useEffect(() => {
    if (!draft || shown >= SECTIONS.length) return;
    const t = setTimeout(() => setShown((n) => n + 1), REVEAL_MS);
    return () => clearTimeout(t);
  }, [draft, shown]);

  // Reveal the vendors one by one.
  useEffect(() => {
    if (shownVendors >= matches.length) return;
    const t = setTimeout(() => setShownVendors((n) => n + 1), 350);
    return () => clearTimeout(t);
  }, [matches, shownVendors]);

  useEffect(() => {
    paneEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [shown, shownVendors, phase]);

  const say = (m: Msg) => setMessages((prev) => [...prev, m]);

  function addFiles(list: FileList | null) {
    if (!list) return;
    setFiles((prev) => [...prev, ...Array.from(list).filter((f) => !prev.some((p) => p.name === f.name && p.size === f.size))]);
  }

  async function start() {
    if (files.length === 0 && !note.trim()) return;
    say({ from: "user", text: note.trim() || "Here are my documents.", sub: files.map((f) => `📎 ${f.name}`).join("\n") });
    setPhase("analyzing");
    const body = new FormData();
    files.forEach((f) => body.append("files", f));
    body.append("note", note);
    try {
      const res = await fetch("/api/tenders/analyze", { method: "POST", body });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setTenderId(data.id);
      setShown(0);
      setDraft(data.draft);
      setQuestions(data.questions);
      say({ from: "bot", text: `${data.message}\nThe draft is on the right.` });
      if (data.questions.length === 0) {
        say({ from: "bot", text: "Your documents cover everything I need. Let me find the right vendors." });
        await finalize(data.id, {}, data.draft);
      } else {
        const q: Question = data.questions[0];
        say({ from: "bot", text: `Question 1 of ${data.questions.length}: ${q.question}`, sub: q.why });
        setPhase("asking");
      }
    } catch (e) {
      say({ from: "bot", text: (e as Error).message, error: true });
      setPhase("upload");
    }
  }

  async function answer(value: string) {
    const q = questions[qIndex];
    const next = { ...answers, [q.id]: value };
    setAnswers(next);
    setAnswerText("");
    say({ from: "user", text: value || "Skip" });
    if (qIndex + 1 < questions.length) {
      const nq = questions[qIndex + 1];
      setQIndex(qIndex + 1);
      say({ from: "bot", text: `Question ${qIndex + 2} of ${questions.length}: ${nq.question}`, sub: nq.why });
    } else {
      say({ from: "bot", text: "Thanks, that's all I need. Finishing the tender and matching vendors from the pool." });
      await finalize(tenderId!, next, draft);
    }
  }

  async function finalize(id: number, ans: Record<string, string>, before: Tender | null) {
    setPhase("matching");
    try {
      const res = await fetch("/api/tenders/finalize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, answers: ans }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      const after: Tender = data.tender;
      setFlash(new Set(before ? SECTIONS.filter((k) => signature(before, k) !== signature(after, k)) : SECTIONS));
      setDraft(after);
      setShownVendors(0);
      setMatches(data.matches);
      setSelected(new Set(data.matches.filter((m: Match) => m.score >= 60).map((m: Match) => m.vendor_id)));
      say({ from: "bot", text: `${data.message}\nPick the vendors on the right and publish.` });
      setPhase("review");
    } catch (e) {
      say({ from: "bot", text: `${(e as Error).message} You can try again.`, error: true });
      setPhase("failed");
    }
  }

  async function publish() {
    setPhase("publishing");
    const invites = matches.filter((m) => selected.has(m.vendor_id)).map(({ vendor_id, score, reason }) => ({ vendor_id, score, reason }));
    try {
      const res = await fetch("/api/tenders/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: tenderId, invites }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      say({ from: "user", text: `Publish to ${invites.length} vendor${invites.length === 1 ? "" : "s"}` });
      say({ from: "bot", text: `Done! Your tender is published and ${invites.length} vendor${invites.length === 1 ? " was" : "s were"} invited.` });
      setRfxId(data.rfxId);
      setPhase("done");
      setTimeout(() => router.push(`/owner/tenders/${data.rfxId}`), 1500);
    } catch (e) {
      say({ from: "bot", text: (e as Error).message, error: true });
      setPhase("review");
    }
  }

  function reset() {
    window.location.reload();
  }

  const toggle = (id: number) =>
    setSelected((prev) => {
      const s = new Set(prev);
      if (s.has(id)) s.delete(id);
      else s.add(id);
      return s;
    });

  const stepIdx = { upload: 0, analyzing: 0, asking: 1, matching: 2, failed: 2, review: 2, publishing: 2, done: 3 }[phase];
  const steps = ["1 · Upload documents", `2 · Answer ${questions.length || "≤ 3"} questions`, "3 · Pick vendors & publish"];
  const q = questions[qIndex];
  const vendorsVisible = phase === "review" || phase === "publishing" || phase === "done";

  const section = (key: SectionKey, label: string | null, body: React.ReactNode) => {
    const i = SECTIONS.indexOf(key);
    if (i >= shown) return null;
    return (
      <section key={`${key}-${flash.has(key) ? signature(draft!, key) : ""}`} className={`sec reveal ${flash.has(key) ? "flash" : ""}`}>
        {label && <div className="lab">{label}</div>}
        {body}
      </section>
    );
  };

  const fact = (label: string, value: string | null) => (
    <div className={`fact ${value ? "" : "missing"}`}>
      <span>{label}</span>
      <b>{value ?? "open, I will ask"}</b>
    </div>
  );

  const list = (items: string[]) => (items.length ? <ul className="bul">{items.map((s) => <li key={s}>{s}</li>)}</ul> : <p className="hint">Nothing found yet.</p>);

  return (
    <div className="chat-flow">
      <div className="steps">
        {steps.map((s, i) => (
          <div key={s} className={`step ${i < stepIdx ? "done" : i === stepIdx ? "active" : ""}`}>
            {s}
          </div>
        ))}
      </div>

      <div className="workspace">
        {/* ---------- Chat ---------- */}
        <div className="chat-col">
          <div className="chat">
            {messages.map((m, i) => (
              <div key={i} className={`msg ${m.from} ${m.error ? "error" : ""}`}>
                {m.text}
                {m.sub && <span className={m.from === "bot" ? "why" : "files"}>{m.sub}</span>}
              </div>
            ))}

            {waiting && (
              <div className="msg bot work" role="status">
                <div className="work-head">
                  <b>{WORK[waiting].title}</b>
                  <span className="secs">{elapsed}s</span>
                </div>
                <ul className="steps-list">
                  {WORK[waiting].steps.slice(0, workStep + 1).map((s, i) => (
                    <li key={s} className={i < workStep ? "done" : "run"}>
                      <span className="ic" />
                      {s}
                    </li>
                  ))}
                </ul>
                <span className="why">Usually takes {waiting === "analyzing" ? "15–20" : "10–15"} seconds.</span>
              </div>
            )}

            {phase === "failed" && (
              <div className="actions">
                <button className="primary" onClick={() => finalize(tenderId!, answers, draft)}>
                  Try again
                </button>
              </div>
            )}

            {phase === "done" && (
              <div className="card success">
                <b>Tender {rfxId} is live.</b> The invited vendors can now see it and send offers. Opening it…
                <div className="actions">
                  <Link className="ghost" href={`/owner/tenders/${rfxId}`}>
                    Open the tender
                  </Link>
                  <button className="primary" onClick={reset}>
                    New tender
                  </button>
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {phase === "upload" && (
            <div className="composer">
              <div
                className={`drop ${over ? "over" : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setOver(true);
                }}
                onDragLeave={() => setOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setOver(false);
                  addFiles(e.dataTransfer.files);
                }}
              >
                Drag &amp; drop documents here or{" "}
                <label>
                  browse
                  <input type="file" multiple accept={ACCEPT} onChange={(e) => addFiles(e.target.files)} />
                </label>
                <div style={{ fontSize: 12, marginTop: 4 }}>PDF, Word, text, CSV, images · up to 20 MB</div>
              </div>
              {files.length > 0 && (
                <ul className="filelist">
                  {files.map((f) => (
                    <li key={f.name + f.size}>
                      {f.name}{" "}
                      <button aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((x) => x !== f))}>
                        ✕
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="row">
                <textarea
                  rows={2}
                  placeholder="Optional: anything else Claude should know (e.g. 'we need this before summer')"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
                <button className="primary" disabled={files.length === 0 && !note.trim()} onClick={start}>
                  Start
                </button>
              </div>
            </div>
          )}

          {phase === "asking" && q && (
            <div className="composer">
              <div className="qhead">
                <span className="qbar">
                  {questions.map((x, i) => (
                    <span key={x.id} className={i <= qIndex ? "on" : ""} />
                  ))}
                </span>
                Question {qIndex + 1} of {questions.length}
              </div>
              <div className="chips">
                {q.options.map((o) => (
                  <button key={o} className="chip" onClick={() => answer(o)}>
                    {o}
                  </button>
                ))}
              </div>
              <form
                className="row"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (answerText.trim()) answer(answerText.trim());
                }}
              >
                <input autoFocus placeholder="Or type your answer…" value={answerText} onChange={(e) => setAnswerText(e.target.value)} />
                <button type="button" className="ghost" onClick={() => answer("")}>
                  Skip
                </button>
                <button className="primary" disabled={!answerText.trim()}>
                  Send
                </button>
              </form>
            </div>
          )}
        </div>

        {/* ---------- Tender draft ---------- */}
        <aside className="pane" aria-label="Tender draft">
          <div className="pane-head">
            <h2>Tender draft</h2>
            <span className="status" data-s={phase}>
              {STATUS[phase]}
            </span>
          </div>
          <div className="pane-scroll">
            {!draft && (
              <div className={`empty ${phase === "analyzing" ? "busy" : ""}`}>
                <h3>Your tender builds itself here</h3>
                <ul>
                  <li>Scope and requirements come straight from your documents.</li>
                  <li>You answer the few things the documents cannot tell, three at most.</li>
                  <li>Vendors that fit appear with a reason for each, and you decide who gets the invitation.</li>
                </ul>
                {phase === "analyzing" && (
                  <div className="skeleton" aria-hidden="true">
                    <i style={{ width: "70%" }} />
                    <i style={{ width: "95%" }} />
                    <i style={{ width: "85%" }} />
                  </div>
                )}
              </div>
            )}

            {draft && (
              <article className="doc">
                {section(
                  "head",
                  null,
                  <>
                    <span className="pill">{draft.category}</span>
                    <h3 className="tin">{draft.title}</h3>
                    <p>{draft.summary}</p>
                  </>,
                )}
                {section(
                  "facts",
                  "Key facts",
                  <div className="facts">
                    {fact("Budget", draft.budget_eur != null ? eur(draft.budget_eur) : null)}
                    {fact("Offers due", draft.submission_deadline)}
                    {fact("Completion", draft.completion_date)}
                    {fact("Location", draft.location)}
                    {fact("Duration", draft.duration)}
                  </div>,
                )}
                {section("scope", "Scope", list(draft.scope))}
                {section("requirements", "Must-haves", list(draft.requirements))}
                {section("criteria", "How offers are compared", list(draft.evaluation_criteria))}
                {shown < SECTIONS.length && (
                  <div className="sec writing">
                    <span className="ic" /> Writing the draft…
                  </div>
                )}
              </article>
            )}

            {phase === "matching" && (
              <div className="doc vendors-box">
                <div className="lab">Matching vendors</div>
                <div className="skeleton" aria-hidden="true">
                  <i style={{ width: "80%" }} />
                  <i style={{ width: "65%" }} />
                  <i style={{ width: "72%" }} />
                </div>
              </div>
            )}

            {vendorsVisible && (
              <div className="doc vendors-box">
                <div className="lab">Matching vendors</div>
                <p className="vsum">
                  {matches.length === 0
                    ? "No vendor in the pool fits this tender well."
                    : `${matches.length} vendor${matches.length === 1 ? "" : "s"} fit, ${selected.size} selected for the invitation.`}
                </p>
                <div className="vl">
                  {matches.slice(0, shownVendors).map((m) => (
                    <label key={m.vendor_id} className={`v reveal ${selected.has(m.vendor_id) ? "" : "off"}`}>
                      <input
                        type="checkbox"
                        checked={selected.has(m.vendor_id)}
                        disabled={phase !== "review"}
                        onChange={() => toggle(m.vendor_id)}
                      />
                      <div>
                        <div className="nm">{m.vendor.name}</div>
                        <div className="mt">
                          {m.vendor.city} · {m.vendor.categories.join(", ")}
                        </div>
                      </div>
                      <div className={`sc ${m.score < 70 ? "mid" : ""}`}>
                        {m.score}%
                        <i>
                          <b style={{ width: `${m.score}%` }} />
                        </i>
                      </div>
                      <div className="reason">
                        {m.reason}
                        {m.vendor.certifications.length > 0 && <span className="mt"> · Certified: {m.vendor.certifications.join(", ")}</span>}
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            )}
            <div ref={paneEndRef} />
          </div>
          <div className="pane-foot">
            <p>{phase === "done" ? `Published to ${selected.size} vendor${selected.size === 1 ? "" : "s"}.` : "Nothing is sent until you publish."}</p>
            {phase === "done" ? (
              <button className="ghost" onClick={reset}>
                New tender
              </button>
            ) : (
              <div className="actions" style={{ marginTop: 0 }}>
                {vendorsVisible && (
                  <button className="ghost" onClick={reset}>
                    Start over
                  </button>
                )}
                <button className="primary" disabled={phase !== "review" || selected.size === 0} onClick={publish}>
                  {phase === "publishing" ? "Publishing…" : vendorsVisible ? `Publish to ${selected.size} vendor${selected.size === 1 ? "" : "s"}` : "Publish tender"}
                </button>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
