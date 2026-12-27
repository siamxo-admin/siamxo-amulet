import { NextRequest, NextResponse } from "next/server";
import { attachSessionCookie } from "@/lib/auth/session";
import {
  createSupabaseAdminClient,
  createSupabasePublicClient,
} from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const mode = body.mode === "signup" ? "signup" : "login";
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  const displayName = String(body.displayName ?? "").trim();

  if (!email || !password || password.length < 6) {
    return NextResponse.json(
      { error: "กรุณากรอกอีเมลและรหัสผ่านอย่างน้อย 6 ตัวอักษร" },
      { status: 400 }
    );
  }

  const publicClient = createSupabasePublicClient();
  const adminClient = createSupabaseAdminClient();

  if (!publicClient || !adminClient) {
    return NextResponse.json(
      { error: "ยังไม่ได้ตั้งค่า Supabase ใน Environment Variables" },
      { status: 503 }
    );
  }

  try {
    if (mode === "signup") {
      const nameToUse = displayName || email.split("@")[0];
      const { data, error } = await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { display_name: nameToUse },
      });

      if (error || !data.user) {
        return NextResponse.json(
          { error: error?.message || "สมัครสมาชิกไม่สำเร็จ" },
          { status: 400 }
        );
      }

      const shopSlug = `shop-${data.user.id.slice(0, 8)}`;
      await adminClient.from("profiles").upsert({
        id: data.user.id,
        shop_slug: shopSlug,
        display_name: nameToUse,
        kyc_status: "unverified",
      });

      const res = NextResponse.json({
        ok: true,
        user: {
          userId: data.user.id,
          displayName: nameToUse,
          provider: "email",
          email,
          shopSlug,
          kycStatus: "unverified",
        },
      });
      attachSessionCookie(res, {
        userId: data.user.id,
        displayName: nameToUse,
        provider: "email",
        email,
        shopSlug,
        kycStatus: "unverified",
      });
      return res;
    }

    // Login mode
    const { data, error } = await publicClient.auth.signInWithPassword({
      email,
      password,
    });
    if (error || !data.user) {
      return NextResponse.json(
        { error: "อีเมลหรือรหัสผ่านไม่ถูกต้อง" },
        { status: 401 }
      );
    }

    const { data: profile } = await adminClient
      .from("profiles")
      .select("display_name, shop_slug, kyc_status")
      .eq("id", data.user.id)
      .maybeSingle();

    const finalName =
      profile?.display_name ||
      String(data.user.user_metadata?.display_name ?? email.split("@")[0]);
    const finalSlug = profile?.shop_slug || `shop-${data.user.id.slice(0, 8)}`;
    const kycStatus = (profile?.kyc_status as "unverified" | "pending" | "verified" | "rejected") ?? "unverified";

    const res = NextResponse.json({
      ok: true,
      user: {
        userId: data.user.id,
        displayName: finalName,
        provider: "email",
        email,
        shopSlug: finalSlug,
        kycStatus,
      },
    });
    attachSessionCookie(res, {
      userId: data.user.id,
      displayName: finalName,
      provider: "email",
      email,
      shopSlug: finalSlug,
      kycStatus,
    });
    return res;
  } catch (err) {
    console.error("Email auth error:", err);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการเข้าสู่ระบบ" },
      { status: 500 }
    );
  }
}
