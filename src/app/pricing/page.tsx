import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { isAdminSession } from "@/lib/auth/admin";
import { getCurrentSession } from "@/lib/auth/session";
import { loadSellerProfile } from "@/lib/auth/profile-server";
import { BIRTH_MATCH_FEATURE_ENABLED, getPlanLimits } from "@/lib/plans";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { PricingCheckoutClient } from "@/components/PricingCheckoutClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "แพ็กเกจและราคา (Free / Pro / Premium / Premium+) — SiamXO",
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
    <div className="mx-auto max-w-[1320px] px-4 pt-6 pb-16 sm:px-6 space-y-8">
      <div className="mx-auto max-w-2xl text-center space-y-2.5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-cerulean-soft px-3.5 py-1 text-[12.5px] font-semibold text-cerulean">
          <Sparkles className="h-3.5 w-3.5" />
          ค่าคอมมิชชั่น 0% ทุกแพ็กเกจ · ติดต่อซื้อขายตรง
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-ink">
          แพ็กเกจและราคาเปิดร้านบน SiamXO
        </h1>
        <p className="text-[15px] text-[#555550] leading-relaxed">
          {BIRTH_MATCH_FEATURE_ENABLED
            ? "เริ่มต้นลงขายได้ฟรี (โปรเปิดตัวสูงสุด 15 องค์) หรือปลดล็อกกล้องส่องพระ HD, จัดชุดโปรโมชัน (Bundle), แผนที่ร้าน และระบบแนะนำพระตามวันเกิดในราคาสบายกระเป๋า"
            : "เริ่มต้นลงขายได้ฟรี (โปรเปิดตัวสูงสุด 15 องค์) หรือปลดล็อกกล้องส่องพระ HD, จัดชุดโปรโมชัน (Bundle), แผนที่ Google Maps และหน้าร้านไร้โฆษณาในราคาสบายกระเป๋า"}
        </p>
      </div>

      <PricingCheckoutClient
        isLoggedIn={Boolean(session)}
        currentTier={currentTier}
        planExpiresAt={planExpiresAt}
        initialSubmissions={initialSubmissions}
      />
    </div>
  );
}
