import { NextRequest, NextResponse } from "next/server";
import { isAdminSession } from "@/lib/auth/admin";
import { getCurrentSession } from "@/lib/auth/session";
import { getBillingCycleDays, type BillingCycle, type PaidPlanTier } from "@/lib/plans";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { logAuditEvent } from "@/lib/audit";
import { notifySeller } from "@/lib/notifications";

const PAYMENTS_BUCKET = "siamxo-payments";
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET() {
  const session = await getCurrentSession();
  if (!session || !isAdminSession(session)) {
    return NextResponse.json({ error: "ไม่มีสิทธิ์เข้าถึง" }, { status: 403 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ไม่สามารถเชื่อมต่อฐานข้อมูลได้" }, { status: 503 });
  }

  const { data, error } = await admin
    .from("subscription_payments")
    .select(
      `
      id, profile_id, target_plan, billing_cycle, amount_thb, slip_path,
      transfer_note, status, admin_note, reviewed_at, created_at,
      profile:profiles!subscription_payments_profile_id_fkey(
        id, display_name, shop_slug, google_email, phone_public, line_id_public, plan_tier, plan_expires_at
      )
    `
    )
    .order("created_at", { ascending: false })
    .limit(60);

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message || "โหลดรายการไม่สำเร็จ" },
      { status: 500 }
    );
  }

  // Generate short-lived signed URLs (10 min) for slip inspection
  const rows = await Promise.all(
    data.map(async (r) => {
      let slipSignedUrl: string | null = null;
      if (r.slip_path) {
        const { data: signed } = await admin.storage
          .from(PAYMENTS_BUCKET)
          .createSignedUrl(String(r.slip_path), 600);
        slipSignedUrl = signed?.signedUrl ?? null;
      }
      const rawP = Array.isArray(r.profile) ? r.profile[0] : r.profile;
      const p = (rawP ?? {}) as unknown as Record<string, unknown>;
      return {
        id: String(r.id),
        profileId: String(r.profile_id),
        displayName: String(p.display_name ?? "สมาชิก"),
        shopSlug: String(p.shop_slug ?? ""),
        email: p.google_email ? String(p.google_email) : "",
        phone: p.phone_public ? String(p.phone_public) : "",
        lineId: p.line_id_public ? String(p.line_id_public) : "",
        currentPlanTier: String(p.plan_tier ?? "free"),
        currentPlanExpiresAt: p.plan_expires_at ? String(p.plan_expires_at) : null,
        targetPlan: String(r.target_plan) as PaidPlanTier,
        billingCycle: String(r.billing_cycle) as BillingCycle,
        amountThb: Number(r.amount_thb),
        transferNote: String(r.transfer_note ?? ""),
        status: String(r.status),
        adminNote: r.admin_note ? String(r.admin_note) : null,
        reviewedAt: r.reviewed_at ? String(r.reviewed_at) : null,
        createdAt: String(r.created_at),
        slipSignedUrl,
      };
    })
  );

  return NextResponse.json({ payments: rows });
}

