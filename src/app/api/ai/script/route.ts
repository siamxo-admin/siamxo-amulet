import { GoogleGenAI, Type } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";
import { isAdminSession } from "@/lib/auth/admin";
import { getCurrentSession } from "@/lib/auth/session";
import { getBangkokDateKey } from "@/lib/ai-scan-rate-limit";

export interface ShortScriptResult {
  mode: "live" | "demo";
  hook: string;
  body: string;
  cta: string;
  caption: string;
  hashtags: string[];
}

const DAILY_SCRIPT_LIMIT = 20;
const scriptUsageByUserDay = new Map<string, number>();

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "กรุณาเข้าสู่ระบบก่อนสร้างสคริปต์วิดีโอ" },
      { status: 401 }
    );
  }

  if (!isAdminSession(session)) {
    const dayKey = `${session.userId}:${getBangkokDateKey()}`;
    const used = scriptUsageByUserDay.get(dayKey) ?? 0;
    if (used >= DAILY_SCRIPT_LIMIT) {
      return NextResponse.json(
        { error: `ใช้งานสร้างสคริปต์ครบโควตาวันนี้แล้ว (${DAILY_SCRIPT_LIMIT} ครั้ง/วัน)` },
        { status: 429 }
      );
    }
    scriptUsageByUserDay.set(dayKey, used + 1);
  }

  try {
    const body = await req.json().catch(() => ({}));
    const title = String(body.title ?? "").trim() || "พระเครื่องคัดพิเศษ";
    const entityName = String(body.entityName ?? "").trim() || "พระเครื่องยอดนิยม";
    const material = String(body.material ?? "").trim();
    const yearBe = body.yearBe ? String(body.yearBe) : "";
    const priceThb = Number(body.priceThb) || 0;
    const certIssuer = String(body.certificateIssuer ?? "").trim();
    const listingId = String(body.listingId ?? "").trim();

    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
        const response = await ai.models.generateContent({
          model,
          contents: `เขียนสคริปต์คลิปสั้น TikTok / Reels ความยาว 25-30 วินาที สำหรับพระเครื่องรายการนี้:
ชื่อ: ${title}
หมวด/เกจิ: ${entityName}
เนื้อพระ: ${material || "ไม่ระบุ"}
ปี พ.ศ.: ${yearBe || "ไม่ระบุ"}
ราคา: ${priceThb > 0 ? `${priceThb.toLocaleString("th-TH")} บาท` : "สอบถาม"}
บัตรรับรอง: ${certIssuer && certIssuer !== "none" ? certIssuer : "ไม่มี"}

กฎเหล็ก:
- ห้ามเคลมแท้ 100% ถ้าไม่มีบัตรรับรอง ให้ใช้ภาษาสุภาพน่าเชื่อถือ
- Hook 3 วินาทีแรกต้องดึงคนหยุดดู (สายพระเครื่องไทย)
- CTA ให้ชี้กลับมาเช็กข้อมูล/รูปชัดที่ siamxo.com${listingId ? `/item/${listingId}` : ""} หรือทดลองสแกนพระบ้านฟรีที่ siamxo.com/scan`,
          config: {
            responseMimeType: "application/json",
            responseJsonSchema: {
              type: Type.OBJECT,
              properties: {
                hook: { type: Type.STRING },
                body: { type: Type.STRING },
                cta: { type: Type.STRING },
                caption: { type: Type.STRING },
                hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ["hook", "body", "cta", "caption", "hashtags"],
            },
          },
        });

        if (response.text) {
          const parsed = JSON.parse(response.text);
          return NextResponse.json({
            mode: "live",
            hook: parsed.hook,
            body: parsed.body,
            cta: parsed.cta,
            caption: parsed.caption,
            hashtags: Array.isArray(parsed.hashtags) ? parsed.hashtags : [],
          } satisfies ShortScriptResult);
        }
      } catch (err) {
        console.error("Gemini script generation fallback:", err);
      }
    }

    // Crisp domain-authentic fallback script (works offline with zero API keys!)
    const priceText = priceThb > 0 ? `${priceThb.toLocaleString("th-TH")} บาท` : "ราคาแบ่งปัน";
    const yearText = yearBe ? ` ปี ${yearBe}` : "";
    const matText = material ? ` ${material}` : "";
    const certText =
      certIssuer && certIssuer !== "none" ? ` มาพร้อมบัตรรับรอง${certIssuer} ดูสบายตา` : "";
    const slugTag = entityName.replace(/\s+/g, "");

    const result: ShortScriptResult = {
      mode: "demo",
      hook: `ใครเคยเห็น "${entityName}${yearText}" องค์นี้บ้าง? มาดูรายละเอียดชัดๆ กันครับ`,
      body: `องค์นี้คือ ${title}${matText}${certText} สภาพผิวเดิม รายละเอียดคมชัด ราคากลางเปิดแบ่งปันอยู่ที่ประมาณ ${priceText} ใครเก็บสายนี้อยู่ลองซูมดูขอบและพิมพ์ทรงให้ละเอียดก่อนตัดสินใจครับ`,
      cta: listingId
        ? `ดูรูปชัดทุกมุมและติดต่อโดยตรงได้ที่ siamxo.com/item/${listingId} หรือถ้ามีพระบ้านอยากรู้รุ่นเบื้องต้น ลองอัปโหลดเช็กฟรีที่ siamxo.com/scan ครับ`
        : `ดูรูปชัดเพิ่มเติมที่ siamxo.com หรือใครมีพระที่บ้านอยากลองเช็กรุ่น–ราคากลางเบื้องต้น อัปโหลดรูปฟรีได้ที่ siamxo.com/scan ครับ`,
      caption: `${title} — เปิดเช่า ${priceText} | เช็กรุ่น & ราคากลางพระเครื่องฟรีที่ siamxo.com`,
      hashtags: [
        `#${slugTag}`,
        "#พระเครื่อง",
        "#ส่องพระ",
        "#ราคากลางพระเครื่อง",
        "#SiamXO",
      ],
    };

    return NextResponse.json(result);
  } catch (err) {
    console.error("Script API error:", err);
    return NextResponse.json(
      { error: "ไม่สามารถสร้างสคริปต์ได้ในขณะนี้" },
      { status: 500 }
    );
  }
}
