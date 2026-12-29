import { NextRequest, NextResponse } from "next/server";
import { AD_PLACEMENTS, type AdPlacementKey } from "@/config/ads";
import { authorizeAdminOrApiKey } from "@/lib/auth/admin-api";
import { logAuditEvent } from "@/lib/audit";
import { isUuidString } from "@/lib/listing-utils";
import { getSiteSettings } from "@/lib/supabase/site-settings";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

const VALID_PLACEMENTS = new Set<string>(Object.keys(AD_PLACEMENTS));

function isSafeHttpUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return raw.startsWith("/");
  }
}

export async function GET(req: NextRequest) {
  const auth = await authorizeAdminOrApiKey(req);
  if (!auth.authorized) {
    return NextResponse.json(
      { error: "เฉพาะผู้ดูแลระบบหรือ API Key ที่ได้รับอนุญาตเท่านั้น" },
      { status: 403 }
    );
  }
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  }

  const [{ data: inquiries }, { data: banners }, settings] = await Promise.all([
    admin
      .from("ad_inquiries")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
    admin
      .from("sponsor_banners")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
    getSiteSettings(),
  ]);

  const placementSpecs = (Object.keys(AD_PLACEMENTS) as AdPlacementKey[]).map(
    (key) => ({
      placement: key,
      labelTh: AD_PLACEMENTS[key].labelTh,
      adsenseAllowed: AD_PLACEMENTS[key].adsenseEnabled,
      recommendedDesktopSize: AD_PLACEMENTS[key].recommendedDesktopSize,
      recommendedMobileSize: AD_PLACEMENTS[key].recommendedMobileSize,
      maxFileNote: AD_PLACEMENTS[key].maxFileNote,
    })
  );

  return NextResponse.json({
    inquiries: inquiries ?? [],
    banners: banners ?? [],
    adsenseSlots: settings.adsenseSlots,
    placementSpecs,
    apiKeyAuthEnabled: Boolean((process.env.ADMIN_API_KEY || "").trim().length >= 16),
  });
}

