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
    <div className="mx-auto max-w-[1320px] px-4 pt-4 pb-10 sm:px-6 space-y-4">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="card-float px-5 py-3 sm:px-6 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink">
          ตลาด{vertical.nameTh}
        </h1>
        <p className="text-[13.5px] sm:text-[14px] text-[#666662]">
          กรองละเอียดตามเนื้อพระ บัตรรับรอง กรอบ/เลี่ยม ช่วงราคา และป้าย KYC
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
