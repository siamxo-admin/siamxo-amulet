import { GoogleGenAI, PartMediaResolutionLevel, Type } from "@google/genai";
import { getActiveVertical } from "@/config/verticals";
import { normalizeThaiQuery } from "@/lib/format";
import type { AiScanResult } from "@/types/collectible";

/**
 * Strips hallucinated foreign-script tokens (Arabic, Lao, CJK, Cyrillic, Devanagari,
 * replacement boxes U+FFFD / U+25AF, etc.) that LLMs occasionally emit on blurry Thai engravings.
 * Keeps strictly Thai (U+0E00–U+0E7F), printable ASCII, and safe editorial punctuation.
 */
function sanitizeAiText(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw
    .normalize("NFC")
    .replace(/[^\u0E00-\u0E7F\u0020-\u007E\n\t–—·•“”‘’…฿°×±]/g, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\(\s*\)/g, "")
    .trim();
}

function sanitizeAiStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => sanitizeAiText(item))
    .filter((s) => s.length > 0);
}

export async function analyzeCollectibleWithAi(input: {
  images?: { base64: string; mimeType: string }[];
  imageBase64?: string;
  imageMimeType?: string;
  hintText?: string;
  fileName?: string;
}): Promise<AiScanResult> {
  const vertical = getActiveVertical();
  const apiKey = process.env.GEMINI_API_KEY;

  const normalizedImages =
    input.images && input.images.length > 0
      ? input.images
      : input.imageBase64
      ? [{ base64: input.imageBase64, mimeType: input.imageMimeType || "image/jpeg" }]
      : [];

  if (apiKey && normalizedImages.length > 0) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const categoryList = vertical.entities
        .filter((e) => e.entityType !== "monk")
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
ประเภทวัตถุมงคลในระบบ (เลือก categoryEntitySlug จาก 14 หมวดนี้เท่านั้น): ${categoryList}
จำนวนรูปที่ผู้ใช้ส่งมา: ${normalizedImages.length} รูป (อาจรวมด้านหน้า ด้านหลัง ขอบตัด ใต้ฐาน กล่องเดิม หรือบัตรรับรอง — ให้สังเกตรวมทุกภาพ!)
คำใบ้จากผู้ใช้: ${input.hintText || "ไม่มี"}

กฎสำคัญที่สุด (ต้องทำตามอย่างเคร่งครัด):
1. แยก "ประเภทวัตถุมงคล" (categoryEntitySlug) ออกจาก "ชื่อพระเกจิ" (monkName) ชัดเจน:
   - พระสมเด็จ → "phra-somdej"
   - พระกรุ / พระเก่า / เบญจภาคี (พระรอด, ซุ้มกอ, นางพญา, ผงสุพรรณ, ท่ากระดาน) → "phra-kru"
   - พระปิดตา → "phra-pidta"
   - เหรียญรูปเหมือน / เหรียญพระเกจิ / เหรียญเสมา / เหรียญหล่อ → "rian-kanajarn" (**ห้ามจัดเหรียญพระเกจิไปอยู่ใน "kruang-rang" เด็ดขาด!**)
   - พระกริ่ง / พระชัยวัฒน์ → "phra-kring"
   - พระเนื้อผง / ดิน / ว่าน / ขุนแผนเกจิ → "phra-phong"
   - รูปหล่อ / ลอยองค์ → "roop-lor"
   - พระบูชาขนาดตั้งโต๊ะ/หิ้งพระ → "phra-bucha"
   - เครื่องราง / ของขลัง (ตะกรุด, เบี้ยแก้, มีดหมอ, เสือ, สิงห์, ราหู, ลูกอม) → "kruang-rang"
   - ผ้ายันต์ / รูปถ่าย / ล็อกเก็ต → "phayant-locket"
   - องค์เทพ / เทวรูป (พระพิฆเนศ, ท้าวเวสสุวรรณ, พญาครุฑ, พญานาค, พระพรหม, พระแม่ลักษมี, กวนอู, ไฉ่ซิงเอี๊ย) → "ong-thep"
   - งานพุทธศิลป์ร่วมสมัย (งานปั้น/เหรียญอาร์ตลิมิเต็ด) → "phutthasin"
   - อุปกรณ์พระเครื่อง (กรอบพระ, ตลับ, สร้อย, กล้องส่องพระ, กล่องเก็บ) → "accessories"
   - อื่นๆ (หนังสือพระ, ย่าม, จีวร) → "others"
2. **อ่านปี พ.ศ. อย่างละเอียด (สำคัญมาก!) — ห้ามเดา แต่ห้ามพลาดเลขไทยตามขอบโค้ง:**
   - กวาดสายตาอ่านข้อความทีละโซน: รอบขอบโค้งด้านซ้าย–ขวา, ต่อท้ายชื่อจังหวัด/ชื่อวัด, ด้านหลังเหรียญ, ใต้ฐาน, กล่อง และบัตรรับรอง
   - มองหาทั้งเลขไทย (ขึ้นต้นด้วย ๒๔ หรือ ๒๕ เช่น ๒๕xx) และเลขอารบิก (24xx / 25xx)
   - เมื่อเห็นตัวเลขปี พ.ศ. 4 หลักชัดเจนในภาพ (แม้วางเอียงหรือโค้งตามขอบ) → แปลงเป็นเลขอารบิกใส่ yearBe และใส่ yearLabel เป็นรูปแบบ "XXXX (เลขไทย)" พร้อมระบุตำแหน่งที่พบใน keyObservations
   - **ห้ามเดาหรือหยิบปีจากความรู้เก่าเด็ดขาด!** หากไม่เห็นตัวเลขครบ 4 หลักชัดเจนในภาพ หรืออ่านไม่ชัด → ให้คืน yearBe = 0 และ yearLabel = "ไม่ระบุ / รอตรวจสอบจากกล่องเดิมหรือใบรายการจัดสร้าง"
3. **อ่านโค้ดและเลขรันอย่างละเอียด (จุดที่คนเล่นพระดูอันดับแรก):**
   - ส่องหาเลขโค้ดไทย/อารบิก (เช่น ๑๖, ๙๙, 128), โค้ดตอก/อักษรย่อ (เช่น ก.ง, นะ, ฆ), สัญลักษณ์โค้ด (เช่น โค้ดรัศมี, ดอกจัน, ใบโพธิ์), ตะกรุด, และสีลงยา/ขอบรุ้งที่เห็นจริงจากทุกภาพ
   - ใส่ไว้ใน visibleCodes เป็นรายการสั้นๆ ชัดๆ และอธิบายตำแหน่งที่พบใน keyObservations
4. **ห้ามประเมินหรือตั้งราคากลางเอง**
5. ระบุ monkName (เช่น "หลวงปู่อิ่ม ปัญญาวุโธ") แยกออกมาชัดเจนถ้ามองเห็น
6. **ภาษาและตัวอักษร (เคร่งครัดมาก):** ตอบโดยใช้ **เฉพาะอักษรภาษาไทย ตัวเลขไทย/อารบิก และภาษาอังกฤษเท่านั้น** ห้ามแทรกอักษรภาษาอื่น (เช่น อาหรับ ลาว เขมร พม่า จีน เกาหลี ญี่ปุ่น รัสเซีย) หรือสัญลักษณ์แปลกปลอมเด็ดขาด — หากอ่านตัวอักษรบนเหรียญหรือชื่อพระเกจิไม่ชัดเจน ให้เขียนว่า "(อ่านไม่ชัด)" แทนการเดาอักขระ
7. **ประเมิน hasVisibleText อย่างซื่อสัตย์:** ตั้งค่า hasVisibleText = true เฉพาะเมื่อเห็นตัวอักษรไทย/ชื่อพระ/ชื่อวัด/ปี พ.ศ. ที่อ่านได้จริงบนองค์พระหรือกล่องเดิมเท่านั้น — หากเป็นพระผง พระกรุ หรือพระปิดตาที่ **ไม่มีตัวอักษรให้อ่าน** และคุณต้องคาดเดาจากรูปทรง/พิมพ์/สีผิว ให้ตั้งค่า hasVisibleText = false`,
              },
              ...normalizedImages.map((img) => ({
                inlineData: {
                  mimeType: img.mimeType,
                  data: img.base64,
                },
                mediaResolution: {
                  level: PartMediaResolutionLevel.MEDIA_RESOLUTION_HIGH,
                },
              })),
            ],
          },
        ],
        config: {
          temperature: 0.2,
          responseMimeType: "application/json",
          responseJsonSchema: {
            type: Type.OBJECT,
            properties: {
              suggestedTitle: { type: Type.STRING },
              monkName: { type: Type.STRING },
              categoryEntitySlug: { type: Type.STRING },
              categoryNameTh: { type: Type.STRING },
              yearBe: { type: Type.INTEGER },
              yearLabel: { type: Type.STRING },
              hasVisibleText: { type: Type.BOOLEAN },
              visibleCodes: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              confidenceNote: { type: Type.STRING },
              temple: { type: Type.STRING },
              edition: { type: Type.STRING },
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
              "yearLabel",
              "confidenceNote",
              "keyObservations",
              "suggestedDescription",
            ],
          },
        },
      });

      if (response.text) {
        const parsed = JSON.parse(response.text);
        const matchedEntity = vertical.entities.find(
          (e) => e.slug === parsed.categoryEntitySlug
        );
        const validYear =
          parsed.yearBe && Number(parsed.yearBe) >= 2400 && Number(parsed.yearBe) <= 2575
            ? Number(parsed.yearBe)
            : undefined;

        const cleanTitle = sanitizeAiText(parsed.suggestedTitle);
        const cleanMonk = sanitizeAiText(parsed.monkName);
        const cleanYearLabel = sanitizeAiText(parsed.yearLabel);
        const cleanCategoryName = sanitizeAiText(parsed.categoryNameTh);
        const cleanConfidence = sanitizeAiText(parsed.confidenceNote);
        const cleanDescription = sanitizeAiText(parsed.suggestedDescription);
        const cleanTemple = sanitizeAiText(parsed.temple);
        const cleanEdition = sanitizeAiText(parsed.edition);
        const cleanMaterial = sanitizeAiText(parsed.material);
        const cleanCasing = sanitizeAiText(parsed.casing);

        return {
          mode: "live",
          suggestedTitle: cleanTitle || matchedEntity?.nameTh || "รายการวัตถุมงคล",
          monkName: cleanMonk,
          categoryEntitySlug: matchedEntity?.slug ?? "rian-kanajarn",
          categoryNameTh: matchedEntity?.nameTh ?? cleanCategoryName,
          yearLabel: validYear
            ? cleanYearLabel && cleanYearLabel.includes(String(validYear))
              ? cleanYearLabel
              : String(validYear)
            : cleanYearLabel || "ไม่ระบุ / รอตรวจสอบจากกล่องเดิม",
          hasVisibleText: Boolean(parsed.hasVisibleText),
          visibleCodes: sanitizeAiStringArray(parsed.visibleCodes),
          confidenceNote: cleanConfidence,
          keyObservations: sanitizeAiStringArray(parsed.keyObservations),
          extractedAttributes: {
            temple: cleanTemple,
            edition: cleanEdition,
            yearBe: validYear,
            material: cleanMaterial || "อื่นๆ",
            casing: cleanCasing || "ไม่เลี่ยม",
            certificateIssuer: "none",
            guarantee: "รับประกันแท้ 30 วัน",
          },
          suggestedDescription: cleanDescription,
          suggestedTags: sanitizeAiStringArray(parsed.suggestedTags),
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
    ) ?? vertical.entities.find((e) => e.slug === "rian-kanajarn") ?? vertical.entities[0];

  const yearMatch = combined.match(/\b(24\d{2}|25\d{2})\b/);
  const shortYearMatch = !yearMatch ? combined.match(/ปี\s*(\d{2})\b/) : null;
  const yearBe = yearMatch
    ? Number(yearMatch[1])
    : shortYearMatch
    ? 2500 + Number(shortYearMatch[1])
    : undefined;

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
    matched.aliases.find((a) => a.startsWith("วัด")) ?? "";

  return {
    mode: "demo",
    suggestedTitle: `${matched.nameTh} ${input.hintText?.trim() || ""} ${materialMatch ?? ""}`.trim(),
    monkName: matched.entityType === "monk" ? matched.nameTh : "",
    categoryEntitySlug: matched.slug,
    categoryNameTh: matched.nameTh,
    yearLabel: yearBe ? String(yearBe) : "ไม่ระบุ / รอตรวจสอบจากกล่องเดิม",
    visibleCodes: [],
    confidenceNote:
      "โหมดสาธิต MVP — เมื่ออัปโหลดรูปจริงและเชื่อมต่อ GEMINI_API_KEY ระบบจะอ่านอักขระ เลขโค้ด และโค้ดตอกด้วย AI จริง",
    keyObservations: [
      `ลักษณะเบื้องต้นใกล้เคียงหมวด ${matched.nameTh}${templeGuess ? ` (${templeGuess})` : ""}`,
      `เนื้อที่ระบุ/คาดการณ์: ${materialMatch ?? "ควรตรวจสอบผิวและมวลสารจากรูปซูมชัดๆ"}`,
      `แนะนำถ่ายเพิ่มมุมด้านหลัง ขอบตัด และใต้ฐาน เพื่อให้เห็นโค้ดตอก/เลขรันชัดเจน`,
    ],
    extractedAttributes: {
      temple: templeGuess,
      edition: input.hintText?.trim() || "ตรวจสอบจากองค์จริง",
      yearBe,
      material: materialMatch ?? "เนื้อทองแดง",
      casing: "ไม่เลี่ยม",
      certificateIssuer: "none",
      guarantee: "พิจารณาตามรูป",
    },
    suggestedDescription: `${matched.nameTh} สภาพสวยตามรูปจริง รายละเอียดคมชัด สนใจสอบถามหรือขอดูรูปเพิ่มทุกมุมผ่านแชท/LINE ได้เลย`,
    suggestedTags: [matched.nameTh, materialMatch ?? "สภาพสวย"].filter(Boolean),
    disclaimer: vertical.aiScanDisclaimer,
  };
}
