import { NextRequest, NextResponse } from "next/server";
import { isAdminSession } from "@/lib/auth/admin";
import { getCurrentSession } from "@/lib/auth/session";
import { SERVICE_CATEGORIES, SERVICE_DELIVERY_TAGS } from "@/config/services";
import { isUuidString } from "@/lib/listing-utils";
import { isPaidTier, resolveEffectivePlanTier } from "@/lib/plans";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

const VALID_CATEGORIES = new Set(SERVICE_CATEGORIES.map((c) => c.id));
const VALID_TAGS = new Set(SERVICE_DELIVERY_TAGS.map((t) => t.id));

export async function GET() {
  const session = await getCurrentSession();
  if (!session || !isUuidString(session.userId)) {
    return NextResponse.json({ service: null });
  }
  const admin = createSupabaseAdminClient();
  if (!admin) return NextResponse.json({ service: null });

  const { data } = await admin
    .from("profiles")
    .select(
      "shop_type, service_categories, service_starting_price_thb, service_tags, service_portfolio, plan_tier, plan_expires_at"
    )
    .eq("id", session.userId)
    .maybeSingle();

  if (!data) return NextResponse.json({ service: null });

  const tier = resolveEffectivePlanTier(
    data.plan_tier,
    data.plan_expires_at ? String(data.plan_expires_at) : null,
    isAdminSession(session)
  );
  const maxPortfolio = isPaidTier(tier) ? 12 : 4;

  return NextResponse.json({
    service: {
      shopType: String(data.shop_type ?? "amulet_shop"),
      serviceCategories: Array.isArray(data.service_categories)
        ? data.service_categories.map(String)
        : [],
      serviceStartingPriceThb:
        data.service_starting_price_thb !== null &&
        data.service_starting_price_thb !== undefined
          ? Number(data.service_starting_price_thb)
          : "",
      serviceTags: Array.isArray(data.service_tags)
        ? data.service_tags.map(String)
        : [],
      servicePortfolio: Array.isArray(data.service_portfolio)
        ? data.service_portfolio
        : [],
      maxPortfolio,
    },
  });
}

export async function PATCH(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session || !isUuidString(session.userId)) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบก่อน" }, { status: 401 });
  }
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ระบบฐานข้อมูลยังไม่พร้อม" }, { status: 503 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    shopType?: string;
    serviceCategories?: string[];
    serviceStartingPriceThb?: number | string | null;
    serviceTags?: string[];
    servicePortfolio?: { url: string; caption?: string }[];
  };

  const shopType =
    body.shopType === "service_shop" || body.shopType === "both"
      ? body.shopType
      : "amulet_shop";

  const { data: prof } = await admin
    .from("profiles")
    .select("plan_tier, plan_expires_at")
    .eq("id", session.userId)
    .maybeSingle();

  const tier = resolveEffectivePlanTier(
    prof?.plan_tier,
    prof?.plan_expires_at ? String(prof.plan_expires_at) : null,
    isAdminSession(session)
  );
  const maxPortfolio = isPaidTier(tier) ? 12 : 4;

  const serviceCategories = Array.isArray(body.serviceCategories)
    ? body.serviceCategories.map(String).filter((c) => VALID_CATEGORIES.has(c))
    : [];
  const serviceTags = Array.isArray(body.serviceTags)
    ? body.serviceTags.map(String).filter((t) => VALID_TAGS.has(t))
    : [];
  const rawPrice = Number(body.serviceStartingPriceThb ?? 0);
  const serviceStartingPriceThb =
    Number.isFinite(rawPrice) && rawPrice > 0 ? Math.round(rawPrice) : null;
  const servicePortfolio = Array.isArray(body.servicePortfolio)
    ? body.servicePortfolio
        .filter((p) => p && typeof p.url === "string" && p.url.trim().length > 0)
        .slice(0, maxPortfolio)
        .map((p) => ({
          url: p.url.trim(),
          caption: p.caption ? String(p.caption).trim().slice(0, 80) : undefined,
        }))
    : [];

  const { error } = await admin
    .from("profiles")
    .update({
      shop_type: shopType,
      service_categories: serviceCategories,
      service_starting_price_thb: serviceStartingPriceThb,
      service_tags: serviceTags,
      service_portfolio: servicePortfolio,
    })
    .eq("id", session.userId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, maxPortfolio });
}
