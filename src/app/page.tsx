import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  Camera,
  Compass,
  Crown,
  Flame,
  Gem,
  LayoutGrid,
  ShieldCheck,
  Sparkles,
  Sun,
} from "lucide-react";
import { getActiveVertical } from "@/config/verticals";
import { MOCK_KNOWLEDGE_ARTICLES } from "@/data/mock-knowledge";
import { MOCK_LISTINGS, getSellerById } from "@/data/mock-listings";
import { ListingCard } from "@/components/ListingCard";

const ENTITY_ICONS = [Crown, Flame, Award, Gem, Sun, Sparkles, Compass, ShieldCheck];

export default function HomePage() {
  const vertical = getActiveVertical();
  const activeListings = MOCK_LISTINGS.filter((l) => l.status === "active");
  const featuredListings = activeListings.filter((l) => l.isFeatured).slice(0, 4);
  const featuredIds = new Set(featuredListings.map((l) => l.id));
  const latestListings = activeListings.filter((l) => !featuredIds.has(l.id)).slice(0, 8);

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-10 sm:space-y-12">
      {/* Inset Dark Navy-Slate to Warm Vermilion Glow Hero Banner (adapted from reference!) */}
      <section
        className="relative overflow-hidden rounded-2xl sm:rounded-3xl px-5 py-7 sm:px-10 sm:py-12 text-white shadow-xl shadow-slate-900/10"
        style={{
          background:
            "radial-gradient(circle at 88% 92%, #962B16 0%, #7C2716 18%, rgba(15,23,42,0) 56%), linear-gradient(125deg, #0F172A 0%, #1E293B 62%, #291817 100%)",
        }}
      >
        <div className="relative grid gap-6 lg:gap-8 lg:grid-cols-[1.5fr_0.9fr] lg:items-end">
          <div className="min-w-0 space-y-4 sm:space-y-5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] sm:text-xs font-medium text-white backdrop-blur-sm">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#FF7D59]" />
              ตลาดพระเครื่องยุคใหม่ ลงฟรี ไม่มีโฆษณารกตา
            </span>

            <h1 className="text-[26px] sm:text-5xl font-bold tracking-tight leading-[1.28] sm:leading-[1.22] break-words">
              SiamXO <span className="text-[#FF7D59]">ตลาดกลางพระเครื่อง</span>
              <br />
              ส่อง เช่า เช็กราคา ด้วย AI
            </h1>

            <p className="max-w-xl text-xs sm:text-base text-slate-300 leading-relaxed">
              ถ่ายรูปพระปุ๊บ AI ช่วยเทียบชื่อรุ่นและช่วงราคากลางฟรี พร้อมตัวกรองละเอียดภาษาเซียน (เนื้อพระ, บัตรรับรอง, ปี พ.ศ., ราคา) และปุ่มทัก LINE ผู้ขายได้ในคลิกเดียว
            </p>

            <div className="flex flex-wrap gap-2.5 sm:gap-3 pt-1">
              <Link
                href="/scan"
                className="inline-flex items-center gap-2 rounded-full bg-[#D4472C] px-4 sm:px-6 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-white shadow-lg shadow-[#D4472C]/30 hover:bg-[#B83216] transition"
              >
                <Compass className="h-4 w-4 shrink-0" />
                AI สแกนรูปเช็กรุ่น (ฟรี)
              </Link>
              <Link
                href="/sell"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 sm:px-6 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-white backdrop-blur-sm hover:bg-white/20 transition"
              >
                <Camera className="h-4 w-4 shrink-0" />
                ลงขายฟรีทันที
              </Link>
            </div>
          </div>

          {/* Glassmorphic stat tiles (bottom-aligned on desktop) */}
          <div className="min-w-0 grid grid-cols-2 gap-3 sm:gap-4">
            <div className="rounded-2xl border border-white/15 bg-white/5 p-4 sm:p-5 backdrop-blur-md">
              <div className="text-2xl sm:text-3xl font-extrabold text-white">0</div>
              <div className="mt-1 text-[11px] sm:text-xs text-slate-300">โฆษณาป๊อปอัป / รกหน้าเว็บ</div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/5 p-4 sm:p-5 backdrop-blur-md">
              <div className="text-2xl sm:text-3xl font-extrabold text-[#FF7D59]">15 วิ</div>
              <div className="mt-1 text-[11px] sm:text-xs text-slate-300">AI กรอกฟอร์มลงขายไว</div>
            </div>
          </div>
        </div>
      </section>

      {/* Horizontal Category Icon Tile Strip (adapted from reference!) */}
      <section className="min-w-0 w-full space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#1E293B]">
            <LayoutGrid className="h-5 w-5 text-[#D4472C]" />
            เลือกตามหมวดพระ / เกจิยอดนิยม
          </h2>
          <Link
            href={vertical.routeBase}
            className="text-sm font-semibold text-[#D4472C] hover:underline flex items-center gap-1"
          >
            ดูทั้งหมด
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="flex items-stretch gap-3 overflow-x-auto no-scrollbar pb-1">
          <Link
            href={vertical.routeBase}
            className="flex min-w-[98px] shrink-0 flex-col items-center gap-2 rounded-xl border border-[#D4472C] bg-white px-3 py-3 text-center shadow-sm ring-1 ring-[#D4472C]/20 transition"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#D4472C] text-white shadow-sm shadow-[#D4472C]/25">
              <LayoutGrid className="h-5 w-5" />
            </span>
            <span className="text-xs font-bold text-[#D4472C] whitespace-nowrap">ทั้งหมด</span>
          </Link>

          {vertical.entities.slice(0, 10).map((entity, idx) => {
            const Icon = ENTITY_ICONS[idx % ENTITY_ICONS.length];
            return (
              <Link
                key={entity.slug}
                href={`${vertical.routeBase}/${entity.slug}`}
                className="group flex min-w-[104px] shrink-0 flex-col items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-3 text-center transition hover:border-[#D4472C] hover:shadow-sm"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition group-hover:bg-[#D4472C]/10 group-hover:text-[#D4472C]">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="text-xs font-medium text-slate-700 group-hover:text-[#D4472C] whitespace-nowrap">
                  {entity.nameTh}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured Listings */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#1E293B]">พระเด่นแนะนำ</h2>
            <p className="text-xs sm:text-sm text-slate-500">
              คัดเฉพาะรายการที่ยังเปิดเช่าจริง พร้อมบัตรรับรองและผู้ขายยืนยันตัวตน (ไม่มีพระขายแล้วปนหน้าแรก)
            </p>
          </div>
          <Link
            href={vertical.routeBase}
            className="shrink-0 text-sm font-semibold text-[#D4472C] hover:underline flex items-center gap-1"
          >
            ดูทั้งหมด
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 sm:gap-5">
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
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#1E293B]">ลงประกาศล่าสุด</h2>
            <p className="text-xs sm:text-sm text-slate-500">
              กรองละเอียดตามเนื้อพระ บัตรรับรอง ปี พ.ศ. ราคา และป้าย KYC ได้ในหน้าตลาดพระ
            </p>
          </div>
          <Link
            href={vertical.routeBase}
            className="shrink-0 text-sm font-semibold text-[#D4472C] hover:underline"
          >
            กรองละเอียด →
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 sm:gap-5">
          {latestListings.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              seller={getSellerById(listing.sellerId)}
            />
          ))}
        </div>
      </section>

      {/* Knowledge Hub Preview */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        <div className="mb-5 flex items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#D4472C]">
              <BookOpen className="h-3.5 w-3.5" />
              SiamXO Knowledge Hub
            </span>
            <h2 className="mt-1 text-xl font-bold text-[#1E293B]">คู่มือดูเบื้องต้น & เช็กราคากลาง</h2>
          </div>
          <Link href="/knowledge" className="text-sm font-semibold text-[#D4472C] hover:underline">
            อ่านทั้งหมด →
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {MOCK_KNOWLEDGE_ARTICLES.map((article) => (
            <Link
              key={article.slug}
              href={`/knowledge/${article.slug}`}
              className="group rounded-2xl border border-slate-200 bg-slate-50 p-5 transition hover:border-[#D4472C]/60 hover:bg-white hover:shadow-sm"
            >
              <div className="text-xs text-slate-400">
                อ่าน {article.readTimeMinutes} นาที • {article.publishedAt}
              </div>
              <h3 className="mt-2 font-bold text-[#1E293B] leading-snug group-hover:text-[#D4472C] transition">
                {article.title}
              </h3>
              <p className="mt-2 text-xs text-slate-500 leading-relaxed line-clamp-3">
                {article.excerpt}
              </p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
