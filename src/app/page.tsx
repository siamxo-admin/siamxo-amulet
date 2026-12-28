import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Camera,
  ChevronRight,
  ShieldCheck,
  Sparkles,
  Tag,
} from "lucide-react";
import { getActiveVertical } from "@/config/verticals";
import { MOCK_KNOWLEDGE_ARTICLES } from "@/data/mock-knowledge";
import { fetchListingsWithFallback } from "@/lib/supabase/data";
import { ListingCard } from "@/components/ListingCard";
import { AdSlot } from "@/components/AdSlot";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const vertical = getActiveVertical();
  const { listings, sellers } = await fetchListingsWithFallback();
  const sellerMap = new Map(sellers.map((s) => [s.id, s]));
  const getSeller = (id: string) => sellerMap.get(id) ?? sellers[0];

  const activeListings = listings.filter((l) => {
    if (l.status !== "active") return false;
    const seller = sellerMap.get(l.sellerId);
    // Keep restricted/suspended accounts off homepage without public shaming
    return !seller?.visibilityStatus || seller.visibilityStatus === "normal";
  });
  const featuredListings = activeListings.filter((l) => l.isFeatured).slice(0, 4);
  const featuredIds = new Set(featuredListings.map((l) => l.id));
  const latestListings = activeListings.filter((l) => !featuredIds.has(l.id)).slice(0, 8);

  const typeEntities = vertical.entities.filter((e) => e.entityType !== "monk");
  const monkEntities = vertical.entities.filter((e) => e.entityType === "monk");

  return (
    <div className="mx-auto w-full min-w-0 max-w-[1320px] px-4 pt-5 pb-12 sm:px-6 space-y-8">
      {/* TOP SECTION: Clean Grouped Sidebar (no random icons!) + Full-Bleed Velvet Bento Hero */}
      <section className="grid gap-5 lg:grid-cols-[248px_minmax(0,1fr)] lg:items-stretch">
        {/* Left Vertical Sidebar — 2 meaningful groups */}
        <aside className="hidden lg:flex card-float flex-col p-3.5 justify-between">
          <div className="space-y-2">
            <div className="flex items-center justify-between px-2 pt-0.5">
              <h2 className="text-[13.5px] font-bold text-ink">ประเภทวัตถุมงคล</h2>
              <Link
                href={vertical.routeBase}
                className="text-[12px] font-medium text-cerulean hover:underline"
              >
                ทั้งหมด
              </Link>
            </div>
            <nav className="flex flex-col gap-0.5 text-[13px]">
              {typeEntities.map((entity) => (
                <Link
                  key={entity.slug}
                  href={`${vertical.routeBase}/${entity.slug}`}
                  className="group flex items-center justify-between gap-1.5 rounded-xl px-2 py-1 text-[#3B3B37] hover:bg-cerulean-soft/75 hover:text-cerulean transition"
                >
                  <span className="leading-snug">{entity.nameTh}</span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#C0C0B8] opacity-0 group-hover:opacity-100 group-hover:text-cerulean transition" />
                </Link>
              ))}
            </nav>
          </div>

          <div className="mt-2.5 border-t border-black/[0.06] pt-2.5 space-y-1.5">
            <div className="px-2 text-[12px] font-bold text-[#666662]">พระเกจิยอดนิยม</div>
            <div className="flex flex-wrap gap-1 px-1">
              {monkEntities.map((entity) => (
                <Link
                  key={entity.slug}
                  href={`${vertical.routeBase}/${entity.slug}`}
                  className="rounded-full bg-[#F5F5F3] px-2.5 py-0.5 text-[11.5px] font-medium text-[#3B3B37] hover:bg-brand-soft hover:text-brand transition"
                >
                  {entity.nameTh}
                </Link>
              ))}
            </div>
          </div>
        </aside>

        {/* Right Full-Bleed Velvet Bento Grid */}
        <div className="grid gap-4 md:grid-cols-[1.62fr_1fr]">
          {/* Primary Hero Card — AI Scan */}
          <div className="relative overflow-hidden rounded-2xl min-h-[320px] sm:min-h-[370px] shadow-[0_2px_8px_rgba(23,23,21,0.06)] bg-[#DAE2E8] flex flex-col justify-between p-6 sm:p-8">
            <img
              src="/images/hero-scan-v2.jpg"
              alt="พระเครื่องและกล้องส่องพระ"
              className="pointer-events-none absolute inset-y-0 right-0 h-full w-full object-cover object-right sm:translate-x-[14%] [mask-image:linear-gradient(to_right,transparent_0%,black_30%,black_100%)]"
            />
            {/* Soft left mist scrim matching photo edge for crisp Thai legibility */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#D8E0E6] via-[#DBE2E8]/85 via-[44%] to-transparent sm:w-[64%]" />

            <div className="relative z-10 max-w-[285px] sm:max-w-[295px] space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[12px] font-semibold text-cerulean shadow-sm backdrop-blur-xs">
                <Sparkles className="h-3.5 w-3.5" />
                เครื่องมือ AI ฟรี · ไม่เสียค่าใช้จ่าย
              </span>
              <h1 className="text-[28px] sm:text-[34px] font-bold tracking-tight text-ink leading-[1.18]">
                ส่อง–เช่าวัตถุมงคล
                <br />
                จัดหน้าสะอาดตา
              </h1>
              <p className="text-[14px] text-[#3B3B37] leading-relaxed">
                อัปโหลดรูปให้ AI ช่วยดูชื่อรุ่น วัด เนื้อ และโค้ดเบื้องต้น รองรับพระเครื่อง องค์เทพ และงานพุทธศิลป์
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
                className="inline-flex h-11 items-center gap-1.5 rounded-full bg-white/95 px-5 text-[14px] font-semibold text-ink shadow-sm hover:bg-white transition"
              >
                เข้าตลาดพระ
              </Link>
            </div>
          </div>

          {/* Right Stacked 2 Full-Bleed Velvet Cards */}
          <div className="grid gap-4 grid-rows-2">
            {/* Top Right Card — Sell Free */}
            <Link
              href="/sell"
              className="group relative overflow-hidden rounded-2xl min-h-[175px] shadow-[0_2px_8px_rgba(23,23,21,0.06)] bg-[#FBF3F0] p-5 sm:p-6 flex flex-col justify-center hover:shadow-[0_10px_28px_rgba(212,71,44,0.12)] transition"
            >
              <img
                src="/images/hero-sell-v2.jpg"
                alt="ลงขายพระเครื่องฟรีด้วยมือถือ"
                className="pointer-events-none absolute inset-y-0 right-0 h-full w-full object-cover object-right sm:translate-x-[13%] sm:origin-right group-hover:scale-[1.03] transition duration-300 [mask-image:linear-gradient(to_right,transparent_0%,black_32%,black_100%)]"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#FBF3F0] via-[#FBF3F0]/90 via-[46%] to-transparent sm:w-[66%]" />

              <div className="relative z-10 max-w-[52%] space-y-1.5">
                <span className="inline-block rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-brand shadow-xs">
                  ฟรีค่าธรรมเนียม
                </span>
                <h2 className="text-[20px] font-bold text-ink leading-snug">
                  ลงขายฟรี 0%
                </h2>
                <p className="text-[12.5px] text-[#4B4B47] leading-snug">
                  แต่งกรอบ 1:1 · ตัดพื้นหลัง
                  <br />
                  พร้อมการ์ดแชร์ QR
                </p>
                <span className="inline-flex items-center gap-1 pt-1 text-[13.5px] font-semibold text-brand group-hover:translate-x-0.5 transition">
                  ลงประกาศเลย <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>

            {/* Bottom Right Card — Certified Amulets */}
            <Link
              href={`${vertical.routeBase}?cert=1`}
              className="group relative overflow-hidden rounded-2xl min-h-[175px] shadow-[0_2px_8px_rgba(23,23,21,0.06)] bg-[#DDE3DC] p-5 sm:p-6 flex flex-col justify-center hover:shadow-[0_10px_28px_rgba(61,107,72,0.12)] transition"
            >
              <img
                src="/images/hero-cert-v2.jpg"
                alt="พระเครื่องพร้อมบัตรรับรอง"
                className="pointer-events-none absolute inset-y-0 right-0 h-full w-full object-cover object-right sm:translate-x-[12%] sm:origin-right group-hover:scale-[1.03] transition duration-300 [mask-image:linear-gradient(to_right,transparent_0%,black_32%,black_100%)]"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#DDE3DC] via-[#DDE3DC]/90 via-[46%] to-transparent sm:w-[66%]" />

              <div className="relative z-10 max-w-[52%] space-y-1.5">
                <span className="inline-block rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-sage-dark shadow-xs">
                  กรองแม่นกว่าเว็บเดิม
                </span>
                <h2 className="text-[19px] sm:text-[20px] font-bold text-ink leading-snug">
                  พระมีบัตรรับรอง
                  <br />
                  &amp; ราคาปิดขาย
                </h2>
                <p className="text-[12.5px] text-[#3B3B37] leading-snug">
                  แยกสถาบัน · เนื้อพระ · กรอบทอง
                </p>
                <span className="inline-flex items-center gap-1 pt-1 text-[13.5px] font-semibold text-sage-dark group-hover:translate-x-0.5 transition">
                  เลือกดูรายการ <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Mobile horizontal category chips */}
      <div className="lg:hidden -mt-3 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {typeEntities.map((entity) => (
          <Link
            key={entity.slug}
            href={`${vertical.routeBase}/${entity.slug}`}
            className="shrink-0 rounded-full bg-white px-3.5 py-1.5 text-[13px] font-medium text-ink shadow-[0_1px_2px_rgba(0,0,0,0.04)] ring-1 ring-black/[0.05] whitespace-nowrap"
          >
            {entity.nameTh}
          </Link>
        ))}
      </div>

      {/* 4-Column Trust & Feature Bar */}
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
        <Link href="/scan" className="group flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F3F3F0] text-ink group-hover:bg-cerulean-soft group-hover:text-cerulean transition">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[14px] font-bold text-ink group-hover:text-cerulean transition">
              AI สแกนรุ่นฟรี
            </div>
            <div className="text-[12px] text-[#666662]">ช่วยดูชื่อรุ่นและจุดสังเกต</div>
          </div>
        </Link>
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

      {/* Latest Active Listings */}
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
              ยังไม่มีรายการพระเครื่องและวัตถุมงคลเปิดเช่าในตอนนี้
            </p>
            <p className="text-[14px] text-[#666662]">
              เริ่มต้นลงประกาศองค์แรกของคุณฟรี รองรับทั้งพระเครื่อง พระพิฆเนศ องค์เทพ งานพุทธศิลป์ และเครื่องราง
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

      {/* Non-intrusive Sponsor / AdSense Backfill slot (hidden automatically when unconfigured) */}
      <AdSlot placement="home_mid" />

      {/* Knowledge Hub */}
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
