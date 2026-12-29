import { NextRequest, NextResponse } from "next/server";
import { isAdminSession } from "@/lib/auth/admin";
import { getCurrentSession } from "@/lib/auth/session";
import { guessRegionFromProvince, isUuidString } from "@/lib/listing-utils";
import {
  computeListingExpiresAt,
  getPlanLimits,
  resolveEffectivePlanTier,
} from "@/lib/plans";
import { logAuditEvent } from "@/lib/audit";
import {
  formatDurationRemainingThai,
  getUserBumpStatus,
  type UserBumpStatus,
} from "@/lib/bump-quota";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

async function findOwnedListing(
  admin: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  idOrCode: string,
  sellerId: string
) {
  const isNumeric = /^\d+$/.test(idOrCode);
  if (!isNumeric && !isUuidString(idOrCode)) return null;

  const query = admin
    .from("listings")
    .select(
      "id, public_code, vertical_id, seller_id, status, expires_at, title, description, price_thb, price_type, province, region, attributes, tags, entity:catalog_entities(slug), media:listing_media(id, r2_key, webp_urls, sort_order, phash)"
    )
    .eq("seller_id", sellerId);

  const { data } = isNumeric
    ? await query.eq("public_code", Number(idOrCode)).maybeSingle()
    : await query.eq("id", idOrCode).maybeSingle();
  return data;
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบก่อน" }, { status: 401 });
  }
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ระบบฐานข้อมูลยังไม่พร้อม" }, { status: 503 });
  }

  const { id } = await context.params;
  const existing = await findOwnedListing(admin, id, session.userId);
  if (!existing) {
    return NextResponse.json({ error: "ไม่พบประกาศหรือไม่มีสิทธิ์แก้ไข" }, { status: 404 });
  }

  const entityRaw = (existing.entity ?? {}) as { slug?: string };
  const mediaRows = Array.isArray(existing.media) ? existing.media : [];
  const media = [...mediaRows]
    .sort(
      (a: { sort_order?: number }, b: { sort_order?: number }) =>
        (a.sort_order ?? 0) - (b.sort_order ?? 0)
    )
    .map((m: { id: string; r2_key?: string; webp_urls?: { public?: string; full?: string; thumb?: string }; phash?: string | null }) => ({
      id: String(m.id),
      path: String(m.r2_key ?? ""),
      fullUrl: String(m.webp_urls?.full || m.webp_urls?.public || m.webp_urls?.thumb || ""),
      thumbUrl: String(m.webp_urls?.thumb || m.webp_urls?.full || m.webp_urls?.public || ""),
      phash: m.phash ? String(m.phash) : undefined,
    }))
    .filter((m) => Boolean(m.fullUrl));

  return NextResponse.json({
    listing: {
      id: String(existing.public_code ?? existing.id),
      uuid: String(existing.id),
      title: String(existing.title ?? ""),
      entitySlug: String(entityRaw.slug ?? "rian-kanajarn"),
      description: String(existing.description ?? ""),
      priceThb: Number(existing.price_thb ?? 0),
      priceType: (existing.price_type as "fixed" | "negotiable" | "call" | "show") ?? "fixed",
      status: String(existing.status ?? "active"),
      province: String(existing.province ?? "กรุงเทพมหานคร"),
      tags: Array.isArray(existing.tags) ? existing.tags.map(String) : [],
      attributes: (existing.attributes as Record<string, unknown>) ?? {},
      media,
    },
  });
}

