import Link from "next/link";
import {
  BadgeCheck,
  FileSearch,
  Package,
  Receipt,
  ShieldAlert,
  TrendingUp,
  Users,
} from "lucide-react";
import { formatRelativeThai, formatThb } from "@/lib/format";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function startOfTodayBangkokIso(): string {
  const dateStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return `${dateStr}T00:00:00+07:00`;
}

function startOfMonthBangkokIso(): string {
  const dateStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
  }).format(new Date());
  return `${dateStr}-01T00:00:00+07:00`;
}

export default async function AdminOverviewPage() {
  const admin = createSupabaseAdminClient();
  const todayIso = startOfTodayBangkokIso();
  const monthIso = startOfMonthBangkokIso();

  let totalUsers = 0;
  let newUsersToday = 0;
  let totalListings = 0;
  let activeListings = 0;
  let newListingsToday = 0;
  let pendingKyc = 0;
  let pendingPayments = 0;
  let openReports = 0;
  let monthRevenue = 0;
  let monthOrders = 0;
  let recentLogs: {
    id: number;
    event_type: string;
    target_type: string | null;
    target_id: string | null;
    ip_address: string | null;
    created_at: string;
  }[] = [];

  if (admin) {
    const [
      usersAll,
      usersToday,
      listingsAll,
      listingsActive,
      listingsToday,
      kycRes,
      payPendingRes,
      repOpenRes,
      payMonthRes,
      logsRes,
    ] = await Promise.all([
      admin.from("profiles").select("id", { count: "exact", head: true }),
      admin
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .gte("created_at", todayIso),
      admin.from("listings").select("id", { count: "exact", head: true }),
      admin
        .from("listings")
        .select("id", { count: "exact", head: true })
        .eq("status", "active"),
      admin
        .from("listings")
        .select("id", { count: "exact", head: true })
        .gte("created_at", todayIso),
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
      admin
        .from("subscription_payments")
        .select("amount_thb")
        .eq("status", "approved")
        .gte("reviewed_at", monthIso),
      admin
        .from("audit_logs")
        .select("id, event_type, target_type, target_id, ip_address, created_at")
        .order("created_at", { ascending: false })
        .limit(10),
    ]);

    totalUsers = usersAll.count ?? 0;
    newUsersToday = usersToday.count ?? 0;
    totalListings = listingsAll.count ?? 0;
    activeListings = listingsActive.count ?? 0;
    newListingsToday = listingsToday.count ?? 0;
    pendingKyc = kycRes.count ?? 0;
    pendingPayments = payPendingRes.count ?? 0;
    openReports = repOpenRes.count ?? 0;
    const paidRows = payMonthRes.data ?? [];
    monthOrders = paidRows.length;
    monthRevenue = paidRows.reduce((s, r) => s + Number(r.amount_thb ?? 0), 0);
    recentLogs = (logsRes.data ?? []) as typeof recentLogs;
  }

  return (
    <div className="space-y-6">
      <div className="card-float px-5 py-3.5 sm:px-6 space-y-0.5">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink">
          ศูนย์รวมผู้ดูแลระบบ (Admin Overview)
        </h1>
        <p className="text-[13.5px] text-[#666662]">
          สรุปภาพรวมสมาชิก ประกาศ รายได้รายเดือน และคิวงานที่รอการตรวจสอบแบบเรียลไทม์
        </p>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Link href="/admin/users" className="card-float card-float-hover p-5 space-y-2">
          <div className="flex items-center justify-between text-[12.5px] font-medium text-[#666662]">
            <span>สมาชิกทั้งหมด</span>
            <Users className="h-4.5 w-4.5 text-cerulean" />
          </div>
          <div className="text-3xl font-extrabold tabular-nums text-ink">
            {totalUsers.toLocaleString("th-TH")}
          </div>
          <div className="text-[12.5px] text-sage-dark font-semibold">
            สมัครใหม่วันนี้ +{newUsersToday}
          </div>
        </Link>

        <Link href="/admin/listings" className="card-float card-float-hover p-5 space-y-2">
          <div className="flex items-center justify-between text-[12.5px] font-medium text-[#666662]">
            <span>ประกาศในตลาด</span>
            <Package className="h-4.5 w-4.5 text-brand" />
          </div>
          <div className="text-3xl font-extrabold tabular-nums text-ink">
            {activeListings.toLocaleString("th-TH")}
            <span className="ml-1.5 text-[13px] font-medium text-[#787872]">
              / {totalListings}
            </span>
          </div>
          <div className="text-[12.5px] text-cerulean font-semibold">
            ลงเพิ่มวันนี้ +{newListingsToday} องค์
          </div>
        </Link>

        <Link href="/admin/payments" className="card-float card-float-hover p-5 space-y-2">
          <div className="flex items-center justify-between text-[12.5px] font-medium text-[#666662]">
            <span>รายได้แพ็กเกจเดือนนี้</span>
            <TrendingUp className="h-4.5 w-4.5 text-sage-dark" />
          </div>
          <div className="text-3xl font-extrabold tabular-nums text-sage-dark">
            {formatThb(monthRevenue)}
          </div>
          <div className="text-[12.5px] text-[#666662]">
            อนุมัติแล้ว {monthOrders} รายการ
          </div>
        </Link>

        <div className="card-float p-5 space-y-2.5">
          <div className="text-[12.5px] font-medium text-[#666662]">คิวรอตรวจตอนนี้</div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <Link
              href="/admin/payments"
              className={`rounded-xl py-2 px-1 transition ${
                pendingPayments > 0 ? "bg-sage-soft text-sage-dark" : "bg-[#F5F5F3] text-[#666662]"
              }`}
            >
              <div className="text-xl font-extrabold tabular-nums">{pendingPayments}</div>
              <div className="text-[10.5px] font-semibold">สลิป</div>
            </Link>
            <Link
              href="/admin/kyc"
              className={`rounded-xl py-2 px-1 transition ${
                pendingKyc > 0 ? "bg-cerulean-soft text-cerulean" : "bg-[#F5F5F3] text-[#666662]"
              }`}
            >
              <div className="text-xl font-extrabold tabular-nums">{pendingKyc}</div>
              <div className="text-[10.5px] font-semibold">KYC</div>
            </Link>
            <Link
              href="/admin/reports"
              className={`rounded-xl py-2 px-1 transition ${
                openReports > 0 ? "bg-amber-100 text-amber-900" : "bg-[#F5F5F3] text-[#666662]"
              }`}
            >
              <div className="text-xl font-extrabold tabular-nums">{openReports}</div>
              <div className="text-[10.5px] font-semibold">รายงาน</div>
            </Link>
          </div>
        </div>
      </div>

      {/* Quick Action Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/admin/users"
          className="card-float card-float-hover p-4 flex items-center gap-3"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cerulean-soft text-cerulean shrink-0">
            <Users className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[14px] font-bold text-ink">จัดการสมาชิก & แบน</div>
            <div className="text-[12px] text-[#666662] truncate">ระงับบัญชี · แจกแพ็กเกจ</div>
          </div>
        </Link>
        <Link
          href="/admin/listings"
          className="card-float card-float-hover p-4 flex items-center gap-3"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand shrink-0">
            <Package className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[14px] font-bold text-ink">คุมประกาศทั้งเว็บ</div>
            <div className="text-[12px] text-[#666662] truncate">ซ่อน · ปักหมุดแนะนำ · แก้หมวด</div>
          </div>
        </Link>
        <Link
          href="/admin/kyc"
          className="card-float card-float-hover p-4 flex items-center gap-3"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sage-soft text-sage-dark shrink-0">
            <BadgeCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[14px] font-bold text-ink">คิวตรวจ KYC & สลิป</div>
            <div className="text-[12px] text-[#666662] truncate">รอตรวจ {pendingKyc + pendingPayments} รายการ</div>
          </div>
        </Link>
        <Link
          href="/admin/audit-logs"
          className="card-float card-float-hover p-4 flex items-center gap-3"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-800 shrink-0">
            <FileSearch className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[14px] font-bold text-ink">ค้นหา Audit Log</div>
            <div className="text-[12px] text-[#666662] truncate">Export CSV ส่งเจ้าหน้าที่</div>
          </div>
        </Link>
      </div>

      {/* Recent Audit Logs */}
      <section className="card-float p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-black/[0.06] pb-3">
          <div className="flex items-center gap-2">
            <Receipt className="h-4.5 w-4.5 text-[#666662]" />
            <h2 className="text-[16px] font-bold text-ink">กิจกรรมล่าสุด (Audit Logs)</h2>
          </div>
          <Link
            href="/admin/audit-logs"
            className="text-[13px] font-semibold text-cerulean hover:underline"
          >
            ดูทั้งหมด & Export →
          </Link>
        </div>

        {recentLogs.length === 0 ? (
          <p className="text-[13.5px] text-[#666662] py-4 text-center">
            ยังไม่มีบันทึกกิจกรรมในระบบ
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-black/[0.06] text-[#787872]">
                  <th className="py-2 pr-4 font-semibold">เหตุการณ์</th>
                  <th className="py-2 pr-4 font-semibold">เป้าหมาย</th>
                  <th className="py-2 pr-4 font-semibold">IP</th>
                  <th className="py-2 font-semibold text-right">เวลา</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05]">
                {recentLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#FAF9F7]">
                    <td className="py-2.5 pr-4 font-mono text-[12px] font-semibold text-ink">
                      {log.event_type}
                    </td>
                    <td className="py-2.5 pr-4 text-[#555550]">
                      {log.target_type ? `${log.target_type}: ` : ""}
                      <span className="font-mono text-[12px]">{log.target_id ?? "-"}</span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-[12px] text-[#787872]">
                      {log.ip_address ?? "-"}
                    </td>
                    <td className="py-2.5 text-right text-[#787872] whitespace-nowrap">
                      {formatRelativeThai(log.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Cron Quick Status Note */}
      <div className="card-float flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-[13px] text-[#4B4B47]">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-cerulean shrink-0" />
          <span>
            งานตั้งเวลาอัตโนมัติ (<strong>/api/cron/nightly</strong>) ทำงานทุกคืนเวลา{" "}
            <strong>02:00 น.</strong> — พักประกาศหมดอายุ, ลดระดับแพ็กเกจหมดอายุ และเก็บกวาดประกาศ Free ที่พักเกิน 90 วัน
          </span>
        </div>
      </div>
    </div>
  );
}
