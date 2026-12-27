import Link from "next/link";
import { redirect } from "next/navigation";
import {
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

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }

  let listingCount = 0;
  let activeCount = 0;
  const admin = createSupabaseAdminClient();
  if (admin && !session.userId.startsWith("line:")) {
    const { data: rows } = await admin
      .from("listings")
      .select("status")
      .eq("seller_id", session.userId);
    listingCount = rows?.length ?? 0;
    activeCount = rows?.filter((r) => r.status === "active").length ?? 0;
  }

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-5 pb-12 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[#E5E5E0] pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          {session.avatarUrl ? (
            <img
              src={session.avatarUrl}
              alt={session.displayName}
              className="h-12 w-12 rounded-xl object-cover border border-[#E5E5E0]"
            />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#D4472C] text-lg font-bold text-white">
              {session.displayName.slice(0, 1)}
            </div>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold text-[#141413]">
                {session.displayName}
              </h1>
              <span className="rounded bg-[#F7F7F5] border border-[#E5E5E0] px-2 py-0.5 text-[11px] font-medium text-[#555550]">
                {session.provider === "line" ? "LINE Login" : "Email"}
              </span>
              {session.kycStatus === "verified" ? (
                <span className="inline-flex items-center gap-1 rounded bg-cerulean-soft border border-cerulean-line px-2 py-0.5 text-[11px] font-medium text-cerulean">
                  <BadgeCheck className="h-3 w-3" />
                  KYC แล้ว
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                  <ShieldAlert className="h-3 w-3" />
                  ยังไม่ KYC
                </span>
              )}
            </div>
            <p className="text-xs text-[#666662] mt-0.5">
              {session.email || `ลิงก์ร้าน: /shop/${session.shopSlug || "my-shop"}`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/sell"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#D4472C] px-3.5 text-[13px] font-semibold text-white hover:bg-[#B63920] transition"
          >
            <Plus className="h-3.5 w-3.5" />
            ลงประกาศใหม่
          </Link>
          <LogoutButton />
        </div>
      </div>

      {/* Quick stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#E5E5E0] bg-white p-5">
          <div className="text-xs text-[#666662]">ประกาศทั้งหมด</div>
          <div className="mt-1 text-2xl font-semibold tabular-nums text-[#141413]">
            {listingCount} องค์
          </div>
          <div className="mt-1 text-xs text-[#888882]">เปิดเช่าอยู่ {activeCount} องค์</div>
        </div>
        <div className="rounded-xl border border-[#E5E5E0] bg-white p-5">
          <div className="text-xs text-[#666662]">โควต้า AI สแกนวันนี้</div>
          <div className="mt-1 text-2xl font-semibold text-[#141413]">ไม่จำกัด*</div>
          <div className="mt-1 text-xs text-[#888882]">สำหรับสมาชิกที่ล็อกอินแล้ว</div>
        </div>
        <div className="rounded-xl border border-[#E5E5E0] bg-white p-5">
          <div className="text-xs text-[#666662]">รหัสสต็อก / แพ็กเกจร้าน</div>
          <div className="mt-1 text-base font-semibold text-[#141413]">Free Member</div>
          <div className="mt-1 text-xs text-[#888882]">Pro Shop (เร็วๆ นี้: สต็อกกล่อง + ใบปะหน้า 100×150)</div>
        </div>
      </div>

      {/* Quick shortcuts */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Link
          href="/sell"
          className="rounded-xl border border-[#E5E5E0] bg-white p-4 hover:border-[#141413] transition flex items-start gap-3"
        >
          <Package className="h-5 w-5 text-[#D4472C] shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-semibold text-[#141413]">ลงขายพระเครื่องด้วย AI</div>
            <p className="text-xs text-[#666662] mt-0.5">ถ่ายรูปให้ AI ช่วยกรอกรายละเอียดอัตโนมัติ</p>
          </div>
        </Link>
        <Link
          href="/scan"
          className="rounded-xl border border-[#E5E5E0] bg-white p-4 hover:border-[#141413] transition flex items-start gap-3"
        >
          <Camera className="h-5 w-5 text-[#141413] shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-semibold text-[#141413]">สแกนรู้จักพระ</div>
            <p className="text-xs text-[#666662] mt-0.5">เช็กรุ่น วัด ปี เนื้อ และสินค้าใกล้เคียง</p>
          </div>
        </Link>
        <Link
          href="/admin/seed"
          className="rounded-xl border border-[#E5E5E0] bg-white p-4 hover:border-[#141413] transition flex items-start gap-3"
        >
          <Store className="h-5 w-5 text-[#141413] shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-semibold text-[#141413]">Bulk Import & สคริปต์คลิป</div>
            <p className="text-xs text-[#666662] mt-0.5">นำเข้ารูปหลายองค์ + เจนสคริปต์ TikTok</p>
          </div>
        </Link>
      </div>
    </div>
  );
}
