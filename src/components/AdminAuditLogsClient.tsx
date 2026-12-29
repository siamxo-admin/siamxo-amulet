"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, Loader2, Search } from "lucide-react";

interface AuditLogRow {
  id: number;
  actorId: string | null;
  actorName: string | null;
  eventType: string;
  targetType: string | null;
  targetId: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  meta: Record<string, unknown>;
  createdAt: string;
}

export function AdminAuditLogsClient() {
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [eventType, setEventType] = useState("");
  const [ip, setIp] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const buildParams = useCallback(() => {
    const sp = new URLSearchParams();
    if (q.trim()) sp.set("q", q.trim());
    if (eventType.trim()) sp.set("eventType", eventType.trim());
    if (ip.trim()) sp.set("ip", ip.trim());
    if (from) sp.set("from", from);
    if (to) sp.set("to", to);
    return sp;
  }, [q, eventType, ip, from, to]);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const sp = buildParams();
      sp.set("limit", "150");
      const res = await fetch(`/api/admin/audit-logs?${sp.toString()}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "โหลดประวัติ Log ไม่สำเร็จ");
        return;
      }
      setLogs(data.logs ?? []);
    } finally {
      setLoading(false);
    }
  }, [buildParams]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  function handleExportCsv() {
    const sp = buildParams();
    sp.set("format", "csv");
    window.location.href = `/api/admin/audit-logs?${sp.toString()}`;
  }

  return (
    <div className="space-y-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void loadLogs();
        }}
        className="card-float p-4 space-y-3"
      >
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#888882]" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="ค้นหา target ID, ประเภทเหตุการณ์ หรือ IP..."
              className="h-10 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] pl-9 pr-3 text-[13.5px] focus:border-cerulean focus:bg-white focus:outline-none"
            />
          </div>
          <select
            value={eventType}
            onChange={(e) => setEventType(e.target.value)}
            className="h-10 rounded-xl border border-[#DCDCD6] bg-white px-3 text-[13px]"
          >
            <option value="">ทุกเหตุการณ์</option>
            <option value="listing">ประกาศ (listing_*)</option>
            <option value="kyc">KYC (kyc_*)</option>
            <option value="payment">การชำระเงิน (payment.*)</option>
            <option value="report">รายงาน (report_*)</option>
            <option value="admin">คำสั่งแอดมิน (admin.*)</option>
            <option value="cron">Cron อัตโนมัติ (cron.*)</option>
            <option value="login">การเข้าสู่ระบบ (login)</option>
          </select>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            aria-label="ตั้งแต่วันที่"
            className="h-10 rounded-xl border border-[#DCDCD6] bg-white px-3 text-[13px]"
          />
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            aria-label="ถึงวันที่"
            className="h-10 rounded-xl border border-[#DCDCD6] bg-white px-3 text-[13px]"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <input
            type="text"
            value={ip}
            onChange={(e) => setIp(e.target.value)}
            placeholder="กรองตาม IP Address เช่น 203.113."
            className="h-9 w-full sm:w-64 rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 text-[13px] font-mono"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="inline-flex h-9 items-center rounded-full bg-ink px-5 text-[13px] font-semibold text-white hover:bg-[#2C2C2A] cursor-pointer"
            >
              ค้นหา Log
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-cerulean px-4 text-[13px] font-semibold text-white hover:bg-cerulean-dark cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV (หลักฐาน)
            </button>
          </div>
        </div>
      </form>

      {errorMsg ? (
        <div className="rounded-xl bg-red-50 px-4 py-2.5 text-[13.5px] font-medium text-red-700">
          {errorMsg}
        </div>
      ) : null}

      <div className="card-float overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-12 gap-2 text-[#666662]">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>กำลังโหลดประวัติ Log...</span>
          </div>
        ) : logs.length === 0 ? (
          <div className="py-12 text-center text-[14px] text-[#666662]">
            ไม่พบบันทึก Log ตามเงื่อนไขที่ค้นหา
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[12.5px]">
              <thead className="bg-[#F7F7F4] border-b border-black/[0.06] text-[#666662]">
                <tr>
                  <th className="px-4 py-2.5 font-semibold whitespace-nowrap">เวลา (ไทย)</th>
                  <th className="px-4 py-2.5 font-semibold">เหตุการณ์</th>
                  <th className="px-4 py-2.5 font-semibold">ผู้กระทำ</th>
                  <th className="px-4 py-2.5 font-semibold">เป้าหมาย</th>
                  <th className="px-4 py-2.5 font-semibold">IP</th>
                  <th className="px-4 py-2.5 font-semibold">รายละเอียด</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05]">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#FAF9F7] align-top">
                    <td className="px-4 py-2.5 whitespace-nowrap tabular-nums text-[#555550]">
                      {new Date(log.createdAt).toLocaleString("th-TH", {
                        timeZone: "Asia/Bangkok",
                        dateStyle: "short",
                        timeStyle: "medium",
                      })}
                    </td>
                    <td className="px-4 py-2.5 font-mono font-semibold text-ink whitespace-nowrap">
                      {log.eventType}
                    </td>
                    <td className="px-4 py-2.5 text-[#444440]">
                      {log.actorName || (log.actorId ? log.actorId.slice(0, 8) : "-")}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[#555550] whitespace-nowrap">
                      {log.targetType ? `${log.targetType}:` : ""}
                      {log.targetId ?? "-"}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[#666662] whitespace-nowrap">
                      {log.ipAddress ?? "-"}
                    </td>
                    <td className="px-4 py-2.5 max-w-[300px] truncate font-mono text-[11.5px] text-[#666662]" title={JSON.stringify(log.meta)}>
                      {Object.keys(log.meta ?? {}).length > 0
                        ? JSON.stringify(log.meta)
                        : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
