import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  BadgeCheck,
  ChevronRight,
  ExternalLink,
  Layers,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { fetchBundleById } from "@/lib/supabase/bundles";
import { isPaidTier } from "@/lib/plans";
import { formatThb } from "@/lib/format";
import { SellerContactButtonGroup } from "@/components/SellerContactButtonGroup";
import { BundleShareCardGenerator } from "@/components/BundleShareCardGenerator";
import { AdSlot } from "@/components/AdSlot";
import { ProfileImageLightbox } from "@/components/ProfileImageLightbox";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const bundle = await fetchBundleById(id);
  if (!bundle) return { title: "ไม่พบชุดสินค้า" };
  const title = `${bundle.title} (ประหยัด ${bundle.discountPct}%) — จัดชุดสุดคุ้ม`;
  const description = `เช่ายกชุด ${bundle.items.length} องค์ ราคาพิเศษ ${formatThb(bundle.bundlePriceThb)} จากปกติ ${formatThb(bundle.originalTotalThb)} โดย ${bundle.seller.displayName}`;
  const ogImage =
    bundle.items.find((it) => it.thumbUrl)?.thumbUrl ||
    bundle.seller.coverUrl ||
    bundle.seller.avatarUrl ||
    "/images/hero-scan-v2.jpg";
  return {
    title,
    description,
    alternates: { canonical: `/bundles/${bundle.id}` },
    openGraph: {
      type: "website",
      locale: "th_TH",
      siteName: "SiamXO",
      title: `${title} | SiamXO`,
      description,
      images: [{ url: ogImage, alt: bundle.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | SiamXO`,
      description,
      images: [ogImage],
    },
  };
}

export default async function BundleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const bundle = await fetchBundleById(id);
  if (!bundle) notFound();

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-4 pb-14 sm:px-6 space-y-6">
      {/* Breadcrumbs */}
      <nav className="flex flex-wrap items-center gap-1.5 text-sm text-[#666662]">
        <Link href="/" className="hover:text-brand">หน้าแรก</Link>
        <ChevronRight className="h-4 w-4 text-[#A8A8A0]" />
        <Link href="/bundles" className="hover:text-brand">จัดชุดสุดคุ้ม (Bundle)</Link>
        <ChevronRight className="h-4 w-4 text-[#A8A8A0]" />
        <span className="truncate max-w-[320px] font-medium text-ink">{bundle.title}</span>
      </nav>

      {/* Unavailable Warning Banner */}
      {!bundle.isAvailable ? (
        <div className="flex items-start gap-3 rounded-2xl bg-amber-50 border border-amber-300 px-5 py-4 text-amber-950">
          <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="text-[14.5px] font-bold">
              ชุดโปรโมชันนี้ไม่พร้อมจำหน่ายแล้ว
            </p>
            <p className="text-[13px] mt-0.5 text-amber-900">
              {bundle.unavailableReason ?? "บางรายการในชุดนี้ถูกปิดการขายแล้ว"} — คุณยังสามารถคลิกดูรายการที่เปิดเช่าอยู่ด้านล่างหรือเลือกชมชุดอื่นได้ครับ
            </p>
          </div>
        </div>
      ) : null}

      <div className="grid gap-7 lg:grid-cols-[1.35fr_1fr] lg:items-start">
        {/* LEFT: Included Amulets Breakdown */}
        <div className="space-y-5">
          {/* Dark Steam-inspired Header Summary */}
          <div className="rounded-2xl bg-gradient-to-br from-[#1B2B34] via-[#1E333E] to-[#152229] p-6 text-white shadow-md space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-[#34A4BE]/25 px-2.5 py-0.5 text-[11.5px] font-bold tracking-wider text-[#8BE0F2] ring-1 ring-[#8BE0F2]/30">
                <Layers className="h-3.5 w-3.5" />
                BUNDLE · {bundle.items.length} องค์
              </span>
              {bundle.discountPct > 0 ? (
                <span className="rounded-md bg-[#4C7A27] px-2.5 py-0.5 text-[12px] font-extrabold text-[#C9FF9B]">
                  ประหยัด {bundle.discountPct}% (-{formatThb(bundle.discountThb)})
                </span>
              ) : null}
            </div>
            <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight leading-snug">
              {bundle.title}
            </h1>
            {bundle.description ? (
              <p className="text-[14.5px] text-[#C8D9E1] leading-relaxed whitespace-pre-line">
                {bundle.description}
              </p>
            ) : null}
          </div>

          {/* Individual Items List */}
          <div className="card-float p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[17px] font-bold text-ink">
                รายการทั้งหมดในชุดนี้ ({bundle.items.length} องค์)
              </h2>
              <span className="text-[12.5px] text-[#666662]">
                คลิกดูรูปขยายและรายละเอียดแต่ละองค์ได้
              </span>
            </div>

            <div className="divide-y divide-black/[0.06]">
              {bundle.items.map((item, idx) => (
                <Link
                  key={item.dbId}
                  href={`/item/${item.id}`}
                  className="group flex items-center gap-4 py-3.5 first:pt-1 last:pb-1 hover:bg-[#FAF9F7] -mx-2 px-2 rounded-xl transition"
                >
                  <span className="hidden sm:inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F2F2EE] text-[12px] font-bold text-[#555550]">
                    {idx + 1}
                  </span>
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#F4F4F1] ring-1 ring-black/[0.06]">
                    {item.thumbUrl ? (
                      <img
                        src={item.thumbUrl}
                        alt={item.title}
                        className="h-full w-full object-cover group-hover:scale-105 transition duration-200"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[11px] text-[#888882]">
                        ไม่มีรูป
                      </div>
                    )}
                    {item.status !== "active" ? (
                      <span className="absolute inset-0 flex items-center justify-center bg-black/60 text-[10.5px] font-bold text-white">
                        ปิดการขาย
                      </span>
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <h3 className="text-[15px] font-semibold text-ink group-hover:text-brand transition line-clamp-2">
                      {item.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#666662]">
                      <span>{item.province}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-0.5 text-cerulean font-medium">
                        ดูรูปและรายละเอียดองค์นี้
                        <ExternalLink className="h-3 w-3" />
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[11px] text-[#787872]">ราคาแยกเดี่ยว</div>
                    <div className="text-[15.5px] font-bold tabular-nums text-ink">
                      {formatThb(item.priceThb)}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT: Sticky Price Comparison + Contact + Seller Card */}
        <div className="space-y-4 lg:sticky lg:top-24">
          <div className="card-float p-5 sm:p-6 space-y-4">
            <h2 className="text-[15px] font-bold text-ink">สรุปราคาจัดชุดสุดคุ้ม</h2>

            <dl className="space-y-2 text-[14px] border-b border-black/[0.06] pb-4">
              <div className="flex justify-between gap-2 text-[#555550]">
                <dt>ราคารวมแยกซื้อ ({bundle.items.length} องค์)</dt>
                <dd className="tabular-nums line-through">
                  {formatThb(bundle.originalTotalThb)}
                </dd>
              </div>
              <div className="flex justify-between gap-2 text-sage-dark font-semibold">
                <dt>ส่วนลดจัดชุด ({bundle.discountPct}%)</dt>
                <dd className="tabular-nums">-{formatThb(bundle.discountThb)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-2 pt-2 border-t border-black/[0.06]">
                <dt className="text-[15px] font-bold text-ink">ราคาโปรยกชุด</dt>
                <dd className="text-3xl font-extrabold tabular-nums text-brand">
                  {formatThb(bundle.bundlePriceThb)}
                </dd>
              </div>
            </dl>

            {bundle.isAvailable ? (
              <SellerContactButtonGroup
                seller={bundle.seller}
                itemTitle={bundle.title}
                priceDisplay={`${formatThb(bundle.bundlePriceThb)} (ชุด ${bundle.items.length} องค์)`}
                contextLabel="ชุดโปรโมชันนี้"
              />
            ) : null}

            <BundleShareCardGenerator bundle={bundle} />

            <div className="flex items-start gap-2 rounded-xl bg-[#F7F7F5] px-3.5 py-2.5 text-[12px] text-[#555550] leading-relaxed">
              <ShieldCheck className="h-4 w-4 text-cerulean shrink-0 mt-0.5" />
              <span>
                ติดต่อเช่าซื้อกับผู้ขายโดยตรง แนะนำขอดูภาพถ่ายรวมทุกองค์ในชุดพร้อมชื่อ–วันที่ก่อนโอนเงินครับ
              </span>
            </div>
          </div>

          {/* Seller Card */}
          <div className="card-float p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-3.5">
              <div className="relative h-20 w-20 sm:h-16 sm:w-16 shrink-0 overflow-hidden rounded-2xl bg-brand flex items-center justify-center text-xl font-bold text-white shadow-xs">
                {bundle.seller.avatarUrl ? (
                  <ProfileImageLightbox
                    src={bundle.seller.avatarUrl}
                    alt={bundle.seller.displayName}
                    caption={`รูปโปรไฟล์ · ${bundle.seller.displayName}`}
                    kind="avatar"
                    imgClassName="h-full w-full object-cover object-top"
                  />
                ) : (
                  bundle.seller.displayName.slice(0, 1)
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Link
                    href={`/shop/${bundle.seller.shopSlug}`}
                    className="truncate text-[15.5px] font-bold text-ink hover:text-brand"
                  >
                    {bundle.seller.displayName}
                  </Link>
                  {bundle.seller.kycVerified ? (
                    <BadgeCheck className="h-4 w-4 text-cerulean shrink-0" />
                  ) : null}
                </div>
                <p className="flex items-center gap-1 text-[12.5px] text-[#666662]">
                  <MapPin className="h-3.5 w-3.5" />
                  {bundle.seller.province}
                </p>
              </div>
            </div>
            <Link
              href={`/shop/${bundle.seller.shopSlug}`}
              className="inline-flex h-9 w-full items-center justify-center rounded-full bg-[#F3F3F0] text-[13px] font-semibold text-ink hover:bg-cerulean-soft hover:text-cerulean transition"
            >
              ดูพระทั้งหมดของร้านนี้ →
            </Link>
          </div>
        </div>
      </div>

      {!isPaidTier(bundle.seller.planTier) ? (
        <AdSlot placement="item_bottom" label="ผู้สนับสนุน" />
      ) : null}
    </div>
  );
}