interface ReviewPaymentBody {
  paymentId: string;
  decision: "approve" | "reject";
  adminNote?: string;
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session || !isAdminSession(session)) {
    return NextResponse.json({ error: "ไม่มีสิทธิ์ดำเนินการ" }, { status: 403 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ไม่สามารถเชื่อมต่อฐานข้อมูลได้" }, { status: 503 });
  }

  const body = (await req.json().catch(() => ({}))) as ReviewPaymentBody;
  const paymentId = String(body.paymentId ?? "");
  const decision = body.decision;
  const adminNote = String(body.adminNote ?? "").trim().slice(0, 300);

  if (!UUID_RE.test(paymentId) || (decision !== "approve" && decision !== "reject")) {
    return NextResponse.json({ error: "ข้อมูลคำขอไม่ถูกต้อง" }, { status: 400 });
  }

  const { data: payRow } = await admin
    .from("subscription_payments")
    .select("id, profile_id, target_plan, billing_cycle, amount_thb, status")
    .eq("id", paymentId)
    .maybeSingle();

  if (!payRow) {
    return NextResponse.json({ error: "ไม่พบรายการแจ้งโอนนี้" }, { status: 404 });
  }
  if (payRow.status !== "pending") {
    return NextResponse.json({ error: "รายการนี้ได้รับการตรวจสอบไปแล้ว" }, { status: 409 });
  }

  const nowIso = new Date().toISOString();

  if (decision === "approve") {
    const targetPlan = String(payRow.target_plan) as PaidPlanTier;
    const cycle = String(payRow.billing_cycle) as BillingCycle;
    const addDays = getBillingCycleDays(cycle);

    const { data: userRow } = await admin
      .from("profiles")
      .select("plan_tier, plan_expires_at")
      .eq("id", payRow.profile_id)
      .maybeSingle();

    // If renewing the same (or higher) active plan, stack days onto current expiry; otherwise start from now
    const currentExpMs = userRow?.plan_expires_at
      ? Date.parse(String(userRow.plan_expires_at))
      : 0;
    const baseMs =
      userRow?.plan_tier === targetPlan && currentExpMs > Date.now()
        ? currentExpMs
        : Date.now();
    const nextExpiresAt = new Date(
      baseMs + addDays * 24 * 60 * 60 * 1000
    ).toISOString();

    const { error: profErr } = await admin
      .from("profiles")
      .update({
        plan_tier: targetPlan,
        plan_expires_at: nextExpiresAt,
      })
      .eq("id", payRow.profile_id);

    if (profErr) {
      return NextResponse.json(
        { error: `อัปเดตสิทธิ์สมาชิกไม่สำเร็จ: ${profErr.message}` },
        { status: 500 }
      );
    }

    await admin
      .from("subscription_payments")
      .update({
        status: "approved",
        reviewed_by: UUID_RE.test(session.userId) ? session.userId : null,
        reviewed_at: nowIso,
        admin_note: adminNote || null,
      })
      .eq("id", paymentId);

    await logAuditEvent(req, {
      actorId: session.userId,
      eventType: "payment.approve",
      targetType: "subscription_payment",
      targetId: paymentId,
      meta: {
        profileId: payRow.profile_id,
        targetPlan,
        cycle,
        nextExpiresAt,
      },
    });

    void notifySeller(String(payRow.profile_id), {
      title: `อนุมัติแพ็กเกจ ${targetPlan.toUpperCase()} เรียบร้อยแล้ว`,
      body: `เปิดสิทธิ์ใช้งานได้ทันที หมดอายุวันที่ ${nextExpiresAt.slice(0, 10)}`,
      linkPath: "/dashboard",
    });

    return NextResponse.json({ ok: true, status: "approved", nextExpiresAt });
  }

  // Reject flow
  await admin
    .from("subscription_payments")
    .update({
      status: "rejected",
      reviewed_by: UUID_RE.test(session.userId) ? session.userId : null,
      reviewed_at: nowIso,
      admin_note: adminNote || "ไม่สามารถตรวจสอบยอดโอนได้ กรุณาตรวจสอบสลิปและส่งใหม่อีกครั้ง",
    })
    .eq("id", paymentId);

  await logAuditEvent(req, {
    actorId: session.userId,
    eventType: "payment.reject",
    targetType: "subscription_payment",
    targetId: paymentId,
    meta: { profileId: payRow.profile_id, adminNote },
  });

  void notifySeller(String(payRow.profile_id), {
    title: "ไม่สามารถอนุมัติสลิปโอนเงินได้",
    body: `เหตุผล: ${adminNote || "ไม่สามารถตรวจสอบยอดโอนได้ กรุณาตรวจสอบสลิปและส่งใหม่อีกครั้ง"}`,
    linkPath: "/pricing",
  });

  return NextResponse.json({ ok: true, status: "rejected" });
}
