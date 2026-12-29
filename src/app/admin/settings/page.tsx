import { Settings } from "lucide-react";
import { AdminSettingsClient } from "@/components/AdminSettingsClient";

export const dynamic = "force-dynamic";

export default function AdminSettingsPage() {
  return (
    <div className="space-y-5">
      <div className="card-float px-5 py-3.5 sm:px-6 space-y-0.5">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink flex items-center gap-2">
          <Settings className="h-5 w-5 text-cerulean shrink-0" />
          ตั้งค่าระบบกลาง
        </h1>
        <p className="text-[13.5px] text-[#666662]">
          ขึ้นแถบประกาศข่าวสารด้านบนเว็บ สวิตช์โปรเปิดตัวหน้าแรก และเพิ่มรายชื่อพระเกจิเพิ่มเติมได้เองโดยไม่ต้องแก้โค้ด
        </p>
      </div>
      <AdminSettingsClient />
    </div>
  );
}
