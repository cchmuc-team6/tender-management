import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Basic Auth in front of every page and API route, so bots cannot trigger paid Claude calls.
 * Without BASIC_AUTH_USER/BASIC_AUTH_PASSWORD it stays open in development and refuses all requests in production.
 */
export function proxy(request: NextRequest) {
  const user = process.env.BASIC_AUTH_USER;
  const password = process.env.BASIC_AUTH_PASSWORD;

  if (!user || !password) {
    if (process.env.NODE_ENV !== "production") return NextResponse.next();
    console.error("[proxy] BASIC_AUTH_USER/BASIC_AUTH_PASSWORD not set, refusing request");
    return new NextResponse("Access not configured", { status: 503 });
  }

  if (equal(request.headers.get("authorization") ?? "", `Basic ${btoa(`${user}:${password}`)}`)) {
    return NextResponse.next();
  }
  const realm = (process.env.APP_NAME ?? "Prototype").replace(/"/g, "");
  return new NextResponse("Login required", {
    status: 401,
    headers: { "WWW-Authenticate": `Basic realm="${realm}", charset="UTF-8"` },
  });
}

function equal(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
