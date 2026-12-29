import { Wrench } from "lucide-react";
import { AdminServicesClient } from "@/components/AdminServicesClient";

export const dynamic = "force-dynamic";

export default function AdminServicesPage() {
  return (
    <div className="space-y-5">
      <div className="card-float px-5 py-3.5 sm:px-6 space-y-0.5">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink flex items-center gap-2">
          <Wrench className="h-5 w-5 text-cerulean shrink-0" />
          จัดการร้านช่าง &amp; ปักหมุดจังหวัด B2B (/services)
        </h1>
        <p className="text-[13.5px] text-[#666662]">
          ปักหมุดสปอนเซอร์ช่างแนะนำขึ้นอันดับบนสุดของจังหวัดนั้นๆ ในหน้า /services และกล่องแนะนำใต้พระที่ไม่ได้เลี่ยม
        </p>
      </div>
      <AdminServicesClient />
    </div>
  );
}
