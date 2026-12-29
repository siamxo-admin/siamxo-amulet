import Link from "next/link";
import { BadgeCheck, Layers, MessageCircle, Plus, Star } from "lucide-react";
import type { BundleView } from "@/types/collectible";
import { buildLineUrl, formatThb } from "@/lib/format";

interface SteamBundleCardProps {
  bundle: BundleView;
  /** Highlight this listing ID with a ★ badge when shown inside /item/[id] */
  highlightListingId?: string;
  /** Compact variant for embedding inside /item/[id] */
  compact?: boolean;
}

export function SteamBundleCard({
  bundle,
  highlightListingId,
  compact = false,
}: SteamBundleCardProps) {
  const lineHref = bundle.seller.lineId ? buildLineUrl(bundle.seller.lineId) : null;

  return (
    <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#1B2B34] via-[#1E333E] to-[#152229] text-white shadow-[0_10px_28px_rgba(16,32,40,0.22)] ring-1 ring-white/10">
      <div className={compact ? "p-4 sm:p-5 space-y-3.5" : "p-5 sm:p-6 space-y-4"}>
        {/* Header Row */}
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/bundles/${bundle.id}`}
                className={`${
                  compact ? "text-[16.5px] sm:text-[18px]" : "text-[18px] sm:text-[21px]"
                } font-bold tracking-tight text-white hover:text-[#8BE0F2] transition leading-snug`}
              >
                {bundle.title}
              </Link>
              <span className="inline-flex items-center gap-1 rounded-md bg-[#34A4BE]/25 px-2 py-0.5 text-[11px] font-bold tracking-wider text-[#8BE0F2] ring-1 ring-[#8BE0F2]/30">
                <Layers className="h-3 w-3" />
                BUNDLE
              </span>
            </div>
            <p className="text-[13px] text-[#B7CBD4]">
              เช่ายกชุด {bundle.items.length} องค์ ประหยัด{" "}
              <strong className="text-[#A8F08D]">{bundle.discountPct}%</strong>{" "}
              (ลดทันที {formatThb(bundle.discountThb)})
            </p>
          </div>

          <Link
            href={`/shop/${bundle.seller.shopSlug}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[12px] font-medium text-white/90 hover:bg-white/15 transition shrink-0"
          >
            {bundle.seller.kycVerified ? (
              <BadgeCheck className="h-3.5 w-3.5 text-[#8BE0F2] shrink-0" />
            ) : null}
            <span className="truncate max-w-[150px]">{bundle.seller.displayName}</span>
          </Link>
        </div>

        {/* Steam-style Thumbnail Rail of Actual Included Amulets */}
        <div className="rounded-xl bg-black/30 p-2.5 sm:p-3 ring-1 ring-white/[0.06]">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {bundle.items.map((item, idx) => {
              const isCurrent =
                Boolean(highlightListingId) &&
                (item.id === highlightListingId || item.dbId === highlightListingId);
              return (
                <div key={item.dbId} className="flex items-center gap-2 shrink-0">
                  <Link
                    href={`/item/${item.id}`}
                    title={`${item.title} (${formatThb(item.priceThb)})`}
                    className={`group relative block overflow-hidden rounded-lg bg-[#0F181D] transition ${
                      compact ? "w-[88px] sm:w-[98px]" : "w-[104px] sm:w-[116px]"
                    } ${
                      isCurrent
                        ? "ring-2 ring-amber-400 shadow-md"
                        : "ring-1 ring-white/15 hover:ring-[#8BE0F2]"
                    }`}
                  >
                    <div className="relative aspect-square w-full overflow-hidden bg-[#131F25]">
                      {item.thumbUrl ? (
                        <img
                          src={item.thumbUrl}
                          alt={item.title}
                          className="h-full w-full object-cover group-hover:scale-105 transition duration-200"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[11px] text-white/40 px-2 text-center">
                          ไม่มีรูป
                        </div>
                      )}
                      {isCurrent ? (
                        <span
                          title="องค์ที่คุณกำลังดูอยู่"
                          className="absolute left-1 top-1 inline-flex items-center gap-0.5 rounded bg-amber-400 px-1.5 py-0.5 text-[9.5px] font-bold text-[#1A1A18] shadow-xs"
                        >
                          <Star className="h-2.5 w-2.5 fill-current" />
                          องค์นี้
                        </span>
                      ) : null}
                    </div>
                    <div className="px-1.5 py-1 bg-black/55">
                      <p className="truncate text-[11px] font-medium text-white/90">
                        {item.title}
                      </p>
                      <p className="text-[10.5px] font-semibold tabular-nums text-[#8BE0F2]">
                        {formatThb(item.priceThb)}
                      </p>
                    </div>
                  </Link>
                  {idx < bundle.items.length - 1 ? (
                    <Plus className="h-4 w-4 text-white/35 shrink-0" />
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Steam-style Pricing & Action Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
          {bundle.description ? (
            <p className="text-[12.5px] text-[#B7CBD4] line-clamp-1 flex-1 min-w-[180px]">
              {bundle.description}
            </p>
          ) : (
            <div className="hidden sm:block flex-1" />
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 ml-auto">
            <Link
              href={`/bundles/${bundle.id}`}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-[#2A7B96] px-3.5 text-[13px] font-semibold text-white hover:bg-[#328FAE] transition"
            >
              ดูรายละเอียดชุด
            </Link>

            {/* Discount + Struck-Through Original + Prominent Promo Price Block */}
            <div className="inline-flex h-12 items-center overflow-hidden rounded-xl bg-black/50 ring-1 ring-[#9BF0B1]/30 shadow-md">
              {bundle.discountPct > 0 ? (
                <span className="flex h-full items-center bg-[#5A9A27] px-3 text-[16px] font-extrabold tabular-nums text-white">
                  -{bundle.discountPct}%
                </span>
              ) : null}
              <div className="flex flex-col justify-center px-3.5 leading-tight text-right">
                <span className="text-[11px] text-white/55 line-through tabular-nums">
                  {formatThb(bundle.originalTotalThb)}
                </span>
                <span className="text-[18px] sm:text-[20px] font-extrabold text-[#C9FF9B] tabular-nums leading-none mt-0.5">
                  {formatThb(bundle.bundlePriceThb)}
                </span>
              </div>
              {lineHref ? (
                <a
                  href={lineHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-full items-center gap-1.5 bg-[#06C755] px-4 text-[13.5px] font-bold text-white hover:brightness-105 transition"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" />
                  <span className="hidden sm:inline">ทัก LINE เช่าชุด</span>
                  <span className="sm:hidden">ทัก LINE</span>
                </a>
              ) : (
                <Link
                  href={`/bundles/${bundle.id}`}
                  className="inline-flex h-full items-center bg-brand px-4 text-[13.5px] font-bold text-white hover:bg-brand-dark transition"
                >
                  เช่ายกชุด
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
