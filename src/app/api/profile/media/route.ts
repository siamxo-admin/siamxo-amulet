import { NextRequest, NextResponse } from "next/server";
import { attachSessionCookie, getCurrentSession } from "@/lib/auth/session";
import { isAdminSession } from "@/lib/auth/admin";
import { getPlanLimits, normalizePlanTier } from "@/lib/plans";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { ensureMediaBucket } from "@/lib/supabase/data";

const BUCKET = process.env.NEXT_PUBLIC_STORAGE_BUCKET || "siamxo-media";
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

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
    const kind = form.get("kind") === "cover" ? "cover" : form.get("kind") === "avatar" ? "avatar" : null;
    const file = form.get("file");

    if (!kind || !(file instanceof File)) {
      return NextResponse.json({ error: "ข้อมูลรูปภาพไม่ถูกต้อง" }, { status: 400 });
    }
    if (!ALLOWED_MIME.has(file.type)) {
      return NextResponse.json({ error: "รองรับเฉพาะไฟล์ JPG, PNG หรือ WebP" }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "ขนาดไฟล์ต้องไม่เกิน 5 MB" }, { status: 400 });
    }

    // Check plan tier when uploading storefront cover
    if (kind === "cover") {
      const { data: tierRow } = await admin
        .from("profiles")
        .select("plan_tier")
        .eq("id", session.userId)
        .maybeSingle();
      const limits = getPlanLimits(
        normalizePlanTier(tierRow?.plan_tier),
        isAdminSession(session)
      );
      if (!limits.canUploadCover) {
        return NextResponse.json(
          { error: "ฟีเจอร์รูปปกหน้าร้านสงวนสิทธิ์สำหรับแพ็กเกจ Pro Shop" },
          { status: 403 }
        );
      }
    }

    await ensureMediaBucket(BUCKET);

    const ext = file.type === "image/webp" ? "webp" : file.type === "image/png" ? "png" : "jpg";
    const storagePath = `profiles/${session.userId}/${kind}.${ext}`;
    const bytes = new Uint8Array(await file.arrayBuffer());

    const { error: uploadErr } = await admin.storage.from(BUCKET).upload(storagePath, bytes, {
      contentType: file.type,
      cacheControl: "31536000",
      upsert: true,
    });

    if (uploadErr) {
      return NextResponse.json(
        { error: `อัปโหลดรูปไม่สำเร็จ: ${uploadErr.message}` },
        { status: 500 }
      );
    }

    const { data: pub } = admin.storage.from(BUCKET).getPublicUrl(storagePath);
    const versionedUrl = `${pub.publicUrl}?v=${Date.now()}`;

    const col = kind === "avatar" ? "avatar_url" : "cover_url";
    const { error: dbErr } = await admin
      .from("profiles")
      .update({ [col]: versionedUrl })
      .eq("id", session.userId);

    if (dbErr) {
      if (dbErr.message.includes("column")) {
        return NextResponse.json(
          {
            error:
              "กรุณารันไฟล์ SQL 005_profile_media_and_plan.sql ใน Supabase SQL Editor ก่อน",
          },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: `บันทึกข้อมูลรูปไม่สำเร็จ: ${dbErr.message}` },
        { status: 500 }
      );
    }

    const res = NextResponse.json({ ok: true, kind, url: versionedUrl });
    if (kind === "avatar") {
      attachSessionCookie(res, { ...session, avatarUrl: versionedUrl });
    }
    return res;
  } catch (err) {
    console.error("POST /api/profile/media error:", err);
    return NextResponse.json({ error: "เกิดข้อผิดพลาดในการอัปโหลดรูป" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบก่อน" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as { kind?: string };
  const kind = body.kind === "cover" ? "cover" : body.kind === "avatar" ? "avatar" : null;
  if (!kind) {
    return NextResponse.json({ error: "ระบุประเภทรูปไม่ถูกต้อง" }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  }

  const col = kind === "avatar" ? "avatar_url" : "cover_url";
  const { error: dbErr } = await admin
    .from("profiles")
    .update({ [col]: null })
    .eq("id", session.userId);

  if (dbErr && !dbErr.message.includes("column")) {
    return NextResponse.json({ error: "ลบรูปไม่สำเร็จ" }, { status: 500 });
  }

  // Best-effort cleanup of stored files
  await admin.storage
    .from(BUCKET)
    .remove([
      `profiles/${session.userId}/${kind}.webp`,
      `profiles/${session.userId}/${kind}.jpg`,
      `profiles/${session.userId}/${kind}.png`,
    ])
    .catch(() => {});

  const res = NextResponse.json({ ok: true, kind });
  if (kind === "avatar") {
    const nextSession = { ...session };
    delete nextSession.avatarUrl;
    attachSessionCookie(res, nextSession);
  }
  return res;
}
