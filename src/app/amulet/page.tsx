import type { Metadata } from "next";
import { getActiveVertical } from "@/config/verticals";
import { MOCK_LISTINGS, MOCK_SELLERS } from "@/data/mock-listings";
import { MarketplaceBrowser } from "@/components/MarketplaceBrowser";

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
      <div className="mb-4 border-b border-[#E5E5E0] pb-3.5">
        <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[#141413]">
          ตลาด{vertical.nameTh} SiamXO
        </h1>
        <p className="mt-1 text-[13.5px] text-[#666662]">
          ไม่มีโฆษณาแบนเนอร์ · ค่าเริ่มต้นซ่อนพระที่ขายแล้วให้อัตโนมัติ (เปิดดู Sold Archive เพื่อเช็กราคาได้)
        </p>
      </div>

      <MarketplaceBrowser
        vertical={vertical}
        listings={MOCK_LISTINGS}
        sellers={MOCK_SELLERS}
        initialQuery={params.q ?? ""}
        initialProvince={params.province ?? ""}
        initialIncludeSold={params.includeSold === "1"}
      />
    </div>
  );
}
