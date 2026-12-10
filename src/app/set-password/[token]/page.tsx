import { setPassword } from "@/app/actions";
import { ActionForm } from "@/components/forms";
import { Logo, Notice, inputClass, labelClass } from "@/components/ui";
import { connection } from "next/server";
import { findSetup } from "@/lib/auth";

export const instant = false;

/** The vendor sets the password with the one-time link from the tender owner (DECISIONS.md D11). */
export default async function SetPassword({ params }: PageProps<"/set-password/[token]">) {
  await connection();
  const { token } = await params;
  const setup = findSetup(token);
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F4F5F8] p-6 text-sm text-[#101A2E]">
      <div className="flex w-full max-w-sm flex-col gap-4 rounded-2xl border border-[#DDE1E8] bg-white p-8">
        <div className="flex items-center gap-2 text-xl font-bold">
          <Logo theme="vendor" /> Tender in the Pocket
        </div>
        <h1 className="text-lg font-bold">Set your password</h1>
        {!setup ? (
          <Notice kind="error">This link is invalid, already used or expired. Ask the tender owner for a new one.</Notice>
        ) : (
          <ActionForm action={setPassword} theme="vendor" submitLabel="Save password and sign in">
            <p>
              Account: <strong>{setup.name}</strong> ({setup.email})
            </p>
            <input type="hidden" name="token" value={token} />
            <label className={labelClass}>
              New password (at least 10 characters)
              <input name="password" type="password" autoComplete="new-password" minLength={10} required className={inputClass} />
            </label>
            <label className={labelClass}>
              Repeat password
              <input name="confirm" type="password" autoComplete="new-password" minLength={10} required className={inputClass} />
            </label>
          </ActionForm>
        )}
      </div>
    </main>
  );
}
