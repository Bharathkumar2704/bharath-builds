// Edge-safe session helpers (used by middleware and API routes).
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "studio_session";
export const STATE_COOKIE = "studio_oauth_state";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function secretKey() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) return null;
  return new TextEncoder().encode(s);
}

/** Local development without a GitHub OAuth app: the Studio opens without login. Never active in production. */
export function devBypass() {
  return process.env.NODE_ENV === "development" && !process.env.GITHUB_OAUTH_CLIENT_ID;
}

export function authConfigured() {
  return Boolean(process.env.GITHUB_OAUTH_CLIENT_ID && process.env.GITHUB_OAUTH_CLIENT_SECRET && process.env.ADMIN_GITHUB_LOGIN && secretKey());
}

export async function createSession(login: string) {
  const key = secretKey();
  if (!key) throw new Error("AUTH_SECRET is missing or too short");
  return new SignJWT({ login })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(key);
}

export async function verifySession(token: string | undefined): Promise<string | null> {
  if (devBypass()) return "local-dev";
  const key = secretKey();
  if (!token || !key) return null;
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
    const login = String(payload.login || "");
    const admin = (process.env.ADMIN_GITHUB_LOGIN || "").toLowerCase();
    return admin && login.toLowerCase() === admin ? login : null;
  } catch {
    return null;
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: MAX_AGE,
};
