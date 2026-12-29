import { NextRequest, NextResponse } from "next/server";
import { authorizeAdminOrApiKey } from "@/lib/auth/admin-api";
import { logAuditEvent } from "@/lib/audit";
import { isUuidString } from "@/lib/listing-utils";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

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

  const qRaw = (req.nextUrl.searchParams.get("q") ?? "").trim();
  const qSafe = qRaw.replace(/[,()*]/g, " ").trim().slice(0, 80);
  const statusFilter = req.nextUrl.searchParams.get("status") ?? "";
  const featuredFilter = req.nextUrl.searchParams.get("featured") ?? "";

  let query = admin
    .from("listings")
    .select(
      `
      id, public_code, vertical_id, seller_id, title, price_thb, price_type,
      status, province, is_featured, featured_until, view_count, contact_click_count,
      created_at, last_bumped_at,
      entity:catalog_entities(slug, name_th),
      media:listing_media(webp_urls, sort_order),
      seller:profiles!listings_seller_id_fkey(display_name, shop_slug, plan_tier, visibility_status)
    `
    )
    .order("created_at", { ascending: false })
    .limit(120);

  if (["active", "paused", "sold", "hidden", "flagged"].includes(statusFilter)) {
    query = query.eq("status", statusFilter);
  }
  if (featuredFilter === "1") {
    query = query.eq("is_featured", true);
  }
  if (qSafe) {
    if (/^\d+$/.test(qSafe)) {
      query = query.or(`public_code.eq.${Number(qSafe)},title.ilike.%${qSafe}%`);
    } else {
      query = query.ilike("title", `%${qSafe}%`);
    }
  }

  const { data: rows, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const listings = (rows ?? []).map((r) => {
    const rawEntity = Array.isArray(r.entity) ? r.entity[0] : r.entity;
    const entity = (rawEntity ?? {}) as { slug?: string; name_th?: string };
    const rawSeller = Array.isArray(r.seller) ? r.seller[0] : r.seller;
    const seller = (rawSeller ?? {}) as {
      display_name?: string;
      shop_slug?: string;
      plan_tier?: string;
      visibility_status?: string;
    };
    const mediaRows = Array.isArray(r.media) ? r.media : [];
    const sorted = [...mediaRows].sort(
      (a: { sort_order?: number }, b: { sort_order?: number }) =>
        (a.sort_order ?? 0) - (b.sort_order ?? 0)
    );
    const first = sorted[0] as
      | { webp_urls?: { thumb?: string; full?: string; public?: string } }
      | undefined;

    return {
      uuid: String(r.id),
      id: String(r.public_code ?? r.id),
      title: String(r.title ?? ""),
      priceThb: Number(r.price_thb ?? 0),
      priceType: String(r.price_type ?? "fixed"),
      status: String(r.status ?? "active"),
      province: String(r.province ?? ""),
      isFeatured: Boolean(r.is_featured),
      featuredUntil: r.featured_until ? String(r.featured_until) : null,
      viewCount: Number(r.view_count ?? 0),
      contactClickCount: Number(r.contact_click_count ?? 0),
      entitySlug: String(entity.slug ?? "rian-kanajarn"),
      entityName: String(entity.name_th ?? ""),
      thumbUrl: String(
        first?.webp_urls?.thumb ||
          first?.webp_urls?.full ||
          first?.webp_urls?.public ||
          ""
      ),
      sellerName: String(seller.display_name ?? "ร้านค้า"),
      sellerSlug: String(seller.shop_slug ?? ""),
      sellerVisibility: String(seller.visibility_status ?? "normal"),
      createdAt: String(r.created_at),
    };
  });

  return NextResponse.json({ listings });
}

interface PatchListingBody {
  uuid?: string;
  status?: "active" | "paused" | "sold" | "hidden" | "flagged";
  isFeatured?: boolean;
  featuredDays?: number;
  entitySlug?: string;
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

  const body = (await req.json().catch(() => ({}))) as PatchListingBody;
  const uuid = String(body.uuid ?? "").trim();
  if (!isUuidString(uuid)) {
    return NextResponse.json({ error: "รหัสประกาศไม่ถูกต้อง" }, { status: 400 });
  }

  const { data: existing } = await admin
    .from("listings")
    .select("id, public_code, vertical_id, title, status, is_featured")
    .eq("id", uuid)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ error: "ไม่พบประกาศนี้" }, { status: 404 });
  }

  const patch: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (
    body.status &&
    ["active", "paused", "sold", "hidden", "flagged"].includes(body.status)
  ) {
    patch.status = body.status;
  }

  if (typeof body.isFeatured === "boolean") {
    patch.is_featured = body.isFeatured;
    if (body.isFeatured) {
      const days = Math.min(365, Math.max(1, Number(body.featuredDays ?? 7)));
      patch.featured_until = new Date(
        Date.now() + days * 24 * 60 * 60 * 1000
      ).toISOString();
    } else {
      patch.featured_until = null;
    }
  }

  if (typeof body.entitySlug === "string" && body.entitySlug.trim()) {
    const { data: entityRow } = await admin
      .from("catalog_entities")
      .select("id")
      .eq("vertical_id", existing.vertical_id)
      .eq("slug", body.entitySlug.trim())
      .maybeSingle();
    if (!entityRow) {
      return NextResponse.json({ error: "ไม่พบหมวดหมู่ที่เลือก" }, { status: 400 });
    }
    patch.entity_id = entityRow.id;
  }

  const { error } = await admin.from("listings").update(patch).eq("id", uuid);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  void logAuditEvent(req, {
    actorId: auth.actorId,
    eventType: "admin.listing_moderate",
    targetType: "listing",
    targetId: String(existing.public_code ?? existing.id),
    meta: { title: existing.title, patch, via: auth.via },
  });

  return NextResponse.json({ ok: true, patch });
}
