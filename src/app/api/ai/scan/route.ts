import { NextRequest, NextResponse } from "next/server";
import { analyzeCollectibleWithAi } from "@/lib/ai-scan";

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") ?? "";
    let hintText = "";
    let fileName = "";
    let imageBase64: string | undefined;
    let imageMimeType: string | undefined;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      hintText = String(formData.get("hint") ?? "");
      const file = formData.get("image");
      if (file instanceof File && file.size > 0) {
        if (file.size > 6 * 1024 * 1024) {
          return NextResponse.json(
            { error: "ไฟล์รูปใหญ่เกินไป (รองรับสูงสุด 6 MB)" },
            { status: 400 }
          );
        }
        fileName = file.name;
        imageMimeType = file.type || "image/jpeg";
        const buf = Buffer.from(await file.arrayBuffer());
        imageBase64 = buf.toString("base64");
      }
    } else {
      const body = await req.json().catch(() => ({}));
      hintText = String(body.hint ?? "");
      fileName = String(body.fileName ?? "");
    }

    const result = await analyzeCollectibleWithAi({
      imageBase64,
      imageMimeType,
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
