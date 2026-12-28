import { NextRequest, NextResponse } from "next/server";
import { isAdminSession } from "@/lib/auth/admin";
import { attachSessionCookie, getCurrentSession } from "@/lib/auth/session";
import { isDisplayNameTaken } from "@/lib/auth/unique-name";
import {
  getPlanLimits,
  resolveEffectivePlanTier,
  type PlanTier,
} from "@/lib/plans";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export interface SellerProfilePayload {
  displayName: string;
  bio: string;
  phonePublic: string;
  lineIdPublic: string;
  province: string;
  senderName: string;
  senderAddress: string;
  defaultGuarantee: string;
  avatarUrl: string | null;
  coverUrl: string | null;
  googleMapsUrl: string;
  planTier: PlanTier;
  planExpiresAt: string | null;
}

function isValidGoogleMapsUrl(raw: string): boolean {
  if (!raw) return true;
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" && u.protocol !== "http:") return false;
    const host = u.hostname.toLowerCase();
    return (
      host === "maps.app.goo.gl" ||
      host === "goo.gl" ||
      host === "maps.google.com" ||
      host === "maps.google.co.th" ||
      ((host === "www.google.com" || host === "google.com" || host === "www.google.co.th") &&
        u.pathname.startsWith("/maps"))
    );
  } catch {
    return false;
  }
}

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ profile: null }, { status: 200 });
  }

  const fallback: SellerProfilePayload = {
    displayName: session.displayName,
    bio: "",
    phonePublic: "",
    lineIdPublic: "",
    province: "กรุงเทพมหานคร",
    senderName: session.displayName,
    senderAddress: "",
    defaultGuarantee: "รับประกันแท้ 30 วัน",
    avatarUrl: session.avatarUrl || null,
    coverUrl: null,
    googleMapsUrl: "",
    planTier: "free",
    planExpiresAt: null,
  };

  const admin = createSupabaseAdminClient();
  if (!admin || session.userId.startsWith("line:") || session.userId.startsWith("google:")) {
    return NextResponse.json({ profile: fallback });
  }

  const fullRes = await admin
    .from("profiles")
    .select(
      "display_name, bio, phone_public, line_id_public, province, sender_name, sender_address, default_guarantee, avatar_url, cover_url, google_maps_url, plan_tier, plan_expires_at"
    )
    .eq("id", session.userId)
    .maybeSingle();

  if (!fullRes.error && fullRes.data) {
    const d = fullRes.data;
    const planExpiresAt = d.plan_expires_at ? String(d.plan_expires_at) : null;
    return NextResponse.json({
      profile: {
        displayName: d.display_name || session.displayName,
        bio: d.bio || "",
        phonePublic: d.phone_public || "",
        lineIdPublic: d.line_id_public || "",
        province: d.province || "กรุงเทพมหานคร",
        senderName: d.sender_name || d.display_name || session.displayName,
        senderAddress: d.sender_address || "",
        defaultGuarantee: d.default_guarantee || "รับประกันแท้ 30 วัน",
        avatarUrl: d.avatar_url || session.avatarUrl || null,
        coverUrl: d.cover_url || null,
        googleMapsUrl: d.google_maps_url || "",
        planTier: resolveEffectivePlanTier(d.plan_tier, planExpiresAt, isAdminSession(session)),
        planExpiresAt,
      } satisfies SellerProfilePayload,
    });
  }

  // Fallback if 003 or 005 migrations haven't been run yet
  const midRes = await admin
    .from("profiles")
    .select(
      "display_name, bio, phone_public, line_id_public, province, sender_name, sender_address, default_guarantee"
    )
    .eq("id", session.userId)
    .maybeSingle();

  if (!midRes.error && midRes.data) {
    const d = midRes.data;
    return NextResponse.json({
      profile: {
        ...fallback,
        displayName: d.display_name || session.displayName,
        bio: d.bio || "",
        phonePublic: d.phone_public || "",
        lineIdPublic: d.line_id_public || "",
        province: d.province || "กรุงเทพมหานคร",
        senderName: d.sender_name || d.display_name || session.displayName,
        senderAddress: d.sender_address || "",
        defaultGuarantee: d.default_guarantee || "รับประกันแท้ 30 วัน",
      },
      needsMigration: true,
    });
  }

  const baseRes = await admin
    .from("profiles")
    .select("display_name, bio, phone_public, line_id_public, province")
    .eq("id", session.userId)
    .maybeSingle();

  if (!baseRes.error && baseRes.data) {
    const d = baseRes.data;
    return NextResponse.json({
      profile: {
        ...fallback,
        displayName: d.display_name || session.displayName,
        bio: d.bio || "",
        phonePublic: d.phone_public || "",
        lineIdPublic: d.line_id_public || "",
        province: d.province || "กรุงเทพมหานคร",
      },
      needsMigration: true,
    });
  }

  return NextResponse.json({ profile: fallback });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบก่อน" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as Partial<SellerProfilePayload>;
  const displayName = String(body.displayName ?? session.displayName).trim().slice(0, 80);
  const bio = String(body.bio ?? "").trim().slice(0, 300);
  const phonePublic = String(body.phonePublic ?? "").trim().slice(0, 30);
  const lineIdPublic = String(body.lineIdPublic ?? "").trim().slice(0, 60);
  const province = String(body.province ?? "กรุงเทพมหานคร").trim().slice(0, 60);
  const senderName = String(body.senderName ?? "").trim().slice(0, 100);
  const senderAddress = String(body.senderAddress ?? "").trim().slice(0, 400);
  const defaultGuarantee = String(body.defaultGuarantee ?? "รับประกันแท้ 30 วัน")
    .trim()
    .slice(0, 120);
  const rawMapsUrl = String(body.googleMapsUrl ?? "").trim().slice(0, 500);

  if (rawMapsUrl && !isValidGoogleMapsUrl(rawMapsUrl)) {
    return NextResponse.json(
      {
        error:
          "กรุณาวางลิงก์จาก Google Maps เท่านั้น (เช่น https://maps.app.goo.gl/... หรือ https://www.google.com/maps/...)",
      },
      { status: 400 }
    );
  }

  if (!displayName || displayName.length < 2) {
    return NextResponse.json(
      { error: "กรุณาระบุชื่อร้านหรือชื่อที่แสดงอย่างน้อย 2 ตัวอักษร" },
      { status: 400 }
    );
  }

  const admin = createSupabaseAdminClient();
  let needsMigration = false;

  if (admin && !session.userId.startsWith("line:") && !session.userId.startsWith("google:")) {
    // Enforce unique store/display name (case-insensitive)
    const taken = await isDisplayNameTaken(admin, displayName, session.userId);
    if (taken) {
      return NextResponse.json(
        { error: "ชื่อร้านนี้มีผู้ใช้งานแล้ว กรุณาใช้ชื่ออื่น" },
        { status: 409 }
      );
    }

    const { data: tierRow } = await admin
      .from("profiles")
      .select("plan_tier, plan_expires_at")
      .eq("id", session.userId)
      .maybeSingle();
    const effectiveTier = resolveEffectivePlanTier(
      tierRow?.plan_tier,
      tierRow?.plan_expires_at ? String(tierRow.plan_expires_at) : null,
      isAdminSession(session)
    );
    const planLimits = getPlanLimits(effectiveTier, isAdminSession(session));

    if (rawMapsUrl && !planLimits.canUseGoogleMaps) {
      return NextResponse.json(
        { error: "ฟีเจอร์ปักหมุดแผนที่ Google Maps หน้าร้าน สำหรับสมาชิก Pro และ Premium ครับ" },
        { status: 403 }
      );
    }

    const updatePayload: Record<string, string | null> = {
      display_name: displayName,
      bio: bio || null,
      phone_public: phonePublic || null,
      line_id_public: lineIdPublic || null,
      province: province || null,
      sender_name: senderName || null,
      sender_address: senderAddress || null,
      default_guarantee: defaultGuarantee || null,
    };
    if (planLimits.canUseGoogleMaps) {
      updatePayload.google_maps_url = rawMapsUrl || null;
    }

    const fullUpdate = await admin
      .from("profiles")
      .update(updatePayload)
      .eq("id", session.userId);

    if (fullUpdate.error) {
      if (fullUpdate.error.code === "23505") {
        return NextResponse.json(
          { error: "ชื่อร้านนี้มีผู้ใช้งานแล้ว กรุณาใช้ชื่ออื่น" },
          { status: 409 }
        );
      }
      if (fullUpdate.error.message.includes("column")) {
        needsMigration = true;
        const baseUpdate = await admin
          .from("profiles")
          .update({
            display_name: displayName,
            bio: bio || null,
            phone_public: phonePublic || null,
            line_id_public: lineIdPublic || null,
            province: province || null,
          })
          .eq("id", session.userId);
        if (baseUpdate.error) {
          if (baseUpdate.error.code === "23505") {
            return NextResponse.json(
              { error: "ชื่อร้านนี้มีผู้ใช้งานแล้ว กรุณาใช้ชื่ออื่น" },
              { status: 409 }
            );
          }
          return NextResponse.json(
            { error: `บันทึกข้อมูลไม่สำเร็จ: ${baseUpdate.error.message}` },
            { status: 500 }
          );
        }
      } else {
        return NextResponse.json(
          { error: `บันทึกข้อมูลไม่สำเร็จ: ${fullUpdate.error.message}` },
          { status: 500 }
        );
      }
    }
  }

  const res = NextResponse.json({
    ok: true,
    profile: {
      displayName,
      bio,
      phonePublic,
      lineIdPublic,
      province,
      senderName,
      senderAddress,
      defaultGuarantee,
      googleMapsUrl: rawMapsUrl,
    },
    needsMigration,
  });
  if (displayName !== session.displayName) {
    attachSessionCookie(res, { ...session, displayName });
  }
  return res;
}
