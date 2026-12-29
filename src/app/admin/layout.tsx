import { redirect } from "next/navigation";
import { isAdminSession } from "@/lib/auth/admin";
import { getCurrentSession } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { AdminNavSidebar } from "@/components/AdminNavSidebar";

export const dynamic = "force-dynamic";

export default async function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login?next=/admin");
  }
  if (!isAdminSession(session)) {
    redirect("/dashboard");
  }

  let pendingKyc = 0;
  let pendingPayments = 0;
  let openReports = 0;

  const admin = createSupabaseAdminClient();
  if (admin) {
    const [kycRes, payRes, repRes] = await Promise.all([
      admin
        .from("kyc_submissions")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),
      admin
        .from("subscription_payments")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),
      admin
        .from("reports")
        .select("id", { count: "exact", head: true })
        .in("status", ["pending", "open", "reviewing", "appealed"]),
    ]);
    pendingKyc = kycRes.count ?? 0;
    pendingPayments = payRes.count ?? 0;
    openReports = repRes.count ?? 0;
  }

  return (
    <div className="mx-auto max-w-[1380px] px-4 pt-5 pb-14 sm:px-6">
      <div className="flex flex-col lg:flex-row lg:items-start gap-6">
        <AdminNavSidebar
          counts={{ pendingKyc, pendingPayments, openReports }}
        />
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
