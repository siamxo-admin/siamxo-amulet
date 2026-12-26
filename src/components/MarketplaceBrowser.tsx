"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Camera, Filter, RotateCcw, Search, ShieldCheck, BadgeCheck } from "lucide-react";
import type { CatalogEntity, Listing, Seller, VerticalConfig } from "@/types/collectible";
import { normalizeThaiQuery } from "@/lib/format";
import { ListingCard } from "./ListingCard";

interface MarketplaceBrowserProps {
  vertical: VerticalConfig;
  listings: Listing[];
  sellers: Seller[];
  activeEntity?: CatalogEntity;
  initialQuery?: string;
  initialProvince?: string;
  initialIncludeSold?: boolean;
}

type SortKey =
  | "recommended"
  | "newest"
  | "price_asc"
  | "price_desc"
  | "year_asc"
  | "popular";

export function MarketplaceBrowser({
  vertical,
  listings,
  sellers,
  activeEntity,
  initialQuery = "",
  initialProvince = "",
  initialIncludeSold = false,
}: MarketplaceBrowserProps) {
  const [query, setQuery] = useState(initialQuery);
  const [material, setMaterial] = useState("");
  const [certificate, setCertificate] = useState("");
  const [casing, setCasing] = useState("");
  const [province, setProvince] = useState(initialProvince);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [kycOnly, setKycOnly] = useState(false);
  const [certOnly, setCertOnly] = useState(false);
  const [includeSold, setIncludeSold] = useState(initialIncludeSold);
  const [sortBy, setSortBy] = useState<SortKey>("recommended");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const sellerMap = useMemo(
    () => new Map(sellers.map((s) => [s.id, s])),
    [sellers]
  );

  const materialOptions =
    vertical.attributes.find((a) => a.key === "material")?.options ?? [];
  const certOptions =
    vertical.attributes.find((a) => a.key === "certificateIssuer")?.options ?? [];
  const casingOptions =
    vertical.attributes.find((a) => a.key === "casing")?.options ?? [];

  const filtered = useMemo(() => {
    const q = normalizeThaiQuery(query);
    const minP = minPrice ? Number(minPrice) : undefined;
    const maxP = maxPrice ? Number(maxPrice) : undefined;

    const list = listings.filter((item) => {
      if (activeEntity && item.entitySlug !== activeEntity.slug) return false;
      if (!includeSold && item.status === "sold") return false;

      const seller = sellerMap.get(item.sellerId);
      if (kycOnly && !seller?.kycVerified) return false;

      const certVal = String(item.attributes.certificateIssuer ?? "none");
      if (certOnly && (certVal === "none" || !certVal)) return false;
      if (certificate && certVal !== certificate) return false;
      if (material && String(item.attributes.material ?? "") !== material) return false;
      if (casing && String(item.attributes.casing ?? "") !== casing) return false;
      if (province && item.province !== province) return false;

      if (minP !== undefined && item.priceThb < minP) return false;
      if (maxP !== undefined && item.priceThb > maxP) return false;

      if (q) {
        const entity = vertical.entities.find((e) => e.slug === item.entitySlug);
        const haystack = normalizeThaiQuery(
          [
            item.title,
            item.description,
            item.province,
            entity?.nameTh ?? "",
            ...(entity?.aliases ?? []),
            String(item.attributes.temple ?? ""),
            String(item.attributes.edition ?? ""),
            String(item.attributes.material ?? ""),
            String(item.attributes.yearBe ?? ""),
            ...item.tags,
          ].join(" ")
        );
        const tokens = q.split(" ").filter(Boolean);
        if (!tokens.every((t) => haystack.includes(t))) return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "price_asc") return a.priceThb - b.priceThb;
      if (sortBy === "price_desc") return b.priceThb - a.priceThb;
      if (sortBy === "year_asc") {
        return Number(a.attributes.yearBe ?? 9999) - Number(b.attributes.yearBe ?? 9999);
      }
      if (sortBy === "popular") return b.viewCount - a.viewCount;
      if (sortBy === "newest") {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      // recommended: featured first (active), then bumped time
      const aScore = a.status === "sold" ? -1 : a.isFeatured ? 1 : 0;
      const bScore = b.status === "sold" ? -1 : b.isFeatured ? 1 : 0;
      if (aScore !== bScore) return bScore - aScore;
      return new Date(b.lastBumpedAt).getTime() - new Date(a.lastBumpedAt).getTime();
    });
  }, [
    listings,
    activeEntity,
    includeSold,
    kycOnly,
    certOnly,
    certificate,
    material,
    casing,
    province,
    minPrice,
    maxPrice,
    query,
    sortBy,
    sellerMap,
    vertical.entities,
  ]);

  function resetFilters() {
    setQuery("");
    setMaterial("");
    setCertificate("");
    setCasing("");
    setProvince("");
    setMinPrice("");
    setMaxPrice("");
    setKycOnly(false);
    setCertOnly(false);
    setIncludeSold(false);
    setSortBy("recommended");
  }

  const filterSidebarContent = (
    <div className="space-y-5">
      {/* Keyword search */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-[#44403C]">
          คำค้นหา (เข้าใจคำย่อ เช่น ลป., ลพ.)
        </label>
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#78716C]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="เช่น ลพ.คูณ 2536 ทองแดง"
            className="w-full rounded-xl border border-[#E0D9CC] bg-[#FAF8F3] py-2 pl-9 pr-3 text-sm focus:border-[#C84B31] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Curated Entity links (Internal SEO links!) */}
      <div>
        <div className="mb-2 text-xs font-semibold text-[#44403C]">{vertical.entityLabel}</div>
        <div className="flex flex-wrap gap-1.5">
          <Link
            href={vertical.routeBase}
            className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
              !activeEntity
                ? "border-[#1A1A1A] bg-[#1A1A1A] text-white"
                : "border-[#E9E4DA] bg-white text-[#44403C] hover:border-[#C84B31]"
            }`}
          >
            ทั้งหมด
          </Link>
          {vertical.entities.map((entity) => {
            const isActive = activeEntity?.slug === entity.slug;
            return (
              <Link
                key={entity.slug}
                href={`${vertical.routeBase}/${entity.slug}`}
                className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                  isActive
                    ? "border-[#C84B31] bg-[#C84B31] text-white"
                    : "border-[#E9E4DA] bg-white text-[#44403C] hover:border-[#C84B31]"
                }`}
              >
                {entity.nameTh}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Quick Trust Toggles (beats ENNXO!) */}
      <div className="space-y-2 border-t border-[#F1EDE4] pt-4">
        <div className="text-xs font-semibold text-[#44403C]">ความน่าเชื่อถือ & สถานะ</div>
        <label className="flex items-center gap-2 text-sm text-[#44403C] cursor-pointer">
          <input
            type="checkbox"
            checked={kycOnly}
            onChange={(e) => setKycOnly(e.target.checked)}
            className="h-4 w-4 rounded accent-[#C84B31]"
          />
          <BadgeCheck className="h-4 w-4 text-sky-600" />
          เฉพาะผู้ขายยืนยันตัวตน (KYC)
        </label>
        <label className="flex items-center gap-2 text-sm text-[#44403C] cursor-pointer">
          <input
            type="checkbox"
            checked={certOnly}
            onChange={(e) => setCertOnly(e.target.checked)}
            className="h-4 w-4 rounded accent-[#C84B31]"
          />
          <ShieldCheck className="h-4 w-4 text-emerald-700" />
          เฉพาะองค์มีบัตรรับรองพระแท้
        </label>
        <label className="flex items-center gap-2 text-sm text-[#44403C] cursor-pointer">
          <input
            type="checkbox"
            checked={includeSold}
            onChange={(e) => setIncludeSold(e.target.checked)}
            className="h-4 w-4 rounded accent-[#C84B31]"
          />
          แสดงรายการปิดการขาย (Sold Archive)
        </label>
      </div>

      {/* Structured Attributes (Material / Cert / Casing / Price / Province) */}
      <div className="space-y-3 border-t border-[#F1EDE4] pt-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#44403C]">เนื้อพระ</label>
          <select
            value={material}
            onChange={(e) => setMaterial(e.target.value)}
            className="w-full rounded-xl border border-[#E0D9CC] bg-white px-3 py-2 text-sm focus:border-[#C84B31] focus:outline-none"
          >
            <option value="">ทุกเนื้อพระ</option>
            {materialOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#44403C]">สถาบันออกบัตรรับรอง</label>
          <select
            value={certificate}
            onChange={(e) => setCertificate(e.target.value)}
            className="w-full rounded-xl border border-[#E0D9CC] bg-white px-3 py-2 text-sm focus:border-[#C84B31] focus:outline-none"
          >
            <option value="">ทั้งหมด</option>
            {certOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#44403C]">กรอบ / เลี่ยม</label>
          <select
            value={casing}
            onChange={(e) => setCasing(e.target.value)}
            className="w-full rounded-xl border border-[#E0D9CC] bg-white px-3 py-2 text-sm focus:border-[#C84B31] focus:outline-none"
          >
            <option value="">ทุกรูปแบบ</option>
            {casingOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#44403C]">ช่วงราคา (บาท)</label>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              inputMode="numeric"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="ต่ำสุด"
              className="w-full rounded-xl border border-[#E0D9CC] bg-white px-3 py-2 text-sm focus:border-[#C84B31] focus:outline-none"
            />
            <input
              type="number"
              inputMode="numeric"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="สูงสุด"
              className="w-full rounded-xl border border-[#E0D9CC] bg-white px-3 py-2 text-sm focus:border-[#C84B31] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#44403C]">จังหวัดผู้ขาย</label>
          <select
            value={province}
            onChange={(e) => setProvince(e.target.value)}
            className="w-full rounded-xl border border-[#E0D9CC] bg-white px-3 py-2 text-sm focus:border-[#C84B31] focus:outline-none"
          >
            <option value="">ทุกจังหวัด</option>
            {vertical.provinces.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
      </div>

      <button
        type="button"
        onClick={resetFilters}
        className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E0D9CC] bg-[#FAF8F3] py-2 text-xs font-semibold text-[#57534E] hover:bg-[#EFECE4] transition cursor-pointer"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        ล้างตัวกรองทั้งหมด
      </button>
    </div>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[270px_minmax(0,1fr)]">
      {/* Desktop filter sidebar */}
      <aside className="hidden lg:block">
        <div className="sticky top-20 rounded-2xl border border-[#E9E4DA] bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#1A1A1A] flex items-center gap-1.5">
              <Filter className="h-4 w-4 text-[#C84B31]" />
              ตัวกรองละเอียด
            </h2>
            <Link href="/scan" className="text-xs font-semibold text-[#C84B31] hover:underline flex items-center gap-1">
              <Camera className="h-3.5 w-3.5" />
              สแกนรูป
            </Link>
          </div>
          {filterSidebarContent}
        </div>
      </aside>

      {/* Main listing area */}
      <div>
        {/* Mobile pill filter bar */}
        <div className="lg:hidden mb-4 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#1A1A1A] bg-[#1A1A1A] px-3.5 py-1.5 text-xs font-semibold text-white"
          >
            <Filter className="h-3.5 w-3.5" />
            ตัวกรองทั้งหมด
          </button>
          <button
            type="button"
            onClick={() => setCertOnly((v) => !v)}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
              certOnly
                ? "border-emerald-700 bg-emerald-700 text-white"
                : "border-[#E9E4DA] bg-white text-[#44403C]"
            }`}
          >
            มีบัตรรับรอง
          </button>
          <button
            type="button"
            onClick={() => setKycOnly((v) => !v)}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
              kycOnly
                ? "border-sky-600 bg-sky-600 text-white"
                : "border-[#E9E4DA] bg-white text-[#44403C]"
            }`}
          >
            ยืนยันตัวตน
          </button>
          <button
            type="button"
            onClick={() => setIncludeSold((v) => !v)}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
              includeSold
                ? "border-[#1A1A1A] bg-[#FAF8F3] text-[#1A1A1A]"
                : "border-[#E9E4DA] bg-white text-[#44403C]"
            }`}
          >
            ดูราคาปิดการขาย
          </button>
        </div>

        {mobileFiltersOpen ? (
          <div className="lg:hidden mb-4 rounded-2xl border border-[#E9E4DA] bg-white p-4">
            {filterSidebarContent}
          </div>
        ) : null}

        {/* Results header & Sort */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[#57534E]">
            พบ <strong className="text-[#1A1A1A]">{filtered.length}</strong> {vertical.itemNoun}
            {activeEntity ? (
              <span>
                {" "}ในหมวด <strong className="text-[#1A1A1A]">{activeEntity.nameTh}</strong>
              </span>
            ) : null}
          </p>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            aria-label="เรียงลำดับ"
            className="rounded-full border border-[#E0D9CC] bg-white px-3.5 py-1.5 text-xs font-medium text-[#1A1A1A] focus:border-[#C84B31] focus:outline-none"
          >
            <option value="recommended">เรียงตาม: แนะนำก่อน</option>
            <option value="newest">ใหม่ล่าสุด</option>
            <option value="price_asc">ราคา: น้อยไปมาก</option>
            <option value="price_desc">ราคา: มากไปน้อย</option>
            <option value="year_asc">ปี พ.ศ.: เก่าไปใหม่</option>
            <option value="popular">ยอดเข้าชมสูงสุด</option>
          </select>
        </div>

        {/* Clean 2-col mobile / 3-col tablet / 4-col desktop grid */}
        {filtered.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4 sm:gap-4">
            {filtered.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                seller={sellerMap.get(listing.sellerId) ?? sellers[0]}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#D6CEBF] bg-white px-6 py-16 text-center">
            <p className="text-base font-semibold text-[#1A1A1A]">
              ไม่พบรายการที่ตรงกับเงื่อนไขนี้
            </p>
            <p className="mt-1 text-sm text-[#78716C]">
              ลองล้างตัวกรองบางข้อ หรือใช้ AI สแกนรูปเพื่อค้นหารุ่นที่ใกล้เคียง
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-full border border-[#1A1A1A] px-4 py-2 text-xs font-semibold text-[#1A1A1A] hover:bg-[#FAF8F3]"
              >
                ล้างตัวกรอง
              </button>
              <Link
                href="/scan"
                className="rounded-full bg-[#C84B31] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A63B24]"
              >
                ลอง AI สแกนรูป
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
