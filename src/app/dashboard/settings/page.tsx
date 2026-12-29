import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Crown, Settings } from "lucide-react";
import { isAdminSession } from "@/lib/auth/admin";
import {
  getCurrentSession,
  isGoogleLoginConfigured,
  isLineLoginConfigured,
} from "@/lib/auth/session";
import { loadSellerProfile } from "@/lib/auth/profile-server";
import { getPlanLimits } from "@/lib/plans";
import { DashboardProfileForm } from "@/components/DashboardProfileForm";
import { ServiceProfileCard } from "@/components/ServiceProfileCard";
import { LinkedAccountsCard } from "@/components/LinkedAccountsCard";
import { AccountDeletionCard } from "@/components/AccountDeletionCard";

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

  const [{ profile, linked, deletionRequestedAt, deletionScheduledAt }, params] =
    await Promise.all([loadSellerProfile(session), searchParams]);
  const planLimits = getPlanLimits(profile.planTier, isAdminSession(session));

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-4 pb-14 sm:px-6 space-y-4">
      <div className="card-float px-5 py-3.5 sm:px-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink inline-flex items-center gap-2">
            <Settings className="h-5 w-5 text-cerulean shrink-0" />
            <span>ตั้งค่าข้อมูลผู้ขาย</span>
          </h1>
          <p className="text-[13.5px] text-[#666662]">
            จัดการรูปโปรไฟล์ ปกร้าน ช่องทางติดต่อ และที่อยู่ผู้ส่ง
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

      <DashboardProfileForm initialProfile={profile} planLimits={planLimits} />

      <ServiceProfileCard />

      {/* Compact Plan Link Card — Full comparison & PromptPay checkout live on /pricing */}
      <section className="card-float p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 shrink-0">
            <Crown className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[14.5px] font-bold text-ink">
              แพ็กเกจปัจจุบัน:{" "}
              <span className="text-cerulean">{planLimits.labelTh}</span>
            </div>
            <p className="text-[12.5px] text-[#666662]">
              ดูรายละเอียดราคาและเปรียบเทียบสิทธิ์ Free / Pro / Premium / Premium+ ได้ที่หน้าแพ็กเกจและราคา
            </p>
          </div>
        </div>
        <Link
          href="/pricing"
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-amber-600 px-4 text-[13px] font-semibold text-white hover:bg-amber-700 transition"
        >
          <Crown className="h-3.5 w-3.5" />
          ดูแพ็กเกจและราคา →
        </Link>
      </section>

      <LinkedAccountsCard
        lineConnected={linked.lineConnected}
        googleConnected={linked.googleConnected}
        googleEmail={linked.googleEmail}
        lineConfigured={isLineLoginConfigured()}
        googleConfigured={isGoogleLoginConfigured()}
        linkedNotice={params.linked ?? null}
        linkError={params.linkError ?? null}
      />

      <AccountDeletionCard
        deletionRequestedAt={deletionRequestedAt}
        deletionScheduledAt={deletionScheduledAt}
      />
    </div>
  );
}
