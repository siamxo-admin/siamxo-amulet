import Link from "next/link";
import { Compass, Home, Search, Sparkles } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-[680px] px-4 py-16 sm:py-24">
      <div className="card-float p-8 sm:p-10 text-center space-y-5">
        <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-brand/10 text-brand">
          <Compass className="h-7 w-7" />
        </div>

        <div className="space-y-2">
          <p className="text-[12.5px] font-bold tracking-wider uppercase text-brand">
            404 · ไม่พบหน้าที่ต้องการ
          </p>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-ink">
            ขออภัย ไม่พบหน้าหรือรายการพระนี้
          </h1>
          <p className="text-[14.5px] text-[#666662] leading-relaxed">
            ประกาศนี้อาจถูกลบ ปิดการขายแล้ว หรือลิงก์ที่คุณเปิดอาจไม่ถูกต้อง
            ลองค้นหาพระเครื่องรายการอื่นในตลาดได้เลยครับ
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <Link
            href="/amulet"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-brand px-5 text-[14px] font-semibold text-white shadow-xs hover:bg-brand-hover transition"
          >
            <Search className="h-4 w-4" />
            <span>ไปที่ตลาดพระเครื่อง</span>
          </Link>
          <Link
            href="/scan"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-5 text-[14px] font-semibold text-ink ring-1 ring-black/10 hover:bg-[#F5F5F2] transition"
          >
            <Sparkles className="h-4 w-4 text-cerulean" />
            <span>AI สแกนรูปพระ</span>
          </Link>
          <Link
            href="/"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-5 text-[14px] font-semibold text-[#555550] ring-1 ring-black/10 hover:bg-[#F5F5F2] transition"
          >
            <Home className="h-4 w-4" />
            <span>กลับหน้าแรก</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
