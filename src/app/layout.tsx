import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tender in the Pocket",
  description: "Click-through prototype of the Tender in the Pocket tender management app",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
