import Link from "next/link";
import { redirect } from "next/navigation";
import {
  BadgeCheck,
  Camera,
  Crown,
  ExternalLink,
  Layers,
  Phone,
  Receipt,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Store,
  Truck,
} from "lucide-react";
import { getCurrentSession } from "@/lib/auth/session";
import { isAdminSession } from "@/lib/auth/admin";
import { loadSellerProfile } from "@/lib/auth/profile-server";
import { getPlanLimits } from "@/lib/plans";
import { fetchSellerListings } from "@/lib/supabase/data";
import { DashboardListingsManager } from "@/components/DashboardListingsManager";
import { DashboardAppealBanner } from "@/components/DashboardAppealBanner";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }

  const [
    { profile, linked, visibilityStatus, restrictionNote, listingCount, activeCount },
    myListings,
  ] = await Promise.all([
    loadSellerProfile(session),
    fetchSellerListings(session.userId),
  ]);
  const isAdmin = isAdminSession(session);
  const planLimits = getPlanLimits(profile.planTier, isAdmin);
  const avatarToDisplay = profile.avatarUrl || session.avatarUrl;
  const missingContact = !profile.phonePublic || !profile.lineIdPublic;
  const missingAddress = !profile.senderAddress;
  const providerLabel =
    linked.lineConnected && linked.googleConnected
      ? "LINE + Google"
      : linked.googleConnected || session.provider === "google"
        ? "Google"
        : linked.lineConnected || session.provider === "line"
          ? "LINE Login"
          : "Email";

  const daysToPlanExpiry =
    profile.planExpiresAt &&
    (planLimits.tier === "pro" ||
      planLimits.tier === "premium" ||
      planLimits.tier === "premium_plus")
      ? Math.ceil((Date.parse(profile.planExpiresAt) - Date.now()) / (24 * 60 * 60 * 1000))
      : null;

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-5 pb-14 sm:px-6 space-y-6">
      <DashboardAppealBanner
        visibilityStatus={visibilityStatus}
        restrictionNote={restrictionNote}
      />

      {/* Gentle 7-day subscription renewal reminder */}
      {daysToPlanExpiry !== null && daysToPlanExpiry <= 7 && daysToPlanExpiry >= 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-3.5 text-[13.5px] text-amber-950">
          <div className="flex items-center gap-2">
            <Crown className="h-4.5 w-4.5 text-amber-600 shrink-0" />
            <span>
              แพ็กเกจ <strong>{planLimits.labelTh}</strong> ของคุณจะหมดอายุในอีก{" "}
              <strong>{daysToPlanExpiry === 0 ? "วันนี้" : `${daysToPlanExpiry} วัน`}</strong> — ต่ออายุล่วงหน้าเพื่อรักษาสิทธิ์กล้องส่องพระ HD และชุด Bundle ต่อเนื่อง
            </span>
          </div>
          <Link
            href="/pricing"
            className="inline-flex h-8 items-center rounded-full bg-amber-600 px-4 text-[12.5px] font-semibold text-white hover:bg-amber-700 transition shrink-0"
          >
            ต่ออายุแพ็กเกจ →
          </Link>
        </div>
      ) : null}

      {/* Top Profile Header (with compact Quick Actions on the right) + Read-Only Stats Strip */}
      <div className="card-float overflow-hidden">
        <div className="flex flex-col gap-4 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3.5 min-w-0">
            {avatarToDisplay ? (
              <img
                src={avatarToDisplay}
                alt={profile.displayName}
                className="h-14 w-14 rounded-2xl object-cover ring-1 ring-black/[0.08] shrink-0"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand text-xl font-bold text-white shrink-0">
                {profile.displayName.slice(0, 1)}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-ink truncate">{profile.displayName}</h1>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    planLimits.tier === "admin"
                      ? "bg-ink text-white"
                      : planLimits.tier === "premium_plus"
                      ? "bg-amber-600 text-white"
                      : planLimits.tier === "premium"
                      ? "bg-amber-500 text-white"
                      : planLimits.tier === "pro"
                      ? "bg-cerulean-soft text-cerulean"
                      : "bg-[#EFEFEA] text-[#555550]"
                  }`}
                >
                  {planLimits.tier === "premium_plus" ||
                  planLimits.tier === "premium" ||
                  planLimits.tier === "pro" ? (
                    <Crown className="h-3 w-3" />
                  ) : null}
                  {planLimits.badgeLabel}
                </span>
                <span className="rounded-full bg-[#F3F3F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#555550]">
                  {providerLabel}
                </span>
                {session.kycStatus === "verified" ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-cerulean-soft px-2.5 py-0.5 text-[11px] font-semibold text-cerulean">
                    <BadgeCheck className="h-3 w-3" />
                    KYC แล้ว
                  </span>
                ) : (
                  <Link
                    href="/dashboard/kyc"
                    className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 transition"
                  >
                    <ShieldAlert className="h-3 w-3" />
                    {session.kycStatus === "pending" ? "KYC รอตรวจ" : "ยังไม่ KYC · ยืนยันเลย"}
                  </Link>
                )}
              </div>
              <p className="text-[13px] text-[#666662] mt-0.5 truncate">
                {session.email || `ลิงก์ร้าน: /shop/${session.shopSlug || "my-shop"}`}
              </p>
            </div>
          </div>

          {/* Compact Quick-Action Pills tucked right into the header */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href="/dashboard/bundles"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-amber-100/90 px-4 text-[13.5px] font-semibold text-amber-950 hover:bg-amber-600 hover:text-white transition"
            >
              <Layers className="h-4 w-4" />
              <span>จัดชุดโปร (Bundle)</span>
            </Link>
            <Link
              href="/scan"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-cerulean-soft px-4 text-[13.5px] font-semibold text-cerulean hover:bg-cerulean hover:text-white transition"
            >
              <Camera className="h-4 w-4" />
              <span>สแกนรู้จักพระ</span>
            </Link>
            <Link
              href={`/shop/${session.shopSlug || "my-shop"}`}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[#F3F3F0] px-4 text-[13.5px] font-semibold text-ink hover:bg-ink hover:text-white transition"
            >
              <ExternalLink className="h-4 w-4" />
              <span>ดูหน้าร้าน</span>
            </Link>
            {isAdmin ? (
              <>
                <Link
                  href="/admin/seed"
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-sage-soft px-4 text-[13.5px] font-semibold text-sage-dark hover:bg-sage-dark hover:text-white transition"
                >
                  <Store className="h-4 w-4" />
                  <span>ลงทีละหลายองค์</span>
                </Link>
                <Link
                  href="/admin/reports"
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-amber-50 px-4 text-[13.5px] font-semibold text-amber-900 hover:bg-amber-700 hover:text-white transition"
                >
                  <ShieldAlert className="h-4 w-4" />
                  <span>ตรวจรายงาน</span>
                </Link>
                <Link
                  href="/admin/kyc"
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-cerulean-soft px-4 text-[13.5px] font-semibold text-cerulean hover:bg-cerulean hover:text-white transition"
                >
                  <BadgeCheck className="h-4 w-4" />
                  <span>ตรวจ KYC</span>
                </Link>
                <Link
                  href="/admin/payments"
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-sage-soft px-4 text-[13.5px] font-semibold text-sage-dark hover:bg-sage-dark hover:text-white transition"
                >
                  <Receipt className="h-4 w-4" />
                  <span>ตรวจสลิป</span>
                </Link>
              </>
            ) : null}
          </div>
        </div>

        {/* Recessed Read-Only Stats Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-black/[0.06] border-t border-black/[0.06] bg-[#F7F7F4]">
          <div className="px-6 py-4">
            <div className="text-[12px] font-medium text-[#666662]">ประกาศทั้งหมดของคุณ</div>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="text-2xl font-bold tabular-nums text-ink">{listingCount} องค์</span>
              <span className="text-[12.5px] text-[#787872]">(เปิดเช่า {activeCount})</span>
            </div>
          </div>
          <div className="px-6 py-4">
            <div className="text-[12px] font-medium text-[#666662]">สิทธิ์สแกนรู้จักพระวันนี้</div>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-ink">ไม่จำกัด*</span>
              <span className="text-[12.5px] text-[#787872]">สมาชิกที่ล็อกอิน</span>
            </div>
          </div>
          <div className="px-6 py-4">
            <div className="flex items-center justify-between gap-2 text-[12px] font-medium text-[#666662]">
              <span>แพ็กเกจร้านค้า</span>
              <Link
                href="/pricing"
                className="text-[11.5px] font-semibold text-amber-700 hover:underline"
              >
                {planLimits.tier === "free" ? "อัปเกรด Pro/Premium →" : "ดูแพ็กเกจ / ต่ออายุ →"}
              </Link>
            </div>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="text-lg font-bold text-ink">{planLimits.labelTh}</span>
              <span className="text-[12px] text-[#787872]">
                {planLimits.maxPhotosPerListing} รูป/องค์ · {planLimits.listingDurationDays} วัน
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 1. Seller Info Card (before My Listings) */}
      <section className="card-float p-6 space-y-5">
        <div className="flex items-center justify-between gap-3 border-b border-black/[0.06] pb-3.5">
          <div>
            <h2 className="text-[16px] font-bold text-ink">ข้อมูลผู้ขายและการตั้งค่าเริ่มต้น</h2>
            <p className="text-[12.5px] text-[#666662] mt-0.5">
              ใช้แสดงช่องทางติดต่อผู้ขาย ช่วยกรอกค่าเริ่มต้นตอนลงขาย และจ่าหน้าซองพัสดุ
            </p>
          </div>
          <Link
            href="/dashboard/settings"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#F3F3F0] px-3.5 text-[13px] font-semibold text-ink hover:bg-cerulean-soft hover:text-cerulean transition"
          >
            <Settings className="h-4 w-4" />
            <span>แก้ไข</span>
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-3 text-[14px]">
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-cerulean">
              <Phone className="h-3.5 w-3.5" />
              ช่องทางติดต่อ
            </div>
            <dl className="space-y-1 text-[#3B3B37]">
              <div>
                <span className="text-[#787872]">โทร: </span>
                <span className="font-medium tabular-nums">
                  {profile.phonePublic || "ยังไม่ได้ระบุ"}
                </span>
              </div>
              <div>
                <span className="text-[#787872]">LINE ID: </span>
                <span className="font-medium">{profile.lineIdPublic || "ยังไม่ได้ระบุ"}</span>
              </div>
              <div>
                <span className="text-[#787872]">จังหวัด: </span>
                <span className="font-medium">{profile.province || "-"}</span>
              </div>
            </dl>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-sage-dark">
              <Truck className="h-3.5 w-3.5" />
              ผู้ส่ง (สำหรับจ่าหน้าซอง)
            </div>
            <div className="space-y-1 text-[#3B3B37]">
              <div className="font-medium">{profile.senderName || "ยังไม่ได้ระบุ"}</div>
              <p className="text-[13px] text-[#666662] leading-relaxed">
                {profile.senderAddress || "ยังไม่ได้กรอกที่อยู่ผู้ส่ง (เก็บเป็นความลับ)"}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-brand">
              <ShieldCheck className="h-3.5 w-3.5" />
              กฎการรับประกันเริ่มต้น
            </div>
            <p className="font-medium text-ink">{profile.defaultGuarantee}</p>
            <p className="text-[12.5px] text-[#787872]">
              ดึงไปเติมให้อัตโนมัติทุกครั้งที่กดลงประกาศ
            </p>
          </div>
        </div>

        {missingContact || missingAddress ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50/80 px-4 py-2.5 text-[13px] text-amber-950">
            <span>
              ข้อมูลยังไม่ครบ ({[missingContact ? "เบอร์โทร/LINE ID" : "", missingAddress ? "ที่อยู่ผู้ส่ง" : ""].filter(Boolean).join(", ")})
            </span>
            <Link
              href="/dashboard/settings"
              className="font-semibold text-cerulean hover:underline shrink-0"
            >
              กดแก้ไขเพื่อตั้งค่า →
            </Link>
          </div>
        ) : null}
      </section>

      {/* 2. Real Seller Listings Manager */}
      <DashboardListingsManager initialListings={myListings} />
    </div>
  );
}
