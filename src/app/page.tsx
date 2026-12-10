import Link from "next/link";
import { Logo, ROLE_COLOR } from "@/components/ui";
import { ROUTES } from "@/lib/demo-data";

/** Start screen: pick a role. No real authentication in the prototype. */
export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-white p-6 text-[#101A2E]">
      <div className="flex items-center gap-3.5">
        <Logo role="owner" size={52} />
        <h1 className="text-5xl font-bold tracking-tight">TenderPortal</h1>
      </div>
      <p className="text-lg text-[#566074]">Who are you?</p>
      <div className="flex flex-wrap justify-center gap-4">
        <Link
          href={ROUTES.ownerSignIn}
          className="flex min-h-14 min-w-40 items-center justify-center rounded-xl px-7 text-base font-semibold text-white"
          style={{ background: ROLE_COLOR.owner.main }}
        >
          Tender Owner
        </Link>
        <Link
          href={ROUTES.vendorSignIn}
          className="flex min-h-14 min-w-40 items-center justify-center rounded-xl px-7 text-base font-semibold text-white"
          style={{ background: ROLE_COLOR.vendor.main }}
        >
          Vendor
        </Link>
      </div>
      <Link
        href={ROUTES.ownerSetup}
        className="flex min-h-14 items-center justify-center rounded-xl border-2 px-7 text-base font-semibold"
        style={{ borderColor: ROLE_COLOR.owner.main, color: ROLE_COLOR.owner.text }}
      >
        Start a new tender with Claude →
      </Link>
      <p className="text-xs text-[#566074]">Upload your documents, answer at most 3 questions, publish.</p>
    </main>
  );
}
