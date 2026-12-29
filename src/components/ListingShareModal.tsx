"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, Download, Loader2, Share2, X } from "lucide-react";
import type { Listing } from "@/types/collectible";
import {
  canvasToPngBlob,
  getShareCardPriceLabel,
  renderListingShareCard,
  type ShareCardRenderInput,
} from "@/lib/share-card-renderer";

export interface ShareSellerInfo {
  displayName: string;
  phone?: string;
  lineId?: string;
  province?: string;
  kycVerified?: boolean;
}

interface ListingShareModalProps {
  listing: Listing;
  seller: ShareSellerInfo;
  onClose: () => void;
}

export function buildShareCardInputFromListing(
  listing: Listing,
  seller: ShareSellerInfo,
  targetUrl: string
): ShareCardRenderInput {
  return {
    id: listing.id,
    title: listing.title,
    priceThb: listing.priceThb,
    priceType: listing.priceType,
    status: listing.status,
    province: listing.province || seller.province || "กรุงเทพมหานคร",
    stockCode: listing.attributes.stockCode
      ? String(listing.attributes.stockCode).trim()
      : undefined,
    material: listing.attributes.material
      ? String(listing.attributes.material)
      : undefined,
    yearBe: listing.attributes.yearBe
      ? String(listing.attributes.yearBe)
      : undefined,
    hasBox: Boolean(listing.attributes.hasBox),
    casing: listing.attributes.casing
      ? String(listing.attributes.casing)
      : undefined,
    certificateIssuer: listing.attributes.certificateIssuer
      ? String(listing.attributes.certificateIssuer)
      : undefined,
    tags: listing.tags,
    photoUrls: listing.media.map((m) => m.url).filter(Boolean),
    sellerName: seller.displayName,
    sellerKycVerified: Boolean(seller.kycVerified),
    sellerPhone: listing.attributes.contactPhone
      ? String(listing.attributes.contactPhone)
      : seller.phone,
    sellerLineId: listing.attributes.contactLineId
      ? String(listing.attributes.contactLineId)
      : seller.lineId,
    targetUrl,
  };
}

