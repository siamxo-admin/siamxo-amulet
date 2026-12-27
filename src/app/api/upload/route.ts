import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import {
  createSupabaseAdminClient,
  getStorageBucketName,
} from "@/lib/supabase/server";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const EXT_MAP: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function POST(req: NextRequest) {
  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase ยังไม่ได้ตั้งค่าใน Environment Variables" },
      { status: 503 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const folder = String(formData.get("folder") ?? "listings").replace(/[^a-z0-9_-]/gi, "");

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "ไม่พบไฟล์รูปภาพ" }, { status: 400 });
    }
    if (file.size > 8 * 1024 * 1024) {
      return NextResponse.json({ error: "ไฟล์ใหญ่เกิน 8 MB" }, { status: 400 });
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "รองรับเฉพาะ JPG, PNG, WebP เท่านั้น" },
        { status: 400 }
      );
    }

    const bucket = getStorageBucketName();
    const ext = EXT_MAP[file.type] ?? "jpg";
    const path = `${folder}/${new Date().toISOString().slice(0, 10)}/${randomUUID()}.${ext}`;
    const bytes = new Uint8Array(await file.arrayBuffer());

    const { error: uploadErr } = await supabase.storage
      .from(bucket)
      .upload(path, bytes, {
        contentType: file.type,
        cacheControl: "31536000",
        upsert: false,
      });

    if (uploadErr) {
      return NextResponse.json(
        { error: `อัปโหลดรูปไม่สำเร็จ: ${uploadErr.message}` },
        { status: 500 }
      );
    }

    const { data: pub } = supabase.storage.from(bucket).getPublicUrl(path);
    return NextResponse.json({
      bucket,
      path,
      publicUrl: pub.publicUrl,
    });
  } catch (err) {
    console.error("Upload API error:", err);
    return NextResponse.json({ error: "เกิดข้อผิดพลาดระหว่างอัปโหลด" }, { status: 500 });
  }
}
