import type { Metadata } from "next";
import Link from "next/link";
import { Wrench } from "lucide-react";
import { fetchServiceShops } from "@/lib/supabase/services";
import { ServicesBrowserClient } from "@/components/ServicesBrowserClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "ไดเรกทอรีบริการวงการพระ & ช่างเลี่ยมกรอบ 77 จังหวัด",
  description:
    "รวมช่างเลี่ยมกรอบพลาสติกกันน้ำ เลี่ยมทอง ช่างซ่อมพระ สตูดิโอถ่ายรูปพระ และบริการออกบัตรรับรองพระแท้ครบ 77 จังหวัดทั่วไทย",
  alternates: { canonical: "/services" },
};

export default async function ServicesPage({
  searchParams,
}: {
  searchParams: Promise<{ province?: string; category?: string }>;
}) {
  const sp = await searchParams;
  const initialShops = await fetchServiceShops({
    province: sp.province || undefined,
    category: sp.category || undefined,
  });

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-4 pb-14 sm:px-6 space-y-4">
      <div className="card-float px-5 py-3.5 sm:px-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink inline-flex items-center gap-2">
            <Wrench className="h-5 w-5 text-cerulean shrink-0" />
            <span>งานช่าง &amp; บริการดูแลพระเครื่อง</span>
          </h1>
          <p className="text-[13.5px] sm:text-[14px] text-[#555550]">
            เลี่ยมกันน้ำ · เลี่ยมทอง/เงิน · ซ่อมพระ · ถ่ายรูป · เดินบัตร (77 จังหวัด)
          </p>
        </div>
        <Link
          href="/dashboard/settings"
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-brand px-4 text-[13px] font-semibold text-white hover:bg-brand-dark transition"
        >
          + ลงร้านช่างฟรี (4 รูปผลงาน)
        </Link>
      </div>

      <ServicesBrowserClient
        initialShops={initialShops}
        initialProvince={sp.province || ""}
        initialCategory={sp.category || ""}
      />
    </div>
  );
}
