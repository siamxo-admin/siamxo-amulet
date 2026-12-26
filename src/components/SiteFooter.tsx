import Link from "next/link";
import type { VerticalConfig } from "@/types/collectible";
import { BrandLogo } from "./BrandLogo";

interface SiteFooterProps {
  vertical: VerticalConfig;
}

export function SiteFooter({ vertical }: SiteFooterProps) {
  const popular = vertical.entities.filter((e) => e.popular);

  return (
    <footer className="mt-16 border-t border-[#E9E4DA] bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-1 space-y-3">
            <Link href="/" className="inline-flex items-center" aria-label="SiamXO หน้าแรก">
              <BrandLogo size="sm" />
            </Link>
            <p className="text-sm text-[#57534E] leading-relaxed">
              {vertical.brandTagline} — แพลตฟอร์มลงประกาศฟรี ไม่มีโฆษณารก พร้อม AI ช่วยสแกนรุ่น เทียบราคากลาง และคัดกรองมิจฉาชีพ
            </p>
            <p className="text-xs text-[#78716C]">
              * ระบบ AI ให้ข้อมูลเทียบเคียงเบื้องต้น ไม่ใช่การรับรองพระแท้–เก๊ 100%
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#1A1A1A] mb-3">หมวดยอดนิยม</h3>
            <ul className="space-y-2 text-sm text-[#57534E]">
              {popular.map((entity) => (
                <li key={entity.slug}>
                  <Link href={`${vertical.routeBase}/${entity.slug}`} className="hover:text-[#C84B31] transition">
                    {entity.nameTh}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#1A1A1A] mb-3">ฟีเจอร์หลัก</h3>
            <ul className="space-y-2 text-sm text-[#57534E]">
              <li>
                <Link href="/scan" className="hover:text-[#C84B31] transition">
                  AI สแกนรูปเช็กรุ่น (ฟรี)
                </Link>
              </li>
              <li>
                <Link href="/sell" className="hover:text-[#C84B31] transition">
                  ลงประกาศขายฟรีใน 15 วิ
                </Link>
              </li>
              <li>
                <Link href="/knowledge" className="hover:text-[#C84B31] transition">
                  คลังความรู้ & ราคากลาง
                </Link>
              </li>
              <li>
                <Link href={`${vertical.routeBase}?includeSold=1`} className="hover:text-[#C84B31] transition">
                  คลังราคาปิดการขาย (Sold Archive)
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#1A1A1A] mb-3">เครือ SiamXO Ecosystem</h3>
            <p className="text-xs text-[#78716C] mb-3">
              สถาปัตยกรรม Reusable Collectibles Engine พร้อมขยายไปยังของสะสมอื่นเร็วๆ นี้
            </p>
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center rounded-full bg-[#C84B31]/10 px-3 py-1 text-xs font-semibold text-[#C84B31]">
                พระเครื่อง (เปิดแล้ว)
              </span>
              <span className="inline-flex items-center rounded-full bg-[#FAF8F3] border border-[#E9E4DA] px-3 py-1 text-xs text-[#78716C]">
                นาฬิกา (เร็วๆ นี้)
              </span>
              <span className="inline-flex items-center rounded-full bg-[#FAF8F3] border border-[#E9E4DA] px-3 py-1 text-xs text-[#78716C]">
                การ์ดสะสม / Art Toys
              </span>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-[#E9E4DA] pt-6 text-xs text-[#78716C]">
          <span>© 2026 SiamXO (siamxo.com) — ตลาดพระเครื่อง & ของสะสมยุคใหม่</span>
          <span>MVP Build • Zero Third-Party Clutter Ads</span>
        </div>
      </div>
    </footer>
  );
}
