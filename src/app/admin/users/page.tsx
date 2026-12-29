import { Users } from "lucide-react";
import { AdminUsersClient } from "@/components/AdminUsersClient";

export const dynamic = "force-dynamic";

export default function AdminUsersPage() {
  return (
    <div className="space-y-5">
      <div className="card-float px-5 py-3.5 sm:px-6 space-y-0.5">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink flex items-center gap-2">
          <Users className="h-5 w-5 text-cerulean shrink-0" />
          จัดการสมาชิก &amp; แบนบัญชี
        </h1>
        <p className="text-[13.5px] text-[#666662]">
          ค้นหาจากชื่อร้าน อีเมล เบอร์โทร หรือ LINE ID เพื่อลดการมองเห็น แบน/ปลดแบน หรือแจกสิทธิ์แพ็กเกจทดลองใช้ได้ทันที
        </p>
      </div>
      <AdminUsersClient />
    </div>
  );
}
