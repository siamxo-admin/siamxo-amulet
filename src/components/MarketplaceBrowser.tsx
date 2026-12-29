"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  BadgeCheck,
  Camera,
  ChevronLeft,
  ChevronRight,
  Filter,
  Layers,
  Package,
  RotateCcw,
  Search,
  ShieldCheck,
} from "lucide-react";
import type { CatalogEntity, Listing, Seller, VerticalConfig } from "@/types/collectible";
import { normalizeThaiQuery } from "@/lib/format";
import { BLESSING_ASPECTS } from "@/data/amulet-auspicious";
import { ListingCard } from "./ListingCard";
import { AdSlot } from "./AdSlot";
import { ProvinceCombobox } from "./ProvinceCombobox";

const PAGE_SIZE = 24;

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

function buildPageNumbers(current: number, total: number): (number | "dots")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | "dots")[] = [1];
  if (current > 3) pages.push("dots");
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i++) pages.push(i);
  if (current < total - 2) pages.push("dots");
  pages.push(total);
  return pages;
}

export function MarketplaceBrowser({
  vertical,
  listings,
  sellers,
  activeEntity,
  initialQuery = "",
  initialProvince = "",
  initialIncludeSold = false,
}: MarketplaceBrowserProps) {
  const resultsTopRef = useRef<HTMLDivElement>(null);

  const [query, setQuery] = useState(initialQuery);
  const [material, setMaterial] = useState("");
  const [certificate, setCertificate] = useState("");
  const [casing, setCasing] = useState("");
  const [province, setProvince] = useState(initialProvince);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [kycOnly, setKycOnly] = useState(false);
  const [certOnly, setCertOnly] = useState(false);
  const [hasBoxOnly, setHasBoxOnly] = useState(false);
  const [blessingFilter, setBlessingFilter] = useState("");
  const [includeSold, setIncludeSold] = useState(initialIncludeSold);
  const [sortBy, setSortBy] = useState<SortKey>("recommended");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [showAllMonks, setShowAllMonks] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  // Sync initial URL query params (?cert=1, ?page=2) cleanly on mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    if (sp.get("cert") === "1") setCertOnly(true);
    const p = Number(sp.get("page"));
    if (Number.isInteger(p) && p >= 1) setCurrentPage(p);
  }, []);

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

  // Count live inventory per Category & per Monk so sidebar only shows populated facets (zero dead-end 0-result clicks!)
  const { totalInPool, populatedCategories, populatedMonks } = useMemo(() => {
    const pool = includeSold ? listings : listings.filter((l) => l.status !== "sold");

    const monkHaystacks = pool.map((item) => ({
      entitySlug: item.entitySlug,
      haystack: normalizeThaiQuery(
        [
          String(item.attributes.monkName ?? ""),
          String(item.attributes.temple ?? ""),
          item.title,
          ...item.tags,
        ].join(" ")
      ),
    }));

    const categoriesWithCount = vertical.entities
      .filter((e) => e.entityType !== "monk")
      .map((entity) => ({
        entity,
        count: pool.filter((item) => item.entitySlug === entity.slug).length,
      }))
      .filter((x) => x.count > 0 || x.entity.slug === activeEntity?.slug)
      .sort((a, b) => {
        if (a.entity.slug === activeEntity?.slug) return -1;
        if (b.entity.slug === activeEntity?.slug) return 1;
        return b.count - a.count;
      });

    const monksWithCount = vertical.entities
      .filter((e) => e.entityType === "monk")
      .map((entity) => {
        const terms = [entity.nameTh, ...entity.aliases].map((t) => normalizeThaiQuery(t));
        const count = monkHaystacks.filter(
          (m) =>
            m.entitySlug === entity.slug ||
            terms.some((term) => term && m.haystack.includes(term))
        ).length;
        return { entity, count };
      })
      .filter((x) => x.count > 0 || x.entity.slug === activeEntity?.slug)
      .sort((a, b) => {
        if (a.entity.slug === activeEntity?.slug) return -1;
        if (b.entity.slug === activeEntity?.slug) return 1;
        return b.count - a.count;
      });

    return {
      totalInPool: pool.length,
      populatedCategories: categoriesWithCount,
      populatedMonks: monksWithCount,
    };
  }, [listings, includeSold, vertical.entities, activeEntity?.slug]);

  const filtered = useMemo(() => {
    const q = normalizeThaiQuery(query);
    const minP = minPrice ? Number(minPrice) : undefined;
    const maxP = maxPrice ? Number(maxPrice) : undefined;

    const list = listings.filter((item) => {
      if (activeEntity) {
        if (activeEntity.entityType === "monk") {
          const monkMatchTerms = [activeEntity.nameTh, ...activeEntity.aliases].map((t) =>
            normalizeThaiQuery(t)
          );
          const itemMonkHaystack = normalizeThaiQuery(
            [
              String(item.attributes.monkName ?? ""),
              String(item.attributes.temple ?? ""),
              item.title,
              ...item.tags,
            ].join(" ")
          );
          const matchesMonk =
            item.entitySlug === activeEntity.slug ||
            monkMatchTerms.some((term) => term && itemMonkHaystack.includes(term));
          if (!matchesMonk) return false;
        } else if (item.entitySlug !== activeEntity.slug) {
          return false;
        }
      }
      if (!includeSold && item.status === "sold") return false;

      const seller = sellerMap.get(item.sellerId);
      if (kycOnly && !seller?.kycVerified) return false;

      const certVal = String(item.attributes.certificateIssuer ?? "none");
      if (certOnly && (certVal === "none" || !certVal)) return false;
      if (hasBoxOnly && !item.attributes.hasBox) return false;
      if (blessingFilter) {
        const bList = Array.isArray((item.attributes as Record<string, unknown>).blessings)
          ? ((item.attributes as Record<string, unknown>).blessings as string[])
          : [];
        if (!bList.includes(blessingFilter)) return false;
      }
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
            String(item.attributes.monkName ?? ""),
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
      const tierBonus = (sellerId: string) => {
        const tier = sellerMap.get(sellerId)?.planTier;
        if (tier === "premium_plus" || tier === "admin") return 0.6;
        if (tier === "premium") return 0.4;
        if (tier === "pro") return 0.2;
        return 0;
      };
      const aScore = a.status === "sold" ? -1 : (a.isFeatured ? 1 : 0) + tierBonus(a.sellerId);
      const bScore = b.status === "sold" ? -1 : (b.isFeatured ? 1 : 0) + tierBonus(b.sellerId);
      if (aScore !== bScore) return bScore - aScore;
      return new Date(b.lastBumpedAt).getTime() - new Date(a.lastBumpedAt).getTime();
    });
  }, [
    listings,
    activeEntity,
    includeSold,
    kycOnly,
    certOnly,
    hasBoxOnly,
    blessingFilter,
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

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(startIdx, startIdx + PAGE_SIZE);
  const pageNumbers = buildPageNumbers(safePage, totalPages);

  function updatePageUrl(nextPage: number) {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (nextPage <= 1) url.searchParams.delete("page");
    else url.searchParams.set("page", String(nextPage));
    window.history.replaceState({}, "", url.toString());
  }

  function goToPage(nextPage: number) {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    setCurrentPage(clamped);
    updatePageUrl(clamped);
    resultsTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function resetToPage1() {
    if (currentPage !== 1) {
      setCurrentPage(1);
      updatePageUrl(1);
    }
  }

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
    setHasBoxOnly(false);
    setBlessingFilter("");
    setIncludeSold(false);
    setSortBy("recommended");
    resetToPage1();
  }

  const filterSidebarContent = (
    <div className="space-y-5">
      {/* Keyword search */}
      <div>
        <label className="mb-1.5 block text-[12.5px] font-semibold text-[#3B3B37]">
          คำค้นหา (เข้าใจคำย่อ เช่น ลป., ลพ.)
        </label>
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#888882]" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              resetToPage1();
            }}
            placeholder="เช่น ลพ.คูณ 2536 ทองแดง"
            className="w-full rounded-xl bg-[#F5F5F3] py-2 pl-9 pr-3 text-[13.5px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
          />
        </div>
      </div>

      {/* Dedicated Bundle Catalog Shortcut */}
      <Link
        href="/bundles"
        className="flex items-center justify-between gap-2 rounded-xl bg-gradient-to-r from-[#1B2B34] to-[#23414F] px-3.5 py-2.5 text-[12.5px] font-semibold text-white hover:brightness-110 transition shadow-2xs"
      >
        <span className="inline-flex items-center gap-1.5">
          <Layers className="h-3.5 w-3.5 text-[#8BE0F2] shrink-0" />
          ดูหมวดจัดชุดสุดคุ้ม (Bundle)
        </span>
        <span className="text-[#8BE0F2]">→</span>
      </Link>

      {/* Grouped Categories: Only show populated categories & monks (with live counts + expand toggle) */}
      <div className="space-y-3">
        <div>
          <div className="mb-2 text-[12.5px] font-semibold text-[#3B3B37]">ประเภทวัตถุมงคล</div>
          <div className="flex flex-wrap gap-1.5">
            <Link
              href={vertical.routeBase}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-medium transition ${
                !activeEntity
                  ? "bg-ink text-white"
                  : "bg-[#F5F5F3] text-[#4B4B47] hover:bg-cerulean-soft hover:text-cerulean"
              }`}
            >
              <span>ทั้งหมด</span>
              {totalInPool > 0 ? (
                <span className={!activeEntity ? "text-white/75 tabular-nums" : "text-[#888882] tabular-nums"}>
                  ({totalInPool})
                </span>
              ) : null}
            </Link>
            {(showAllCategories ? populatedCategories : populatedCategories.slice(0, 7)).map(
              ({ entity, count }) => {
                const isActive = activeEntity?.slug === entity.slug;
                return (
                  <Link
                    key={entity.slug}
                    href={`${vertical.routeBase}/${entity.slug}`}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-medium transition ${
                      isActive
                        ? "bg-brand text-white"
                        : "bg-[#F5F5F3] text-[#4B4B47] hover:bg-cerulean-soft hover:text-cerulean"
                    }`}
                  >
                    <span>{entity.nameTh}</span>
                    <span className={isActive ? "text-white/80 tabular-nums" : "text-[#888882] tabular-nums"}>
                      ({count})
                    </span>
                  </Link>
                );
              }
            )}
          </div>
          {populatedCategories.length > 7 ? (
            <button
              type="button"
              onClick={() => setShowAllCategories((v) => !v)}
              className="mt-1.5 text-[11.5px] font-semibold text-cerulean hover:underline cursor-pointer"
            >
              {showAllCategories
                ? "ย่อรายการ ▴"
                : `ดูเพิ่มเติม (+${populatedCategories.length - 7}) ▾`}
            </button>
          ) : null}
        </div>

        {populatedMonks.length > 0 ? (
          <div>
            <div className="mb-2 text-[12.5px] font-semibold text-[#3B3B37]">พระเกจิยอดนิยม</div>
            <div className="flex flex-wrap gap-1.5">
              {(showAllMonks ? populatedMonks : populatedMonks.slice(0, 6)).map(
                ({ entity, count }) => {
                  const isActive = activeEntity?.slug === entity.slug;
                  return (
                    <Link
                      key={entity.slug}
                      href={`${vertical.routeBase}/${entity.slug}`}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-medium transition ${
                        isActive
                          ? "bg-brand text-white"
                          : "bg-[#F5F5F3] text-[#4B4B47] hover:bg-cerulean-soft hover:text-cerulean"
                      }`}
                    >
                      <span>{entity.nameTh}</span>
                      <span className={isActive ? "text-white/80 tabular-nums" : "text-[#888882] tabular-nums"}>
                        ({count})
                      </span>
                    </Link>
                  );
                }
              )}
            </div>
            {populatedMonks.length > 6 ? (
              <button
                type="button"
                onClick={() => setShowAllMonks((v) => !v)}
                className="mt-1.5 text-[11.5px] font-semibold text-cerulean hover:underline cursor-pointer"
              >
                {showAllMonks
                  ? "ย่อรายการ ▴"
                  : `ดูเพิ่มเติม (+${populatedMonks.length - 6}) ▾`}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Auspicious Blessing Filter */}
      <div className="space-y-2 border-t border-black/[0.06] pt-4">
        <label className="block text-[12.5px] font-semibold text-[#3B3B37]">
          ด้านที่ส่งเสริม (พุทธคุณ)
        </label>
        <select
          value={blessingFilter}
          onChange={(e) => {
            setBlessingFilter(e.target.value);
            resetToPage1();
          }}
          className="w-full rounded-xl bg-[#F5F5F3] px-3 py-2 text-[13.5px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
        >
          <option value="">ทุกด้าน</option>
          {BLESSING_ASPECTS.map((b) => (
            <option key={b.id} value={b.id}>
              {b.label}
            </option>
          ))}
        </select>
      </div>

      {/* Quick Trust Toggles */}
      <div className="space-y-2.5 border-t border-black/[0.06] pt-4">
        <div className="text-[12.5px] font-semibold text-[#3B3B37]">ความน่าเชื่อถือ &amp; สถานะ</div>
        <label className="flex items-center gap-2 text-[13.5px] text-[#3B3B37] cursor-pointer">
          <input
            type="checkbox"
            checked={kycOnly}
            onChange={(e) => {
              setKycOnly(e.target.checked);
              resetToPage1();
            }}
            className="h-4 w-4 rounded accent-[#077187]"
          />
          <BadgeCheck className="h-4 w-4 text-cerulean shrink-0" />
          เฉพาะผู้ขายยืนยันตัวตน (KYC)
        </label>
        <label className="flex items-center gap-2 text-[13.5px] text-[#3B3B37] cursor-pointer">
          <input
            type="checkbox"
            checked={certOnly}
            onChange={(e) => {
              setCertOnly(e.target.checked);
              resetToPage1();
            }}
            className="h-4 w-4 rounded accent-[#3D6B48]"
          />
          <ShieldCheck className="h-4 w-4 text-sage-dark shrink-0" />
          เฉพาะองค์มีบัตรรับรองพระแท้
        </label>
        <label className="flex items-center gap-2 text-[13.5px] text-[#3B3B37] cursor-pointer">
          <input
            type="checkbox"
            checked={hasBoxOnly}
            onChange={(e) => {
              setHasBoxOnly(e.target.checked);
              resetToPage1();
            }}
            className="h-4 w-4 rounded accent-[#077187]"
          />
          <Package className="h-4 w-4 text-[#666662] shrink-0" />
          มีกล่องเดิมจากวัด
        </label>
        <label className="flex items-center gap-2 text-[13.5px] text-[#3B3B37] cursor-pointer">
          <input
            type="checkbox"
            checked={includeSold}
            onChange={(e) => {
              setIncludeSold(e.target.checked);
              resetToPage1();
            }}
            className="h-4 w-4 rounded accent-[#D4472C]"
          />
          แสดงรายการปิดการขาย (Sold)
        </label>
      </div>

      {/* Structured Attributes */}
      <div className="space-y-3 border-t border-black/[0.06] pt-4">
        <div>
          <label className="mb-1 block text-[12.5px] font-semibold text-[#3B3B37]">เนื้อพระ</label>
          <select
            value={material}
            onChange={(e) => {
              setMaterial(e.target.value);
              resetToPage1();
            }}
            className="w-full rounded-xl bg-[#F5F5F3] px-3 py-2 text-[13.5px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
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
          <label className="mb-1 block text-[12.5px] font-semibold text-[#3B3B37]">สถาบันออกบัตรรับรอง</label>
          <select
            value={certificate}
            onChange={(e) => {
              setCertificate(e.target.value);
              resetToPage1();
            }}
            className="w-full rounded-xl bg-[#F5F5F3] px-3 py-2 text-[13.5px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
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
          <label className="mb-1 block text-[12.5px] font-semibold text-[#3B3B37]">กรอบ / เลี่ยม</label>
          <select
            value={casing}
            onChange={(e) => {
              setCasing(e.target.value);
              resetToPage1();
            }}
            className="w-full rounded-xl bg-[#F5F5F3] px-3 py-2 text-[13.5px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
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
          <label className="mb-1 block text-[12.5px] font-semibold text-[#3B3B37]">ช่วงราคา (บาท)</label>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              inputMode="numeric"
              value={minPrice}
              onChange={(e) => {
                setMinPrice(e.target.value);
                resetToPage1();
              }}
              placeholder="ต่ำสุด"
              className="w-full rounded-xl bg-[#F5F5F3] px-3 py-2 text-[13.5px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
            />
            <input
              type="number"
              inputMode="numeric"
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(e.target.value);
                resetToPage1();
              }}
              placeholder="สูงสุด"
              className="w-full rounded-xl bg-[#F5F5F3] px-3 py-2 text-[13.5px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[12.5px] font-semibold text-[#3B3B37]">จังหวัดผู้ขาย</label>
          <ProvinceCombobox
            value={province}
            onChange={(val) => {
              setProvince(val);
              resetToPage1();
            }}
            provinces={vertical.provinces}
            allowEmpty
            emptyLabel="ทุกจังหวัด"
          />
        </div>
      </div>

      <button
        type="button"
        onClick={resetFilters}
        className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[#F5F5F3] py-2.5 text-[12.5px] font-semibold text-[#555550] hover:bg-[#EAEAE6] hover:text-ink transition cursor-pointer"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        ล้างตัวกรองทั้งหมด
      </button>
    </div>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[276px_minmax(0,1fr)] lg:items-start">
      {/* Desktop filter sidebar — flows naturally so zero filters ever get clipped */}
      <aside className="hidden lg:block">
        <div className="card-float p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[14.5px] font-bold text-ink flex items-center gap-1.5">
              <Filter className="h-4 w-4 text-brand" />
              ตัวกรองละเอียด
            </h2>
            <Link
              href="/scan"
              className="text-[12.5px] font-semibold text-cerulean hover:underline flex items-center gap-1"
            >
              <Camera className="h-3.5 w-3.5" />
              สแกนรูป
            </Link>
          </div>
          {filterSidebarContent}
        </div>
      </aside>

      {/* Main listing area */}
      <div ref={resultsTopRef} className="scroll-mt-32 md:scroll-mt-28">
        {/* Mobile pill filter bar */}
        <div className="lg:hidden mb-4 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-xs font-semibold text-white"
          >
            <Filter className="h-3.5 w-3.5" />
            ตัวกรองทั้งหมด
          </button>
          <button
            type="button"
            onClick={() => {
              setCertOnly((v) => !v);
              resetToPage1();
            }}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition ${
              certOnly ? "bg-sage-dark text-white" : "bg-white text-ink shadow-xs"
            }`}
          >
            มีบัตรรับรอง
          </button>
          <button
            type="button"
            onClick={() => {
              setKycOnly((v) => !v);
              resetToPage1();
            }}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition ${
              kycOnly ? "bg-cerulean text-white" : "bg-white text-ink shadow-xs"
            }`}
          >
            ยืนยันตัวตน
          </button>
          <button
            type="button"
            onClick={() => {
              setIncludeSold((v) => !v);
              resetToPage1();
            }}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition ${
              includeSold ? "bg-brand text-white" : "bg-white text-ink shadow-xs"
            }`}
          >
            ดูราคาปิดขาย
          </button>
        </div>

        {mobileFiltersOpen ? (
          <div className="lg:hidden mb-4 card-float p-5">{filterSidebarContent}</div>
        ) : null}

        {/* Results header & Sort */}
        <div className="mb-4 card-float px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[14px] text-[#555550]">
            พบ <strong className="text-ink tabular-nums">{filtered.length}</strong> {vertical.itemNoun}
            {activeEntity ? (
              <span>
                {" "}ในหมวด <strong className="text-ink">{activeEntity.nameTh}</strong>
              </span>
            ) : null}
            {totalPages > 1 ? (
              <span className="text-[#787872]">
                {" "}· หน้า {safePage}/{totalPages}
              </span>
            ) : null}
          </p>
          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as SortKey);
              resetToPage1();
            }}
            aria-label="เรียงลำดับ"
            className="h-9 rounded-full bg-[#F3F3F0] px-3.5 text-[13px] font-medium text-ink hover:bg-[#EAEAE6] transition focus:outline-none focus:ring-2 focus:ring-cerulean/25 cursor-pointer"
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
        {pageItems.length > 0 ? (
          <>
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-4 sm:gap-4">
              {pageItems.map((listing) => (
                <ListingCard
                  key={listing.id}
                  listing={listing}
                  seller={sellerMap.get(listing.sellerId) ?? sellers[0]}
                />
              ))}
            </div>

            {/* Numbered Pagination (SEO-friendly ?page=N, 24 items/page) */}
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-3 card-float px-5 py-3.5">
              <p className="text-[13px] text-[#666662] tabular-nums">
                แสดง {startIdx + 1}–{Math.min(startIdx + PAGE_SIZE, filtered.length)} จาก{" "}
                <strong className="text-ink">{filtered.length}</strong> {vertical.itemNoun} (หน้าละ {PAGE_SIZE})
              </p>

              <nav aria-label="เลขหน้า" className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => goToPage(safePage - 1)}
                  disabled={safePage <= 1}
                  aria-label="หน้าก่อนหน้า"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-[#F5F5F3] transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                {pageNumbers.map((item, idx) =>
                  item === "dots" ? (
                    <span key={`dots-${idx}`} className="px-1.5 text-sm text-[#888882]">
                      …
                    </span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      onClick={() => goToPage(item)}
                      aria-current={item === safePage ? "page" : undefined}
                      className={`inline-flex h-9 min-w-9 items-center justify-center rounded-full px-2.5 text-[13.5px] font-semibold tabular-nums transition cursor-pointer ${
                        item === safePage
                          ? "bg-cerulean text-white shadow-sm"
                          : "text-[#4B4B47] hover:bg-[#F5F5F3]"
                      }`}
                    >
                      {item}
                    </button>
                  )
                )}

                <button
                  type="button"
                  onClick={() => goToPage(safePage + 1)}
                  disabled={safePage >= totalPages}
                  aria-label="หน้าถัดไป"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-[#F5F5F3] transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </nav>
            </div>

            <AdSlot placement="catalog_bottom" className="mt-6" />
          </>
        ) : (
          <div className="card-float px-6 py-16 text-center space-y-2">
            <p className="text-base font-bold text-ink">ไม่พบรายการที่ตรงกับเงื่อนไขนี้</p>
            <p className="text-[14px] text-[#666662]">
              ลองล้างตัวกรองบางข้อ หรือใช้ AI สแกนรูปเพื่อค้นหารุ่นที่ใกล้เคียง
            </p>
            <div className="pt-3 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-full bg-[#F5F5F3] px-5 py-2.5 text-[13px] font-semibold text-ink hover:bg-[#EAEAE6] cursor-pointer"
              >
                ล้างตัวกรอง
              </button>
              <Link
                href="/scan"
                className="rounded-full bg-brand px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-brand-dark"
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
