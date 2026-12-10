"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { NAV, ROUTES, USER, type Role } from "@/lib/demo-data";
import { Logo, ROLE_COLOR } from "./ui";

/** Header with user badge and a collapsible side navigation, as in the UI draft. */
export function AppShell({ role, children }: { role: Role; children: ReactNode }) {
  const [navOpen, setNavOpen] = useState(true);
  const pathname = usePathname();
  const user = USER[role];
  const color = ROLE_COLOR[role];
  const home = role === "owner" ? ROUTES.ownerHome : ROUTES.vendorHome;

  // The deepest nav entry that prefixes the current path is the active one.
  const active = NAV[role]
    .filter((n) => n.href !== "#" && (pathname === n.href || pathname.startsWith(`${n.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F5F8] text-sm leading-relaxed text-[#101A2E]">
      <header className="flex items-center gap-3 border-b border-[#DDE1E8] bg-white px-4 py-3">
        <button
          type="button"
          aria-label="Show or hide menu"
          aria-expanded={navOpen}
          onClick={() => setNavOpen(!navOpen)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg hover:bg-[#F4F5F8]"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M3 5h14M3 10h14M3 15h14" stroke="#3F4856" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
        <Link href={home} className="flex items-center gap-2 whitespace-nowrap text-[17px] font-bold">
          <Logo role={role} />
          Tender in the Pocket
        </Link>
        <div className="flex-1" />
        <Link href={ROUTES.start} className="whitespace-nowrap font-semibold" style={{ color: color.text }}>
          Sign out
        </Link>
        <div className="flex items-center gap-2">
          <span
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white"
            style={{ background: color.main }}
          >
            {user.initials}
          </span>
          <span className="hidden leading-tight sm:block">
            <strong>{user.name}</strong>
            <br />
            <span className="text-[#566074]">{user.sub}</span>
          </span>
        </div>
      </header>
      <div className="flex flex-1">
        {navOpen && (
          <nav aria-label="Main" className="flex w-56 shrink-0 flex-col gap-1 border-r border-[#DDE1E8] bg-white p-3">
            {NAV[role].map((n) => {
              const on = n.href === active;
              return (
                <Link
                  key={n.label}
                  href={n.href}
                  className="rounded-lg px-3 py-2"
                  style={{
                    background: on ? color.soft : "transparent",
                    color: on ? color.text : "#3F4856",
                    fontWeight: on ? 600 : 500,
                  }}
                >
                  {n.label}
                </Link>
              );
            })}
          </nav>
        )}
        <main className="flex min-w-0 flex-1 flex-col gap-5 p-6">{children}</main>
      </div>
    </div>
  );
}
