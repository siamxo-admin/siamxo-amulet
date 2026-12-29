"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  BadgeCheck,
  Crown,
  ExternalLink,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import {
  getServiceCategoryLabel,
  getServiceTagLabel,
  SERVICE_CATEGORIES,
  SERVICE_DELIVERY_TAGS,
  type ServiceShopView,
} from "@/config/services";
import { THAILAND_PROVINCES } from "@/data/thailand-provinces";
import { buildLineUrl, formatThb } from "@/lib/format";
import { ProfileImageLightbox } from "@/components/ProfileImageLightbox";

export function ServicesBrowserClient({
  initialShops,
  initialProvince = "",
  initialCategory = "",
}: {
  initialShops: ServiceShopView[];
  initialProvince?: string;
  initialCategory?: string;
}) {
  const [shops, setShops] = useState<ServiceShopView[]>(initialShops);
  const [province, setProvince] = useState(initialProvince);
  const [category, setCategory] = useState(initialCategory);
  const [tag, setTag] = useState("");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);

  const runSearch = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (province) sp.set("province", province);
      if (category) sp.set("category", category);
      if (tag) sp.set("tag", tag);
      if (q.trim()) sp.set("q", q.trim());
      const res = await fetch(`/api/services?${sp.toString()}`);
      const data = await res.json().catch(() => ({}));
      if (res.ok) setShops(data.shops ?? []);
    } finally {
      setLoading(false);
    }
  }, [province, category, tag, q]);

  useEffect(() => {
    void runSearch();
  }, [runSearch]);

  return (
    <div className="space-y-4">
      {/* Safety Warning specific to craft/repair services */}
      <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50/95 px-4 py-2.5 text-[12.5px] text-amber-950">
        <ShieldCheck className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
        <p>
          <strong>คำแนะนำก่อนส่งพระงานช่าง:</strong> ถ่ายรูปและวิดีโอสภาพองค์พระ–ตำหนิเดิมทุกมุมก่อนส่งพัสดุทุกครั้ง
          ระบบจัดอันดับร้านที่ยืนยันตัวตน (<strong>KYC</strong>) และปักหมุดแผนที่หน้าร้านจริงขึ้นด้านบนสุดครับ
        </p>
      </div>

      {/* Filters */}
      <div className="card-float p-3 sm:p-3.5 space-y-2.5">
        <div className="grid gap-2.5 sm:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#888882]" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="ค้นหาชื่อร้าน / ช่าง..."
              className="h-10 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] pl-9 pr-3 text-[14px]"
            />
          </div>
          <select
            value={province}
            onChange={(e) => setProvince(e.target.value)}
            className="h-10 rounded-xl border border-[#DCDCD6] bg-white px-3 text-[13.5px]"
          >
            <option value="">ทุกจังหวัด (77 จังหวัด)</option>
            {THAILAND_PROVINCES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <select
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            className="h-10 rounded-xl border border-[#DCDCD6] bg-white px-3 text-[13.5px]"
          >
            <option value="">ทุกรูปแบบการรับงาน</option>
            {SERVICE_DELIVERY_TAGS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.labelTh}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCategory("")}
            className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition cursor-pointer ${
              category === ""
                ? "bg-ink text-white"
                : "bg-[#F3F3F0] text-[#4B4B47] hover:bg-[#E7E7E2]"
            }`}
          >
            ทุกบริการ
          </button>
          {SERVICE_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition cursor-pointer ${
                category === c.id
                  ? "bg-cerulean text-white"
                  : "bg-[#F3F3F0] text-[#4B4B47] hover:bg-cerulean-soft hover:text-cerulean"
              }`}
            >
              {c.labelTh}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="card-float flex items-center justify-center py-12 gap-2 text-[#666662]">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>กำลังค้นหาร้านบริการและช่าง...</span>
        </div>
      ) : shops.length === 0 ? (
        <div className="card-float px-6 py-10 text-center space-y-2.5">
          <Wrench className="mx-auto h-8 w-8 text-[#888882]" />
          <h2 className="text-lg font-bold text-ink">
            ยังไม่พบร้านบริการ/ช่างในเงื่อนไขนี้
          </h2>
          <p className="text-[14px] text-[#666662]">
            คุณเป็นช่างเลี่ยมกรอบ ช่างซ่อมพระ หรือสตูดิโอถ่ายภาพพระ? ลงโปรไฟล์และรูปผลงาน 4 รูปแรกฟรีได้เลย!
          </p>
          <Link
            href="/dashboard/settings"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-cerulean px-5 text-[14px] font-semibold text-white hover:bg-cerulean-dark transition"
          >
            สมัครลงโปรไฟล์ร้านช่างฟรี →
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {shops.map((shop) => (
            <article
              key={shop.id}
              className={`card-float p-5 space-y-4 flex flex-col justify-between ${
                shop.serviceFeaturedProvince ? "ring-2 ring-amber-400" : ""
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative h-16 w-16 sm:h-14 sm:w-14 shrink-0 overflow-hidden rounded-2xl bg-cerulean flex items-center justify-center text-lg font-bold text-white shadow-xs">
                      {shop.avatarUrl ? (
                        <ProfileImageLightbox
                          src={shop.avatarUrl}
                          alt={shop.displayName}
                          caption={`รูปโปรไฟล์ · ${shop.displayName}`}
                          kind="avatar"
                          imgClassName="h-full w-full object-cover object-top"
                        />
                      ) : (
                        shop.displayName.slice(0, 1)
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Link
                          href={`/shop/${shop.shopSlug}`}
                          className="truncate text-[16px] font-bold text-ink hover:text-cerulean"
                        >
                          {shop.displayName}
                        </Link>
                        {shop.kycVerified ? (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-cerulean-soft px-2 py-0.5 text-[10.5px] font-semibold text-cerulean">
                            <BadgeCheck className="h-3 w-3" />
                            KYC
                          </span>
                        ) : null}
                        {shop.serviceFeaturedProvince ? (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500 px-2 py-0.5 text-[10.5px] font-bold text-white">
                            <Crown className="h-3 w-3" />
                            แนะนำจังหวัด
                          </span>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 text-[12.5px] text-[#666662]">
                        <span className="inline-flex items-center gap-0.5">
                          <MapPin className="h-3.5 w-3.5" />
                          {shop.province}
                        </span>
                        {shop.googleMapsUrl ? (
                          <span className="text-sage-dark font-medium">มีแผนที่หน้าร้าน</span>
                        ) : null}
                        {shop.serviceStartingPriceThb ? (
                          <span className="font-bold text-brand">
                            เริ่มต้น {formatThb(shop.serviceStartingPriceThb)}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>

                {shop.bio ? (
                  <p className="text-[13.5px] text-[#4B4B47] line-clamp-2">{shop.bio}</p>
                ) : null}

                <div className="flex flex-wrap gap-1.5">
                  {shop.serviceCategories.map((c) => (
                    <span
                      key={c}
                      className="rounded-full bg-cerulean-soft/75 px-2.5 py-0.5 text-[11.5px] font-medium text-cerulean-dark"
                    >
                      {getServiceCategoryLabel(c)}
                    </span>
                  ))}
                  {shop.serviceTags.map((t) => (
                    <span
                      key={t}
                      className="rounded-full bg-[#F3F3F0] px-2.5 py-0.5 text-[11.5px] font-medium text-[#555550]"
                    >
                      {getServiceTagLabel(t)}
                    </span>
                  ))}
                </div>

                {shop.servicePortfolio.length > 0 ? (
                  <div className="grid grid-cols-4 gap-2">
                    {shop.servicePortfolio.slice(0, 4).map((p, idx) => (
                      <div
                        key={idx}
                        className="aspect-square overflow-hidden rounded-lg bg-[#F3F3F0]"
                      >
                        <img
                          src={p.url}
                          alt={p.caption || shop.displayName}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-black/[0.06]">
                {shop.lineId ? (
                  <a
                    href={buildLineUrl(shop.lineId)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8.5 items-center gap-1 rounded-full bg-[#06C755] px-3.5 text-[12.5px] font-bold text-white"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    LINE
                  </a>
                ) : null}
                {shop.phone ? (
                  <a
                    href={`tel:${shop.phone}`}
                    className="inline-flex h-8.5 items-center gap-1 rounded-full bg-ink px-3.5 text-[12.5px] font-bold text-white"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    โทร
                  </a>
                ) : null}
                <Link
                  href={`/shop/${shop.shopSlug}`}
                  className="ml-auto inline-flex h-8.5 items-center gap-1 rounded-full bg-[#F3F3F0] px-3.5 text-[12.5px] font-semibold text-ink hover:bg-cerulean-soft hover:text-cerulean transition"
                >
                  ดูโปรไฟล์ร้าน
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
