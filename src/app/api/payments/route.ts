import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { getCurrentSession } from "@/lib/auth/session";
import {
  getBillingCycleDays,
  getSubscriptionAmountThb,
  type BillingCycle,
  type PaidPlanTier,
} from "@/lib/plans";
import {
  buildPromptPayPayload,
  formatPromptPayDisplay,
} from "@/lib/promptpay";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { logAuditEvent } from "@/lib/audit";
import { notifyAdmins, notifySeller } from "@/lib/notifications";
import { verifyBankSlipAuto } from "@/lib/slip-verify";

const PAYMENTS_BUCKET = "siamxo-payments";
const MAX_SLIP_BYTES = 6 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getPromptPayConfig() {
  const promptPayId = (process.env.PROMPTPAY_ID || "").trim();
  const accountName = (process.env.PROMPTPAY_ACCOUNT_NAME || "SiamXO").trim();
  return {
    configured: Boolean(promptPayId && buildPromptPayPayload(promptPayId, 199)),
    promptPayId,
    displayId: promptPayId ? formatPromptPayDisplay(promptPayId) : "",
    accountName,
  };
}

export async function GET(req: NextRequest) {
  const planParam = req.nextUrl.searchParams.get("plan");
  const cycleParam = req.nextUrl.searchParams.get("cycle");

  const targetPlan: PaidPlanTier =
    planParam === "pro"
      ? "pro"
      : planParam === "premium_plus"
      ? "premium_plus"
      : "premium";
  const billingCycle: BillingCycle = cycleParam === "yearly" ? "yearly" : "monthly";
  const amountThb = getSubscriptionAmountThb(targetPlan, billingCycle);

  const cfg = getPromptPayConfig();
  let qrDataUrl: string | null = null;
  if (cfg.configured) {
    const payload = buildPromptPayPayload(cfg.promptPayId, amountThb);
    if (payload) {
      qrDataUrl = await QRCode.toDataURL(payload, {
        width: 360,
        margin: 2,
        color: { dark: "#141413", light: "#FFFFFF" },
      });
    }
  }

  const session = await getCurrentSession();
  let submissions: {
    id: string;
    targetPlan: string;
    billingCycle: string;
    amountThb: number;
    status: string;
    adminNote: string | null;
    createdAt: string;
  }[] = [];

  if (session && UUID_RE.test(session.userId)) {
    const admin = createSupabaseAdminClient();
    if (admin) {
      const { data } = await admin
        .from("subscription_payments")
        .select("id, target_plan, billing_cycle, amount_thb, status, admin_note, created_at")
        .eq("profile_id", session.userId)
        .order("created_at", { ascending: false })
        .limit(10);
      if (data) {
        submissions = data.map((r) => ({
          id: String(r.id),
          targetPlan: String(r.target_plan),
          billingCycle: String(r.billing_cycle),
          amountThb: Number(r.amount_thb),
          status: String(r.status),
          adminNote: r.admin_note ? String(r.admin_note) : null,
          createdAt: String(r.created_at),
        }));
      }
    }
  }

  return NextResponse.json({
    promptPayConfigured: cfg.configured,
    accountName: cfg.accountName,
    promptPayDisplay: cfg.displayId,
    targetPlan,
    billingCycle,
    amountThb,
    qrDataUrl,
    submissions,
  });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "กรุณาเข้าสู่ระบบก่อนแจ้งชำระเงิน" },
      { status: 401 }
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin || !UUID_RE.test(session.userId)) {
    return NextResponse.json(
      { error: "ไม่สามารถเชื่อมต่อฐานข้อมูลได้ในขณะนี้" },
      { status: 503 }
    );
  }

  try {
    const formData = await req.formData();
    const rawPlan = String(formData.get("targetPlan") ?? "");
    const rawCycle = String(formData.get("billingCycle") ?? "");
    const transferNote = String(formData.get("transferNote") ?? "").trim().slice(0, 240);
    const slipFile = formData.get("slip");

    if (rawPlan !== "pro" && rawPlan !== "premium" && rawPlan !== "premium_plus") {
      return NextResponse.json(
        { error: "กรุณาเลือกแพ็กเกจ Pro, Premium หรือ Premium+" },
        { status: 400 }
      );
    }
    if (rawCycle !== "monthly" && rawCycle !== "yearly") {
      return NextResponse.json({ error: "กรุณาเลือกรอบบิลรายเดือนหรือรายปี" }, { status: 400 });
    }
    if (!(slipFile instanceof File) || slipFile.size === 0) {
      return NextResponse.json({ error: "กรุณาแนบรูปสลิปการโอนเงิน" }, { status: 400 });
    }
    if (slipFile.size > MAX_SLIP_BYTES) {
      return NextResponse.json({ error: "ไฟล์สลิปต้องมีขนาดไม่เกิน 6 MB" }, { status: 400 });
    }
    if (!ALLOWED_MIME.has(slipFile.type)) {
      return NextResponse.json(
        { error: "รองรับเฉพาะไฟล์รูปภาพ JPG, PNG หรือ WebP เท่านั้น" },
        { status: 400 }
      );
    }

    const amountThb = getSubscriptionAmountThb(rawPlan, rawCycle);
    const ext =
      slipFile.type === "image/png"
        ? "png"
        : slipFile.type === "image/webp"
        ? "webp"
        : "jpg";
    const slipPath = `${session.userId}/${Date.now()}-${rawPlan}-${rawCycle}.${ext}`;
    const bytes = Buffer.from(await slipFile.arrayBuffer());

    const { error: uploadErr } = await admin.storage
      .from(PAYMENTS_BUCKET)
      .upload(slipPath, bytes, {
        contentType: slipFile.type,
        upsert: false,
      });

    if (uploadErr) {
      console.error("Payment slip upload error:", uploadErr.message);
      return NextResponse.json(
        { error: "อัปโหลดสลิปไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" },
        { status: 500 }
      );
    }

    // Try automatic SlipOK / EasySlip verification when configured
    const auto = await verifyBankSlipAuto({
      file: slipFile,
      fileName: slipFile.name,
      expectedAmountThb: amountThb,
    });

    if (auto.verified && auto.transRef) {
      const [{ count: dupSub }, { count: dupBoost }] = await Promise.all([
        admin
          .from("subscription_payments")
          .select("id", { count: "exact", head: true })
          .eq("trans_ref", auto.transRef),
        admin
          .from("boost_orders")
          .select("id", { count: "exact", head: true })
          .eq("trans_ref", auto.transRef),
      ]);
      if ((dupSub ?? 0) + (dupBoost ?? 0) > 0) {
        return NextResponse.json(
          { error: "สลิปนี้ถูกใช้งานไปแล้ว กรุณาใช้สลิปการโอนใหม่" },
          { status: 409 }
        );
      }
    }

    const nowIso = new Date().toISOString();
    const isAutoApproved = Boolean(auto.verified);

    const { data: created, error: insertErr } = await admin
      .from("subscription_payments")
      .insert({
        profile_id: session.userId,
        target_plan: rawPlan,
        billing_cycle: rawCycle,
        amount_thb: amountThb,
        slip_path: slipPath,
        transfer_note: transferNote,
        trans_ref: auto.transRef ?? null,
        auto_verified: isAutoApproved,
        status: isAutoApproved ? "approved" : "pending",
        admin_note: isAutoApproved
          ? `อนุมัติอัตโนมัติผ่าน ${auto.provider}`
          : auto.configured && auto.reason
          ? `รอแอดมินตรวจ (${auto.reason})`
          : null,
        reviewed_at: isAutoApproved ? nowIso : null,
      })
      .select("id, target_plan, billing_cycle, amount_thb, status, admin_note, created_at")
      .single();

    if (insertErr || !created) {
      await admin.storage.from(PAYMENTS_BUCKET).remove([slipPath]);
      return NextResponse.json(
        { error: "บันทึกข้อมูลการแจ้งโอนไม่สำเร็จ กรุณาลองใหม่" },
        { status: 500 }
      );
    }

    if (isAutoApproved) {
      const addDays = getBillingCycleDays(rawCycle);
      const { data: userRow } = await admin
        .from("profiles")
        .select("plan_tier, plan_expires_at")
        .eq("id", session.userId)
        .maybeSingle();
      const currentExpMs = userRow?.plan_expires_at
        ? Date.parse(String(userRow.plan_expires_at))
        : 0;
      const baseMs =
        userRow?.plan_tier === rawPlan && currentExpMs > Date.now()
          ? currentExpMs
          : Date.now();
      const nextExpiresAt = new Date(
        baseMs + addDays * 24 * 60 * 60 * 1000
      ).toISOString();

      await admin
        .from("profiles")
        .update({ plan_tier: rawPlan, plan_expires_at: nextExpiresAt })
        .eq("id", session.userId);

      void notifySeller(session.userId, {
        title: `อัปเกรดเป็น ${rawPlan.toUpperCase()} อัตโนมัติสำเร็จ`,
        body: `ตรวจสอบสลิปอัตโนมัติเรียบร้อยแล้ว หมดอายุวันที่ ${nextExpiresAt.slice(0, 10)}`,
        linkPath: "/dashboard",
      });

      void notifyAdmins({
        title: "อนุมัติสลิปอัตโนมัติสำเร็จ",
        body: `ผู้ขาย: ${session.displayName}\nแพ็กเกจ: ${rawPlan} (${rawCycle}) · ฿${amountThb.toLocaleString("th-TH")}\nRef: ${auto.transRef}`,
        linkPath: "/admin/payments",
      });
    } else {
      void notifyAdmins({
        title: "มีสลิปโอนเงินใหม่รอตรวจ",
        body: `ผู้ขาย: ${session.displayName}\nแพ็กเกจ: ${rawPlan} (${rawCycle}) · ฿${amountThb.toLocaleString("th-TH")}`,
        linkPath: "/admin/payments",
      });
    }

    await logAuditEvent(req, {
      actorId: session.userId,
      eventType: isAutoApproved ? "payment.auto_approved" : "payment.submit",
      targetType: "subscription_payment",
      targetId: String(created.id),
      meta: {
        targetPlan: rawPlan,
        billingCycle: rawCycle,
        amountThb,
        autoVerified: isAutoApproved,
      },
    });

    return NextResponse.json(
      {
        autoVerified: isAutoApproved,
        submission: {
          id: String(created.id),
          targetPlan: String(created.target_plan),
          billingCycle: String(created.billing_cycle),
          amountThb: Number(created.amount_thb),
          status: String(created.status),
          adminNote: created.admin_note ? String(created.admin_note) : null,
          createdAt: String(created.created_at),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/payments error:", err);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการส่งหลักฐานการโอนเงิน" },
      { status: 500 }
    );
  }
}
