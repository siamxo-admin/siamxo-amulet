import Link from "next/link";
import { BadgeCheck, MapPin, ShieldCheck, Sparkles } from "lucide-react";
import type { Listing, Seller } from "@/types/collectible";
import { formatRelativeThai, formatThb } from "@/lib/format";
import { AmuletVisual } from "./AmuletVisual";
import { FavoriteButton } from "./FavoriteButton";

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
      className={`group flex flex-col overflow-hidden rounded-2xl border bg-white transition duration-200 hover:-translate-y-0.5 hover:border-[#D4472C] hover:shadow-lg hover:shadow-slate-900/5 ${
        listing.isFeatured && !isSold
          ? "border-[#D4A017]/70 ring-1 ring-[#D4A017]/15"
          : "border-slate-200"
      }`}
    >
      {/* 5:4 Flush Image Header (clean reference rhythm) */}
      <div className="relative">
        <AmuletVisual media={listing.media[0]} aspectClass="aspect-[5/4]" compact />

        {/* Top-left solid pill badges */}
        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          {isSold ? (
            <span className="rounded-full bg-slate-900/90 px-2.5 py-0.5 text-[11px] font-semibold text-white">
              ปิดการขายแล้ว
            </span>
          ) : listing.isFeatured ? (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#D4472C] px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm">
              <Sparkles className="h-3 w-3" />
              แนะนำ
            </span>
          ) : null}

          {hasCert && !isSold ? (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm">
              <ShieldCheck className="h-3 w-3" />
              มีบัตรรับรอง
            </span>
          ) : null}
        </div>

        {/* Top-right favorite heart toggle */}
        <div className="absolute right-2.5 top-2.5">
          <FavoriteButton listingId={listing.id} />
        </div>
      </div>

      {/* Card metadata */}
      <div className="flex flex-1 flex-col p-3.5">
        <h3 className="line-clamp-2 text-[14px] font-semibold text-[#1E293B] leading-snug group-hover:text-[#D4472C] transition min-h-[2.7em]">
          {listing.title}
        </h3>

        <div className="mt-1.5 flex flex-wrap gap-1">
          {material ? (
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
              {String(material)}
            </span>
          ) : null}
          {yearBe ? (
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
              ปี {String(yearBe)}
            </span>
          ) : null}
        </div>

        {/* Large bold vermilion price */}
        <div className="mt-auto pt-3">
          <span
            className={`text-lg font-bold tracking-tight ${
              isSold ? "text-slate-400 line-through" : "text-[#D4472C]"
            }`}
          >
            {listing.priceType === "call"
              ? "โทรสอบถาม"
              : listing.priceType === "show"
              ? "พระโชว์"
              : formatThb(listing.priceThb)}
          </span>
        </div>

        {/* Footer meta row: province + seller KYC + timestamp */}
        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
          <span className="flex items-center gap-1 truncate">
            {seller.kycVerified ? (
              <BadgeCheck className="h-3.5 w-3.5 text-sky-600 shrink-0" />
            ) : (
              <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
            )}
            <span className="truncate">{listing.province}</span>
          </span>
          <span className="shrink-0 text-slate-400">
            {formatRelativeThai(listing.lastBumpedAt)}
          </span>
        </div>
      </div>
    </Link>
  );
}
