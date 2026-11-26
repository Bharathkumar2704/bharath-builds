import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";

/** Second check inside every Studio API route (the middleware is the first). */
export async function requireOwner(req: NextRequest): Promise<NextResponse | null> {
  const user = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  if (!user) return NextResponse.json({ error: "Sign in to use the Studio." }, { status: 401 });
  // Basic CSRF guard: state-changing requests must come from this site.
  if (req.method !== "GET") {
    const origin = req.headers.get("origin");
    if (origin && new URL(origin).host !== req.nextUrl.host) {
      return NextResponse.json({ error: "Cross-site request blocked." }, { status: 403 });
    }
  }
  return null;
}

export function jsonError(err: unknown, status = 500) {
  return NextResponse.json({ error: err instanceof Error ? err.message : String(err) }, { status });
}
