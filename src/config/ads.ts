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
  adsenseSlotEnv?: string;
  adsenseEnabled: boolean;
  /** Desktop/mobile min-height reserved only when live AdSense renders (prevents layout shift / misclicks). */
  minHeightPx: number;
  variant: "horizontal" | "card";
}

export const AD_PLACEMENTS: Record<AdPlacementKey, AdPlacementConfig> = {
  home_mid: {
    adsenseSlotEnv: process.env.NEXT_PUBLIC_ADSENSE_HOME_SLOT,
    adsenseEnabled: true,
    minHeightPx: 96,
    variant: "horizontal",
  },
  catalog_bottom: {
    adsenseSlotEnv: process.env.NEXT_PUBLIC_ADSENSE_CATALOG_SLOT,
    adsenseEnabled: true,
    minHeightPx: 96,
    variant: "horizontal",
  },
  item_bottom: {
    adsenseSlotEnv: process.env.NEXT_PUBLIC_ADSENSE_ITEM_SLOT,
    adsenseEnabled: true,
    minHeightPx: 96,
    variant: "horizontal",
  },
  knowledge_bottom: {
    adsenseSlotEnv: process.env.NEXT_PUBLIC_ADSENSE_KNOWLEDGE_SLOT,
    adsenseEnabled: true,
    minHeightPx: 100,
    variant: "horizontal",
  },
  scan_wait: {
    adsenseSlotEnv: process.env.NEXT_PUBLIC_ADSENSE_SCAN_SLOT,
    adsenseEnabled: true,
    minHeightPx: 120,
    variant: "card",
  },
  sell_wait: {
    adsenseSlotEnv: process.env.NEXT_PUBLIC_ADSENSE_SELL_SLOT || process.env.NEXT_PUBLIC_ADSENSE_SCAN_SLOT,
    adsenseEnabled: true,
    minHeightPx: 120,
    variant: "card",
  },
  contact_modal: {
    // STRICT: Never place Google AdSense inside contact popups (policy-safe: direct sponsors only)
    adsenseEnabled: false,
    minHeightPx: 72,
    variant: "card",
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
