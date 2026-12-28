import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Layers } from "lucide-react";
import { isAdminSession } from "@/lib/auth/admin";
import { getCurrentSession } from "@/lib/auth/session";
import { loadSellerProfile } from "@/lib/auth/profile-server";
import { getPlanLimits } from "@/lib/plans";
import {
  fetchSellerBundles,
  fetchSellerEligibleListings,
} from "@/lib/supabase/bundles";
import { BundleManagerClient } from "@/components/BundleManagerClient";

export const dynamic = "force-dynamic";

export default async function DashboardBundlesPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login?next=/dashboard/bundles");
  }

  const [{ profile }, bundles, eligibleListings] = await Promise.all([
    loadSellerProfile(session),
    fetchSellerBundles(session.userId),
    fetchSellerEligibleListings(session.userId),
  ]);
  const planLimits = getPlanLimits(profile.planTier, isAdminSession(session));

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-5 pb-14 sm:px-6 space-y-5">
      <div className="space-y-1">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1 text-[13px] font-medium text-cerulean hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          กลับหน้าบัญชี
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-ink flex items-center gap-2">
          <Layers className="h-6 w-6 text-amber-600" />
          จัดชุดโปรโมชัน (Bundle)
        </h1>
        <p className="text-[14px] text-[#555550]">
          นำพระที่ลงขายอยู่แล้วในร้านมาจับคู่ขายยกชุดราคาพิเศษ พร้อมแนะนำอัตโนมัติในหน้าสินค้าแต่ละองค์
        </p>
      </div>

      <BundleManagerClient
        initialBundles={bundles}
        eligibleListings={eligibleListings}
        canCreateBundle={planLimits.canCreateBundle}
      />
    </div>
  );
}
