import { Megaphone } from "lucide-react";
import { AdminAdsClient } from "@/components/AdminAdsClient";

export const dynamic = "force-dynamic";

export default function AdminAdsPage() {
  return (
    <div className="space-y-5">
      <div className="card-float px-5 py-3.5 sm:px-6 space-y-0.5">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink flex items-center gap-2">
          <Megaphone className="h-5 w-5 text-brand shrink-0" />
          จัดการโฆษณา สปอนเซอร์ตรง &amp; AdSense
        </h1>
        <p className="text-[13.5px] text-[#666662]">
          รับคิวคำขอจากหน้า /advertise อัปโหลดแบนเนอร์แยก Desktop/Mobile ดูยอดวิว–คลิก และเปิด–ปิด AdSense แยกตามตำแหน่งได้ทันที
        </p>
      </div>
      <AdminAdsClient />
    </div>
  );
}
