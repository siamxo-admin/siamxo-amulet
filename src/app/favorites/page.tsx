import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { FavoritesClient } from "@/components/FavoritesClient";

export const metadata: Metadata = {
  title: "รายการที่ถูกใจ / บันทึกไว้",
  robots: { index: false, follow: false },
};

export default function FavoritesPage() {
  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-4 pb-14 sm:px-6 space-y-4">
      <div className="card-float px-5 py-3.5 sm:px-6 space-y-1">
        <nav className="flex items-center gap-1.5 text-[13px] text-[#666662]">
          <Link href="/" className="hover:text-brand">หน้าแรก</Link>
          <ChevronRight className="h-3.5 w-3.5 text-[#A8A8A0]" />
          <span className="font-medium text-ink">รายการที่ถูกใจ / บันทึกไว้</span>
        </nav>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <h1 className="text-xl sm:text-2xl font-bold text-ink">รายการที่ถูกใจ / บันทึกไว้</h1>
          <p className="text-[13.5px] sm:text-[14px] text-[#666662]">
            รวมวัตถุมงคลที่คุณกดหัวใจเก็บไว้เพื่อเทียบราคาและกลับมาติดต่อผู้ขายภายหลัง
          </p>
        </div>
      </div>

      <FavoritesClient />
    </div>
  );
}
