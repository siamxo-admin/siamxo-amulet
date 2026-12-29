import { NextRequest, NextResponse } from "next/server";
import { isAdminProfileRecord, isAdminSession } from "@/lib/auth/admin";
import { getCurrentSession } from "@/lib/auth/session";
import { logAuditEvent } from "@/lib/audit";
import { isUuidString } from "@/lib/listing-utils";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session || !isAdminSession(session)) {
    return NextResponse.json({ error: "เฉพาะผู้ดูแลระบบเท่านั้น" }, { status: 403 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  }

  const qRaw = (req.nextUrl.searchParams.get("q") ?? "").trim();
  const qSafe = qRaw.replace(/[,()*]/g, " ").trim().slice(0, 80);
  const statusFilter = req.nextUrl.searchParams.get("status") ?? "";
  const tierFilter = req.nextUrl.searchParams.get("tier") ?? "";

  let query = admin
    .from("profiles")
    .select(
      "id, display_name, shop_slug, google_email, phone_public, line_id_public, line_user_id, province, kyc_status, plan_tier, plan_expires_at, visibility_status, restriction_note, created_at"
    )
    .order("created_at", { ascending: false })
    .limit(120);

  if (["normal", "restricted", "suspended"].includes(statusFilter)) {
    query = query.eq("visibility_status", statusFilter);
  }
  if (["free", "pro", "premium", "premium_plus", "admin"].includes(tierFilter)) {
    query = query.eq("plan_tier", tierFilter);
  }
  if (qSafe) {
    query = query.or(
      `display_name.ilike.%${qSafe}%,shop_slug.ilike.%${qSafe}%,google_email.ilike.%${qSafe}%,phone_public.ilike.%${qSafe}%,line_id_public.ilike.%${qSafe}%`
    );
  }

  const { data: profiles, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const ids = (profiles ?? []).map((p) => String(p.id));
  const countsMap = new Map<string, { total: number; active: number }>();

  if (ids.length > 0) {
    const { data: listingRows } = await admin
      .from("listings")
      .select("seller_id, status")
      .in("seller_id", ids)
      .neq("status", "hidden");

    for (const r of listingRows ?? []) {
      const sid = String(r.seller_id);
      const prev = countsMap.get(sid) ?? { total: 0, active: 0 };
      prev.total += 1;
      if (r.status === "active") prev.active += 1;
      countsMap.set(sid, prev);
    }
  }

  const users = (profiles ?? []).map((p) => {
    const c = countsMap.get(String(p.id)) ?? { total: 0, active: 0 };
    const isAdminAccount = isAdminProfileRecord({
      googleEmail: p.google_email ? String(p.google_email) : null,
      lineUserId: p.line_user_id ? String(p.line_user_id) : null,
    });
    return {
      id: String(p.id),
      displayName: String(p.display_name ?? ""),
      shopSlug: String(p.shop_slug ?? ""),
      email: p.google_email ? String(p.google_email) : "",
      phone: p.phone_public ? String(p.phone_public) : "",
      lineId: p.line_id_public ? String(p.line_id_public) : "",
      hasLineLogin: Boolean(p.line_user_id),
      province: p.province ? String(p.province) : "",
      kycStatus: String(p.kyc_status ?? "unverified"),
      planTier: isAdminAccount ? "admin" : String(p.plan_tier ?? "free"),
      isAdminAccount,
      planExpiresAt: p.plan_expires_at ? String(p.plan_expires_at) : null,
      visibilityStatus: String(p.visibility_status ?? "normal"),
      restrictionNote: p.restriction_note ? String(p.restriction_note) : null,
      createdAt: String(p.created_at),
      listingCount: c.total,
      activeCount: c.active,
    };
  });

  return NextResponse.json({ users });
}

interface PatchUserBody {
  userId?: string;
  visibilityStatus?: "normal" | "restricted" | "suspended";
  restrictionNote?: string;
  planTier?: "free" | "pro" | "premium" | "premium_plus";
  planDays?: number;
}

export async function PATCH(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session || !isAdminSession(session)) {
    return NextResponse.json({ error: "เฉพาะผู้ดูแลระบบเท่านั้น" }, { status: 403 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  }

  const body = (await req.json().catch(() => ({}))) as PatchUserBody;
  const userId = String(body.userId ?? "").trim();
  if (!isUuidString(userId)) {
    return NextResponse.json({ error: "รหัสสมาชิกไม่ถูกต้อง" }, { status: 400 });
  }

  const { data: existing } = await admin
    .from("profiles")
    .select("id, display_name, google_email, line_user_id, visibility_status, plan_tier, plan_expires_at")
    .eq("id", userId)
    .maybeSingle();
  if (!existing) {
    return NextResponse.json({ error: "ไม่พบสมาชิกนี้" }, { status: 404 });
  }

  const targetIsAdmin = isAdminProfileRecord({
    googleEmail: existing.google_email ? String(existing.google_email) : null,
    lineUserId: existing.line_user_id ? String(existing.line_user_id) : null,
  });
  if (
    targetIsAdmin &&
    body.visibilityStatus &&
    body.visibilityStatus !== "normal"
  ) {
    return NextResponse.json(
      { error: "ไม่สามารถระงับหรือลดการมองเห็นบัญชีผู้ดูแลระบบได้" },
      { status: 400 }
    );
  }

  const patch: Record<string, unknown> = {};
  const eventTypes: string[] = [];

  if (
    body.visibilityStatus &&
    ["normal", "restricted", "suspended"].includes(body.visibilityStatus)
  ) {
    patch.visibility_status = body.visibilityStatus;
    if (body.visibilityStatus === "normal") {
      patch.restriction_note = null;
      patch.restricted_at = null;
      eventTypes.push("admin.user_restore");
    } else {
      patch.restriction_note =
        String(body.restrictionNote ?? "").trim().slice(0, 400) ||
        (body.visibilityStatus === "suspended"
          ? "ระงับบัญชีโดยผู้ดูแลระบบ"
          : "ลดการมองเห็นชั่วคราวโดยผู้ดูแลระบบ");
      patch.restricted_at = new Date().toISOString();
      eventTypes.push(
        body.visibilityStatus === "suspended"
          ? "admin.user_ban"
          : "admin.user_restrict"
      );
    }
  }

  if (
    body.planTier &&
    ["free", "pro", "premium", "premium_plus"].includes(body.planTier)
  ) {
    patch.plan_tier = body.planTier;
    if (body.planTier === "free") {
      patch.plan_expires_at = null;
    } else {
      const days = Math.min(730, Math.max(1, Number(body.planDays ?? 30)));
      patch.plan_expires_at = new Date(
        Date.now() + days * 24 * 60 * 60 * 1000
      ).toISOString();
    }
    eventTypes.push("admin.user_plan_set");
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "ไม่มีข้อมูลที่ต้องอัปเดต" }, { status: 400 });
  }

  const { error } = await admin.from("profiles").update(patch).eq("id", userId);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  void logAuditEvent(req, {
    actorId: session.userId,
    eventType: eventTypes.join(",") || "admin.user_update",
    targetType: "profile",
    targetId: userId,
    meta: {
      displayName: existing.display_name,
      previousVisibility: existing.visibility_status,
      previousPlan: existing.plan_tier,
      patch,
    },
  });

  return NextResponse.json({
    ok: true,
    visibilityStatus: patch.visibility_status ?? existing.visibility_status,
    planTier: patch.plan_tier ?? existing.plan_tier,
    planExpiresAt:
      patch.plan_expires_at !== undefined
        ? patch.plan_expires_at
        : existing.plan_expires_at,
  });
}
