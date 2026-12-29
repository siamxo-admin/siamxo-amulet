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
    <div className="mx-auto max-w-[1320px] px-4 pt-4 pb-14 sm:px-6 space-y-4">
      <div className="card-float px-5 py-3.5 sm:px-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink inline-flex items-center gap-2">
            <Layers className="h-5 w-5 text-amber-600 shrink-0" />
            <span>จัดชุดโปรโมชัน (Bundle)</span>
          </h1>
          <p className="text-[13.5px] text-[#555550]">
            นำพระที่ลงขายอยู่แล้วมาจับคู่ขายยกชุดราคาพิเศษ พร้อมแนะนำอัตโนมัติในหน้าสินค้า
          </p>
        </div>
        <Link
          href="/dashboard"
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#F3F3F0] px-4 text-[13px] font-semibold text-ink hover:bg-[#E7E7E2] transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          กลับหน้าบัญชี
        </Link>
      </div>

      <BundleManagerClient
        initialBundles={bundles}
        eligibleListings={eligibleListings}
        canCreateBundle={planLimits.canCreateBundle}
      />
    </div>
  );
}
