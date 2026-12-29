import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { isAdminSession } from "@/lib/auth/admin";
import { getCurrentSession } from "@/lib/auth/session";
import {
  createSupabaseAdminClient,
  getStorageBucketName,
} from "@/lib/supabase/server";
import { ensureMediaBucket } from "@/lib/supabase/data";
import { isR2UploadEnabled, uploadBufferToR2 } from "@/lib/storage/r2";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const ALLOWED_FOLDERS = new Set(["listings", "certificates", "services"]);
const ADMIN_ONLY_FOLDERS = new Set(["ads", "articles"]);
const EXT_MAP: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

async function uploadOne(
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>> | null,
  bucket: string,
  path: string,
  file: File
) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (isR2UploadEnabled()) {
    return uploadBufferToR2({
      key: path,
      body: bytes,
      contentType: file.type,
    });
  }
  if (!supabase) throw new Error("Storage backend not configured");
  const { error } = await supabase.storage.from(bucket).upload(path, bytes, {
    contentType: file.type,
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) throw new Error(error.message);
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "กรุณาเข้าสู่ระบบก่อนอัปโหลดรูปภาพ" },
      { status: 401 }
    );
  }

  const useR2 = isR2UploadEnabled();
  const supabase = createSupabaseAdminClient();
  if (!useR2 && !supabase) {
    return NextResponse.json(
      { error: "Supabase ยังไม่ได้ตั้งค่าใน Environment Variables" },
      { status: 503 }
    );
  }

  try {
    const formData = await req.formData();
    const fullFile = formData.get("full") ?? formData.get("file");
    const thumbFile = formData.get("thumb");
    const rawFolder = String(formData.get("folder") ?? "listings").replace(/[^a-z0-9_-]/gi, "");
    const folder = ADMIN_ONLY_FOLDERS.has(rawFolder)
      ? isAdminSession(session)
        ? rawFolder
        : "listings"
      : ALLOWED_FOLDERS.has(rawFolder)
      ? rawFolder
      : "listings";

    if (!(fullFile instanceof File) || fullFile.size === 0) {
      return NextResponse.json({ error: "ไม่พบไฟล์รูปภาพ" }, { status: 400 });
    }
    if (fullFile.size > 8 * 1024 * 1024) {
      return NextResponse.json({ error: "ไฟล์ใหญ่เกิน 8 MB" }, { status: 400 });
    }
    if (!ALLOWED_TYPES.has(fullFile.type)) {
      return NextResponse.json(
        { error: "รองรับเฉพาะ JPG, PNG, WebP เท่านั้น" },
        { status: 400 }
      );
    }

    const bucket = useR2
      ? process.env.R2_BUCKET_NAME || "siamxo-media"
      : getStorageBucketName();
    if (!useR2) {
      await ensureMediaBucket(bucket);
    }

    const dateDir = new Date().toISOString().slice(0, 10);
    const id = randomUUID();
    const fullExt = EXT_MAP[fullFile.type] ?? "webp";
    const fullPath = `${folder}/${dateDir}/${id}.${fullExt}`;

    const fullUrl = await uploadOne(supabase, bucket, fullPath, fullFile);
    let thumbUrl = fullUrl;

    if (
      thumbFile instanceof File &&
      thumbFile.size > 0 &&
      thumbFile.size <= 4 * 1024 * 1024 &&
      ALLOWED_TYPES.has(thumbFile.type)
    ) {
      const thumbExt = EXT_MAP[thumbFile.type] ?? "webp";
      const thumbPath = `${folder}/${dateDir}/${id}_thumb.${thumbExt}`;
      thumbUrl = await uploadOne(supabase, bucket, thumbPath, thumbFile);
    }

    return NextResponse.json({
      bucket,
      path: fullPath,
      publicUrl: fullUrl,
      fullUrl,
      thumbUrl,
    });
  } catch (err) {
    console.error("Upload API error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? `อัปโหลดรูปไม่สำเร็จ: ${err.message}` : "เกิดข้อผิดพลาดระหว่างอัปโหลด" },
      { status: 500 }
    );
  }
}
