import type {
  BundleListingItem,
  BundleStatus,
  BundleView,
  ListingStatus,
  PriceType,
  Seller,
} from "@/types/collectible";
import { resolveEffectivePlanTier } from "@/lib/plans";
import { createSupabaseAdminClient } from "./server";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const BUNDLE_SELECT = `
  id, seller_id, title, description, bundle_price_thb, status, created_at, updated_at,
  seller:profiles(
    id, shop_slug, display_name, province, kyc_status, created_at,
    rating_avg, review_count, completed_sales, phone_public, line_id_public,
    bio, avatar_url, cover_url, plan_tier, plan_expires_at, visibility_status
  ),
  bundle_items(
    sort_order,
    listing:listings(
      id, public_code, title, price_thb, price_type, status, province,
      entity:catalog_entities(slug),
      media:listing_media(id, webp_urls, sort_order)
    )
  )
`;

function mapSeller(sellerRaw: Record<string, unknown>, fallbackId: string): Seller {
  const sellerId = String(sellerRaw.id ?? fallbackId);
  return {
    id: sellerId,
    shopSlug: String(sellerRaw.shop_slug ?? sellerId.slice(0, 8)),
    displayName: String(sellerRaw.display_name ?? "ร้านค้า SiamXO"),
    province: String(sellerRaw.province ?? "กรุงเทพมหานคร"),
    kycVerified: sellerRaw.kyc_status === "verified",
    joinedDate: String(sellerRaw.created_at ?? new Date().toISOString()).slice(0, 10),
    ratingAvg: Number(sellerRaw.rating_avg ?? 0),
    reviewCount: Number(sellerRaw.review_count ?? 0),
    completedSales: Number(sellerRaw.completed_sales ?? 0),
    responseRate: "ติดต่อได้โดยตรง",
    phone: String(sellerRaw.phone_public ?? ""),
    lineId: String(sellerRaw.line_id_public ?? ""),
    bio: String(sellerRaw.bio ?? ""),
    avatarColor: "#077187",
    avatarUrl: sellerRaw.avatar_url ? String(sellerRaw.avatar_url) : undefined,
    coverUrl: sellerRaw.cover_url ? String(sellerRaw.cover_url) : undefined,
    planTier: resolveEffectivePlanTier(
      sellerRaw.plan_tier,
      sellerRaw.plan_expires_at ? String(sellerRaw.plan_expires_at) : null,
      false
    ),
    visibilityStatus:
      sellerRaw.visibility_status === "restricted" ||
      sellerRaw.visibility_status === "suspended"
        ? sellerRaw.visibility_status
        : "normal",
  };
}

function mapBundleRow(row: Record<string, unknown>): BundleView {
  const sellerRaw = (row.seller ?? {}) as Record<string, unknown>;
  const seller = mapSeller(sellerRaw, String(row.seller_id ?? ""));

  const rawItems = Array.isArray(row.bundle_items) ? row.bundle_items : [];
  const sorted = [...rawItems].sort(
    (a: { sort_order?: number }, b: { sort_order?: number }) =>
      (a.sort_order ?? 0) - (b.sort_order ?? 0)
  );

  const items: BundleListingItem[] = [];
  for (const entry of sorted) {
    const l = (entry as { listing?: Record<string, unknown> | null }).listing;
    if (!l || !l.id) continue;
    const mediaRows = Array.isArray(l.media) ? l.media : [];
    const sortedMedia = [...mediaRows].sort(
      (a: { sort_order?: number }, b: { sort_order?: number }) =>
        (a.sort_order ?? 0) - (b.sort_order ?? 0)
    );
    const firstMedia = sortedMedia[0] as
      | { webp_urls?: { thumb?: string; full?: string; public?: string } }
      | undefined;
    const thumbUrl = String(
      firstMedia?.webp_urls?.thumb ||
        firstMedia?.webp_urls?.full ||
        firstMedia?.webp_urls?.public ||
        ""
    );
    const entityRaw = (l.entity ?? {}) as { slug?: string };
    items.push({
      dbId: String(l.id),
      id: String(l.public_code ?? l.id),
      title: String(l.title ?? ""),
      priceThb: Number(l.price_thb ?? 0),
      priceType: (l.price_type as PriceType) ?? "fixed",
      status: (l.status as ListingStatus) ?? "active",
      thumbUrl,
      entitySlug: String(entityRaw.slug ?? "rian-kanajarn"),
      province: String(l.province ?? seller.province),
    });
  }

  const originalTotalThb = items.reduce((sum, it) => sum + Math.max(0, it.priceThb), 0);
  const bundlePriceThb = Math.max(0, Number(row.bundle_price_thb ?? 0));
  const discountThb = Math.max(0, originalTotalThb - bundlePriceThb);
  const discountPct =
    originalTotalThb > 0
      ? Math.max(0, Math.round((discountThb / originalTotalThb) * 100))
      : 0;

  const status = (row.status as BundleStatus) ?? "active";
  const allItemsActive =
    items.length >= 2 &&
    items.every((it) => it.status === "active" && it.priceThb > 0);
  const sellerVisible = !seller.visibilityStatus || seller.visibilityStatus === "normal";

  let unavailableReason: string | undefined;
  if (status === "sold") {
    unavailableReason = "ชุดนี้ปิดการขายแล้ว";
  } else if (status === "archived") {
    unavailableReason = "ผู้ขายซ่อนชุดนี้ชั่วคราว";
  } else if (items.length < 2) {
    unavailableReason = "รายการสินค้าในชุดไม่ครบถ้วน";
  } else if (!allItemsActive) {
    unavailableReason = "มีบางองค์ในชุดปิดการขายหรือถูกนำออกแล้ว";
  } else if (!sellerVisible) {
    unavailableReason = "ร้านค้าอยู่ระหว่างการตรวจสอบ";
  }

  return {
    id: String(row.id),
    sellerId: String(row.seller_id ?? seller.id),
    title: String(row.title ?? ""),
    description: String(row.description ?? ""),
    bundlePriceThb,
    originalTotalThb,
    discountThb,
    discountPct,
    status,
    isAvailable: status === "active" && allItemsActive && sellerVisible,
    unavailableReason,
    createdAt: String(row.created_at ?? new Date().toISOString()),
    items,
    seller,
  };
}

