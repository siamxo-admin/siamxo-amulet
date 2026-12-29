"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  BookOpen,
  FileSearch,
  LayoutDashboard,
  Megaphone,
  Package,
  Receipt,
  Settings,
  ShieldAlert,
  Store,
  Users,
  Wrench,
} from "lucide-react";

interface AdminNavCounts {
  pendingKyc: number;
  pendingPayments: number;
  openReports: number;
}

interface AdminNavSidebarProps {
  counts: AdminNavCounts;
}

export function AdminNavSidebar({ counts }: AdminNavSidebarProps) {
  const pathname = usePathname();

  const items = [
    { href: "/admin", label: "ภาพรวม", icon: LayoutDashboard, exact: true },
    { href: "/admin/users", label: "สมาชิก & แบน", icon: Users },
    { href: "/admin/listings", label: "ประกาศขาย", icon: Package },
    {
      href: "/admin/payments",
      label: "ตรวจสลิป",
      icon: Receipt,
      badge: counts.pendingPayments,
      badgeColor: "bg-sage-dark text-white",
    },
    {
      href: "/admin/kyc",
      label: "ตรวจ KYC",
      icon: BadgeCheck,
      badge: counts.pendingKyc,
      badgeColor: "bg-cerulean text-white",
    },
    {
      href: "/admin/reports",
      label: "ตรวจรายงาน",
      icon: ShieldAlert,
      badge: counts.openReports,
      badgeColor: "bg-amber-600 text-white",
    },
    { href: "/admin/audit-logs", label: "ประวัติ Log", icon: FileSearch },
    { href: "/admin/articles", label: "บทความ CMS", icon: BookOpen },
    { href: "/admin/services", label: "งานช่าง / B2B", icon: Wrench },
    { href: "/admin/ads", label: "โฆษณา & AdSense", icon: Megaphone },
    { href: "/admin/settings", label: "ตั้งค่ากลาง", icon: Settings },
    { href: "/admin/seed", label: "Bulk Seed", icon: Store },
  ];

  function isActive(href: string, exact?: boolean) {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-56 shrink-0">
        <div className="sticky top-28 card-float p-3 space-y-1">
          <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-[#787872]">
            Admin Console
          </div>
          {items.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-[13.5px] font-medium transition ${
                  active
                    ? "bg-ink text-white font-semibold shadow-2xs"
                    : "text-[#444440] hover:bg-[#F3F3F0] hover:text-ink"
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge && item.badge > 0 ? (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10.5px] font-bold leading-none tabular-nums ${
                      active ? "bg-white text-ink" : item.badgeColor
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
          <div className="pt-2 mt-2 border-t border-black/[0.06]">
            <Link
              href="/dashboard"
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-[13px] font-medium text-[#666662] hover:bg-[#F3F3F0] hover:text-ink transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              กลับหน้าร้านของฉัน
            </Link>
          </div>
        </div>
      </aside>

      {/* Mobile Horizontal Pill Nav */}
      <div className="lg:hidden -mx-4 px-4 overflow-x-auto pb-2 flex items-center gap-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href, item.exact);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-semibold transition ${
                active
                  ? "bg-ink text-white"
                  : "bg-white text-[#444440] ring-1 ring-black/[0.08]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
              {item.badge && item.badge > 0 ? (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums ${
                    active ? "bg-white text-ink" : item.badgeColor
                  }`}
                >
                  {item.badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </div>
    </>
  );
}
