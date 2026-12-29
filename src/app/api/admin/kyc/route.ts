import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { isAdminSession } from "@/lib/auth/admin";
import { logAuditEvent, PRIVATE_KYC_BUCKET } from "@/lib/audit";
import { notifySeller } from "@/lib/notifications";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export async function GET() {
  const session = await getCurrentSession();
  if (!session || !isAdminSession(session)) {
    return NextResponse.json({ error: "เฉพาะผู้ดูแลระบบเท่านั้น" }, { status: 403 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  }

  const { data: rows, error } = await admin
    .from("kyc_submissions")
    .select(
      "id, user_id, method, legal_name, id_last4, bank_name, selfie_path, id_card_path, consent_at, submitted_ip, status, admin_note, created_at, reviewed_at"
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const userIds = Array.from(new Set((rows ?? []).map((r) => r.user_id).filter(Boolean)));
  const profileMap = new Map<string, { display_name: string; shop_slug: string | null }>();
  if (userIds.length > 0) {
    const { data: profiles } = await admin
      .from("profiles")
      .select("id, display_name, shop_slug")
      .in("id", userIds);
    for (const p of profiles ?? []) {
      profileMap.set(p.id, { display_name: p.display_name, shop_slug: p.shop_slug });
    }
  }

  const submissions = await Promise.all(
    (rows ?? []).map(async (r) => {
      const [selfieSign, idSign] = await Promise.all([
        r.selfie_path
          ? admin.storage.from(PRIVATE_KYC_BUCKET).createSignedUrl(r.selfie_path, 900)
          : Promise.resolve({ data: null }),
        r.id_card_path
          ? admin.storage.from(PRIVATE_KYC_BUCKET).createSignedUrl(r.id_card_path, 900)
          : Promise.resolve({ data: null }),
      ]);
      const p = profileMap.get(r.user_id);
      return {
        id: r.id,
        userId: r.user_id,
        shopName: p?.display_name || "ร้านค้า",
        shopSlug: p?.shop_slug || null,
        method: r.method,
        legalName: r.legal_name,
        idLast4: r.id_last4,
        bankName: r.bank_name,
        selfieUrl: selfieSign.data?.signedUrl || null,
        idCardUrl: idSign.data?.signedUrl || null,
        idCardDeleted: !r.id_card_path,
        consentAt: r.consent_at,
        submittedIp: r.submitted_ip,
        status: r.status,
        adminNote: r.admin_note,
        createdAt: r.created_at,
        reviewedAt: r.reviewed_at,
      };
    })
  );

  return NextResponse.json({ submissions });
}

export async function PATCH(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session || !isAdminSession(session)) {
    return NextResponse.json({ error: "เฉพาะผู้ดูแลระบบเท่านั้น" }, { status: 403 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    id?: string;
    action?: "approve" | "reject";
    note?: string;
  };
  const submissionId = String(body.id ?? "").trim();
  const action = body.action;
  const note = String(body.note ?? "").trim().slice(0, 500);

  if (!submissionId || (action !== "approve" && action !== "reject")) {
    return NextResponse.json({ error: "คำสั่งไม่ถูกต้อง" }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  }

  const { data: sub, error: fetchErr } = await admin
    .from("kyc_submissions")
    .select("id, user_id, legal_name, id_last4, id_card_hash, bank_name, id_card_path")
    .eq("id", submissionId)
    .maybeSingle();

  if (fetchErr || !sub) {
    return NextResponse.json({ error: "ไม่พบคำขอ KYC นี้" }, { status: 404 });
  }

  const now = new Date().toISOString();

  // ALWAYS delete the temporary ID card image from Storage immediately after review (PDPA Zero-ID-Retention)
  if (sub.id_card_path) {
    await admin.storage.from(PRIVATE_KYC_BUCKET).remove([sub.id_card_path]).catch(() => {});
  }

  const reviewerUuid =
    !session.userId.startsWith("line:") && !session.userId.startsWith("google:")
      ? session.userId
      : null;

  await admin
    .from("kyc_submissions")
    .update({
      status: action === "approve" ? "approved" : "rejected",
      id_card_path: null,
      admin_note: note || null,
      reviewed_by: reviewerUuid,
      reviewed_at: now,
    })
    .eq("id", submissionId);

  if (action === "approve") {
    const { error: pErr } = await admin
      .from("profiles")
      .update({
        kyc_status: "verified",
        kyc_verified_at: now,
        kyc_method: "manual",
        verified_legal_name: sub.legal_name,
        id_card_last4: sub.id_last4,
        id_card_hash: sub.id_card_hash,
        kyc_bank_name: sub.bank_name,
      })
      .eq("id", sub.user_id);

    if (pErr) {
      return NextResponse.json({ error: pErr.message }, { status: 500 });
    }
  } else {
    await admin
      .from("profiles")
      .update({ kyc_status: "rejected" })
      .eq("id", sub.user_id);
  }

  void logAuditEvent(req, {
    actorId: session.userId,
    eventType: action === "approve" ? "kyc_approve" : "kyc_reject",
    targetType: "kyc",
    targetId: submissionId,
    meta: { targetUserId: sub.user_id, idCardDeleted: Boolean(sub.id_card_path) },
  });

  void notifySeller(sub.user_id, {
    title:
      action === "approve"
        ? "ยืนยันตัวตน (KYC) ผ่านแล้ว"
        : "คำขอยืนยันตัวตน (KYC) ไม่ผ่านการอนุมัติ",
    body:
      action === "approve"
        ? "ร้านของคุณได้รับป้ายยืนยันตัวตน (KYC) เรียบร้อยแล้ว และระบบได้ลบรูปบัตรประชาชนออกจากเซิร์ฟเวอร์แล้วครับ"
        : `เหตุผล: ${note || "กรุณาตรวจสอบภาพถ่ายและส่งใหม่อีกครั้ง"}`,
    linkPath: "/dashboard/kyc",
  });

  return NextResponse.json({
    ok: true,
    status: action === "approve" ? "approved" : "rejected",
    idCardDeleted: true,
  });
}
