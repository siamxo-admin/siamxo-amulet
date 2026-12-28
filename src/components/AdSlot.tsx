"use client";

import { useEffect, useRef } from "react";
import { ExternalLink } from "lucide-react";
import {
  AD_PLACEMENTS,
  DIRECT_SPONSORS,
  isAdSenseGloballyEnabled,
  type AdPlacementKey,
} from "@/config/ads";

interface AdSlotProps {
  placement?: AdPlacementKey;
  slotId?: string;
  label?: string;
  className?: string;
  /**
   * Show subtle placeholder before AdSense/Sponsor is configured.
   * Defaults to `false` for content placements (zero clutter!) and `true` for legacy wait-screen usage.
   */
  showPreview?: boolean;
}

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export function AdSlot({
  placement,
  slotId,
  label = "ผู้สนับสนุน",
  className = "",
  showPreview,
}: AdSlotProps) {
  const effectiveKey: AdPlacementKey = placement ?? "scan_wait";
  const cfg = AD_PLACEMENTS[effectiveKey];
  const sponsor = DIRECT_SPONSORS[effectiveKey];

  const clientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;
  const resolvedSlotId = slotId ?? cfg.adsenseSlotEnv ?? process.env.NEXT_PUBLIC_ADSENSE_SCAN_SLOT;
  const canRenderAdSense =
    !sponsor &&
    isAdSenseGloballyEnabled() &&
    cfg.adsenseEnabled &&
    Boolean(clientId && resolvedSlotId);

  const shouldPreview = showPreview ?? !placement;
  const pushedRef = useRef(false);

  useEffect(() => {
    if (!canRenderAdSense || pushedRef.current) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      pushedRef.current = true;
    } catch {
      // Ignore duplicate push or adblocker errors gracefully
    }
  }, [canRenderAdSense]);

  // Layer 1: Direct Sponsor Banner (always takes priority over AdSense)
  if (sponsor) {
    return (
      <aside
        aria-label={label}
        className={`overflow-hidden rounded-2xl bg-white ring-1 ring-black/[0.06] shadow-[0_1px_4px_rgba(23,23,21,0.04)] ${className}`}
      >
        <a
          href={sponsor.href}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className="group flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-4 hover:bg-[#FAF9F6] transition"
        >
          {sponsor.imageUrlDesktop ? (
            <>
              <img
                src={sponsor.imageUrlDesktop}
                alt={sponsor.sponsorName}
                className="hidden sm:block max-h-[90px] w-full object-contain rounded-xl"
              />
              <img
                src={sponsor.imageUrlMobile || sponsor.imageUrlDesktop}
                alt={sponsor.sponsorName}
                className="sm:hidden max-h-[100px] w-full object-contain rounded-xl"
              />
            </>
          ) : (
            <>
              <div className="min-w-0 space-y-0.5 text-center sm:text-left">
                <div className="flex items-center justify-center sm:justify-start gap-2">
                  <span className="rounded-full bg-[#F3F3F0] px-2 py-0.5 text-[10.5px] font-semibold text-[#666662]">
                    {sponsor.badgeText || label}
                  </span>
                  <span className="text-[12px] font-medium text-[#787872]">
                    {sponsor.sponsorName}
                  </span>
                </div>
                <p className="text-[15px] font-bold text-ink group-hover:text-cerulean transition">
                  {sponsor.headline}
                </p>
                {sponsor.subline ? (
                  <p className="text-[13px] text-[#555550]">{sponsor.subline}</p>
                ) : null}
              </div>
              <span className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-cerulean-soft px-4 text-[13px] font-semibold text-cerulean group-hover:bg-cerulean group-hover:text-white transition">
                {sponsor.ctaLabel || "ดูรายละเอียด"}
                <ExternalLink className="h-3.5 w-3.5" />
              </span>
            </>
          )}
        </a>
      </aside>
    );
  }

  // Layer 2: Live Google AdSense Backfill (clean fixed min-height prevents layout jump / misclicks)
  if (canRenderAdSense && clientId && resolvedSlotId) {
    return (
      <aside
        aria-label={label}
        className={`rounded-2xl bg-white/80 px-4 py-3 ring-1 ring-black/[0.05] ${className}`}
      >
        <div className="mb-1.5 text-[10.5px] font-medium text-[#888882] tracking-wide">
          {label}
        </div>
        <div style={{ minHeight: `${cfg.minHeightPx}px` }}>
          <ins
            className="adsbygoogle block"
            style={{ display: "block", minHeight: `${cfg.minHeightPx}px` }}
            data-ad-client={clientId}
            data-ad-slot={resolvedSlotId}
            data-ad-format={cfg.variant === "horizontal" ? "horizontal" : "auto"}
            data-full-width-responsive="true"
          />
        </div>
      </aside>
    );
  }

  // Layer 3: Silent on content pages until AdSense or Direct Sponsor is active (zero visual clutter!)
  if (!shouldPreview) {
    return null;
  }

  // Subtle wait-screen preview placeholder (only inside /scan and /sell processing states)
  return (
    <div
      className={`rounded-xl border border-dashed border-[#D8D8D2] bg-[#FAFAFA] px-5 py-4 text-center ${className}`}
    >
      <div className="text-[11px] font-medium text-[#888882] tracking-wide">
        พื้นที่{label}
      </div>
      <p className="mt-1 text-[13.5px] font-medium text-[#4B4B47]">
        สำหรับร้านเลี่ยมกรอบทอง · บัตรรับรองพระแท้ · งานประกวดพระเครื่อง
      </p>
      <p className="mt-0.5 text-[12px] text-[#787872]">
        <a
          href="mailto:siamxo.admin@gmail.com?subject=สนใจลงโฆษณาบน%20SiamXO"
          className="underline hover:text-ink"
        >
          ติดต่อลงโฆษณาตรง
        </a>
      </p>
    </div>
  );
}