export function ListingShareModal({
  listing,
  seller,
  onClose,
}: ListingShareModalProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pngBlob, setPngBlob] = useState<Blob | null>(null);
  const [rendering, setRendering] = useState(true);
  const [busyAction, setBusyAction] = useState<"share" | null>(null);
  const [copied, setCopied] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const targetUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/item/${listing.id}`
      : `https://siamxo.com/item/${listing.id}`;

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;

    async function generate() {
      setRendering(true);
      try {
        const input = buildShareCardInputFromListing(listing, seller, targetUrl);
        const canvas = await renderListingShareCard(input);
        if (!canvas || cancelled) return;
        const blob = await canvasToPngBlob(canvas);
        if (!blob || cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setPngBlob(blob);
        setPreviewUrl(objectUrl);
      } finally {
        if (!cancelled) setRendering(false);
      }
    }

    void generate();

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [listing, seller, targetUrl]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  function handleDownload() {
    if (!previewUrl) return;
    const link = document.createElement("a");
    link.download = `siamxo-${listing.id}-card.png`;
    link.href = previewUrl;
    link.click();
    setShareNote("ดาวน์โหลดการ์ดแล้ว");
    window.setTimeout(() => setShareNote(null), 2200);
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore
    }
  }

  async function handleNativeShare() {
    setBusyAction("share");
    const priceLabel = getShareCardPriceLabel({
      priceThb: listing.priceThb,
      priceType: listing.priceType,
      status: listing.status,
    });
    const shareText = `${listing.title} (${priceLabel}) · ${seller.displayName}`;

    try {
      const nav = typeof navigator !== "undefined" ? navigator : null;
      if (nav && typeof nav.share === "function" && typeof nav.canShare === "function" && pngBlob) {
        try {
          const file = new File([pngBlob], `siamxo-${listing.id}-card.png`, {
            type: "image/png",
          });
          if (nav.canShare({ files: [file] })) {
            await nav.share({
              files: [file],
              title: listing.title,
              text: shareText,
              url: targetUrl,
            });
            setShareNote("แชร์การ์ดเรียบร้อย");
            return;
          }
        } catch (err) {
          if (err instanceof DOMException && err.name === "AbortError") return;
        }
      }

      if (nav && typeof nav.share === "function") {
        try {
          await nav.share({
            title: listing.title,
            text: shareText,
            url: targetUrl,
          });
          setShareNote("แชร์ลิงก์เรียบร้อย");
          return;
        } catch (err) {
          if (err instanceof DOMException && err.name === "AbortError") return;
        }
      }

      await handleCopyLink();
      setShareNote("คัดลอกลิงก์แล้ว พร้อมนำไปวางแชร์");
    } finally {
      setBusyAction(null);
    }
  }

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-card-modal-title"
      className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white p-4 sm:p-5 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cerulean-soft text-cerulean">
              <Share2 className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0">
              <h3 id="share-card-modal-title" className="text-[15.5px] font-bold text-ink truncate">
                การ์ดแชร์ประกาศ + QR Code
              </h3>
              <p className="text-[12px] text-[#666662] truncate">
                พร้อมแชร์ลงกลุ่ม LINE, Facebook หรือบันทึกเป็นรูป
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างแชร์"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#787872] hover:bg-[#F3F3F0] cursor-pointer"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Live Rendered Card Preview (4:5 portrait) */}
        <div className="mx-auto w-full max-w-[330px] overflow-hidden rounded-2xl bg-[#F5F1E9] ring-1 ring-black/[0.08] shadow-sm aspect-[4/5] flex items-center justify-center">
          {rendering ? (
            <div className="flex flex-col items-center gap-2 text-[#666662]">
              <Loader2 className="h-6 w-6 animate-spin text-brand" />
              <span className="text-[12.5px] font-medium">กำลังสร้างการ์ดแชร์คมชัด...</span>
            </div>
          ) : previewUrl ? (
            <img
              src={previewUrl}
              alt={`การ์ดแชร์ ${listing.title}`}
              className="h-full w-full object-contain"
            />
          ) : (
            <span className="text-[13px] text-[#787872]">ไม่สามารถสร้างตัวอย่างการ์ดได้</span>
          )}
        </div>

        {shareNote ? (
          <div className="rounded-xl bg-sage-soft px-3.5 py-2 text-center text-[12.5px] font-semibold text-sage-dark">
            {shareNote}
          </div>
        ) : null}

        {/* Action Buttons */}
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={rendering || !previewUrl}
              onClick={handleDownload}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-brand px-3.5 text-[13.5px] font-semibold text-white shadow-xs hover:bg-brand-hover transition cursor-pointer disabled:opacity-50"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span>บันทึกรูปการ์ด</span>
            </button>
            <button
              type="button"
              disabled={rendering || busyAction === "share"}
              onClick={handleNativeShare}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-cerulean px-3.5 text-[13.5px] font-semibold text-white shadow-xs hover:brightness-105 transition cursor-pointer disabled:opacity-50"
            >
              {busyAction === "share" ? (
                <Loader2 className="h-4 w-4 animate-spin shrink-0" />
              ) : (
                <Share2 className="h-4 w-4 shrink-0" />
              )}
              <span>แชร์เลย</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopyLink}
            className={`inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border text-[13px] font-semibold transition cursor-pointer ${
              copied
                ? "border-sage-line bg-sage-soft text-sage-dark"
                : "border-black/[0.08] bg-[#FAF9F6] text-ink hover:bg-[#F1EFEA]"
            }`}
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 shrink-0" />
                <span>คัดลอกลิงก์ประกาศแล้ว</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#666662] shrink-0" />
                <span className="truncate">คัดลอกลิงก์ ({targetUrl.replace(/^https?:\/\//, "")})</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document === "undefined") return null;
  return createPortal(modalContent, document.body);
}
