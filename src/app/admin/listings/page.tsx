import { Package } from "lucide-react";
import { AdminListingsClient } from "@/components/AdminListingsClient";

export const dynamic = "force-dynamic";

export default function AdminListingsPage() {
  return (
    <div className="space-y-5">
      <div className="card-float px-5 py-3.5 sm:px-6 space-y-0.5">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink flex items-center gap-2">
          <Package className="h-5 w-5 text-brand shrink-0" />
          จัดการประกาศขายในตลาด
        </h1>
        <p className="text-[13.5px] text-[#666662]">
          ค้นหาประกาศทุกองค์เพื่อซ่อน/กู้คืนประกาศผิดกฎ ปักหมุด &quot;แนะนำ&quot; ขึ้นหน้าแรก หรือช่วยย้ายหมวดหมู่ให้ถูกต้อง
        </p>
      </div>
      <AdminListingsClient />
    </div>
  );
}
