import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { isLineLoginConfigured, LINE_STATE_COOKIE_NAME } from "@/lib/auth/session";

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;

  if (!isLineLoginConfigured()) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent("ยังไม่ได้ตั้งค่า LINE_CHANNEL_ID และ LINE_CHANNEL_SECRET")}`
    );
  }

  const state = randomBytes(16).toString("hex");
  const redirectUri = `${origin}/api/auth/line/callback`;

  const authUrl = new URL("https://access.line.me/oauth2/v2.1/authorize");
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("client_id", process.env.LINE_CHANNEL_ID!);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("scope", "openid profile");

  const res = NextResponse.redirect(authUrl.toString());
  res.cookies.set(LINE_STATE_COOKIE_NAME, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });
  return res;
}