export async function POST(req: NextRequest) {
  const auth = await authorizeAdminOrApiKey(req);
  if (!auth.authorized) {
    return NextResponse.json(
      { error: "เฉพาะผู้ดูแลระบบหรือ API Key ที่ได้รับอนุญาตเท่านั้น" },
      { status: 403 }
    );
  }
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    placement?: string;
    sponsorName?: string;
    headline?: string;
    subline?: string;
    ctaLabel?: string;
    href?: string;
    imageUrlDesktop?: string;
    imageUrlMobile?: string;
    badgeText?: string;
    startsAt?: string;
    endsAt?: string;
    isActive?: boolean;
  };

  const placement = String(body.placement ?? "home_mid").trim();
  const sponsorName = String(body.sponsorName ?? "").trim();
  const headline = String(body.headline ?? "").trim();
  const href = String(body.href ?? "").trim();
  if (!VALID_PLACEMENTS.has(placement)) {
    return NextResponse.json(
      { error: `placement ไม่ถูกต้อง: ${placement}` },
      { status: 400 }
    );
  }
  if (!sponsorName || !headline || !href) {
    return NextResponse.json(
      { error: "กรุณากรอกชื่อผู้สนับสนุน หัวข้อ และลิงก์ปลายทาง" },
      { status: 400 }
    );
  }
  if (!isSafeHttpUrl(href)) {
    return NextResponse.json(
      { error: "ลิงก์ปลายทางต้องขึ้นต้นด้วย https://, http:// หรือ /" },
      { status: 400 }
    );
  }

  const { data, error } = await admin
    .from("sponsor_banners")
    .insert({
      placement,
      sponsor_name: sponsorName,
      headline,
      subline: body.subline ? String(body.subline).trim() : null,
      cta_label: body.ctaLabel ? String(body.ctaLabel).trim() : null,
      href,
      image_url_desktop: body.imageUrlDesktop ? String(body.imageUrlDesktop).trim() : null,
      image_url_mobile: body.imageUrlMobile ? String(body.imageUrlMobile).trim() : null,
      badge_text: body.badgeText ? String(body.badgeText).trim() : null,
      starts_at: body.startsAt || null,
      ends_at: body.endsAt || null,
      is_active: body.isActive !== false,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  void logAuditEvent(req, {
    actorId: auth.actorId,
    eventType: "admin.banner_create",
    targetType: "sponsor_banner",
    targetId: String(data.id),
    meta: { sponsorName, placement: data.placement, via: auth.via },
  });

  return NextResponse.json({ ok: true, banner: data }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await authorizeAdminOrApiKey(req);
  if (!auth.authorized) {
    return NextResponse.json(
      { error: "เฉพาะผู้ดูแลระบบหรือ API Key ที่ได้รับอนุญาตเท่านั้น" },
      { status: 403 }
    );
  }
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    kind?: "banner" | "inquiry" | "adsense_slots";
    id?: string;
    isActive?: boolean;
    sponsorName?: string;
    headline?: string;
    subline?: string | null;
    href?: string;
    imageUrlDesktop?: string | null;
    imageUrlMobile?: string | null;
    endsAt?: string | null;
    status?: "pending" | "approved" | "paid" | "rejected";
    adminNote?: string;
    adsenseSlots?: Record<string, boolean>;
  };

  if (body.kind === "adsense_slots" && body.adsenseSlots) {
    const { error } = await admin.from("site_settings").upsert(
      {
        key: "adsense_slots",
        value: body.adsenseSlots,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    );
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    void logAuditEvent(req, {
      actorId: auth.actorId,
      eventType: "admin.adsense_slots_update",
      targetType: "site_settings",
      targetId: "adsense_slots",
      meta: { ...body.adsenseSlots, via: auth.via },
    });
    return NextResponse.json({ ok: true });
  }

  const id = String(body.id ?? "").trim();
  if (!isUuidString(id)) {
    return NextResponse.json({ error: "ID ไม่ถูกต้อง" }, { status: 400 });
  }

  if (body.kind === "inquiry" && body.status) {
    const { error } = await admin
      .from("ad_inquiries")
      .update({
        status: body.status,
        admin_note: body.adminNote ?? null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    void logAuditEvent(req, {
      actorId: auth.actorId,
      eventType: "admin.ad_inquiry_update",
      targetType: "ad_inquiry",
      targetId: id,
      meta: { status: body.status, via: auth.via },
    });
    return NextResponse.json({ ok: true });
  }

  if (body.kind === "banner") {
    const patch: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (typeof body.isActive === "boolean") patch.is_active = body.isActive;
    if (typeof body.sponsorName === "string") patch.sponsor_name = body.sponsorName.trim();
    if (typeof body.headline === "string") patch.headline = body.headline.trim();
    if (body.subline !== undefined) patch.subline = body.subline ? body.subline.trim() : null;
    if (typeof body.href === "string") {
      const nextHref = body.href.trim();
      if (!isSafeHttpUrl(nextHref)) {
        return NextResponse.json({ error: "ลิงก์ปลายทางไม่ถูกต้อง" }, { status: 400 });
      }
      patch.href = nextHref;
    }
    if (body.imageUrlDesktop !== undefined) {
      patch.image_url_desktop = body.imageUrlDesktop ? body.imageUrlDesktop.trim() : null;
    }
    if (body.imageUrlMobile !== undefined) {
      patch.image_url_mobile = body.imageUrlMobile ? body.imageUrlMobile.trim() : null;
    }
    if (body.endsAt !== undefined) patch.ends_at = body.endsAt || null;

    const { error } = await admin
      .from("sponsor_banners")
      .update(patch)
      .eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    void logAuditEvent(req, {
      actorId: auth.actorId,
      eventType: "admin.banner_update",
      targetType: "sponsor_banner",
      targetId: id,
      meta: { fields: Object.keys(patch), via: auth.via },
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "คำสั่งไม่ถูกต้อง" }, { status: 400 });
}

export async function DELETE(req: NextRequest) {
  const auth = await authorizeAdminOrApiKey(req);
  if (!auth.authorized) {
    return NextResponse.json(
      { error: "เฉพาะผู้ดูแลระบบหรือ API Key ที่ได้รับอนุญาตเท่านั้น" },
      { status: 403 }
    );
  }
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  }

  const id = req.nextUrl.searchParams.get("id") ?? "";
  if (!isUuidString(id)) {
    return NextResponse.json({ error: "ID ไม่ถูกต้อง" }, { status: 400 });
  }

  const { error } = await admin.from("sponsor_banners").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  void logAuditEvent(req, {
    actorId: auth.actorId,
    eventType: "admin.banner_delete",
    targetType: "sponsor_banner",
    targetId: id,
    meta: { via: auth.via },
  });
  return NextResponse.json({ ok: true });
}
