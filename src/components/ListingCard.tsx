import Link from "next/link";
import { BadgeCheck, MapPin, ShieldCheck, Sparkles } from "lucide-react";
import type { Listing, Seller } from "@/types/collectible";
import { formatRelativeThai, formatThb } from "@/lib/format";
import { AmuletVisual } from "./AmuletVisual";

interface ListingCardProps {
  listing: Listing;
  seller: Seller;
}

export function ListingCard({ listing, seller }: ListingCardProps) {
  const hasCert =
    listing.attributes.certificateIssuer &&
    listing.attributes.certificateIssuer !== "none";
  const yearBe = listing.attributes.yearBe;
  const material = listing.attributes.material;
  const isSold = listing.status === "sold";

  return (
    <Link
      href={`/item/${listing.id}`}
      className={`group flex flex-col overflow-hidden rounded-2xl border bg-white transition hover:-translate-y-0.5 hover:shadow-md ${
        listing.isFeatured && !isSold
          ? "border-[#D4A017]/60 ring-1 ring-[#D4A017]/20"
          : "border-[#E9E4DA]"
      }`}
    >
      {/* Visual container */}
      <div className="relative">
        <AmuletVisual media={listing.media[0]} aspectClass="aspect-square" compact />

        {/* Top-left badge stack */}
        <div className="absolute left-2 top-2 flex flex-wrap gap-1">
          {isSold ? (
            <span className="rounded-full bg-[#1A1A1A]/85 px-2.5 py-0.5 text-[11px] font-semibold text-white">
              ปิดการขายแล้ว
            </span>
          ) : listing.isFeatured ? (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#D4A017] px-2.5 py-0.5 text-[11px] font-semibold text-[#1A1A1A] shadow-sm">
              <Sparkles className="h-3 w-3" />
              แนะนำ
            </span>
          ) : null}

          {hasCert && !isSold ? (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-700/90 px-2 py-0.5 text-[10px] font-semibold text-white">
              <ShieldCheck className="h-3 w-3" />
              มีบัตรรับรอง
            </span>
          ) : null}
        </div>
      </div>

      {/* Card body */}
      <div className="flex flex-1 flex-col p-3">
        <h3 className="line-clamp-2 text-sm font-medium text-[#1A1A1A] leading-snug group-hover:text-[#C84B31] transition min-h-[2.6em]">
          {listing.title}
        </h3>

        {/* Structured chips */}
        <div className="mt-2 flex flex-wrap gap-1">
          {material ? (
            <span className="rounded-md bg-[#FAF8F3] px-1.5 py-0.5 text-[11px] text-[#57534E] border border-[#E9E4DA]">
              {String(material)}
            </span>
          ) : null}
          {yearBe ? (
            <span className="rounded-md bg-[#FAF8F3] px-1.5 py-0.5 text-[11px] text-[#57534E] border border-[#E9E4DA]">
              ปี {String(yearBe)}
            </span>
          ) : null}
        </div>

        {/* Price */}
        <div className="mt-auto pt-3 flex items-baseline justify-between gap-2">
          <span
            className={`text-base font-bold tracking-tight ${
              isSold ? "text-[#78716C] line-through" : "text-[#C84B31]"
            }`}
          >
            {listing.priceType === "call"
              ? "โทรสอบถาม"
              : listing.priceType === "show"
              ? "พระโชว์"
              : formatThb(listing.priceThb)}
          </span>
          <span className="text-[11px] text-[#78716C] shrink-0">
            {formatRelativeThai(listing.lastBumpedAt)}
          </span>
        </div>

        {/* Seller trust & province row */}
        <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#F1EDE4] pt-2 text-[11px] text-[#57534E]">
          <span className="flex items-center gap-1 truncate">
            {seller.kycVerified ? (
              <BadgeCheck className="h-3.5 w-3.5 text-sky-600 shrink-0" />
            ) : null}
            <span className="truncate">{seller.displayName}</span>
          </span>
          <span className="flex items-center gap-0.5 shrink-0 text-[#78716C]">
            <MapPin className="h-3 w-3" />
            {listing.province}
          </span>
        </div>
      </div>
    </Link>
  );
}
