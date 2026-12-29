import { getPlanLimits, type PlanTier } from "@/lib/plans";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export interface UserBumpStatus {
  tier: PlanTier;
  labelTh: string;
  /** Null = unlimited (Admin) */
  dailyLimit: number | null;
  usedToday: number;
  /** Null = unlimited (Admin) */
  remainingToday: number | null;
  /** Hours before the same listing can be bumped again (0 = no cooldown) */
  cooldownHours: number;
  /** ISO timestamp of next Bangkok midnight reset */
  nextResetAt: string;
  /** Map of listing public id -> ISO timestamp of last manual bump (within cooldown window) */
  itemLastBumpedAt: Record<string, string>;
}

/**
 * Computes Bangkok (UTC+7) midnight boundaries cleanly without relying on host TZ.
 */
export function getBangkokDayBounds(now = new Date()): {
  dayStartIso: string;
  nextMidnightIso: string;
} {
  const bkkDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const startMs = Date.parse(`${bkkDate}T00:00:00+07:00`);
  const nextMs = startMs + 24 * 60 * 60 * 1000;
  return {
    dayStartIso: new Date(startMs).toISOString(),
    nextMidnightIso: new Date(nextMs).toISOString(),
  };
}

/**
 * Formats a remaining duration in milliseconds into concise Thai (e.g. "11 ชม. 45 นาที").
 */
export function formatDurationRemainingThai(ms: number): string {
  const totalMinutes = Math.max(1, Math.ceil(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0 && minutes > 0) return `${hours} ชม. ${minutes} นาที`;
  if (hours > 0) return `${hours} ชั่วโมง`;
  return `${minutes} นาที`;
}

/**
 * Loads the seller's manual bump quota usage for today (Bangkok time) and recent per-listing bumps
 * from `audit_logs` (`event_type = 'listing_bump'`).
 */
export async function getUserBumpStatus(
  userId: string,
  tier: PlanTier,
  isAdmin = false
): Promise<UserBumpStatus> {
  const limits = getPlanLimits(tier, isAdmin);
  const now = new Date();
  const { dayStartIso, nextMidnightIso } = getBangkokDayBounds(now);

  const defaultResult: UserBumpStatus = {
    tier: limits.tier,
    labelTh: limits.labelTh,
    dailyLimit: limits.dailyBumpLimit,
    usedToday: 0,
    remainingToday: limits.dailyBumpLimit,
    cooldownHours: limits.bumpCooldownHours,
    nextResetAt: nextMidnightIso,
    itemLastBumpedAt: {},
  };

  if (
    !userId ||
    userId.startsWith("line:") ||
    userId.startsWith("google:")
  ) {
    return defaultResult;
  }

  const admin = createSupabaseAdminClient();
  if (!admin) return defaultResult;

  const cooldownLookbackMs = limits.bumpCooldownHours * 60 * 60 * 1000;
  const lookbackStartMs = Math.min(
    Date.parse(dayStartIso),
    now.getTime() - cooldownLookbackMs
  );
  const lookbackStartIso = new Date(lookbackStartMs).toISOString();

  const { data, error } = await admin
    .from("audit_logs")
    .select("target_id, created_at")
    .eq("actor_id", userId)
    .eq("event_type", "listing_bump")
    .gte("created_at", lookbackStartIso)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error || !Array.isArray(data)) {
    return defaultResult;
  }

  const dayStartMs = Date.parse(dayStartIso);
  let usedToday = 0;
  const itemLastBumpedAt: Record<string, string> = {};

  for (const row of data) {
    const createdAt = String(row.created_at ?? "");
    const createdMs = Date.parse(createdAt);
    if (!Number.isFinite(createdMs)) continue;

    if (createdMs >= dayStartMs) {
      usedToday += 1;
    }

    const targetId = row.target_id ? String(row.target_id) : "";
    if (
      targetId &&
      !itemLastBumpedAt[targetId] &&
      limits.bumpCooldownHours > 0 &&
      now.getTime() - createdMs < cooldownLookbackMs
    ) {
      itemLastBumpedAt[targetId] = createdAt;
    }
  }

  const remainingToday =
    limits.dailyBumpLimit === null
      ? null
      : Math.max(0, limits.dailyBumpLimit - usedToday);

  return {
    tier: limits.tier,
    labelTh: limits.labelTh,
    dailyLimit: limits.dailyBumpLimit,
    usedToday,
    remainingToday,
    cooldownHours: limits.bumpCooldownHours,
    nextResetAt: nextMidnightIso,
    itemLastBumpedAt,
  };
}
