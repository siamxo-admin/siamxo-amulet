"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Camera, Menu, Plus, Search, Sparkles, X } from "lucide-react";
import type { VerticalConfig } from "@/types/collectible";

interface SiteHeaderProps {
  vertical: VerticalConfig;
}

export function SiteHeader({ vertical }: SiteHeaderProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (!q) {
      router.push(vertical.routeBase);
      return;
    }
    router.push(`${vertical.routeBase}?q=${encodeURIComponent(q)}`);
    setMobileMenuOpen(false);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#E9E4DA] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Brand lockup */}
        <div className="flex items-center gap-3 shrink-0">
          <Link href="/" className="flex items-center gap-2" aria-label="SiamXO หน้าแรก">
            <img
              src="/brand/siamxo-logo.svg"
              alt="SiamXO"
              className="h-8 w-auto sm:h-9"
            />
          </Link>
          <span className="hidden lg:inline-flex items-center rounded-full border border-[#E9E4DA] bg-[#FAF8F3] px-2.5 py-0.5 text-xs font-medium text-[#57534E]">
            {vertical.nameTh}
          </span>
        </div>

        {/* Center pill search + visual scan shortcut */}
        <form
          onSubmit={handleSearch}
          className="hidden md:flex flex-1 max-w-xl items-center rounded-full border border-[#E0D9CC] bg-[#FAF8F3] pl-4 pr-1.5 py-1 transition focus-within:border-[#C84B31] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#C84B31]/15"
        >
          <Search className="h-4 w-4 text-[#78716C] shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาพระ เช่น ลพ.คูณ ปี 36, พระสมเด็จ, วัดช้างให้..."
            className="w-full bg-transparent px-2.5 py-1 text-sm text-[#1A1A1A] placeholder:text-[#9CA3AF] focus:outline-none"
          />
          <Link
            href="/scan"
            title="ค้นหาด้วยรูปภาพ (AI Scan)"
            className="mr-1 inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-medium text-[#C84B31] hover:bg-[#C84B31]/10 transition shrink-0"
          >
            <Camera className="h-4 w-4" />
            <span className="hidden xl:inline">สแกนรูป</span>
          </Link>
          <button
            type="submit"
            className="rounded-full bg-[#1A1A1A] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#333] transition shrink-0 cursor-pointer"
          >
            ค้นหา
          </button>
        </form>

        {/* Desktop nav & CTAs */}
        <nav className="hidden md:flex items-center gap-1.5 shrink-0">
          <Link
            href={vertical.routeBase}
            className="rounded-full px-3 py-2 text-sm font-medium text-[#44403C] hover:bg-[#FAF8F3] hover:text-[#1A1A1A] transition"
          >
            ตลาด{vertical.nameTh}
          </Link>
          <Link
            href="/knowledge"
            className="rounded-full px-3 py-2 text-sm font-medium text-[#44403C] hover:bg-[#FAF8F3] hover:text-[#1A1A1A] transition"
          >
            ความรู้/ราคากลาง
          </Link>
          <Link
            href="/scan"
            className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-sm font-semibold text-[#C84B31] hover:bg-[#C84B31]/10 transition"
          >
            <Sparkles className="h-4 w-4" />
            AI สแกน
          </Link>
          <Link
            href="/sell"
            className="ml-1 inline-flex items-center gap-1.5 rounded-full bg-[#C84B31] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#A63B24] transition"
          >
            <Plus className="h-4 w-4" />
            ลงฟรี
          </Link>
        </nav>

        {/* Mobile quick actions */}
        <div className="flex md:hidden items-center gap-1.5">
          <Link
            href="/scan"
            aria-label="AI สแกนรูป"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E9E4DA] bg-[#FAF8F3] text-[#C84B31]"
          >
            <Camera className="h-4 w-4" />
          </Link>
          <Link
            href="/sell"
            className="inline-flex items-center gap-1 rounded-full bg-[#C84B31] px-3 py-1.5 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            ลงฟรี
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="เมนู"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E9E4DA] text-[#1A1A1A]"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile expandable search & links */}
      {mobileMenuOpen ? (
        <div className="md:hidden border-t border-[#E9E4DA] bg-white px-4 py-3 space-y-3">
          <form onSubmit={handleSearch} className="flex items-center gap-2 rounded-full border border-[#E0D9CC] bg-[#FAF8F3] pl-3 pr-1 py-1">
            <Search className="h-4 w-4 text-[#78716C] shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหาชื่อพระ, เกจิ, ปี พ.ศ..."
              className="w-full bg-transparent text-sm focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-full bg-[#1A1A1A] px-3.5 py-1.5 text-xs font-semibold text-white"
            >
              ค้นหา
            </button>
          </form>
          <div className="flex flex-col gap-1 text-sm font-medium">
            <Link href={vertical.routeBase} onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-[#FAF8F3]">
              ตลาด{vertical.nameTh}
            </Link>
            <Link href="/scan" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2 text-[#C84B31] hover:bg-[#C84B31]/5">
              AI สแกนรูปเช็กรุ่น & ราคา (ฟรี)
            </Link>
            <Link href="/knowledge" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-[#FAF8F3]">
              คลังความรู้ & ราคากลาง
            </Link>
            <Link href="/sell" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-[#FAF8F3]">
              ลงประกาศขายฟรีด้วย AI
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
