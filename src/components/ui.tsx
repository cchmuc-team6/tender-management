import Link from "next/link";
import type { ReactNode } from "react";

/** Look of the UI draft: blue for the tender owner side, teal for vendors. */
export type Theme = "owner" | "vendor";
export const THEME_COLOR: Record<Theme, { main: string; soft: string; text: string }> = {
  owner: { main: "#1F3A93", soft: "#E9EDFB", text: "#1F3A93" },
  vendor: { main: "#0B6B63", soft: "#E2F3F1", text: "#0B5A53" },
};

export type PillKind = "idle" | "done" | "active" | "warn" | "bad";
const PILL_COLORS: Record<PillKind, [string, string]> = {
  idle: ["#ECEEF2", "#3F4856"],
  done: ["#E3F4EA", "#0B5D2E"],
  active: ["#E4EBFF", "#1D3FA8"],
  warn: ["#FFF1D6", "#6B4100"],
  bad: ["#FDE7E7", "#8F1D1D"],
};

export function Pill({ kind, children, title }: { kind: PillKind; children: ReactNode; title?: string }) {
  const [bg, fg] = PILL_COLORS[kind];
  return (
    <span
      title={title}
      className="inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold"
      style={{ background: bg, color: fg }}
    >
      {children}
    </span>
  );
}

export function Logo({ theme, size = 28 }: { theme: Theme; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      <rect width="28" height="28" rx="7" fill={THEME_COLOR[theme].main} />
      <path d="M8 9h12M14 9v11M9 20h10" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function Card({ children, className = "", label }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <section aria-label={label} className={`rounded-2xl border border-[#DDE1E8] bg-white p-5 ${className}`}>
      {children}
    </section>
  );
}

export function H2({ children }: { children: ReactNode }) {
  return <h2 className="text-base font-bold">{children}</h2>;
}

export function Muted({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`text-[#566074] ${className}`}>{children}</p>;
}

export function PageTitle({ title, intro, children }: { title: string; intro?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        {intro && <Muted>{intro}</Muted>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

const BUTTON = "inline-flex min-h-11 items-center justify-center rounded-lg px-4 font-semibold disabled:opacity-60";

export function buttonStyle(theme: Theme, primary = true) {
  return primary
    ? { className: `${BUTTON} text-white`, style: { background: THEME_COLOR[theme].main } }
    : { className: `${BUTTON} border border-[#C5CBD6] bg-white`, style: { color: THEME_COLOR[theme].text } };
}

export function LinkButton({ theme, href, children, primary = true }: { theme: Theme; href: string; children: ReactNode; primary?: boolean }) {
  const b = buttonStyle(theme, primary);
  return (
    <Link href={href} className={b.className} style={b.style}>
      {children}
    </Link>
  );
}

export function SubmitButton({ theme, children, primary = true, name, value }: { theme: Theme; children: ReactNode; primary?: boolean; name?: string; value?: string }) {
  const b = buttonStyle(theme, primary);
  return (
    <button type="submit" name={name} value={value} className={b.className} style={b.style}>
      {children}
    </button>
  );
}

export function Breadcrumb({ href, label, current }: { href: string; label: string; current: string }) {
  return (
    <div className="text-sm text-[#566074]">
      <Link href={href} className="font-semibold underline">
        {label}
      </Link>
      <span> / {current}</span>
    </div>
  );
}

export function Notice({ kind, children }: { kind: "ok" | "error" | "info"; children: ReactNode }) {
  const colors = { ok: ["#E3F4EA", "#0B5D2E"], error: ["#FDE7E7", "#8F1D1D"], info: ["#FFF1D6", "#6B4100"] }[kind];
  return (
    <div role={kind === "error" ? "alert" : "status"} className="rounded-lg px-3 py-2" style={{ background: colors[0], color: colors[1] }}>
      {children}
    </div>
  );
}

export const inputClass = "min-h-11 w-full rounded-lg border border-[#C5CBD6] bg-white px-3 font-normal";
export const labelClass = "flex flex-col gap-1 font-semibold";

/** Stage tabs of a tender, like the step bar of the UI draft. */
export function StageTabs({
  theme,
  items,
}: {
  theme: Theme;
  items: { key: string; code: string; label: string; state: string; href: string; selected: boolean; status: "DRAFT" | "OPEN" | "CLOSED"; current: boolean }[];
}) {
  const main = THEME_COLOR[theme].main;
  return (
    <nav aria-label="Stages" className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {items.map((s, i) => {
        const circleBg = s.status === "CLOSED" ? "#0B5D2E" : s.status === "OPEN" ? main : "#ECEEF2";
        const circleFg = s.status === "DRAFT" ? "#3F4856" : "#fff";
        return (
          <Link
            key={s.key}
            href={s.href}
            aria-current={s.selected ? "page" : undefined}
            className="rounded-xl bg-white p-4"
            style={{ border: s.selected ? `2px solid ${main}` : "1px solid #DDE1E8" }}
          >
            <div className="flex items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold" style={{ background: circleBg, color: circleFg }}>
                {i + 1}
              </span>
              <strong>{s.code}</strong>
              <span className="text-[#566074]">{s.label}</span>
              {s.current && <Pill kind="active">current</Pill>}
            </div>
            <div className="mt-2 text-sm text-[#566074]">{s.state}</div>
          </Link>
        );
      })}
    </nav>
  );
}

export const RESULT_PILL: Record<string, { kind: PillKind; label: string }> = {
  MET: { kind: "done", label: "Met" },
  PARTIAL: { kind: "warn", label: "Partial" },
  NOT_MET: { kind: "bad", label: "Not met" },
  UNCLEAR: { kind: "idle", label: "Unclear" },
};
