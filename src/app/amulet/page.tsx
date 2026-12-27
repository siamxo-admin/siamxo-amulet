import type { Metadata } from "next";
import { getActiveVertical } from "@/config/verticals";
import { fetchListingsWithFallback } from "@/lib/supabase/data";
import { MarketplaceBrowser } from "@/components/MarketplaceBrowser";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "ตลาดพระเครื่องออนไลน์ กรองละเอียดตามเนื้อพระ บัตรรับรอง ราคา",
  description:
    "รวมพระเครื่องยอดนิยม กรองได้ทั้งชื่อเกจิ เนื้อพระ กรอบ/เลี่ยม สถาบันออกบัตรรับรอง ช่วงราคา จังหวัด และป้าย KYC พร้อมคลังราคาปิดการขาย",
  alternates: {
    canonical: "/amulet",
  },
};

export default async function AmuletMarketPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; province?: string; includeSold?: string }>;
}) {
  const params = await searchParams;
  const vertical = getActiveVertical();
  const { listings, sellers } = await fetchListingsWithFallback();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "หน้าแรก", item: "https://siamxo.com/" },
      { "@type": "ListItem", position: 2, name: `ตลาด${vertical.nameTh}`, item: "https://siamxo.com/amulet" },
    ],
  };

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-4 pb-10 sm:px-6 sm:pt-5">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="mb-5 space-y-1">
        <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-ink">
          ตลาด{vertical.nameTh} SiamXO
        </h1>
        <p className="text-[14px] text-[#555550]">
          จัดหน้าสะอาดตา · ค่าเริ่มต้นซ่อนพระที่ขายแล้วให้อัตโนมัติ (เปิดดู Sold Archive เพื่อเช็กราคาได้)
        </p>
      </div>

      <MarketplaceBrowser
        vertical={vertical}
        listings={listings}
        sellers={sellers}
        initialQuery={params.q ?? ""}
        initialProvince={params.province ?? ""}
        initialIncludeSold={params.includeSold === "1"}
      />
    </div>
  );
}
