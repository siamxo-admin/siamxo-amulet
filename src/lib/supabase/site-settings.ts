import { createSupabaseAdminClient } from "@/lib/supabase/server";
import type { AdPlacementKey } from "@/config/ads";

export interface AnnouncementBarConfig {
  enabled: boolean;
  text: string;
  href: string;
  tone: "info" | "promo" | "warning";
}

export interface LaunchPromoConfig {
  enabled: boolean;
  freeListingCap: number;
  endsLabelTh: string;
}

export type AdsenseSlotsOverride = Partial<Record<AdPlacementKey, boolean>>;

export interface AllSiteSettings {
  adsenseSlots: AdsenseSlotsOverride;
  announcementBar: AnnouncementBarConfig;
  launchPromo: LaunchPromoConfig;
  extraMonks: string[];
}

export const DEFAULT_SITE_SETTINGS: AllSiteSettings = {
  adsenseSlots: {
    home_mid: true,
    catalog_bottom: true,
    item_bottom: true,
    knowledge_bottom: true,
    scan_wait: true,
    sell_wait: true,
  },
  announcementBar: {
    enabled: false,
    text: "",
    href: "",
    tone: "info",
  },
  launchPromo: {
    enabled: true,
    freeListingCap: 15,
    endsLabelTh: "30 มิ.ย. 2570",
  },
  extraMonks: [],
};

export async function getSiteSettings(): Promise<AllSiteSettings> {
  const admin = createSupabaseAdminClient();
  if (!admin) return DEFAULT_SITE_SETTINGS;

  try {
    const { data, error } = await admin
      .from("site_settings")
      .select("key, value");

    if (error || !Array.isArray(data)) return DEFAULT_SITE_SETTINGS;

    const map = new Map<string, unknown>();
    for (const row of data) {
      map.set(String(row.key), row.value);
    }

    const adsenseRaw = (map.get("adsense_slots") ?? {}) as AdsenseSlotsOverride;
    const annRaw = (map.get("announcement_bar") ?? {}) as Partial<AnnouncementBarConfig>;
    const promoRaw = (map.get("launch_promo") ?? {}) as Partial<LaunchPromoConfig>;
    const monksRaw = map.get("extra_monks");

    return {
      adsenseSlots: {
        ...DEFAULT_SITE_SETTINGS.adsenseSlots,
        ...adsenseRaw,
      },
      announcementBar: {
        enabled: Boolean(annRaw.enabled),
        text: String(annRaw.text ?? ""),
        href: String(annRaw.href ?? ""),
        tone:
          annRaw.tone === "promo" || annRaw.tone === "warning"
            ? annRaw.tone
            : "info",
      },
      launchPromo: {
        enabled: promoRaw.enabled !== false,
        freeListingCap: Math.max(1, Number(promoRaw.freeListingCap ?? 15)),
        endsLabelTh: String(promoRaw.endsLabelTh ?? "30 มิ.ย. 2570"),
      },
      extraMonks: Array.isArray(monksRaw)
        ? monksRaw.map(String).map((s) => s.trim()).filter(Boolean)
        : [],
    };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}
