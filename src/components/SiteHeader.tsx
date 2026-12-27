"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Camera, ChevronDown, Menu, Plus, Search, User, X } from "lucide-react";
import type { VerticalConfig } from "@/types/collectible";
import { BrandLogo } from "./BrandLogo";

interface SiteHeaderProps {
  vertical: VerticalConfig;
}

export function SiteHeader({ vertical }: SiteHeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const [userName, setUserName] = useState<string | null>(null);

  const primaryEntities = vertical.entities.slice(0, 10);
  const moreEntities = vertical.entities.slice(10);
  const isMoreActive = moreEntities.some((e) => pathname === `${vertical.routeBase}/${e.slug}`);

  useEffect(() => {
    setMoreOpen(false);
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => setUserName(data.user?.displayName ?? null))
      .catch(() => {});
  }, [pathname]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `${vertical.routeBase}?q=${encodeURIComponent(q)}` : vertical.routeBase);
    setMobileMenuOpen(false);
  }

  return (
    <header className="sticky top-0 z-40 w-full bg-white border-t-[3px] border-t-cerulean border-b border-[#E5E5E0]">
      {/* Primary Utility Bar */}
      <div className="mx-auto flex h-14 sm:h-15 max-w-[1320px] items-center justify-between gap-3 sm:gap-6 px-4 sm:px-6">
        {/* Brand */}
        <Link href="/" className="shrink-0 flex items-center" aria-label="SiamXO หน้าแรก">
          <BrandLogo size="sm" />
        </Link>

        {/* Clean restrained search bar (Mercari / Chrono24 style) */}
        <form
          onSubmit={handleSearch}
          className="hidden md:flex flex-1 max-w-xl items-center h-10 rounded-lg border border-[#DCDCD6] bg-[#F7F7F5] px-3 transition focus-within:border-[#141413] focus-within:bg-white"
        >
          <Search className="h-4 w-4 text-[#888882] shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาชื่อพระ, เกจิ, วัด, ปี พ.ศ. เช่น ลพ.คูณ 36"
            className="w-full bg-transparent px-2.5 text-[14.5px] text-[#141413] placeholder:text-[#888882] focus:outline-none"
          />
          <Link
            href="/scan"
            title="ค้นหาด้วยรูปภาพ"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-cerulean hover:bg-cerulean-soft transition shrink-0"
          >
            <Camera className="h-4 w-4" />
          </Link>
        </form>

        {/* Right nav — calm, flat, readable */}
        <nav className="hidden md:flex items-center gap-1 shrink-0">
          <Link
            href={vertical.routeBase}
            className={`rounded-md px-3 py-1.5 text-[15px] font-medium transition ${
              pathname === vertical.routeBase
                ? "text-cerulean bg-cerulean-soft font-semibold"
                : "text-[#555550] hover:text-cerulean hover:bg-cerulean-soft/60"
            }`}
          >
            ตลาดพระ
          </Link>
          <Link
            href="/scan"
            className={`rounded-md px-3 py-1.5 text-[15px] font-medium transition ${
              pathname === "/scan"
                ? "text-cerulean bg-cerulean-soft font-semibold"
                : "text-[#555550] hover:text-cerulean hover:bg-cerulean-soft/60"
            }`}
          >
            สแกนรู้จักพระ
          </Link>
          <Link
            href="/knowledge"
            className={`rounded-md px-3 py-1.5 text-[15px] font-medium transition ${
              pathname.startsWith("/knowledge")
                ? "text-cerulean bg-cerulean-soft font-semibold"
                : "text-[#555550] hover:text-cerulean hover:bg-cerulean-soft/60"
            }`}
          >
            บทความ
          </Link>
          <span className="mx-1.5 h-5 w-px bg-[#E5E5E0]" />
          <Link
            href={userName ? "/dashboard" : "/login"}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#DCDCD6] bg-white px-3 text-[14px] font-medium text-[#141413] hover:bg-[#F7F7F5] transition max-w-[140px]"
          >
            <User className="h-4 w-4 text-[#666662] shrink-0" />
            <span className="truncate">{userName || "เข้าสู่ระบบ"}</span>
          </Link>
          <Link
            href="/sell"
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#D4472C] px-4 text-[14.5px] font-semibold text-white hover:bg-[#B63920] transition"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            ลงขายฟรี
          </Link>
        </nav>

        {/* Mobile compact controls */}
        <div className="flex md:hidden items-center gap-1.5 shrink-0">
          <Link
            href="/scan"
            aria-label="ค้นหาด้วยรูป"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E5E0] text-[#444440]"
          >
            <Camera className="h-4 w-4" />
          </Link>
          <Link
            href="/sell"
            className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#D4472C] px-2.5 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            ลงขาย
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="เมนู"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E5E0] text-[#444440]"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Desktop Category Sub-Nav (fits cleanly with "หมวดเพิ่มเติม" dropdown — zero clipping!) */}
      <div className="hidden md:block border-t border-[#F0F0EC] bg-white">
        <div className="mx-auto flex h-11 max-w-[1320px] items-center justify-between gap-4 px-6 text-[14.5px]">
          <div className="flex h-full items-center gap-5 lg:gap-6 min-w-0">
            <Link
              href={vertical.routeBase}
              className={`shrink-0 h-full inline-flex items-center border-b-2 transition ${
                pathname === vertical.routeBase
                  ? "border-cerulean font-semibold text-cerulean"
                  : "border-transparent text-[#666662] hover:text-cerulean"
              }`}
            >
              ทั้งหมด
            </Link>
            {primaryEntities.map((entity) => {
              const href = `${vertical.routeBase}/${entity.slug}`;
              const active = pathname === href;
              return (
                <Link
                  key={entity.slug}
                  href={href}
                  className={`shrink-0 h-full inline-flex items-center border-b-2 transition whitespace-nowrap ${
                    active
                      ? "border-cerulean font-semibold text-cerulean"
                      : "border-transparent text-[#666662] hover:text-cerulean"
                  }`}
                >
                  {entity.nameTh}
                </Link>
              );
            })}
          </div>

          {moreEntities.length > 0 ? (
            <div ref={moreRef} className="relative h-full shrink-0 flex items-center">
              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                className={`h-full inline-flex items-center gap-1 border-b-2 transition whitespace-nowrap cursor-pointer ${
                  isMoreActive || moreOpen
                    ? "border-cerulean font-semibold text-cerulean"
                    : "border-transparent text-[#555550] hover:text-cerulean"
                }`}
              >
                หมวดเพิ่มเติม
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${moreOpen ? "rotate-180" : ""}`}
                />
              </button>

              {moreOpen ? (
                <div className="absolute right-0 top-full z-50 mt-0.5 w-64 rounded-xl border border-[#E5E5E0] bg-white p-1.5 shadow-lg">
                  {moreEntities.map((entity) => {
                    const href = `${vertical.routeBase}/${entity.slug}`;
                    const active = pathname === href;
                    return (
                      <Link
                        key={entity.slug}
                        href={href}
                        onClick={() => setMoreOpen(false)}
                        className={`block rounded-lg px-3 py-2 text-[14px] transition ${
                          active
                            ? "bg-cerulean-soft font-semibold text-cerulean"
                            : "text-[#2E2E2B] hover:bg-cerulean-soft/60 hover:text-cerulean"
                        }`}
                      >
                        {entity.nameTh}
                      </Link>
                    );
                  })}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {/* Mobile search bar */}
      <div className="md:hidden border-t border-[#F0F0EC] px-4 py-2 bg-white">
        <form
          onSubmit={handleSearch}
          className="flex h-9 items-center gap-2 rounded-lg border border-[#DCDCD6] bg-[#F7F7F5] px-3"
        >
          <Search className="h-3.5 w-3.5 text-[#888882] shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาชื่อพระ, เกจิ, ปี พ.ศ..."
            className="w-full bg-transparent text-[13px] text-[#141413] placeholder:text-[#888882] focus:outline-none"
          />
        </form>
      </div>

      {/* Mobile menu drawer */}
      {mobileMenuOpen ? (
        <div className="md:hidden border-t border-[#E5E5E0] bg-white px-4 py-2.5 flex flex-col gap-0.5 text-[14px]">
          <Link href={vertical.routeBase} onClick={() => setMobileMenuOpen(false)} className="rounded-md px-2.5 py-2 font-medium text-[#141413] hover:bg-[#F7F7F5]">
            ตลาดพระเครื่องทั้งหมด
          </Link>
          <Link href="/scan" onClick={() => setMobileMenuOpen(false)} className="rounded-md px-2.5 py-2 font-medium text-[#D4472C] hover:bg-[#F7F7F5]">
            เช็กรุ่น & ราคาจากรูป (ฟรี)
          </Link>
          <Link href="/knowledge" onClick={() => setMobileMenuOpen(false)} className="rounded-md px-2.5 py-2 font-medium text-[#141413] hover:bg-[#F7F7F5]">
            บทความ & ราคากลาง
          </Link>
          <Link href="/sell" onClick={() => setMobileMenuOpen(false)} className="rounded-md px-2.5 py-2 font-medium text-[#141413] hover:bg-[#F7F7F5]">
            ลงประกาศขายฟรี
          </Link>
          <Link
            href={userName ? "/dashboard" : "/login"}
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-md px-2.5 py-2 font-medium text-[#141413] hover:bg-[#F7F7F5] border-t border-[#F0F0EC] mt-1 pt-2.5"
          >
            {userName ? `บัญชีของฉัน (${userName})` : "เข้าสู่ระบบ / สมัครด้วย LINE"}
          </Link>
        </div>
      ) : null}
    </header>
  );
}
