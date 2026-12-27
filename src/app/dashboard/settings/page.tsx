import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Settings } from "lucide-react";
import { getCurrentSession } from "@/lib/auth/session";
import { loadSellerProfile } from "@/lib/auth/profile-server";
import { DashboardProfileForm } from "@/components/DashboardProfileForm";

export const dynamic = "force-dynamic";

export default async function DashboardSettingsPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login?next=/dashboard/settings");
  }

  const { profile } = await loadSellerProfile(session);

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-5 pb-14 sm:px-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1 text-[13px] font-medium text-cerulean hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            กลับหน้าบัญชี
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-ink flex items-center gap-2">
            <Settings className="h-6 w-6 text-cerulean" />
            ตั้งค่าข้อมูลผู้ขาย
          </h1>
        </div>
      </div>

      <DashboardProfileForm initialProfile={profile} />
    </div>
  );
}
