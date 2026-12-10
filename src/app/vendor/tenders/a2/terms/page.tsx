"use client";

import Link from "next/link";
import { useState } from "react";
import { ROUTES } from "@/lib/demo-data";

/** Terms of participation: both confirmations are needed before the vendor sees the tender documents. */
export default function VendorTerms() {
  const [nda, setNda] = useState(false);
  const [noConflict, setNoConflict] = useState(false);
  const ok = nda && noConflict;
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F4F5F8] p-6 text-sm text-[#101A2E]">
      <div className="flex w-full max-w-[460px] flex-col gap-5 rounded-2xl border border-[#DDE1E8] bg-white p-8">
        <div>
          <h1 className="text-2xl font-bold">Tender A2: Solarpark Hofwiesen: O&amp;M services 2027-2037</h1>
          <p className="mt-1.5 text-[#566074]">Before you see the documents, please confirm both points.</p>
        </div>
        <label className="flex min-h-11 items-start gap-3">
          <input type="checkbox" checked={nda} onChange={() => setNda(!nda)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#0B6B63]" />
          I accept the confidentiality agreement (NDA) for this tender.
        </label>
        <label className="flex min-h-11 items-start gap-3">
          <input
            type="checkbox"
            checked={noConflict}
            onChange={() => setNoConflict(!noConflict)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-[#0B6B63]"
          />
          I confirm there is no conflict of interest with Company ABC.
        </label>
        {ok ? (
          <Link
            href={ROUTES.vendorHome}
            className="flex min-h-12 items-center justify-center rounded-lg bg-[#0B6B63] text-[15px] font-semibold text-white"
          >
            Continue
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="flex min-h-12 items-center justify-center rounded-lg bg-[#ECEEF2] text-[15px] font-semibold text-[#566074]"
          >
            Continue
          </span>
        )}
        <Link href={ROUTES.vendorHome} className="flex min-h-11 items-center justify-center font-semibold text-[#0B6B63]">
          Back
        </Link>
      </div>
    </div>
  );
}
