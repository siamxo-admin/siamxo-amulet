"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Camera,
  ChevronDown,
  ChevronRight,
  Crown,
  Heart,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Star,
  Store,
  User,
  Wrench,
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
    setMobileMenuOpen(false);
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
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileMenuOpen(false);
    }
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [mobileMenuOpen]);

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

  const planBadge = sessionUser
    ? sessionUser.planTier === "admin"
      ? { label: "Admin", cls: "bg-ink text-white", crown: false }
      : sessionUser.planTier === "premium_plus"
      ? { label: "Premium+", cls: "bg-amber-600 text-white", crown: true }
      : sessionUser.planTier === "premium"
      ? { label: "Premium", cls: "bg-amber-500 text-white", crown: true }
      : sessionUser.planTier === "pro"
      ? { label: "Pro", cls: "bg-cerulean-soft text-cerulean", crown: true }
      : { label: "Free", cls: "bg-[#EFEFEA] text-[#555550]", crown: false }
    : null;

  const mobileCategoryPreview = vertical.entities
    .filter((e) => e.entityType !== "monk")
    .slice(0, 6);

  return (
    <>
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md shadow-[0_2px_12px_rgba(23,23,21,0.08)]">
      {/* Row 1: Brand + Spacious Search Bar + Account & Primary CTA */}
      <div className="mx-auto flex h-14 md:h-[60px] max-w-[1320px] items-center justify-between gap-3 sm:gap-5 px-4 sm:px-6">
        {/* Brand */}
        <Link href="/" className="shrink-0 flex items-center" aria-label="SiamXO หน้าแรก">
          <BrandLogo size="sm" />
        </Link>

        {/* Wide comfortable search bar + Categories dropdown */}
        <div className="hidden md:flex flex-1 max-w-[660px] items-center gap-2.5 min-w-0">
          <form
            onSubmit={handleSearch}
            className="flex flex-1 items-center h-11 rounded-full bg-[#F3F3F0] px-4 transition focus-within:bg-white focus-within:ring-2 focus-within:ring-cerulean/25"
          >
            <Search className="h-[18px] w-[18px] text-[#787872] shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหาชื่อพระ, เกจิ, วัด, ปี พ.ศ. เช่น ลพ.คูณ 36"
              className="w-full bg-transparent px-3 text-[15px] text-ink placeholder:text-[#7F7F79] focus:outline-none"
            />
            <Link
              href="/scan"
              title="สแกนค้นหาด้วยรูปภาพ"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-cerulean hover:bg-cerulean-soft transition shrink-0"
            >
              <Camera className="h-[18px] w-[18px]" />
            </Link>
          </form>

          {/* All 16 categories popover — never overflows right edge! */}
          <div ref={catRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setCatOpen((v) => !v)}
              className={`inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-[14.5px] font-medium transition cursor-pointer whitespace-nowrap ${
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
              <div className="absolute right-0 top-full z-50 mt-2 w-[500px] rounded-2xl bg-white p-4 shadow-[0_14px_38px_rgba(23,23,21,0.12)] ring-1 ring-black/[0.06] space-y-3">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[14px] font-bold text-ink">
                    หมวดพระเครื่องและวัตถุมงคล
                  </span>
                  <Link
                    href={vertical.routeBase}
                    onClick={() => setCatOpen(false)}
                    className="text-[13.5px] font-semibold text-cerulean hover:underline"
                  >
                    ดูทั้งหมด →
                  </Link>
                </div>

                <div className="space-y-1.5">
                  <div className="px-1 text-[12px] font-semibold text-[#787872]">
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
                            className={`rounded-xl px-3 py-1.5 text-[14px] transition truncate ${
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
                  <div className="px-1 text-[12px] font-semibold text-[#787872]">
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
                            className={`rounded-full px-3 py-1 text-[13.5px] transition ${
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

        {/* Right Utility Icons + Profile + Primary CTA */}
        <div className="hidden md:flex items-center gap-1.5 shrink-0">
          <Link
            href="/favorites"
            title="รายการที่ถูกใจ / บันทึกไว้"
            aria-label="รายการที่ถูกใจ"
            className={`inline-flex h-10 w-10 items-center justify-center rounded-full transition ${
              pathname === "/favorites"
                ? "bg-brand-soft text-brand"
                : "text-[#555550] hover:bg-[#F3F3F0] hover:text-brand"
            }`}
          >
            <Heart className="h-[19px] w-[19px]" />
          </Link>
          <Link
            href="/report"
            title="แจ้งปัญหา / รายงานประกาศ"
            aria-label="แจ้งปัญหา / รายงานประกาศ"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#555550] hover:bg-[#F3F3F0] hover:text-cerulean transition"
          >
            <ShieldCheck className="h-[19px] w-[19px]" />
          </Link>
          {sessionUser ? (
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className={`inline-flex h-10 items-center gap-2 rounded-full pl-1.5 pr-3.5 text-[14px] font-medium transition cursor-pointer max-w-[186px] ${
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
                    <span className="truncate text-[13.5px] font-bold text-ink">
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
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[14px] font-medium transition ${
                      pathname === "/dashboard"
                        ? "bg-cerulean-soft text-cerulean font-semibold"
                        : "text-ink hover:bg-[#F5F5F3]"
                    }`}
                  >
                    <LayoutDashboard className="h-4 w-4 text-cerulean" />
                    บัญชีและร้านของฉัน
                  </Link>
                  <Link
                    href="/favorites"
                    onClick={() => setProfileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[14px] font-medium transition ${
                      pathname === "/favorites"
                        ? "bg-brand-soft text-brand font-semibold"
                        : "text-ink hover:bg-[#F5F5F3]"
                    }`}
                  >
                    <Heart className="h-4 w-4 text-brand" />
                    รายการที่ถูกใจ / บันทึกไว้
                  </Link>
                  <Link
                    href="/pricing"
                    onClick={() => setProfileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[14px] font-medium transition ${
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
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[14px] font-medium transition ${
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
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[14px] font-medium text-[#555550] hover:bg-red-50 hover:text-red-600 transition cursor-pointer"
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
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#F3F3F0] px-4 text-[14px] font-medium text-ink hover:bg-[#EAEAE6] transition whitespace-nowrap"
            >
              <User className="h-4 w-4 text-[#555550] shrink-0" />
              <span>เข้าสู่ระบบ</span>
            </Link>
          )}
          <Link
            href="/sell"
            className="ml-0.5 inline-flex h-10 items-center gap-1.5 rounded-full bg-brand px-4.5 text-[14.5px] font-semibold text-white shadow-sm hover:bg-brand-dark transition whitespace-nowrap"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            ลงขายฟรี
          </Link>
        </div>

        {/* Mobile compact controls — clear Login / Profile access + Menu */}
        <div className="flex md:hidden items-center gap-2 shrink-0">
          {sessionUser ? (
            <Link
              href="/dashboard"
              aria-label="บัญชีและร้านของฉัน"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#F3F3F0] pl-1 pr-2.5 text-[12.5px] font-semibold text-ink max-w-[136px]"
            >
              {sessionUser.avatarUrl ? (
                <img
                  src={sessionUser.avatarUrl}
                  alt={sessionUser.displayName}
                  className="h-7 w-7 rounded-full object-cover ring-1 ring-black/10 shrink-0"
                />
              ) : (
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-brand text-[11px] font-bold text-white shrink-0">
                  {sessionUser.displayName.slice(0, 1)}
                </span>
              )}
              <span className="truncate">{sessionUser.displayName}</span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-brand px-3.5 text-[13px] font-semibold text-white shadow-xs active:scale-95 transition"
            >
              <User className="h-3.5 w-3.5 shrink-0" />
              <span>เข้าสู่ระบบ</span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="เมนูทั้งหมด"
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#F3F3F0] text-ink active:scale-95 transition"
          >
            {mobileMenuOpen ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
          </button>
        </div>
      </div>

      {/* Row 2 (Desktop): Clean airy primary navigation bar */}
      <nav className="hidden md:block border-t border-black/[0.05]">
        <div className="mx-auto flex h-9.5 max-w-[1320px] items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-1.5">
            <Link
              href={vertical.routeBase}
              className={`rounded-full px-3.5 py-1 text-[14.5px] font-medium transition whitespace-nowrap ${
                pathname === vertical.routeBase
                  ? "text-cerulean bg-cerulean-soft font-semibold"
                  : "text-[#4B4B47] hover:text-ink hover:bg-[#F3F3F0]"
              }`}
            >
              ตลาดพระ
            </Link>
            <Link
              href="/bundles"
              className={`rounded-full px-3.5 py-1 text-[14.5px] font-medium transition whitespace-nowrap ${
                pathname.startsWith("/bundles")
                  ? "text-cerulean bg-cerulean-soft font-semibold"
                  : "text-[#4B4B47] hover:text-ink hover:bg-[#F3F3F0]"
              }`}
            >
              จัดชุดสุดคุ้ม
            </Link>
            <Link
              href="/services"
              className={`rounded-full px-3.5 py-1 text-[14.5px] font-medium transition whitespace-nowrap ${
                pathname.startsWith("/services")
                  ? "text-cerulean bg-cerulean-soft font-semibold"
                  : "text-[#4B4B47] hover:text-ink hover:bg-[#F3F3F0]"
              }`}
            >
              งานช่าง &amp; เลี่ยมกรอบ
            </Link>
            <Link
              href="/scan"
              className={`rounded-full px-3.5 py-1 text-[14.5px] font-medium transition whitespace-nowrap ${
                pathname === "/scan"
                  ? "text-cerulean bg-cerulean-soft font-semibold"
                  : "text-[#4B4B47] hover:text-ink hover:bg-[#F3F3F0]"
              }`}
            >
              สแกนพระ AI
            </Link>
            <Link
              href="/knowledge"
              className={`rounded-full px-3.5 py-1 text-[14.5px] font-medium transition whitespace-nowrap ${
                pathname.startsWith("/knowledge")
                  ? "text-cerulean bg-cerulean-soft font-semibold"
                  : "text-[#4B4B47] hover:text-ink hover:bg-[#F3F3F0]"
              }`}
            >
              บทความ &amp; คู่มือ
            </Link>
          </div>
          <div className="flex items-center gap-2">
            {sessionUser ? (
              <Link
                href="/dashboard/boost"
                className={`inline-flex h-7 items-center gap-1 rounded-full px-3 text-[12.5px] font-semibold transition whitespace-nowrap ${
                  pathname.startsWith("/dashboard/boost")
                    ? "bg-sage-dark text-white ring-1 ring-sage-dark"
                    : "bg-sage-soft text-sage-dark ring-1 ring-sage-line hover:bg-sage-dark hover:text-white"
                }`}
              >
                <Star className="h-3 w-3 fill-current shrink-0" />
                <span>ปักหมุดแนะนำ</span>
              </Link>
            ) : null}
            <Link
              href="/pricing"
              className="inline-flex h-7 items-center gap-1.5 rounded-full bg-gradient-to-r from-[#FFF8E6] via-[#FFF3D1] to-[#FDEBB8] px-3 text-[13px] font-bold text-[#8A5A00] ring-1 ring-amber-300/70 shadow-[0_1px_4px_rgba(217,155,38,0.18)] hover:brightness-[0.98] hover:ring-amber-400/80 transition whitespace-nowrap"
            >
              <Crown className="h-3.5 w-3.5 text-amber-500 fill-amber-400/40 shrink-0" />
              <span>แพ็กเกจร้านค้า</span>
            </Link>
          </div>
        </div>
      </nav>

      {/* Mobile search bar with inline AI Camera icon */}
      <div className="md:hidden px-4 pb-2.5 bg-white">
        <form
          onSubmit={handleSearch}
          className="flex h-10 items-center gap-2 rounded-full bg-[#F3F3F0] pl-3.5 pr-1.5 focus-within:bg-white focus-within:ring-2 focus-within:ring-cerulean/25 transition"
        >
          <Search className="h-4 w-4 text-[#787872] shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาชื่อพระ, เกจิ, ปี พ.ศ..."
            className="w-full bg-transparent text-[16px] md:text-[15px] text-ink placeholder:text-[#888882] focus:outline-none"
          />
          <Link
            href="/scan"
            aria-label="สแกนค้นหาด้วยรูป"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-cerulean shadow-2xs"
          >
            <Camera className="h-4 w-4" />
          </Link>
        </form>
      </div>

    </header>

      {/* Mobile Full-Height Slide-Over Drawer (outside <header> so backdrop-blur never traps fixed positioning) */}
      {mobileMenuOpen ? (
        <div
          className="fixed inset-0 z-50 md:hidden flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="เมนูทั้งหมด"
        >
          {/* Dimmed backdrop */}
          <button
            type="button"
            aria-label="ปิดเมนู"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
          />

          {/* Drawer sheet */}
          <aside className="relative z-10 flex h-full w-[min(86vw,340px)] flex-col bg-[#FAF9F6] shadow-[-12px_0_36px_rgba(23,23,21,0.18)]">
            {/* Drawer Header */}
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-black/[0.06] bg-white px-4">
              <BrandLogo size="sm" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="ปิดเมนู"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#F3F3F0] text-ink active:scale-95 transition"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
              {/* Account Card */}
              {sessionUser ? (
                <div className="overflow-hidden rounded-2xl bg-white shadow-[0_2px_10px_rgba(23,23,21,0.05)] ring-1 ring-black/[0.05]">
                  <Link
                    href="/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 p-3.5 active:bg-[#F7F7F4] transition"
                  >
                    {sessionUser.avatarUrl ? (
                      <img
                        src={sessionUser.avatarUrl}
                        alt={sessionUser.displayName}
                        className="h-11 w-11 rounded-full object-cover ring-1 ring-black/10 shrink-0"
                      />
                    ) : (
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-brand text-[15px] font-bold text-white shrink-0">
                        {sessionUser.displayName.slice(0, 1)}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="truncate text-[15px] font-bold text-ink">
                          {sessionUser.displayName}
                        </span>
                        {planBadge ? (
                          <span
                            className={`inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${planBadge.cls}`}
                          >
                            {planBadge.crown ? <Crown className="h-2.5 w-2.5" /> : null}
                            {planBadge.label}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-[12px] text-[#666662]">
                        จัดการหน้าร้านและประกาศของคุณ
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-[#A8A8A2] shrink-0" />
                  </Link>
                  <div className="grid grid-cols-2 divide-x divide-black/[0.06] border-t border-black/[0.06] bg-[#FCFCFA]">
                    <Link
                      href="/dashboard"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex h-10 items-center justify-center gap-1.5 text-[13px] font-medium text-ink active:bg-[#F2F2EE]"
                    >
                      <LayoutDashboard className="h-3.5 w-3.5 text-cerulean" />
                      หน้าร้านของฉัน
                    </Link>
                    <Link
                      href="/dashboard/settings"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex h-10 items-center justify-center gap-1.5 text-[13px] font-medium text-ink active:bg-[#F2F2EE]"
                    >
                      <Settings className="h-3.5 w-3.5 text-[#666662]" />
                      ตั้งค่าร้านค้า
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl bg-white p-4 shadow-[0_2px_10px_rgba(23,23,21,0.05)] ring-1 ring-black/[0.05] space-y-3">
                  <div>
                    <p className="text-[15px] font-bold text-ink">เข้าสู่ระบบ SiamXO</p>
                    <p className="mt-0.5 text-[12.5px] text-[#666662]">
                      ลงขายพระฟรี จัดการหน้าร้าน และบันทึกรายการที่ถูกใจ
                    </p>
                  </div>
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex h-10.5 w-full items-center justify-center gap-2 rounded-full bg-brand px-4 text-[14px] font-semibold text-white shadow-xs active:scale-[0.98] transition"
                  >
                    <User className="h-4 w-4" />
                    เข้าสู่ระบบ / สมัครสมาชิก
                  </Link>
                </div>
              )}

              {/* Section 1: Explore */}
              <div className="space-y-1.5">
                <p className="px-1.5 text-[11.5px] font-semibold tracking-wide text-[#787872]">
                  สำรวจตลาด
                </p>
                <div className="overflow-hidden rounded-2xl bg-white shadow-[0_2px_8px_rgba(23,23,21,0.04)] ring-1 ring-black/[0.05] divide-y divide-black/[0.05]">
                  {[
                    {
                      href: vertical.routeBase,
                      label: "ตลาดพระเครื่องทั้งหมด",
                      icon: Store,
                      iconCls: "bg-[#F3F3F0] text-ink",
                      active: pathname === vertical.routeBase,
                    },
                    {
                      href: "/bundles",
                      label: "จัดชุดสุดคุ้ม (Bundle)",
                      icon: Layers,
                      iconCls: "bg-amber-50 text-amber-700",
                      active: pathname.startsWith("/bundles"),
                    },
                    {
                      href: "/services",
                      label: "งานช่าง & เลี่ยมกรอบ",
                      icon: Wrench,
                      iconCls: "bg-cerulean-soft text-cerulean",
                      active: pathname.startsWith("/services"),
                    },
                    {
                      href: "/knowledge",
                      label: "บทความ & คู่มือ",
                      icon: BookOpen,
                      iconCls: "bg-[#F3F3F0] text-[#4B4B47]",
                      active: pathname.startsWith("/knowledge"),
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex items-center gap-3 px-3.5 py-2.5 transition active:bg-[#F5F5F2] ${
                          item.active ? "bg-cerulean-soft/60" : ""
                        }`}
                      >
                        <span
                          className={`inline-flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl ${item.iconCls}`}
                        >
                          <Icon className="h-4.5 w-4.5" />
                        </span>
                        <span
                          className={`flex-1 truncate text-[14.5px] ${
                            item.active
                              ? "font-semibold text-cerulean"
                              : "font-medium text-ink"
                          }`}
                        >
                          {item.label}
                        </span>
                        <ChevronRight className="h-4 w-4 text-[#B4B4AE] shrink-0" />
                      </Link>
                    );
                  })}
                </div>
              </div>

              {/* Section 2: Quick Categories */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1.5">
                  <p className="text-[11.5px] font-semibold tracking-wide text-[#787872]">
                    หมวดพระยอดนิยม
                  </p>
                  <Link
                    href={vertical.routeBase}
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-[12px] font-semibold text-cerulean"
                  >
                    ดูทั้งหมด
                  </Link>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {mobileCategoryPreview.map((entity) => {
                    const href = `${vertical.routeBase}/${entity.slug}`;
                    const active = pathname === href;
                    return (
                      <Link
                        key={entity.slug}
                        href={href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`rounded-full px-3 py-1.5 text-[13px] font-medium transition ${
                          active
                            ? "bg-cerulean text-white"
                            : "bg-white text-[#3B3B37] ring-1 ring-black/[0.07] active:bg-[#F2F2EE]"
                        }`}
                      >
                        {entity.nameTh}
                      </Link>
                    );
                  })}
                </div>
              </div>

              {/* Section 3: Tools & Support */}
              <div className="space-y-1.5">
                <p className="px-1.5 text-[11.5px] font-semibold tracking-wide text-[#787872]">
                  เครื่องมือและช่วยเหลือ
                </p>
                <div className="overflow-hidden rounded-2xl bg-white shadow-[0_2px_8px_rgba(23,23,21,0.04)] ring-1 ring-black/[0.05] divide-y divide-black/[0.05]">
                  {[
                    {
                      href: "/scan",
                      label: "สแกนรูปเช็กรุ่น AI",
                      badge: "ฟรี",
                      badgeCls: "bg-cerulean-soft text-cerulean",
                      icon: Camera,
                      iconCls: "bg-cerulean-soft text-cerulean",
                      active: pathname === "/scan",
                    },
                    {
                      href: "/favorites",
                      label: "รายการที่ถูกใจ",
                      icon: Heart,
                      iconCls: "bg-brand-soft text-brand",
                      active: pathname === "/favorites",
                    },
                    {
                      href: "/pricing",
                      label: "แพ็กเกจร้านค้า",
                      badge: "Pro",
                      badgeCls: "bg-amber-100 text-amber-800",
                      icon: Crown,
                      iconCls: "bg-amber-50 text-amber-600",
                      active: pathname === "/pricing",
                    },
                    ...(sessionUser
                      ? [
                          {
                            href: "/dashboard/boost",
                            label: "ปักหมุดแนะนำ & โปรโมต",
                            badge: "฿29+",
                            badgeCls: "bg-sage-soft text-sage-dark",
                            icon: Star,
                            iconCls: "bg-sage-soft text-sage-dark",
                            active: pathname.startsWith("/dashboard/boost"),
                          },
                        ]
                      : []),
                    {
                      href: "/report",
                      label: "แจ้งปัญหา / รายงานประกาศ",
                      icon: ShieldCheck,
                      iconCls: "bg-[#F3F3F0] text-[#4B4B47]",
                      active: pathname === "/report",
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex items-center gap-3 px-3.5 py-2.5 transition active:bg-[#F5F5F2] ${
                          item.active ? "bg-cerulean-soft/60" : ""
                        }`}
                      >
                        <span
                          className={`inline-flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl ${item.iconCls}`}
                        >
                          <Icon className="h-4.5 w-4.5" />
                        </span>
                        <span
                          className={`flex-1 truncate text-[14.5px] ${
                            item.active
                              ? "font-semibold text-cerulean"
                              : "font-medium text-ink"
                          }`}
                        >
                          {item.label}
                        </span>
                        {item.badge ? (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold leading-none ${item.badgeCls}`}
                          >
                            {item.badge}
                          </span>
                        ) : null}
                        <ChevronRight className="h-4 w-4 text-[#B4B4AE] shrink-0" />
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="shrink-0 border-t border-black/[0.06] bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              {sessionUser ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex h-10.5 w-full items-center justify-center gap-2 rounded-full bg-red-50 text-[14px] font-semibold text-red-600 ring-1 ring-red-100 active:bg-red-100 transition cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  ออกจากระบบ
                </button>
              ) : (
                <Link
                  href="/sell"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex h-10.5 w-full items-center justify-center gap-1.5 rounded-full bg-[#F3F3F0] text-[14px] font-semibold text-ink active:bg-[#E8E8E3] transition"
                >
                  <Plus className="h-4 w-4" />
                  ลงขายพระเครื่องฟรี
                </Link>
              )}
            </div>
          </aside>
        </div>
      ) : null}
    </>
  );
}
