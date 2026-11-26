import { NextResponse, type NextRequest } from "next/server";
import { STATE_COOKIE, authConfigured } from "@/lib/auth";

export async function GET(req: NextRequest) {
  if (!authConfigured()) {
    return NextResponse.redirect(new URL("/login?error=not_configured", req.url));
  }
  const state = crypto.randomUUID();
  const params = new URLSearchParams({
    client_id: process.env.GITHUB_OAUTH_CLIENT_ID!,
    redirect_uri: new URL("/api/auth/callback", req.url).toString(),
    scope: "read:user",
    state,
    allow_signup: "false",
  });
  const res = NextResponse.redirect(`https://github.com/login/oauth/authorize?${params}`);
  res.cookies.set(STATE_COOKIE, state, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 600 });
  return res;
}
