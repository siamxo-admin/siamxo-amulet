import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  BadgeCheck,
  Crown,
  ExternalLink,
  MapPin,
  MessageCircle,
  Phone,
  Star,
} from "lucide-react";
import { fetchShopBySlugWithFallback } from "@/lib/supabase/data";
import { isPaidTier } from "@/lib/plans";
import { buildLineUrl, formatThaiPhone } from "@/lib/format";
import { ListingCard } from "@/components/ListingCard";
import { ShopReviewsSection } from "@/components/ShopReviewsSection";
import { ProfileImageLightbox } from "@/components/ProfileImageLightbox";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await fetchShopBySlugWithFallback(slug);
  if (!data) return {};
  const { seller } = data;
  const shopLabel = seller.displayName.startsWith("ร้าน")
    ? seller.displayName
    : `ร้าน${seller.displayName}`;
  const title = `${shopLabel} (${seller.province})`;
  const description =
    seller.bio || `รวมประกาศพระเครื่องจาก${shopLabel} บน SiamXO`;
  const ogImage = seller.coverUrl || seller.avatarUrl || "/images/hero-scan-v2.jpg";

  return {
    title,
    description,
    alternates: { canonical: `/shop/${seller.shopSlug}` },
    openGraph: {
      type: "website",
      locale: "th_TH",
      siteName: "SiamXO",
      title: `${title} | SiamXO`,
      description,
      images: [{ url: ogImage, alt: shopLabel }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | SiamXO`,
      description,
      images: [ogImage],
    },
  };
}

export default async function ShopStorefrontPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await fetchShopBySlugWithFallback(slug);
  if (!data) notFound();

  const { seller, listings: shopListings } = data;
  const activeListings = shopListings.filter((l) => l.status === "active");
  const soldListings = shopListings.filter((l) => l.status === "sold");
  const canShowMap = Boolean(seller.googleMapsUrl && isPaidTier(seller.planTier));

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "หน้าแรก", item: "https://siamxo.com/" },
      { "@type": "ListItem", position: 2, name: seller.displayName, item: `https://siamxo.com/shop/${seller.shopSlug}` },
    ],
  };

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-4 pb-12 sm:px-6 space-y-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      {/* Storefront Header Card with Cover Banner + Shop Avatar */}
      <section className="card-float overflow-hidden">
        <div className="relative z-0 h-44 sm:h-52 lg:h-56 w-full bg-gradient-to-r from-[#DCE6EC] via-[#EAECE8] to-[#F3EBE5]">
          {seller.coverUrl ? (
            <ProfileImageLightbox
              src={seller.coverUrl}
              alt={`หน้าปกร้าน ${seller.displayName}`}
              caption={`รูปปกร้าน · ${seller.displayName}`}
              kind="cover"
              imgClassName="h-full w-full object-cover"
            />
          ) : null}
        </div>

        <div className="relative z-10 px-4 pt-3 pb-5 sm:px-7 sm:pt-4 sm:pb-7">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex flex-col sm:flex-row sm:items-start gap-3.5 sm:gap-5 min-w-0">
              <div
                className="relative z-10 -mt-20 sm:-mt-24 lg:-mt-28 flex h-36 w-36 sm:h-36 sm:w-36 lg:h-40 lg:w-40 shrink-0 items-center justify-center overflow-hidden rounded-2xl text-5xl font-bold text-white ring-4 ring-white shadow-lg"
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
              <div className="min-w-0 space-y-1.5 sm:pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-bold text-ink">
                    {seller.displayName}
                  </h1>
                  {seller.planTier === "premium_plus" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-2xs">
                      <Crown className="h-3 w-3" />
                      Premium+ Shop
                    </span>
                  ) : seller.planTier === "premium" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-2xs">
                      <Crown className="h-3 w-3" />
                      Premium Shop
                    </span>
                  ) : seller.planTier === "pro" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-cerulean px-2.5 py-0.5 text-[11px] font-semibold text-white">
                      <Crown className="h-3 w-3" />
                      Pro Shop
                    </span>
                  ) : null}
                  {seller.kycVerified ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-cerulean-soft px-2.5 py-0.5 text-xs font-semibold text-cerulean">
                      <BadgeCheck className="h-3.5 w-3.5" />
                      ยืนยันตัวตนแล้ว (KYC)
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                      ยังไม่ยืนยันตัวตน
                    </span>
                  )}
                </div>
                {seller.bio ? (
                  <p className="whitespace-pre-line text-[14px] text-[#4B4B47] max-w-2xl leading-relaxed">
                    {seller.bio}
                  </p>
                ) : null}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-[13px] text-[#666662]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#888882]" />
                    {seller.province}
                  </span>
                  <span>เปิดร้าน {seller.joinedDate.slice(0, 7)}</span>
                  <span className="inline-flex items-center gap-1 font-medium text-ink">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {seller.ratingAvg > 0 ? seller.ratingAvg.toFixed(1) : "ใหม่"} ({seller.reviewCount} รีวิว)
                  </span>
                  <span>
                    ปิดดีลแล้ว <strong className="text-ink">{seller.completedSales}</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* 1-Click Direct Contact + Storefront Map Button */}
            {seller.lineId || seller.phone || (canShowMap && seller.googleMapsUrl) ? (
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 w-full lg:w-auto shrink-0">
                {seller.lineId ? (
                  <a
                    href={buildLineUrl(seller.lineId)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#06C755] px-4 sm:px-5 text-[13.5px] font-semibold text-white hover:brightness-95 transition"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" />
                    ทัก LINE
                  </a>
                ) : null}
                {seller.phone ? (
                  <a
                    href={`tel:${seller.phone}`}
                    className="inline-flex h-10 items-center justify-center gap-1.5 sm:gap-2 rounded-full bg-ink px-4 sm:px-5 text-[13px] sm:text-[13.5px] font-semibold text-white hover:bg-[#2C2C2A] transition tabular-nums"
                  >
                    <Phone className="h-4 w-4 shrink-0" />
                    {formatThaiPhone(seller.phone)}
                  </a>
                ) : null}
                {canShowMap && seller.googleMapsUrl ? (
                  <a
                    href={seller.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="col-span-2 sm:col-span-1 inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-cerulean-soft px-4 text-[13.5px] font-semibold text-cerulean hover:bg-cerulean hover:text-white transition"
                  >
                    <MapPin className="h-4 w-4 shrink-0" />
                    แผนที่ร้าน
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* Active Listings */}
      <section className="space-y-4">
        <div className="card-float px-5 py-3 flex items-center justify-between gap-2">
          <h2 className="text-[17px] font-bold text-[#141413]">
            รายการที่เปิดเช่าอยู่ ({activeListings.length})
          </h2>
        </div>
        {activeListings.length > 0 ? (
          <div className="grid grid-cols-2 gap-x-3.5 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 sm:gap-x-5">
            {activeListings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} seller={seller} />
            ))}
          </div>
        ) : (
          <div className="card-float py-12 text-center text-sm text-[#666662]">
            ร้านนี้ยังไม่มีรายการที่เปิดเช่าอยู่ในขณะนี้
          </div>
        )}
      </section>

      {/* Sold Archive for Shop Credibility */}
      {soldListings.length > 0 ? (
        <section className="space-y-4">
          <div className="card-float px-5 py-3">
            <h2 className="text-[17px] font-bold text-[#141413]">
              ประวัติปิดการขาย ({soldListings.length})
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-x-3.5 gap-y-6 sm:grid-cols-4 sm:gap-x-5">
            {soldListings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} seller={seller} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Verified Buyer Reviews */}
      <ShopReviewsSection
        sellerId={seller.id}
        soldListings={soldListings.map((l) => ({ id: l.id, title: l.title }))}
      />
    </div>
  );
}