/**
 * Fetches all publicly available active bundles (for /bundles catalog & homepage).
 */
export async function fetchActiveBundles(): Promise<BundleView[]> {
  const admin = createSupabaseAdminClient();
  if (!admin) return [];

  const { data, error } = await admin
    .from("bundles")
    .select(BUNDLE_SELECT)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(120);

  if (error || !data) {
    console.error("fetchActiveBundles error:", error?.message);
    return [];
  }

  return data
    .map((r) => mapBundleRow(r as unknown as Record<string, unknown>))
    .filter((b) => b.isAvailable);
}

/**
 * Fetches active bundles that include a specific listing (for Steam-style banner on /item/[id]).
 */
export async function fetchBundlesForListing(
  publicCodeOrUuid: string
): Promise<BundleView[]> {
  const admin = createSupabaseAdminClient();
  if (!admin || !publicCodeOrUuid) return [];

  // Resolve listing UUID first (listing URLs use public_code or UUID)
  let listingUuid: string | null = null;
  if (UUID_RE.test(publicCodeOrUuid)) {
    listingUuid = publicCodeOrUuid;
  } else {
    const { data: row } = await admin
      .from("listings")
      .select("id")
      .eq("public_code", publicCodeOrUuid)
      .maybeSingle();
    listingUuid = row?.id ? String(row.id) : null;
  }

  if (!listingUuid) return [];

  const { data: linkRows, error: linkErr } = await admin
    .from("bundle_items")
    .select("bundle_id")
    .eq("listing_id", listingUuid);

  if (linkErr || !linkRows || linkRows.length === 0) return [];

  const bundleIds = Array.from(new Set(linkRows.map((r) => String(r.bundle_id))));
  const { data, error } = await admin
    .from("bundles")
    .select(BUNDLE_SELECT)
    .in("id", bundleIds)
    .eq("status", "active")
    .order("created_at", { ascending: false });

  if (error || !data) return [];

  return data
    .map((r) => mapBundleRow(r as unknown as Record<string, unknown>))
    .filter((b) => b.isAvailable);
}

/**
 * Fetches a single bundle by UUID (for /bundles/[id]).
 */
export async function fetchBundleById(bundleId: string): Promise<BundleView | null> {
  const admin = createSupabaseAdminClient();
  if (!admin || !UUID_RE.test(bundleId)) return null;

  const { data, error } = await admin
    .from("bundles")
    .select(BUNDLE_SELECT)
    .eq("id", bundleId)
    .maybeSingle();

  if (error || !data) return null;
  return mapBundleRow(data as unknown as Record<string, unknown>);
}

/**
 * Fetches all bundles owned by a seller (for /dashboard/bundles).
 */
export async function fetchSellerBundles(sellerId: string): Promise<BundleView[]> {
  const admin = createSupabaseAdminClient();
  if (!admin || !UUID_RE.test(sellerId)) return [];

  const { data, error } = await admin
    .from("bundles")
    .select(BUNDLE_SELECT)
    .eq("seller_id", sellerId)
    .order("created_at", { ascending: false });

  if (error || !data) return [];
  return data.map((r) => mapBundleRow(r as unknown as Record<string, unknown>));
}

/**
 * Fetches a seller's active fixed-price listings eligible to be grouped into a Bundle.
 */
export async function fetchSellerEligibleListings(
  sellerId: string
): Promise<BundleListingItem[]> {
  const admin = createSupabaseAdminClient();
  if (!admin || !UUID_RE.test(sellerId)) return [];

  const { data, error } = await admin
    .from("listings")
    .select(
      `
      id, public_code, title, price_thb, price_type, status, province,
      entity:catalog_entities(slug),
      media:listing_media(id, webp_urls, sort_order)
    `
    )
    .eq("seller_id", sellerId)
    .eq("status", "active")
    .eq("price_type", "fixed")
    .gt("price_thb", 0)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error || !data) return [];

  return data.map((raw) => {
    const l = raw as unknown as Record<string, unknown>;
    const mediaRows = Array.isArray(l.media) ? l.media : [];
    const sortedMedia = [...mediaRows].sort(
      (a: { sort_order?: number }, b: { sort_order?: number }) =>
        (a.sort_order ?? 0) - (b.sort_order ?? 0)
    );
    const firstMedia = sortedMedia[0] as
      | { webp_urls?: { thumb?: string; full?: string; public?: string } }
      | undefined;
    const entityRaw = (l.entity ?? {}) as { slug?: string };
    return {
      dbId: String(l.id),
      id: String(l.public_code ?? l.id),
      title: String(l.title ?? ""),
      priceThb: Number(l.price_thb ?? 0),
      priceType: (l.price_type as PriceType) ?? "fixed",
      status: (l.status as ListingStatus) ?? "active",
      thumbUrl: String(
        firstMedia?.webp_urls?.thumb ||
          firstMedia?.webp_urls?.full ||
          firstMedia?.webp_urls?.public ||
          ""
      ),
      entitySlug: String(entityRaw.slug ?? "rian-kanajarn"),
      province: String(l.province ?? ""),
    };
  });
}
