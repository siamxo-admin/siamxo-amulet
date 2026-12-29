"use client";

import { useState } from "react";
import {
  BadgeCheck,
  Check,
  Copy,
  ExternalLink,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import type { Seller } from "@/types/collectible";
import { DIRECT_SPONSORS } from "@/config/ads";
import { buildLineUrl } from "@/lib/format";
import { AdSlot } from "./AdSlot";
import { ProfileImageLightbox } from "./ProfileImageLightbox";

interface SellerContactButtonGroupProps {
  seller: Seller;
  itemTitle: string;
  priceDisplay: string;
  /** Optional listing ID to increment real contact_click_count */
  listingId?: string;
  /** Optional label override for bundle context */
  contextLabel?: string;
}

export function SellerContactButtonGroup({
  seller,
  itemTitle,
  priceDisplay,
  listingId,
  contextLabel = "รายการนี้",
}: SellerContactButtonGroupProps) {
  const [open, setOpen] = useState(false);
  const [copiedField, setCopiedField] = useState<"line" | "phone" | "msg" | null>(null);

  function handleOpenContact() {
    setOpen(true);
    if (!listingId) return;
    const key = `sxo-contact-click-${listingId}`;
    try {
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, "1");
    } catch {
      // ignore
    }
    fetch(`/api/listings/${encodeURIComponent(listingId)}/metrics`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "contact_click" }),
      keepalive: true,
    }).catch(() => {});
  }

  const hasLine = Boolean(seller.lineId?.trim());
  const hasPhone = Boolean(seller.phone?.trim());
  const isProOrAdmin =
    seller.planTier === "pro" ||
    seller.planTier === "premium" ||
    seller.planTier === "premium_plus" ||
    seller.planTier === "admin";
  const hasDirectContactSponsor = Boolean(DIRECT_SPONSORS.contact_modal);

  const inquiryTemplate = `สวัสดีครับ สนใจ${contextLabel}: ${itemTitle} (${priceDisplay}) ที่ลงขายบน SiamXO ครับ ยังอยู่ไหมครับ`;

  function copyText(value: string, field: "line" | "phone" | "msg") {
    if (!value) return;
    void navigator.clipboard?.writeText(value);
    setCopiedField(field);
    setTimeout(() => setCopiedField((prev) => (prev === field ? null : prev)), 2000);
  }

  if (!hasLine && !hasPhone) {
    return (
      <div className="rounded-xl bg-[#F7F7F5] px-4 py-3 text-center text-[13px] text-[#666662]">
        ผู้ขายยังไม่ได้ระบุ LINE ID หรือเบอร์โทรติดต่อ
      </div>
    );
  }

  return (
    <>
      {/* Trigger Buttons */}
      <div
        className={`grid gap-2 ${
          hasLine && hasPhone ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"
        }`}
      >
        {hasLine ? (
          <button
            type="button"
            onClick={handleOpenContact}
            className="inline-flex h-10.5 items-center justify-center gap-2 rounded-xl bg-[#06C755] px-4 text-[13.5px] font-bold text-white hover:brightness-95 transition cursor-pointer shadow-2xs"
          >
            <MessageCircle className="h-4 w-4 shrink-0" />
            ทัก LINE ผู้ขาย
          </button>
        ) : null}
        {hasPhone ? (
          <button
            type="button"
            onClick={handleOpenContact}
            className="inline-flex h-10.5 items-center justify-center gap-2 rounded-xl bg-[#141413] px-4 text-[13.5px] font-bold text-white hover:bg-[#2C2C2A] transition cursor-pointer shadow-2xs"
          >
            <Phone className="h-4 w-4 shrink-0" />
            ดูเบอร์โทรติดต่อ
          </button>
        ) : null}
      </div>

      {/* Zero-Friction Contact Modal (Immediate actions + Direct Sponsor for Free shops only) */}
      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="ช่องทางติดต่อผู้ขาย"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-5 sm:p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header: Seller Identity */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative h-16 w-16 sm:h-14 sm:w-14 shrink-0 overflow-hidden rounded-2xl bg-brand flex items-center justify-center text-lg font-bold text-white shadow-xs">
                  {seller.avatarUrl ? (
                    <ProfileImageLightbox
                      src={seller.avatarUrl}
                      alt={seller.displayName}
                      caption={`รูปโปรไฟล์ · ${seller.displayName}`}
                      kind="avatar"
                      imgClassName="h-full w-full object-cover object-top"
                    />
                  ) : (
                    seller.displayName.slice(0, 1)
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h2 className="truncate text-[16px] font-bold text-ink">
                      {seller.displayName}
                    </h2>
                    {seller.kycVerified ? (
                      <BadgeCheck
                        className="h-4 w-4 text-cerulean shrink-0"
                        aria-label="ยืนยันตัวตนแล้ว"
                      />
                    ) : null}
                  </div>
                  <p className="flex items-center gap-1 text-[12px] text-[#666662]">
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span className="truncate">{seller.province}</span>
                    {seller.kycVerified ? (
                      <span className="text-cerulean font-medium">· ยืนยันตัวตนแล้ว</span>
                    ) : null}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="ปิด"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F3F3F0] text-[#555550] hover:bg-[#E5E5E0] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Item Reference + 1-Tap Copy Inquiry Message */}
            <div className="rounded-xl bg-[#F7F7F5] px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[13px] font-semibold leading-snug text-ink break-words">{itemTitle}</p>
                <p className="text-[12px] font-bold text-brand tabular-nums">{priceDisplay}</p>
              </div>
              <button
                type="button"
                onClick={() => copyText(inquiryTemplate, "msg")}
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-white px-2.5 text-[11.5px] font-semibold text-cerulean ring-1 ring-black/[0.08] hover:bg-cerulean-soft transition cursor-pointer"
              >
                {copiedField === "msg" ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    คัดลอกแล้ว
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    คัดลอกคำทัก
                  </>
                )}
              </button>
            </div>

            {/* Instant Contact Rows — ZERO delay, ZERO forced ad clicks */}
            <div className="space-y-2.5">
              {hasLine ? (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[#06C755]/25 bg-[#06C755]/[0.06] p-3">
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold text-[#059440]">LINE ID</div>
                    <div className="truncate text-[15px] font-bold text-ink">
                      {seller.lineId}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => copyText(seller.lineId, "line")}
                      className="inline-flex h-9 items-center gap-1 rounded-lg bg-white px-2.5 text-[12px] font-semibold text-ink ring-1 ring-black/10 hover:bg-[#F5F5F3] cursor-pointer"
                    >
                      {copiedField === "line" ? (
                        <Check className="h-3.5 w-3.5 text-[#06C755]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedField === "line" ? "คัดลอกแล้ว" : "คัดลอก"}
                    </button>
                    <a
                      href={buildLineUrl(seller.lineId)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#06C755] px-3 text-[12.5px] font-bold text-white hover:brightness-95 transition"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      เปิด LINE
                    </a>
                  </div>
                </div>
              ) : null}

              {hasPhone ? (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-black/[0.08] bg-[#FAF9F7] p-3">
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold text-[#666662]">เบอร์โทรศัพท์</div>
                    <div className="truncate text-[15px] font-bold tabular-nums text-ink">
                      {seller.phone}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => copyText(seller.phone, "phone")}
                      className="inline-flex h-9 items-center gap-1 rounded-lg bg-white px-2.5 text-[12px] font-semibold text-ink ring-1 ring-black/10 hover:bg-[#F5F5F3] cursor-pointer"
                    >
                      {copiedField === "phone" ? (
                        <Check className="h-3.5 w-3.5 text-cerulean" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedField === "phone" ? "คัดลอกแล้ว" : "คัดลอก"}
                    </button>
                    <a
                      href={`tel:${seller.phone}`}
                      className="inline-flex h-9 items-center gap-1 rounded-lg bg-ink px-3 text-[12.5px] font-bold text-white hover:bg-[#2C2C2A] transition"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      โทรออก
                    </a>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Quiet Safety Reminder */}
            <div className="flex items-start gap-2 rounded-xl bg-amber-50/80 px-3 py-2.5 text-[11.5px] text-amber-950 leading-relaxed">
              <ShieldCheck className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
              <span>
                แนะนำตรวจสอบชื่อบัญชีรับโอนให้ตรงกับผู้ขาย และขอดูภาพถ่ายองค์จริงคู่ป้ายชื่อ–วันที่ก่อนโอนเงินทุกครั้งครับ
              </span>
            </div>

            {/* Direct Sponsor Slot (Free shops only; Pro/Admin shops stay 100% ad-free; NEVER AdSense) */}
            {!isProOrAdmin ? (
              <div className="border-t border-black/[0.06] pt-3">
                {hasDirectContactSponsor ? (
                  <AdSlot placement="contact_modal" label="ผู้สนับสนุน" />
                ) : (
                  <a
                    href="https://line.me/R/ti/p/@siamxo"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center justify-between gap-3 rounded-xl bg-gradient-to-r from-[#F4F8FA] to-[#FAF8F4] px-3.5 py-2.5 ring-1 ring-black/[0.06] hover:ring-cerulean/35 transition"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-cerulean">
                        <Sparkles className="h-3 w-3" />
                        พื้นที่ผู้สนับสนุน · บริการวงการพระ
                      </div>
                      <p className="text-[12px] font-medium text-ink leading-snug">
                        ร้านเลี่ยมกรอบทอง · บัตรรับรองพระแท้ สนใจลงโปรโมตจุดนี้ติดต่อ LINE @siamxo
                      </p>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 text-[#888882] group-hover:text-cerulean shrink-0" />
                  </a>
                )}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
