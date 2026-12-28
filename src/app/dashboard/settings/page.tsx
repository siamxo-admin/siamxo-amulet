import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Settings } from "lucide-react";
import { isAdminSession } from "@/lib/auth/admin";
import {
  getCurrentSession,
  isGoogleLoginConfigured,
  isLineLoginConfigured,
} from "@/lib/auth/session";
import { loadSellerProfile } from "@/lib/auth/profile-server";
import { getPlanLimits } from "@/lib/plans";
import { DashboardProfileForm } from "@/components/DashboardProfileForm";
import { LinkedAccountsCard } from "@/components/LinkedAccountsCard";

export const dynamic = "force-dynamic";

export default async function DashboardSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ linked?: string; linkError?: string }>;
}) {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login?next=/dashboard/settings");
  }

  const [{ profile, linked }, params] = await Promise.all([
    loadSellerProfile(session),
    searchParams,
  ]);
  const planLimits = getPlanLimits(profile.planTier, isAdminSession(session));

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-5 pb-14 sm:px-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1 text-[13px] font-medium text-cerulean hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            กลับหน้าบัญชี
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-ink flex items-center gap-2">
            <Settings className="h-6 w-6 text-cerulean" />
            ตั้งค่าข้อมูลผู้ขาย
          </h1>
        </div>
      </div>

      <DashboardProfileForm initialProfile={profile} planLimits={planLimits} />

      <LinkedAccountsCard
        lineConnected={linked.lineConnected}
        googleConnected={linked.googleConnected}
        googleEmail={linked.googleEmail}
        lineConfigured={isLineLoginConfigured()}
        googleConfigured={isGoogleLoginConfigured()}
        linkedNotice={params.linked ?? null}
        linkError={params.linkError ?? null}
      />
    </div>
  );
}
