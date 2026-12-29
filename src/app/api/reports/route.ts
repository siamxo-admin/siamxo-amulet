import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { isAdminSession } from "@/lib/auth/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { logAuditEvent } from "@/lib/audit";
import { notifyAdmins } from "@/lib/notifications";
import {
  ensurePrivateEvidenceBucket,
  PRIVATE_EVIDENCE_BUCKET,
} from "@/lib/supabase/data";

const MAX_EVIDENCE_FILES = 4;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
const VALID_REASONS = new Set([
  "stolen_photo",
  "suspected_fake",
  "scam",
  "wrong_category",
  "spam",
]);
const VALID_TARGET_TYPES = new Set([
  "listing",
  "shop",
  "phone",
  "line_id",
  "bank_account",
]);

/**
 * Admin-only listing of private user reports with short-lived signed URLs for evidence images.
 * Never exposes reports publicly (protects against defamation / PDPA liability).
 */
export async function GET() {
  const session = await getCurrentSession();
  if (!session || !isAdminSession(session)) {
    return NextResponse.json(
      { error: "เฉพาะผู้ดูแลระบบเท่านั้นที่ดูรายการรายงานได้" },
      { status: 403 }
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  }

  const { data: rows, error } = await admin
    .from("reports")
    .select(
      `
      id, listing_id, reporter_id, target_type, target_value, target_seller_id,
      listing_public_code, reason, details, status, evidence_paths,
      appeal_note, appeal_evidence_paths, appealed_at, admin_note, created_at, resolved_at
    `
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    if (error.message.includes("column")) {
      return NextResponse.json(
        {
          reports: [],
          needsMigration: true,
          error: "กรุณารันไฟล์ SQL 006_reports_evidence_and_visibility.sql ใน Supabase ก่อน",
        },
        { status: 200 }
      );
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const sellerIds = Array.from(
    new Set(
      (rows ?? [])
        .flatMap((r) => [r.target_seller_id, r.reporter_id])
        .filter((v): v is string => typeof v === "string" && v.length > 0)
    )
  );

  const profileMap = new Map<
    string,
    { id: string; display_name: string; shop_slug: string | null; visibility_status?: string; restriction_note?: string | null }
  >();
  if (sellerIds.length > 0) {
    const { data: profiles } = await admin
      .from("profiles")
      .select("id, display_name, shop_slug, visibility_status, restriction_note")
      .in("id", sellerIds);
    for (const p of profiles ?? []) {
      profileMap.set(p.id, p);
    }
  }

  const enriched = await Promise.all(
    (rows ?? []).map(async (r) => {
      const signPaths = async (paths: string[] | null | undefined) => {
        if (!Array.isArray(paths) || paths.length === 0) return [];
        const urls: string[] = [];
        for (const p of paths) {
          const { data } = await admin.storage
            .from(PRIVATE_EVIDENCE_BUCKET)
            .createSignedUrl(p, 900);
          if (data?.signedUrl) urls.push(data.signedUrl);
        }
        return urls;
      };

      const [evidenceUrls, appealEvidenceUrls] = await Promise.all([
        signPaths(r.evidence_paths),
        signPaths(r.appeal_evidence_paths),
      ]);

      const targetSeller = r.target_seller_id
        ? profileMap.get(r.target_seller_id) ?? null
        : null;
      const reporter = r.reporter_id ? profileMap.get(r.reporter_id) ?? null : null;

      return {
        id: r.id,
        listingId: r.listing_id,
        listingPublicCode: r.listing_public_code,
        targetType: r.target_type || "listing",
        targetValue: r.target_value || "",
        reason: r.reason,
        details: r.details || "",
        status: r.status,
        evidenceUrls,
        appealNote: r.appeal_note || null,
        appealEvidenceUrls,
        appealedAt: r.appealed_at || null,
        adminNote: r.admin_note || null,
        createdAt: r.created_at,
        resolvedAt: r.resolved_at || null,
        reporterName: reporter?.display_name || "สมาชิก",
        targetSeller: targetSeller
          ? {
              id: targetSeller.id,
              displayName: targetSeller.display_name,
              shopSlug: targetSeller.shop_slug,
              visibilityStatus: targetSeller.visibility_status || "normal",
              restrictionNote: targetSeller.restriction_note || null,
            }
          : null,
      };
    })
  );

  return NextResponse.json({ reports: enriched });
}

/**
 * Submit a private safety report (requires login + truth confirmation; accepts up to 4 evidence images).
 * Never auto-restricts or publicly shames an account; admin reviews evidence before any action.
 */
export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "กรุณาเข้าสู่ระบบก่อนส่งรายงาน เพื่อให้ทีมงานสามารถตรวจสอบความถูกต้องได้" },
      { status: 401 }
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  }

  try {
    const contentType = req.headers.get("content-type") || "";
    let targetType = "listing";
    let targetValue = "";
    let listingCode = "";
    let reason = "stolen_photo";
    let details = "";
    let confirmTruth = false;
    const files: File[] = [];

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      targetType = String(form.get("targetType") ?? "listing").trim();
      targetValue = String(form.get("targetValue") ?? "").trim().slice(0, 120);
      listingCode = String(form.get("listingCode") ?? "").trim().replace(/^#/, "").slice(0, 40);
      reason = String(form.get("reason") ?? "stolen_photo").trim();
      details = String(form.get("details") ?? "").trim().slice(0, 3000);
      confirmTruth = form.get("confirmTruth") === "1" || form.get("confirmTruth") === "true";

      const rawFiles = form.getAll("evidence");
      for (const item of rawFiles) {
        if (item instanceof File && item.size > 0) {
          files.push(item);
        }
      }
    } else {
      const body = await req.json().catch(() => ({}));
      targetType = String(body.targetType ?? "listing").trim();
      targetValue = String(body.targetValue ?? "").trim().slice(0, 120);
      listingCode = String(body.listingId ?? body.listingCode ?? "")
        .trim()
        .replace(/^#/, "")
        .slice(0, 40);
      reason = String(body.reason ?? "stolen_photo").trim();
      details = String(body.details ?? "").trim().slice(0, 3000);
      confirmTruth = Boolean(body.confirmTruth);
    }

    if (!confirmTruth) {
      return NextResponse.json(
        { error: "กรุณาติ๊กยืนยันความรับผิดชอบต่อความถูกต้องของข้อมูลและหลักฐานก่อนส่ง" },
        { status: 400 }
      );
    }
    if (!details || details.length < 10) {
      return NextResponse.json(
        { error: "กรุณาระบุรายละเอียดเหตุการณ์อย่างน้อย 10 ตัวอักษร" },
        { status: 400 }
      );
    }
    if (!targetValue && !listingCode) {
      return NextResponse.json(
        { error: "กรุณาระบุรหัสประกาศ หรือข้อมูลร้านค้า/ช่องทางที่ต้องการแจ้ง" },
        { status: 400 }
      );
    }
    if (files.length > MAX_EVIDENCE_FILES) {
      return NextResponse.json(
        { error: `แนบรูปหลักฐานได้สูงสุด ${MAX_EVIDENCE_FILES} รูป` },
        { status: 400 }
      );
    }
    for (const f of files) {
      if (!ALLOWED_MIME.has(f.type)) {
        return NextResponse.json(
          { error: "รูปหลักฐานรองรับเฉพาะ JPG, PNG หรือ WebP" },
          { status: 400 }
        );
      }
      if (f.size > MAX_FILE_BYTES) {
        return NextResponse.json(
          { error: "รูปหลักฐานแต่ละรูปต้องมีขนาดไม่เกิน 5 MB" },
          { status: 400 }
        );
      }
    }

    const safeReason = VALID_REASONS.has(reason) ? reason : "scam";
    const safeTargetType = VALID_TARGET_TYPES.has(targetType) ? targetType : "listing";

    // Resolve listing_id & target_seller_id automatically when possible
    let resolvedListingUuid: string | null = null;
    let resolvedSellerId: string | null = null;

    if (listingCode && /^\d+$/.test(listingCode)) {
      const { data: listingRow } = await admin
        .from("listings")
        .select("id, seller_id")
        .eq("public_code", Number(listingCode))
        .maybeSingle();
      if (listingRow) {
        resolvedListingUuid = listingRow.id;
        resolvedSellerId = listingRow.seller_id;
      }
    }

    if (!resolvedSellerId && targetValue) {
      const cleaned = targetValue.replace(/^@/, "").replace(/[\s-]/g, "");
      if (safeTargetType === "shop") {
        const { data: p } = await admin
          .from("profiles")
          .select("id")
          .or(`shop_slug.eq.${targetValue},display_name.ilike.${targetValue}`)
          .limit(1)
          .maybeSingle();
        if (p) resolvedSellerId = p.id;
      } else if (safeTargetType === "phone" && cleaned) {
        const { data: p } = await admin
          .from("profiles")
          .select("id")
          .ilike("phone_public", `%${cleaned}%`)
          .limit(1)
          .maybeSingle();
        if (p) resolvedSellerId = p.id;
      } else if (safeTargetType === "line_id" && cleaned) {
        const { data: p } = await admin
          .from("profiles")
          .select("id")
          .ilike("line_id_public", `%${cleaned}%`)
          .limit(1)
          .maybeSingle();
        if (p) resolvedSellerId = p.id;
      }
    }

    // Upload private evidence images (never public!)
    const reportBatchId = randomUUID();
    const evidencePaths: string[] = [];
    if (files.length > 0) {
      const bucketOk = await ensurePrivateEvidenceBucket();
      if (!bucketOk) {
        return NextResponse.json(
          { error: "ไม่สามารถเตรียมพื้นที่เก็บหลักฐานได้ กรุณาลองใหม่" },
          { status: 500 }
        );
      }

      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const ext = f.type === "image/webp" ? "webp" : f.type === "image/png" ? "png" : "jpg";
        const path = `reports/${reportBatchId}/${i + 1}.${ext}`;
        const bytes = new Uint8Array(await f.arrayBuffer());
        const { error: upErr } = await admin.storage
          .from(PRIVATE_EVIDENCE_BUCKET)
          .upload(path, bytes, { contentType: f.type, upsert: false });
        if (upErr) {
          return NextResponse.json(
            { error: `อัปโหลดรูปหลักฐานไม่สำเร็จ: ${upErr.message}` },
            { status: 500 }
          );
        }
        evidencePaths.push(path);
      }
    }

    const reporterUuid =
      !session.userId.startsWith("line:") && !session.userId.startsWith("google:")
        ? session.userId
        : null;

    const fullInsert = await admin
      .from("reports")
      .insert({
        listing_id: resolvedListingUuid,
        reporter_id: reporterUuid,
        target_type: safeTargetType,
        target_value: targetValue || (listingCode ? `#${listingCode}` : ""),
        target_seller_id: resolvedSellerId,
        listing_public_code: listingCode || null,
        reason: safeReason,
        details,
        evidence_paths: evidencePaths,
        status: "open",
      })
      .select("id")
      .single();

    if (fullInsert.error) {
      if (fullInsert.error.message.includes("column")) {
        // Fallback to base schema if 006 SQL hasn't been executed yet
        const baseInsert = await admin
          .from("reports")
          .insert({
            listing_id: resolvedListingUuid,
            reporter_id: reporterUuid,
            reason: safeReason,
            details: `[${safeTargetType}: ${targetValue || listingCode}] ${details}`,
            status: "open",
          })
          .select("id")
          .single();
        if (baseInsert.error) {
          return NextResponse.json(
            { error: `บันทึกรายงานไม่สำเร็จ: ${baseInsert.error.message}` },
            { status: 500 }
          );
        }
        return NextResponse.json({
          ok: true,
          id: baseInsert.data.id,
          evidenceCount: evidencePaths.length,
          needsMigration: true,
        });
      }
      return NextResponse.json(
        { error: `บันทึกรายงานไม่สำเร็จ: ${fullInsert.error.message}` },
        { status: 500 }
      );
    }

    void logAuditEvent(req, {
      actorId: session.userId,
      eventType: "report_submit",
      targetType: "report",
      targetId: String(fullInsert.data.id),
      meta: { reason: safeReason, listingCode: listingCode || null, evidenceCount: evidencePaths.length },
    });

    void notifyAdmins({
      title: "มีรายงานประกาศใหม่",
      body: `เหตุผล: ${safeReason}${listingCode ? `\nประกาศ: #${listingCode}` : ""}\nหลักฐานแนบ: ${evidencePaths.length} ไฟล์`,
      linkPath: "/admin/reports",
    });

    return NextResponse.json({
      ok: true,
      id: fullInsert.data.id,
      evidenceCount: evidencePaths.length,
    });
  } catch (err) {
    console.error("POST /api/reports error:", err);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการส่งรายงาน กรุณาลองใหม่" },
      { status: 500 }
    );
  }
}
