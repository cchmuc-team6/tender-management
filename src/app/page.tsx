import Link from "next/link";
import { Logo, ROLE_COLOR } from "@/components/ui";
import { ROUTES } from "@/lib/demo-data";

/** Start screen: pick a role. No real authentication in the prototype. */
export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-white p-6 text-[#101A2E]">
      <div className="flex items-center gap-3.5">
        <Logo role="owner" size={52} />
        <h1 className="text-5xl font-bold tracking-tight">Tender in the Pocket</h1>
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
      <p className="text-xs text-[#566074]">Click-through prototype with sample data.</p>
    </main>
  );
}
