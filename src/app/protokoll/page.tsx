"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { CallLogSnapshot, Totals } from "@/lib/call-log";
import { fetchOrThrow } from "@/lib/client-fetch";
import { PRICES_AS_OF, PRICES_SOURCE } from "@/lib/pricing";

/** Every Claude call since the server started: duration, tokens, cost; request and response expandable. */
const usd = (x: number) => `$${x.toFixed(4)}`;

function TotalsRow({ title, t }: { title: string; t: Totals }) {
  return (
    <tr className="border-t">
      <td className="py-1 pr-4">{title}</td>
      <td className="pr-4 text-right">{t.calls}</td>
      <td className="pr-4 text-right">{usd(t.request)}</td>
      <td className="pr-4 text-right">{usd(t.response)}</td>
      <td className="pr-4 text-right font-semibold">{usd(t.total)}</td>
      <td className="text-right">{t.unpriced || ""}</td>
    </tr>
  );
}

export default function CallLogPage() {
  const [log, setLog] = useState<CallLogSnapshot | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchOrThrow("/api/protokoll")
      .then((r) => r.json())
      .then(setLog)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  return (
    <main className="mx-auto w-full max-w-6xl space-y-4 p-4 text-sm">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Claude calls</h1>
        <Link href="/" className="underline">
          Back to the app
        </Link>
      </div>
      {error && <p className="rounded-lg border border-red-300 bg-red-50 p-3 text-red-800">{error}</p>}
      {log && (
        <>
          <section className="rounded-xl border p-4">
            <h2 className="mb-2 font-semibold">Total spend (USD)</h2>
            <table>
              <thead className="text-left opacity-60">
                <tr>
                  <th className="pr-4">Counted</th>
                  <th className="pr-4 text-right">Calls</th>
                  <th className="pr-4 text-right">Request</th>
                  <th className="pr-4 text-right">Response</th>
                  <th className="pr-4 text-right">Total</th>
                  <th className="text-right">Unpriced</th>
                </tr>
              </thead>
              <tbody>
                <TotalsRow title={`Since server start ${new Date(log.since).toLocaleString()} (last 100)`} t={log.memory} />
                {log.files && <TotalsRow title="All files in protokoll/ (local)" t={log.files} />}
              </tbody>
            </table>
            <p className="mt-2 text-xs opacity-60">
              Request = input + cache write + cache read; response = output including thinking. Prices as of {PRICES_AS_OF},{" "}
              <a className="underline" href={PRICES_SOURCE}>
                source
              </a>
              . Billed by the model named in the response.
            </p>
          </section>
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full">
              <thead className="text-left opacity-80">
                <tr>
                  <th className="p-2">Time</th>
                  <th className="p-2">Purpose</th>
                  <th className="p-2">Model</th>
                  <th className="p-2 text-right">Duration</th>
                  <th className="p-2 text-right">Input</th>
                  <th className="p-2 text-right">Cache read</th>
                  <th className="p-2 text-right">Cache write</th>
                  <th className="p-2 text-right">Output</th>
                  <th className="p-2 text-right">Request</th>
                  <th className="p-2 text-right">Response</th>
                  <th className="p-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {log.entries.length === 0 && (
                  <tr>
                    <td className="p-2" colSpan={11}>
                      No calls since the server started.
                    </td>
                  </tr>
                )}
                {log.entries.map((e) => (
                  <tr key={e.id} className="border-t align-top">
                    <td className="p-2 whitespace-nowrap">{new Date(e.time).toLocaleTimeString()}</td>
                    <td className="p-2">
                      {e.purpose}
                      {e.error && <div className="text-red-600">{e.error}</div>}
                      <details>
                        <summary className="cursor-pointer opacity-60">Request</summary>
                        <pre className="max-w-xl overflow-x-auto whitespace-pre-wrap text-xs">{JSON.stringify(e.request, null, 2)}</pre>
                      </details>
                      {e.response !== undefined && (
                        <details>
                          <summary className="cursor-pointer opacity-60">Response</summary>
                          <pre className="max-w-xl overflow-x-auto whitespace-pre-wrap text-xs">{JSON.stringify(e.response, null, 2)}</pre>
                        </details>
                      )}
                    </td>
                    <td className="p-2">{e.model ?? "–"}</td>
                    <td className="p-2 text-right">{(e.durationMs / 1000).toFixed(1)} s</td>
                    <td className="p-2 text-right">{e.usage?.input ?? "–"}</td>
                    <td className="p-2 text-right">{e.usage?.cacheRead ?? "–"}</td>
                    <td className="p-2 text-right">{e.usage?.cacheWrite ?? "–"}</td>
                    <td className="p-2 text-right">{e.usage?.output ?? "–"}</td>
                    {e.cost ? (
                      <>
                        <td className="p-2 text-right">{usd(e.cost.request)}</td>
                        <td className="p-2 text-right">{usd(e.cost.response)}</td>
                        <td className="p-2 text-right font-semibold">{usd(e.cost.total)}</td>
                      </>
                    ) : (
                      <td className="p-2 text-right" colSpan={3}>
                        {e.usage ? "Price unknown" : "–"}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </main>
  );
}
