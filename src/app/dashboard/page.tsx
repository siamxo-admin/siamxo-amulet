import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  Camera,
  Package,
  Plus,
  ShieldAlert,
  Store,
} from "lucide-react";
import { getCurrentSession } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { LogoutButton } from "@/components/LogoutButton";
import { DashboardProfileForm } from "@/components/DashboardProfileForm";
import type { SellerProfilePayload } from "@/app/api/profile/route";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }

  let listingCount = 0;
  let activeCount = 0;
  let initialProfile: SellerProfilePayload = {
    displayName: session.displayName,
    phonePublic: "",
    lineIdPublic: "",
    province: "กรุงเทพมหานคร",
    senderName: session.displayName,
    senderAddress: "",
    defaultGuarantee: "รับประกันแท้ 30 วัน",
  };

  const admin = createSupabaseAdminClient();
  if (admin && !session.userId.startsWith("line:")) {
    const { data: rows } = await admin
      .from("listings")
      .select("status")
      .eq("seller_id", session.userId);
    listingCount = rows?.length ?? 0;
    activeCount = rows?.filter((r) => r.status === "active").length ?? 0;

    const fullProfile = await admin
      .from("profiles")
      .select(
        "display_name, phone_public, line_id_public, province, sender_name, sender_address, default_guarantee"
      )
      .eq("id", session.userId)
      .maybeSingle();

    if (!fullProfile.error && fullProfile.data) {
      const d = fullProfile.data;
      initialProfile = {
        displayName: d.display_name || session.displayName,
        phonePublic: d.phone_public || "",
        lineIdPublic: d.line_id_public || "",
        province: d.province || "กรุงเทพมหานคร",
        senderName: d.sender_name || d.display_name || session.displayName,
        senderAddress: d.sender_address || "",
        defaultGuarantee: d.default_guarantee || "รับประกันแท้ 30 วัน",
      };
    } else {
      const baseProfile = await admin
        .from("profiles")
        .select("display_name, phone_public, line_id_public, province")
        .eq("id", session.userId)
        .maybeSingle();
      if (!baseProfile.error && baseProfile.data) {
        const d = baseProfile.data;
        initialProfile = {
          ...initialProfile,
          displayName: d.display_name || session.displayName,
          phonePublic: d.phone_public || "",
          lineIdPublic: d.line_id_public || "",
          province: d.province || "กรุงเทพมหานคร",
        };
      }
    }
  }

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-5 pb-14 sm:px-6 space-y-6">
      {/* Top Profile Header + Read-Only Summary Strip (clearly NOT clickable buttons) */}
      <div className="card-float overflow-hidden">
        <div className="flex flex-col gap-4 p-5 sm:p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            {session.avatarUrl ? (
              <img
                src={session.avatarUrl}
                alt={initialProfile.displayName}
                className="h-14 w-14 rounded-2xl object-cover ring-1 ring-black/[0.08]"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand text-xl font-bold text-white">
                {initialProfile.displayName.slice(0, 1)}
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-ink">
                  {initialProfile.displayName}
                </h1>
                <span className="rounded-full bg-[#F3F3F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#555550]">
                  {session.provider === "line" ? "LINE Login" : "Email"}
                </span>
                {session.kycStatus === "verified" ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-cerulean-soft px-2.5 py-0.5 text-[11px] font-semibold text-cerulean">
                    <BadgeCheck className="h-3 w-3" />
                    KYC แล้ว
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                    <ShieldAlert className="h-3 w-3" />
                    ยังไม่ KYC
                  </span>
                )}
              </div>
              <p className="text-[13px] text-[#666662] mt-0.5">
                {session.email || `ลิงก์ร้าน: /shop/${session.shopSlug || "my-shop"}`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/sell"
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-brand px-4 text-[13.5px] font-semibold text-white shadow-sm hover:bg-brand-dark transition"
            >
              <Plus className="h-4 w-4" />
              ลงประกาศใหม่
            </Link>
            <LogoutButton />
          </div>
        </div>

        {/* Recessed Read-Only Info Strip (clearly informational, no hover/shadow!) */}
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
            <div className="text-[12px] font-medium text-[#666662]">แพ็กเกจร้านค้า</div>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="text-lg font-bold text-ink">Free Member</span>
              <span className="text-[12px] text-[#787872]">4 รูป/องค์</span>
            </div>
          </div>
        </div>
      </div>

      {/* Distinct Clickable Action Buttons */}
      <section className="space-y-3">
        <h2 className="text-[14px] font-bold text-[#555550]">เมนูด่วน</h2>
        <div className="grid gap-3.5 sm:grid-cols-3">
          <Link
            href="/sell"
            className="group card-float card-float-hover p-4 sm:p-5 flex items-center justify-between gap-3 ring-1 ring-brand/15 hover:ring-brand/40"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand text-white shadow-sm">
                <Package className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[15px] font-bold text-ink group-hover:text-brand transition">
                  ลงขายพระเครื่อง
                </div>
                <p className="text-[12.5px] text-[#666662] truncate">
                  ลงฟรีพร้อมแต่งรูปและช่วยร่างคำบรรยาย
                </p>
              </div>
            </div>
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand group-hover:bg-brand group-hover:text-white transition">
              <ArrowRight className="h-4 w-4" />
            </span>
          </Link>

          <Link
            href="/scan"
            className="group card-float card-float-hover p-4 sm:p-5 flex items-center justify-between gap-3 ring-1 ring-cerulean/15 hover:ring-cerulean/40"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cerulean text-white shadow-sm">
                <Camera className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[15px] font-bold text-ink group-hover:text-cerulean transition">
                  สแกนรู้จักพระ
                </div>
                <p className="text-[12.5px] text-[#666662] truncate">
                  เช็กรุ่น วัด เนื้อ และรายการใกล้เคียง
                </p>
              </div>
            </div>
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cerulean-soft text-cerulean group-hover:bg-cerulean group-hover:text-white transition">
              <ArrowRight className="h-4 w-4" />
            </span>
          </Link>

          <Link
            href="/admin/seed"
            className="group card-float card-float-hover p-4 sm:p-5 flex items-center justify-between gap-3 ring-1 ring-sage-dark/15 hover:ring-sage-dark/40"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sage-dark text-white shadow-sm">
                <Store className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[15px] font-bold text-ink group-hover:text-sage-dark transition">
                  ลงทีละหลายองค์ &amp; สคริปต์
                </div>
                <p className="text-[12.5px] text-[#666662] truncate">
                  นำเข้ารูปเป็นชุด + สร้างสคริปต์คลิปสั้น
                </p>
              </div>
            </div>
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sage-soft text-sage-dark group-hover:bg-sage-dark group-hover:text-white transition">
              <ArrowRight className="h-4 w-4" />
            </span>
          </Link>
        </div>
      </section>

      {/* Editable Seller Profile & Shipping & Default Guarantee Form */}
      <DashboardProfileForm initialProfile={initialProfile} />
    </div>
  );
}
