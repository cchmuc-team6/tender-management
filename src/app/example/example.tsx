"use client";
// EXAMPLE – replace on the day.

import { useState } from "react";
import { fetchOrThrow, postJson, readStream } from "@/lib/client-fetch";

export function Example() {
  const [question, setQuestion] = useState("When are you open on Saturday?");
  const [answer, setAnswer] = useState("");
  const [toolCalls, setToolCalls] = useState<string[]>([]);
  const [text, setText] = useState("Meeting with Anna Berger on 2026-12-10 about the new delivery route. Who pays for the trailer?");
  const [extract, setExtract] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function ask() {
    setBusy(true);
    setAnswer("");
    setToolCalls([]);
    setError("");
    try {
      const response = await fetchOrThrow("/api/example/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      await readStream(response, (event) => {
        if (event.type === "text") setAnswer((a) => a + event.text);
        if (event.type === "tool") setToolCalls((t) => [...t, `${event.name}: ${JSON.stringify(event.input)}`]);
        if (event.type === "error") setError(event.message);
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function extractFields() {
    setBusy(true);
    setExtract("");
    setError("");
    try {
      const { result } = await postJson<{ result: unknown }>("/api/example/extract", { text });
      setExtract(JSON.stringify(result, null, 2));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {error && <p className="rounded-lg border border-red-300 bg-red-50 p-3 text-red-800">{error}</p>}
      <section className="space-y-2 rounded-xl border p-4">
        <h2 className="font-semibold">Streaming with a tool</h2>
        <input className="w-full rounded border p-2" value={question} onChange={(e) => setQuestion(e.target.value)} />
        <button className="rounded bg-black px-4 py-2 text-white disabled:opacity-50 dark:bg-white dark:text-black" disabled={busy} onClick={ask}>
          Ask
        </button>
        {answer && <p className="whitespace-pre-wrap">{answer}</p>}
        {toolCalls.map((t) => (
          <p key={t} className="rounded bg-amber-100 p-2 text-sm text-amber-900">
            Tool call → {t}
          </p>
        ))}
      </section>
      <section className="space-y-2 rounded-xl border p-4">
        <h2 className="font-semibold">Structured output</h2>
        <textarea className="w-full rounded border p-2" rows={3} value={text} onChange={(e) => setText(e.target.value)} />
        <button className="rounded bg-black px-4 py-2 text-white disabled:opacity-50 dark:bg-white dark:text-black" disabled={busy} onClick={extractFields}>
          Extract
        </button>
        {extract && <pre className="overflow-x-auto rounded bg-black/5 p-2 text-sm dark:bg-white/10">{extract}</pre>}
      </section>
    </div>
  );
}
