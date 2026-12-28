import Link from "next/link";
import { BadgeCheck, Layers } from "lucide-react";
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
  const isBundle = Boolean(listing.attributes.isBundle);
  const bundleCount = Number(listing.attributes.bundleCount ?? 0);
  const bundleLabel = listing.attributes.bundleLabel
    ? String(listing.attributes.bundleLabel)
    : "";

  const metaLine = [
    isBundle && bundleLabel ? bundleLabel : "",
    material ? String(material) : "",
    yearBe ? `ปี ${yearBe}` : "",
    hasCert ? `บัตร${String(listing.attributes.certificateIssuer)}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Link
      href={`/item/${listing.id}`}
      className="group card-float card-float-hover flex flex-col p-2.5"
    >
      {/* Clean borderless gallery image tile inside soft floating card */}
      <div className="relative overflow-hidden rounded-xl bg-[#F4F4F1]">
        <AmuletVisual media={listing.media[0]} aspectClass="aspect-square" compact />

        {/* Max 1 quiet badge on photo */}
        {isSold ? (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-ink/85 px-2.5 py-0.5 text-[10.5px] font-medium text-white backdrop-blur-sm">
            ปิดการขายแล้ว
          </span>
        ) : isBundle ? (
          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-amber-600/95 px-2.5 py-0.5 text-[10.5px] font-semibold text-white shadow-sm backdrop-blur-xs">
            <Layers className="h-3 w-3" />
            {bundleCount >= 2 ? `ชุด ${bundleCount} องค์` : "ขายยกชุด"}
          </span>
        ) : listing.isFeatured ? (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-sage-dark px-2.5 py-0.5 text-[10.5px] font-semibold text-white shadow-sm">
            แนะนำ
          </span>
        ) : null}

        {/* Minimal heart toggle */}
        <div className="absolute right-2 top-2">
          <FavoriteButton listingId={listing.id} />
        </div>
      </div>

      {/* Clear, readable typographic metadata for all ages */}
      <div className="flex flex-1 flex-col px-1.5 pt-3 pb-1">
        <h3 className="line-clamp-2 text-[15px] font-semibold text-ink leading-[1.42] group-hover:text-brand transition min-h-[2.85em]">
          {listing.title}
        </h3>

        {metaLine ? (
          <p className="mt-1 truncate text-[13px] text-[#555550]">{metaLine}</p>
        ) : null}

        <div className="mt-2.5 flex items-baseline justify-between gap-2">
          <span className="text-[12px] text-[#787872] shrink-0">
            {formatRelativeThai(listing.lastBumpedAt)}
          </span>
          <span
            className={`text-[17.5px] font-bold tabular-nums tracking-tight text-right ${
              isSold ? "text-[#888882] line-through" : "text-ink"
            }`}
          >
            {listing.priceType === "call"
              ? "โทรสอบถาม"
              : listing.priceType === "show"
              ? "พระโชว์"
              : formatThb(listing.priceThb)}
          </span>
        </div>

        <div className="mt-2 flex items-center gap-1.5 border-t border-black/[0.05] pt-2 text-[12.5px] text-[#555550] truncate">
          {seller.kycVerified ? (
            <BadgeCheck className="h-3.5 w-3.5 text-cerulean shrink-0" />
          ) : null}
          <span className="truncate font-medium">{seller.displayName}</span>
          <span className="text-[#C0C0B8]">·</span>
          <span className="shrink-0 text-[#787872]">{listing.province}</span>
        </div>
      </div>
    </Link>
  );
}
