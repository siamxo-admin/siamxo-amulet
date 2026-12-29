import Link from "next/link";
import { redirect } from "next/navigation";
import {
  BadgeCheck,
  Camera,
  Crown,
  ExternalLink,
  Layers,
  LayoutDashboard,
  Phone,
  Printer,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Star,
  Truck,
  Upload,
} from "lucide-react";
import { getCurrentSession } from "@/lib/auth/session";
import { isAdminSession } from "@/lib/auth/admin";
import { loadSellerProfile } from "@/lib/auth/profile-server";
import { getUserAiScanUsedToday } from "@/lib/ai-scan-rate-limit";
import { getUserBumpStatus } from "@/lib/bump-quota";
import { getPlanLimits } from "@/lib/plans";
import { formatThaiPhone } from "@/lib/format";
import { fetchSellerListings } from "@/lib/supabase/data";
import { DashboardListingsManager } from "@/components/DashboardListingsManager";
import { DashboardAppealBanner } from "@/components/DashboardAppealBanner";
import { AccountRestoreBanner } from "@/components/AccountRestoreBanner";
import { BadgeTooltip } from "@/components/BadgeTooltip";
import { ProfileImageLightbox } from "@/components/ProfileImageLightbox";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }

  const [
    {
      profile,
      linked,
      visibilityStatus,
      restrictionNote,
      deletionScheduledAt,
      listingCount,
      activeCount,
    },
    myListings,
    scanUsedToday,
  ] = await Promise.all([
    loadSellerProfile(session),
    fetchSellerListings(session.userId),
    getUserAiScanUsedToday(session.userId),
  ]);
  const totalViews = myListings.reduce((sum, l) => sum + (l.viewCount || 0), 0);
  const totalContactClicks = myListings.reduce(
    (sum, l) => sum + (l.contactClickCount || 0),
    0
  );
  const isAdmin = isAdminSession(session);
  const planLimits = getPlanLimits(profile.planTier, isAdmin);
  const bumpStatus = await getUserBumpStatus(
    session.userId,
    planLimits.tier,
    isAdmin
  );
  const scanRemaining =
    planLimits.dailyAiScanLimit === null
      ? null
      : Math.max(0, planLimits.dailyAiScanLimit - scanUsedToday);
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
      <AccountRestoreBanner deletionScheduledAt={deletionScheduledAt} />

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

      {/* Top Profile Header + High-Contrast Metric Band + Organized Seller Tools Row */}
      <div className="card-float">
        {/* Row 1: Identity (left) + View Shop / Admin Console (right) */}
        <div className="flex flex-col gap-4 p-4 sm:p-6 sm:flex-row sm:items-center sm:justify-between rounded-t-2xl bg-white">
          <div className="flex items-center gap-3.5 min-w-0 flex-1">
            {avatarToDisplay ? (
              <div className="relative h-20 w-20 sm:h-16 sm:w-16 shrink-0 overflow-hidden rounded-2xl ring-1 ring-black/[0.08] shadow-xs">
                <ProfileImageLightbox
                  src={avatarToDisplay}
                  alt={profile.displayName}
                  caption={`รูปโปรไฟล์ · ${profile.displayName}`}
                  kind="avatar"
                  imgClassName="h-full w-full object-cover object-top"
                />
              </div>
            ) : (
              <div className="flex h-20 w-20 sm:h-16 sm:w-16 items-center justify-center rounded-2xl bg-brand text-2xl font-bold text-white shrink-0">
                {profile.displayName.slice(0, 1)}
              </div>
            )}
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-ink">{profile.displayName}</h1>
                <BadgeTooltip
                  tipTitle={`แพ็กเกจ ${planLimits.labelTh}`}
                  tip={
                    planLimits.tier === "admin"
                      ? "สิทธิ์ผู้ดูแลระบบ: เข้าถึง Admin Console และใช้งานทุกฟีเจอร์ได้ไม่จำกัด"
                      : planLimits.tier === "premium_plus"
                      ? "ลงได้สูงสุด 500 องค์ · 12 รูป HD · กล้องส่องพระ · Bundle ไม่จำกัด · Bulk Import"
                      : planLimits.tier === "premium"
                      ? "ลงได้สูงสุด 200 องค์ · 12 รูป HD · กล้องส่องพระ · Bundle ไม่จำกัด · Bulk Import"
                      : planLimits.tier === "pro"
                      ? "ลงได้สูงสุด 50 องค์ · 8 รูป HD · กล้องส่องพระ · แผนที่ร้าน · ไร้โฆษณา · Bundle 3 ชุด"
                      : `แพ็กเกจฟรี: ลงได้สูงสุด ${planLimits.maxActiveListings ?? 4} องค์ · ${planLimits.maxPhotosPerListing} รูป/องค์ · แสดง ${planLimits.listingDurationDays} วัน · สแกน AI ${planLimits.dailyAiScanLimit ?? 5} ครั้ง/วัน`
                  }
                >
                  <span
                    tabIndex={0}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap cursor-help ${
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
                </BadgeTooltip>

                <BadgeTooltip
                  tipTitle={`เชื่อมต่อบัญชี: ${providerLabel}`}
                  tip={
                    linked.lineConnected && linked.googleConnected
                      ? "เชื่อมต่อทั้ง LINE และ Google เรียบร้อยแล้ว สามารถเลือกเข้าสู่ระบบได้ทั้ง 2 ช่องทาง"
                      : linked.googleConnected || session.provider === "google"
                      ? "เข้าสู่ระบบด้วยบัญชี Google — สามารถเชื่อม LINE เพิ่มได้ในหน้าตั้งค่าข้อมูลผู้ขาย"
                      : linked.lineConnected || session.provider === "line"
                      ? "เข้าสู่ระบบด้วย LINE — สามารถเชื่อม Google เพิ่มได้ในหน้าตั้งค่าข้อมูลผู้ขาย"
                      : "เข้าสู่ระบบด้วยอีเมล — แนะนำเชื่อม LINE หรือ Google เพิ่มเพื่อความสะดวกและปลอดภัย"
                  }
                >
                  <span
                    tabIndex={0}
                    className="rounded-full bg-[#F3F3F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#555550] whitespace-nowrap cursor-help"
                  >
                    {providerLabel}
                  </span>
                </BadgeTooltip>

                {session.kycStatus === "verified" ? (
                  <BadgeTooltip
                    tipTitle="ยืนยันตัวตน (KYC) แล้ว"
                    tip="ร้านนี้ผ่านการยืนยันตัวตนแล้ว แสดงป้ายสีฟ้าเพิ่มความมั่นใจให้ผู้เช่าบูชา และระบบได้ลบรูปบัตรประชาชนออกทันทีหลังตรวจ"
                  >
                    <span
                      tabIndex={0}
                      className="inline-flex items-center gap-1 rounded-full bg-cerulean-soft px-2.5 py-0.5 text-[11px] font-semibold text-cerulean whitespace-nowrap cursor-help"
                    >
                      <BadgeCheck className="h-3 w-3" />
                      KYC แล้ว
                    </span>
                  </BadgeTooltip>
                ) : (
                  <BadgeTooltip
                    tipTitle={
                      session.kycStatus === "pending"
                        ? "คำขอ KYC อยู่ระหว่างตรวจสอบ"
                        : "ยังไม่ได้ยืนยันตัวตน (KYC)"
                    }
                    tip={
                      session.kycStatus === "pending"
                        ? "ทีมงานได้รับเอกสารแล้วและกำลังตรวจสอบ เมื่ออนุมัติแล้วรูปบัตรจะถูกลบออกจากระบบทันที"
                        : "ยืนยันตัวตนด้วยกล้องสดเพื่อรับป้ายสีฟ้า เพิ่มความน่าเชื่อถือให้ร้านและติดอันดับบนขึ้น (ลบรูปบัตรทันทีหลังตรวจ)"
                    }
                  >
                    <Link
                      href="/dashboard/kyc"
                      className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 transition whitespace-nowrap"
                    >
                      <ShieldAlert className="h-3 w-3" />
                      {session.kycStatus === "pending" ? "KYC รอตรวจ" : "ยังไม่ KYC · ยืนยันเลย"}
                    </Link>
                  </BadgeTooltip>
                )}
              </div>
              <p className="text-[13px] text-[#666662] truncate">
                {session.email || `ลิงก์ร้าน: /shop/${session.shopSlug || "my-shop"}`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href={`/shop/${session.shopSlug || "my-shop"}`}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#F3F3F0] px-4 text-[13.5px] font-semibold text-ink hover:bg-[#E7E7E2] transition whitespace-nowrap"
            >
              <ExternalLink className="h-4 w-4" />
              <span>ดูหน้าร้าน</span>
            </Link>
            {isAdmin ? (
              <Link
                href="/admin"
                className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-4.5 text-[13.5px] font-semibold text-white hover:bg-[#2C2C2A] transition shadow-xs whitespace-nowrap"
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>Admin Console</span>
              </Link>
            ) : null}
          </div>
        </div>

        {/* Row 2: Rich Slate-Teal Metrics Band (compact 2x2 grid on mobile, 4-col on desktop) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 bg-gradient-to-r from-[#16262F] via-[#1C313C] to-[#15242C] text-white">
          <div className="px-4 py-3.5 sm:px-6 sm:py-4.5 border-b border-r border-white/10 lg:border-b-0">
            <div className="text-[11.5px] sm:text-[12px] font-medium text-[#A9C2CE]">ประกาศทั้งหมดของคุณ</div>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
              <span className="text-xl sm:text-2xl font-bold tabular-nums text-white">{listingCount} องค์</span>
              <span className="text-[11.5px] sm:text-[12.5px] text-[#9BB4C0]">(เปิดเช่า {activeCount})</span>
            </div>
          </div>
          <div className="px-4 py-3.5 sm:px-6 sm:py-4.5 border-b border-white/10 lg:border-b-0 lg:border-r">
            <div className="text-[11.5px] sm:text-[12px] font-medium text-[#A9C2CE]">สถิติร้านค้าจริง</div>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
              <span className="text-xl sm:text-2xl font-bold tabular-nums text-white">
                {totalViews.toLocaleString("th-TH")}{" "}
                <span className="text-[11.5px] sm:text-[12px] font-medium text-[#9BB4C0]">วิว</span>
              </span>
              <span className="text-xl sm:text-2xl font-bold tabular-nums text-[#7BE0F5]">
                {totalContactClicks.toLocaleString("th-TH")}{" "}
                <span className="text-[11.5px] sm:text-[12px] font-medium text-[#9BB4C0]">กดติดต่อ</span>
              </span>
            </div>
          </div>
          <div className="px-4 py-3.5 sm:px-6 sm:py-4.5 border-r border-white/10">
            <div className="text-[11.5px] sm:text-[12px] font-medium text-[#A9C2CE]">สิทธิ์สแกนรู้จักพระวันนี้</div>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5">
              {planLimits.dailyAiScanLimit === null ? (
                <span className="text-xl sm:text-2xl font-bold text-[#9BF0B1]">ไม่จำกัด</span>
              ) : (
                <>
                  <span className="text-xl sm:text-2xl font-bold tabular-nums text-white">
                    {scanRemaining}/{planLimits.dailyAiScanLimit}
                  </span>
                  <span className="text-[11.5px] sm:text-[12.5px] text-[#9BB4C0]">ครั้งที่เหลือ</span>
                </>
              )}
            </div>
          </div>
          <div className="px-4 py-3.5 sm:px-6 sm:py-4.5">
            <div className="flex items-center justify-between gap-2 text-[11.5px] sm:text-[12px] font-medium text-[#A9C2CE]">
              <span className="truncate">แพ็กเกจร้านค้า</span>
              <Link
                href="/pricing"
                className={`inline-flex shrink-0 items-center gap-1 rounded-full h-7 -my-1 px-2.5 sm:px-3 text-[11px] sm:text-[11.5px] font-bold whitespace-nowrap active:scale-95 transition ${
                  planLimits.tier === "free"
                    ? "bg-gradient-to-r from-[#FFE08A] via-[#FFD27D] to-[#F5B942] text-[#1A1A18] shadow-[0_2px_10px_rgba(255,210,125,0.28)] hover:brightness-105"
                    : "bg-white/10 text-[#FFD27D] ring-1 ring-amber-300/40 hover:bg-white/20"
                }`}
              >
                <Crown className="h-3 w-3 shrink-0" />
                {planLimits.tier === "free" ? (
                  <span>อัปเกรด</span>
                ) : (
                  <>
                    <span className="sm:hidden">จัดการ</span>
                    <span className="hidden sm:inline">จัดการแพ็กเกจ</span>
                  </>
                )}
              </Link>
            </div>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
              <span className="text-lg sm:text-xl font-bold text-white">{planLimits.labelTh}</span>
              <span className="text-[11px] sm:text-[12px] text-[#9BB4C0]">
                {planLimits.maxPhotosPerListing} รูป · {planLimits.listingDurationDays} วัน
              </span>
            </div>
          </div>
        </div>

        {/* Row 3: Organized Seller Tools Strip (scrollable single row on mobile, wrapping cleanly on desktop) */}
        <div className="rounded-b-2xl bg-[#FAF9F7] px-4 py-3 sm:px-6 sm:py-3.5 border-t border-black/[0.05]">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap sm:overflow-visible">
            <span className="hidden sm:inline text-[12px] font-semibold text-[#787872] mr-1">เครื่องมือร้านค้า:</span>
            <Link
              href="/dashboard/bundles"
              className="inline-flex h-9 items-center gap-2 rounded-xl bg-white px-3.5 text-[13px] font-semibold text-ink ring-1 ring-black/[0.08] hover:ring-amber-400 hover:bg-amber-50/60 transition whitespace-nowrap"
            >
              <Layers className="h-4 w-4 text-amber-600" />
              <span>จัดชุดโปร (Bundle)</span>
            </Link>
            <Link
              href="/dashboard/shipping-label"
              className="inline-flex h-9 items-center gap-2 rounded-xl bg-white px-3.5 text-[13px] font-semibold text-ink ring-1 ring-black/[0.08] hover:ring-ink/30 hover:bg-[#F3F3F0] transition whitespace-nowrap"
            >
              <Printer className="h-4 w-4 text-[#444440]" />
              <span>พิมพ์ใบจ่าหน้า</span>
            </Link>
            {planLimits.canBulkImport ? (
              <Link
                href="/dashboard/bulk-import"
                className="inline-flex h-9 items-center gap-2 rounded-xl bg-white px-3.5 text-[13px] font-semibold text-ink ring-1 ring-black/[0.08] hover:ring-sage hover:bg-sage-soft/60 transition whitespace-nowrap"
              >
                <Upload className="h-4 w-4 text-sage-dark" />
                <span>ลงหลายองค์ (Bulk)</span>
              </Link>
            ) : null}
            <Link
              href="/scan"
              className="inline-flex h-9 items-center gap-2 rounded-xl bg-white px-3.5 text-[13px] font-semibold text-ink ring-1 ring-black/[0.08] hover:ring-cerulean/50 hover:bg-cerulean-soft/60 transition whitespace-nowrap"
            >
              <Camera className="h-4 w-4 text-cerulean" />
              <span>สแกนรู้จักพระ</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Mobile full-width Featured Pin CTA (between profile card & seller info) */}
      <Link
        href="/dashboard/boost"
        className="sm:hidden flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#16262F] via-[#1C313C] to-[#15242C] px-4 text-[14.5px] font-bold text-[#FFD27D] shadow-sm ring-1 ring-amber-300/35 active:scale-[0.99] transition"
      >
        <Star className="h-4.5 w-4.5 fill-[#FFD27D] shrink-0" />
        <span>ปักหมุดแนะนำสินค้า</span>
        <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[11px] font-semibold text-amber-200">
          เริ่มต้น ฿29
        </span>
      </Link>

      {/* 1. Seller Info Card (before My Listings) */}
      <section className="card-float p-4 sm:p-6 space-y-4 sm:space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-black/[0.06] pb-3.5">
          <div>
            <h2 className="text-[16px] font-bold text-ink">ข้อมูลผู้ขายและการตั้งค่าเริ่มต้น</h2>
            <p className="text-[12.5px] text-[#666662] mt-0.5 leading-relaxed">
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

        <div className="grid gap-3 sm:grid-cols-3 sm:gap-4 text-[14px]">
          {/* Card 1: Contact */}
          <div className="rounded-xl bg-[#FAF9F6] p-3.5 sm:p-4 ring-1 ring-black/[0.06] space-y-2.5">
            <div className="flex items-center gap-2 border-b border-black/[0.06] pb-2 text-[13px] font-bold text-cerulean">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-cerulean-soft">
                <Phone className="h-3.5 w-3.5" />
              </span>
              <span>ช่องทางติดต่อ</span>
            </div>
            <dl className="space-y-1.5 text-[13.5px] text-[#3B3B37]">
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-[#787872] shrink-0">เบอร์โทร</dt>
                <dd className="font-semibold text-ink tabular-nums text-right">
                  {profile.phonePublic ? formatThaiPhone(profile.phonePublic) : "ยังไม่ได้ระบุ"}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-[#787872] shrink-0">LINE ID</dt>
                <dd className="font-semibold text-ink text-right break-all">
                  {profile.lineIdPublic || "ยังไม่ได้ระบุ"}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-[#787872] shrink-0">จังหวัด</dt>
                <dd className="font-semibold text-ink text-right">{profile.province || "-"}</dd>
              </div>
            </dl>
          </div>

          {/* Card 2: Sender */}
          <div className="rounded-xl bg-[#FAF9F6] p-3.5 sm:p-4 ring-1 ring-black/[0.06] space-y-2.5">
            <div className="flex items-center gap-2 border-b border-black/[0.06] pb-2 text-[13px] font-bold text-sage-dark">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-sage-soft">
                <Truck className="h-3.5 w-3.5" />
              </span>
              <span>ผู้ส่ง (สำหรับจ่าหน้าซอง)</span>
            </div>
            <div className="space-y-1 text-[13.5px]">
              <div className="font-semibold text-ink">{profile.senderName || "ยังไม่ได้ระบุ"}</div>
              <p className="text-[13px] text-[#555550] leading-relaxed whitespace-pre-line">
                {profile.senderAddress || "ยังไม่ได้กรอกที่อยู่ผู้ส่ง (เก็บเป็นความลับ)"}
              </p>
            </div>
          </div>

          {/* Card 3: Default Guarantee */}
          <div className="rounded-xl bg-[#FAF9F6] p-3.5 sm:p-4 ring-1 ring-black/[0.06] space-y-2.5">
            <div className="flex items-center gap-2 border-b border-black/[0.06] pb-2 text-[13px] font-bold text-brand">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-brand-soft">
                <ShieldCheck className="h-3.5 w-3.5" />
              </span>
              <span>กฎการรับประกันเริ่มต้น</span>
            </div>
            <div className="space-y-1 text-[13.5px]">
              <p className="font-semibold text-ink leading-snug">{profile.defaultGuarantee}</p>
              <p className="text-[12px] text-[#787872]">
                ดึงไปเติมให้อัตโนมัติทุกครั้งที่กดลงประกาศ
              </p>
            </div>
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
      <DashboardListingsManager
        initialListings={myListings}
        initialBumpStatus={bumpStatus}
        seller={{
          displayName: profile.displayName,
          phone: profile.phonePublic,
          lineId: profile.lineIdPublic,
          province: profile.province,
          kycVerified: session.kycStatus === "verified",
        }}
      />
    </div>
  );
}
