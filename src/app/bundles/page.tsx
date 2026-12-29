import type { Metadata } from "next";
import Link from "next/link";
import { Crown, Layers } from "lucide-react";
import { fetchActiveBundles } from "@/lib/supabase/bundles";
import { BundlesBrowser } from "@/components/BundlesBrowser";
import { AdSlot } from "@/components/AdSlot";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "จัดชุดสุดคุ้ม (Bundle) · เช่าพระเครื่องยกชุดราคาพิเศษ — SiamXO",
  description:
    "รวมโปรโมชันจัดชุดพระเครื่องและวัตถุมงคลราคาพิเศษจากร้านค้าบน SiamXO เปรียบเทียบราคาแยกซื้อกับราคาเหมาชุดได้ทันที",
};

export default async function BundlesCatalogPage() {
  const bundles = await fetchActiveBundles();

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-4 pb-14 sm:px-6 space-y-4">
      {/* Compact White Header Card — readable over pattern & keeps products above the fold */}
      <div className="card-float px-5 py-3.5 sm:px-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink inline-flex items-center gap-2">
            <Layers className="h-5 w-5 text-cerulean shrink-0" />
            <span>จัดชุดสุดคุ้ม</span>
          </h1>
          <p className="text-[13.5px] sm:text-[14px] text-[#666662]">
            เช่ายกชุดราคาพิเศษ · เทียบราคาแยกแต่ละองค์ชัดเจน
          </p>
        </div>

        <Link
          href="/dashboard/bundles"
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-amber-600 px-4 text-[13px] font-semibold text-white shadow-xs hover:bg-amber-700 transition shrink-0"
        >
          <Crown className="h-3.5 w-3.5" />
          สร้างชุดโปรโมชัน (Pro)
        </Link>
      </div>

      <BundlesBrowser bundles={bundles} />

      <AdSlot slotId="catalog_bottom" label="ผู้สนับสนุน" />
    </div>
  );
}
