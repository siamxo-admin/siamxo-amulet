"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Camera, MapPin, Menu, Plus, Search, Sparkles, X } from "lucide-react";
import type { VerticalConfig } from "@/types/collectible";
import { BrandLogo } from "./BrandLogo";

interface SiteHeaderProps {
  vertical: VerticalConfig;
}

export function SiteHeader({ vertical }: SiteHeaderProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [province, setProvince] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (province) params.set("province", province);
    const qs = params.toString();
    router.push(qs ? `${vertical.routeBase}?${qs}` : vertical.routeBase);
    setMobileMenuOpen(false);
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white shadow-sm overflow-x-clip">
      <div className="mx-auto flex h-16 md:h-20 max-w-7xl items-center justify-between gap-2 md:gap-6 px-3.5 sm:px-6 lg:px-8">
        {/* Left: Brand Lockup */}
        <Link href="/" className="flex items-center shrink-0" aria-label="SiamXO หน้าแรก">
          <span className="md:hidden">
            <BrandLogo size="sm" />
          </span>
          <span className="hidden md:inline-flex">
            <BrandLogo size="md" showDomain />
          </span>
        </Link>

        {/* Center: Integrated Pill Search Bar (Search + Province + AI Scan + Dark Submit) */}
        <form
          onSubmit={handleSearch}
          className="hidden md:flex flex-1 max-w-2xl items-center rounded-full border border-slate-200 bg-slate-100 p-1.5 transition focus-within:border-[#D4472C]/60 focus-within:bg-white focus-within:ring-2 focus-within:ring-[#D4472C]/15"
        >
          <Search className="ml-3 h-4 w-4 text-slate-400 shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาชื่อพระ เกจิ ปี พ.ศ. เช่น ลพ.คูณ ปี 36..."
            className="w-full bg-transparent px-2.5 py-1 text-sm text-[#1E293B] placeholder:text-slate-400 focus:outline-none"
          />

          <div className="h-6 w-px bg-slate-300 mx-1.5 shrink-0" />

          <div className="flex items-center gap-1 pr-1 shrink-0">
            <MapPin className="h-4 w-4 text-[#D4472C]" />
            <select
              value={province}
              onChange={(e) => setProvince(e.target.value)}
              aria-label="เลือกจังหวัด"
              className="bg-transparent text-xs font-medium text-slate-700 focus:outline-none max-w-[110px] cursor-pointer"
            >
              <option value="">ทุกจังหวัด</option>
              {vertical.provinces.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <Link
            href="/scan"
            title="AI สแกนรูปเช็กรุ่น"
            className="mr-1.5 inline-flex h-8 w-8 items-center justify-center rounded-full text-[#D4472C] hover:bg-[#D4472C]/10 transition shrink-0"
          >
            <Camera className="h-4 w-4" />
          </Link>

          <button
            type="submit"
            className="rounded-full bg-slate-800 px-5 py-1.5 text-sm font-medium text-white hover:bg-slate-900 transition shrink-0 cursor-pointer"
          >
            ค้นหา
          </button>
        </form>

        {/* Right: Actions */}
        <nav className="hidden md:flex items-center gap-1.5 shrink-0">
          <Link
            href={vertical.routeBase}
            className="rounded-full px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-[#D4472C] transition"
          >
            ตลาด{vertical.nameTh}
          </Link>
          <Link
            href="/knowledge"
            className="hidden xl:inline-flex rounded-full px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-[#D4472C] transition"
          >
            ราคากลาง
          </Link>
          <Link
            href="/scan"
            className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-sm font-semibold text-[#D4472C] hover:bg-[#D4472C]/10 transition"
          >
            <Sparkles className="h-4 w-4" />
            สแกน AI
          </Link>
          <Link
            href="/sell"
            className="ml-1 inline-flex items-center gap-1.5 rounded-full bg-[#D4472C] px-4 py-2 text-sm font-semibold text-white shadow-md shadow-[#D4472C]/20 hover:bg-[#B83216] transition"
          >
            <Plus className="h-4 w-4" />
            ลงฟรี
          </Link>
        </nav>

        {/* Mobile Actions */}
        <div className="flex md:hidden items-center gap-1.5">
          <Link
            href="/scan"
            aria-label="AI สแกนรูป"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-[#D4472C]"
          >
            <Camera className="h-4 w-4" />
          </Link>
          <Link
            href="/sell"
            className="inline-flex items-center gap-1 rounded-full bg-[#D4472C] px-3 py-1.5 text-xs font-semibold text-white shadow-sm shadow-[#D4472C]/20"
          >
            <Plus className="h-3.5 w-3.5" />
            ลงฟรี
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="เมนู"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-700"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Search Strip (drops cleanly below header row) */}
      <div className="md:hidden border-t border-slate-100 bg-white px-4 py-2.5">
        <form
          onSubmit={handleSearch}
          className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-100 pl-3.5 pr-1 py-1"
        >
          <Search className="h-4 w-4 text-slate-400 shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาชื่อพระ, เกจิ, ปี พ.ศ..."
            className="w-full bg-transparent text-sm text-[#1E293B] focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-full bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-white shrink-0"
          >
            ค้นหา
          </button>
        </form>
      </div>

      {mobileMenuOpen ? (
        <div className="md:hidden border-t border-slate-100 bg-white px-4 py-3 flex flex-col gap-1 text-sm font-medium">
          <Link href={vertical.routeBase} onClick={() => setMobileMenuOpen(false)} className="rounded-xl px-3 py-2 hover:bg-slate-50">
            ตลาด{vertical.nameTh}
          </Link>
          <Link href="/scan" onClick={() => setMobileMenuOpen(false)} className="rounded-xl px-3 py-2 text-[#D4472C] hover:bg-[#D4472C]/5">
            AI สแกนรูปเช็กรุ่น & ราคา (ฟรี)
          </Link>
          <Link href="/knowledge" onClick={() => setMobileMenuOpen(false)} className="rounded-xl px-3 py-2 hover:bg-slate-50">
            คลังความรู้ & ราคากลาง
          </Link>
          <Link href="/sell" onClick={() => setMobileMenuOpen(false)} className="rounded-xl px-3 py-2 hover:bg-slate-50">
            ลงประกาศขายฟรีด้วย AI
          </Link>
        </div>
      ) : null}
    </header>
  );
}
