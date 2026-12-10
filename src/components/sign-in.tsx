import Link from "next/link";
import { ROUTES, type Role } from "@/lib/demo-data";
import { Logo, ROLE_COLOR } from "./ui";

/** Sign-in form without real authentication: "Sign in" just opens the role's home page. */
export function SignIn({ role }: { role: Role }) {
  const color = ROLE_COLOR[role].main;
  const home = role === "owner" ? ROUTES.ownerHome : ROUTES.vendorHome;
  const input = "min-h-11 rounded-lg border border-[#C5CBD6] px-3 text-[15px] font-normal";
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F4F5F8] p-6 text-sm text-[#101A2E]">
      <form className="flex w-full max-w-[400px] flex-col gap-5 rounded-2xl border border-[#DDE1E8] bg-white p-8">
        <div className="flex items-center gap-2.5 text-[17px] font-bold">
          <Logo role={role} />
          Tender in the Pocket
        </div>
        <div>
          <h1 className="text-2xl font-bold">Sign in</h1>
          <p className="mt-1.5 text-[#566074]">as {role === "owner" ? "Tender Owner" : "Vendor"}</p>
        </div>
        <label className="flex flex-col gap-1.5 font-semibold">
          Username
          <input type="text" autoComplete="username" className={input} />
        </label>
        <label className="flex flex-col gap-1.5 font-semibold">
          Password
          <input type="password" autoComplete="current-password" className={input} />
        </label>
        <p className="text-xs text-[#566074]">Prototype: no real sign-in, any input works.</p>
        <Link
          href={home}
          className="flex min-h-12 items-center justify-center rounded-lg text-[15px] font-semibold text-white"
          style={{ background: color }}
        >
          Sign in
        </Link>
        <Link href={ROUTES.start} className="flex min-h-11 items-center justify-center font-semibold" style={{ color }}>
          Back
        </Link>
      </form>
    </div>
  );
}
