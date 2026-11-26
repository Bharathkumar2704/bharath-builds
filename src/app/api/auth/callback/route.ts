import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, STATE_COOKIE, createSession, sessionCookieOptions } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const fail = (error: string) => {
    const res = NextResponse.redirect(new URL(`/login?error=${error}`, req.url));
    res.cookies.delete(STATE_COOKIE);
    return res;
  };
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  if (!code || !state || state !== req.cookies.get(STATE_COOKIE)?.value) return fail("state");

  try {
    const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: process.env.GITHUB_OAUTH_CLIENT_ID,
        client_secret: process.env.GITHUB_OAUTH_CLIENT_SECRET,
        code,
        redirect_uri: new URL("/api/auth/callback", req.url).toString(),
      }),
    });
    const tokenJson = await tokenRes.json();
    if (!tokenJson.access_token) return fail("oauth");

    const userRes = await fetch("https://api.github.com/user", {
      headers: { Authorization: `Bearer ${tokenJson.access_token}`, Accept: "application/vnd.github+json" },
    });
    const user = await userRes.json();
    const admin = (process.env.ADMIN_GITHUB_LOGIN || "").toLowerCase();
    if (!user?.login || user.login.toLowerCase() !== admin) return fail("not_owner");

    const res = NextResponse.redirect(new URL("/studio", req.url));
    res.cookies.set(SESSION_COOKIE, await createSession(user.login), sessionCookieOptions);
    res.cookies.delete(STATE_COOKIE);
    return res;
  } catch {
    return fail("oauth");
  }
}
