"use client";

import { useActionState } from "react";
import { signIn } from "@/app/actions";
import { Logo, Notice, THEME_COLOR, inputClass, labelClass } from "@/components/ui";

/** One sign-in for all roles; the role of the account decides what the user sees. */
export default function SignIn() {
  const [state, action, pending] = useActionState(signIn, undefined);
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F4F5F8] p-6 text-sm text-[#101A2E]">
      <form action={action} className="flex w-full max-w-sm flex-col gap-4 rounded-2xl border border-[#DDE1E8] bg-white p-8">
        <div className="flex items-center gap-2 text-xl font-bold">
          <Logo theme="owner" /> Tender in the Pocket
        </div>
        <h1 className="text-lg font-bold">Sign in</h1>
        <label className={labelClass}>
          Email
          <input name="email" type="email" autoComplete="username" defaultValue="owner@example.com" required className={inputClass} />
        </label>
        <label className={labelClass}>
          Password
          <input name="password" type="password" autoComplete="current-password" required className={inputClass} />
        </label>
        {state?.error && <Notice kind="error">{state.error}</Notice>}
        <button type="submit" disabled={pending} className="min-h-11 rounded-lg font-semibold text-white disabled:opacity-60" style={{ background: THEME_COLOR.owner.main }}>
          {pending ? "Signing in…" : "Sign in"}
        </button>
        <p className="text-xs text-[#566074]">Vendors get their access from the tender owner by a one-time link. Demo: the email is filled in for the tender owner; the password is the DEMO_PASSWORD of this server.</p>
      </form>
    </main>
  );
}
