import { getActiveVertical } from "@/config/verticals";
import { isAdminProfileRecord } from "@/lib/auth/admin";
import { resolveEffectivePlanTier } from "@/lib/plans";
import type { Listing, ListingMedia, Seller } from "@/types/collectible";
import { createSupabaseAdminClient } from "./server";

/**
 * Ensures the `siamxo-media` public bucket exists in Supabase Storage.
 */
export async function ensureMediaBucket(bucketName: string): Promise<boolean> {
  const supabase = createSupabaseAdminClient();
  if (!supabase) return false;

  const { data: buckets, error } = await supabase.storage.listBuckets();
  if (error) {
    console.error("Failed to list buckets:", error.message);
    return false;
  }

  if (buckets.some((b) => b.name === bucketName)) {
    return true;
  }

  const { error: createError } = await supabase.storage.createBucket(bucketName, {
    public: true,
    fileSizeLimit: 8 * 1024 * 1024,
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
  });

  if (createError) {
    console.error("Failed to create bucket:", createError.message);
    return false;
  }
  return true;
}

export const PRIVATE_EVIDENCE_BUCKET = "siamxo-evidence";

/**
 * Ensures the PRIVATE `siamxo-evidence` bucket exists (public: false).
 * Report & appeal images are NEVER exposed publicly; only admins view short-lived signed URLs.
 */
export async function ensurePrivateEvidenceBucket(): Promise<boolean> {
  const supabase = createSupabaseAdminClient();
  if (!supabase) return false;

  const { data: buckets, error } = await supabase.storage.listBuckets();
  if (error) {
    console.error("Failed to list buckets:", error.message);
    return false;
  }
  if (buckets.some((b) => b.name === PRIVATE_EVIDENCE_BUCKET)) {
    return true;
  }

  const { error: createError } = await supabase.storage.createBucket(
    PRIVATE_EVIDENCE_BUCKET,
    {
      public: false,
      fileSizeLimit: 6 * 1024 * 1024,
      allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
    }
  );
  if (createError) {
    console.error("Failed to create private evidence bucket:", createError.message);
    return false;
  }
  return true;
}

/**
 * Seeds the active vertical and its catalog_entities idempotently (upsert).
 */
export async function syncVerticalEntitiesToSupabase() {
  const supabase = createSupabaseAdminClient();
  if (!supabase) throw new Error("Supabase admin client not configured");

  const vertical = getActiveVertical();

  const { data: verticalRow, error: vErr } = await supabase
    .from("verticals")
    .upsert(
      {
        slug: vertical.slug,
        name_th: vertical.nameTh,
        route_base: vertical.routeBase,
        attribute_schema: vertical.attributes,
        ai_prompt_config: {
          aiScanTitle: vertical.aiScanTitle,
          aiScanDisclaimer: vertical.aiScanDisclaimer,
          aiSystemPrompt: vertical.aiSystemPrompt,
        },
        seo_templates: vertical.seo,
      },
      { onConflict: "slug" }
    )
    .select("id, slug")
    .single();

  if (vErr || !verticalRow) {
    throw new Error(`Failed to upsert vertical: ${vErr?.message ?? "unknown"}`);
  }

  const entityRows = vertical.entities.map((e) => ({
    vertical_id: verticalRow.id,
    entity_type: e.entityType,
    slug: e.slug,
    name_th: e.nameTh,
    name_en: e.nameEn ?? null,
    aliases: e.aliases,
    region: e.region ?? null,
    is_popular: Boolean(e.popular),
    seo_summary: e.seoSummary,
    seo_guide_md: e.seoGuideParagraphs.join("\n\n"),
    faq_json: e.faqs,
    median_price_thb: e.medianPriceThb ?? null,
    listing_count: e.listingCount,
  }));

  const { data: upsertedEntities, error: eErr } = await supabase
    .from("catalog_entities")
    .upsert(entityRows, { onConflict: "vertical_id,slug" })
    .select("id, slug");

  if (eErr) {
    throw new Error(`Failed to upsert entities: ${eErr.message}`);
  }

  return {
    verticalId: verticalRow.id,
    entitiesCount: upsertedEntities?.length ?? 0,
  };
}

const LISTING_SELECT_FULL = `
  id, public_code, title, description, price_thb, price_type, status,
  province, region, attributes, tags, is_featured, featured_until, expires_at,
  last_bumped_at, created_at, view_count, contact_click_count,
  seller_id,
  entity:catalog_entities(slug),
  media:listing_media(id, r2_key, webp_urls, sort_order),
  seller:profiles!listings_seller_id_fkey(id, shop_slug, display_name, province, kyc_status, created_at, rating_avg, review_count, completed_sales, phone_public, line_id_public, bio, avatar_url, cover_url, google_maps_url, plan_tier, plan_expires_at, visibility_status)
`;

