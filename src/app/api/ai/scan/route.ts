import { NextRequest, NextResponse } from "next/server";
import { analyzeCollectibleWithAi } from "@/lib/ai-scan";

const MAX_FILES = 4;
const MAX_BYTES_PER_FILE = 6 * 1024 * 1024;

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") ?? "";
    let hintText = "";
    let fileName = "";
    const images: { base64: string; mimeType: string }[] = [];

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      hintText = String(formData.get("hint") ?? "");

      const multiFiles = formData.getAll("images");
      const singleFile = formData.get("image");
      const allEntries = multiFiles.length > 0 ? multiFiles : singleFile ? [singleFile] : [];
      const files = allEntries.filter((f): f is File => f instanceof File && f.size > 0).slice(0, MAX_FILES);

      for (const file of files) {
        if (file.size > MAX_BYTES_PER_FILE) {
          return NextResponse.json(
            { error: `ไฟล์ ${file.name} ใหญ่เกินไป (รองรับสูงสุด 6 MB/รูป)` },
            { status: 400 }
          );
        }
        if (!fileName) fileName = file.name;
        const buf = Buffer.from(await file.arrayBuffer());
        images.push({
          base64: buf.toString("base64"),
          mimeType: file.type || "image/jpeg",
        });
      }
    } else {
      const body = await req.json().catch(() => ({}));
      hintText = String(body.hint ?? "");
      fileName = String(body.fileName ?? "");
    }

    const result = await analyzeCollectibleWithAi({
      images,
      hintText,
      fileName,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("AI scan API error:", err);
    return NextResponse.json(
      { error: "ไม่สามารถวิเคราะห์รูปได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง" },
      { status: 500 }
    );
  }
}
