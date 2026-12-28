import { NextResponse } from "next/server";
import { isAdminSession } from "@/lib/auth/admin";
import {
  getPlanLimits,
  normalizePlanTier,
  resolveEffectivePlanTier,
} from "@/lib/plans";
import {
  getCurrentSession,
  isGoogleLoginConfigured,
  isLineLoginConfigured,
} from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export async function GET() {
  const user = await getCurrentSession();
  const adminFlag = isAdminSession(user);
  let rawPlanTier = normalizePlanTier("free");
  let planExpiresAt: string | null = null;

  if (user && !user.userId.startsWith("line:") && !user.userId.startsWith("google:")) {
    const admin = createSupabaseAdminClient();
    if (admin) {
      const { data, error } = await admin
        .from("profiles")
        .select("plan_tier, plan_expires_at")
        .eq("id", user.userId)
        .maybeSingle();
      if (!error && data) {
        rawPlanTier = normalizePlanTier(data.plan_tier);
        planExpiresAt = data.plan_expires_at ? String(data.plan_expires_at) : null;
      }
    }
  }

  const effectiveTier = resolveEffectivePlanTier(rawPlanTier, planExpiresAt, adminFlag);
  const planLimits = getPlanLimits(effectiveTier, adminFlag);

  return NextResponse.json({
    user,
    isAdmin: adminFlag,
    planTier: planLimits.tier,
    planExpiresAt,
    planLimits,
    lineConfigured: isLineLoginConfigured(),
    googleConfigured: isGoogleLoginConfigured(),
  });
}
