"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Camera, Home, LogIn, Plus, Store, User } from "lucide-react";

export function MobileBottomNav() {
  const pathname = usePathname();
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setLoggedIn(Boolean(data?.user)))
      .catch(() => setLoggedIn(false));
  }, [pathname]);

  // Keep focused full-screen flows uncluttered
  if (
    pathname === "/login" ||
    pathname.startsWith("/admin")
  ) {
    return null;
  }

  const isHome = pathname === "/";
  const isMarket = pathname.startsWith("/amulet");
  const isScan = pathname === "/scan";
  const isAccount = pathname.startsWith("/dashboard");

  return (
    <nav
      aria-label="เมนูหลักมือถือ"
      className="md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-black/[0.08] bg-white/95 backdrop-blur-md shadow-[0_-2px_12px_rgba(23,23,21,0.06)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid h-16 grid-cols-5 items-center px-1">
        <Link
          href="/"
          className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition ${
            isHome ? "text-cerulean font-semibold" : "text-[#666662]"
          }`}
        >
          <Home className={`h-5 w-5 ${isHome ? "stroke-[2.3]" : ""}`} />
          <span>หน้าแรก</span>
        </Link>

        <Link
          href="/amulet"
          className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition ${
            isMarket ? "text-cerulean font-semibold" : "text-[#666662]"
          }`}
        >
          <Store className={`h-5 w-5 ${isMarket ? "stroke-[2.3]" : ""}`} />
          <span>ตลาดพระ</span>
        </Link>

        {/* Primary Center Sell Action */}
        <Link
          href="/sell"
          className="flex flex-col items-center justify-center -mt-4"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand text-white shadow-[0_4px_14px_rgba(212,71,44,0.38)] ring-4 ring-white active:scale-95 transition">
            <Plus className="h-6 w-6 stroke-[2.6]" />
          </span>
          <span className="mt-0.5 text-[11px] font-bold text-brand">ลงขาย</span>
        </Link>

        <Link
          href="/scan"
          className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition ${
            isScan ? "text-cerulean font-semibold" : "text-[#666662]"
          }`}
        >
          <Camera className={`h-5 w-5 ${isScan ? "stroke-[2.3]" : ""}`} />
          <span>สแกน AI</span>
        </Link>

        <Link
          href={loggedIn ? "/dashboard" : "/login"}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition ${
            isAccount ? "text-cerulean font-semibold" : "text-[#666662]"
          }`}
        >
          {loggedIn ? (
            <>
              <User className={`h-5 w-5 ${isAccount ? "stroke-[2.3]" : ""}`} />
              <span>ร้านของฉัน</span>
            </>
          ) : (
            <>
              <LogIn className="h-5 w-5 text-brand" />
              <span className="font-semibold text-brand">เข้าสู่ระบบ</span>
            </>
          )}
        </Link>
      </div>
    </nav>
  );
}
