"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { signOut } from "@/app/actions";
import { Logo, THEME_COLOR, type Theme } from "./ui";

export type NavItem = { label: string; href: string };

/** Header with user badge and a side navigation; the menu entries come from the user's role (DECISIONS.md D10). */
export function AppShell({
  theme,
  nav,
  user,
  children,
}: {
  theme: Theme;
  nav: NavItem[];
  user: { name: string; sub: string };
  children: ReactNode;
}) {
  const [navOpen, setNavOpen] = useState(true);
  const pathname = usePathname();
  const color = THEME_COLOR[theme];
  const initials = user.name.split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase();

  // The deepest nav entry that prefixes the current path is the active one.
  const active = nav
    .filter((n) => pathname === n.href || pathname.startsWith(`${n.href}/`))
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
        <Link href={nav[0]?.href ?? "/"} className="flex items-center gap-2 whitespace-nowrap text-[17px] font-bold">
          <Logo theme={theme} />
          Tender in the Pocket
        </Link>
        <div className="flex-1" />
        <form action={signOut}>
          <button type="submit" className="font-semibold" style={{ color: color.text }}>
            Sign out
          </button>
        </form>
        <div className="flex items-center gap-2">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white" style={{ background: color.main }}>
            {initials}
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
            {nav.map((n) => {
              const on = n.href === active;
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  className="rounded-lg px-3 py-2"
                  style={{ background: on ? color.soft : "transparent", color: on ? color.text : "#3F4856", fontWeight: on ? 600 : 500 }}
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
