"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Crown, Layers, Search } from "lucide-react";
import type { BundleView } from "@/types/collectible";
import { normalizeThaiQuery } from "@/lib/format";
import { SteamBundleCard } from "./SteamBundleCard";

type BundleSort = "discount_desc" | "newest" | "price_asc" | "price_desc";

export function BundlesBrowser({ bundles }: { bundles: BundleView[] }) {
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<BundleSort>("discount_desc");

  const filtered = useMemo(() => {
    const q = normalizeThaiQuery(query);
    const list = bundles.filter((b) => {
      if (!q) return true;
      const haystack = normalizeThaiQuery(
        [
          b.title,
          b.description,
          b.seller.displayName,
          b.seller.province,
          ...b.items.map((it) => it.title),
        ].join(" ")
      );
      return haystack.includes(q);
    });

    const sorted = [...list];
    if (sortBy === "discount_desc") {
      sorted.sort((a, b) => b.discountPct - a.discountPct || b.discountThb - a.discountThb);
    } else if (sortBy === "price_asc") {
      sorted.sort((a, b) => a.bundlePriceThb - b.bundlePriceThb);
    } else if (sortBy === "price_desc") {
      sorted.sort((a, b) => b.bundlePriceThb - a.bundlePriceThb);
    } else {
      sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return sorted;
  }, [bundles, query, sortBy]);

  return (
    <div className="space-y-4">
      {/* Slim Search & Sort Bar */}
      <div className="card-float p-2.5 sm:p-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#888882]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาชื่อชุด, ชื่อพระในชุด, ชื่อร้าน..."
            className="h-9.5 w-full rounded-xl bg-[#F5F5F3] pl-10 pr-3.5 text-[14px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2.5">
          <span className="text-[13px] text-[#666662] whitespace-nowrap">
            พบ <strong className="text-ink tabular-nums">{filtered.length}</strong> ชุด
          </span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as BundleSort)}
            className="h-9.5 rounded-xl bg-[#F5F5F3] px-3 text-[13.5px] font-medium text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
          >
            <option value="discount_desc">ลดเยอะสุด (%)</option>
            <option value="newest">มาใหม่ล่าสุด</option>
            <option value="price_asc">ราคาต่ำ → สูง</option>
            <option value="price_desc">ราคาสูง → ต่ำ</option>
          </select>
        </div>
      </div>

      {/* Bundle Feed */}
      {filtered.length === 0 ? (
        <div className="card-float px-6 py-10 text-center space-y-2.5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cerulean-soft text-cerulean">
            <Layers className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-bold text-ink">
            {bundles.length === 0
              ? "ยังไม่มีรายการจัดชุดโปรโมชันในขณะนี้"
              : "ไม่พบชุดสินค้าที่ตรงกับคำค้นหา"}
          </h2>
          <p className="mx-auto max-w-md text-[13.5px] text-[#555550] leading-relaxed">
            {bundles.length === 0
              ? "สมาชิกร้านค้า Pro รายเดือนสามารถนำพระเครื่องที่ลงขายอยู่แล้ว 2 องค์ขึ้นไป มาจับคู่ขายยกชุดราคาพิเศษได้ทันที"
              : "ลองเปลี่ยนคำค้นหา หรือกลับไปชมตลาดพระทั้งหมดครับ"}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <Link
              href="/dashboard/bundles"
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-amber-600 px-5 text-[13.5px] font-semibold text-white hover:bg-amber-700 transition"
            >
              <Crown className="h-4 w-4" />
              สร้างชุดโปรโมชัน (Pro)
            </Link>
            <Link
              href="/amulet"
              className="inline-flex h-10 items-center rounded-full bg-[#F3F3F0] px-5 text-[13.5px] font-semibold text-ink hover:bg-[#E7E7E2] transition"
            >
              เข้าตลาดพระทั้งหมด
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((bundle) => (
            <SteamBundleCard key={bundle.id} bundle={bundle} />
          ))}
        </div>
      )}
    </div>
  );
}