const LISTING_SELECT = `
  id, public_code, title, description, price_thb, price_type, status,
  province, region, attributes, tags, is_featured, featured_until,
  last_bumped_at, created_at, view_count, contact_click_count,
  seller_id,
  entity:catalog_entities(slug),
  media:listing_media(id, r2_key, webp_urls, sort_order),
  seller:profiles!listings_seller_id_fkey(id, shop_slug, display_name, province, kyc_status, created_at, rating_avg, review_count, completed_sales, phone_public, line_id_public, bio)
`;

function mapRowToListingAndSeller(
  r: Record<string, unknown>,
  preferThumb = false
): { listing: Listing; seller: Seller } {
  const sellerRaw = (r.seller ?? {}) as Record<string, unknown>;
  const attrs = (r.attributes as Record<string, unknown>) ?? {};
  const sellerId = String(sellerRaw.id ?? r.seller_id ?? "seller-siamxo");

  const seller: Seller = {
    id: sellerId,
    shopSlug: String(sellerRaw.shop_slug ?? sellerId.slice(0, 8)),
    displayName: String(sellerRaw.display_name ?? "ร้านค้า SiamXO"),
    province: String(sellerRaw.province ?? r.province ?? "กรุงเทพมหานคร"),
    kycVerified: sellerRaw.kyc_status === "verified",
    joinedDate: String(sellerRaw.created_at ?? new Date().toISOString()).slice(0, 10),
    ratingAvg: Number(sellerRaw.rating_avg ?? 0),
    reviewCount: Number(sellerRaw.review_count ?? 0),
    completedSales: Number(sellerRaw.completed_sales ?? 0),
    responseRate: "ติดต่อได้โดยตรง",
    phone: String(sellerRaw.phone_public ?? attrs.contactPhone ?? ""),
    lineId: String(sellerRaw.line_id_public ?? attrs.contactLineId ?? ""),
    bio: String(sellerRaw.bio ?? ""),
    avatarColor: "#077187",
    avatarUrl: sellerRaw.avatar_url ? String(sellerRaw.avatar_url) : undefined,
    coverUrl: sellerRaw.cover_url ? String(sellerRaw.cover_url) : undefined,
    googleMapsUrl: sellerRaw.google_maps_url ? String(sellerRaw.google_maps_url) : undefined,
    planExpiresAt: sellerRaw.plan_expires_at ? String(sellerRaw.plan_expires_at) : null,
    planTier: resolveEffectivePlanTier(
      sellerRaw.plan_tier,
      sellerRaw.plan_expires_at ? String(sellerRaw.plan_expires_at) : null,
      false
    ),
    visibilityStatus:
      sellerRaw.visibility_status === "restricted" || sellerRaw.visibility_status === "suspended"
        ? sellerRaw.visibility_status
        : "normal",
  };

  const mediaRows = Array.isArray(r.media) ? r.media : [];
  const media: ListingMedia[] =
    mediaRows.length > 0
      ? [...mediaRows]
          .sort(
            (a: { sort_order?: number }, b: { sort_order?: number }) =>
              (a.sort_order ?? 0) - (b.sort_order ?? 0)
          )
          .map(
            (
              m: { id: string; webp_urls?: { public?: string; full?: string; thumb?: string } },
              idx: number
            ) => ({
              id: String(m.id),
              url: String(
                preferThumb
                  ? m.webp_urls?.thumb || m.webp_urls?.full || m.webp_urls?.public || ""
                  : m.webp_urls?.full || m.webp_urls?.public || m.webp_urls?.thumb || ""
              ),
              label: idx === 0 ? "รูปปก" : `รูปที่ ${idx + 1}`,
              tone: "clay" as const,
              stampText: String(r.title ?? "").slice(0, 18),
            })
          )
      : [
          {
            id: `fallback-${String(r.id)}`,
            url: "",
            label: "รูปปก",
            tone: "clay",
            stampText: String(r.title ?? "").slice(0, 18),
          },
        ];

  const featuredUntilStr = r.featured_until ? String(r.featured_until) : undefined;
  const featuredUntilMs = featuredUntilStr ? Date.parse(featuredUntilStr) : NaN;
  const isFeaturedLive =
    Boolean(r.is_featured) &&
    (!Number.isFinite(featuredUntilMs) || featuredUntilMs > Date.now());

  const entityRaw = (r.entity ?? {}) as { slug?: string };
  const listing: Listing = {
    id: String(r.public_code ?? r.id),
    verticalSlug: "amulet",
    entitySlug: String(entityRaw.slug ?? "rian-kanajarn"),
    sellerId,
    title: String(r.title ?? ""),
    description: String(r.description ?? ""),
    priceThb: Number(r.price_thb ?? 0),
    priceType: (r.price_type as Listing["priceType"]) ?? "fixed",
    status: (r.status as Listing["status"]) ?? "active",
    province: String(r.province ?? "กรุงเทพมหานคร"),
    region: String(r.region ?? "ภาคกลาง"),
    attributes: attrs as Listing["attributes"],
    media,
    isFeatured: isFeaturedLive,
    featuredUntil: featuredUntilStr,
    expiresAt: r.expires_at ? String(r.expires_at) : undefined,
    lastBumpedAt: String(r.last_bumped_at ?? r.created_at ?? new Date().toISOString()),
    createdAt: String(r.created_at ?? new Date().toISOString()),
    viewCount: Number(r.view_count ?? 0),
    contactClickCount: Number(r.contact_click_count ?? 0),
    tags: Array.isArray(r.tags) ? r.tags.map(String) : [],
  };

  return { listing, seller };
}

