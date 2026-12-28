import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  attachSessionCookie,
  getCurrentSession,
  GOOGLE_INTENT_COOKIE_NAME,
  GOOGLE_NEXT_COOKIE_NAME,
  GOOGLE_STATE_COOKIE_NAME,
  sanitizeNextPath,
} from "@/lib/auth/session";
import { pickUniqueInitialDisplayName } from "@/lib/auth/unique-name";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { logAuditEvent } from "@/lib/audit";

function clearGoogleCookies(res: NextResponse) {
  for (const name of [
    GOOGLE_STATE_COOKIE_NAME,
    GOOGLE_NEXT_COOKIE_NAME,
    GOOGLE_INTENT_COOKIE_NAME,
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
  const storedState = req.cookies.get(GOOGLE_STATE_COOKIE_NAME)?.value;
  const intent = req.cookies.get(GOOGLE_INTENT_COOKIE_NAME)?.value === "link" ? "link" : "login";
  const nextPath = sanitizeNextPath(req.cookies.get(GOOGLE_NEXT_COOKIE_NAME)?.value);

  const failRedirect = (message: string) => {
    const target = intent === "link" ? "/dashboard/settings" : "/login";
    const key = intent === "link" ? "linkError" : "error";
    const res = NextResponse.redirect(`${origin}${target}?${key}=${encodeURIComponent(message)}`);
    clearGoogleCookies(res);
    return res;
  };

  if (!code || !state || !storedState || state !== storedState) {
    return failRedirect("การยืนยันตัวตนกับ Google ไม่ถูกต้องหรือหมดอายุ กรุณาลองใหม่");
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return failRedirect("ยังไม่ได้ตั้งค่า Google OAuth");
  }

  try {
    // 1. Exchange code for Google access token
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: `${origin}/api/auth/google/callback`,
        client_id: clientId,
        client_secret: clientSecret,
      }),
    });

    if (!tokenRes.ok) {
      throw new Error(`Google token exchange failed (${tokenRes.status})`);
    }
    const tokenData = (await tokenRes.json()) as { access_token: string };

    // 2. Fetch verified Google OIDC profile
    const profileRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (!profileRes.ok) {
      throw new Error(`Google userinfo fetch failed (${profileRes.status})`);
    }
    const googleProfile = (await profileRes.json()) as {
      sub: string;
      email?: string;
      email_verified?: boolean;
      name?: string;
      picture?: string;
    };

    const normalizedEmail = googleProfile.email?.trim().toLowerCase();
    if (!googleProfile.sub || !normalizedEmail || !googleProfile.email_verified) {
      return failRedirect("บัญชี Google นี้ยังไม่ได้ยืนยันอีเมล");
    }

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
        .eq("google_sub", googleProfile.sub)
        .maybeSingle();

      if (conflict && conflict.id !== session.userId) {
        return failRedirect("บัญชี Google นี้ถูกเชื่อมต่อกับร้านอื่นอยู่แล้ว");
      }

      const { error: updateErr } = await admin
        .from("profiles")
        .update({
          google_sub: googleProfile.sub,
          google_email: normalizedEmail,
        })
        .eq("id", session.userId);

      if (updateErr) {
        if (updateErr.message.includes("column")) {
          return failRedirect("กรุณารันไฟล์ SQL 004_google_link_and_unique_shop.sql ใน Supabase ก่อน");
        }
        return failRedirect("เชื่อมบัญชี Google ไม่สำเร็จ กรุณาลองใหม่");
      }

      const res = NextResponse.redirect(`${origin}/dashboard/settings?linked=google`);
      clearGoogleCookies(res);
      attachSessionCookie(res, {
        ...session,
        googleSub: googleProfile.sub,
        email: normalizedEmail,
        emailVerified: true,
      });
      return res;
    }

    // 3B. NORMAL GOOGLE LOGIN FLOW
    const rawName = googleProfile.name?.trim() || normalizedEmail.split("@")[0];
    let appUserId = `google:${googleProfile.sub}`;
    let displayName = rawName;
    let avatarUrl: string | undefined = googleProfile.picture;
    let shopSlug = `g-${googleProfile.sub.slice(-8).toLowerCase()}`;
    let kycStatus: "unverified" | "pending" | "verified" | "rejected" = "unverified";
    let linkedLineUserId: string | undefined;

    if (admin) {
      // Try finding by google_sub first (supports accounts originally created via LINE and later linked!)
      const existingFullRes = await admin
        .from("profiles")
        .select("id, display_name, shop_slug, kyc_status, line_user_id, google_email, avatar_url")
        .eq("google_sub", googleProfile.sub)
        .maybeSingle();

      const existingRes =
        existingFullRes.error && existingFullRes.error.message.includes("avatar_url")
          ? await admin
              .from("profiles")
              .select("id, display_name, shop_slug, kyc_status, line_user_id, google_email")
              .eq("google_sub", googleProfile.sub)
              .maybeSingle()
          : existingFullRes;

      if (existingRes.error && existingRes.error.message.includes("column")) {
        return failRedirect("กรุณารันไฟล์ SQL 004_google_link_and_unique_shop.sql ใน Supabase ก่อน");
      }

      const existingProfile = existingRes.data;
      if (existingProfile) {
        appUserId = existingProfile.id;
        displayName = existingProfile.display_name || rawName;
        shopSlug = existingProfile.shop_slug || shopSlug;
        kycStatus =
          (existingProfile.kyc_status as "unverified" | "pending" | "verified" | "rejected") ??
          "unverified";
        linkedLineUserId = existingProfile.line_user_id || undefined;
        // Priority: custom/stored avatar_url always wins over OAuth picture
        if ("avatar_url" in existingProfile) {
          if (existingProfile.avatar_url) {
            avatarUrl = String(existingProfile.avatar_url);
          } else if (googleProfile.picture) {
            await admin
              .from("profiles")
              .update({ avatar_url: googleProfile.picture })
              .eq("id", existingProfile.id);
          }
        }
        // Keep email fresh if user changed primary Gmail address, never overwrite custom store name
        if (existingProfile.google_email !== normalizedEmail) {
          await admin
            .from("profiles")
            .update({ google_email: normalizedEmail })
            .eq("id", existingProfile.id);
        }
      } else {
        // Check if a Supabase auth user already owns this email (e.g. legacy signup)
        const uniqueName = await pickUniqueInitialDisplayName(admin, rawName, googleProfile.sub);
        const { data: created, error: cErr } = await admin.auth.admin.createUser({
          email: normalizedEmail,
          password: randomBytes(24).toString("hex"),
          email_confirm: true,
          user_metadata: {
            display_name: uniqueName,
            google_sub: googleProfile.sub,
            avatar_url: googleProfile.picture,
          },
        });

        if (!cErr && created.user) {
          appUserId = created.user.id;
          displayName = uniqueName;
          shopSlug = `shop-${created.user.id.slice(0, 8)}`;
          const fullInsert = await admin.from("profiles").upsert({
            id: created.user.id,
            display_name: uniqueName,
            shop_slug: shopSlug,
            google_sub: googleProfile.sub,
            google_email: normalizedEmail,
            avatar_url: googleProfile.picture || null,
            kyc_status: "unverified",
          });
          if (fullInsert.error && fullInsert.error.message.includes("column")) {
            await admin.from("profiles").upsert({
              id: created.user.id,
              display_name: uniqueName,
              shop_slug: shopSlug,
              google_sub: googleProfile.sub,
              google_email: normalizedEmail,
              kyc_status: "unverified",
            });
          }
        } else {
          // If email already existed in auth.users without google_sub, look up its profile cleanly
          const { data: listData } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
          const matched = listData?.users?.find(
            (u) => u.email?.toLowerCase() === normalizedEmail
          );
          if (matched) {
            appUserId = matched.id;
            const matchedFull = await admin
              .from("profiles")
              .select("id, display_name, shop_slug, kyc_status, line_user_id, avatar_url")
              .eq("id", matched.id)
              .maybeSingle();
            const matchedProfile =
              !matchedFull.error && matchedFull.data
                ? matchedFull.data
                : (
                    await admin
                      .from("profiles")
                      .select("id, display_name, shop_slug, kyc_status, line_user_id")
                      .eq("id", matched.id)
                      .maybeSingle()
                  ).data;
            if (matchedProfile) {
              displayName = matchedProfile.display_name || rawName;
              shopSlug = matchedProfile.shop_slug || `shop-${matched.id.slice(0, 8)}`;
              kycStatus =
                (matchedProfile.kyc_status as "unverified" | "pending" | "verified" | "rejected") ??
                "unverified";
              linkedLineUserId = matchedProfile.line_user_id || undefined;
              if ("avatar_url" in matchedProfile && matchedProfile.avatar_url) {
                avatarUrl = String(matchedProfile.avatar_url);
              }
              await admin
                .from("profiles")
                .update({
                  google_sub: googleProfile.sub,
                  google_email: normalizedEmail,
                })
                .eq("id", matched.id);
            } else {
              displayName = uniqueName;
              shopSlug = `shop-${matched.id.slice(0, 8)}`;
              await admin.from("profiles").upsert({
                id: matched.id,
                display_name: uniqueName,
                shop_slug: shopSlug,
                google_sub: googleProfile.sub,
                google_email: normalizedEmail,
                kyc_status: "unverified",
              });
            }
          } else {
            throw new Error(cErr?.message || "Could not create Google user");
          }
        }
      }
    }

    const res = NextResponse.redirect(`${origin}${nextPath}`);
    clearGoogleCookies(res);
    void logAuditEvent(req, {
      actorId: appUserId,
      eventType: "login_google",
      targetType: "profile",
      targetId: appUserId,
      meta: { email: normalizedEmail },
    });
    attachSessionCookie(res, {
      userId: appUserId,
      displayName,
      provider: "google",
      googleSub: googleProfile.sub,
      lineUserId: linkedLineUserId,
      email: normalizedEmail,
      emailVerified: true,
      avatarUrl,
      shopSlug,
      kycStatus,
    });
    return res;
  } catch (err) {
    console.error("Google callback error:", err);
    return failRedirect("เข้าสู่ระบบด้วย Google ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
  }
}
