import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  getCurrentSession,
  isLineLoginConfigured,
  LINE_INTENT_COOKIE_NAME,
  LINE_NEXT_COOKIE_NAME,
  LINE_STATE_COOKIE_NAME,
  sanitizeNextPath,
} from "@/lib/auth/session";

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const intent = req.nextUrl.searchParams.get("intent") === "link" ? "link" : "login";

  if (!isLineLoginConfigured()) {
    const back = intent === "link" ? "/dashboard/settings" : "/login";
    const key = intent === "link" ? "linkError" : "error";
    return NextResponse.redirect(
      `${origin}${back}?${key}=${encodeURIComponent("ยังไม่ได้ตั้งค่า LINE_CHANNEL_ID และ LINE_CHANNEL_SECRET")}`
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
  const redirectUri = `${origin}/api/auth/line/callback`;
  const nextPath = sanitizeNextPath(
    req.nextUrl.searchParams.get("next") ?? (intent === "link" ? "/dashboard/settings" : "/dashboard")
  );
  const botPrompt = (process.env.LINE_BOT_PROMPT || "normal").trim(); // "normal" or "aggressive"

  const authUrl = new URL("https://access.line.me/oauth2/v2.1/authorize");
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("client_id", process.env.LINE_CHANNEL_ID!.trim());
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("scope", "openid profile");
  // Prompts user to add linked LINE OA as a friend during login (requires Linked OA in LINE Developers Console)
  if (botPrompt === "normal" || botPrompt === "aggressive") {
    authUrl.searchParams.set("bot_prompt", botPrompt);
  }

  const res = NextResponse.redirect(authUrl.toString());
  const cookieOpts = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  };
  res.cookies.set(LINE_STATE_COOKIE_NAME, state, cookieOpts);
  res.cookies.set(LINE_NEXT_COOKIE_NAME, nextPath, cookieOpts);
  res.cookies.set(LINE_INTENT_COOKIE_NAME, intent, cookieOpts);
  return res;
}