/**
 * Fetches live listings from Supabase (falls back cleanly to mock data when DB has none yet).
 */
export async function fetchListingsWithFallback(): Promise<{
  source: "supabase" | "mock";
  listings: Listing[];
  sellers: Seller[];
}> {
  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return { source: "supabase", listings: [], sellers: [] };
  }

  try {
    const fullRes = await supabase
      .from("listings")
      .select(LISTING_SELECT_FULL)
      .in("status", ["active", "sold"])
      .order("is_featured", { ascending: false })
      .order("last_bumped_at", { ascending: false })
      .limit(300);

    const { data: rows, error } =
      fullRes.error && fullRes.error.message.includes("column")
        ? await supabase
            .from("listings")
            .select(LISTING_SELECT)
            .in("status", ["active", "sold"])
            .order("is_featured", { ascending: false })
            .order("last_bumped_at", { ascending: false })
            .limit(300)
        : fullRes;

    if (error || !rows || rows.length === 0) {
      return { source: "supabase", listings: [], sellers: [] };
    }

    const nowMs = Date.now();
    const mapped = (rows as Record<string, unknown>[])
      .map((row) => mapRowToListingAndSeller(row, true))
      // Hide suspended accounts silently (no public shaming) & hide expired active listings
      .filter((item) => {
        if (item.seller.visibilityStatus === "suspended") return false;
        if (
          item.listing.status === "active" &&
          item.listing.expiresAt &&
          Date.parse(item.listing.expiresAt) < nowMs
        ) {
          return false;
        }
        return true;
      });

    // Push restricted accounts to the end and remove featured boost while pending appeal
    const normalItems = mapped.filter((m) => m.seller.visibilityStatus !== "restricted");
    const restrictedItems = mapped
      .filter((m) => m.seller.visibilityStatus === "restricted")
      .map((m) => ({ ...m, listing: { ...m.listing, isFeatured: false } }));

    const sellerMap = new Map<string, Seller>();
    const listings: Listing[] = [];
    for (const item of [...normalItems, ...restrictedItems]) {
      if (!sellerMap.has(item.seller.id)) {
        sellerMap.set(item.seller.id, item.seller);
      }
      listings.push(item.listing);
    }

    return {
      source: "supabase",
      listings,
      sellers: Array.from(sellerMap.values()),
    };
  } catch (err) {
    console.error("Supabase listings fetch error:", err);
    return { source: "supabase", listings: [], sellers: [] };
  }
}

/**
 * Fetches a single listing by public_code, UUID, or mock id.
 */
export async function fetchListingByIdWithFallback(id: string): Promise<{
  listing: Listing;
  seller: Seller;
  source: "supabase" | "mock";
} | null> {
  const supabase = createSupabaseAdminClient();
  if (supabase) {
    try {
      const isNumeric = /^\d+$/.test(id);
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
      if (isNumeric || isUuid) {
        const qFull = supabase.from("listings").select(LISTING_SELECT_FULL);
        let { data, error } = isNumeric
          ? await qFull.eq("public_code", Number(id)).maybeSingle()
          : await qFull.eq("id", id).maybeSingle();

        if (error && error.message.includes("column")) {
          const qBase = supabase.from("listings").select(LISTING_SELECT);
          const fallbackRes = isNumeric
            ? await qBase.eq("public_code", Number(id)).maybeSingle()
            : await qBase.eq("id", id).maybeSingle();
          data = fallbackRes.data as typeof data;
          error = fallbackRes.error;
        }

        if (!error && data) {
          const mapped = mapRowToListingAndSeller(data as Record<string, unknown>, false);
          return { ...mapped, source: "supabase" };
        }
      }
    } catch (err) {
      console.error("fetchListingByIdWithFallback error:", err);
    }
  }

  return null;
}

