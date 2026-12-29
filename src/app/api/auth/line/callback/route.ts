import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  attachSessionCookie,
  getCurrentSession,
  LINE_INTENT_COOKIE_NAME,
  LINE_NEXT_COOKIE_NAME,
  LINE_STATE_COOKIE_NAME,
  sanitizeNextPath,
} from "@/lib/auth/session";
import { pickUniqueInitialDisplayName } from "@/lib/auth/unique-name";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { logAuditEvent } from "@/lib/audit";

function clearLineCookies(res: NextResponse) {
  for (const name of [
    LINE_STATE_COOKIE_NAME,
    LINE_NEXT_COOKIE_NAME,
    LINE_INTENT_COOKIE_NAME,
  ]) {
    res.cookies.set(name, "", {
      httpOnly: true,
      path: "/",
      maxAge: 0,
    });
  }
}

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const storedState = req.cookies.get(LINE_STATE_COOKIE_NAME)?.value;
  const intent = req.cookies.get(LINE_INTENT_COOKIE_NAME)?.value === "link" ? "link" : "login";
  const nextPath = sanitizeNextPath(req.cookies.get(LINE_NEXT_COOKIE_NAME)?.value);

  const failRedirect = (message: string) => {
    const target = intent === "link" ? "/dashboard/settings" : "/login";
    const key = intent === "link" ? "linkError" : "error";
    const res = NextResponse.redirect(`${origin}${target}?${key}=${encodeURIComponent(message)}`);
    clearLineCookies(res);
    return res;
  };

  if (!code || !state || !storedState || state !== storedState) {
    return failRedirect("การยืนยันตัวตนกับ LINE ไม่ถูกต้องหรือหมดอายุ กรุณาลองใหม่");
  }

  const channelId = process.env.LINE_CHANNEL_ID?.trim();
  const channelSecret = process.env.LINE_CHANNEL_SECRET?.trim();
  if (!channelId || !channelSecret) {
    return failRedirect("ยังไม่ได้ตั้งค่า LINE Login Channel");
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
      const errBody = await tokenRes.text().catch(() => "");
      console.error("LINE token exchange failed:", {
        status: tokenRes.status,
        redirectUri: `${origin}/api/auth/line/callback`,
        body: errBody.slice(0, 500),
      });
      if (errBody.includes("invalid_grant")) {
        return failRedirect("ลิงก์ยืนยันตัวตน LINE หมดอายุหรือถูกใช้ไปแล้ว กรุณากดเข้าสู่ระบบใหม่อีกครั้ง");
      }
      throw new Error(`LINE token exchange failed (${tokenRes.status}): ${errBody.slice(0, 200)}`);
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

    const admin = createSupabaseAdminClient();

    // 3A. ACCOUNT LINKING FLOW (from /dashboard/settings)
    if (intent === "link") {
      const session = await getCurrentSession();
      if (!session) {
        return failRedirect("เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง");
      }
      if (!admin || session.userId.startsWith("line:") || session.userId.startsWith("google:")) {
        return failRedirect("ไม่สามารถเชื่อมต่อฐานข้อมูลได้ กรุณาลองใหม่");
      }

      const { data: conflict } = await admin
        .from("profiles")
        .select("id")
        .eq("line_user_id", lineProfile.userId)
        .maybeSingle();

      if (conflict && conflict.id !== session.userId) {
        return failRedirect("บัญชี LINE นี้ถูกเชื่อมต่อกับร้านอื่นอยู่แล้ว");
      }

      const { error: updateErr } = await admin
        .from("profiles")
        .update({ line_user_id: lineProfile.userId })
        .eq("id", session.userId);

      if (updateErr) {
        return failRedirect("เชื่อมบัญชี LINE ไม่สำเร็จ กรุณาลองใหม่");
      }

      const res = NextResponse.redirect(`${origin}/dashboard/settings?linked=line`);
      clearLineCookies(res);
      attachSessionCookie(res, {
        ...session,
        lineUserId: lineProfile.userId,
        avatarUrl: session.avatarUrl || lineProfile.pictureUrl,
      });
      return res;
    }

    // 3B. NORMAL LINE LOGIN FLOW
    let appUserId = `line:${lineProfile.userId}`;
    let displayName = lineProfile.displayName;
    let avatarUrl: string | undefined = lineProfile.pictureUrl;
    let shopSlug = `line-${lineProfile.userId.slice(-8).toLowerCase()}`;
    let kycStatus: "unverified" | "pending" | "verified" | "rejected" = "unverified";
    let linkedGoogleSub: string | undefined;
    let linkedGoogleEmail: string | undefined;

    if (admin) {
      const existingRes = await admin
        .from("profiles")
        .select("id, display_name, shop_slug, kyc_status, google_sub, google_email, avatar_url")
        .eq("line_user_id", lineProfile.userId)
        .maybeSingle();

      const existingProfile =
        !existingRes.error && existingRes.data
          ? existingRes.data
          : (
              await admin
                .from("profiles")
                .select("id, display_name, shop_slug, kyc_status")
                .eq("line_user_id", lineProfile.userId)
                .maybeSingle()
            ).data;

      if (existingProfile) {
        appUserId = existingProfile.id;
        // Preserve seller's custom store name & custom/initial avatar — never overwrite on returning login!
        displayName = existingProfile.display_name || lineProfile.displayName;
        shopSlug = existingProfile.shop_slug || shopSlug;
        kycStatus =
          (existingProfile.kyc_status as "unverified" | "pending" | "verified" | "rejected") ??
          "unverified";
        if ("google_sub" in existingProfile && existingProfile.google_sub) {
          linkedGoogleSub = String(existingProfile.google_sub);
        }
        if ("google_email" in existingProfile && existingProfile.google_email) {
          linkedGoogleEmail = String(existingProfile.google_email);
        }
        if ("avatar_url" in existingProfile) {
          if (existingProfile.avatar_url) {
            avatarUrl = String(existingProfile.avatar_url);
          } else if (lineProfile.pictureUrl) {
            await admin
              .from("profiles")
              .update({ avatar_url: lineProfile.pictureUrl })
              .eq("id", existingProfile.id);
          }
        }
      } else {
        const uniqueName = await pickUniqueInitialDisplayName(
          admin,
          lineProfile.displayName,
          lineProfile.userId
        );
        const syntheticEmail = `line_${lineProfile.userId.toLowerCase()}@line.siamxo.local`;
        const { data: created, error: cErr } = await admin.auth.admin.createUser({
          email: syntheticEmail,
          password: randomBytes(24).toString("hex"),
          email_confirm: true,
          user_metadata: {
            display_name: uniqueName,
            line_user_id: lineProfile.userId,
            avatar_url: lineProfile.pictureUrl,
          },
        });

        if (!cErr && created.user) {
          appUserId = created.user.id;
          displayName = uniqueName;
          const fullInsert = await admin.from("profiles").upsert({
            id: created.user.id,
            line_user_id: lineProfile.userId,
            display_name: uniqueName,
            shop_slug: shopSlug,
            avatar_url: lineProfile.pictureUrl || null,
            kyc_status: "unverified",
          });
          if (fullInsert.error && fullInsert.error.message.includes("column")) {
            await admin.from("profiles").upsert({
              id: created.user.id,
              line_user_id: lineProfile.userId,
              display_name: uniqueName,
              shop_slug: shopSlug,
              kyc_status: "unverified",
            });
          }
        }
      }
    }

    const res = NextResponse.redirect(`${origin}${nextPath}`);
    clearLineCookies(res);
    void logAuditEvent(req, {
      actorId: appUserId,
      eventType: "login_line",
      targetType: "profile",
      targetId: appUserId,
    });
    attachSessionCookie(res, {
      userId: appUserId,
      displayName,
      provider: "line",
      lineUserId: lineProfile.userId,
      googleSub: linkedGoogleSub,
      email: linkedGoogleEmail,
      emailVerified: linkedGoogleEmail ? true : undefined,
      avatarUrl,
      shopSlug,
      kycStatus,
    });
    return res;
  } catch (err) {
    console.error("LINE callback error:", err);
    return failRedirect("เข้าสู่ระบบด้วย LINE ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
  }
}
