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
    <div className="mx-auto max-w-[1320px] px-4 pt-5 pb-14 sm:px-6 space-y-6">
      {/* Header Banner */}
      <div className="card-float p-5 sm:p-7 flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-white via-white to-[#F2F8FA]">
        <div className="space-y-1.5 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-cerulean-soft px-3 py-1 text-[12px] font-semibold text-cerulean">
            <Layers className="h-3.5 w-3.5" />
            หมวดจัดชุดโปรโมชัน (Bundle)
          </span>
          <h1 className="text-2xl sm:text-[30px] font-bold tracking-tight text-ink">
            จัดชุดสุดคุ้ม · เช่ายกชุดราคาพิเศษ
          </h1>
          <p className="text-[14.5px] text-[#555550] leading-relaxed">
            รวมพระเครื่องที่ร้านค้าคัดจับคู่จัดเซตราคาโปรโมชัน เห็นราคาแยกแต่ละองค์เทียบกับราคายกชุดชัดเจน — คลิกดูรายละเอียดแต่ละองค์ก่อนตัดสินใจได้เลย
          </p>
        </div>

        <Link
          href="/dashboard/bundles"
          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-amber-600 px-4.5 text-[13.5px] font-semibold text-white shadow-sm hover:bg-amber-700 transition shrink-0"
        >
          <Crown className="h-4 w-4" />
          สร้างชุดโปรโมชัน (Pro)
        </Link>
      </div>

      <BundlesBrowser bundles={bundles} />

      <AdSlot slotId="catalog_bottom" label="ผู้สนับสนุน" />
    </div>
  );
}
