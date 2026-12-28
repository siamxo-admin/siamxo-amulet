import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Check, Crown, Settings } from "lucide-react";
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

      {/* Membership Plan & Pro Benefits Summary */}
      <section className="card-float p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-bold text-ink flex items-center gap-2">
              <Crown className="h-4.5 w-4.5 text-amber-600" />
              แพ็กเกจสมาชิกของคุณ:{" "}
              <span
                className={
                  planLimits.tier === "free" ? "text-[#555550]" : "text-amber-700"
                }
              >
                {planLimits.tier === "pro"
                  ? "Pro Shop (รายเดือน)"
                  : planLimits.tier === "admin"
                  ? "Admin (สิทธิ์ครบทุกฟีเจอร์)"
                  : "สมาชิกฟรี (Free)"}
              </span>
            </h2>
            <p className="mt-0.5 text-[13px] text-[#666662]">
              {planLimits.canCreateBundle
                ? "บัญชีของคุณเปิดใช้งานสิทธิ์ Pro ครบทุกฟีเจอร์แล้ว รวมถึงการลงขายแบบชุด (Bundle)"
                : "อัปเกรดเป็น Pro Shop รายเดือน เพื่อปลดล็อกฟีเจอร์สำหรับร้านค้าและนักสะสมมืออาชีพ"}
            </p>
          </div>
          {!planLimits.canCreateBundle ? (
            <a
              href="https://line.me/R/ti/p/@siamxo"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-amber-600 px-4 text-[13px] font-semibold text-white hover:bg-amber-700 transition"
            >
              <Crown className="h-3.5 w-3.5" />
              ติดต่อสมัคร Pro รายเดือน (LINE @siamxo)
            </a>
          ) : null}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-[13px]">
          {[
            {
              title: "จัดชุดโปรโมชัน (Bundle)",
              desc: "จับคู่พระหลายองค์ขายราคาโปร แสดงหมวดชุดสุดคุ้มและแนะนำอัตโนมัติในหน้าสินค้าแต่ละองค์",
              unlocked: planLimits.canCreateBundle,
            },
            {
              title: "อัปโหลดสูงสุด 8 รูป/ประกาศ",
              desc: "ลงรูปได้ครบทั้งหน้า–หลัง ขอบตัด โค้ด กล่อง และบัตรรับรอง",
              unlocked: planLimits.maxPhotosPerListing >= 8,
            },
            {
              title: "นำเข้าประกาศหลายองค์พร้อมกัน",
              desc: "เหมาะสำหรับร้านที่มีพระจำนวนมาก ต้องการลงขายเร็ว",
              unlocked: planLimits.canBulkImport,
            },
            {
              title: "หน้าโปรไฟล์ร้านไร้โฆษณา",
              desc: "ให้ลูกค้าโฟกัสพระในร้านของคุณเต็มที่โดยไม่มีแบนเนอร์รบกวน",
              unlocked: planLimits.hideAds,
            },
          ].map((perk) => (
            <div
              key={perk.title}
              className={`rounded-xl p-3.5 ring-1 space-y-1 ${
                perk.unlocked
                  ? "bg-amber-50/50 ring-amber-200/80"
                  : "bg-[#F7F7F5] ring-black/[0.06]"
              }`}
            >
              <div className="flex items-center justify-between gap-2 font-semibold text-ink">
                <span>{perk.title}</span>
                {perk.unlocked ? (
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-600 text-white">
                    <Check className="h-3 w-3" />
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                    Pro
                  </span>
                )}
              </div>
              <p className="text-[12px] text-[#666662] leading-relaxed">{perk.desc}</p>
            </div>
          ))}
        </div>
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
    </div>
  );
}
