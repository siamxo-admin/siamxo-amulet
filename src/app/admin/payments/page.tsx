import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Receipt } from "lucide-react";
import { isAdminSession } from "@/lib/auth/admin";
import { getCurrentSession } from "@/lib/auth/session";
import { AdminPaymentsClient } from "@/components/AdminPaymentsClient";
import { AdminBoostOrdersPanel } from "@/components/AdminBoostOrdersPanel";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage() {
  const session = await getCurrentSession();
  if (!session || !isAdminSession(session)) {
    redirect("/dashboard");
  }

  return (
    <div className="space-y-5">
      <div className="card-float px-5 py-3.5 sm:px-6 space-y-0.5">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink flex items-center gap-2">
          <Receipt className="h-5 w-5 text-sage-dark shrink-0" />
          ตรวจสอบสลิปและอนุมัติแพ็กเกจ
        </h1>
        <p className="text-[13.5px] text-[#666662]">
          ตรวจสอบสลิปโอนเงิน PromptPay แล้วกดอนุมัติเพื่อเปิดสิทธิ์ Pro / Premium และตั้งวันหมดอายุอัตโนมัติ
        </p>
      </div>

      <AdminPaymentsClient />
      <AdminBoostOrdersPanel />
    </div>
  );
}
