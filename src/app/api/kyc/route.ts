import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { attachSessionCookie, getCurrentSession } from "@/lib/auth/session";
import {
  extractRequestMeta,
  hashThaiIdCard,
  logAuditEvent,
  PRIVATE_KYC_BUCKET,
  validateThaiIdCard,
} from "@/lib/audit";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { notifyAdmins } from "@/lib/notifications";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบก่อน" }, { status: 401 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  }

  const [{ data: profile }, { data: latest }] = await Promise.all([
    admin
      .from("profiles")
      .select("kyc_status, kyc_verified_at, verified_legal_name, id_card_last4, kyc_bank_name")
      .eq("id", session.userId)
      .maybeSingle(),
    admin
      .from("kyc_submissions")
      .select("id, status, legal_name, id_last4, bank_name, admin_note, created_at, reviewed_at")
      .eq("user_id", session.userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  return NextResponse.json({
    kycStatus: profile?.kyc_status ?? session.kycStatus,
    verifiedAt: profile?.kyc_verified_at ?? null,
    verifiedLegalName: profile?.verified_legal_name ?? null,
    idLast4: profile?.id_card_last4 ?? null,
    bankName: profile?.kyc_bank_name ?? null,
    latestSubmission: latest ?? null,
  });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบก่อน" }, { status: 401 });
  }
  if (session.userId.startsWith("line:") || session.userId.startsWith("google:")) {
    return NextResponse.json(
      { error: "บัญชีนี้ยังไม่ได้ซิงก์กับฐานข้อมูล กรุณาออกจากระบบแล้วเข้าสู่ระบบใหม่" },
      { status: 400 }
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  }

  try {
    const form = await req.formData();
    const legalName = String(form.get("legalName") ?? "").trim().slice(0, 120);
    const idCardRaw = String(form.get("idCardNumber") ?? "");
    const bankName = String(form.get("bankName") ?? "").trim().slice(0, 80);
    const consent = form.get("consent") === "1" || form.get("consent") === "true";
    const selfie = form.get("selfie");
    const idCard = form.get("idCard");

    if (!consent) {
      return NextResponse.json(
        { error: "กรุณาติ๊กยินยอมการเก็บรักษาและตรวจสอบข้อมูลตามนโยบายความเป็นส่วนตัว (PDPA)" },
        { status: 400 }
      );
    }
    if (!legalName || legalName.length < 4) {
      return NextResponse.json(
        { error: "กรุณากรอกชื่อ–นามสกุลจริงตามบัตรประชาชน" },
        { status: 400 }
      );
    }

    const { valid, digits } = validateThaiIdCard(idCardRaw);
    if (!valid) {
      return NextResponse.json(
        { error: "เลขบัตรประจำตัวประชาชน 13 หลักไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง" },
        { status: 400 }
      );
    }

    if (!(selfie instanceof File) || selfie.size === 0) {
      return NextResponse.json(
        { error: "กรุณาแนบรูป Selfie ถือป้ายกระดาษยืนยันตัวตน" },
        { status: 400 }
      );
    }
    if (!(idCard instanceof File) || idCard.size === 0) {
      return NextResponse.json(
        { error: "กรุณาแนบรูปด้านหน้าบัตรประชาชน" },
        { status: 400 }
      );
    }

    for (const f of [selfie, idCard]) {
      if (!ALLOWED_MIME.has(f.type)) {
        return NextResponse.json(
          { error: "รองรับเฉพาะไฟล์ JPG, PNG หรือ WebP" },
          { status: 400 }
        );
      }
      if (f.size > MAX_BYTES) {
        return NextResponse.json(
          { error: "ขนาดไฟล์แต่ละรูปต้องไม่เกิน 5 MB" },
          { status: 400 }
        );
      }
    }

    const idCardHash = hashThaiIdCard(digits);
    const idLast4 = digits.slice(-4);

    // Prevent one national ID from verifying multiple accounts or bypassing a suspended account
    const { data: existingHash } = await admin
      .from("profiles")
      .select("id, visibility_status")
      .eq("id_card_hash", idCardHash)
      .maybeSingle();

    if (existingHash && existingHash.id !== session.userId) {
      if (existingHash.visibility_status === "suspended") {
        return NextResponse.json(
          { error: "ไม่สามารถยืนยันตัวตนด้วยเลขบัตรประชาชนนี้ได้ กรุณาติดต่อผู้ดูแลระบบ" },
          { status: 403 }
        );
      }
      return NextResponse.json(
        { error: "เลขบัตรประชาชนนี้ได้ยืนยันตัวตนกับบัญชีร้านอื่นไปแล้ว" },
        { status: 409 }
      );
    }

    // Also block if this ID card hash was previously submitted by any suspended account
    const { data: priorSubs } = await admin
      .from("kyc_submissions")
      .select("user_id")
      .eq("id_card_hash", idCardHash)
      .neq("user_id", session.userId)
      .limit(10);

    const priorUserIds = Array.from(
      new Set((priorSubs ?? []).map((r) => String(r.user_id)).filter(Boolean))
    );
    if (priorUserIds.length > 0) {
      const { count: suspendedMatches } = await admin
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .in("id", priorUserIds)
        .eq("visibility_status", "suspended");
      if ((suspendedMatches ?? 0) > 0) {
        return NextResponse.json(
          { error: "ไม่สามารถยืนยันตัวตนด้วยเลขบัตรประชาชนนี้ได้ กรุณาติดต่อผู้ดูแลระบบ" },
          { status: 403 }
        );
      }
    }

    const submissionId = randomUUID();
    const extOf = (f: File) =>
      f.type === "image/webp" ? "webp" : f.type === "image/png" ? "png" : "jpg";
    const selfiePath = `selfies/${session.userId}/${submissionId}.${extOf(selfie)}`;
    const idCardPath = `id-temp/${session.userId}/${submissionId}.${extOf(idCard)}`;

    const [selfieBytes, idCardBytes] = await Promise.all([
      selfie.arrayBuffer().then((b) => new Uint8Array(b)),
      idCard.arrayBuffer().then((b) => new Uint8Array(b)),
    ]);

    const [sUp, iUp] = await Promise.all([
      admin.storage
        .from(PRIVATE_KYC_BUCKET)
        .upload(selfiePath, selfieBytes, { contentType: selfie.type, upsert: false }),
      admin.storage
        .from(PRIVATE_KYC_BUCKET)
        .upload(idCardPath, idCardBytes, { contentType: idCard.type, upsert: false }),
    ]);

    if (sUp.error || iUp.error) {
      return NextResponse.json(
        {
          error: `อัปโหลดรูปไม่สำเร็จ: ${sUp.error?.message || iUp.error?.message}`,
        },
        { status: 500 }
      );
    }

    const { ipAddress } = extractRequestMeta(req);
    const { error: insErr } = await admin.from("kyc_submissions").insert({
      id: submissionId,
      user_id: session.userId,
      method: "manual",
      legal_name: legalName,
      id_last4: idLast4,
      id_card_hash: idCardHash,
      bank_name: bankName || null,
      selfie_path: selfiePath,
      id_card_path: idCardPath,
      consent_at: new Date().toISOString(),
      submitted_ip: ipAddress,
      status: "pending",
    });

    if (insErr) {
      return NextResponse.json(
        { error: `บันทึกคำขอไม่สำเร็จ: ${insErr.message}` },
        { status: 500 }
      );
    }

    await admin
      .from("profiles")
      .update({ kyc_status: "pending" })
      .eq("id", session.userId);

    void logAuditEvent(req, {
      actorId: session.userId,
      eventType: "kyc_submit",
      targetType: "kyc",
      targetId: submissionId,
      meta: { idLast4, bankName: bankName || null },
    });

    void notifyAdmins({
      title: "มีคำขอ KYC ใหม่รอตรวจ",
      body: `ร้าน: ${session.displayName}\nชื่อจริง: ${legalName} (ท้ายบัตร ${idLast4})`,
      linkPath: "/admin/kyc",
    });

    const res = NextResponse.json({ ok: true, id: submissionId, kycStatus: "pending" });
    attachSessionCookie(res, { ...session, kycStatus: "pending" });
    return res;
  } catch (err) {
    console.error("POST /api/kyc error:", err);
    return NextResponse.json({ error: "เกิดข้อผิดพลาดในการส่งคำขอ KYC" }, { status: 500 });
  }
}
