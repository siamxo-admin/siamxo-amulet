"use client";

import { useState } from "react";
import QRCode from "qrcode";
import { Download, Loader2, Share2 } from "lucide-react";
import type { Listing, Seller } from "@/types/collectible";
import { formatThb } from "@/lib/format";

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

      // Warm ivory canvas background
      ctx.fillStyle = "#FAF8F3";
      ctx.fillRect(0, 0, width, height);

      // Top brand strip
      ctx.fillStyle = "#1A1A1A";
      ctx.fillRect(0, 0, width, 118);

      // Vermilion icon badge
      ctx.fillStyle = "#C84B31";
      ctx.beginPath();
      ctx.roundRect(56, 26, 66, 66, 14);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "800 30px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("XO", 89, 70);

      // Wordmark
      ctx.textAlign = "left";
      ctx.font = "800 42px sans-serif";
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText("Siam", 142, 74);
      ctx.fillStyle = "#C84B31";
      ctx.fillText("XO", 244, 74);

      ctx.textAlign = "right";
      ctx.font = "500 24px sans-serif";
      ctx.fillStyle = "#D6D3D1";
      ctx.fillText("siamxo.com • ตลาดพระเครื่อง AI", width - 56, 68);

      // Amulet showcase visual box
      const grad = ctx.createLinearGradient(80, 160, width - 80, 820);
      grad.addColorStop(0, "#271913");
      grad.addColorStop(0.55, "#6E4726");
      grad.addColorStop(1, "#C89B3C");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(64, 158, width - 128, 680, 32);
      ctx.fill();

      // Inner arch silhouette
      ctx.strokeStyle = "rgba(255, 232, 163, 0.55)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(270, 210, 540, 570, [270, 270, 36, 36]);
      ctx.stroke();

      ctx.fillStyle = "#FFF8E1";
      ctx.textAlign = "center";
      ctx.font = "700 54px sans-serif";
      ctx.fillText(listing.media[0]?.stampText || "พระเครื่อง", width / 2, 500);
      ctx.fillStyle = "#FDE68A";
      ctx.font = "500 32px sans-serif";
      ctx.fillText(listing.media[0]?.subText || "", width / 2, 560);

      // Details card area
      ctx.textAlign = "left";
      ctx.fillStyle = "#1A1A1A";
      ctx.font = "700 40px sans-serif";
      const title = listing.title.length > 34 ? `${listing.title.slice(0, 34)}…` : listing.title;
      ctx.fillText(title, 64, 922);

      // Meta line
      ctx.fillStyle = "#57534E";
      ctx.font = "500 28px sans-serif";
      const meta = [
        listing.attributes.material ? `เนื้อ: ${listing.attributes.material}` : "",
        listing.attributes.yearBe ? `ปี ${listing.attributes.yearBe}` : "",
        listing.attributes.certificateIssuer && listing.attributes.certificateIssuer !== "none"
          ? `บัตร: ${listing.attributes.certificateIssuer}`
          : "",
      ]
        .filter(Boolean)
        .join("  •  ");
      ctx.fillText(meta || listing.province, 64, 976);

      // Price highlight
      ctx.fillStyle = "#C84B31";
      ctx.font = "800 68px sans-serif";
      const priceLabel =
        listing.status === "sold"
          ? "ปิดการขายแล้ว"
          : listing.priceType === "call"
          ? "โทรสอบถาม"
          : formatThb(listing.priceThb);
      ctx.fillText(priceLabel, 64, 1082);

      // Seller info
      ctx.fillStyle = "#44403C";
      ctx.font = "600 28px sans-serif";
      ctx.fillText(`ผู้ขาย: ${seller.displayName} (${seller.province})`, 64, 1165);
      ctx.fillStyle = "#78716C";
      ctx.font = "500 26px sans-serif";
      ctx.fillText(`LINE: ${seller.lineId}  |  โทร: ${seller.phone}`, 64, 1212);
      ctx.fillText("สแกน QR เพื่อดูรูปชัดและติดต่อผู้ขายโดยตรง", 64, 1264);

      // Generate real QR code back to listing URL
      const targetUrl =
        typeof window !== "undefined"
          ? `${window.location.origin}/item/${listing.id}`
          : `https://siamxo.com/item/${listing.id}`;
      const qrDataUrl = await QRCode.toDataURL(targetUrl, {
        width: 240,
        margin: 1,
        color: { dark: "#1A1A1A", light: "#FFFFFF" },
      });

      const qrImg = new Image();
      await new Promise<void>((resolve, reject) => {
        qrImg.onload = () => resolve();
        qrImg.onerror = () => reject(new Error("QR load error"));
        qrImg.src = qrDataUrl;
      });

      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.roundRect(width - 294, 1054, 230, 230, 20);
      ctx.fill();
      ctx.drawImage(qrImg, width - 284, 1064, 210, 210);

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
      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#1A1A1A] bg-white px-4 py-2.5 text-sm font-semibold text-[#1A1A1A] hover:bg-[#FAF8F3] transition cursor-pointer disabled:opacity-60"
    >
      {generating ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Download className="h-4 w-4 text-[#C84B31]" />
      )}
      <span>โหลดการ์ดพระพร้อมแชร์ลง FB / LINE (PNG + QR)</span>
      <Share2 className="h-3.5 w-3.5 text-[#78716C]" />
    </button>
  );
}
