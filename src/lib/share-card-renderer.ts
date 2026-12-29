import QRCode from "qrcode";
import { formatThaiPhone, formatThb } from "@/lib/format";
import { loadImageForCanvas } from "@/lib/listing-utils";

export interface ShareCardRenderInput {
  id: string;
  title: string;
  priceThb: number;
  priceType: "fixed" | "negotiable" | "call" | "show";
  status?: "active" | "sold" | "paused" | "hidden" | string;
  province: string;
  stockCode?: string;
  material?: string;
  yearBe?: string | number;
  hasBox?: boolean;
  casing?: string;
  certificateIssuer?: string;
  tags?: string[];
  photoUrls: string[];
  sellerName: string;
  sellerKycVerified?: boolean;
  sellerPhone?: string;
  sellerLineId?: string;
  targetUrl: string;
}

export function getShareCardPriceLabel(
  input: Pick<ShareCardRenderInput, "priceThb" | "priceType" | "status">
): string {
  if (input.status === "sold") return "ปิดการขายแล้ว";
  if (input.priceType === "call") return "โทรสอบถาม";
  if (input.priceType === "show") return "พระโชว์";
  return formatThb(input.priceThb);
}

/**
 * Wraps Thai/mixed text cleanly into at most `maxLines` lines using Canvas `measureText`,
 * preferring spaces/separators when available and falling back to grapheme-safe character splits
 * (so Thai vowels/tone marks are never orphaned on a new line).
 */
function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [""];

  // Prefer splitting on spaces first so parenthetical phrases like "(พระราชวชิรสุนทร)" stay intact;
  // only fall back to Thai word segmentation if a single space-separated token exceeds maxWidth.
  const spaceTokens = clean.split(/(\s+)/).filter(Boolean);
  let units: string[] = [];
  const seg =
    typeof Intl !== "undefined" && "Segmenter" in Intl
      ? new Intl.Segmenter("th", { granularity: "word" })
      : null;

  for (const tok of spaceTokens) {
    if (ctx.measureText(tok).width > maxWidth && seg) {
      units.push(...Array.from(seg.segment(tok), (s) => s.segment));
    } else {
      units.push(tok);
    }
  }

  const lines: string[] = [];
  let current = "";

  const pushEllipsis = (line: string): string => {
    let trimmed = line.trimEnd();
    while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
      trimmed = trimmed.slice(0, -1).trimEnd();
    }
    return `${trimmed}…`;
  };

  for (let i = 0; i < units.length; i++) {
    const unit = units[i];
    const candidate = current ? `${current}${unit}` : unit.trimStart();

    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
      continue;
    }

    if (current) {
      if (lines.length + 1 >= maxLines) {
        lines.push(pushEllipsis(candidate));
        return lines;
      }
      lines.push(current.trimEnd());
      current = unit.trimStart();
    } else {
      // Single token wider than maxWidth: break char-by-char
      let chunk = "";
      for (const ch of unit) {
        if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
          if (lines.length + 1 >= maxLines) {
            lines.push(pushEllipsis(chunk));
            return lines;
          }
          lines.push(chunk);
          chunk = ch;
        } else {
          chunk += ch;
        }
      }
      current = chunk;
    }
  }

  if (current) {
    lines.push(
      ctx.measureText(current).width > maxWidth ? pushEllipsis(current) : current.trimEnd()
    );
  }

  return lines.slice(0, maxLines);
}

function drawSmartPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;

  const imgRatio = iw / ih;
  const boxRatio = w / h;

  // Fill frame with dark warm backdrop first
  ctx.fillStyle = "#181513";
  ctx.fillRect(x, y, w, h);

  // If photo aspect ratio is close to box aspect ratio, draw clean cover (zero letterbox bars)
  if (Math.abs(imgRatio - boxRatio) <= 0.24) {
    const scale = Math.max(w / iw, h / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    return;
  }

  // Otherwise draw a softly blurred darkened ambient cover backdrop + crisp uncropped contain foreground
  ctx.save();
  try {
    ctx.filter = "blur(24px) brightness(0.42) saturate(1.15)";
    const coverScale = Math.max(w / iw, h / ih) * 1.12;
    const cw = iw * coverScale;
    const ch = ih * coverScale;
    ctx.drawImage(img, x + (w - cw) / 2, y + (h - ch) / 2, cw, ch);
  } catch {
    // Fallback solid dark velvet backdrop if ctx.filter unsupported
    ctx.fillStyle = "#1B1714";
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();

  const containScale = Math.min(w / iw, h / ih);
  const dw = iw * containScale;
  const dh = ih * containScale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  options: {
    bg: string;
    border?: string;
    color: string;
    font: string;
    padX?: number;
    height?: number;
    radius?: number;
  }
): number {
  const padX = options.padX ?? 16;
  const height = options.height ?? 38;
  const radius = options.radius ?? height / 2;
  ctx.font = options.font;
  const textW = ctx.measureText(text).width;
  const pillW = Math.ceil(textW + padX * 2);

  ctx.save();
  ctx.fillStyle = options.bg;
  ctx.beginPath();
  ctx.roundRect(x, y, pillW, height, radius);
  ctx.fill();
  if (options.border) {
    ctx.strokeStyle = options.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.fillStyle = options.color;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + padX, y + height / 2 + 1);
  ctx.restore();

  return pillW;
}

export async function renderListingShareCard(
  input: ShareCardRenderInput
): Promise<HTMLCanvasElement | null> {
  if (typeof document === "undefined") return null;

  // Wait for web fonts (Noto Sans Thai Looped / Plus Jakarta Sans) so Thai glyphs render crisply
  try {
    if (document.fonts?.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]);
    }
  } catch {
    // ignore
  }

  const FONT_THAI = '"Noto Sans Thai Looped", "Plus Jakarta Sans", "Tahoma", sans-serif';
  const FONT_LATIN = '"Plus Jakarta Sans", "Noto Sans Thai Looped", sans-serif';

  const canvas = document.createElement("canvas");
  const W = 1080;
  const H = 1350;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // =========================================================================
  // 1. Warm Collector Parchment Canvas Background
  // =========================================================================
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, "#F7F3EB");
  bgGrad.addColorStop(1, "#EDE6DA");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative ambient glow behind top section
  const topGlow = ctx.createRadialGradient(W / 2, 340, 40, W / 2, 340, 620);
  topGlow.addColorStop(0, "rgba(212, 168, 84, 0.10)");
  topGlow.addColorStop(1, "rgba(212, 168, 84, 0)");
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 106, W, 650);

  // =========================================================================
  // 2. Obsidian Brand Header Bar + Warm Gold-Terracotta Accent Line
  // =========================================================================
  ctx.fillStyle = "#161514";
  ctx.fillRect(0, 0, W, 108);

  const accentGrad = ctx.createLinearGradient(0, 0, W, 0);
  accentGrad.addColorStop(0, "#D4472C");
  accentGrad.addColorStop(0.5, "#D9A441");
  accentGrad.addColorStop(1, "#D4472C");
  ctx.fillStyle = accentGrad;
  ctx.fillRect(0, 104, W, 4);

  // XO Seal Badge
  ctx.fillStyle = "#D4472C";
  ctx.beginPath();
  ctx.roundRect(44, 23, 60, 60, 14);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 26px ${FONT_LATIN}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("XO", 74, 54);

  // SiamXO Wordmark
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.font = `800 38px ${FONT_LATIN}`;
  ctx.fillStyle = "#FFFFFF";
  const siamW = ctx.measureText("Siam").width;
  ctx.fillText("Siam", 120, 64);
  ctx.fillStyle = "#EF5B3E";
  ctx.fillText("XO", 120 + siamW, 64);

  ctx.fillStyle = "rgba(255,255,255,0.52)";
  ctx.font = `500 16px ${FONT_THAI}`;
  ctx.fillText("ส่อง · เช่า · วัตถุมงคลออนไลน์", 120, 88);

  // Right Pill: Stock Code or Listing ID + Domain
  const stockCode = input.stockCode?.trim() || "";
  const rightPillText = stockCode
    ? `รหัส ${stockCode}  •  siamxo.com`
    : `#${input.id}  •  siamxo.com`;
  ctx.font = `600 20px ${FONT_LATIN}`;
  const pillW = Math.ceil(ctx.measureText(rightPillText).width + 36);
  ctx.fillStyle = "rgba(255,255,255,0.09)";
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(W - 44 - pillW, 33, pillW, 42, 21);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#F5EFE4";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(rightPillText, W - 44 - pillW / 2, 55);

  // =========================================================================
  // 3. Tight-Framed Showcase Photos (Zero Ugly Gray Letterbox Bars!)
  // =========================================================================
  const validPhotos = input.photoUrls.filter(Boolean);
  const photoTop = 136;
  const photoBoxH = 516; // Inner 496px -> ~0.95 aspect ratio for paired cards (matches 1:1 & 4:5 cleanly!)

  const drawShowcaseFrame = async (
    url: string | undefined,
    x: number,
    w: number,
    label: string,
    isFirst: boolean
  ) => {
    // Elevated warm-white museum mat frame with soft shadow
    ctx.save();
    ctx.shadowColor = "rgba(22, 20, 18, 0.12)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.roundRect(x, photoTop, w, photoBoxH, 24);
    ctx.fill();
    ctx.restore();

    // Subtle hairline gold-stone outer stroke
    ctx.strokeStyle = "#E5DDD0";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, photoTop, w, photoBoxH, 24);
    ctx.stroke();

    const pad = 10;
    const ix = x + pad;
    const iy = photoTop + pad;
    const iw = w - pad * 2;
    const ih = photoBoxH - pad * 2;

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(ix, iy, iw, ih, 16);
    ctx.clip();

    const loaded = url ? await loadImageForCanvas(url) : null;
    if (loaded) {
      drawSmartPhoto(ctx, loaded, ix, iy, iw, ih);
    } else {
      const grad = ctx.createLinearGradient(ix, iy, ix + iw, iy + ih);
      grad.addColorStop(0, "#2A2623");
      grad.addColorStop(1, "#181614");
      ctx.fillStyle = grad;
      ctx.fillRect(ix, iy, iw, ih);
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `600 28px ${FONT_THAI}`;
      ctx.fillText(input.title.slice(0, 18) || "SiamXO", ix + iw / 2, iy + ih / 2);
    }

    // Subtle bottom gradient vignette so label pill pops cleanly over any photo
    const vig = ctx.createLinearGradient(0, iy + ih - 90, 0, iy + ih);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(0,0,0,0.52)");
    ctx.fillStyle = vig;
    ctx.fillRect(ix, iy + ih - 90, iw, 90);
    ctx.restore();

    // Frosted label pill bottom-left
    ctx.save();
    ctx.font = `600 18px ${FONT_THAI}`;
    const labelW = Math.ceil(ctx.measureText(label).width + 42);
    const pillX = ix + 16;
    const pillY = iy + ih - 50;
    ctx.fillStyle = "rgba(20, 19, 18, 0.78)";
    ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, labelW, 34, 17);
    ctx.fill();
    ctx.stroke();

    // Warm gold dot inside pill
    ctx.fillStyle = "#E5B454";
    ctx.beginPath();
    ctx.arc(pillX + 16, pillY + 17, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(label, pillX + 28, pillY + 18);
    ctx.restore();

    // Top-left status badge on first photo (Sold / Show / Certificate)
    if (isFirst) {
      const isSold = input.status === "sold";
      const isShow = input.priceType === "show" && !isSold;
      const hasCert =
        Boolean(input.certificateIssuer) && input.certificateIssuer !== "none";

      if (isSold || isShow) {
        drawPill(ctx, isSold ? "ปิดการขายแล้ว" : "พระโชว์ · ไม่เปิดเช่า", ix + 16, iy + 16, {
          bg: isSold ? "rgba(22,21,20,0.88)" : "rgba(7,113,135,0.92)",
          border: "rgba(255,255,255,0.28)",
          color: "#FFFFFF",
          font: `700 19px ${FONT_THAI}`,
          padX: 18,
          height: 38,
        });
      } else if (hasCert) {
        drawPill(ctx, `✓ มีบัตรรับรอง`, ix + 16, iy + 16, {
          bg: "rgba(22, 101, 52, 0.90)",
          border: "rgba(187, 247, 208, 0.45)",
          color: "#FFFFFF",
          font: `700 18px ${FONT_THAI}`,
          padX: 16,
          height: 36,
        });
      }
    }
  };

  if (validPhotos.length >= 2) {
    await drawShowcaseFrame(validPhotos[0], 44, 484, "ด้านหน้า", true);
    await drawShowcaseFrame(validPhotos[1], 552, 484, "ด้านหลัง", false);
  } else {
    await drawShowcaseFrame(validPhotos[0], 44, 992, "รูปองค์จริง", true);
  }

  // =========================================================================
  // 4. Elevated Details Card (2-Line Title + Spec Pills + Price + Contact + QR)
  // =========================================================================
  const cardX = 44;
  const cardY = 678;
  const cardW = 992;
  const cardH = 618;

  ctx.save();
  ctx.shadowColor = "rgba(22, 20, 18, 0.09)";
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 28);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = "#E7DFD2";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 28);
  ctx.stroke();

  const innerX = cardX + 40;
  const innerMaxW = cardW - 80;

  // 4a. Title — Clean 2-Line Thai Wrapping (Never truncates after 32 chars!)
  ctx.fillStyle = "#161514";
  ctx.font = `700 35px ${FONT_THAI}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const titleLines = wrapCanvasText(ctx, input.title || "พระเครื่อง SiamXO", innerMaxW, 2);
  let cursorY = cardY + 62;
  for (const line of titleLines) {
    ctx.fillText(line, innerX, cursorY);
    cursorY += 48;
  }

  // 4b. Spec Chips Row (Material / Year / Box / Casing / Certificate)
  const specItems: { label: string; highlight?: boolean }[] = [];
  if (input.material) specItems.push({ label: input.material });
  if (input.yearBe) specItems.push({ label: `ปี ${input.yearBe}` });
  if (input.hasBox) specItems.push({ label: "กล่องเดิม" });
  if (input.casing && input.casing !== "ไม่เลี่ยม") specItems.push({ label: input.casing });
  if (input.certificateIssuer && input.certificateIssuer !== "none") {
    specItems.push({ label: `บัตร: ${input.certificateIssuer}`, highlight: true });
  }
  if (specItems.length === 0 && input.province) {
    specItems.push({ label: input.province });
  }

  const chipY = cursorY - 6;
  let chipX = innerX;
  for (const sp of specItems.slice(0, 5)) {
    ctx.font = `600 20px ${FONT_THAI}`;
    const approxW = Math.ceil(ctx.measureText(sp.label).width + 32);
    if (chipX + approxW > innerX + innerMaxW) break;
    const drawnW = drawPill(ctx, sp.label, chipX, chipY, {
      bg: sp.highlight ? "#ECFDF5" : "#F6F2EA",
      border: sp.highlight ? "#A7F3D0" : "#E5DDD0",
      color: sp.highlight ? "#065F46" : "#44403C",
      font: `600 20px ${FONT_THAI}`,
      padX: 16,
      height: 36,
      radius: 18,
    });
    chipX += drawnW + 10;
  }

  // Subtle horizontal divider separating header specs from price/contact + QR
  const dividerY = chipY + 58;
  ctx.strokeStyle = "#EFE9DE";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(innerX, dividerY);
  ctx.lineTo(cardX + cardW - 40, dividerY);
  ctx.stroke();

  // =========================================================================
  // 5. Lower Split Area: Left (Price, Seller, Contact, Tags) | Right (QR Card)
  // =========================================================================
  const lowerTop = dividerY + 26;
  const qrCardW = 248;
  const qrCardX = cardX + cardW - 40 - qrCardW;
  const leftMaxW = qrCardX - innerX - 28;

  // 5a. Price Kicker + Large Price
  const isSold = input.status === "sold";
  const priceLabel = getShareCardPriceLabel(input);
  const priceKicker = isSold
    ? "สถานะประกาศ"
    : input.priceType === "show"
    ? "ประเภทประกาศ"
    : input.priceType === "call"
    ? "ราคาแบ่งปัน"
    : "ราคาเปิดเช่า";

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#8A8378";
  ctx.font = `600 19px ${FONT_THAI}`;
  ctx.fillText(priceKicker, innerX, lowerTop + 16);

  ctx.fillStyle = isSold
    ? "#666662"
    : input.priceType === "show"
    ? "#077187"
    : "#D4472C";
  ctx.font = `800 66px ${FONT_LATIN}`;
  ctx.fillText(priceLabel, innerX, lowerTop + 86);

  if (input.priceType === "negotiable" && !isSold) {
    const priceW = ctx.measureText(priceLabel).width;
    if (priceW + 140 <= leftMaxW) {
      drawPill(ctx, "ต่อรองได้", innerX + priceW + 16, lowerTop + 44, {
        bg: "#FFF4ED",
        border: "#FBD5C3",
        color: "#C2410C",
        font: `600 18px ${FONT_THAI}`,
        padX: 14,
        height: 34,
      });
    }
  }

  // 5b. Seller Name (avoid duplicating "ร้าน") + KYC Badge
  const sellerRowY = lowerTop + 138;
  const rawShop = (input.sellerName || "ร้านค้าสมาชิก").trim();
  const displayShop = rawShop.startsWith("ร้าน") ? rawShop : `ร้าน${rawShop}`;

  ctx.fillStyle = "#161514";
  ctx.font = `700 27px ${FONT_THAI}`;
  const maxShopW = input.sellerKycVerified ? leftMaxW - 115 : leftMaxW;
  const shopLine = wrapCanvasText(ctx, displayShop, maxShopW, 1)[0];
  ctx.fillText(shopLine, innerX, sellerRowY);

  if (input.sellerKycVerified) {
    const shopW = ctx.measureText(shopLine).width;
    drawPill(ctx, "✓ KYC", innerX + shopW + 12, sellerRowY - 26, {
      bg: "#E0F2FE",
      border: "#BAE6FD",
      color: "#0369A1",
      font: `700 17px ${FONT_LATIN}`,
      padX: 12,
      height: 30,
    });
  }

  // 5c. Formatted Phone & LINE Contact Row
  const contactY = sellerRowY + 46;
  const cleanPhone = input.sellerPhone ? formatThaiPhone(input.sellerPhone) : "";
  const cleanLine = input.sellerLineId?.trim() || "";
  const contactSegments: string[] = [];
  if (cleanPhone) contactSegments.push(`โทร ${cleanPhone}`);
  if (cleanLine) contactSegments.push(`LINE: ${cleanLine}`);

  ctx.fillStyle = "#44403C";
  ctx.font = `600 23px ${FONT_THAI}`;
  const contactText =
    contactSegments.length > 0
      ? contactSegments.join("   |   ")
      : `พื้นที่ร้าน: ${input.province}`;
  const contactLine = wrapCanvasText(ctx, contactText, leftMaxW, 1)[0];
  ctx.fillText(contactLine, innerX, contactY);

  // 5d. Location + Trust Hint Line
  const locY = contactY + 38;
  ctx.fillStyle = "#077187";
  ctx.font = `600 20px ${FONT_THAI}`;
  ctx.fillText(
    `${input.province}  •  สแกน QR เพื่อส่องรูปชัดและติดต่อโดยตรง`,
    innerX,
    locY
  );

  // 5e. Hashtag Chips (Clean & Never Clipped Awkwardly)
  const validTags = (input.tags ?? []).map((t) => t.trim()).filter(Boolean).slice(0, 4);
  if (validTags.length > 0) {
    let tx = innerX;
    const ty = Math.min(locY + 22, cardY + cardH - 48);
    for (const tag of validTags) {
      const label = tag.startsWith("#") ? tag : `#${tag}`;
      ctx.font = `500 18px ${FONT_THAI}`;
      const wEstimate = Math.ceil(ctx.measureText(label).width + 24);
      if (tx + wEstimate > innerX + leftMaxW) break;
      const drawnW = drawPill(ctx, label, tx, ty, {
        bg: "#F5F4F0",
        color: "#6B6760",
        font: `500 18px ${FONT_THAI}`,
        padX: 12,
        height: 30,
        radius: 15,
      });
      tx += drawnW + 8;
    }
  }

  // 5f. Right Framed QR Showcase Tile
  const qrCardH = 294;
  const qrCardY = Math.min(lowerTop, cardY + cardH - qrCardH - 28);

  ctx.fillStyle = "#FAF7F1";
  ctx.strokeStyle = "#E4DBC9";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(qrCardX, qrCardY, qrCardW, qrCardH, 22);
  ctx.fill();
  ctx.stroke();

  const qrDataUrl = await QRCode.toDataURL(input.targetUrl, {
    width: 260,
    margin: 1,
    color: { dark: "#161514", light: "#FFFFFF" },
  });
  const qrImg = await loadImageForCanvas(qrDataUrl);
  if (qrImg) {
    const qrBox = 204;
    const qrX = qrCardX + (qrCardW - qrBox) / 2;
    const qrY = qrCardY + 18;
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.roundRect(qrX - 6, qrY - 6, qrBox + 12, qrBox + 12, 16);
    ctx.fill();
    ctx.drawImage(qrImg, qrX, qrY, qrBox, qrBox);
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#161514";
  ctx.font = `700 18px ${FONT_THAI}`;
  ctx.fillText("สแกนส่องรูปคมชัด", qrCardX + qrCardW / 2, qrCardY + qrCardH - 36);
  ctx.fillStyle = "#D4472C";
  ctx.font = `700 15px ${FONT_LATIN}`;
  ctx.fillText("siamxo.com", qrCardX + qrCardW / 2, qrCardY + qrCardH - 14);

  // =========================================================================
  // 6. Subtle Collector Footer
  // =========================================================================
  ctx.textAlign = "center";
  ctx.fillStyle = "#8C8478";
  ctx.font = `500 17px ${FONT_THAI}`;
  ctx.fillText("SiamXO · แพลตฟอร์มส่องและเช่าพระเครื่องยุคใหม่", W / 2, H - 22);

  return canvas;
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png");
  });
}
