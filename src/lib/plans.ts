export type PlanTier = "free" | "pro" | "premium" | "premium_plus" | "admin";
export type PaidPlanTier = "pro" | "premium" | "premium_plus";
export type BillingCycle = "monthly" | "yearly";

export interface PlanLimits {
  tier: PlanTier;
  labelTh: string;
  badgeLabel: string;
  /** Null = unlimited active listings */
  maxActiveListings: number | null;
  /** Standard cap shown on /pricing even during launch promo */
  nominalListingCap: number | null;
  launchPromoActive: boolean;
  maxPhotosPerListing: number;
  /** Max edge pixels for uploaded full-res image (Free standard vs HD) */
  photoFullEdgePx: number;
  /** Optical mouse-hover zoom ("กล้องส่องพระ") on /item/[id] */
  allowHoverZoom: boolean;
  /** Days a listing remains active before auto-pausing (Free 30 / Pro 60 / Premium+ 365) */
  listingDurationDays: number;
  canUploadCover: boolean;
  coverIsEarlyAccess: boolean;
  canCreateBundle: boolean;
  /** Null = unlimited active bundles */
  maxActiveBundles: number | null;
  canUseGoogleMaps: boolean;
  canBulkImport: boolean;
  /** Daily AI scan limit (null = unlimited for admin; Premium/Premium+ use generous Fair Use cap) */
  dailyAiScanLimit: number | null;
  /** Daily manual bump quota per shop (null = unlimited for admin) */
  dailyBumpLimit: number | null;
  /** Per-listing cooldown in hours before the same item can be bumped again (0 = no cooldown) */
  bumpCooldownHours: number;
  hideAds: boolean;
  hideCompetitorRelated: boolean;
  /** Eligible to be featured in the Birth-Date / Auspicious Matching recommendation engine */
  featuredInBirthMatch: boolean;
}

/**
 * Early-access launch switches:
 * - Free members can list up to 15 active items (normally 4) through June 30, 2027.
 * - After the launch promo ends (or when toggled off), Free reverts to 4 items without deleting any photos/data.
 */
export const EARLY_ACCESS_COVER_ENABLED = true;
export const LAUNCH_PROMO_FREE_LISTINGS = 15;
export const LAUNCH_PROMO_ENDS_ISO = "2027-06-30T23:59:59+07:00";
export const LAUNCH_PROMO_ENDS_LABEL_TH = "30 มิ.ย. 2570";
/**
 * Flip to `true` once the `/match` birth-date recommendation engine is publicly launched.
 * While `false`, birth-date matching perks are hidden from `/pricing` to avoid promising unreleased features.
 */
export const BIRTH_MATCH_FEATURE_ENABLED = false;

export function isLaunchPromoActive(): boolean {
  return Date.now() <= Date.parse(LAUNCH_PROMO_ENDS_ISO);
}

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
    tagline: "สำหรับพ่อค้าพระและร้านเปิดใหม่",
    monthlyThb: 199,
    yearlyThb: 1990,
  },
  premium: {
    name: "Premium",
    tagline: BIRTH_MATCH_FEATURE_ENABLED
      ? "เพิ่มแค่ ฿100 ได้ 200 องค์ + แนะนำตามวันเกิด"
      : "เพิ่มแค่ ฿100 ได้ 200 องค์ + ครบจบทุกฟีเจอร์",
    monthlyThb: 299,
    yearlyThb: 2990,
    recommended: true,
  },
  premium_plus: {
    name: "Premium+",
    tagline: "สำหรับร้านใหญ่ สต็อกเยอะ สูงสุด 500 องค์",
    monthlyThb: 499,
    yearlyThb: 4990,
  },
};

export function getPlanDisplayLabel(tier: PlanTier | string | undefined | null): string {
  switch (tier) {
    case "admin":
      return "Admin";
    case "premium_plus":
      return "Premium+";
    case "premium":
      return "Premium";
    case "pro":
      return "Pro";
    default:
      return "Free";
  }
}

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
  if (raw === "pro" || raw === "premium" || raw === "premium_plus" || raw === "admin") {
    return raw;
  }
  return "free";
}

