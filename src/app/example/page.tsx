// EXAMPLE – replace on the day. Proves both building blocks work end to end (streaming + structured output).
import Link from "next/link";
import { Example } from "./example";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-2xl space-y-6 p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Tender in the Pocket</h1>
        <Link href="/protokoll" className="text-sm underline">
          Claude calls and costs
        </Link>
      </div>
      <Example />
      <p className="text-xs opacity-60">
        Your input is sent to Anthropic&apos;s Claude API for processing and logged on this server (see /protokoll).
      </p>
    </main>
  );
}
