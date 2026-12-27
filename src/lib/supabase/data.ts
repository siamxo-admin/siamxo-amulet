import { getActiveVertical } from "@/config/verticals";
import { MOCK_LISTINGS, MOCK_SELLERS } from "@/data/mock-listings";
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
    return { source: "mock", listings: MOCK_LISTINGS, sellers: MOCK_SELLERS };
  }

  try {
    const { data: rows, error } = await supabase
      .from("listings")
      .select(
        `
        id, public_code, title, description, price_thb, price_type, status,
        province, region, attributes, tags, is_featured, featured_until,
        last_bumped_at, created_at, view_count, contact_click_count,
        seller_id,
        entity:catalog_entities(slug),
        media:listing_media(id, r2_key, webp_urls, sort_order),
        seller:profiles(id, shop_slug, display_name, province, kyc_status, created_at, rating_avg, review_count, completed_sales, phone_public, line_id_public, bio)
      `
      )
      .in("status", ["active", "sold"])
      .order("is_featured", { ascending: false })
      .order("last_bumped_at", { ascending: false })
      .limit(100);

    if (error || !rows || rows.length === 0) {
      return { source: "mock", listings: MOCK_LISTINGS, sellers: MOCK_SELLERS };
    }

    const sellerMap = new Map<string, Seller>();
    const listings: Listing[] = rows.map((r: Record<string, unknown>) => {
      const sellerRaw = (r.seller ?? {}) as Record<string, unknown>;
      const sellerId = String(sellerRaw.id ?? r.seller_id ?? "seller-siamxo");
      if (!sellerMap.has(sellerId)) {
        sellerMap.set(sellerId, {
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
          phone: String(sellerRaw.phone_public ?? ""),
          lineId: String(sellerRaw.line_id_public ?? ""),
          bio: String(sellerRaw.bio ?? ""),
          avatarColor: "#D4472C",
        });
      }

      const mediaRows = Array.isArray(r.media) ? r.media : [];
      const media: ListingMedia[] =
        mediaRows.length > 0
          ? mediaRows
              .sort((a: { sort_order?: number }, b: { sort_order?: number }) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
              .map((m: { id: string; webp_urls?: { public?: string } }) => ({
                id: String(m.id),
                url: String(m.webp_urls?.public ?? ""),
                label: "รูปถ่ายจริง",
                tone: "clay" as const,
                stampText: String(r.title ?? "").slice(0, 18),
              }))
          : [
              {
                id: `fallback-${String(r.id)}`,
                url: "",
                label: "ด้านหน้า",
                tone: "clay",
                stampText: String(r.title ?? "").slice(0, 18),
              },
            ];

      const entityRaw = (r.entity ?? {}) as { slug?: string };
      return {
        id: String(r.public_code ?? r.id),
        verticalSlug: "amulet",
        entitySlug: String(entityRaw.slug ?? "phra-somdej"),
        sellerId,
        title: String(r.title ?? ""),
        description: String(r.description ?? ""),
        priceThb: Number(r.price_thb ?? 0),
        priceType: (r.price_type as Listing["priceType"]) ?? "fixed",
        status: (r.status as Listing["status"]) ?? "active",
        province: String(r.province ?? "กรุงเทพมหานคร"),
        region: String(r.region ?? "ภาคกลาง"),
        attributes: (r.attributes as Listing["attributes"]) ?? {},
        media,
        isFeatured: Boolean(r.is_featured),
        featuredUntil: r.featured_until ? String(r.featured_until) : undefined,
        lastBumpedAt: String(r.last_bumped_at ?? r.created_at ?? new Date().toISOString()),
        createdAt: String(r.created_at ?? new Date().toISOString()),
        viewCount: Number(r.view_count ?? 0),
        contactClickCount: Number(r.contact_click_count ?? 0),
        tags: Array.isArray(r.tags) ? r.tags.map(String) : [],
      };
    });

    return {
      source: "supabase",
      listings,
      sellers: Array.from(sellerMap.values()),
    };
  } catch (err) {
    console.error("Supabase listings fetch error:", err);
    return { source: "mock", listings: MOCK_LISTINGS, sellers: MOCK_SELLERS };
  }
}
