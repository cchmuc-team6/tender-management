"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Card, Notice, buttonStyle, inputClass, labelClass } from "@/components/ui";
import { fetchOrThrow } from "@/lib/client-fetch";

export function NewTenderForm({ clients }: { clients: { org_id: number; name: string }[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const b = buttonStyle("owner");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetchOrThrow("/api/tenders", { method: "POST", body: new FormData(event.currentTarget) });
      const { rfxId } = (await res.json()) as { rfxId: string };
      router.push(`/owner/tenders/${rfxId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }

  return (
    <Card>
      <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
        <label className={labelClass}>
          Tender title
          <input name="title" required className={inputClass} placeholder="e.g. Solarpark Hofwiesen: battery storage" />
        </label>
        <label className={labelClass}>
          Client (Auftraggeber)
          <select name="client_org_id" required className={inputClass}>
            {clients.map((c) => (
              <option key={c.org_id} value={c.org_id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className={`${labelClass} md:col-span-2`}>
          Project description
          <textarea name="description" rows={10} className={`${inputClass} py-2`} placeholder="What should be procured, where, by when, with which budget and requirements?" />
        </label>
        <label className={`${labelClass} md:col-span-2`}>
          Or attach files (PDF, text, images; max. 10 MB each)
          <input name="files" type="file" multiple accept=".pdf,.txt,.md,.png,.jpg,.jpeg" className="font-normal" />
        </label>
        <div className="flex flex-col gap-3 md:col-span-2">
          {error && <Notice kind="error">{error}</Notice>}
          {busy && <Notice kind="info">Claude is reading the description and drafting the tender. This takes up to a minute.</Notice>}
          <div>
            <button type="submit" disabled={busy} className={b.className} style={b.style}>
              {busy ? "Claude is drafting…" : "Draft tender with Claude"}
            </button>
          </div>
          <p className="text-xs text-[#566074]">
            Sent to Claude (Anthropic API): title, description and attached files. Stored in the app: the description and the drafted tender; attached files are not stored.
          </p>
        </div>
      </form>
    </Card>
  );
}
