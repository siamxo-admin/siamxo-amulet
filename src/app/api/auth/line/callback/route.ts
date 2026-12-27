import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  attachSessionCookie,
  LINE_NEXT_COOKIE_NAME,
  LINE_STATE_COOKIE_NAME,
  sanitizeNextPath,
} from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const storedState = req.cookies.get(LINE_STATE_COOKIE_NAME)?.value;

  if (!code || !state || !storedState || state !== storedState) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent("การยืนยันตัวตนกับ LINE ไม่ถูกต้องหรือหมดอายุ กรุณาลองใหม่")}`
    );
  }

  const channelId = process.env.LINE_CHANNEL_ID;
  const channelSecret = process.env.LINE_CHANNEL_SECRET;
  if (!channelId || !channelSecret) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent("ยังไม่ได้ตั้งค่า LINE Login Channel")}`
    );
  }

  try {
    // 1. Exchange code for LINE access token
    const tokenRes = await fetch("https://api.line.me/oauth2/v2.1/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: `${origin}/api/auth/line/callback`,
        client_id: channelId,
        client_secret: channelSecret,
      }),
    });

    if (!tokenRes.ok) {
      throw new Error(`LINE token exchange failed (${tokenRes.status})`);
    }
    const tokenData = (await tokenRes.json()) as { access_token: string };

    // 2. Fetch verified LINE profile
    const profileRes = await fetch("https://api.line.me/v2/profile", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (!profileRes.ok) {
      throw new Error(`LINE profile fetch failed (${profileRes.status})`);
    }
    const lineProfile = (await profileRes.json()) as {
      userId: string;
      displayName: string;
      pictureUrl?: string;
    };

    let appUserId = `line:${lineProfile.userId}`;
    let shopSlug = `line-${lineProfile.userId.slice(-8).toLowerCase()}`;
    let kycStatus: "unverified" | "pending" | "verified" | "rejected" = "unverified";

    // 3. Sync user & profile into Supabase if configured
    const admin = createSupabaseAdminClient();
    if (admin) {
      const { data: existingProfile } = await admin
        .from("profiles")
        .select("id, shop_slug, kyc_status")
        .eq("line_user_id", lineProfile.userId)
        .maybeSingle();

      if (existingProfile) {
        appUserId = existingProfile.id;
        shopSlug = existingProfile.shop_slug || shopSlug;
        kycStatus =
          (existingProfile.kyc_status as "unverified" | "pending" | "verified" | "rejected") ??
          "unverified";
        await admin
          .from("profiles")
          .update({ display_name: lineProfile.displayName })
          .eq("id", existingProfile.id);
      } else {
        const syntheticEmail = `line_${lineProfile.userId.toLowerCase()}@line.siamxo.local`;
        const { data: created, error: cErr } = await admin.auth.admin.createUser({
          email: syntheticEmail,
          password: randomBytes(24).toString("hex"),
          email_confirm: true,
          user_metadata: {
            display_name: lineProfile.displayName,
            line_user_id: lineProfile.userId,
            avatar_url: lineProfile.pictureUrl,
          },
        });

        if (!cErr && created.user) {
          appUserId = created.user.id;
          await admin.from("profiles").upsert({
            id: created.user.id,
            line_user_id: lineProfile.userId,
            display_name: lineProfile.displayName,
            shop_slug: shopSlug,
            kyc_status: "unverified",
          });
        }
      }
    }

    const nextPath = sanitizeNextPath(req.cookies.get(LINE_NEXT_COOKIE_NAME)?.value);
    const res = NextResponse.redirect(`${origin}${nextPath}`);
    res.cookies.set(LINE_STATE_COOKIE_NAME, "", {
      httpOnly: true,
      path: "/",
      maxAge: 0,
    });
    res.cookies.set(LINE_NEXT_COOKIE_NAME, "", {
      httpOnly: true,
      path: "/",
      maxAge: 0,
    });
    attachSessionCookie(res, {
      userId: appUserId,
      displayName: lineProfile.displayName,
      provider: "line",
      lineUserId: lineProfile.userId,
      avatarUrl: lineProfile.pictureUrl,
      shopSlug,
      kycStatus,
    });
    return res;
  } catch (err) {
    console.error("LINE callback error:", err);
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent("เข้าสู่ระบบด้วย LINE ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง")}`
    );
  }
}
