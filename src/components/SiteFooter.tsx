import Link from "next/link";
import { ChevronDown, Mail, Megaphone, ShieldAlert } from "lucide-react";
import type { VerticalConfig } from "@/types/collectible";
import { BrandLogo } from "./BrandLogo";

interface SiteFooterProps {
  vertical: VerticalConfig;
}

export function SiteFooter({ vertical }: SiteFooterProps) {
  const popular = vertical.entities.filter((e) => e.popular);

  const serviceLinks = [
    { href: "/scan", label: "สแกนรูปเช็กรุ่น AI (ฟรี)" },
    { href: "/sell", label: "ลงประกาศขายฟรี" },
    { href: "/pricing", label: "แพ็กเกจร้านค้า (Pro)" },
    { href: "/bundles", label: "จัดชุดสุดคุ้ม (Bundle)" },
    { href: "/services", label: "งานช่าง & เลี่ยมกรอบ" },
    { href: `${vertical.routeBase}?includeSold=1`, label: "ประวัติราคาปิดการขาย" },
    { href: "/knowledge", label: "บทความและคู่มือ" },
    { href: "/advertise", label: "ลงโฆษณา / สปอนเซอร์" },
  ];

  return (
    <footer className="mt-2 border-t border-black/[0.06] bg-white pb-[calc(5.25rem+env(safe-area-inset-bottom))] md:pb-0">
      {/* Mobile Compact Footer */}
      <div className="md:hidden px-4 pt-6 pb-4 space-y-4">
        <div className="space-y-1.5">
          <Link href="/" className="inline-flex items-center" aria-label="SiamXO หน้าแรก">
            <BrandLogo size="sm" />
          </Link>
          <p className="text-[13px] text-[#555550] leading-relaxed">
            {vertical.brandTagline} · ลงขายฟรี ส่องพระง่าย
          </p>
        </div>

        {/* Collapsible Link Groups (Server-rendered <details>) */}
        <div className="divide-y divide-black/[0.06] border-y border-black/[0.06]">
          <details className="group">
            <summary className="flex h-11 cursor-pointer list-none items-center justify-between text-[14px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
              <span>บริการและเครื่องมือ</span>
              <ChevronDown className="h-4 w-4 text-[#888882] transition-transform duration-200 group-open:rotate-180" />
            </summary>
            <div className="grid grid-cols-2 gap-x-3 gap-y-2 pb-3.5 text-[13.5px] text-[#4B4B47]">
              {serviceLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="py-0.5 hover:text-cerulean transition truncate"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </details>

          <details className="group">
            <summary className="flex h-11 cursor-pointer list-none items-center justify-between text-[14px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
              <span>หมวดพระยอดนิยม</span>
              <ChevronDown className="h-4 w-4 text-[#888882] transition-transform duration-200 group-open:rotate-180" />
            </summary>
            <div className="flex flex-wrap gap-1.5 pb-3.5">
              {popular.map((entity) => (
                <Link
                  key={entity.slug}
                  href={`${vertical.routeBase}/${entity.slug}`}
                  className="rounded-full bg-[#F5F5F2] px-3 py-1 text-[12.5px] font-medium text-[#3B3B37] active:bg-cerulean-soft active:text-cerulean"
                >
                  {entity.nameTh}
                </Link>
              ))}
            </div>
          </details>
        </div>

        {/* Compact Quick Support Actions */}
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[12.5px] font-medium text-[#4B4B47]">
          <Link href="/report" className="inline-flex items-center gap-1 hover:text-cerulean">
            <ShieldAlert className="h-3.5 w-3.5 text-[#787872]" />
            แจ้งปัญหา
          </Link>
          <a
            href="mailto:siamxo.admin@gmail.com"
            className="inline-flex items-center gap-1 hover:text-cerulean"
          >
            <Mail className="h-3.5 w-3.5 text-[#787872]" />
            ติดต่อเรา
          </a>
          <Link href="/advertise" className="inline-flex items-center gap-1 hover:text-cerulean">
            <Megaphone className="h-3.5 w-3.5 text-[#787872]" />
            ลงโฆษณา
          </Link>
        </div>

        {/* Legal + Copyright */}
        <div className="space-y-1 text-center text-[11.5px] text-[#787872]">
          <p className="leading-relaxed">
            ข้อมูลจาก AI ใช้เทียบเคียงรุ่นเบื้องต้น ไม่ใช่การรับรองพระแท้–เก๊
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 pt-0.5">
            <Link href="/terms" className="hover:text-cerulean">
              เงื่อนไขการใช้งาน
            </Link>
            <span className="text-[#D4D4CE]">·</span>
            <Link href="/privacy" className="hover:text-cerulean">
              นโยบายความเป็นส่วนตัว
            </Link>
          </div>
          <p className="pt-0.5 text-[#888882]">© 2026 SiamXO (siamxo.com)</p>
        </div>
      </div>

      {/* Desktop Full Footer */}
      <div className="hidden md:block mx-auto max-w-[1320px] px-6 py-12">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="space-y-3">
            <Link href="/" className="inline-flex items-center" aria-label="SiamXO หน้าแรก">
              <BrandLogo size="sm" />
            </Link>
            <p className="text-[14.5px] text-[#4B4B47] leading-relaxed max-w-xs">
              {vertical.brandTagline} ลงประกาศฟรี จัดหน้าสะอาดตา ส่องพระง่าย
            </p>
            <p className="text-[13px] text-[#666662] leading-relaxed">
              ข้อมูลจาก AI ใช้เพื่อเทียบเคียงรุ่นเบื้องต้น ไม่ใช่การรับรองพระแท้–เก๊
            </p>
          </div>

          <div>
            <h3 className="text-[15px] font-bold text-[#141413] mb-3">หมวดยอดนิยม</h3>
            <ul className="space-y-2.5 text-[14.5px] text-[#4B4B47]">
              {popular.map((entity) => (
                <li key={entity.slug}>
                  <Link href={`${vertical.routeBase}/${entity.slug}`} className="hover:text-[#141413] transition">
                    {entity.nameTh}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[15px] font-bold text-[#141413] mb-3">บริการ</h3>
            <ul className="space-y-2.5 text-[14.5px] text-[#4B4B47]">
              {serviceLinks.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="hover:text-cerulean transition">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[15px] font-bold text-[#141413] mb-3">ติดต่อ &amp; เครือ SiamXO</h3>
            <ul className="space-y-2.5 text-[14.5px] text-[#4B4B47]">
              <li>
                <a
                  href="mailto:siamxo.admin@gmail.com"
                  className="hover:text-cerulean transition"
                >
                  siamxo.admin@gmail.com
                </a>
              </li>
              <li>
                <Link href="/report" className="hover:text-cerulean transition font-medium">
                  แจ้งปัญหา / รายงานประกาศ
                </Link>
              </li>
              <li className="pt-2 text-[13.5px] text-[#666662]">
                สายของสะสมถัดไป: นาฬิกา · การ์ด · Art Toys
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex items-center justify-between gap-3 border-t border-[#E5E5E0] pt-5 text-[13.5px] text-[#666662]">
          <span>© 2026 SiamXO (siamxo.com)</span>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/terms" className="hover:text-cerulean transition">
              เงื่อนไขการใช้งาน
            </Link>
            <Link href="/privacy" className="hover:text-cerulean transition">
              นโยบายความเป็นส่วนตัว
            </Link>
            <span className="text-[#C8C8C0]">·</span>
            <span>ตลาดพระเครื่องและของสะสม · จัดหน้าสะอาดตา ส่องพระง่าย</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
