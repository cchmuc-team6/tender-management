import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

// Read env (mock badge) at request time, not at build time.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tender Portal",
  description: "Simple, fast tender management for all players.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const mock = process.env.MOCK_CLAUDE === "1";
  return (
    <html lang="en">
      <body>
        <header className="topbar">
          <Link href="/" className="brand">
            <span className="logo">T</span> Tender Portal
          </Link>
          <nav>
            <Link href="/">New tender</Link>
            <Link href="/tenders">Published</Link>
          </nav>
          {mock && <span className="mock">Mock mode: Claude is not called</span>}
        </header>
        <main>{children}</main>
        <footer className="privacy">
          <strong>Where your data goes:</strong> uploaded documents are sent once to the Claude API (Anthropic) for analysis and are
          not stored. The drafted tender and vendor invitations are stored in a SQLite database on this server only.
        </footer>
      </body>
    </html>
  );
}
