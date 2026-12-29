import { FileSearch } from "lucide-react";
import { AdminAuditLogsClient } from "@/components/AdminAuditLogsClient";

export const dynamic = "force-dynamic";

export default function AdminAuditLogsPage() {
  return (
    <div className="space-y-5">
      <div className="card-float px-5 py-3.5 sm:px-6 space-y-0.5">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink flex items-center gap-2">
          <FileSearch className="h-5 w-5 text-amber-700 shrink-0" />
          ค้นหาประวัติ Log ย้อนหลัง (Audit Logs)
        </h1>
        <p className="text-[13.5px] text-[#666662]">
          สืบค้น IP เวลา และประวัติการจัดการประกาศ/KYC/การชำระเงิน เพื่อ Export เป็นไฟล์ CSV ส่งเจ้าหน้าที่เมื่อเกิดข้อพิพาท
        </p>
      </div>
      <AdminAuditLogsClient />
    </div>
  );
}
