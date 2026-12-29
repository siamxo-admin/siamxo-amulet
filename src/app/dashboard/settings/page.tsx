import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Crown, Settings } from "lucide-react";
import { isAdminSession } from "@/lib/auth/admin";
import {
  getCurrentSession,
  isGoogleLoginConfigured,
  isLineLoginConfigured,
  sanitizeNextPath,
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
  searchParams: Promise<{ linked?: string; linkError?: string; next?: string }>;
}) {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login?next=/dashboard/settings");
  }

  const [{ profile, linked, deletionRequestedAt, deletionScheduledAt }, params] =
    await Promise.all([loadSellerProfile(session), searchParams]);
  const returnTo = params.next ? sanitizeNextPath(params.next) : null;
  const planLimits = getPlanLimits(profile.planTier, isAdminSession(session));

  return (
    <div className="mx-auto max-w-[1320px] px-3 pt-3 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-4 md:pb-14 space-y-3.5 sm:space-y-4">
      <div className="card-float px-3.5 py-3 sm:px-6 sm:py-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <Link
            href="/dashboard"
            aria-label="กลับหน้าบัญชี"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F3F3F0] text-ink hover:bg-[#E7E7E2] active:scale-95 transition sm:hidden"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-[17px] sm:text-2xl font-bold tracking-tight text-ink inline-flex items-center gap-1.5 sm:gap-2">
              <Settings className="h-4.5 w-4.5 sm:h-5 sm:w-5 text-cerulean shrink-0" />
              <span className="truncate">ตั้งค่าข้อมูลผู้ขาย</span>
            </h1>
            <p className="text-[12px] sm:text-[13.5px] text-[#666662] leading-snug">
              จัดการรูปโปรไฟล์ ปกร้าน ช่องทางติดต่อ และที่อยู่ผู้ส่ง
            </p>
          </div>
        </div>
        <Link
          href="/dashboard"
          className="hidden sm:inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#F3F3F0] px-4 text-[13px] font-semibold text-ink hover:bg-[#E7E7E2] transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          กลับหน้าบัญชี
        </Link>
      </div>

      {returnTo ? (
        <div className="rounded-2xl border border-cerulean-line bg-cerulean-soft/75 px-3.5 py-2.5 sm:px-4 sm:py-3 text-[13px] sm:text-[13.5px] font-medium text-ink leading-relaxed">
          กรุณากรอก<strong>เบอร์โทรศัพท์ติดต่อ</strong>และจังหวัดด้านล่างแล้วกดบันทึก ระบบจะพาคุณกลับไปหน้าลงประกาศต่อทันทีครับ
        </div>
      ) : null}

      <DashboardProfileForm
        initialProfile={profile}
        planLimits={planLimits}
        returnTo={returnTo}
      />

      <ServiceProfileCard />

      {/* Compact Plan Link Card — Full comparison & PromptPay checkout live on /pricing */}
      <section className="card-float p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 shrink-0">
            <Crown className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[14.5px] font-bold text-ink">
              แพ็กเกจปัจจุบัน:{" "}
              <span className="text-cerulean">{planLimits.labelTh}</span>
            </div>
            <p className="text-[12.5px] text-[#666662] leading-snug">
              ดูรายละเอียดราคาและเปรียบเทียบสิทธิ์ Free / Pro / Premium / Premium+ ได้ที่หน้าแพ็กเกจและราคา
            </p>
          </div>
        </div>
        <Link
          href="/pricing"
          className="inline-flex h-10 sm:h-9 w-full sm:w-auto shrink-0 items-center justify-center gap-1.5 rounded-full bg-amber-600 px-4 text-[13px] font-semibold text-white hover:bg-amber-700 active:scale-[0.99] transition"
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
