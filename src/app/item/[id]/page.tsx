import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  BadgeCheck,
  ChevronRight,
  Eye,
  Flag,
  MapPin,
  ShieldCheck,
  Star,
  Wrench,
} from "lucide-react";
import { getActiveVertical } from "@/config/verticals";
import { getServiceCategoryLabel } from "@/config/services";
import { getBlessingById } from "@/data/amulet-auspicious";
import { getPlanLimits, isPaidTier } from "@/lib/plans";
import {
  fetchListingByIdWithFallback,
  fetchListingsWithFallback,
} from "@/lib/supabase/data";
import { fetchBundlesForListing } from "@/lib/supabase/bundles";
import { fetchCasingCraftsmenByProvince } from "@/lib/supabase/services";
import {
  formatRelativeThai,
  formatThb,
  getPriceAnomalyWarning,
} from "@/lib/format";
import { ListingGallery } from "@/components/ListingGallery";
import { ListingCard } from "@/components/ListingCard";
import { ListingViewTracker } from "@/components/ListingViewTracker";
import { ShareCardGenerator } from "@/components/ShareCardGenerator";
import { SellerContactButtonGroup } from "@/components/SellerContactButtonGroup";
import { SteamBundleCard } from "@/components/SteamBundleCard";
import { ProfileImageLightbox } from "@/components/ProfileImageLightbox";
import { AdSlot } from "@/components/AdSlot";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const data = await fetchListingByIdWithFallback(id);
  if (!data) return {};
  const { listing } = data;

  const coverUrl = listing.media.find((m) => Boolean(m.url))?.url;
  const priceText =
    listing.status === "sold"
      ? "ปิดการขายแล้ว"
      : listing.priceType === "call"
      ? "โทรสอบถาม"
      : listing.priceType === "show"
      ? "พระโชว์"
      : formatThb(listing.priceThb);
  const ogDesc = `${priceText} · ${listing.description.slice(0, 130)}`;

  return {
    title: listing.title,
    description: ogDesc,
    alternates: { canonical: `/item/${listing.id}` },
    openGraph: {
      title: `${listing.title} | SiamXO`,
      description: ogDesc,
      type: "website",
      ...(coverUrl ? { images: [{ url: coverUrl, alt: listing.title }] } : {}),
    },
    twitter: {
      card: coverUrl ? "summary_large_image" : "summary",
      title: `${listing.title} | SiamXO`,
      description: ogDesc,
      ...(coverUrl ? { images: [coverUrl] } : {}),
    },
  };
}

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [detail, pool, itemBundles] = await Promise.all([
    fetchListingByIdWithFallback(id),
    fetchListingsWithFallback(),
    fetchBundlesForListing(id),
  ]);
  if (!detail) notFound();

  const { listing, seller } = detail;
  const casingRaw = String(listing.attributes.casing ?? "");
  const isUnframed = !casingRaw || casingRaw === "ไม่เลี่ยม";
  const localCraftsmen = isUnframed
    ? await fetchCasingCraftsmenByProvince(listing.province, 3)
    : [];
  const vertical = getActiveVertical();
  const entity = vertical.entities.find((e) => e.slug === listing.entitySlug);
  const anomalyWarning = getPriceAnomalyWarning(listing, entity, seller);
  const sellerMap = new Map(pool.sellers.map((s) => [s.id, s]));

  const related = pool.listings
    .filter(
      (l) =>
        l.id !== listing.id &&
        l.status === "active" &&
        (l.entitySlug === listing.entitySlug || l.region === listing.region)
    )
    .slice(0, 4);

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: listing.title,
    description: listing.description,
    category: entity?.nameTh ?? vertical.nameTh,
    sku: `SXO-${listing.id}`,
    offers: {
      "@type": "Offer",
      url: `https://siamxo.com/item/${listing.id}`,
      priceCurrency: "THB",
      price: listing.priceThb,
      availability:
        listing.status === "sold"
          ? "https://schema.org/SoldOut"
          : "https://schema.org/InStock",
      itemCondition: "https://schema.org/UsedCondition",
      seller: {
        "@type": "Person",
        name: seller.displayName,
      },
    },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "หน้าแรก", item: "https://siamxo.com/" },
      { "@type": "ListItem", position: 2, name: `ตลาด${vertical.nameTh}`, item: `https://siamxo.com${vertical.routeBase}` },
      ...(entity
        ? [
            {
              "@type": "ListItem",
              position: 3,
              name: entity.nameTh,
              item: `https://siamxo.com${vertical.routeBase}/${entity.slug}`,
            },
          ]
        : []),
      {
        "@type": "ListItem",
        position: entity ? 4 : 3,
        name: listing.title,
        item: `https://siamxo.com/item/${listing.id}`,
      },
    ],
  };

  const sellerPlanLimits = getPlanLimits(seller.planTier ?? "free");
  const isSold = listing.status === "sold";
  const attrRows = vertical.attributes
    .map((field) => {
      const raw = listing.attributes[field.key];
      if (raw === undefined || raw === "" || raw === "none") return null;
      const val =
        field.type === "boolean" ? (raw ? "มี" : "ไม่มี") : String(raw);
      return { label: field.label, value: val };
    })
    .filter(Boolean) as { label: string; value: string }[];

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-3 pb-8 sm:px-6 sm:pt-4">
      <ListingViewTracker listingId={listing.id} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />

      {/* Breadcrumbs */}
      <nav className="mb-3 sm:mb-4 flex items-center gap-1.5 overflow-x-auto whitespace-nowrap no-scrollbar rounded-xl bg-white/95 px-3 py-2 text-[13px] text-[#666662] shadow-xs ring-1 ring-black/[0.04]">
        <Link href="/" className="shrink-0 hover:text-[#D4472C]">หน้าแรก</Link>
        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#A8A8A0]" />
        <Link href={vertical.routeBase} className="shrink-0 hover:text-[#D4472C]">ตลาด{vertical.nameTh}</Link>
        {entity ? (
          <>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#A8A8A0]" />
            <Link href={`${vertical.routeBase}/${entity.slug}`} className="shrink-0 hover:text-[#D4472C]">
              {entity.nameTh}
            </Link>
          </>
        ) : null}
        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#A8A8A0]" />
        <span className="truncate max-w-[200px] sm:max-w-[360px] text-[#141413] font-medium">{listing.title}</span>
      </nav>

      {/* Sold Archive Banner (keeps SEO value while protecting buyer UX) */}
      {isSold ? (
        <div className="mb-4 rounded-2xl border border-[#1A1A1A]/15 bg-[#1A1A1A] px-5 py-4 text-white flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold">รายการนี้ปิดการขายแล้ว</p>
            <p className="text-xs text-white/75 mt-0.5">
              เก็บหน้านี้ไว้เป็นข้อมูลอ้างอิงราคากลาง — คุณสามารถเลือกชมรายการรุ่นใกล้เคียงที่ยังเปิดเช่าอยู่ด้านล่างได้ครับ
            </p>
          </div>
          {entity ? (
            <Link
              href={`${vertical.routeBase}/${entity.slug}`}
              className="rounded-full bg-[#C84B31] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A63B24]"
            >
              ดู{entity.nameTh}ที่เปิดเช่าอยู่ →
            </Link>
          ) : null}
        </div>
      ) : null}

      {/* AI Price Anomaly Guardrail */}
      {anomalyWarning ? (
        <div className="mb-4 flex items-start gap-3 rounded-2xl border border-amber-400 bg-amber-50 p-4 text-amber-950">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold">AI แจ้งเตือนความเสี่ยงด้านราคา</p>
            <p className="text-xs mt-1 leading-relaxed">{anomalyWarning}</p>
          </div>
        </div>
      ) : null}

      {/* Main 2-column Detail Layout (left column capped at 580px so 1:1 amulet stage fits comfortably above the fold on Desktop) */}
      <div className="grid gap-6 lg:gap-8 lg:grid-cols-[minmax(0,580px)_1fr]">
        {/* Left: Gallery, Steam-Style Bundle Recommendations & Description */}
        <div className="space-y-6">
          <ListingGallery
            media={listing.media}
            allowHoverZoom={sellerPlanLimits.allowHoverZoom}
          />

          {/* Steam-Style Bundle Recommendation when this item belongs to 1+ active Bundles */}
          {!isSold && itemBundles.length > 0 ? (
            <div className="space-y-3">
              {itemBundles.map((bundle) => (
                <SteamBundleCard
                  key={bundle.id}
                  bundle={bundle}
                  highlightListingId={listing.id}
                  compact
                />
              ))}
            </div>
          ) : null}

          {/* Description */}
          <div className="rounded-xl border border-[#E5E5E0] bg-white p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#141413]">รายละเอียดเพิ่มเติม</h2>
            {Array.isArray((listing.attributes as Record<string, unknown>).blessings) &&
            ((listing.attributes as Record<string, unknown>).blessings as string[]).length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[13px] font-semibold text-[#666662]">เด่นด้าน:</span>
                {((listing.attributes as Record<string, unknown>).blessings as string[]).map(
                  (id) => {
                    const b = getBlessingById(id);
                    if (!b) return null;
                    return (
                      <span
                        key={id}
                        className="rounded-full bg-brand-soft px-3 py-1 text-[12.5px] font-semibold text-brand"
                      >
                        {b.label}
                      </span>
                    );
                  }
                )}
              </div>
            ) : null}
            <p className="text-[16px] text-[#2E2E2B] leading-relaxed whitespace-pre-line">
              {listing.description}
            </p>

            {/* Structured attributes table */}
            <div className="border-t border-[#EFEFEA] pt-4">
              <h3 className="text-[14px] font-bold text-[#555550] mb-3">
                ข้อมูลสเปกพระเครื่อง
              </h3>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-[15.5px]">
                {entity ? (
                  <div className="flex justify-between border-b border-[#F6F2EA] pb-2">
                    <dt className="text-[#78716C]">{vertical.entityLabel}</dt>
                    <dd className="font-semibold text-[#C84B31]">
                      <Link href={`${vertical.routeBase}/${entity.slug}`} className="hover:underline">
                        {entity.nameTh}
                      </Link>
                    </dd>
                  </div>
                ) : null}
                {attrRows.map((row) => (
                  <div key={row.label} className="flex justify-between border-b border-[#F6F2EA] pb-2">
                    <dt className="text-[#78716C]">{row.label}</dt>
                    <dd className="font-medium text-[#1A1A1A]">{row.value}</dd>
                  </div>
                ))}
                <div className="flex justify-between border-b border-[#F6F2EA] pb-2">
                  <dt className="text-[#78716C]">พื้นที่ผู้ขาย</dt>
                  <dd className="font-medium text-[#1A1A1A]">{listing.province}</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>

        {/* Right: Sticky Purchase / Contact & Trust Panel */}
        <div className="space-y-4 lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-xl border border-[#E5E5E0] bg-white p-5 space-y-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#78716C]">
                <span className="rounded-full bg-[#FAF8F3] border border-[#E9E4DA] px-2.5 py-0.5 font-mono">
                  #{listing.id}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5" />
                  {listing.viewCount.toLocaleString("th-TH")} ครั้ง
                </span>
                <span>อัปเดต {formatRelativeThai(listing.lastBumpedAt)}</span>
              </div>

              <h1 className="text-xl sm:text-2xl font-bold text-[#1A1A1A] leading-snug">
                {listing.title}
              </h1>

              <div className="flex flex-wrap items-baseline gap-2 pt-1">
                <span
                  className={`text-3xl font-extrabold tracking-tight ${
                    isSold ? "text-[#78716C] line-through" : "text-[#C84B31]"
                  }`}
                >
                  {listing.priceType === "call"
                    ? "โทรสอบถาม"
                    : listing.priceType === "show"
                    ? "พระโชว์"
                    : formatThb(listing.priceThb)}
                </span>
                {listing.priceType === "negotiable" && !isSold ? (
                  <span className="rounded-full bg-[#FAF8F3] border border-[#E9E4DA] px-2.5 py-0.5 text-xs font-medium text-[#57534E]">
                    ต่อรองได้
                  </span>
                ) : null}
              </div>
            </div>

            {/* Direct Contact Modal (Zero-friction LINE/Phone + Free-shop direct sponsor slot) */}
            {!isSold ? (
              <SellerContactButtonGroup
                seller={seller}
                listingId={listing.id}
                itemTitle={listing.title}
                priceDisplay={
                  listing.priceType === "call"
                    ? "โทรสอบถาม"
                    : listing.priceType === "show"
                    ? "พระโชว์"
                    : formatThb(listing.priceThb)
                }
              />
            ) : null}

            {/* Viral Share Card Generator (PNG + Real QR) */}
            <ShareCardGenerator listing={listing} seller={seller} />

            {/* Cert highlight */}
            {listing.attributes.certificateIssuer &&
            listing.attributes.certificateIssuer !== "none" ? (
              <div className="rounded-xl bg-sage-soft border border-sage-line px-3.5 py-3 text-xs text-ink space-y-2.5">
                <div className="flex items-start gap-2">
                  <ShieldCheck className="h-4 w-4 text-sage-dark shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p>
                      ผู้ขายแนบ{" "}
                      <strong>
                        บัตรรับรองพระแท้ ({String(listing.attributes.certificateIssuer)})
                      </strong>
                      {listing.attributes.certificateNo ? (
                        <span className="ml-1 tabular-nums">
                          · เลขบัตร <strong>{String(listing.attributes.certificateNo)}</strong>
                        </span>
                      ) : null}
                    </p>
                    <p className="text-[11.5px] text-[#4B4B47]">
                      กรุณาตรวจสอบเลขบัตรกับสถาบันโดยตรงก่อนโอนเงิน (SiamXO ไม่ได้ตรวจสอบบัตรแทนผู้ซื้อ)
                    </p>
                  </div>
                </div>
                {Array.isArray(listing.attributes.certificateMedia) &&
                listing.attributes.certificateMedia.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      listing.attributes.certificateMedia as {
                        fullUrl?: string;
                        thumbUrl?: string;
                      }[]
                    )
                      .filter((m) => m?.fullUrl)
                      .map((m, idx) => (
                        <a
                          key={`${m.fullUrl}-${idx}`}
                          href={m.fullUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group relative overflow-hidden rounded-lg bg-white ring-1 ring-black/[0.08] h-28 block"
                        >
                          <img
                            src={m.thumbUrl || m.fullUrl}
                            alt={`บัตรรับรอง หน้า ${idx + 1}`}
                            className="h-full w-full object-contain p-1 group-hover:scale-[1.03] transition"
                          />
                          <span className="absolute bottom-1 left-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white">
                            ดูรูปเต็ม {idx + 1}
                          </span>
                        </a>
                      ))}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Seller Trust Card (beats ENNXO missing ratings/history!) */}
          <div className="rounded-xl border border-[#E5E5E0] bg-white p-4 sm:p-5 space-y-4">
            <div className="flex items-start gap-3.5">
              <div
                className="relative flex h-24 w-24 sm:h-20 sm:w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl text-2xl font-extrabold text-white ring-2 ring-black/[0.06] shadow-xs"
                style={{ backgroundColor: seller.avatarColor }}
              >
                {seller.avatarUrl ? (
                  <ProfileImageLightbox
                    src={seller.avatarUrl}
                    alt={seller.displayName}
                    caption={`รูปโปรไฟล์ · ${seller.displayName}`}
                    kind="avatar"
                    imgClassName="h-full w-full object-cover object-top"
                  />
                ) : (
                  seller.displayName.slice(0, 1)
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1 pt-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Link
                    href={`/shop/${seller.shopSlug}`}
                    className="truncate max-w-full text-base font-bold text-[#141413] hover:text-[#D4472C] transition"
                  >
                    {seller.displayName}
                  </Link>
                  {seller.kycVerified ? (
                    <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-cerulean-soft px-2 py-0.5 text-[10px] font-semibold text-cerulean border border-cerulean-line">
                      <BadgeCheck className="h-3 w-3" />
                      KYC แล้ว
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 border border-amber-200">
                      ยังไม่ KYC
                    </span>
                  )}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#78716C]">
                  <span className="inline-flex items-center gap-0.5">
                    <MapPin className="h-3 w-3" />
                    {seller.province}
                  </span>
                  <span>• {seller.responseRate}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[#FAF8F3] p-3 text-center">
              <div>
                <div className="flex items-center justify-center gap-0.5 text-sm font-bold text-[#1A1A1A]">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {seller.ratingAvg > 0 ? seller.ratingAvg.toFixed(1) : "ใหม่"}
                </div>
                <div className="text-[10px] text-[#78716C]">
                  {seller.reviewCount} รีวิว
                </div>
              </div>
              <div className="border-x border-[#E9E4DA]">
                <div className="text-sm font-bold text-[#1A1A1A]">{seller.completedSales}</div>
                <div className="text-[10px] text-[#78716C]">ปิดดีลแล้ว</div>
              </div>
              <div>
                <div className="text-sm font-bold text-[#1A1A1A]">{seller.joinedDate.slice(0, 7)}</div>
                <div className="text-[10px] text-[#78716C]">เปิดร้านเมื่อ</div>
              </div>
            </div>

            <p className="text-xs text-[#57534E] leading-relaxed">{seller.bio}</p>

            <div className="flex items-center justify-between border-t border-[#F1EDE4] pt-3 text-xs text-[#78716C]">
              <Link href={`/shop/${seller.shopSlug}`} className="font-medium text-[#141413] hover:text-[#D4472C]">
                ดูพระทั้งหมดของร้านนี้ →
              </Link>
              <Link
                href={`/report?listing=${listing.id}`}
                className="inline-flex shrink-0 items-center gap-1 text-[#78716C] hover:text-[#D4472C]"
              >
                <Flag className="h-3 w-3" />
                รายงาน
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Clean Sponsor / AdSense Backfill below item details (hidden for Pro/Premium/Admin shops) */}
      {!isPaidTier(seller.planTier) ? (
        <AdSlot placement="item_bottom" className="mt-8" />
      ) : null}

      {/* Cross-sell: Recommend local casing craftsmen when listing is unframed ("ไม่เลี่ยม") */}
      {isUnframed && !isSold ? (
        <section className="mt-8 card-float p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[16px] font-bold text-ink flex items-center gap-2">
              <Wrench className="h-4.5 w-4.5 text-cerulean" />
              องค์นี้ยังไม่เลี่ยม · แนะนำช่างเลี่ยมกรอบใน{listing.province}
            </h2>
            <Link
              href={`/services?province=${encodeURIComponent(listing.province)}&category=waterproof_casing`}
              className="text-[12.5px] font-semibold text-cerulean hover:underline"
            >
              ดูช่างทั้งหมด →
            </Link>
          </div>
          {localCraftsmen.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-3">
              {localCraftsmen.map((shop) => (
                <Link
                  key={shop.id}
                  href={`/shop/${shop.shopSlug}`}
                  className="rounded-xl bg-[#F7F7F4] p-3.5 hover:bg-cerulean-soft/60 transition space-y-1"
                >
                  <div className="flex items-center gap-1.5 font-bold text-[14px] text-ink">
                    <span className="truncate">{shop.displayName}</span>
                    {shop.kycVerified ? (
                      <BadgeCheck className="h-3.5 w-3.5 text-cerulean shrink-0" />
                    ) : null}
                  </div>
                  <div className="text-[12px] text-[#666662]">
                    {shop.serviceCategories.slice(0, 2).map(getServiceCategoryLabel).join(" · ")}
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-[13px] text-[#666662]">
              ดูรายชื่อช่างเลี่ยมกรอบกันน้ำ / เลี่ยมทองทั่วประเทศได้ที่{" "}
              <Link href="/services" className="font-semibold text-cerulean hover:underline">
                ไดเรกทอรีงานช่าง SiamXO
              </Link>
            </p>
          )}
        </section>
      ) : null}

      {/* Related Active Listings (Premium/Admin shops hide competitor items and only showcase their own shop's items) */}
      {(() => {
        const displayRelated = sellerPlanLimits.hideCompetitorRelated
          ? related.filter((r) => r.sellerId === seller.id)
          : related;
        if (displayRelated.length === 0) return null;
        return (
          <section className="mt-10">
            <h2 className="mb-4 text-xl font-bold text-[#1A1A1A]">
              {sellerPlanLimits.hideCompetitorRelated
                ? `รายการอื่นจากร้าน ${seller.displayName}`
                : "รายการใกล้เคียงที่เปิดเช่าอยู่"}
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
              {displayRelated.map((item) => (
                <ListingCard
                  key={item.id}
                  listing={item}
                  seller={sellerMap.get(item.sellerId) ?? seller}
                />
              ))}
            </div>
          </section>
        );
      })()}
    </div>
  );
}
