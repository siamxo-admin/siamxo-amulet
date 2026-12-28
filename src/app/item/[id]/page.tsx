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
  MessageCircle,
  Phone,
  ShieldCheck,
  Star,
} from "lucide-react";
import { getActiveVertical } from "@/config/verticals";
import { getBlessingById } from "@/data/amulet-auspicious";
import {
  fetchListingByIdWithFallback,
  fetchListingsWithFallback,
} from "@/lib/supabase/data";
import {
  buildLineUrl,
  formatRelativeThai,
  formatThb,
  getPriceAnomalyWarning,
} from "@/lib/format";
import { ListingGallery } from "@/components/ListingGallery";
import { ListingCard } from "@/components/ListingCard";
import { ShareCardGenerator } from "@/components/ShareCardGenerator";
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

  return {
    title: listing.title,
    description: listing.description.slice(0, 155),
    alternates: { canonical: `/item/${listing.id}` },
    openGraph: {
      title: `${listing.title} | SiamXO`,
      description: listing.description.slice(0, 155),
      type: "website",
    },
  };
}

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [detail, pool] = await Promise.all([
    fetchListingByIdWithFallback(id),
    fetchListingsWithFallback(),
  ]);
  if (!detail) notFound();

  const { listing, seller } = detail;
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

  const isSold = listing.status === "sold";
  const attrsRecord = listing.attributes as Record<string, unknown>;
  const isBundle = Boolean(attrsRecord.isBundle);
  const bundleCount = Number(attrsRecord.bundleCount ?? 0);
  const bundleLabel = attrsRecord.bundleLabel ? String(attrsRecord.bundleLabel) : "";
  const bundleItems = Array.isArray(attrsRecord.bundleItems)
    ? attrsRecord.bundleItems.map(String).filter(Boolean)
    : [];
  const pricePerItem =
    isBundle && listing.priceType === "fixed" && bundleCount >= 2 && listing.priceThb > 0
      ? Math.round(listing.priceThb / bundleCount)
      : null;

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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />

      {/* Breadcrumbs */}
      <nav className="mb-3 sm:mb-4 flex flex-wrap items-center gap-1.5 text-sm text-[#666662]">
        <Link href="/" className="hover:text-[#D4472C]">หน้าแรก</Link>
        <ChevronRight className="h-4 w-4 text-[#A8A8A0]" />
        <Link href={vertical.routeBase} className="hover:text-[#D4472C]">ตลาด{vertical.nameTh}</Link>
        {entity ? (
          <>
            <ChevronRight className="h-4 w-4 text-[#A8A8A0]" />
            <Link href={`${vertical.routeBase}/${entity.slug}`} className="hover:text-[#D4472C]">
              {entity.nameTh}
            </Link>
          </>
        ) : null}
        <ChevronRight className="h-4 w-4 text-[#A8A8A0]" />
        <span className="truncate max-w-[340px] text-[#141413] font-medium">{listing.title}</span>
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

      {/* Main 2-column Detail Layout */}
      <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        {/* Left: Gallery & Description */}
        <div className="space-y-6">
          <ListingGallery media={listing.media} />

          {/* Description */}
          <div className="rounded-xl border border-[#E5E5E0] bg-white p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#141413]">รายละเอียดเพิ่มเติม</h2>
            {isBundle ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[14px] font-bold text-amber-950">
                    รายการขายแบบชุด (Bundle)
                    {bundleLabel ? ` · ${bundleLabel}` : ""}
                  </span>
                  {bundleCount >= 2 ? (
                    <span className="rounded-full bg-amber-600 px-2.5 py-0.5 text-[12px] font-semibold text-white">
                      รวม {bundleCount} องค์
                    </span>
                  ) : null}
                </div>
                {bundleItems.length > 0 ? (
                  <ol className="list-decimal list-inside space-y-1 text-[14px] text-amber-950/90">
                    {bundleItems.map((bItem, i) => (
                      <li key={i}>{bItem}</li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-[13px] text-amber-900/85">
                    จำหน่ายยกชุดตามรูปภาพ กรุณาสอบถามรายละเอียดแต่ละองค์เพิ่มเติมกับผู้ขายโดยตรง
                  </p>
                )}
              </div>
            ) : null}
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
                {isBundle ? (
                  <span className="rounded-full bg-amber-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    ขายยกชุด{bundleCount >= 2 ? ` ${bundleCount} องค์` : ""}
                    {bundleLabel ? ` · ${bundleLabel}` : ""}
                  </span>
                ) : null}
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
                {pricePerItem && !isSold ? (
                  <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-semibold text-amber-900 tabular-nums">
                    เฉลี่ย {formatThb(pricePerItem)} / องค์
                  </span>
                ) : null}
                {listing.priceType === "negotiable" && !isSold ? (
                  <span className="rounded-full bg-[#FAF8F3] border border-[#E9E4DA] px-2.5 py-0.5 text-xs font-medium text-[#57534E]">
                    ต่อรองได้
                  </span>
                ) : null}
              </div>
            </div>

            {/* Direct 1-Click CTAs (beats Prapantip plain text & ENNXO missing LINE!) */}
            {!isSold ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <a
                  href={buildLineUrl(seller.lineId)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#06C755] px-4 text-[13px] font-semibold text-white hover:brightness-95 transition"
                >
                  <MessageCircle className="h-4 w-4" />
                  ทัก LINE ({seller.lineId})
                </a>
                <a
                  href={`tel:${seller.phone}`}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#141413] px-4 text-[13px] font-semibold text-white hover:bg-[#2C2C2A] transition"
                >
                  <Phone className="h-4 w-4" />
                  โทร {seller.phone}
                </a>
              </div>
            ) : null}

            {/* Viral Share Card Generator (PNG + Real QR) */}
            <ShareCardGenerator listing={listing} seller={seller} />

            {/* Cert highlight */}
            {listing.attributes.certificateIssuer &&
            listing.attributes.certificateIssuer !== "none" ? (
              <div className="flex items-center gap-2 rounded-xl bg-sage-soft border border-sage-line px-3.5 py-2.5 text-xs text-ink">
                <ShieldCheck className="h-4 w-4 text-sage-dark shrink-0" />
                <span>
                  ระบุว่ามี <strong>บัตรรับรองพระแท้ ({String(listing.attributes.certificateIssuer)})</strong> — ขอดูรูปใบรับรองตัวจริงและเลขบัตรจากผู้ขายก่อนโอน
                </span>
              </div>
            ) : null}
          </div>

          {/* Seller Trust Card (beats ENNXO missing ratings/history!) */}
          <div className="rounded-xl border border-[#E5E5E0] bg-white p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl text-lg font-extrabold text-white"
                style={{ backgroundColor: seller.avatarColor }}
              >
                {seller.avatarUrl ? (
                  <img
                    src={seller.avatarUrl}
                    alt={seller.displayName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  seller.displayName.slice(0, 1)
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <Link
                    href={`/shop/${seller.shopSlug}`}
                    className="truncate text-base font-bold text-[#141413] hover:text-[#D4472C] transition"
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

      {/* Clean Sponsor / AdSense Backfill below item details (never interrupts photos or contact CTAs) */}
      <AdSlot placement="item_bottom" className="mt-8" />

      {/* Related Active Listings */}
      {related.length > 0 ? (
        <section className="mt-10">
          <h2 className="mb-4 text-xl font-bold text-[#1A1A1A]">รายการใกล้เคียงที่เปิดเช่าอยู่</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            {related.map((item) => (
              <ListingCard
                key={item.id}
                listing={item}
                seller={sellerMap.get(item.sellerId) ?? seller}
              />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
