import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Tells the page whether to show owner-only buttons (Upload, Edit). The APIs check again on their own. */
export async function GET(req: NextRequest) {
  const user = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  return NextResponse.json({ owner: Boolean(user) }, { headers: { "Cache-Control": "no-store" } });
}
