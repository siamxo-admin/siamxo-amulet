import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Camera,
  ChevronRight,
  Clock,
  Crown,
  Gift,
  ShieldCheck,
  Sparkles,
  Tag,
  Wrench,
} from "lucide-react";
import { getActiveVertical } from "@/config/verticals";
import { getServiceCategoryLabel } from "@/config/services";
import {
  LAUNCH_PROMO_ENDS_ISO,
  LAUNCH_PROMO_ENDS_LABEL_TH,
  LAUNCH_PROMO_FREE_LISTINGS,
} from "@/lib/plans";
import { fetchPublishedArticles } from "@/lib/supabase/articles";
import { fetchServiceShops } from "@/lib/supabase/services";
import { getSiteSettings } from "@/lib/supabase/site-settings";
import { fetchListingsWithFallback } from "@/lib/supabase/data";
import { ListingCard } from "@/components/ListingCard";
import { AdSlot } from "@/components/AdSlot";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const vertical = getActiveVertical();
  const [{ listings, sellers }, articles, featuredServices, siteSettings] = await Promise.all([
    fetchListingsWithFallback(),
    fetchPublishedArticles(),
    fetchServiceShops({ limit: 4 }),
    getSiteSettings(),
  ]);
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
  const launchPromo = siteSettings.launchPromo;
  const isLaunchPromoActive =
    launchPromo.enabled && Date.now() <= Date.parse(LAUNCH_PROMO_ENDS_ISO);
  const promoCap = launchPromo.freeListingCap || LAUNCH_PROMO_FREE_LISTINGS;
  const promoEndsLabel = launchPromo.endsLabelTh || LAUNCH_PROMO_ENDS_LABEL_TH;

  return (
    <div className="mx-auto w-full min-w-0 max-w-[1320px] px-4 pt-3 pb-12 sm:px-6 space-y-3.5">
      {/* TOP SECTION: Clean Grouped Sidebar + Full-Bleed Velvet Bento Hero + Trust + Promo all above 1080p fold */}
      <section className="grid gap-3.5 lg:grid-cols-[296px_minmax(0,1fr)] lg:items-stretch">
        {/* Left Vertical Sidebar — 2 meaningful groups, crisp 14px & clean 4×3 monk chips */}
        <aside className="hidden lg:flex card-float flex-col px-3 py-2.5 justify-between">
          <div className="space-y-1">
            <div className="flex items-center justify-between px-2 pb-0.5">
              <h2 className="text-[14.5px] font-bold text-ink">ประเภทวัตถุมงคล</h2>
              <Link
                href={vertical.routeBase}
                className="text-[13px] font-medium text-cerulean hover:underline"
              >
                ทั้งหมด
              </Link>
            </div>
            <nav className="flex flex-col text-[14px]">
              {typeEntities.map((entity) => (
                <Link
                  key={entity.slug}
                  href={`${vertical.routeBase}/${entity.slug}`}
                  className="group flex items-center justify-between gap-1 rounded-lg px-2 py-[2px] text-[#3B3B37] hover:bg-cerulean-soft/75 hover:text-cerulean transition"
                >
                  <span className="leading-[1.32] truncate">{entity.nameTh}</span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#C0C0B8] opacity-0 group-hover:opacity-100 group-hover:text-cerulean transition" />
                </Link>
              ))}
            </nav>
          </div>

          <div className="mt-1.5 border-t border-black/[0.06] pt-2 space-y-1">
            <div className="px-2 text-[12.5px] font-bold text-[#666662]">พระเกจิยอดนิยม</div>
            <div className="grid grid-cols-3 gap-1 px-0.5">
              {monkEntities.map((entity) => (
                <Link
                  key={entity.slug}
                  href={`${vertical.routeBase}/${entity.slug}`}
                  className="rounded-full bg-[#F5F5F3] px-1.5 py-0.5 text-center text-[12px] font-medium text-[#3B3B37] hover:bg-brand-soft hover:text-brand transition truncate"
                  title={entity.nameTh}
                >
                  {entity.nameTh}
                </Link>
              ))}
            </div>
          </div>
        </aside>

        {/* Right Full-Bleed Velvet Bento Grid */}
        <div className="grid gap-3 md:gap-4 md:grid-cols-[1.58fr_1fr]">
          {/* Primary Hero Card — AI Scan */}
          <div className="relative overflow-hidden rounded-2xl min-h-[245px] sm:min-h-[320px] shadow-[0_2px_8px_rgba(23,23,21,0.06)] bg-[#DAE2E8] flex flex-col justify-between p-4.5 sm:p-7">
            <img
              src="/images/hero-scan-v2.jpg"
              alt="พระเครื่องและกล้องส่องพระ"
              className="pointer-events-none absolute inset-y-0 right-0 h-full w-full object-cover object-right translate-x-[18%] sm:translate-x-[14%] [mask-image:linear-gradient(to_right,transparent_0%,black_30%,black_100%)]"
            />
            {/* Soft left mist scrim matching photo edge for crisp Thai legibility */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#D8E0E6] via-[#DBE2E8]/90 via-[52%] sm:via-[44%] to-transparent sm:w-[64%]" />

            <div className="relative z-10 max-w-[260px] sm:max-w-[330px] space-y-2 sm:space-y-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-0.5 sm:px-3 sm:py-1 text-[11.5px] sm:text-[13px] font-semibold text-cerulean shadow-sm backdrop-blur-xs">
                <Sparkles className="h-3.5 w-3.5" />
                เครื่องมือ AI ฟรี · ไม่เสียค่าใช้จ่าย
              </span>
              <h1 className="text-[23px] sm:text-[34px] font-bold tracking-tight text-ink leading-[1.2]">
                ส่อง–เช่าวัตถุมงคล
                <br />
                จัดหน้าสะอาดตา
              </h1>
              <p className="text-[13.5px] sm:text-[15.5px] text-[#353531] leading-relaxed">
                อัปโหลดรูปให้ AI ช่วยดูชื่อรุ่น วัด เนื้อ และโค้ดเบื้องต้น รองรับพระเครื่อง องค์เทพ และงานพุทธศิลป์
              </p>
            </div>

            <div className="relative z-10 mt-4 sm:mt-5 flex flex-wrap items-center gap-2 sm:gap-2.5">
              <Link
                href="/scan"
                className="inline-flex h-10 sm:h-11.5 items-center gap-1.5 sm:gap-2 rounded-full bg-brand px-4 sm:px-5.5 text-[13.5px] sm:text-[15.5px] font-semibold text-white shadow-sm hover:bg-brand-dark transition"
              >
                <Camera className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
                สแกนรูปเช็กรุ่นฟรี
                <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </Link>
              <Link
                href={vertical.routeBase}
                className="inline-flex h-10 sm:h-11.5 items-center gap-1.5 rounded-full bg-white/95 px-4 sm:px-5.5 text-[13.5px] sm:text-[15px] font-semibold text-ink shadow-sm hover:bg-white transition"
              >
                เข้าตลาดพระ
              </Link>
            </div>
          </div>

          {/* Right Stacked 2 Full-Bleed Velvet Cards (side-by-side 2 cols on mobile to save scroll!) */}
          <div className="grid grid-cols-2 gap-2.5 md:grid-cols-1 md:grid-rows-2 md:gap-4">
            {/* Top Right Card — Sell Free */}
            <Link
              href="/sell"
              className="group relative overflow-hidden rounded-2xl min-h-[136px] md:min-h-[168px] shadow-[0_2px_8px_rgba(23,23,21,0.06)] bg-[#FBF3F0] p-3.5 md:p-5 flex flex-col justify-center hover:shadow-[0_10px_28px_rgba(212,71,44,0.12)] transition"
            >
              <img
                src="/images/hero-sell-v2.jpg"
                alt="ลงขายพระเครื่องฟรีด้วยมือถือ"
                className="pointer-events-none absolute inset-y-0 right-0 h-full w-full object-cover object-right translate-x-[24%] md:translate-x-[13%] sm:origin-right group-hover:scale-[1.03] transition duration-300 [mask-image:linear-gradient(to_right,transparent_0%,black_38%,black_100%)]"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#FBF3F0] via-[#FBF3F0]/92 via-[56%] md:via-[46%] to-transparent md:w-[66%]" />

              <div className="relative z-10 max-w-[82%] md:max-w-[60%] space-y-1 md:space-y-1.5">
                <span className="inline-block rounded-full bg-white/90 px-2 py-0.5 text-[10.5px] md:text-[12px] font-semibold text-brand shadow-xs">
                  ฟรีค่าธรรมเนียม
                </span>
                <h2 className="text-[16px] md:text-[21px] font-bold text-ink leading-snug">
                  ลงขายฟรี 0%
                </h2>
                <p className="text-[11.5px] md:text-[13.5px] text-[#454541] leading-snug">
                  แต่งกรอบ 1:1 · การ์ด QR
                </p>
                <span className="inline-flex items-center gap-1 pt-0.5 text-[12.5px] md:text-[14px] font-semibold text-brand group-hover:translate-x-0.5 transition">
                  ลงประกาศ <ArrowRight className="h-3.5 w-3.5 md:h-4 md:w-4" />
                </span>
              </div>
            </Link>

            {/* Bottom Right Card — Certified Amulets */}
            <Link
              href={`${vertical.routeBase}?cert=1`}
              className="group relative overflow-hidden rounded-2xl min-h-[136px] md:min-h-[168px] shadow-[0_2px_8px_rgba(23,23,21,0.06)] bg-[#DDE3DC] p-3.5 md:p-5 flex flex-col justify-center hover:shadow-[0_10px_28px_rgba(61,107,72,0.12)] transition"
            >
              <img
                src="/images/hero-cert-v2.jpg"
                alt="พระเครื่องพร้อมบัตรรับรอง"
                className="pointer-events-none absolute inset-y-0 right-0 h-full w-full object-cover object-right translate-x-[24%] md:translate-x-[12%] sm:origin-right group-hover:scale-[1.03] transition duration-300 [mask-image:linear-gradient(to_right,transparent_0%,black_38%,black_100%)]"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#DDE3DC] via-[#DDE3DC]/92 via-[56%] md:via-[46%] to-transparent md:w-[66%]" />

              <div className="relative z-10 max-w-[82%] md:max-w-[60%] space-y-1 md:space-y-1.5">
                <span className="inline-block rounded-full bg-white/90 px-2 py-0.5 text-[10.5px] md:text-[12px] font-semibold text-sage-dark shadow-xs">
                  กรองแม่นกว่าเว็บเดิม
                </span>
                <h2 className="text-[15.5px] md:text-[21px] font-bold text-ink leading-snug">
                  พระมีบัตรรับรอง
                  <span className="hidden md:inline">
                    <br />
                    &amp; ราคาปิดขาย
                  </span>
                </h2>
                <p className="text-[11.5px] md:text-[13.5px] text-[#353531] leading-snug">
                  แยกสถาบัน · เนื้อ · กรอบ
                </p>
                <span className="inline-flex items-center gap-1 pt-0.5 text-[12.5px] md:text-[14px] font-semibold text-sage-dark group-hover:translate-x-0.5 transition">
                  เลือกดู <ArrowRight className="h-3.5 w-3.5 md:h-4 md:w-4" />
                </span>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Mobile horizontal category chips */}
      <div className="lg:hidden -mt-1 flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {typeEntities.map((entity) => (
          <Link
            key={entity.slug}
            href={`${vertical.routeBase}/${entity.slug}`}
            className="shrink-0 rounded-full bg-white px-3.5 py-1.5 text-[13.5px] font-medium text-ink shadow-[0_1px_2px_rgba(0,0,0,0.04)] ring-1 ring-black/[0.06] whitespace-nowrap"
          >
            {entity.nameTh}
          </Link>
        ))}
      </div>

      {/* 4-Column Trust & Feature Bar */}
      <section className="card-float grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 px-3.5 py-3 sm:px-7 sm:py-3.5">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
            <Tag className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[13.5px] sm:text-[15.5px] font-bold text-ink leading-tight">ลงขายฟรี 0%</div>
            <div className="text-[11.5px] sm:text-[13.5px] text-[#666662] leading-snug">ติดต่อซื้อขายตรง</div>
          </div>
        </div>
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full bg-cerulean-soft text-cerulean">
            <BadgeCheck className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[13.5px] sm:text-[15.5px] font-bold text-ink leading-tight">ยืนยันตัวตน KYC</div>
            <div className="text-[11.5px] sm:text-[13.5px] text-[#666662] leading-snug">ป้ายชัด เช็กประวัติได้</div>
          </div>
        </div>
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full bg-sage-soft text-sage-dark">
            <ShieldCheck className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[13.5px] sm:text-[15.5px] font-bold text-ink leading-tight">กรองบัตรรับรอง</div>
            <div className="text-[11.5px] sm:text-[13.5px] text-[#666662] leading-snug">แยกสถาบัน เนื้อ กรอบ</div>
          </div>
        </div>
        <Link href="/scan" className="group flex items-center gap-2.5 sm:gap-3">
          <div className="flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full bg-[#F3F3F0] text-ink group-hover:bg-cerulean-soft group-hover:text-cerulean transition">
            <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[13.5px] sm:text-[15.5px] font-bold text-ink group-hover:text-cerulean transition leading-tight">
              AI สแกนรุ่นฟรี
            </div>
            <div className="text-[11.5px] sm:text-[13.5px] text-[#666662] leading-snug">ช่วยดูชื่อรุ่นเบื้องต้น</div>
          </div>
        </Link>
      </section>

      {/* Launch Promo / Announcement Spotlight (auto-hides after LAUNCH_PROMO_ENDS_ISO) */}
      {isLaunchPromoActive ? (
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#16262F] via-[#1C313C] to-[#15242C] px-5 py-3.5 sm:px-7 sm:py-3.5 text-white shadow-[0_6px_22px_rgba(22,38,47,0.16)]">
          <div className="pointer-events-none absolute -right-10 -top-14 h-44 w-44 rounded-full bg-amber-400/15 blur-2xl" />
          <div className="pointer-events-none absolute -left-8 -bottom-16 h-40 w-40 rounded-full bg-cerulean/20 blur-2xl" />
          <div className="relative z-10 flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start sm:items-center gap-3.5 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 ring-1 ring-amber-300/35 text-amber-300">
                <Gift className="h-5.5 w-5.5" />
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-bold text-[#1A1A18]">
                    โปรเปิดเว็บ
                  </span>
                  <span className="text-[12.5px] font-medium text-amber-200/90">
                    ถึง {promoEndsLabel}
                  </span>
                </div>
                <h2 className="text-[17px] sm:text-[19px] font-bold tracking-tight text-white">
                  สมาชิก Free ลงขายพระได้สูงสุด{" "}
                  <span className="text-amber-300 tabular-nums">
                    {promoCap} องค์ฟรี!
                  </span>{" "}
                  <span className="text-[14px] font-normal text-white/75">
                    (จากปกติ 4 องค์ · ค่าคอม 0%)
                  </span>
                </h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Link
                href="/sell"
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-amber-400 px-5 text-[13.5px] font-bold text-[#1A1A18] shadow-xs hover:bg-amber-300 transition"
              >
                ลงประกาศฟรีเลย
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/pricing"
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white/10 px-4 text-[13.5px] font-semibold text-white ring-1 ring-white/20 hover:bg-white/20 transition"
              >
                <Crown className="h-3.5 w-3.5 text-amber-300" />
                ดูแพ็กเกจร้านค้า
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      {/* Featured Active Listings */}
      {featuredListings.length > 0 ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[18px] sm:text-[20px] font-bold text-ink flex items-center gap-1.5 sm:gap-2 min-w-0">
              <Sparkles className="h-4.5 w-4.5 sm:h-5 sm:w-5 text-amber-500 shrink-0" />
              <span className="truncate">พระเด่นแนะนำ</span>
            </h2>
            <Link
              href={vertical.routeBase}
              className="shrink-0 whitespace-nowrap text-[13.5px] font-semibold text-cerulean hover:text-cerulean-dark inline-flex items-center gap-1"
            >
              ดูทั้งหมด
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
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
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[18px] sm:text-[20px] font-bold text-ink flex items-center gap-1.5 sm:gap-2 min-w-0">
            <Clock className="h-4.5 w-4.5 sm:h-5 sm:w-5 text-brand shrink-0" />
            <span className="truncate">ลงประกาศล่าสุด</span>
          </h2>
          {latestListings.length > 0 ? (
            <Link
              href={vertical.routeBase}
              className="shrink-0 whitespace-nowrap text-[13.5px] font-semibold text-cerulean hover:text-cerulean-dark inline-flex items-center gap-1"
            >
              กรองละเอียด
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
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

      {/* 1-Row Services & Craftsmen Strip (77 Provinces) */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[18px] sm:text-[20px] font-bold text-ink flex items-center gap-1.5 sm:gap-2 min-w-0">
            <Wrench className="h-4.5 w-4.5 sm:h-5 sm:w-5 text-cerulean shrink-0" />
            <span className="truncate sm:hidden">ช่าง &amp; บริการดูแลพระ</span>
            <span className="hidden sm:inline">บริการดูแลพระ &amp; ช่างใกล้บ้าน</span>
          </h2>
          <Link
            href="/services"
            className="shrink-0 whitespace-nowrap text-[13.5px] font-semibold text-cerulean hover:text-cerulean-dark inline-flex items-center gap-1"
          >
            <span className="sm:hidden">ทั้งหมด</span>
            <span className="hidden sm:inline">ดูช่าง 77 จังหวัด</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
          </Link>
        </div>

        {featuredServices.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {featuredServices.map((shop) => (
              <Link
                key={shop.id}
                href={`/shop/${shop.shopSlug}`}
                className="group card-float card-float-hover p-4 space-y-1.5"
              >
                <div className="flex items-center gap-1.5">
                  <span className="truncate font-bold text-[14.5px] text-ink group-hover:text-cerulean">
                    {shop.displayName}
                  </span>
                  {shop.kycVerified ? (
                    <BadgeCheck className="h-3.5 w-3.5 text-cerulean shrink-0" />
                  ) : null}
                </div>
                <p className="text-[12px] text-[#666662]">{shop.province}</p>
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {shop.serviceCategories.slice(0, 2).map((c) => (
                    <span
                      key={c}
                      className="rounded-full bg-cerulean-soft/75 px-2 py-0.5 text-[11px] font-medium text-cerulean-dark"
                    >
                      {getServiceCategoryLabel(c)}
                    </span>
                  ))}
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="card-float p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-[13.5px] sm:text-[14px] text-[#4B4B47] leading-relaxed">
              รวมช่างเลี่ยมกันน้ำ เลี่ยมทอง ซ่อมพระ ถ่ายรูปพระ และเดินบัตรรับรองแท้ครบ 77 จังหวัด
            </p>
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 w-full sm:w-auto shrink-0">
              <Link
                href="/services"
                className="inline-flex h-10 sm:h-9 items-center justify-center gap-1 whitespace-nowrap rounded-full bg-cerulean-soft px-3.5 sm:px-4 text-[13px] font-semibold text-cerulean hover:bg-cerulean hover:text-white transition"
              >
                <span className="sm:hidden">ค้นหาช่าง</span>
                <span className="hidden sm:inline">สำรวจไดเรกทอรีช่าง</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </Link>
              <Link
                href="/dashboard/settings"
                className="inline-flex h-10 sm:h-9 items-center justify-center whitespace-nowrap rounded-full bg-[#F3F3F0] px-3.5 sm:px-4 text-[13px] font-semibold text-ink hover:bg-[#E7E7E2] transition"
              >
                ลงร้านช่างฟรี
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Knowledge Hub */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[18px] sm:text-[20px] font-bold text-ink flex items-center gap-1.5 sm:gap-2 min-w-0">
            <BookOpen className="h-4.5 w-4.5 sm:h-5 sm:w-5 text-sage-dark shrink-0" />
            <span className="truncate">บทความและคู่มือ</span>
          </h2>
          <Link
            href="/knowledge"
            className="shrink-0 whitespace-nowrap text-[13.5px] font-semibold text-cerulean hover:text-cerulean-dark inline-flex items-center gap-1"
          >
            ทั้งหมด
            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {articles.slice(0, 3).map((article) => (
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
