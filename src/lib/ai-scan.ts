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

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `${vertical.aiSystemPrompt}\nหมวดหมู่ที่มีในระบบ: ${entityList}\nคำใบ้จากผู้ใช้: ${input.hintText || "ไม่มี"}\nช่วยวิเคราะห์รูปและคืน JSON เท่านั้น`,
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
              estimatedPriceMin: { type: Type.NUMBER },
              estimatedPriceMax: { type: Type.NUMBER },
              confidenceNote: { type: Type.STRING },
              temple: { type: Type.STRING },
              edition: { type: Type.STRING },
              yearBe: { type: Type.NUMBER },
              material: { type: Type.STRING },
              casing: { type: Type.STRING },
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
              "estimatedPriceMin",
              "estimatedPriceMax",
              "confidenceNote",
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
          estimatedPriceMin: Number(parsed.estimatedPriceMin) || 1000,
          estimatedPriceMax: Number(parsed.estimatedPriceMax) || 15000,
          confidenceNote: parsed.confidenceNote,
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

  // Graceful demo / heuristic fallback (works out-of-the-box before GEMINI_API_KEY is added)
  const combined = normalizeThaiQuery(`${input.hintText ?? ""} ${input.fileName ?? ""}`);
  const matched =
    vertical.entities.find(
      (e) =>
        combined.includes(e.nameTh.toLowerCase()) ||
        combined.includes(e.slug.replaceAll("-", " ")) ||
        e.aliases.some((alias) => combined.includes(alias.toLowerCase()))
    ) ?? vertical.entities[0];

  const yearMatch = combined.match(/\b(24\d{2}|25\d{2})\b/);
  const yearBe = yearMatch ? Number(yearMatch[1]) : 2536;
  const materialMatch = ["เนื้อผง", "เนื้อดิน", "เนื้อว่าน", "เนื้อทองแดง", "เนื้อนวะโลหะ", "เนื้อเงิน", "เนื้อทองผสม", "เนื้ออัลปาก้า"].find(
    (m) => combined.includes(m.replace("เนื้อ", "")) || combined.includes(m)
  );
  const priceRange = matched.priceRangeThb ?? [1500, 15000];
  const midLow = Math.max(priceRange[0], Math.round((matched.medianPriceThb ?? 5000) * 0.65 / 100) * 100);
  const midHigh = Math.min(priceRange[1], Math.round((matched.medianPriceThb ?? 10000) * 1.45 / 100) * 100);

  return {
    mode: "demo",
    suggestedTitle: `${matched.nameTh} ${input.hintText?.trim() ? input.hintText.trim() : `รุ่นยอดนิยม ปี ${yearBe}`} ${materialMatch ?? "สภาพสวยเดิม"}`.trim(),
    categoryEntitySlug: matched.slug,
    categoryNameTh: matched.nameTh,
    estimatedPriceMin: midLow,
    estimatedPriceMax: midHigh,
    confidenceNote:
      "โหมดสาธิต MVP (ยังไม่ได้ใส่ GEMINI_API_KEY) — ระบบจับคู่หมวดหมู่จากคำใบ้/ชื่อไฟล์ เมื่อใส่ API Key ใน .env.local จะวิเคราะห์ภาพจริงด้วย Gemini 2.5 Flash ทันที",
    extractedAttributes: {
      temple: matched.aliases.find((a) => a.startsWith("วัด")) ?? "",
      edition: "รุ่นยอดนิยม (ตรวจสอบจากองค์จริง)",
      yearBe,
      material: materialMatch ?? "เนื้อผง",
      casing: "เลี่ยมกันน้ำ",
      certificateIssuer: "none",
      guarantee: "รับประกันแท้ 30 วัน",
    },
    suggestedDescription: `${matched.nameTh} สภาพสวยตามรูปจริง รายละเอียดคมชัด เหมาะสำหรับสะสมหรือบูชา สนใจสอบถามหรือขอดูรูปเพิ่มทุกมุมผ่านแชท/LINE ได้เลย (สามารถนัดรับหรือส่งพัสดุมีประกันได้)`,
    suggestedTags: [matched.nameTh, materialMatch ?? "สภาพสวย", `ปี ${yearBe}`],
    disclaimer: vertical.aiScanDisclaimer,
  };
}
