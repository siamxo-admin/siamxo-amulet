import { GoogleGenAI, Type } from "@google/genai";
import { getActiveVertical } from "@/config/verticals";
import { normalizeThaiQuery } from "@/lib/format";
import type { AiScanResult } from "@/types/collectible";

export async function analyzeCollectibleWithAi(input: {
  imageBase64?: string;
  imageMimeType?: string;
  hintText?: string;
  fileName?: string;
}): Promise<AiScanResult> {
  const vertical = getActiveVertical();
  const apiKey = process.env.GEMINI_API_KEY;

  if (apiKey && input.imageBase64) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const entityList = vertical.entities
        .map((e) => `${e.slug}: ${e.nameTh}`)
        .join(", ");

      const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
      const response = await ai.models.generateContent({
        model,
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `${vertical.aiSystemPrompt}
หมวดหมู่ที่มีในระบบ: ${entityList}
คำใบ้จากผู้ใช้: ${input.hintText || "ไม่มี"}

หน้าที่ของคุณคือระบุข้อมูลเบื้องต้นขององค์พระเท่านั้น (ห้ามประเมินหรือตั้งราคากลางเด็ดขาด):
- suggestedTitle: ชื่อรุ่น/หัวข้อที่เหมาะสม
- categoryEntitySlug: เลือก slug จากรายการหมวดหมู่
- categoryNameTh: ชื่อหมวดหมู่ภาษาไทย
- temple, edition, yearBe, material, casing
- keyObservations: จุดสังเกตเบื้องต้น 3-4 ข้อ (เช่น พิมพ์ทรง, อักขระ, ผิว/เนื้อที่เห็น, ข้อมูลที่ควรเช็กเพิ่มจากองค์จริง)
- confidenceNote: หมายเหตุระดับความมั่นใจอย่างซื่อสัตย์
- suggestedDescription: คำบรรยายสำหรับลงประกาศขายอย่างสุภาพ`,
              },
              {
                inlineData: {
                  mimeType: input.imageMimeType || "image/jpeg",
                  data: input.imageBase64,
                },
              },
            ],
          },
        ],
        config: {
          responseMimeType: "application/json",
          responseJsonSchema: {
            type: Type.OBJECT,
            properties: {
              suggestedTitle: { type: Type.STRING },
              categoryEntitySlug: { type: Type.STRING },
              categoryNameTh: { type: Type.STRING },
              confidenceNote: { type: Type.STRING },
              temple: { type: Type.STRING },
              edition: { type: Type.STRING },
              yearBe: { type: Type.NUMBER },
              material: { type: Type.STRING },
              casing: { type: Type.STRING },
              keyObservations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              suggestedDescription: { type: Type.STRING },
              suggestedTags: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              "suggestedTitle",
              "categoryEntitySlug",
              "categoryNameTh",
              "confidenceNote",
              "keyObservations",
              "suggestedDescription",
            ],
          },
        },
      });

      if (response.text) {
        const parsed = JSON.parse(response.text);
        return {
          mode: "live",
          suggestedTitle: parsed.suggestedTitle,
          categoryEntitySlug:
            vertical.entities.find((e) => e.slug === parsed.categoryEntitySlug)?.slug ??
            vertical.entities[0].slug,
          categoryNameTh: parsed.categoryNameTh,
          confidenceNote: parsed.confidenceNote,
          keyObservations: Array.isArray(parsed.keyObservations) ? parsed.keyObservations : [],
          extractedAttributes: {
            temple: parsed.temple || "",
            edition: parsed.edition || "",
            yearBe: parsed.yearBe || undefined,
            material: parsed.material || "อื่นๆ",
            casing: parsed.casing || "ไม่เลี่ยม",
            certificateIssuer: "none",
            guarantee: "รับประกันแท้ 30 วัน",
          },
          suggestedDescription: parsed.suggestedDescription,
          suggestedTags: Array.isArray(parsed.suggestedTags) ? parsed.suggestedTags : [],
          disclaimer: vertical.aiScanDisclaimer,
        };
      }
    } catch (err) {
      console.error("Gemini live scan failed, falling back to demo mode:", err);
    }
  }

  // Graceful demo / heuristic fallback (works offline before GEMINI_API_KEY is added)
  const combined = normalizeThaiQuery(`${input.hintText ?? ""} ${input.fileName ?? ""}`);
  const matched =
    vertical.entities.find(
      (e) =>
        combined.includes(e.nameTh.toLowerCase()) ||
        combined.includes(e.slug.replaceAll("-", " ")) ||
        e.aliases.some((alias) => combined.includes(alias.toLowerCase()))
    ) ?? vertical.entities[0];

  const yearMatch = combined.match(/\b(24\d{2}|25\d{2})\b/);
  const shortYearMatch = !yearMatch ? combined.match(/ปี\s*(\d{2})\b/) : null;
  const yearBe = yearMatch
    ? Number(yearMatch[1])
    : shortYearMatch
    ? 2500 + Number(shortYearMatch[1])
    : 2536;

  const materialMatch = [
    "เนื้อผง",
    "เนื้อดิน",
    "เนื้อว่าน",
    "เนื้อทองแดง",
    "เนื้อนวะโลหะ",
    "เนื้อเงิน",
    "เนื้อทองผสม",
    "เนื้ออัลปาก้า",
  ].find((m) => combined.includes(m.replace("เนื้อ", "")) || combined.includes(m));

  const templeGuess =
    matched.aliases.find((a) => a.startsWith("วัด")) ?? "ตรวจสอบจากองค์จริง";

  return {
    mode: "demo",
    suggestedTitle: `${matched.nameTh} ${
      input.hintText?.trim() ? input.hintText.trim() : `รุ่นยอดนิยม ปี ${yearBe}`
    } ${materialMatch ?? ""}`.trim(),
    categoryEntitySlug: matched.slug,
    categoryNameTh: matched.nameTh,
    confidenceNote:
      "โหมดสาธิต MVP (ยังไม่ได้ใส่ GEMINI_API_KEY) — ระบบจับคู่หมวดหมู่จากคำใบ้/ชื่อไฟล์ เมื่อใส่ API Key ใน .env.local จะวิเคราะห์ภาพจริงด้วย Gemini 2.5 Flash ทันที",
    keyObservations: [
      `ลักษณะเบื้องต้นใกล้เคียงสาย ${matched.nameTh} (${templeGuess})`,
      `เนื้อที่ระบุ/คาดการณ์: ${materialMatch ?? "ควรตรวจสอบผิวและมวลสารจากรูปซูมชัดๆ"}`,
      `แนะนำถ่ายเพิ่มมุมด้านหลัง ขอบตัด และใต้ฐาน (ถ้ามี) รวมถึงดูรหัสโค้ด/ตรายาง`,
      `หากมีกล่องเดิมหรือบัตรรับรองพระแท้ ควรถ่ายคู่กันเพื่อให้ผู้ซื้อพิจารณาได้ง่ายขึ้น`,
    ],
    extractedAttributes: {
      temple: templeGuess === "ตรวจสอบจากองค์จริง" ? "" : templeGuess,
      edition: input.hintText?.trim() || "รุ่นยอดนิยม (ตรวจสอบจากองค์จริง)",
      yearBe,
      material: materialMatch ?? "เนื้อผง",
      casing: "ไม่เลี่ยม",
      certificateIssuer: "none",
      guarantee: "พิจารณาตามรูป",
    },
    suggestedDescription: `${matched.nameTh} สภาพสวยตามรูปจริง รายละเอียดคมชัด เหมาะสำหรับสะสมหรือบูชา สนใจสอบถามหรือขอดูรูปเพิ่มทุกมุมผ่านแชท/LINE ได้เลย (นัดรับหรือส่งพัสดุมีประกันได้)`,
    suggestedTags: [matched.nameTh, materialMatch ?? "สภาพสวย", `ปี ${yearBe}`],
    disclaimer: vertical.aiScanDisclaimer,
  };
}
