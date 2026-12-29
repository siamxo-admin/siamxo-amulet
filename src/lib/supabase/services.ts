import type {
  ServicePortfolioItem,
  ServiceShopView,
  ShopType,
} from "@/config/services";
import { isPaidTier, resolveEffectivePlanTier } from "@/lib/plans";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

function mapServiceRow(r: Record<string, unknown>): ServiceShopView {
  const planExpiresAt = r.plan_expires_at ? String(r.plan_expires_at) : null;
  const rawPortfolio = Array.isArray(r.service_portfolio) ? r.service_portfolio : [];
  const servicePortfolio: ServicePortfolioItem[] = rawPortfolio
    .map((item) => {
      if (typeof item === "string") return { url: item };
      const obj = (item ?? {}) as { url?: string; caption?: string };
      return {
        url: String(obj.url ?? ""),
        caption: obj.caption ? String(obj.caption) : undefined,
      };
    })
    .filter((p) => Boolean(p.url));

  const rawType = String(r.shop_type ?? "service_shop");
  const shopType: ShopType =
    rawType === "amulet_shop" || rawType === "both" ? rawType : "service_shop";

  return {
    id: String(r.id),
    shopSlug: String(r.shop_slug ?? String(r.id).slice(0, 8)),
    displayName: String(r.display_name ?? "ร้านบริการ SiamXO"),
    province: String(r.province ?? "กรุงเทพมหานคร"),
    bio: String(r.bio ?? ""),
    avatarUrl: r.avatar_url ? String(r.avatar_url) : undefined,
    coverUrl: r.cover_url ? String(r.cover_url) : undefined,
    phone: String(r.phone_public ?? ""),
    lineId: String(r.line_id_public ?? ""),
    googleMapsUrl: r.google_maps_url ? String(r.google_maps_url) : undefined,
    kycVerified: r.kyc_status === "verified",
    planTier: resolveEffectivePlanTier(r.plan_tier, planExpiresAt, false),
    shopType,
    serviceCategories: Array.isArray(r.service_categories)
      ? r.service_categories.map(String)
      : [],
    serviceStartingPriceThb:
      typeof r.service_starting_price_thb === "number"
        ? r.service_starting_price_thb
        : r.service_starting_price_thb
        ? Number(r.service_starting_price_thb)
        : null,
    serviceTags: Array.isArray(r.service_tags) ? r.service_tags.map(String) : [],
    servicePortfolio,
    serviceFeaturedProvince: Boolean(r.service_featured_province),
  };
}

function scoreServiceShop(s: ServiceShopView): number {
  let score = 0;
  if (s.serviceFeaturedProvince) score += 1000;
  if (s.kycVerified) score += 100;
  if (s.googleMapsUrl) score += 50;
  if (isPaidTier(s.planTier)) score += 30;
  if (s.servicePortfolio.length > 0) score += 10;
  return score;
}

export async function fetchServiceShops(filters?: {
  province?: string;
  category?: string;
  tag?: string;
  q?: string;
  limit?: number;
}): Promise<ServiceShopView[]> {
  const admin = createSupabaseAdminClient();
  if (!admin) return [];

  try {
    let query = admin
      .from("profiles")
      .select(
        "id, shop_slug, display_name, province, bio, avatar_url, cover_url, phone_public, line_id_public, google_maps_url, kyc_status, plan_tier, plan_expires_at, visibility_status, shop_type, service_categories, service_starting_price_thb, service_tags, service_portfolio, service_featured_province"
      )
      .in("shop_type", ["service_shop", "both"])
      .neq("visibility_status", "suspended")
      .limit(filters?.limit ?? 120);

    if (filters?.province) {
      query = query.eq("province", filters.province);
    }

    const { data, error } = await query;
    if (error || !Array.isArray(data)) return [];

    let list = data.map((r) => mapServiceRow(r as Record<string, unknown>));

    if (filters?.category) {
      list = list.filter((s) => s.serviceCategories.includes(filters.category!));
    }
    if (filters?.tag) {
      list = list.filter((s) => s.serviceTags.includes(filters.tag!));
    }
    if (filters?.q) {
      const lower = filters.q.trim().toLowerCase();
      list = list.filter(
        (s) =>
          s.displayName.toLowerCase().includes(lower) ||
          s.bio.toLowerCase().includes(lower) ||
          s.province.toLowerCase().includes(lower)
      );
    }

    return list.sort((a, b) => scoreServiceShop(b) - scoreServiceShop(a));
  } catch {
    return [];
  }
}

export async function fetchCasingCraftsmenByProvince(
  province: string,
  limit = 4
): Promise<ServiceShopView[]> {
  const all = await fetchServiceShops({ province, limit: 20 });
  const casing = all.filter(
    (s) =>
      s.serviceCategories.includes("waterproof_casing") ||
      s.serviceCategories.includes("gold_casing")
  );
  return (casing.length > 0 ? casing : all).slice(0, limit);
}
