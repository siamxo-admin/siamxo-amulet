import Link from "next/link";
import { ArrowRight, Camera } from "lucide-react";
import { getActiveVertical } from "@/config/verticals";
import { MOCK_KNOWLEDGE_ARTICLES } from "@/data/mock-knowledge";
import { MOCK_LISTINGS, getSellerById } from "@/data/mock-listings";
import { ListingCard } from "@/components/ListingCard";

export default function HomePage() {
  const vertical = getActiveVertical();
  const activeListings = MOCK_LISTINGS.filter((l) => l.status === "active");
  const featuredListings = activeListings.filter((l) => l.isFeatured).slice(0, 4);
  const featuredIds = new Set(featuredListings.map((l) => l.id));
  const latestListings = activeListings.filter((l) => !featuredIds.has(l.id)).slice(0, 8);
  const directoryEntities = vertical.entities.slice(0, 6);

  return (
    <div className="mx-auto w-full min-w-0 max-w-[1320px] px-4 pt-4 pb-10 sm:px-6 sm:pt-5 space-y-7">
      {/* Minimal editorial header strip — real listings start IMMEDIATELY above the fold! */}
      <section className="flex flex-col gap-3 border-b border-[#E5E5E0] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-md border border-sage-line bg-sage-soft px-2.5 py-0.5 text-[12px] font-semibold text-sage-dark">
            <span className="h-1.5 w-1.5 rounded-full bg-sage" />
            ลงขายฟรี · จัดหน้าสะอาดตา ส่องพระง่าย
          </div>
          <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-ink">
            ตลาดพระเครื่อง SiamXO
          </h1>
          <p className="text-[13.5px] sm:text-sm text-[#666662]">
            กรองละเอียดตามเนื้อพระ บัตรรับรอง และราคาปิดการขายจริง
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/scan"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-cerulean/35 bg-cerulean-soft px-3.5 text-[13px] font-semibold text-cerulean hover:bg-cerulean hover:text-white transition"
          >
            <Camera className="h-3.5 w-3.5" />
            อัปโหลดรูปเช็กรุ่นฟรี
          </Link>
          <Link
            href={vertical.routeBase}
            className="inline-flex h-9 items-center gap-1 rounded-lg bg-ink px-3.5 text-[13px] font-medium text-white hover:bg-[#2C2C2A] transition"
          >
            ดูทั้งหมด
          </Link>
        </div>
      </section>

      {/* Mobile horizontal category quick-links (desktop already has clean sub-nav bar!) */}
      <div className="md:hidden -mt-3 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {vertical.entities.slice(0, 8).map((entity) => (
          <Link
            key={entity.slug}
            href={`${vertical.routeBase}/${entity.slug}`}
            className="shrink-0 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-3 py-1.5 text-xs font-medium text-[#444440] whitespace-nowrap"
          >
            {entity.nameTh}
          </Link>
        ))}
      </div>

      {/* Featured Active Listings — visible immediately on first screen */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-semibold text-[#141413]">พระเด่นแนะนำ</h2>
          <Link
            href={vertical.routeBase}
            className="text-[13px] font-semibold text-cerulean hover:text-cerulean-dark inline-flex items-center gap-1"
          >
            ดูทั้งหมด
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-x-3.5 gap-y-6 sm:grid-cols-4 sm:gap-x-5">
          {featuredListings.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              seller={getSellerById(listing.sellerId)}
            />
          ))}
        </div>
      </section>

      {/* Latest Active Listings */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-semibold text-[#141413]">ลงประกาศล่าสุด</h2>
          <Link
            href={vertical.routeBase}
            className="text-[13px] font-semibold text-cerulean hover:text-cerulean-dark inline-flex items-center gap-1"
          >
            กรองละเอียด
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-x-3.5 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 sm:gap-x-5">
          {latestListings.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              seller={getSellerById(listing.sellerId)}
            />
          ))}
        </div>
      </section>

      {/* Clean Category Directory Table (no arbitrary site-set median price!) */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#141413]">หมวดพระยอดนิยม</h2>
            <p className="text-[12.5px] text-[#666662]">
              เลือกดูรายการเปิดเช่าจริงแยกตามสายพระ กรองเทียบได้ตามสภาพ เนื้อ กรอบ และบัตรรับรอง
            </p>
          </div>
          <Link
            href={vertical.routeBase}
            className="shrink-0 text-[13px] font-semibold text-cerulean hover:text-cerulean-dark"
          >
            ทั้งหมด →
          </Link>
        </div>

        <div className="overflow-x-auto rounded-lg border border-cerulean-line">
          <table className="w-full text-left text-[13.5px]">
            <thead className="border-b border-cerulean-line bg-cerulean-soft/75 text-[12px] font-semibold text-cerulean-dark">
              <tr>
                <th className="px-4 py-3">หมวด / พระเกจิ</th>
                <th className="px-4 py-3">สายภาค</th>
                <th className="px-4 py-3 hidden sm:table-cell">รุ่น/คำค้นที่เกี่ยวข้อง</th>
                <th className="px-4 py-3 text-right">จำนวนรายการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F0EC] bg-white">
              {directoryEntities.map((entity) => (
                <tr key={entity.slug} className="hover:bg-cerulean-soft/35 transition">
                  <td className="px-4 py-3 font-medium text-ink">
                    <Link
                      href={`${vertical.routeBase}/${entity.slug}`}
                      className="hover:text-cerulean hover:underline"
                    >
                      {entity.nameTh}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-[#666662]">{entity.region ?? "-"}</td>
                  <td className="px-4 py-3 text-[#666662] hidden sm:table-cell truncate max-w-xs">
                    {entity.aliases.slice(0, 3).join(" · ")}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums font-semibold text-sage-dark">
                    {entity.listingCount} องค์
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Calm Editorial Divider List (Knowledge Hub) */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-semibold text-[#141413]">บทความและคู่มือ</h2>
          <Link
            href="/knowledge"
            className="text-[13px] font-semibold text-cerulean hover:text-cerulean-dark inline-flex items-center gap-1"
          >
            ทั้งหมด
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="divide-y divide-[#E5E5E0] border-t border-b border-[#E5E5E0]">
          {MOCK_KNOWLEDGE_ARTICLES.map((article) => (
            <Link
              key={article.slug}
              href={`/knowledge/${article.slug}`}
              className="group flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 py-4 transition hover:bg-[#FAFAFA] sm:px-2"
            >
              <div className="min-w-0">
                <h3 className="text-[15px] font-medium text-[#141413] group-hover:text-[#D4472C] transition">
                  {article.title}
                </h3>
                <p className="mt-0.5 text-[13px] text-[#666662] line-clamp-1">
                  {article.excerpt}
                </p>
              </div>
              <span className="shrink-0 text-[12px] text-[#888882]">
                อ่าน {article.readTimeMinutes} นาที · {article.publishedAt}
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
