export type PlanTier = "free" | "pro" | "premium" | "admin";
export type PaidPlanTier = "pro" | "premium";
export type BillingCycle = "monthly" | "yearly";

export interface PlanLimits {
  tier: PlanTier;
  labelTh: string;
  badgeLabel: string;
  /** Null = unlimited active listings */
  maxActiveListings: number | null;
  /** Standard cap shown on /pricing even when launch promo unlocks Free */
  nominalListingCap: number | null;
  launchUnlimitedFree: boolean;
  maxPhotosPerListing: number;
  /** Max edge pixels for uploaded full-res image (Free standard vs HD) */
  photoFullEdgePx: number;
  /** Optical mouse-hover zoom ("กล้องส่องพระ") on /item/[id] */
  allowHoverZoom: boolean;
  /** Days a listing remains active before auto-pausing (Free 30 / Pro 60 / Premium 365) */
  listingDurationDays: number;
  canUploadCover: boolean;
  coverIsEarlyAccess: boolean;
  canCreateBundle: boolean;
  /** Null = unlimited active bundles */
  maxActiveBundles: number | null;
  canUseGoogleMaps: boolean;
  canBulkImport: boolean;
  hideAds: boolean;
  hideCompetitorRelated: boolean;
}

/**
 * Early-access launch switches:
 * - Free members can try unlimited listings & cover banners during early launch.
 * - Flip to `false` once traffic matures to enforce Free's 4-listing cap & Pro+ covers.
 */
export const EARLY_ACCESS_COVER_ENABLED = true;
export const EARLY_ACCESS_UNLIMITED_FREE_LISTINGS = true;

export const PRICING_PLANS: Record<
  PaidPlanTier,
  {
    name: string;
    tagline: string;
    monthlyThb: number;
    yearlyThb: number;
    recommended?: boolean;
  }
> = {
  pro: {
    name: "Pro",
    tagline: "สำหรับพ่อค้าพระและร้านค้าเปิดใหม่",
    monthlyThb: 199,
    yearlyThb: 1990,
  },
  premium: {
    name: "Premium",
    tagline: "เพิ่มอีกแค่ 100 บ. ปลดล็อกครบจบทุกฟีเจอร์",
    monthlyThb: 299,
    yearlyThb: 2990,
    recommended: true,
  },
};

export function getSubscriptionAmountThb(
  tier: PaidPlanTier,
  cycle: BillingCycle
): number {
  const plan = PRICING_PLANS[tier];
  return cycle === "yearly" ? plan.yearlyThb : plan.monthlyThb;
}

export function getBillingCycleDays(cycle: BillingCycle): number {
  return cycle === "yearly" ? 365 : 30;
}

export function normalizePlanTier(raw: unknown): PlanTier {
  if (raw === "pro" || raw === "premium" || raw === "admin") return raw;
  return "free";
}

export function isPaidTier(tier: PlanTier | string | undefined | null): boolean {
  return tier === "pro" || tier === "premium" || tier === "admin";
}

/**
 * Resolves the effective active tier taking `plan_expires_at` and admin override into account.
 * Expired Pro/Premium accounts gracefully fall back to `free` without deleting any listings or photos.
 */
export function resolveEffectivePlanTier(
  rawTier: unknown,
  planExpiresAt?: string | null,
  isAdmin = false
): PlanTier {
  if (isAdmin) return "admin";
  const normalized = normalizePlanTier(rawTier);
  if (normalized === "admin") return "admin";
  if ((normalized === "pro" || normalized === "premium") && planExpiresAt) {
    const expMs = Date.parse(planExpiresAt);
    if (Number.isFinite(expMs) && expMs < Date.now()) {
      return "free";
    }
  }
  return normalized;
}

export function getPlanLimits(tier: PlanTier = "free", isAdmin = false): PlanLimits {
  const effective: PlanTier = isAdmin ? "admin" : tier;

  if (effective === "admin") {
    return {
      tier: "admin",
      labelTh: "Admin",
      badgeLabel: "Admin",
      maxActiveListings: null,
      nominalListingCap: null,
      launchUnlimitedFree: false,
      maxPhotosPerListing: 12,
      photoFullEdgePx: 1800,
      allowHoverZoom: true,
      listingDurationDays: 365,
      canUploadCover: true,
      coverIsEarlyAccess: false,
      canCreateBundle: true,
      maxActiveBundles: null,
      canUseGoogleMaps: true,
      canBulkImport: true,
      hideAds: true,
      hideCompetitorRelated: true,
    };
  }

  if (effective === "premium") {
    return {
      tier: "premium",
      labelTh: "Premium",
      badgeLabel: "Premium",
      maxActiveListings: null,
      nominalListingCap: null,
      launchUnlimitedFree: false,
      maxPhotosPerListing: 12,
      photoFullEdgePx: 1800,
      allowHoverZoom: true,
      listingDurationDays: 365,
      canUploadCover: true,
      coverIsEarlyAccess: false,
      canCreateBundle: true,
      maxActiveBundles: null,
      canUseGoogleMaps: true,
      canBulkImport: true,
      hideAds: true,
      hideCompetitorRelated: true,
    };
  }

  if (effective === "pro") {
    return {
      tier: "pro",
      labelTh: "Pro",
      badgeLabel: "Pro",
      maxActiveListings: 50,
      nominalListingCap: 50,
      launchUnlimitedFree: false,
      maxPhotosPerListing: 8,
      photoFullEdgePx: 1800,
      allowHoverZoom: true,
      listingDurationDays: 60,
      canUploadCover: true,
      coverIsEarlyAccess: false,
      canCreateBundle: true,
      maxActiveBundles: 3,
      canUseGoogleMaps: true,
      canBulkImport: false,
      hideAds: true,
      hideCompetitorRelated: false,
    };
  }

  return {
    tier: "free",
    labelTh: "Free",
    badgeLabel: "Free",
    maxActiveListings: EARLY_ACCESS_UNLIMITED_FREE_LISTINGS ? null : 4,
    nominalListingCap: 4,
    launchUnlimitedFree: EARLY_ACCESS_UNLIMITED_FREE_LISTINGS,
    maxPhotosPerListing: 4,
    photoFullEdgePx: 1080,
    allowHoverZoom: false,
    listingDurationDays: 30,
    canUploadCover: EARLY_ACCESS_COVER_ENABLED,
    coverIsEarlyAccess: EARLY_ACCESS_COVER_ENABLED,
    canCreateBundle: false,
    maxActiveBundles: 0,
    canUseGoogleMaps: false,
    canBulkImport: false,
    hideAds: false,
    hideCompetitorRelated: false,
  };
}

export function computeListingExpiresAt(
  tier: PlanTier = "free",
  isAdmin = false
): string {
  const limits = getPlanLimits(tier, isAdmin);
  return new Date(Date.now() + limits.listingDurationDays * 24 * 60 * 60 * 1000).toISOString();
}
