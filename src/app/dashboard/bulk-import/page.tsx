import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight, Crown, Layers, Sparkles, Upload } from "lucide-react";
import { isAdminSession } from "@/lib/auth/admin";
import { loadSellerProfile } from "@/lib/auth/profile-server";
import { getCurrentSession } from "@/lib/auth/session";
import { getPlanLimits } from "@/lib/plans";
import { BulkImporterClient } from "@/components/BulkImporterClient";

export const dynamic = "force-dynamic";

export default async function DashboardBulkImportPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login?next=%2Fdashboard%2Fbulk-import");
  }

  const { profile, activeCount } = await loadSellerProfile(session);
  const adminFlag = isAdminSession(session);
  const planLimits = getPlanLimits(profile.planTier, adminFlag);

  const remainingQuota =
    planLimits.maxActiveListings === null
      ? null
      : Math.max(0, planLimits.maxActiveListings - activeCount);

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-4 pb-14 sm:px-6 space-y-4">
      <div className="card-float px-5 py-3.5 sm:px-6 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-[#666662]">
            <Link href="/dashboard" className="hover:text-brand">
              บัญชีและร้านของฉัน
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-[#A8A8A0]" />
            <span className="font-medium text-ink">ลงพระทีละหลายองค์ (Bulk Import)</span>
          </nav>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <h1 className="text-xl sm:text-2xl font-bold text-ink">
              ลงพระทีละหลายองค์ด้วย AI (Bulk Import)
            </h1>
            <p className="text-[13.5px] text-[#666662]">
              สูงสุด 20 องค์/รอบ · เพิ่มรูปหลัง/ขอบ/กล่องได้สูงสุด {planLimits.maxPhotosPerListing} รูป/องค์
            </p>
          </div>
        </div>
        <Link
          href="/dashboard"
          className="inline-flex h-9 shrink-0 items-center rounded-full bg-[#F3F3F0] px-4 text-[13px] font-semibold text-ink hover:bg-[#E7E7E2]"
        >
          ← กลับหน้าจัดการร้าน
        </Link>
      </div>

      {!planLimits.canBulkImport ? (
        <div className="card-float p-8 sm:p-10 text-center space-y-4 max-w-2xl mx-auto">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <Crown className="h-7 w-7" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xl font-bold text-ink">
              ฟีเจอร์ Bulk Import สำหรับแพ็กเกจ Premium และ Premium+
            </h2>
            <p className="text-[14px] text-[#555550] leading-relaxed">
              ขณะนี้คุณใช้แพ็กเกจ <strong>{planLimits.labelTh}</strong> — อัปเกรดเป็น{" "}
              <strong>Premium (฿299/ด.)</strong> หรือ <strong>Premium+ (฿499/ด.)</strong>{" "}
              เพื่อปลดล็อกการลงพระทีละหลายองค์ด้วย AI พร้อมตรวจรูปซ้ำและอัปโหลด HD 12 รูป/องค์
            </p>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3 text-[13px] text-[#4B4B47] pt-2">
            <div className="rounded-xl bg-[#F7F7F4] p-3 flex flex-col items-center gap-1">
              <Upload className="h-4.5 w-4.5 text-cerulean" />
              <span className="font-semibold text-ink">นำเข้าทีเดียว 20 องค์</span>
            </div>
            <div className="rounded-xl bg-[#F7F7F4] p-3 flex flex-col items-center gap-1">
              <Sparkles className="h-4.5 w-4.5 text-brand" />
              <span className="font-semibold text-ink">AI ร่างข้อมูลทั้งชุด</span>
            </div>
            <div className="rounded-xl bg-[#F7F7F4] p-3 flex flex-col items-center gap-1">
              <Layers className="h-4.5 w-4.5 text-sage-dark" />
              <span className="font-semibold text-ink">200–500 องค์ในร้าน</span>
            </div>
          </div>
          <div className="pt-2 flex flex-wrap justify-center gap-2.5">
            <Link
              href="/pricing"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-amber-600 px-6 text-[14.5px] font-bold text-white hover:bg-amber-700 transition"
            >
              <Crown className="h-4 w-4" />
              อัปเกรดเป็น Premium / Premium+
            </Link>
            <Link
              href="/sell"
              className="inline-flex h-11 items-center rounded-full bg-[#F3F3F0] px-5 text-[14px] font-semibold text-ink hover:bg-[#E7E7E2] transition"
            >
              ลงทีละองค์ฟรี
            </Link>
          </div>
        </div>
      ) : (
        <BulkImporterClient
          planLabel={planLimits.labelTh}
          photoFullEdgePx={planLimits.photoFullEdgePx}
          maxPhotosPerListing={planLimits.maxPhotosPerListing}
          defaultProvince={profile.province || "กรุงเทพมหานคร"}
          defaultPhone={profile.phonePublic}
          defaultLineId={profile.lineIdPublic}
          defaultGuarantee={profile.defaultGuarantee}
          initialRemainingQuota={remainingQuota}
        />
      )}
    </div>
  );
}
