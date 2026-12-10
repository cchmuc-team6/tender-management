"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { TenderCard, type Tender } from "@/components/tender-card";
import { ROUTES } from "@/lib/demo-data";
import "./chat.css";

type Question = { id: string; question: string; why: string; options: string[] };
type Vendor = { id: number; name: string; city: string; country: string; categories: string[]; certifications: string[] };
type Match = { vendor_id: number; score: number; reason: string; vendor: Vendor };
type Msg = { from: "bot" | "user"; text: string; sub?: string; error?: boolean };
type Phase = "upload" | "analyzing" | "asking" | "matching" | "failed" | "review" | "publishing" | "done";

const ACCEPT = ".pdf,.docx,.txt,.md,.csv,.json,.eml,.png,.jpg,.jpeg,.webp";

/** Chat-first "new tender" flow: upload documents, answer at most 3 questions, pick vendors, publish. */
export function ChatFlow() {
  const [phase, setPhase] = useState<Phase>("upload");
  const [messages, setMessages] = useState<Msg[]>([
    {
      from: "bot",
      text: "Hi! Drop in everything you have about what you want to buy: briefs, specs, emails, budget sheets, photos.\nI will draft the tender, ask you at most 3 questions, and suggest the right vendors.",
    },
  ]);
  const [files, setFiles] = useState<File[]>([]);
  const [note, setNote] = useState("");
  const [over, setOver] = useState(false);
  const [tenderId, setTenderId] = useState<number | null>(null);
  const [draft, setDraft] = useState<Tender | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [qIndex, setQIndex] = useState(0);
  const [answerText, setAnswerText] = useState("");
  const [matches, setMatches] = useState<Match[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, phase]);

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
      setDraft(data.draft);
      setQuestions(data.questions);
      say({ from: "bot", text: data.message });
      if (data.questions.length === 0) {
        say({ from: "bot", text: "Your documents cover everything I need. Let me find the right vendors." });
        await finalize(data.id, {});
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
      await finalize(tenderId!, next);
    }
  }

  async function finalize(id: number, ans: Record<string, string>) {
    setPhase("matching");
    try {
      const res = await fetch("/api/tenders/finalize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, answers: ans }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setDraft(data.tender);
      setMatches(data.matches);
      setSelected(new Set(data.matches.filter((m: Match) => m.score >= 60).map((m: Match) => m.vendor_id)));
      say({ from: "bot", text: data.message });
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
      setPhase("done");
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

  return (
    <div className="chat-flow">
      <div className="steps">
        {steps.map((s, i) => (
          <div key={s} className={`step ${i < stepIdx ? "done" : i === stepIdx ? "active" : ""}`}>
            {s}
          </div>
        ))}
      </div>

      <div className="chat">
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.from} ${m.error ? "error" : ""}`}>
            {m.text}
            {m.sub && <span className={m.from === "bot" ? "why" : "files"}>{m.sub}</span>}
          </div>
        ))}

        {phase === "analyzing" && <div className="msg bot typing">Reading your documents</div>}
        {phase === "matching" && <div className="msg bot typing">Matching vendors from the pool</div>}

        {draft && phase !== "upload" && phase !== "analyzing" && <TenderCard tender={draft} />}

        {(phase === "review" || phase === "publishing") && (
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Matching vendors ({matches.length})</h3>
            {matches.length === 0 && <p className="empty">No vendor in the pool fits this tender well.</p>}
            <div className="vendors">
              {matches.map((m) => (
                <label key={m.vendor_id} className={`vendor ${selected.has(m.vendor_id) ? "on" : ""}`}>
                  <input type="checkbox" checked={selected.has(m.vendor_id)} onChange={() => toggle(m.vendor_id)} />
                  <div>
                    <b>{m.vendor.name}</b>{" "}
                    <span className="meta">
                      · {m.vendor.city} · {m.vendor.categories.join(", ")}
                    </span>
                    <div>{m.reason}</div>
                    {m.vendor.certifications.length > 0 && (
                      <div className="meta">Certified: {m.vendor.certifications.join(", ")}</div>
                    )}
                  </div>
                  <div className={`score ${m.score < 70 ? "mid" : ""}`}>{m.score}%</div>
                </label>
              ))}
            </div>
            <div className="actions">
              <button className="ghost" onClick={reset}>
                Start over
              </button>
              <button className="primary" disabled={selected.size === 0 || phase === "publishing"} onClick={publish}>
                {phase === "publishing" ? "Publishing…" : `Publish to ${selected.size} vendor${selected.size === 1 ? "" : "s"}`}
              </button>
            </div>
          </div>
        )}

        {phase === "failed" && (
          <div className="actions">
            <button className="primary" onClick={() => finalize(tenderId!, answers)}>
              Try again
            </button>
          </div>
        )}

        {phase === "done" && (
          <div className="card success">
            <b>Tender #{tenderId} is live.</b> The invited vendors can now see it and send offers.
            <div className="actions">
              <Link className="ghost" href={ROUTES.ownerHome}>
                See it in the tender list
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
  );
}
