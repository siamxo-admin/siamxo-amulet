import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Receipt } from "lucide-react";
import { isAdminSession } from "@/lib/auth/admin";
import { getCurrentSession } from "@/lib/auth/session";
import { AdminPaymentsClient } from "@/components/AdminPaymentsClient";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage() {
  const session = await getCurrentSession();
  if (!session || !isAdminSession(session)) {
    redirect("/dashboard");
  }

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-5 pb-14 sm:px-6 space-y-5">
      <div className="space-y-1">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1 text-[13px] font-medium text-cerulean hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          กลับหน้าบัญชี
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-ink flex items-center gap-2">
          <Receipt className="h-6 w-6 text-sage-dark" />
          ตรวจสอบสลิปและอนุมัติแพ็กเกจ
        </h1>
        <p className="text-[14px] text-[#555550]">
          ตรวจสอบสลิปโอนเงิน PromptPay แล้วกดอนุมัติเพื่อเปิดสิทธิ์ Pro / Premium และตั้งวันหมดอายุอัตโนมัติ
        </p>
      </div>

      <AdminPaymentsClient />
    </div>
  );
}
