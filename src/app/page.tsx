import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Camera,
  Coins,
  Gem,
  Layers,
  ShieldCheck,
  Sparkles,
  Tag,
} from "lucide-react";
import { getActiveVertical } from "@/config/verticals";
import { MOCK_KNOWLEDGE_ARTICLES } from "@/data/mock-knowledge";
import { fetchListingsWithFallback } from "@/lib/supabase/data";
import { ListingCard } from "@/components/ListingCard";
import { AmuletVisual } from "@/components/AmuletVisual";

export const dynamic = "force-dynamic";

const CATEGORY_ICON_COLORS = [
  "text-brand",
  "text-cerulean",
  "text-sage-dark",
  "text-ink",
];

const CATEGORY_TINTS = [
  "bg-[#EEF6F8]",
  "bg-[#FDF3F0]",
  "bg-[#F1F7F2]",
  "bg-[#F4F2EE]",
  "bg-[#EEF3F6]",
  "bg-[#F6F2EC]",
];

export default async function HomePage() {
  const vertical = getActiveVertical();
  const { listings, sellers } = await fetchListingsWithFallback();
  const sellerMap = new Map(sellers.map((s) => [s.id, s]));
  const getSeller = (id: string) => sellerMap.get(id) ?? sellers[0];

  const activeListings = listings.filter((l) => l.status === "active");
  const featuredListings = activeListings.filter((l) => l.isFeatured).slice(0, 4);
  const featuredIds = new Set(featuredListings.map((l) => l.id));
  const latestListings = activeListings.filter((l) => !featuredIds.has(l.id)).slice(0, 8);

  const sidebarEntities = vertical.entities.slice(0, 11);
  const popularCards = vertical.entities.slice(0, 6);

  // Pick sample visual items for bento & category cards (real images when DB connected!)
  const heroPrimary = featuredListings[0] ?? activeListings[0];
  const heroSecondary = featuredListings[1] ?? activeListings[1];

  return (
    <div className="mx-auto w-full min-w-0 max-w-[1320px] px-4 pt-5 pb-12 sm:px-6 space-y-8">
      {/* SHOPIO-STYLE TOP SECTION: Vertical Category Sidebar + Bento Showcase */}
      <section className="grid gap-5 lg:grid-cols-[232px_minmax(0,1fr)] lg:items-stretch">
        {/* Left Vertical Category Sidebar (Desktop) */}
        <aside className="hidden lg:flex card-float flex-col p-3">
          <div className="flex items-center justify-between px-2.5 pb-2.5 pt-1">
            <h2 className="text-[14px] font-bold text-ink">หมวดพระเครื่อง</h2>
            <Link
              href={vertical.routeBase}
              className="text-[12px] font-medium text-cerulean hover:underline"
            >
              ทั้งหมด
            </Link>
          </div>
          <nav className="flex flex-1 flex-col gap-0.5 text-[13.5px]">
            {sidebarEntities.map((entity, idx) => {
              const Icon =
                idx % 3 === 0 ? Coins : idx % 3 === 1 ? Layers : Gem;
              return (
                <Link
                  key={entity.slug}
                  href={`${vertical.routeBase}/${entity.slug}`}
                  className="group flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[#3B3B37] hover:bg-cerulean-soft/75 hover:text-cerulean transition"
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 opacity-75 group-hover:opacity-100 ${
                      CATEGORY_ICON_COLORS[idx % CATEGORY_ICON_COLORS.length]
                    }`}
                  />
                  <span className="truncate flex-1">{entity.nameTh}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Right Bento Grid: 1 Large Hero Card + 2 Stacked Action Cards */}
        <div className="grid gap-4 md:grid-cols-[1.55fr_1fr]">
          {/* Large Primary Bento Card — AI Amulet Scan */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#EEF6F8] via-[#F7FBFC] to-[#E5F1F4] p-6 sm:p-8 flex flex-col justify-between min-h-[290px] sm:min-h-[340px] shadow-[0_1px_2px_rgba(23,23,21,0.04)]">
            <div className="relative z-10 max-w-md space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[12px] font-semibold text-cerulean shadow-sm">
                <Sparkles className="h-3.5 w-3.5" />
                เครื่องมือ AI ฟรี · ไม่เสียค่าใช้จ่าย
              </span>
              <h1 className="text-[28px] sm:text-[36px] font-bold tracking-tight text-ink leading-[1.18]">
                ส่อง–เช่าพระเครื่อง
                <br />
                จัดหน้าสะอาดตา
              </h1>
              <p className="text-[14.5px] sm:text-[15px] text-[#4B4B47] leading-relaxed">
                อัปโหลดรูปหน้า–หลังให้ AI ช่วยดูชื่อรุ่น วัด เนื้อ และโค้ดเบื้องต้น แล้วเทียบกับรายการจริงในตลาด
              </p>
            </div>

            <div className="relative z-10 mt-6 flex flex-wrap items-center gap-2.5">
              <Link
                href="/scan"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-5 text-[14.5px] font-semibold text-white shadow-sm hover:bg-brand-dark transition"
              >
                <Camera className="h-4 w-4" />
                สแกนรูปเช็กรุ่นฟรี
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href={vertical.routeBase}
                className="inline-flex h-11 items-center gap-1.5 rounded-full bg-white px-5 text-[14px] font-semibold text-ink shadow-sm hover:bg-[#F5F5F3] transition"
              >
                เข้าตลาดพระ
              </Link>
            </div>

            {/* Subtle specimen preview artwork on desktop */}
            {heroPrimary ? (
              <div className="pointer-events-none hidden sm:block absolute -right-4 bottom-4 w-[190px] md:w-[210px] rotate-3 overflow-hidden rounded-2xl bg-white p-2 shadow-[0_18px_40px_rgba(7,113,135,0.16)]">
                <div className="overflow-hidden rounded-xl">
                  <AmuletVisual media={heroPrimary.media[0]} aspectClass="aspect-[4/5]" compact hideText />
                </div>
              </div>
            ) : null}
          </div>

          {/* Right Stacked 2 Cards */}
          <div className="grid gap-4 grid-rows-2">
            {/* Top Right Card — Sell Free */}
            <Link
              href="/sell"
              className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#FDF3F0] to-[#FAE9E4] p-5 sm:p-6 flex items-center justify-between gap-4 shadow-[0_1px_2px_rgba(23,23,21,0.04)] hover:shadow-[0_10px_24px_rgba(212,71,44,0.10)] transition"
            >
              <div className="space-y-1.5 max-w-[65%]">
                <span className="inline-block rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                  ฟรีค่าธรรมเนียม
                </span>
                <h2 className="text-[19px] sm:text-[21px] font-bold text-ink leading-snug">
                  ลงขายพระฟรี 0%
                </h2>
                <p className="text-[13px] text-[#555550]">
                  แต่งกรอบ 1:1 + บีบอัด WebP + การ์ดแชร์ QR
                </p>
                <span className="inline-flex items-center gap-1 pt-1 text-[13.5px] font-semibold text-brand group-hover:translate-x-0.5 transition">
                  ลงประกาศเลย <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
              {heroSecondary ? (
                <div className="w-[84px] sm:w-[96px] shrink-0 overflow-hidden rounded-xl bg-white p-1.5 shadow-md -rotate-3 group-hover:rotate-0 transition">
                  <div className="overflow-hidden rounded-lg">
                    <AmuletVisual media={heroSecondary.media[0]} aspectClass="aspect-square" compact hideText />
                  </div>
                </div>
              ) : null}
            </Link>

            {/* Bottom Right Card — Certified & Sold Archive */}
            <Link
              href={`${vertical.routeBase}?cert=1`}
              className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#F1F7F2] to-[#E4EFE6] p-5 sm:p-6 flex items-center justify-between gap-4 shadow-[0_1px_2px_rgba(23,23,21,0.04)] hover:shadow-[0_10px_24px_rgba(61,107,72,0.10)] transition"
            >
              <div className="space-y-1.5 max-w-[70%]">
                <span className="inline-block rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-sage-dark">
                  กรองแม่นกว่าเว็บเดิม
                </span>
                <h2 className="text-[19px] sm:text-[21px] font-bold text-ink leading-snug">
                  พระมีบัตรรับรอง &amp; ราคาปิดขาย
                </h2>
                <p className="text-[13px] text-[#4B4B47]">
                  แยกตามสถาบัน · เนื้อพระ · กรอบทอง
                </p>
                <span className="inline-flex items-center gap-1 pt-1 text-[13.5px] font-semibold text-sage-dark group-hover:translate-x-0.5 transition">
                  เลือกดูรายการ <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/90 text-sage-dark shadow-sm">
                <ShieldCheck className="h-8 w-8" />
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Mobile horizontal category chips */}
      <div className="lg:hidden -mt-3 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {vertical.entities.slice(0, 10).map((entity) => (
          <Link
            key={entity.slug}
            href={`${vertical.routeBase}/${entity.slug}`}
            className="shrink-0 rounded-full bg-white px-3.5 py-1.5 text-[13px] font-medium text-ink shadow-[0_1px_2px_rgba(0,0,0,0.04)] ring-1 ring-black/[0.05] whitespace-nowrap"
          >
            {entity.nameTh}
          </Link>
        ))}
      </div>

      {/* Explore Popular Categories — Soft Pastel Cards (replaces HTML table!) */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-[20px] font-bold text-ink">สำรวจหมวดพระยอดนิยม</h2>
          <Link
            href={vertical.routeBase}
            className="text-[13.5px] font-semibold text-brand hover:text-brand-dark inline-flex items-center gap-1"
          >
            ดูทุกหมวด
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
          {popularCards.map((entity, idx) => {
            const sample =
              activeListings.find((l) => l.entitySlug === entity.slug) ??
              activeListings[idx % Math.max(1, activeListings.length)];
            return (
              <Link
                key={entity.slug}
                href={`${vertical.routeBase}/${entity.slug}`}
                className={`group rounded-2xl p-3.5 flex flex-col items-center text-center transition hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(23,23,21,0.06)] ${
                  CATEGORY_TINTS[idx % CATEGORY_TINTS.length]
                }`}
              >
                <div className="w-20 h-20 overflow-hidden rounded-xl bg-white p-1 shadow-sm group-hover:scale-[1.03] transition flex items-center justify-center">
                  {sample ? (
                    <div className="w-full h-full overflow-hidden rounded-lg">
                      <AmuletVisual media={sample.media[0]} aspectClass="aspect-square" compact hideText />
                    </div>
                  ) : (
                    <Layers className="h-7 w-7 text-[#9A9A92]/70" />
                  )}
                </div>
                <span className="mt-3 text-[14.5px] font-bold text-ink group-hover:text-cerulean transition">
                  {entity.nameTh}
                </span>
                {entity.region ? (
                  <span className="mt-0.5 text-[12px] text-[#666662]">
                    {entity.region}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      </section>

      {/* Shopio-style 4-Column Trust Bar */}
      <section className="card-float grid grid-cols-2 lg:grid-cols-4 gap-4 p-5 sm:px-7 sm:py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
            <Tag className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[14px] font-bold text-ink">ลงขายฟรี 0%</div>
            <div className="text-[12px] text-[#666662]">ติดต่อซื้อขายกันโดยตรง</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cerulean-soft text-cerulean">
            <BadgeCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[14px] font-bold text-ink">ยืนยันตัวตน KYC</div>
            <div className="text-[12px] text-[#666662]">ป้ายชัด เช็กประวัติร้านได้</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sage-soft text-sage-dark">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[14px] font-bold text-ink">กรองบัตรรับรอง</div>
            <div className="text-[12px] text-[#666662]">แยกสถาบัน เนื้อ กรอบ ปี</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F3F3F0] text-ink">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[14px] font-bold text-ink">AI สแกนรุ่นฟรี</div>
            <div className="text-[12px] text-[#666662]">ช่วยดูชื่อรุ่นและจุดสังเกต</div>
          </div>
        </div>
      </section>

      {/* Featured Active Listings */}
      {featuredListings.length > 0 ? (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-[20px] font-bold text-ink">พระเด่นแนะนำ</h2>
            <Link
              href={vertical.routeBase}
              className="text-[13.5px] font-semibold text-cerulean hover:text-cerulean-dark inline-flex items-center gap-1"
            >
              ดูทั้งหมด
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 sm:gap-5">
            {featuredListings.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                seller={getSeller(listing.sellerId)}
              />
            ))}
          </div>
        </section>
      ) : null}

      {/* Latest Active Listings (or clean invite when DB is fresh!) */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-[20px] font-bold text-ink">ลงประกาศล่าสุด</h2>
          {latestListings.length > 0 ? (
            <Link
              href={vertical.routeBase}
              className="text-[13.5px] font-semibold text-cerulean hover:text-cerulean-dark inline-flex items-center gap-1"
            >
              กรองละเอียด
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : null}
        </div>

        {latestListings.length > 0 ? (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 sm:gap-5">
            {latestListings.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                seller={getSeller(listing.sellerId)}
              />
            ))}
          </div>
        ) : (
          <div className="card-float px-6 py-14 text-center space-y-3">
            <p className="text-[17px] font-bold text-ink">
              ยังไม่มีรายการพระเครื่องเปิดเช่าในตอนนี้
            </p>
            <p className="text-[14px] text-[#666662]">
              เริ่มต้นลงประกาศพระองค์แรกของคุณฟรี พร้อมเครื่องมือแต่งรูปและสแกนช่วยร่างข้อมูล
            </p>
            <div className="pt-2">
              <Link
                href="/sell"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-6 text-[14.5px] font-semibold text-white shadow-sm hover:bg-brand-dark transition"
              >
                + ลงประกาศฟรีองค์แรก
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Knowledge Hub — Soft Floating Article Cards */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-[20px] font-bold text-ink">บทความและคู่มือ</h2>
          <Link
            href="/knowledge"
            className="text-[13.5px] font-semibold text-cerulean hover:text-cerulean-dark inline-flex items-center gap-1"
          >
            ทั้งหมด
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {MOCK_KNOWLEDGE_ARTICLES.map((article) => (
            <Link
              key={article.slug}
              href={`/knowledge/${article.slug}`}
              className="group card-float card-float-hover p-5 flex flex-col justify-between gap-3"
            >
              <div>
                <span className="inline-block rounded-full bg-cerulean-soft px-2.5 py-0.5 text-[11px] font-semibold text-cerulean">
                  คู่มือสะสม
                </span>
                <h3 className="mt-2.5 text-[16px] font-bold text-ink group-hover:text-cerulean transition leading-snug">
                  {article.title}
                </h3>
                <p className="mt-1.5 text-[13.5px] text-[#555550] line-clamp-2 leading-relaxed">
                  {article.excerpt}
                </p>
              </div>
              <span className="text-[12px] text-[#787872]">
                อ่าน {article.readTimeMinutes} นาที · {article.publishedAt}
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
