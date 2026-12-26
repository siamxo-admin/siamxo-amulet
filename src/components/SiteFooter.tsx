import Link from "next/link";
import { Mail, MessageCircle, ShieldCheck } from "lucide-react";
import type { VerticalConfig } from "@/types/collectible";
import { BrandLogo } from "./BrandLogo";

interface SiteFooterProps {
  vertical: VerticalConfig;
}

export function SiteFooter({ vertical }: SiteFooterProps) {
  const popular = vertical.entities.filter((e) => e.popular);

  return (
    <footer className="mt-20 bg-[#0F172A] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center" aria-label="SiamXO หน้าแรก">
              <BrandLogo size="md" theme="dark" showDomain />
            </Link>
            <p className="text-sm text-slate-400 leading-relaxed">
              {vertical.brandTagline} — ตลาดออนไลน์สะอาดตา ไม่มีโฆษณารก พร้อม AI ช่วยสแกนรุ่น เทียบราคากลาง และเตือนภัยมิจฉาชีพ
            </p>
            <p className="text-xs text-slate-500">
              * AI ให้ข้อมูลเทียบเคียงเบื้องต้น ไม่ใช่การรับรองพระแท้–เก๊ 100%
            </p>
          </div>

          <div>
            <h3 className="text-sm font-bold text-white mb-4">หมวดพระยอดนิยม</h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              {popular.map((entity) => (
                <li key={entity.slug}>
                  <Link href={`${vertical.routeBase}/${entity.slug}`} className="hover:text-[#FF7D59] transition">
                    {entity.nameTh}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-white mb-4">ความปลอดภัย & ฟีเจอร์</h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link href="/scan" className="hover:text-[#FF7D59] transition">
                  AI สแกนรูปเช็กรุ่น (ฟรี)
                </Link>
              </li>
              <li>
                <Link href="/sell" className="hover:text-[#FF7D59] transition">
                  ลงประกาศขายฟรีใน 15 วิ
                </Link>
              </li>
              <li>
                <Link href="/knowledge/how-to-buy-amulet-online-safely" className="hover:text-[#FF7D59] transition inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#D4472C]" />
                  เช็กลิสต์เช่าพระปลอดภัย
                </Link>
              </li>
              <li>
                <Link href={`${vertical.routeBase}?includeSold=1`} className="hover:text-[#FF7D59] transition">
                  คลังราคาปิดการขาย (Sold Archive)
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-white mb-4">ติดต่อ & เครือ SiamXO</h3>
            <ul className="space-y-2.5 text-sm text-slate-400 mb-4">
              <li className="flex items-center gap-2">
                <MessageCircle className="h-4 w-4 text-[#D4472C]" />
                <span>LINE OA: @siamxo</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-[#D4472C]" />
                <span>hello@siamxo.com</span>
              </li>
            </ul>
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center rounded-full bg-[#D4472C]/20 border border-[#D4472C]/40 px-3 py-1 text-xs font-semibold text-[#FFAB94]">
                พระเครื่อง (เปิดแล้ว)
              </span>
              <span className="inline-flex items-center rounded-full bg-slate-800 border border-slate-700 px-3 py-1 text-xs text-slate-400">
                นาฬิกา / การ์ด (เร็วๆ นี้)
              </span>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-slate-800 pt-6 text-xs text-slate-500">
          <span>© 2026 SiamXO (siamxo.com) — All rights reserved.</span>
          <span>Clean UI • Zero Third-Party Clutter Ads</span>
        </div>
      </div>
    </footer>
  );
}
