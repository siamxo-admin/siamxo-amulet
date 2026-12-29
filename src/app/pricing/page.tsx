import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Sparkles, Star } from "lucide-react";
import { isAdminSession } from "@/lib/auth/admin";
import { getCurrentSession } from "@/lib/auth/session";
import { loadSellerProfile } from "@/lib/auth/profile-server";
import { BOOST_PACKS } from "@/lib/boost-packs";
import { formatThb } from "@/lib/format";
import { BIRTH_MATCH_FEATURE_ENABLED, getPlanLimits } from "@/lib/plans";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { PricingCheckoutClient } from "@/components/PricingCheckoutClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "แพ็กเกจและราคา (Free / Pro / Premium / Premium+)",
  description: BIRTH_MATCH_FEATURE_ENABLED
    ? "เปรียบเทียบแพ็กเกจเปิดร้านพระเครื่องบน SiamXO เริ่มต้นฟรี หรืออัปเกรด Pro ฿199 (50 องค์), Premium ฿299 (200 องค์) และ Premium+ ฿499 (500 องค์) พร้อมกล้องส่องพระ HD และระบบแนะนำตามวันเกิด"
    : "เปรียบเทียบแพ็กเกจเปิดร้านพระเครื่องบน SiamXO เริ่มต้นฟรี หรืออัปเกรด Pro ฿199 (50 องค์), Premium ฿299 (200 องค์) และ Premium+ ฿499 (500 องค์) พร้อมกล้องส่องพระ HD, จัดชุด Bundle และแผนที่ร้าน",
};

export default async function PricingPage() {
  const session = await getCurrentSession();
  let currentTier: "free" | "pro" | "premium" | "premium_plus" | "admin" = "free";
  let planExpiresAt: string | null = null;
  let initialSubmissions: {
    id: string;
    targetPlan: string;
    billingCycle: string;
    amountThb: number;
    status: string;
    adminNote: string | null;
    createdAt: string;
  }[] = [];

  if (session) {
    const { profile } = await loadSellerProfile(session);
    const limits = getPlanLimits(profile.planTier, isAdminSession(session));
    currentTier = limits.tier;
    planExpiresAt = profile.planExpiresAt ?? null;

    const admin = createSupabaseAdminClient();
    if (
      admin &&
      !session.userId.startsWith("line:") &&
      !session.userId.startsWith("google:")
    ) {
      const { data } = await admin
        .from("subscription_payments")
        .select("id, target_plan, billing_cycle, amount_thb, status, admin_note, created_at")
        .eq("profile_id", session.userId)
        .order("created_at", { ascending: false })
        .limit(10);
      if (data) {
        initialSubmissions = data.map((r) => ({
          id: String(r.id),
          targetPlan: String(r.target_plan),
          billingCycle: String(r.billing_cycle),
          amountThb: Number(r.amount_thb),
          status: String(r.status),
          adminNote: r.admin_note ? String(r.admin_note) : null,
          createdAt: String(r.created_at),
        }));
      }
    }
  }

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-4 pb-16 sm:px-6 space-y-5">
      <PricingCheckoutClient
        isLoggedIn={Boolean(session)}
        currentTier={currentTier}
        planExpiresAt={planExpiresAt}
        initialSubmissions={initialSubmissions}
        headerTitle="แพ็กเกจและราคาเปิดร้านบน SiamXO"
        headerSubtitle={
          BIRTH_MATCH_FEATURE_ENABLED
            ? "ค่าคอมมิชชั่น 0% ทุกแพ็กเกจ · เริ่มฟรีสูงสุด 15 องค์ หรือปลดล็อกกล้องส่องพระ HD, Bundle และแนะนำตามวันเกิด"
            : "ค่าคอมมิชชั่น 0% ทุกแพ็กเกจ · เริ่มฟรีสูงสุด 15 องค์ หรือปลดล็อกกล้องส่องพระ HD, Bundle, Google Maps และไร้โฆษณา"
        }
      />

      {/* Pay-as-you-go Featured Pin / Boost Section */}
      <section className="card-float p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-black/[0.06] pb-3.5">
          <div className="space-y-0.5">
            <h2 className="text-[17px] sm:text-[18px] font-bold text-ink flex items-center gap-2">
              <Star className="h-5 w-5 text-sage-dark fill-sage-dark shrink-0" />
              <span>บริการเสริมรายครั้ง: ปักหมุดแนะนำ &amp; โปรโมตพระ</span>
            </h2>
            <p className="text-[13px] text-[#666662]">
              ไม่ต้องสมัครแพ็กเกจรายเดือนก็ซื้อแยกได้ — ให้พระองค์เด่นขึ้นแถบ &ldquo;พระเด่นแนะนำ&rdquo; หน้าแรกและด้านบนหมวดหมู่ (สแกน PromptPay)
            </p>
          </div>
          <Link
            href={session ? "/dashboard/boost" : "/login?next=%2Fdashboard%2Fboost"}
            className="inline-flex h-10 sm:h-9 w-full sm:w-auto shrink-0 items-center justify-center gap-1.5 rounded-full bg-sage-dark px-4 text-[13px] font-semibold text-white hover:brightness-105 transition whitespace-nowrap"
          >
            <span>เลือกพระเพื่อปักหมุดแนะนำ</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {BOOST_PACKS.map((p) => (
            <Link
              key={p.key}
              href={session ? "/dashboard/boost" : "/login?next=%2Fdashboard%2Fboost"}
              className="group rounded-2xl bg-[#FAF9F6] p-4 ring-1 ring-black/[0.07] hover:ring-sage-dark hover:bg-sage-soft/40 transition flex flex-col justify-between gap-2"
            >
              <div className="space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[14px] font-bold text-ink inline-flex items-center gap-1.5 leading-snug">
                    {p.featuredDays > 0 ? (
                      <Star className="h-3.5 w-3.5 text-sage-dark fill-sage-dark shrink-0" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5 text-cerulean shrink-0" />
                    )}
                    {p.labelTh}
                  </span>
                  {p.badge ? (
                    <span className="shrink-0 rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-white">
                      {p.badge}
                    </span>
                  ) : null}
                </div>
                <p className="text-[12px] text-[#666662] leading-snug">{p.description}</p>
              </div>
              <div className="pt-1 flex items-baseline justify-between">
                <span className="text-xl font-extrabold text-brand tabular-nums">
                  {formatThb(p.priceThb)}
                </span>
                <span className="text-[12px] font-semibold text-cerulean group-hover:underline">
                  สั่งซื้อ →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
