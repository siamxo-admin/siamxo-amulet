import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BadgeCheck,
  ChevronRight,
  Crown,
  ExternalLink,
  MapPin,
  MessageCircle,
  Phone,
  Star,
} from "lucide-react";
import { MOCK_REVIEWS } from "@/data/mock-trust";
import { fetchShopBySlugWithFallback } from "@/lib/supabase/data";
import { buildGoogleMapsEmbedUrl } from "@/lib/google-maps";
import { isPaidTier } from "@/lib/plans";
import { buildLineUrl } from "@/lib/format";
import { ListingCard } from "@/components/ListingCard";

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

  return {
    title: `ร้าน${seller.displayName} (${seller.province})`,
    description: seller.bio || `รวมประกาศพระเครื่องจากร้าน ${seller.displayName} บน SiamXO`,
    alternates: { canonical: `/shop/${seller.shopSlug}` },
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
  const reviews = MOCK_REVIEWS.filter((r) => r.sellerId === seller.id);
  const canShowMap = Boolean(seller.googleMapsUrl && isPaidTier(seller.planTier));
  const mapEmbedUrl = canShowMap
    ? buildGoogleMapsEmbedUrl(
        seller.googleMapsUrl!,
        `${seller.displayName} ${seller.province}`
      )
    : null;

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "หน้าแรก", item: "https://siamxo.com/" },
      { "@type": "ListItem", position: 2, name: seller.displayName, item: `https://siamxo.com/shop/${seller.shopSlug}` },
    ],
  };

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-3 pb-12 sm:px-6 sm:pt-4 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      <nav className="flex items-center gap-1.5 text-sm text-[#666662]">
        <Link href="/" className="hover:text-[#D4472C]">หน้าแรก</Link>
        <ChevronRight className="h-4 w-4 text-[#A8A8A0]" />
        <Link href="/amulet" className="hover:text-[#D4472C]">ตลาดพระเครื่อง</Link>
        <ChevronRight className="h-4 w-4 text-[#A8A8A0]" />
        <span className="font-medium text-[#141413]">{seller.displayName}</span>
      </nav>

      {/* Storefront Header Card with Cover Banner + Shop Avatar */}
      <section className="card-float overflow-hidden">
        <div className="relative z-0 h-36 sm:h-52 w-full bg-gradient-to-r from-[#DCE6EC] via-[#EAECE8] to-[#F3EBE5]">
          {seller.coverUrl ? (
            <img
              src={seller.coverUrl}
              alt={`หน้าปกร้าน ${seller.displayName}`}
              className="h-full w-full object-cover"
            />
          ) : null}
        </div>

        <div className="relative z-10 px-5 pt-4 pb-6 sm:px-7 sm:pb-7">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex flex-col sm:flex-row sm:items-start gap-4 min-w-0">
              <div
                className="relative z-10 -mt-14 sm:-mt-16 flex h-20 w-20 sm:h-24 sm:w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl text-3xl font-bold text-white ring-4 ring-white shadow-md"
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
              <div className="min-w-0 space-y-1.5">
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
                  <p className="text-sm text-[#555550] max-w-2xl leading-relaxed">{seller.bio}</p>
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

            {/* 1-Click Direct Contact */}
            {seller.lineId || seller.phone ? (
              <div className="flex flex-wrap sm:flex-nowrap gap-2 shrink-0">
                {seller.lineId ? (
                  <a
                    href={buildLineUrl(seller.lineId)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#06C755] px-5 text-[13.5px] font-semibold text-white hover:brightness-95 transition"
                  >
                    <MessageCircle className="h-4 w-4" />
                    ทัก LINE
                  </a>
                ) : null}
                {seller.phone ? (
                  <a
                    href={`tel:${seller.phone}`}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-ink px-5 text-[13.5px] font-semibold text-white hover:bg-[#2C2C2A] transition"
                  >
                    <Phone className="h-4 w-4" />
                    {seller.phone}
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* Google Maps Storefront Location Card (Pro / Premium / Admin) */}
      {canShowMap && mapEmbedUrl && seller.googleMapsUrl ? (
        <section className="card-float overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 sm:px-6 border-b border-black/[0.06]">
            <div className="flex items-center gap-2">
              <MapPin className="h-4.5 w-4.5 text-brand" />
              <h2 className="text-[15.5px] font-bold text-ink">
                ตำแหน่งหน้าร้าน ({seller.province})
              </h2>
            </div>
            <a
              href={seller.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-cerulean-soft px-3.5 text-[12.5px] font-semibold text-cerulean hover:bg-cerulean hover:text-white transition"
            >
              <span>เปิดนำทางใน Google Maps</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
          <div className="relative h-56 sm:h-64 w-full bg-[#F2F2EE]">
            <iframe
              src={mapEmbedUrl}
              title={`แผนที่ร้าน ${seller.displayName}`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-full w-full border-0"
            />
          </div>
        </section>
      ) : null}

      {/* Active Listings */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-[#141413]">
          รายการที่เปิดเช่าอยู่ ({activeListings.length})
        </h2>
        {activeListings.length > 0 ? (
          <div className="grid grid-cols-2 gap-x-3.5 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 sm:gap-x-5">
            {activeListings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} seller={seller} />
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-[#DCDCD6] py-12 text-center text-sm text-[#666662]">
            ร้านนี้ยังไม่มีรายการที่เปิดเช่าอยู่ในขณะนี้
          </div>
        )}
      </section>

      {/* Sold Archive for Shop Credibility */}
      {soldListings.length > 0 ? (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-[#141413]">
            ประวัติปิดการขาย ({soldListings.length})
          </h2>
          <div className="grid grid-cols-2 gap-x-3.5 gap-y-6 sm:grid-cols-4 sm:gap-x-5">
            {soldListings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} seller={seller} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Verified Buyer Reviews (beats ENNXO missing reviews!) */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-[#141413]">
          รีวิวจากผู้เช่าบูชา ({reviews.length})
        </h2>
        {reviews.length > 0 ? (
          <div className="divide-y divide-[#E5E5E0] rounded-lg border border-[#E5E5E0] bg-white">
            {reviews.map((rev) => (
              <div key={rev.id} className="p-4 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#141413]">{rev.buyerName}</span>
                    <span className="inline-flex items-center gap-0.5 text-amber-500 text-xs">
                      {"★".repeat(rev.rating)}
                    </span>
                  </div>
                  <p className="text-sm text-[#444440]">{rev.comment}</p>
                </div>
                <span className="shrink-0 text-xs text-[#888882]">{rev.date}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-[#E5E5E0] bg-[#FAFAFA] p-5 text-sm text-[#666662]">
            ยังไม่มีรีวิวสำหรับผู้ขายรายนี้ — แนะนำตรวจสอบเอกสาร KYC และนัดรับหากเป็นดีลมูลค่าสูง
          </div>
        )}
      </section>
    </div>
  );
}
