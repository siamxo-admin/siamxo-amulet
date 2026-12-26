import Link from "next/link";
import { BadgeCheck } from "lucide-react";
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

  const metaLine = [
    material ? String(material) : "",
    yearBe ? `ปี ${yearBe}` : "",
    hasCert ? `บัตร${String(listing.attributes.certificateIssuer)}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Link href={`/item/${listing.id}`} className="group flex flex-col">
      {/* Clean unbordered gallery image tile (Chrono24 / Mercari / Airbnb style!) */}
      <div className="relative overflow-hidden rounded-lg border border-[#ECECE7] bg-[#F7F7F5] transition group-hover:border-[#C8C8C0]">
        <AmuletVisual media={listing.media[0]} aspectClass="aspect-square" compact />

        {/* Max 1 quiet badge on photo */}
        {isSold ? (
          <span className="absolute left-2 top-2 rounded bg-[#141413]/85 px-1.5 py-0.5 text-[10px] font-medium text-white">
            ปิดการขายแล้ว
          </span>
        ) : listing.isFeatured ? (
          <span className="absolute left-2 top-2 rounded bg-white/95 border border-[#E5E5E0] px-1.5 py-0.5 text-[10px] font-semibold text-[#141413]">
            แนะนำ
          </span>
        ) : null}

        {/* Minimal heart toggle */}
        <div className="absolute right-2 top-2">
          <FavoriteButton listingId={listing.id} />
        </div>
      </div>

      {/* Tight, crisp, zero-clutter typographic metadata */}
      <div className="flex flex-1 flex-col pt-2.5">
        <h3 className="line-clamp-2 text-[13.5px] font-medium text-[#141413] leading-[1.4] group-hover:text-[#D4472C] transition min-h-[2.8em]">
          {listing.title}
        </h3>

        {metaLine ? (
          <p className="mt-1 truncate text-[12px] text-[#666662]">{metaLine}</p>
        ) : null}

        <div className="mt-1.5 flex items-baseline justify-between gap-2">
          <span className="text-[11px] text-[#888882] shrink-0">
            {formatRelativeThai(listing.lastBumpedAt)}
          </span>
          <span
            className={`text-[15.5px] font-semibold tabular-nums tracking-tight text-right ${
              isSold ? "text-[#888882] line-through" : "text-[#141413]"
            }`}
          >
            {listing.priceType === "call"
              ? "โทรสอบถาม"
              : listing.priceType === "show"
              ? "พระโชว์"
              : formatThb(listing.priceThb)}
          </span>
        </div>

        <div className="mt-1 flex items-center gap-1 text-[11.5px] text-[#666662] truncate">
          {seller.kycVerified ? (
            <BadgeCheck className="h-3.5 w-3.5 text-sky-600 shrink-0" />
          ) : null}
          <span className="truncate">{seller.displayName}</span>
          <span className="text-[#B8B8B2]">·</span>
          <span className="shrink-0 text-[#888882]">{listing.province}</span>
        </div>
      </div>
    </Link>
  );
}
