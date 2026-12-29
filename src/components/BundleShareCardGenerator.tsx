"use client";

import { useState } from "react";
import QRCode from "qrcode";
import { Download, Loader2, Share2 } from "lucide-react";
import type { BundleView } from "@/types/collectible";
import { formatThb } from "@/lib/format";
import { drawCoverOrContainImage, loadImageForCanvas } from "@/lib/listing-utils";

interface BundleShareCardGeneratorProps {
  bundle: BundleView;
}

export function BundleShareCardGenerator({ bundle }: BundleShareCardGeneratorProps) {
  const [generating, setGenerating] = useState(false);

  async function handleDownloadBundleCard() {
    setGenerating(true);
    try {
      const canvas = document.createElement("canvas");
      const width = 1080;
      const height = 1350;
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Dark Steam-inspired background
      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      bgGrad.addColorStop(0, "#152229");
      bgGrad.addColorStop(0.55, "#1E333E");
      bgGrad.addColorStop(1, "#131F26");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Top Brand Strip
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.fillRect(0, 0, width, 112);

      ctx.fillStyle = "#D4472C";
      ctx.beginPath();
      ctx.roundRect(52, 24, 64, 64, 14);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "800 28px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("XO", 84, 66);

      ctx.textAlign = "left";
      ctx.font = "800 40px sans-serif";
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText("Siam", 134, 70);
      ctx.fillStyle = "#D4472C";
      ctx.fillText("XO", 232, 70);

      // Bundle pill on right
      ctx.fillStyle = "rgba(52,164,190,0.28)";
      ctx.beginPath();
      ctx.roundRect(width - 310, 30, 258, 52, 26);
      ctx.fill();
      ctx.strokeStyle = "rgba(139,224,242,0.5)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#8BE0F2";
      ctx.textAlign = "center";
      ctx.font = "700 23px sans-serif";
      ctx.fillText(`BUNDLE · ${bundle.items.length} องค์`, width - 181, 64);

      // Photo collage (up to 4 real thumbnails)
      const shownItems = bundle.items.slice(0, 4);
      const extraCount = Math.max(0, bundle.items.length - 4);
      const pad = 52;
      const collageX = pad;
      const collageY = 148;
      const collageW = width - pad * 2;
      const collageH = 656;
      const gap = 18;

      const drawSlot = async (
        thumbUrl: string,
        itemTitle: string,
        x: number,
        y: number,
        w: number,
        h: number,
        badge?: string
      ) => {
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 22);
        ctx.fill();

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(x + 8, y + 8, w - 16, h - 16, 16);
        ctx.clip();
        const img = thumbUrl ? await loadImageForCanvas(thumbUrl) : null;
        if (img) {
          drawCoverOrContainImage(ctx, img, x + 8, y + 8, w - 16, h - 16, "cover", "#F4F4F1");
        } else {
          ctx.fillStyle = "#2A3E48";
          ctx.fillRect(x + 8, y + 8, w - 16, h - 16);
          ctx.fillStyle = "#C8D9E1";
          ctx.textAlign = "center";
          ctx.font = "600 24px sans-serif";
          ctx.fillText(itemTitle.slice(0, 14), x + w / 2, y + h / 2);
        }
        ctx.restore();

        if (badge) {
          ctx.fillStyle = "rgba(21,34,41,0.78)";
          ctx.beginPath();
          ctx.roundRect(x + 18, y + h - 54, Math.min(w - 36, 160), 38, 10);
          ctx.fill();
          ctx.fillStyle = "#FFFFFF";
          ctx.textAlign = "center";
          ctx.font = "700 20px sans-serif";
          ctx.fillText(badge, x + 18 + Math.min(w - 36, 160) / 2, y + h - 28);
        }
      };

      if (shownItems.length === 2) {
        const w = (collageW - gap) / 2;
        await drawSlot(shownItems[0].thumbUrl, shownItems[0].title, collageX, collageY, w, collageH, "#1");
        await drawSlot(shownItems[1].thumbUrl, shownItems[1].title, collageX + w + gap, collageY, w, collageH, "#2");
      } else if (shownItems.length === 3) {
        const wLeft = (collageW - gap) * 0.56;
        const wRight = collageW - gap - wLeft;
        const hRight = (collageH - gap) / 2;
        await drawSlot(shownItems[0].thumbUrl, shownItems[0].title, collageX, collageY, wLeft, collageH, "#1");
        await drawSlot(shownItems[1].thumbUrl, shownItems[1].title, collageX + wLeft + gap, collageY, wRight, hRight, "#2");
        await drawSlot(shownItems[2].thumbUrl, shownItems[2].title, collageX + wLeft + gap, collageY + hRight + gap, wRight, hRight, "#3");
      } else {
        const cellW = (collageW - gap) / 2;
        const cellH = (collageH - gap) / 2;
        for (let i = 0; i < Math.min(4, shownItems.length); i++) {
          const col = i % 2;
          const row = Math.floor(i / 2);
          const badge =
            i === 3 && extraCount > 0 ? `+${extraCount} องค์` : `#${i + 1}`;
          await drawSlot(
            shownItems[i].thumbUrl,
            shownItems[i].title,
            collageX + col * (cellW + gap),
            collageY + row * (cellH + gap),
            cellW,
            cellH,
            badge
          );
        }
      }

      // White Details Card
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.roundRect(52, 836, 976, 462, 28);
      ctx.fill();

      // Discount badge
      if (bundle.discountPct > 0) {
        ctx.fillStyle = "#4C7A27";
        ctx.beginPath();
        ctx.roundRect(90, 876, 260, 44, 10);
        ctx.fill();
        ctx.fillStyle = "#D8FFAF";
        ctx.textAlign = "center";
        ctx.font = "800 23px sans-serif";
        ctx.fillText(`ประหยัด ${bundle.discountPct}% (-${formatThb(bundle.discountThb)})`, 220, 906);
      }

      // Title
      ctx.textAlign = "left";
      ctx.fillStyle = "#171715";
      ctx.font = "800 38px sans-serif";
      const displayTitle =
        bundle.title.length > 30 ? `${bundle.title.slice(0, 30)}…` : bundle.title;
      ctx.fillText(displayTitle, 90, bundle.discountPct > 0 ? 978 : 928);

      // Original price crossed out
      ctx.fillStyle = "#787872";
      ctx.font = "600 28px sans-serif";
      const origLabel = `ราคาแยกปกติ ${formatThb(bundle.originalTotalThb)}`;
      ctx.fillText(origLabel, 90, 1030);
      const origW = ctx.measureText(origLabel).width;
      ctx.strokeStyle = "#888882";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(90, 1020);
      ctx.lineTo(90 + origW, 1020);
      ctx.stroke();

      // Bundle price highlight
      ctx.fillStyle = bundle.isAvailable ? "#D4472C" : "#666662";
      ctx.font = "800 66px sans-serif";
      ctx.fillText(
        bundle.isAvailable ? formatThb(bundle.bundlePriceThb) : "ปิดการขายแล้ว",
        90,
        1108
      );

      // Seller info
      ctx.fillStyle = "#2E2E2B";
      ctx.font = "600 26px sans-serif";
      const shopLabel = bundle.seller.kycVerified
        ? `${bundle.seller.displayName}  ✓ KYC`
        : bundle.seller.displayName;
      ctx.fillText(`ร้าน: ${shopLabel.slice(0, 30)}`, 90, 1176);

      ctx.fillStyle = "#4B4B47";
      ctx.font = "500 24px sans-serif";
      const contactParts = [
        bundle.seller.phone ? `โทร: ${bundle.seller.phone}` : "",
        bundle.seller.lineId ? `LINE: ${bundle.seller.lineId}` : "",
      ].filter(Boolean);
      ctx.fillText(
        contactParts.length > 0 ? contactParts.join("  |  ") : bundle.seller.province,
        90,
        1222
      );

      ctx.fillStyle = "#077187";
      ctx.font = "500 22px sans-serif";
      ctx.fillText("สแกน QR ดูรายละเอียดครบทุกองค์บน siamxo.com", 90, 1266);

      // QR Code linking back to /bundles/[id]
      const targetUrl =
        typeof window !== "undefined"
          ? `${window.location.origin}/bundles/${bundle.id}`
          : `https://siamxo.com/bundles/${bundle.id}`;
      const qrDataUrl = await QRCode.toDataURL(targetUrl, {
        width: 240,
        margin: 1,
        color: { dark: "#152229", light: "#FFFFFF" },
      });

      const qrImg = await loadImageForCanvas(qrDataUrl);
      if (qrImg) {
        ctx.fillStyle = "#FFFFFF";
        ctx.strokeStyle = "#E5E5E0";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(772, 1032, 216, 216, 20);
        ctx.fill();
        ctx.stroke();
        ctx.drawImage(qrImg, 782, 1042, 196, 196);
        ctx.fillStyle = "#555550";
        ctx.textAlign = "center";
        ctx.font = "600 17px sans-serif";
        ctx.fillText("สแกนดูชุดโปร", 880, 1272);
      }

      const link = document.createElement("a");
      link.download = `siamxo-bundle-${bundle.id.slice(0, 8)}-card.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } finally {
      setGenerating(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleDownloadBundleCard}
      disabled={generating}
      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#DCDCD6] bg-white px-4 text-[13px] font-medium text-[#141413] hover:bg-[#F7F7F5] transition cursor-pointer disabled:opacity-60"
    >
      {generating ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Download className="h-4 w-4 text-[#666662]" />
      )}
      <span>ดาวน์โหลดการ์ดแชร์ชุดโปร (PNG + QR)</span>
      <Share2 className="h-3.5 w-3.5 text-[#888882]" />
    </button>
  );
}
