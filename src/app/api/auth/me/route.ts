import { NextResponse } from "next/server";
import { isAdminSession } from "@/lib/auth/admin";
import { getPlanLimits, normalizePlanTier } from "@/lib/plans";
import {
  getCurrentSession,
  isGoogleLoginConfigured,
  isLineLoginConfigured,
} from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export async function GET() {
  const user = await getCurrentSession();
  const adminFlag = isAdminSession(user);
  let planTier = normalizePlanTier("free");

  if (user && !user.userId.startsWith("line:") && !user.userId.startsWith("google:")) {
    const admin = createSupabaseAdminClient();
    if (admin) {
      const { data, error } = await admin
        .from("profiles")
        .select("plan_tier")
        .eq("id", user.userId)
        .maybeSingle();
      if (!error && data?.plan_tier) {
        planTier = normalizePlanTier(data.plan_tier);
      }
    }
  }

  const planLimits = getPlanLimits(planTier, adminFlag);

  return NextResponse.json({
    user,
    isAdmin: adminFlag,
    planTier: planLimits.tier,
    planLimits,
    lineConfigured: isLineLoginConfigured(),
    googleConfigured: isGoogleLoginConfigured(),
  });
}