/**
 * Fetches a shop storefront by shop_slug (live Supabase first, mock fallback).
 */
export async function fetchShopBySlugWithFallback(slug: string): Promise<{
  seller: Seller;
  listings: Listing[];
  source: "supabase" | "mock";
} | null> {
  const supabase = createSupabaseAdminClient();
  if (supabase) {
    try {
      const fullProfileRes = await supabase
        .from("profiles")
        .select(
          "id, shop_slug, display_name, province, kyc_status, created_at, rating_avg, review_count, completed_sales, phone_public, line_id_public, bio, avatar_url, cover_url, google_maps_url, plan_tier, plan_expires_at, google_email, line_user_id"
        )
        .eq("shop_slug", slug)
        .maybeSingle();

      const profile =
        !fullProfileRes.error && fullProfileRes.data
          ? (fullProfileRes.data as Record<string, unknown>)
          : (
              (
                await supabase
                  .from("profiles")
                  .select(
                    "id, shop_slug, display_name, province, kyc_status, created_at, rating_avg, review_count, completed_sales, phone_public, line_id_public, bio"
                  )
                  .eq("shop_slug", slug)
                  .maybeSingle()
              ).data as Record<string, unknown> | null
            );

      if (profile) {
        const { data: rows } = await supabase
          .from("listings")
          .select(LISTING_SELECT_FULL)
          .eq("seller_id", String(profile.id))
          .in("status", ["active", "sold"])
          .order("last_bumped_at", { ascending: false })
          .limit(200);

        const planExpiresAt = profile.plan_expires_at
          ? String(profile.plan_expires_at)
          : null;
        const seller: Seller = {
          id: String(profile.id),
          shopSlug: String(profile.shop_slug ?? slug),
          displayName: String(profile.display_name ?? "ร้านค้า SiamXO"),
          province: String(profile.province ?? "กรุงเทพมหานคร"),
          kycVerified: profile.kyc_status === "verified",
          joinedDate: String(profile.created_at ?? new Date().toISOString()).slice(0, 10),
          ratingAvg: Number(profile.rating_avg ?? 0),
          reviewCount: Number(profile.review_count ?? 0),
          completedSales: Number(profile.completed_sales ?? 0),
          responseRate: "ติดต่อได้โดยตรง",
          phone: String(profile.phone_public ?? ""),
          lineId: String(profile.line_id_public ?? ""),
          bio: String(profile.bio ?? ""),
          avatarColor: "#077187",
          avatarUrl: profile.avatar_url ? String(profile.avatar_url) : undefined,
          coverUrl: profile.cover_url ? String(profile.cover_url) : undefined,
          googleMapsUrl: profile.google_maps_url
            ? String(profile.google_maps_url)
            : undefined,
          planExpiresAt,
          planTier: resolveEffectivePlanTier(
            profile.plan_tier,
            planExpiresAt,
            isAdminProfileRecord({
              googleEmail: profile.google_email ? String(profile.google_email) : null,
              lineUserId: profile.line_user_id ? String(profile.line_user_id) : null,
            })
          ),
        };

        const nowMs = Date.now();
        const listings = (rows ?? [])
          .map((row) => mapRowToListingAndSeller(row as Record<string, unknown>, true).listing)
          .filter((l) => {
            if (l.status === "active" && l.expiresAt && Date.parse(l.expiresAt) < nowMs) {
              return false;
            }
            return true;
          });

        return { seller, listings, source: "supabase" };
      }
    } catch (err) {
      console.error("fetchShopBySlugWithFallback error:", err);
    }
  }

  return null;
}

/**
 * Fetches all listings owned by a logged-in seller (for /dashboard management).
 */
export async function fetchSellerListings(sellerId: string): Promise<Listing[]> {
  const supabase = createSupabaseAdminClient();
  if (!supabase || sellerId.startsWith("line:") || sellerId.startsWith("google:")) return [];

  const { data: rows, error } = await supabase
    .from("listings")
    .select(LISTING_SELECT_FULL)
    .eq("seller_id", sellerId)
    .neq("status", "hidden")
    .order("created_at", { ascending: false })
    .limit(200);

  if (error || !rows) return [];
  return (rows as Record<string, unknown>[]).map(
    (row) => mapRowToListingAndSeller(row, true).listing
  );
}
