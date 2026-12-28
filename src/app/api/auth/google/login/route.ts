import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  getCurrentSession,
  GOOGLE_INTENT_COOKIE_NAME,
  GOOGLE_NEXT_COOKIE_NAME,
  GOOGLE_STATE_COOKIE_NAME,
  isGoogleLoginConfigured,
  sanitizeNextPath,
} from "@/lib/auth/session";

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const intent = req.nextUrl.searchParams.get("intent") === "link" ? "link" : "login";

  if (!isGoogleLoginConfigured()) {
    const back = intent === "link" ? "/dashboard/settings" : "/login";
    const param = intent === "link" ? "linkError" : "error";
    return NextResponse.redirect(
      `${origin}${back}?${param}=${encodeURIComponent("ยังไม่ได้ตั้งค่า GOOGLE_CLIENT_ID และ GOOGLE_CLIENT_SECRET")}`
    );
  }

  if (intent === "link") {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.redirect(
        `${origin}/login?next=${encodeURIComponent("/dashboard/settings")}`
      );
    }
  }

  const state = randomBytes(16).toString("hex");
  const redirectUri = `${origin}/api/auth/google/callback`;
  const nextPath = sanitizeNextPath(
    req.nextUrl.searchParams.get("next") ?? (intent === "link" ? "/dashboard/settings" : "/dashboard")
  );

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("client_id", process.env.GOOGLE_CLIENT_ID!);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("prompt", "select_account");

  const res = NextResponse.redirect(authUrl.toString());
  const cookieOpts = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  };
  res.cookies.set(GOOGLE_STATE_COOKIE_NAME, state, cookieOpts);
  res.cookies.set(GOOGLE_NEXT_COOKIE_NAME, nextPath, cookieOpts);
  res.cookies.set(GOOGLE_INTENT_COOKIE_NAME, intent, cookieOpts);
  return res;
}