export function isPaidTier(tier: PlanTier | string | undefined | null): boolean {
  return (
    tier === "pro" ||
    tier === "premium" ||
    tier === "premium_plus" ||
    tier === "admin"
  );
}

/**
 * Resolves the effective active tier taking `plan_expires_at` and admin override into account.
 * Expired paid accounts gracefully fall back to `free` without deleting any listings or photos.
 */
export function resolveEffectivePlanTier(
  rawTier: unknown,
  planExpiresAt?: string | null,
  isAdmin = false
): PlanTier {
  if (isAdmin) return "admin";
  const normalized = normalizePlanTier(rawTier);
  if (normalized === "admin") return "admin";
  if (
    (normalized === "pro" || normalized === "premium" || normalized === "premium_plus") &&
    planExpiresAt
  ) {
    const expMs = Date.parse(planExpiresAt);
    if (Number.isFinite(expMs) && expMs < Date.now()) {
      return "free";
    }
  }
  return normalized;
}

export const GUEST_DAILY_AI_SCAN_LIMIT = 3;

export function getPlanLimits(tier: PlanTier = "free", isAdmin = false): PlanLimits {
  const effective: PlanTier = isAdmin ? "admin" : tier;

  if (effective === "admin") {
    return {
      tier: "admin",
      labelTh: "Admin",
      badgeLabel: "Admin",
      maxActiveListings: null,
      nominalListingCap: null,
      launchPromoActive: false,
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
      dailyAiScanLimit: null,
      dailyBumpLimit: null,
      bumpCooldownHours: 0,
      hideAds: true,
      hideCompetitorRelated: true,
      featuredInBirthMatch: true,
    };
  }

  if (effective === "premium_plus") {
    return {
      tier: "premium_plus",
      labelTh: "Premium+",
      badgeLabel: "Premium+",
      maxActiveListings: 500,
      nominalListingCap: 500,
      launchPromoActive: false,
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
      dailyAiScanLimit: 100,
      dailyBumpLimit: 25,
      bumpCooldownHours: 4,
      hideAds: true,
      hideCompetitorRelated: true,
      featuredInBirthMatch: true,
    };
  }

  if (effective === "premium") {
    return {
      tier: "premium",
      labelTh: "Premium",
      badgeLabel: "Premium",
      maxActiveListings: 200,
      nominalListingCap: 200,
      launchPromoActive: false,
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
      dailyAiScanLimit: 100,
      dailyBumpLimit: 10,
      bumpCooldownHours: 6,
      hideAds: true,
      hideCompetitorRelated: true,
      featuredInBirthMatch: true,
    };
  }

  if (effective === "pro") {
    return {
      tier: "pro",
      labelTh: "Pro",
      badgeLabel: "Pro",
      maxActiveListings: 50,
      nominalListingCap: 50,
      launchPromoActive: false,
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
      dailyAiScanLimit: 30,
      dailyBumpLimit: 3,
      bumpCooldownHours: 12,
      hideAds: true,
      hideCompetitorRelated: false,
      featuredInBirthMatch: false,
    };
  }

  const promoActive = isLaunchPromoActive();
  return {
    tier: "free",
    labelTh: "Free",
    badgeLabel: "Free",
    maxActiveListings: promoActive ? LAUNCH_PROMO_FREE_LISTINGS : 4,
    nominalListingCap: 4,
    launchPromoActive: promoActive,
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
    dailyAiScanLimit: 5,
    dailyBumpLimit: 1,
    bumpCooldownHours: 24,
    hideAds: false,
    hideCompetitorRelated: false,
    featuredInBirthMatch: false,
  };
}

export function computeListingExpiresAt(
  tier: PlanTier = "free",
  isAdmin = false
): string {
  const limits = getPlanLimits(tier, isAdmin);
  return new Date(Date.now() + limits.listingDurationDays * 24 * 60 * 60 * 1000).toISOString();
}