interface EditListingMediaInput {
  path: string;
  fullUrl: string;
  thumbUrl?: string;
  phash?: string;
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบก่อน" }, { status: 401 });
  }
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ระบบฐานข้อมูลยังไม่พร้อม" }, { status: 503 });
  }

  const { id } = await context.params;
  const existing = await findOwnedListing(admin, id, session.userId);
  if (!existing) {
    return NextResponse.json({ error: "ไม่พบประกาศหรือไม่มีสิทธิ์แก้ไข" }, { status: 404 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    status?: "active" | "paused" | "sold" | "hidden";
    priceThb?: number;
    priceType?: "fixed" | "negotiable" | "call" | "show";
    title?: string;
    entitySlug?: string;
    description?: string;
    province?: string;
    tags?: string[];
    attributes?: Record<string, unknown>;
    contactPhone?: string;
    contactLineId?: string;
    media?: EditListingMediaInput[];
    bump?: boolean;
  };

  const { data: prof } = await admin
    .from("profiles")
    .select("visibility_status, plan_tier, plan_expires_at")
    .eq("id", session.userId)
    .maybeSingle();
  const adminFlag = isAdminSession(session);
  const effectiveTier = resolveEffectivePlanTier(
    prof?.plan_tier,
    prof?.plan_expires_at ? String(prof.plan_expires_at) : null,
    adminFlag
  );
  const limits = getPlanLimits(effectiveTier, adminFlag);

  const nowIso = new Date().toISOString();
  const patch: Record<string, unknown> = {
    updated_at: nowIso,
  };
  let nextExpiresAt: string | undefined;

  if (body.status && ["active", "paused", "sold", "hidden"].includes(body.status)) {
    if (body.status === "active") {
      if (prof?.visibility_status === "suspended" && !adminFlag) {
        return NextResponse.json(
          {
            error:
              "บัญชีของคุณอยู่ระหว่างระงับสิทธิ์ชั่วคราว ไม่สามารถเปิดขายประกาศได้ กรุณาส่งคำชี้แจงในหน้าบัญชีของฉัน",
          },
          { status: 403 }
        );
      }

      if (limits.maxActiveListings !== null) {
        const { count: otherActive } = await admin
          .from("listings")
          .select("id", { count: "exact", head: true })
          .eq("seller_id", session.userId)
          .eq("status", "active")
          .neq("id", existing.id)
          .or(`expires_at.is.null,expires_at.gt.${nowIso}`);
        if ((otherActive ?? 0) >= limits.maxActiveListings) {
          return NextResponse.json(
            {
              error: `แพ็กเกจ ${limits.labelTh} เปิดขายพร้อมกันได้สูงสุด ${limits.maxActiveListings} องค์ — กรุณาพักประกาศอื่นก่อนหรืออัปเกรดเป็น Premium`,
            },
            { status: 403 }
          );
        }
      }

      const existingExpiresMs = existing.expires_at
        ? Date.parse(String(existing.expires_at))
        : NaN;
      const wasExpired =
        Number.isFinite(existingExpiresMs) && existingExpiresMs < Date.now();

      if (existing.status !== "active" || wasExpired) {
        nextExpiresAt = computeListingExpiresAt(effectiveTier, adminFlag);
        patch.expires_at = nextExpiresAt;
      }
      // Only bump timestamp on genuine expiry renewal — prevents paused->active spam bypassing bump cooldown
      if (wasExpired) {
        patch.last_bumped_at = nowIso;
      }
    }
    patch.status = body.status;
    patch.sold_at = body.status === "sold" ? nowIso : null;
  }

  // Full edit fields (optional)
  if (typeof body.title === "string") {
    const cleanTitle = body.title.trim().slice(0, 160);
    if (!cleanTitle) {
      return NextResponse.json({ error: "กรุณากรอกหัวข้อประกาศ" }, { status: 400 });
    }
    patch.title = cleanTitle;
  }

  if (typeof body.description === "string") {
    patch.description = body.description.trim().slice(0, 4000);
  }

  if (
    body.priceType &&
    ["fixed", "negotiable", "call", "show"].includes(body.priceType)
  ) {
    patch.price_type = body.priceType;
    if (body.priceType === "call" || body.priceType === "show") {
      patch.price_thb = 0;
    }
  }

  if (typeof body.priceThb === "number" && Number.isFinite(body.priceThb) && body.priceThb >= 0) {
    const effectivePriceType = body.priceType ?? String(existing.price_type ?? "fixed");
    patch.price_thb =
      effectivePriceType === "call" || effectivePriceType === "show"
        ? 0
        : body.priceThb;
  }

  if (typeof body.province === "string" && body.province.trim()) {
    const cleanProv = body.province.trim();
    patch.province = cleanProv;
    patch.region = guessRegionFromProvince(cleanProv);
  }

  if (Array.isArray(body.tags)) {
    patch.tags = body.tags
      .map((t) => String(t).trim().slice(0, 30))
      .filter(Boolean)
      .slice(0, 8);
  }

  if (typeof body.entitySlug === "string" && body.entitySlug.trim()) {
    const { data: entityRow } = await admin
      .from("catalog_entities")
      .select("id")
      .eq("vertical_id", existing.vertical_id)
      .eq("slug", body.entitySlug.trim())
      .maybeSingle();
    if (entityRow?.id) {
      patch.entity_id = entityRow.id;
    }
  }

  if (
    body.attributes !== undefined ||
    body.contactPhone !== undefined ||
    body.contactLineId !== undefined
  ) {
    const prevAttrs = (existing.attributes as Record<string, unknown>) ?? {};
    const nextAttrs: Record<string, unknown> = {
      ...(body.attributes !== undefined ? body.attributes : prevAttrs),
    };
    if (body.contactPhone !== undefined) {
      const cleanPhone = String(body.contactPhone).trim();
      if (cleanPhone) nextAttrs.contactPhone = cleanPhone;
      else delete nextAttrs.contactPhone;
    } else if (prevAttrs.contactPhone && nextAttrs.contactPhone === undefined) {
      nextAttrs.contactPhone = prevAttrs.contactPhone;
    }
    if (body.contactLineId !== undefined) {
      const cleanLine = String(body.contactLineId).trim();
      if (cleanLine) nextAttrs.contactLineId = cleanLine;
      else delete nextAttrs.contactLineId;
    } else if (prevAttrs.contactLineId && nextAttrs.contactLineId === undefined) {
      nextAttrs.contactLineId = prevAttrs.contactLineId;
    }
    patch.attributes = nextAttrs;
  }

  let preBumpStatus: UserBumpStatus | null = null;
  if (body.bump) {
    preBumpStatus = await getUserBumpStatus(session.userId, effectiveTier, adminFlag);
    const listingKey = String(existing.public_code ?? existing.id);

    // 1. Per-listing cooldown check
    if (preBumpStatus.cooldownHours > 0) {
      const lastManualBump = preBumpStatus.itemLastBumpedAt[listingKey];
      if (lastManualBump) {
        const nextAllowedMs =
          Date.parse(lastManualBump) + preBumpStatus.cooldownHours * 60 * 60 * 1000;
        const remainingMs = nextAllowedMs - Date.now();
        if (remainingMs > 0) {
          return NextResponse.json(
            {
              error: `องค์นี้เพิ่งถูกดันประกาศไปแล้ว กรุณารออีก ${formatDurationRemainingThai(remainingMs)} จึงจะดันซ้ำได้`,
              code: "BUMP_COOLDOWN",
              nextAvailableAt: new Date(nextAllowedMs).toISOString(),
              bumpStatus: preBumpStatus,
            },
            { status: 429 }
          );
        }
      }
    }

    // 2. Daily shop bump quota check
    if (
      preBumpStatus.dailyLimit !== null &&
      preBumpStatus.usedToday >= preBumpStatus.dailyLimit
    ) {
      return NextResponse.json(
        {
          error: `คุณใช้สิทธิ์ดันประกาศครบโควต้าวันนี้แล้ว (${preBumpStatus.usedToday}/${preBumpStatus.dailyLimit} ครั้ง) — รอรีเซ็ตเวลา 00:00 น. หรืออัปเกรดแพ็กเกจ`,
          code: "BUMP_DAILY_LIMIT",
          nextAvailableAt: preBumpStatus.nextResetAt,
          bumpStatus: preBumpStatus,
        },
        { status: 429 }
      );
    }

    patch.last_bumped_at = nowIso;
  }

  // Validate media replacement before updating listing row
  let sanitizedMedia: EditListingMediaInput[] | null = null;
  if (Array.isArray(body.media)) {
    sanitizedMedia = body.media
      .filter((m) => m && typeof m.fullUrl === "string" && m.fullUrl.trim().length > 0)
      .slice(0, limits.maxPhotosPerListing)
      .map((m) => ({
        path: String(m.path ?? "").trim(),
        fullUrl: String(m.fullUrl).trim(),
        thumbUrl: m.thumbUrl ? String(m.thumbUrl).trim() : String(m.fullUrl).trim(),
        phash: m.phash ? String(m.phash) : undefined,
      }));
    if (sanitizedMedia.length === 0) {
      return NextResponse.json(
        { error: "ต้องมีรูปพระอย่างน้อย 1 รูปในประกาศ" },
        { status: 400 }
      );
    }
  }

  const { error } = await admin.from("listings").update(patch).eq("id", existing.id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (sanitizedMedia) {
    const { error: delErr } = await admin
      .from("listing_media")
      .delete()
      .eq("listing_id", existing.id);
    if (delErr) {
      return NextResponse.json(
        { error: `อัปเดตรูปภาพไม่สำเร็จ: ${delErr.message}` },
        { status: 500 }
      );
    }
    const mediaRows = sanitizedMedia.map((m, idx) => ({
      listing_id: existing.id,
      r2_key: m.path || `listings/existing-${idx}`,
      webp_urls: {
        public: m.fullUrl,
        full: m.fullUrl,
        thumb: m.thumbUrl || m.fullUrl,
      },
      sort_order: idx,
      phash: m.phash || null,
    }));
    const { error: insErr } = await admin.from("listing_media").insert(mediaRows);
    if (insErr) {
      return NextResponse.json(
        { error: `บันทึกรูปภาพใหม่ไม่สำเร็จ: ${insErr.message}` },
        { status: 500 }
      );
    }
  }

  const auditPromise = logAuditEvent(req, {
    actorId: session.userId,
    eventType: body.bump ? "listing_bump" : "listing_update",
    targetType: "listing",
    targetId: String(existing.public_code ?? existing.id),
    meta: {
      status: body.status ?? existing.status,
      editedFields: Object.keys(body),
    },
  });

  let updatedBumpStatus: UserBumpStatus | undefined;
  if (body.bump) {
    await auditPromise;
    const listingKey = String(existing.public_code ?? existing.id);
    if (preBumpStatus) {
      const nextUsed = preBumpStatus.usedToday + 1;
      updatedBumpStatus = {
        ...preBumpStatus,
        usedToday: nextUsed,
        remainingToday:
          preBumpStatus.dailyLimit === null
            ? null
            : Math.max(0, preBumpStatus.dailyLimit - nextUsed),
        itemLastBumpedAt:
          preBumpStatus.cooldownHours > 0
            ? { ...preBumpStatus.itemLastBumpedAt, [listingKey]: nowIso }
            : preBumpStatus.itemLastBumpedAt,
      };
    }
  } else {
    void auditPromise;
  }

  return NextResponse.json({
    ok: true,
    id: String(existing.public_code ?? existing.id),
    status: body.status ?? existing.status,
    expiresAt: nextExpiresAt,
    ...(updatedBumpStatus ? { bumpStatus: updatedBumpStatus } : {}),
  });
}

/**
 * Soft-deletes a listing (sets status = 'hidden') instead of hard-deleting
 * so transaction evidence remains preserved internally for dispute/subpoena traceability.
 */
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบก่อน" }, { status: 401 });
  }
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ระบบฐานข้อมูลยังไม่พร้อม" }, { status: 503 });
  }

  const { id } = await context.params;
  const existing = await findOwnedListing(admin, id, session.userId);
  if (!existing) {
    return NextResponse.json({ error: "ไม่พบประกาศหรือไม่มีสิทธิ์ลบ" }, { status: 404 });
  }

  const { error } = await admin
    .from("listings")
    .update({ status: "hidden", updated_at: new Date().toISOString() })
    .eq("id", existing.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  void logAuditEvent(req, {
    actorId: session.userId,
    eventType: "listing_soft_delete",
    targetType: "listing",
    targetId: String(existing.public_code ?? existing.id),
    meta: { previousStatus: existing.status },
  });

  return NextResponse.json({ ok: true });
}
