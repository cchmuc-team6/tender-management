import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";

export const instant = false;

/** Tender owner and client share the tender views; the client reads only (assumption A1). */
export default async function Layout({ children }: LayoutProps<"/owner">) {
  const user = await requireUser("TENDER_OWNER", "CLIENT");
  const nav =
    user.role === "TENDER_OWNER"
      ? [
          { label: "Tenders", href: "/owner" },
          { label: "Vendors", href: "/owner/vendors" },
        ]
      : [{ label: "Tenders", href: "/owner" }];
  const sub = `${user.role === "TENDER_OWNER" ? "Tender Owner" : "Client (read only)"} · ${user.org_name}`;
  return (
    <AppShell theme="owner" nav={nav} user={{ name: user.name, sub }}>
      {children}
    </AppShell>
  );
}
