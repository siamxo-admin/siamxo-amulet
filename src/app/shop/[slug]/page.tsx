import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BadgeCheck,
  ChevronRight,
  MapPin,
  MessageCircle,
  Phone,
  Star,
} from "lucide-react";
import { MOCK_LISTINGS, MOCK_SELLERS } from "@/data/mock-listings";
import { MOCK_REVIEWS } from "@/data/mock-trust";
import { buildLineUrl } from "@/lib/format";
import { ListingCard } from "@/components/ListingCard";

export function generateStaticParams() {
  return MOCK_SELLERS.map((s) => ({ slug: s.shopSlug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const seller = MOCK_SELLERS.find((s) => s.shopSlug === slug);
  if (!seller) return {};

  return {
    title: `ร้าน${seller.displayName} (${seller.province})`,
    description: seller.bio,
    alternates: { canonical: `/shop/${seller.shopSlug}` },
  };
}

export default async function ShopStorefrontPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const seller = MOCK_SELLERS.find((s) => s.shopSlug === slug);
  if (!seller) notFound();

  const shopListings = MOCK_LISTINGS.filter((l) => l.sellerId === seller.id);
  const activeListings = shopListings.filter((l) => l.status === "active");
  const soldListings = shopListings.filter((l) => l.status === "sold");
  const reviews = MOCK_REVIEWS.filter((r) => r.sellerId === seller.id);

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

      {/* Clean Shop Header Card */}
      <section className="rounded-xl border border-[#E5E5E0] bg-white p-5 sm:p-7">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-4 min-w-0">
            <div
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl text-2xl font-bold text-white"
              style={{ backgroundColor: seller.avatarColor }}
            >
              {seller.displayName.slice(0, 1)}
            </div>
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-semibold text-[#141413]">
                  {seller.displayName}
                </h1>
                {seller.kycVerified ? (
                  <span className="inline-flex items-center gap-1 rounded bg-cerulean-soft border border-cerulean-line px-2 py-0.5 text-xs font-medium text-cerulean">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    ยืนยันตัวตนแล้ว (KYC)
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded bg-amber-50 border border-amber-200 px-2 py-0.5 text-xs font-medium text-amber-800">
                    ยังไม่ยืนยันตัวตน
                  </span>
                )}
              </div>
              <p className="text-sm text-[#666662] max-w-2xl leading-relaxed">{seller.bio}</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-[13px] text-[#666662]">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#888882]" />
                  {seller.province}
                </span>
                <span>เปิดร้าน {seller.joinedDate.slice(0, 7)}</span>
                <span>{seller.responseRate}</span>
                <span className="inline-flex items-center gap-1 font-medium text-[#141413]">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {seller.ratingAvg > 0 ? seller.ratingAvg.toFixed(1) : "ใหม่"} ({seller.reviewCount} รีวิว)
                </span>
                <span>ปิดดีลแล้ว <strong className="text-[#141413]">{seller.completedSales}</strong></span>
              </div>
            </div>
          </div>

          {/* 1-Click Direct Contact */}
          <div className="flex flex-wrap sm:flex-nowrap gap-2 shrink-0">
            <a
              href={buildLineUrl(seller.lineId)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#06C755] px-4 text-[13.5px] font-semibold text-white hover:brightness-95 transition"
            >
              <MessageCircle className="h-4 w-4" />
              ทัก LINE
            </a>
            <a
              href={`tel:${seller.phone}`}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#141413] px-4 text-[13.5px] font-semibold text-white hover:bg-[#2C2C2A] transition"
            >
              <Phone className="h-4 w-4" />
              {seller.phone}
            </a>
          </div>
        </div>
      </section>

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
