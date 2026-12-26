import Link from "next/link";
import { ArrowRight, BookOpen, Camera, ShieldCheck, Sparkles, Upload } from "lucide-react";
import { getActiveVertical } from "@/config/verticals";
import { MOCK_KNOWLEDGE_ARTICLES } from "@/data/mock-knowledge";
import { MOCK_LISTINGS, MOCK_SELLERS, getSellerById } from "@/data/mock-listings";
import { formatThb } from "@/lib/format";
import { ListingCard } from "@/components/ListingCard";

export default function HomePage() {
  const vertical = getActiveVertical();
  const activeListings = MOCK_LISTINGS.filter((l) => l.status === "active");
  const featuredListings = activeListings.filter((l) => l.isFeatured).slice(0, 4);
  const latestListings = activeListings.slice(0, 8);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 space-y-12">
      {/* Compact, ad-free hero — real listings appear immediately on the first screen! */}
      <section className="relative overflow-hidden rounded-3xl border border-[#E9E4DA] bg-white p-6 sm:p-10 shadow-xs">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#C84B31]/8 blur-3xl" />
        <div className="relative grid gap-6 lg:grid-cols-[1.45fr_1fr] lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C84B31]/10 px-3 py-1 text-xs font-semibold text-[#C84B31]">
              <Sparkles className="h-3.5 w-3.5" />
              ตลาดพระเครื่อง AI-Native • ลงฟรี ไม่มีโฆษณารก
            </span>
            <h1 className="mt-4 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#1A1A1A] leading-tight">
              ส่อง เช่า เช็กราคา<span className="text-[#C84B31]">พระเครื่อง</span>
              <br className="hidden sm:block" /> จบไวใน 15 วินาทีด้วย AI
            </h1>
            <p className="mt-3 max-w-xl text-sm sm:text-base text-[#57534E] leading-relaxed">
              ถ่ายรูปพระปุ๊บ AI ช่วยเทียบชื่อรุ่นและช่วงราคากลางฟรี พร้อมระบบกรองละเอียดภาษาเซียน (เนื้อพระ, บัตรรับรอง, ปี พ.ศ., ราคา) และปุ่มทัก LINE 1-Click
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link
                href="/scan"
                className="inline-flex items-center gap-2 rounded-full bg-[#C84B31] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#A63B24] transition"
              >
                <Camera className="h-4 w-4" />
                AI สแกนรูปเช็กรุ่น (ฟรี)
              </Link>
              <Link
                href="/sell"
                className="inline-flex items-center gap-2 rounded-full bg-[#1A1A1A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#333] transition"
              >
                <Upload className="h-4 w-4" />
                ลงประกาศขายฟรี
              </Link>
              <Link
                href={vertical.routeBase}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D6CEBF] bg-[#FAF8F3] px-5 py-2.5 text-sm font-semibold text-[#1A1A1A] hover:bg-white transition"
              >
                เดินชมตลาดพระ
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Right compact stats / trust box */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-[#EFECE4] bg-[#FAF8F3] p-4">
              <div className="text-2xl font-extrabold text-[#C84B31]">0</div>
              <div className="mt-1 text-xs font-medium text-[#57534E]">
                โฆษณาป๊อปอัป / แบนเนอร์รกตา
              </div>
            </div>
            <div className="rounded-2xl border border-[#EFECE4] bg-[#FAF8F3] p-4">
              <div className="text-2xl font-extrabold text-[#1A1A1A]">15 วิ</div>
              <div className="mt-1 text-xs font-medium text-[#57534E]">
                ถ่ายรูปให้ AI กรอกฟอร์มลงขาย
              </div>
            </div>
            <div className="rounded-2xl border border-[#EFECE4] bg-[#FAF8F3] p-4">
              <div className="text-2xl font-extrabold text-[#1A1A1A]">
                {vertical.entities.length}+
              </div>
              <div className="mt-1 text-xs font-medium text-[#57534E]">
                หมวดเกจิ/สายพระยอดนิยม
              </div>
            </div>
            <div className="rounded-2xl border border-[#EFECE4] bg-[#FAF8F3] p-4">
              <div className="flex items-center gap-1 text-emerald-700">
                <ShieldCheck className="h-5 w-5" />
                <span className="text-sm font-bold">AI Guard</span>
              </div>
              <div className="mt-1 text-xs font-medium text-[#57534E]">
                เตือนราคาถูกผิดปกติ & KYC
              </div>
            </div>
          </div>
        </div>

        {/* Popular SEO Entity Chips */}
        <div className="mt-6 flex items-center gap-2 overflow-x-auto no-scrollbar border-t border-[#F1EDE4] pt-4">
          <span className="shrink-0 text-xs font-semibold text-[#78716C]">ยอดนิยม:</span>
          {vertical.entities.map((entity) => (
            <Link
              key={entity.slug}
              href={`${vertical.routeBase}/${entity.slug}`}
              className="shrink-0 rounded-full border border-[#E9E4DA] bg-[#FAF8F3] px-3 py-1 text-xs font-medium text-[#44403C] hover:border-[#C84B31] hover:bg-white hover:text-[#C84B31] transition"
            >
              {entity.nameTh}
              {entity.medianPriceThb ? (
                <span className="ml-1.5 text-[10px] text-[#78716C]">
                  ~{formatThb(entity.medianPriceThb)}
                </span>
              ) : null}
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Listings */}
      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#1A1A1A]">พระเด่นแนะนำ</h2>
            <p className="text-xs sm:text-sm text-[#78716C]">
              คัดเฉพาะรายการที่ยังเปิดเช่าจริง พร้อมบัตรรับรองและผู้ขายยืนยันตัวตน (ไม่มีพระขายแล้วปนหน้าแรก!)
            </p>
          </div>
          <Link
            href={vertical.routeBase}
            className="shrink-0 text-sm font-semibold text-[#C84B31] hover:underline flex items-center gap-1"
          >
            ดูทั้งหมด
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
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
      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#1A1A1A]">ลงประกาศล่าสุด</h2>
            <p className="text-xs sm:text-sm text-[#78716C]">
              กรองละเอียดตามเนื้อพระ บัตรรับรอง ปี พ.ศ. ราคา และป้าย KYC ได้ในหน้าตลาดพระ
            </p>
          </div>
          <Link
            href={vertical.routeBase}
            className="shrink-0 text-sm font-semibold text-[#C84B31] hover:underline"
          >
            กรองละเอียด →
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 sm:gap-4">
          {latestListings.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              seller={MOCK_SELLERS.find((s) => s.id === listing.sellerId) ?? MOCK_SELLERS[0]}
            />
          ))}
        </div>
      </section>

      {/* Knowledge Hub Preview (SEO Engine) */}
      <section className="rounded-3xl border border-[#E9E4DA] bg-white p-6 sm:p-8">
        <div className="mb-5 flex items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#C84B31]">
              <BookOpen className="h-3.5 w-3.5" />
              SiamXO Knowledge Hub
            </span>
            <h2 className="mt-1 text-xl font-bold text-[#1A1A1A]">คู่มือดูเบื้องต้น & เช็กราคากลาง</h2>
          </div>
          <Link href="/knowledge" className="text-sm font-semibold text-[#C84B31] hover:underline">
            อ่านทั้งหมด →
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {MOCK_KNOWLEDGE_ARTICLES.map((article) => (
            <Link
              key={article.slug}
              href={`/knowledge/${article.slug}`}
              className="group rounded-2xl border border-[#EFECE4] bg-[#FAF8F3] p-5 transition hover:border-[#C84B31]/50 hover:bg-white"
            >
              <div className="text-xs text-[#78716C]">
                อ่าน {article.readTimeMinutes} นาที • {article.publishedAt}
              </div>
              <h3 className="mt-2 font-bold text-[#1A1A1A] leading-snug group-hover:text-[#C84B31] transition">
                {article.title}
              </h3>
              <p className="mt-2 text-xs text-[#57534E] leading-relaxed line-clamp-3">
                {article.excerpt}
              </p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
