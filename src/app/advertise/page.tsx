import type { Metadata } from "next";
import { Megaphone, Sparkles } from "lucide-react";
import { AdvertiseFormClient } from "@/components/AdvertiseFormClient";

export const metadata: Metadata = {
  title: "ลงโฆษณา & สปอนเซอร์ตรงบน SiamXO",
  description:
    "โปรโมตร้านเลี่ยมกรอบทอง สถาบันออกบัตรรับรอง งานประกวดพระเครื่อง และร้านค้าชั้นนำตรงถึงกลุ่มนักสะสมบน SiamXO",
  alternates: { canonical: "/advertise" },
};

const RATE_CARDS = [
  {
    name: "แบนเนอร์กลางหน้าแรก (home_mid)",
    price: "฿1,500 / 30 วัน",
    desc: "มองเห็นเด่นชัดที่สุดบนหน้าแรก รองรับทั้ง Desktop และ Mobile",
  },
  {
    name: "ป๊อปอัปติดต่อร้านฟรี (contact_modal)",
    price: "฿1,200 / 30 วัน",
    desc: "แสดงเฉพาะผู้ซื้อที่กำลังจะทักแชท/โทรติดต่อร้านค้าฟรี (CTR สูงสุด)",
  },
  {
    name: "ใต้หน้าสินค้า / ท้ายตลาดพระ",
    price: "฿900 / 30 วัน",
    desc: "เหมาะสำหรับร้านเลี่ยมกรอบ ช่างซ่อมพระ และสถาบันออกบัตรรับรอง",
  },
  {
    name: "หน้า AI สแกนพระ / ท้ายบทความ",
    price: "฿700 / 30 วัน",
    desc: "เข้าถึงมือใหม่และนักสะสมที่กำลังหาข้อมูลพระรุ่นนั้นๆ",
  },
];

export default function AdvertisePage() {
  return (
    <div className="mx-auto max-w-[1120px] px-4 pt-4 pb-16 sm:px-6 space-y-5">
      <div className="card-float px-6 py-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-cerulean-soft px-3 py-0.5 text-[12px] font-semibold text-cerulean">
            <Megaphone className="h-3.5 w-3.5" />
            SiamXO Direct Sponsors
          </span>
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-ink">
            ลงโฆษณาตรงถึงกลุ่มนักสะสมพระเครื่อง
          </h1>
          <p className="text-[14px] text-[#555550]">
            เหมาะสำหรับร้านเลี่ยมกรอบทอง/ตลับเงิน, สถาบันออกบัตรรับรองพระแท้, งานประกวดพระเครื่อง และสตูดิโอถ่ายภาพพระ
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {RATE_CARDS.map((card) => (
          <div key={card.name} className="card-float p-5 space-y-2 flex flex-col justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-1 text-[11px] font-semibold text-brand">
                <Sparkles className="h-3 w-3" />
                ตำแหน่งแนะนำ
              </div>
              <h2 className="text-[15px] font-bold text-ink">{card.name}</h2>
              <p className="text-[12.5px] text-[#555550] leading-relaxed">{card.desc}</p>
            </div>
            <div className="pt-2 text-lg font-extrabold text-cerulean tabular-nums">
              {card.price}
            </div>
          </div>
        ))}
      </div>

      <AdvertiseFormClient />
    </div>
  );
}
