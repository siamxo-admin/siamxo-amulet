export type PlanTier = "free" | "pro" | "admin";

export interface PlanLimits {
  tier: PlanTier;
  labelTh: string;
  maxPhotosPerListing: number;
  canUploadCover: boolean;
  coverIsEarlyAccess: boolean;
  canCreateBundle: boolean;
  canBulkImport: boolean;
  hideAds: boolean;
}

/**
 * Early-access switch: while launching, allow Free Members to try Storefront Cover Banners.
 * Flip to `false` once Pro Shop subscriptions go live to reserve Cover Banners for Pro/Admin.
 */
export const EARLY_ACCESS_COVER_ENABLED = true;

export function normalizePlanTier(raw: unknown): PlanTier {
  if (raw === "pro" || raw === "admin") return raw;
  return "free";
}

export function getPlanLimits(tier: PlanTier = "free", isAdmin = false): PlanLimits {
  const effective: PlanTier = isAdmin ? "admin" : tier;

  if (effective === "admin") {
    return {
      tier: "admin",
      labelTh: "Admin",
      maxPhotosPerListing: 8,
      canUploadCover: true,
      coverIsEarlyAccess: false,
      canCreateBundle: true,
      canBulkImport: true,
      hideAds: true,
    };
  }

  if (effective === "pro") {
    return {
      tier: "pro",
      labelTh: "Pro Shop",
      maxPhotosPerListing: 8,
      canUploadCover: true,
      coverIsEarlyAccess: false,
      canCreateBundle: true,
      canBulkImport: true,
      hideAds: true,
    };
  }

  return {
    tier: "free",
    labelTh: "Free Member",
    maxPhotosPerListing: 4,
    canUploadCover: EARLY_ACCESS_COVER_ENABLED,
    coverIsEarlyAccess: EARLY_ACCESS_COVER_ENABLED,
    canCreateBundle: false,
    canBulkImport: false,
    hideAds: false,
  };
}
