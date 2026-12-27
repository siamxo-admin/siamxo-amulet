import Link from "next/link";
import type { VerticalConfig } from "@/types/collectible";
import { BrandLogo } from "./BrandLogo";

interface SiteFooterProps {
  vertical: VerticalConfig;
}

export function SiteFooter({ vertical }: SiteFooterProps) {
  const popular = vertical.entities.filter((e) => e.popular);

  return (
    <footer className="mt-16 border-t-2 border-t-cerulean/25 bg-cerulean-soft/40">
      <div className="mx-auto max-w-[1320px] px-4 py-12 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 md:grid-cols-4">
          <div className="space-y-3">
            <Link href="/" className="inline-flex items-center" aria-label="SiamXO หน้าแรก">
              <BrandLogo size="sm" />
            </Link>
            <p className="text-[14.5px] text-[#4B4B47] leading-relaxed max-w-xs">
              {vertical.brandTagline} ลงประกาศฟรี ไม่มีโฆษณาแบนเนอร์รบกวนสายตา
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
              <li>
                <Link href="/scan" className="hover:text-[#141413] transition">
                  สแกนรูปเช็กรุ่นเบื้องต้น (ฟรี)
                </Link>
              </li>
              <li>
                <Link href="/sell" className="hover:text-[#141413] transition">
                  ลงประกาศขายฟรี
                </Link>
              </li>
              <li>
                <Link href={`${vertical.routeBase}?includeSold=1`} className="hover:text-[#141413] transition">
                  คลังราคาปิดการขาย (Sold Archive)
                </Link>
              </li>
              <li>
                <Link href="/report" className="hover:text-[#141413] transition">
                  เช็กเครดิต / แจ้งมิจฉาชีพ
                </Link>
              </li>
              <li>
                <Link href="/knowledge" className="hover:text-[#141413] transition">
                  บทความและคู่มือ
                </Link>
              </li>
              <li>
                <Link href="/admin/seed" className="hover:text-[#141413] transition">
                  เครื่องมือแอดมิน (Bulk Seed)
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-[15px] font-bold text-[#141413] mb-3">ติดต่อ & เครือ SiamXO</h3>
            <ul className="space-y-2.5 text-[14.5px] text-[#4B4B47]">
              <li>LINE OA: @siamxo</li>
              <li>hello@siamxo.com</li>
              <li className="pt-2 text-[13.5px] text-[#666662]">
                สายของสะสมถัดไป: นาฬิกา · การ์ด · Art Toys
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-[#E5E5E0] pt-5 text-[13.5px] text-[#666662]">
          <span>© 2026 SiamXO (siamxo.com)</span>
          <span>ตลาดพระเครื่องและของสะสม · ไม่มีโฆษณารกตา</span>
        </div>
      </div>
    </footer>
  );
}
