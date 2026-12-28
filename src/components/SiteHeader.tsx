"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Camera,
  ChevronDown,
  Crown,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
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
  const [catOpen, setCatOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const catRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const [sessionUser, setSessionUser] = useState<{
    displayName: string;
    avatarUrl?: string;
    shopSlug?: string;
    planTier?: "free" | "pro" | "premium" | "premium_plus" | "admin";
  } | null>(null);

  useEffect(() => {
    setCatOpen(false);
    setProfileOpen(false);
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) =>
        setSessionUser(
          data.user
            ? {
                ...data.user,
                planTier: data.planTier ?? "free",
              }
            : null
        )
      )
      .catch(() => {});
  }, [pathname]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (catRef.current && !catRef.current.contains(e.target as Node)) {
        setCatOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  async function handleLogout() {
    setProfileOpen(false);
    setMobileMenuOpen(false);
    await fetch("/api/auth/logout", { method: "POST" });
    setSessionUser(null);
    router.push("/");
    router.refresh();
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `${vertical.routeBase}?q=${encodeURIComponent(q)}` : vertical.routeBase);
    setMobileMenuOpen(false);
  }

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-black/[0.06]">
      {/* Single clean airy Shopio-style header row */}
      <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-3 sm:gap-5 px-4 sm:px-6">
        {/* Brand */}
        <Link href="/" className="shrink-0 flex items-center" aria-label="SiamXO หน้าแรก">
          <BrandLogo size="sm" />
        </Link>

        {/* Center soft search bar + Categories dropdown */}
        <div className="hidden md:flex flex-1 max-w-2xl items-center gap-2.5 min-w-0">
          <form
            onSubmit={handleSearch}
            className="flex flex-1 items-center h-10 rounded-full bg-[#F3F3F0] px-4 transition focus-within:bg-white focus-within:ring-2 focus-within:ring-cerulean/25"
          >
            <Search className="h-4 w-4 text-[#787872] shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหาชื่อพระ, เกจิ, วัด, ปี พ.ศ. เช่น ลพ.คูณ 36"
              className="w-full bg-transparent px-2.5 text-[14.5px] text-ink placeholder:text-[#888882] focus:outline-none"
            />
            <Link
              href="/scan"
              title="สแกนค้นหาด้วยรูปภาพ"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full text-cerulean hover:bg-cerulean-soft transition shrink-0"
            >
              <Camera className="h-4 w-4" />
            </Link>
          </form>

          {/* All 16 categories popover — never overflows right edge! */}
          <div ref={catRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setCatOpen((v) => !v)}
              className={`inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-medium transition cursor-pointer ${
                catOpen || pathname.startsWith(`${vertical.routeBase}/`)
                  ? "bg-cerulean-soft text-cerulean"
                  : "bg-[#F3F3F0] text-ink hover:bg-[#EAEAE6]"
              }`}
            >
              <LayoutGrid className="h-4 w-4 shrink-0" />
              <span>หมวดพระ</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${catOpen ? "rotate-180" : ""}`}
              />
            </button>

            {catOpen ? (
              <div className="absolute right-0 top-full z-50 mt-2 w-[480px] rounded-2xl bg-white p-4 shadow-[0_14px_38px_rgba(23,23,21,0.12)] ring-1 ring-black/[0.06] space-y-3">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[12.5px] font-bold text-ink">
                    หมวดพระเครื่องและวัตถุมงคล
                  </span>
                  <Link
                    href={vertical.routeBase}
                    onClick={() => setCatOpen(false)}
                    className="text-[12.5px] font-semibold text-cerulean hover:underline"
                  >
                    ดูทั้งหมด →
                  </Link>
                </div>

                <div className="space-y-1.5">
                  <div className="px-1 text-[11px] font-semibold text-[#787872]">
                    ประเภทวัตถุมงคล
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {vertical.entities
                      .filter((e) => e.entityType !== "monk")
                      .map((entity) => {
                        const href = `${vertical.routeBase}/${entity.slug}`;
                        const active = pathname === href;
                        return (
                          <Link
                            key={entity.slug}
                            href={href}
                            onClick={() => setCatOpen(false)}
                            className={`rounded-xl px-3 py-1.5 text-[13.5px] transition truncate ${
                              active
                                ? "bg-cerulean-soft font-semibold text-cerulean"
                                : "text-ink hover:bg-[#F5F5F3] hover:text-cerulean"
                            }`}
                          >
                            {entity.nameTh}
                          </Link>
                        );
                      })}
                  </div>
                </div>

                <div className="border-t border-black/[0.06] pt-2.5 space-y-1.5">
                  <div className="px-1 text-[11px] font-semibold text-[#787872]">
                    พระเกจิยอดนิยม
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {vertical.entities
                      .filter((e) => e.entityType === "monk")
                      .map((entity) => {
                        const href = `${vertical.routeBase}/${entity.slug}`;
                        const active = pathname === href;
                        return (
                          <Link
                            key={entity.slug}
                            href={href}
                            onClick={() => setCatOpen(false)}
                            className={`rounded-full px-3 py-1 text-[12.5px] transition ${
                              active
                                ? "bg-brand text-white font-semibold"
                                : "bg-[#F5F5F3] text-[#3B3B37] hover:bg-cerulean-soft hover:text-cerulean"
                            }`}
                          >
                            {entity.nameTh}
                          </Link>
                        );
                      })}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* Right navigation — clean, restrained, Shopio ergonomics */}
        <nav className="hidden md:flex items-center gap-1 shrink-0">
          <Link
            href={vertical.routeBase}
            className={`rounded-full px-3 py-1.5 text-[14.5px] font-medium transition ${
              pathname === vertical.routeBase
                ? "text-cerulean bg-cerulean-soft font-semibold"
                : "text-[#555550] hover:text-ink hover:bg-[#F3F3F0]"
            }`}
          >
            ตลาดพระ
          </Link>
          <Link
            href="/bundles"
            className={`rounded-full px-3 py-1.5 text-[14.5px] font-medium transition ${
              pathname.startsWith("/bundles")
                ? "text-cerulean bg-cerulean-soft font-semibold"
                : "text-[#555550] hover:text-ink hover:bg-[#F3F3F0]"
            }`}
          >
            จัดชุดสุดคุ้ม
          </Link>
          <Link
            href="/scan"
            className={`rounded-full px-3 py-1.5 text-[14.5px] font-medium transition ${
              pathname === "/scan"
                ? "text-cerulean bg-cerulean-soft font-semibold"
                : "text-[#555550] hover:text-ink hover:bg-[#F3F3F0]"
            }`}
          >
            สแกนพระ
          </Link>
          <Link
            href="/knowledge"
            className={`rounded-full px-3 py-1.5 text-[14.5px] font-medium transition ${
              pathname.startsWith("/knowledge")
                ? "text-cerulean bg-cerulean-soft font-semibold"
                : "text-[#555550] hover:text-ink hover:bg-[#F3F3F0]"
            }`}
          >
            บทความ
          </Link>
          <Link
            href="/report"
            title="ตรวจสอบรายชื่อร้องเรียน"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#555550] hover:bg-[#F3F3F0] hover:text-cerulean transition"
          >
            <ShieldCheck className="h-[18px] w-[18px]" />
          </Link>
          {sessionUser ? (
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className={`inline-flex h-10 items-center gap-2 rounded-full pl-1.5 pr-3 text-[13.5px] font-medium transition cursor-pointer max-w-[172px] ${
                  profileOpen || pathname.startsWith("/dashboard")
                    ? "bg-cerulean-soft text-cerulean"
                    : "bg-[#F3F3F0] text-ink hover:bg-[#EAEAE6]"
                }`}
              >
                {sessionUser.avatarUrl ? (
                  <img
                    src={sessionUser.avatarUrl}
                    alt={sessionUser.displayName}
                    className="h-7 w-7 rounded-full object-cover ring-1 ring-black/10 shrink-0"
                  />
                ) : (
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-brand text-[12px] font-bold text-white shrink-0">
                    {sessionUser.displayName.slice(0, 1)}
                  </span>
                )}
                <span className="truncate">{sessionUser.displayName}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 transition-transform ${profileOpen ? "rotate-180" : ""}`}
                />
              </button>

              {profileOpen ? (
                <div className="absolute right-0 top-full z-50 mt-2 w-60 rounded-2xl bg-white p-1.5 shadow-[0_14px_38px_rgba(23,23,21,0.12)] ring-1 ring-black/[0.06]">
                  <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-black/[0.06] mb-1">
                    <span className="truncate text-[13px] font-bold text-ink">
                      {sessionUser.displayName}
                    </span>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                        sessionUser.planTier === "admin"
                          ? "bg-ink text-white"
                          : sessionUser.planTier === "premium_plus"
                          ? "bg-amber-600 text-white"
                          : sessionUser.planTier === "premium"
                          ? "bg-amber-500 text-white"
                          : sessionUser.planTier === "pro"
                          ? "bg-cerulean-soft text-cerulean"
                          : "bg-[#EFEFEA] text-[#555550]"
                      }`}
                    >
                      {sessionUser.planTier === "premium_plus" ||
                      sessionUser.planTier === "premium" ||
                      sessionUser.planTier === "pro" ? (
                        <Crown className="h-2.5 w-2.5" />
                      ) : null}
                      {sessionUser.planTier === "admin"
                        ? "Admin"
                        : sessionUser.planTier === "premium_plus"
                        ? "Premium+"
                        : sessionUser.planTier === "premium"
                        ? "Premium"
                        : sessionUser.planTier === "pro"
                        ? "Pro"
                        : "Free"}
                    </span>
                  </div>
                  <Link
                    href="/dashboard"
                    onClick={() => setProfileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition ${
                      pathname === "/dashboard"
                        ? "bg-cerulean-soft text-cerulean font-semibold"
                        : "text-ink hover:bg-[#F5F5F3]"
                    }`}
                  >
                    <LayoutDashboard className="h-4 w-4 text-cerulean" />
                    บัญชีและร้านของฉัน
                  </Link>
                  <Link
                    href="/pricing"
                    onClick={() => setProfileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition ${
                      pathname === "/pricing"
                        ? "bg-amber-50 text-amber-800 font-semibold"
                        : "text-amber-800 hover:bg-amber-50/70"
                    }`}
                  >
                    <Crown className="h-4 w-4 text-amber-600" />
                    แพ็กเกจและราคา
                  </Link>
                  <Link
                    href="/dashboard/settings"
                    onClick={() => setProfileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition ${
                      pathname === "/dashboard/settings"
                        ? "bg-cerulean-soft text-cerulean font-semibold"
                        : "text-ink hover:bg-[#F5F5F3]"
                    }`}
                  >
                    <Settings className="h-4 w-4 text-[#666662]" />
                    ตั้งค่าข้อมูลผู้ขาย
                  </Link>
                  <div className="my-1 border-t border-black/[0.06]" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13.5px] font-medium text-[#555550] hover:bg-red-50 hover:text-red-600 transition cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    ออกจากระบบ
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#F3F3F0] px-3.5 text-[13.5px] font-medium text-ink hover:bg-[#EAEAE6] transition"
            >
              <User className="h-4 w-4 text-[#555550] shrink-0" />
              <span>เข้าสู่ระบบ</span>
            </Link>
          )}
          <Link
            href="/sell"
            className="ml-1 inline-flex h-10 items-center gap-1.5 rounded-full bg-brand px-4 text-[14px] font-semibold text-white shadow-sm hover:bg-brand-dark transition"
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
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#F3F3F0] text-cerulean"
          >
            <Camera className="h-4 w-4" />
          </Link>
          <Link
            href="/sell"
            className="inline-flex h-9 items-center gap-1 rounded-full bg-brand px-3 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            ลงขาย
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="เมนู"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#F3F3F0] text-ink"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile search bar */}
      <div className="md:hidden px-4 pb-2.5 bg-white">
        <form
          onSubmit={handleSearch}
          className="flex h-10 items-center gap-2 rounded-full bg-[#F3F3F0] px-3.5"
        >
          <Search className="h-4 w-4 text-[#787872] shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาชื่อพระ, เกจิ, ปี พ.ศ..."
            className="w-full bg-transparent text-[13.5px] text-ink placeholder:text-[#888882] focus:outline-none"
          />
        </form>
      </div>

      {/* Mobile menu drawer */}
      {mobileMenuOpen ? (
        <div className="md:hidden border-t border-black/[0.06] bg-white px-4 py-3 flex flex-col gap-1 text-[14.5px]">
          <Link href={vertical.routeBase} onClick={() => setMobileMenuOpen(false)} className="rounded-xl px-3 py-2 font-medium text-ink hover:bg-[#F5F5F3]">
            ตลาดพระเครื่องทั้งหมด
          </Link>
          <Link href="/bundles" onClick={() => setMobileMenuOpen(false)} className="rounded-xl px-3 py-2 font-medium text-amber-800 hover:bg-amber-50">
            จัดชุดสุดคุ้ม (Bundle)
          </Link>
          <Link href="/scan" onClick={() => setMobileMenuOpen(false)} className="rounded-xl px-3 py-2 font-medium text-cerulean hover:bg-cerulean-soft">
            สแกนรูปเช็กรุ่น (ฟรี)
          </Link>
          <Link href="/knowledge" onClick={() => setMobileMenuOpen(false)} className="rounded-xl px-3 py-2 font-medium text-ink hover:bg-[#F5F5F3]">
            บทความ & คู่มือ
          </Link>
          <Link href="/report" onClick={() => setMobileMenuOpen(false)} className="rounded-xl px-3 py-2 font-medium text-ink hover:bg-[#F5F5F3]">
            ตรวจสอบรายชื่อร้องเรียน
          </Link>
          <Link href="/sell" onClick={() => setMobileMenuOpen(false)} className="rounded-xl px-3 py-2 font-medium text-brand hover:bg-brand-soft">
            ลงประกาศขายฟรี
          </Link>
          {sessionUser ? (
            <div className="border-t border-black/[0.06] mt-1 pt-2 flex flex-col gap-0.5">
              <Link
                href="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-ink hover:bg-[#F5F5F3]"
              >
                {sessionUser.avatarUrl ? (
                  <img
                    src={sessionUser.avatarUrl}
                    alt={sessionUser.displayName}
                    className="h-6 w-6 rounded-full object-cover"
                  />
                ) : null}
                <span>บัญชีและร้านของฉัน ({sessionUser.displayName})</span>
              </Link>
              <Link
                href="/dashboard/settings"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2 font-medium text-ink hover:bg-[#F5F5F3]"
              >
                ตั้งค่าข้อมูลผู้ขาย
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-xl px-3 py-2 text-left font-medium text-red-600 hover:bg-red-50 cursor-pointer"
              >
                ออกจากระบบ
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-xl px-3 py-2 font-medium text-ink hover:bg-[#F5F5F3] border-t border-black/[0.06] mt-1 pt-3"
            >
              เข้าสู่ระบบ / สมัครด้วย LINE
            </Link>
          )}
        </div>
      ) : null}
    </header>
  );
}
