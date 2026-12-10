"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState, type ReactNode } from "react";
import type { FormState } from "@/app/actions";
import { fetchOrThrow } from "@/lib/client-fetch";
import { buttonStyle, Notice, type Theme } from "./ui";

/** A form bound to a server action; shows the action's error, success message and one-time link. */
export function ActionForm({
  action,
  theme,
  submitLabel,
  children,
  className = "flex flex-col gap-4",
  secondary = false,
}: {
  action: (prev: FormState, form: FormData) => Promise<FormState>;
  theme: Theme;
  submitLabel: string;
  children: ReactNode;
  className?: string;
  secondary?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const b = buttonStyle(theme, !secondary);
  return (
    <form action={formAction} className={className}>
      {children}
      {state?.error && <Notice kind="error">{state.error}</Notice>}
      {state?.ok && (
        <Notice kind="ok">
          {state.ok}
          {state.link && <OneTimeLink path={state.link} />}
        </Notice>
      )}
      <div>
        <button type="submit" disabled={pending} className={b.className} style={b.style}>
          {pending ? "Please wait…" : submitLabel}
        </button>
      </div>
    </form>
  );
}

function OneTimeLink({ path }: { path: string }) {
  const url = typeof window === "undefined" ? path : `${window.location.origin}${path}`;
  const [copied, setCopied] = useState(false);
  return (
    <span className="mt-2 flex flex-wrap items-center gap-2">
      <code className="break-all rounded bg-white px-2 py-1 text-xs text-[#101A2E]">{url}</code>
      <button
        type="button"
        className="rounded border border-current px-2 py-0.5 text-xs font-semibold"
        onClick={() => navigator.clipboard.writeText(url).then(() => setCopied(true))}
      >
        {copied ? "Copied" : "Copy"}
      </button>
    </span>
  );
}

/** Button that calls a Claude-backed API route, shows progress and errors, then reloads the page data. */
export function ClaudeButton({
  url,
  theme,
  label,
  busyLabel,
  confirmText,
  primary = true,
}: {
  url: string;
  theme: Theme;
  label: string;
  busyLabel: string;
  confirmText?: string;
  primary?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "error" | "info" | "ok"; text: string } | null>(null);
  const b = buttonStyle(theme, primary);
  async function run() {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetchOrThrow(url, { method: "POST" });
      const body = (await res.json()) as { warning?: string };
      setMessage(body.warning ? { kind: "info", text: body.warning } : { kind: "ok", text: "Done." });
      router.refresh();
    } catch (error) {
      setMessage({ kind: "error", text: error instanceof Error ? error.message : String(error) });
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-col gap-2">
      <div>
        <button type="button" onClick={run} disabled={busy} className={b.className} style={b.style}>
          {busy ? busyLabel : label}
        </button>
      </div>
      {message && <Notice kind={message.kind}>{message.text}</Notice>}
    </div>
  );
}
