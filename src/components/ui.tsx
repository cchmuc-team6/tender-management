import Link from "next/link";
import type { ReactNode } from "react";
import type { Pill as PillData, PillKind, Role, Step } from "@/lib/demo-data";

/** Brand colour per role, as in the UI draft: blue for the tender owner, teal for vendors. */
export const ROLE_COLOR: Record<Role, { main: string; soft: string; text: string }> = {
  owner: { main: "#1F3A93", soft: "#E9EDFB", text: "#1F3A93" },
  vendor: { main: "#0B6B63", soft: "#E2F3F1", text: "#0B5A53" },
};

const PILL_COLORS: Record<PillKind, [string, string]> = {
  idle: ["#ECEEF2", "#3F4856"],
  done: ["#E3F4EA", "#0B5D2E"],
  active: ["#E4EBFF", "#1D3FA8"],
  warn: ["#FFF1D6", "#6B4100"],
  bad: ["#FDE7E7", "#8F1D1D"],
};

export function Pill({ pill }: { pill: PillData }) {
  const [bg, fg] = PILL_COLORS[pill.kind];
  return (
    <span
      className="inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold"
      style={{ background: bg, color: fg }}
    >
      {pill.label}
    </span>
  );
}

export function Logo({ role, size = 28 }: { role: Role; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      <rect width="28" height="28" rx="7" fill={ROLE_COLOR[role].main} />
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

/** Primary action; a link when href is given, otherwise a button without effect (prototype). */
export function PrimaryButton({ role, href, children }: { role: Role; href?: string; children: ReactNode }) {
  const className = "inline-flex min-h-11 items-center justify-center rounded-lg px-4 font-semibold text-white";
  const style = { background: ROLE_COLOR[role].main };
  return href ? (
    <Link href={href} className={className} style={style}>
      {children}
    </Link>
  ) : (
    <button type="button" className={className} style={style}>
      {children}
    </button>
  );
}

export function SecondaryButton({ role, href, children }: { role: Role; href?: string; children: ReactNode }) {
  const className =
    "inline-flex min-h-11 items-center justify-center rounded-lg border border-[#C5CBD6] bg-white px-4 font-semibold";
  const style = { color: ROLE_COLOR[role].text };
  return href ? (
    <Link href={href} className={className} style={style}>
      {children}
    </Link>
  ) : (
    <button type="button" className={className} style={style}>
      {children}
    </button>
  );
}

export function StepBar({ steps, role }: { steps: Step[]; role: Role }) {
  const main = ROLE_COLOR[role].main;
  return (
    <section aria-label="Workflow" className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {steps.map((s) => {
        const circleBg = s.status === "done" ? "#0B5D2E" : s.status === "active" ? main : "#ECEEF2";
        const circleFg = s.status === "idle" ? "#3F4856" : "#fff";
        return (
          <div
            key={s.code}
            className="rounded-xl bg-white p-4"
            style={{ border: s.status === "active" ? `2px solid ${main}` : "1px solid #DDE1E8" }}
          >
            <div className="flex items-center gap-2">
              <span
                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold"
                style={{ background: circleBg, color: circleFg }}
              >
                {s.n}
              </span>
              <strong>{s.code}</strong>
              <span className="text-[#566074]">{s.name}</span>
            </div>
            <div className="mt-2 text-sm text-[#566074]">{s.state}</div>
          </div>
        );
      })}
    </section>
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

type Member = { name: string; role: string; access: string; status: PillData };

/** Team and roles page, same layout for both sides. */
export function TeamView({
  role,
  title,
  intro,
  members,
  roles,
}: {
  role: Role;
  title: string;
  intro: string;
  members: Member[];
  roles: { name: string; text: string }[];
}) {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{title}</h1>
          <Muted>{intro}</Muted>
        </div>
        <PrimaryButton role={role}>Invite member</PrimaryButton>
      </div>
      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[640px] text-left">
          <thead className="bg-[#F8F9FB] text-xs uppercase tracking-wide text-[#566074]">
            <tr>
              <th className="p-3">Member</th>
              <th className="p-3">Role</th>
              <th className="p-3">Access</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.name} className="border-t border-[#ECEEF2]">
                <td className="p-3 font-semibold">{m.name}</td>
                <td className="p-3">{m.role}</td>
                <td className="p-3 text-[#566074]">{m.access}</td>
                <td className="p-3">
                  <Pill pill={m.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Card>
        <H2>Roles</H2>
        <ul className="mt-3 grid gap-3 md:grid-cols-2">
          {roles.map((r) => (
            <li key={r.name} className="rounded-lg bg-[#F8F9FB] p-3">
              <strong>{r.name}</strong>
              <br />
              <span className="text-[#566074]">{r.text}</span>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
