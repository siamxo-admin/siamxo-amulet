import { NextRequest, NextResponse } from "next/server";
import { isAdminSession } from "@/lib/auth/admin";
import { getCurrentSession } from "@/lib/auth/session";
import {
  computeListingExpiresAt,
  getPlanLimits,
  resolveEffectivePlanTier,
} from "@/lib/plans";
import { logAuditEvent } from "@/lib/audit";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

async function findOwnedListing(
  admin: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  idOrCode: string,
  sellerId: string
) {
  const isNumeric = /^\d+$/.test(idOrCode);
  const query = admin
    .from("listings")
    .select("id, public_code, seller_id, status")
    .eq("seller_id", sellerId);

  const { data } = isNumeric
    ? await query.eq("public_code", Number(idOrCode)).maybeSingle()
    : await query.eq("id", idOrCode).maybeSingle();
  return data;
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
    bump?: boolean;
  };

  const nowIso = new Date().toISOString();
  const patch: Record<string, unknown> = {
    updated_at: nowIso,
  };
  let nextExpiresAt: string | undefined;

  if (body.status && ["active", "paused", "sold", "hidden"].includes(body.status)) {
    if (body.status === "active") {
      // Load seller's effective plan tier to enforce quota and assign a fresh expiry window
      const { data: prof } = await admin
        .from("profiles")
        .select("plan_tier, plan_expires_at")
        .eq("id", session.userId)
        .maybeSingle();
      const adminFlag = isAdminSession(session);
      const effectiveTier = resolveEffectivePlanTier(
        prof?.plan_tier,
        prof?.plan_expires_at ? String(prof.plan_expires_at) : null,
        adminFlag
      );
      const limits = getPlanLimits(effectiveTier, adminFlag);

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

      nextExpiresAt = computeListingExpiresAt(effectiveTier, adminFlag);
      patch.expires_at = nextExpiresAt;
      patch.last_bumped_at = nowIso;
    }
    patch.status = body.status;
    patch.sold_at = body.status === "sold" ? nowIso : null;
  }
  if (typeof body.priceThb === "number" && body.priceThb >= 0) {
    patch.price_thb = body.priceThb;
  }
  if (body.bump) {
    patch.last_bumped_at = nowIso;
  }

  const { error } = await admin.from("listings").update(patch).eq("id", existing.id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  void logAuditEvent(req, {
    actorId: session.userId,
    eventType: body.bump ? "listing_bump" : "listing_update",
    targetType: "listing",
    targetId: String(existing.public_code ?? existing.id),
    meta: { status: body.status ?? existing.status },
  });

  return NextResponse.json({
    ok: true,
    status: body.status ?? existing.status,
    expiresAt: nextExpiresAt,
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
