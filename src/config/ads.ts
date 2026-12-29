/**
 * SiamXO Monetization Waterfall:
 *   1. Direct Sponsor Banner (highest RPM, native to Thai amulet collectors)
 *   2. Google AdSense Backfill (active when no sponsor is booked & AdSense is enabled)
 *   3. Silent / Hidden (zero empty clutter boxes on content pages!)
 *
 * When direct-sponsor + credit revenue reaches your target (e.g. 20,000 THB/mo),
 * flip `NEXT_PUBLIC_ADSENSE_DISABLED=1` or disable individual slots below to phase out AdSense cleanly.
 */

export type AdPlacementKey =
  | "home_mid"
  | "catalog_bottom"
  | "item_bottom"
  | "knowledge_bottom"
  | "scan_wait"
  | "sell_wait"
  | "contact_modal";

export interface DirectSponsorBanner {
  id: string;
  sponsorName: string;
  headline: string;
  subline?: string;
  ctaLabel?: string;
  href: string;
  imageUrlDesktop?: string;
  imageUrlMobile?: string;
  badgeText?: string;
}

export interface AdPlacementConfig {
  labelTh: string;
  adsenseSlotEnv?: string;
  adsenseEnabled: boolean;
  /** Desktop/mobile min-height reserved only when live AdSense renders (prevents layout shift / misclicks). */
  minHeightPx: number;
  variant: "horizontal" | "card";
  recommendedDesktopSize: string;
  recommendedMobileSize: string;
  maxFileNote: string;
}

export const AD_PLACEMENTS: Record<AdPlacementKey, AdPlacementConfig> = {
  home_mid: {
    labelTh: "กลางหน้าแรก",
    adsenseSlotEnv: process.env.NEXT_PUBLIC_ADSENSE_HOME_SLOT,
    adsenseEnabled: true,
    minHeightPx: 96,
    variant: "horizontal",
    recommendedDesktopSize: "1200 × 90 px (2x: 2400 × 180)",
    recommendedMobileSize: "640 × 100 px (2x: 1280 × 200)",
    maxFileNote: "WebP / JPG / PNG · แนะนำไม่เกิน 300 KB",
  },
  catalog_bottom: {
    labelTh: "ท้ายตลาดพระ / จัดชุด",
    adsenseSlotEnv: process.env.NEXT_PUBLIC_ADSENSE_CATALOG_SLOT,
    adsenseEnabled: true,
    minHeightPx: 96,
    variant: "horizontal",
    recommendedDesktopSize: "1200 × 90 px (2x: 2400 × 180)",
    recommendedMobileSize: "640 × 100 px (2x: 1280 × 200)",
    maxFileNote: "WebP / JPG / PNG · แนะนำไม่เกิน 300 KB",
  },
  item_bottom: {
    labelTh: "ใต้หน้าประกาศพระ",
    adsenseSlotEnv: process.env.NEXT_PUBLIC_ADSENSE_ITEM_SLOT,
    adsenseEnabled: true,
    minHeightPx: 96,
    variant: "horizontal",
    recommendedDesktopSize: "1200 × 90 px (2x: 2400 × 180)",
    recommendedMobileSize: "640 × 100 px (2x: 1280 × 200)",
    maxFileNote: "WebP / JPG / PNG · แนะนำไม่เกิน 300 KB",
  },
  knowledge_bottom: {
    labelTh: "ท้ายบทความ",
    adsenseSlotEnv: process.env.NEXT_PUBLIC_ADSENSE_KNOWLEDGE_SLOT,
    adsenseEnabled: true,
    minHeightPx: 100,
    variant: "horizontal",
    recommendedDesktopSize: "1200 × 100 px (2x: 2400 × 200)",
    recommendedMobileSize: "640 × 100 px (2x: 1280 × 200)",
    maxFileNote: "WebP / JPG / PNG · แนะนำไม่เกิน 300 KB",
  },
  scan_wait: {
    labelTh: "ระหว่างรอ AI สแกนพระ",
    adsenseSlotEnv: process.env.NEXT_PUBLIC_ADSENSE_SCAN_SLOT,
    adsenseEnabled: true,
    minHeightPx: 120,
    variant: "card",
    recommendedDesktopSize: "800 × 200 px (4:1)",
    recommendedMobileSize: "640 × 160 px (4:1)",
    maxFileNote: "WebP / JPG / PNG · แนะนำไม่เกิน 250 KB",
  },
  sell_wait: {
    labelTh: "ระหว่างรอลงประกาศ",
    adsenseSlotEnv: process.env.NEXT_PUBLIC_ADSENSE_SELL_SLOT || process.env.NEXT_PUBLIC_ADSENSE_SCAN_SLOT,
    adsenseEnabled: true,
    minHeightPx: 120,
    variant: "card",
    recommendedDesktopSize: "800 × 200 px (4:1)",
    recommendedMobileSize: "640 × 160 px (4:1)",
    maxFileNote: "WebP / JPG / PNG · แนะนำไม่เกิน 250 KB",
  },
  contact_modal: {
    labelTh: "ป๊อปอัปติดต่อร้าน (สปอนเซอร์ตรงเท่านั้น)",
    // STRICT: Never place Google AdSense inside contact popups (policy-safe: direct sponsors only)
    adsenseEnabled: false,
    minHeightPx: 72,
    variant: "card",
    recommendedDesktopSize: "720 × 144 px (5:1)",
    recommendedMobileSize: "640 × 128 px (5:1)",
    maxFileNote: "WebP / JPG / PNG · แนะนำไม่เกิน 200 KB",
  },
};

/**
 * Direct-sold sponsor slots (gold casing shops, amulet contests, cert agencies, new launches).
 * Adding an entry here automatically replaces Google AdSense for that placement!
 */
export const DIRECT_SPONSORS: Partial<Record<AdPlacementKey, DirectSponsorBanner>> = {};

export function isAdSenseGloballyEnabled(): boolean {
  if (process.env.NEXT_PUBLIC_ADSENSE_DISABLED === "1") return false;
  return Boolean(process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID);
}
