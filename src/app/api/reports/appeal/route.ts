import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { logAuditEvent } from "@/lib/audit";
import {
  ensurePrivateEvidenceBucket,
  PRIVATE_EVIDENCE_BUCKET,
} from "@/lib/supabase/data";

const MAX_FILES = 4;
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

/**
 * Allows a restricted/suspended seller to submit a private appeal with up to 4 evidence images.
 */
export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบก่อน" }, { status: 401 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  }

  try {
    const form = await req.formData();
    const appealNote = String(form.get("appealNote") ?? "").trim().slice(0, 3000);
    const files: File[] = [];
    for (const item of form.getAll("evidence")) {
      if (item instanceof File && item.size > 0) files.push(item);
    }

    if (!appealNote || appealNote.length < 10) {
      return NextResponse.json(
        { error: "กรุณาระบุรายละเอียดการชี้แจงอย่างน้อย 10 ตัวอักษร" },
        { status: 400 }
      );
    }
    if (files.length > MAX_FILES) {
      return NextResponse.json(
        { error: `แนบรูปหลักฐานได้สูงสุด ${MAX_FILES} รูป` },
        { status: 400 }
      );
    }
    for (const f of files) {
      if (!ALLOWED_MIME.has(f.type)) {
        return NextResponse.json({ error: "รองรับเฉพาะ JPG, PNG หรือ WebP" }, { status: 400 });
      }
      if (f.size > MAX_BYTES) {
        return NextResponse.json({ error: "ขนาดไฟล์ต้องไม่เกิน 5 MB ต่อรูป" }, { status: 400 });
      }
    }

    const uploadedPaths: string[] = [];
    if (files.length > 0) {
      await ensurePrivateEvidenceBucket();
      const batchId = randomUUID();
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const ext = f.type === "image/webp" ? "webp" : f.type === "image/png" ? "png" : "jpg";
        const path = `appeals/${session.userId}/${batchId}/${i + 1}.${ext}`;
        const bytes = new Uint8Array(await f.arrayBuffer());
        const { error: upErr } = await admin.storage
          .from(PRIVATE_EVIDENCE_BUCKET)
          .upload(path, bytes, { contentType: f.type, upsert: false });
        if (upErr) {
          return NextResponse.json(
            { error: `อัปโหลดหลักฐานไม่สำเร็จ: ${upErr.message}` },
            { status: 500 }
          );
        }
        uploadedPaths.push(path);
      }
    }

    // Attach appeal to the seller's latest active report, or create an appeal review entry
    const { data: latestReport } = await admin
      .from("reports")
      .select("id, appeal_evidence_paths")
      .eq("target_seller_id", session.userId)
      .in("status", ["open", "reviewing"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (latestReport) {
      const existingPaths = Array.isArray(latestReport.appeal_evidence_paths)
        ? latestReport.appeal_evidence_paths
        : [];
      const { error: upErr } = await admin
        .from("reports")
        .update({
          status: "reviewing",
          appeal_note: appealNote,
          appeal_evidence_paths: [...existingPaths, ...uploadedPaths].slice(0, 8),
          appealed_at: new Date().toISOString(),
        })
        .eq("id", latestReport.id);

      if (upErr) {
        return NextResponse.json({ error: `บันทึกคำชี้แจงไม่สำเร็จ: ${upErr.message}` }, { status: 500 });
      }
    } else {
      const { error: insErr } = await admin.from("reports").insert({
        target_type: "shop",
        target_value: session.displayName,
        target_seller_id: session.userId,
        reason: "scam",
        details: "คำร้องชี้แจงเพื่อขอปลดล็อกการมองเห็นบัญชี",
        status: "reviewing",
        appeal_note: appealNote,
        appeal_evidence_paths: uploadedPaths,
        appealed_at: new Date().toISOString(),
      });
      if (insErr) {
        return NextResponse.json({ error: `บันทึกคำชี้แจงไม่สำเร็จ: ${insErr.message}` }, { status: 500 });
      }
    }

    void logAuditEvent(req, {
      actorId: session.userId,
      eventType: "appeal_submit",
      targetType: "profile",
      targetId: session.userId,
      meta: { evidenceCount: uploadedPaths.length },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("POST /api/reports/appeal error:", err);
    return NextResponse.json({ error: "ส่งข้อมูลชี้แจงไม่สำเร็จ" }, { status: 500 });
  }
}
