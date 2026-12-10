import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";

export const instant = false;

export default async function Layout({ children }: LayoutProps<"/vendor">) {
  const user = await requireUser("VENDOR");
  const nav = [
    { label: "My tenders", href: "/vendor" },
    { label: "Document library", href: "/vendor/library" },
  ];
  return (
    <AppShell theme="vendor" nav={nav} user={{ name: user.name, sub: user.org_name }}>
      {children}
    </AppShell>
  );
}
