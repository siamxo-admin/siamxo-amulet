"use client";

import { useState } from "react";
import QRCode from "qrcode";
import { Download, Loader2, Share2 } from "lucide-react";
import type { Listing, Seller } from "@/types/collectible";
import { formatThb } from "@/lib/format";
import { drawCoverOrContainImage, loadImageForCanvas } from "@/lib/listing-utils";

interface ShareCardGeneratorProps {
  listing: Listing;
  seller: Seller;
}

export function ShareCardGenerator({ listing, seller }: ShareCardGeneratorProps) {
  const [generating, setGenerating] = useState(false);

  async function handleDownloadCard() {
    setGenerating(true);
    try {
      const canvas = document.createElement("canvas");
      const width = 1080;
      const height = 1350;
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Soft light gallery canvas background matching /sell
      ctx.fillStyle = "#F5F5F3";
      ctx.fillRect(0, 0, width, height);

      // Top dark brand strip
      ctx.fillStyle = "#171715";
      ctx.fillRect(0, 0, width, 112);

      // Brand icon badge
      ctx.fillStyle = "#D4472C";
      ctx.beginPath();
      ctx.roundRect(52, 24, 64, 64, 14);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "800 28px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("XO", 84, 66);

      // Wordmark
      ctx.textAlign = "left";
      ctx.font = "800 40px sans-serif";
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText("Siam", 134, 70);
      ctx.fillStyle = "#D4472C";
      ctx.fillText("XO", 232, 70);

      const stockCode = listing.attributes.stockCode
        ? String(listing.attributes.stockCode).trim()
        : "";
      ctx.textAlign = "right";
      if (stockCode) {
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "700 25px sans-serif";
        ctx.fillText(`รหัส: ${stockCode}`, width - 52, 66);
      } else {
        ctx.fillStyle = "#D6D3D1";
        ctx.font = "500 22px sans-serif";
        ctx.fillText(`#${listing.id}  •  siamxo.com`, width - 52, 66);
      }

      // Draw real photo box (paired front & back when >= 2 real photos)
      const validPhotos = listing.media.filter((m) => Boolean(m.url));
      const drawPhotoBox = async (
        url: string | undefined,
        x: number,
        w: number,
        label: string
      ) => {
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.roundRect(x, 148, w, 660, 24);
        ctx.fill();

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(x + 12, 160, w - 24, 636, 16);
        ctx.clip();

        const loaded = url ? await loadImageForCanvas(url) : null;
        if (loaded) {
          drawCoverOrContainImage(ctx, loaded, x + 12, 160, w - 24, 636, "contain", "#F5F5F3");
        } else {
          const grad = ctx.createLinearGradient(x, 160, x + w, 796);
          grad.addColorStop(0, "#EFECE6");
          grad.addColorStop(1, "#E3DED4");
          ctx.fillStyle = grad;
          ctx.fillRect(x + 12, 160, w - 24, 636);
          ctx.fillStyle = "#666662";
          ctx.textAlign = "center";
          ctx.font = "600 30px sans-serif";
          ctx.fillText(listing.title.slice(0, 18) || "SiamXO", x + w / 2, 480);
        }
        ctx.restore();

        // Subtle label pill
        ctx.fillStyle = "rgba(23,23,21,0.72)";
        ctx.beginPath();
        ctx.roundRect(x + 24, 740, 132, 38, 10);
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.textAlign = "center";
        ctx.font = "600 18px sans-serif";
        ctx.fillText(label, x + 90, 766);

        // Status overlay pill on first photo when sold or show
        if (x === 52 && (listing.status === "sold" || listing.priceType === "show")) {
          const isSold = listing.status === "sold";
          ctx.fillStyle = isSold ? "rgba(23,23,21,0.88)" : "rgba(7,113,135,0.92)";
          ctx.beginPath();
          ctx.roundRect(x + 24, 178, isSold ? 190 : 126, 42, 21);
          ctx.fill();
          ctx.fillStyle = "#FFFFFF";
          ctx.font = "700 20px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(isSold ? "ปิดการขายแล้ว" : "พระโชว์", x + 24 + (isSold ? 95 : 63), 206);
        }
      };

      if (validPhotos.length >= 2) {
        await drawPhotoBox(validPhotos[0].url, 52, 476, "ด้านหน้า");
        await drawPhotoBox(validPhotos[1].url, 552, 476, "ด้านหลัง");
      } else {
        await drawPhotoBox(validPhotos[0]?.url, 52, 976, "รูปพระจริง");
      }

      // Details card area
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.roundRect(52, 840, 976, 456, 28);
      ctx.fill();

      ctx.textAlign = "left";
      ctx.fillStyle = "#171715";
      ctx.font = "700 38px sans-serif";
      const displayTitle =
        listing.title.length > 32 ? `${listing.title.slice(0, 32)}…` : listing.title;
      ctx.fillText(displayTitle, 90, 916);

      ctx.fillStyle = "#555550";
      ctx.font = "500 25px sans-serif";
      const meta = [
        listing.attributes.material ? String(listing.attributes.material) : "",
        listing.attributes.yearBe ? `ปี ${listing.attributes.yearBe}` : "",
        listing.attributes.hasBox ? "กล่องเดิม" : "",
        listing.attributes.certificateIssuer && listing.attributes.certificateIssuer !== "none"
          ? `บัตร: ${listing.attributes.certificateIssuer}`
          : "",
      ]
        .filter(Boolean)
        .join("  •  ");
      ctx.fillText(meta || listing.province, 90, 968);

      // Price highlight (supports fixed / negotiable / call / show / sold)
      const isSold = listing.status === "sold";
      ctx.fillStyle = isSold
        ? "#666662"
        : listing.priceType === "show"
        ? "#077187"
        : "#D4472C";
      ctx.font = "800 64px sans-serif";
      const priceLabel = isSold
        ? "ปิดการขายแล้ว"
        : listing.priceType === "call"
        ? "โทรสอบถาม"
        : listing.priceType === "show"
        ? "พระโชว์"
        : formatThb(listing.priceThb);
      ctx.fillText(priceLabel, 90, 1068);

      if (listing.priceType === "negotiable" && !isSold) {
        const wPrice = ctx.measureText(priceLabel).width;
        ctx.fillStyle = "#666662";
        ctx.font = "600 22px sans-serif";
        ctx.fillText("(ต่อรองได้)", 90 + wPrice + 18, 1060);
      }

      // Seller & contact lines
      ctx.fillStyle = "#2E2E2B";
      ctx.font = "600 26px sans-serif";
      const shopLabel = seller.kycVerified
        ? `${seller.displayName}  ✓ KYC`
        : seller.displayName;
      ctx.fillText(`ร้าน: ${shopLabel.slice(0, 30)}`, 90, 1140);

      ctx.fillStyle = "#4B4B47";
      ctx.font = "500 24px sans-serif";
      const contactParts = [
        seller.phone ? `โทร: ${seller.phone}` : "",
        seller.lineId ? `LINE: ${seller.lineId}` : "",
      ].filter(Boolean);
      ctx.fillText(
        contactParts.length > 0 ? contactParts.join("  |  ") : `พื้นที่: ${seller.province}`,
        90,
        1188
      );

      ctx.fillStyle = "#077187";
      ctx.font = "500 22px sans-serif";
      ctx.fillText(`${listing.province}  •  สแกน QR เพื่อดูรูปคมชัดบน siamxo.com`, 90, 1238);

      if (listing.tags && listing.tags.length > 0) {
        ctx.fillStyle = "#787872";
        ctx.font = "500 20px sans-serif";
        ctx.fillText(
          listing.tags.map((t) => `#${t}`).join("  ").slice(0, 44),
          90,
          1276
        );
      }

      // Generate real QR code linking back to listing URL
      const targetUrl =
        typeof window !== "undefined"
          ? `${window.location.origin}/item/${listing.id}`
          : `https://siamxo.com/item/${listing.id}`;
      const qrDataUrl = await QRCode.toDataURL(targetUrl, {
        width: 240,
        margin: 1,
        color: { dark: "#171715", light: "#FFFFFF" },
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
        ctx.fillText("สแกนดูรายการจริง", 880, 1272);
      }

      // Trigger PNG download
      const link = document.createElement("a");
      link.download = `siamxo-${listing.id}-card.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } finally {
      setGenerating(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleDownloadCard}
      disabled={generating}
      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#DCDCD6] bg-white px-4 text-[13px] font-medium text-[#141413] hover:bg-[#F7F7F5] transition cursor-pointer disabled:opacity-60"
    >
      {generating ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Download className="h-4 w-4 text-[#666662]" />
      )}
      <span>ดาวน์โหลดการ์ดพร้อมแชร์ (PNG + QR)</span>
      <Share2 className="h-3.5 w-3.5 text-[#888882]" />
    </button>
  );
}
