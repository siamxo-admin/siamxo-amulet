"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Crown,
  ExternalLink,
  Loader2,
  RefreshCw,
  XCircle,
} from "lucide-react";

interface AdminPaymentRow {
  id: string;
  profileId: string;
  displayName: string;
  shopSlug: string;
  email: string;
  phone: string;
  lineId: string;
  currentPlanTier: string;
  currentPlanExpiresAt: string | null;
  targetPlan: "pro" | "premium" | "premium_plus";
  billingCycle: "monthly" | "yearly";
  amountThb: number;
  transferNote: string;
  status: string;
  adminNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
  slipSignedUrl: string | null;
}

export function AdminPaymentsClient() {
  const [rows, setRows] = useState<AdminPaymentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"pending" | "all">("pending");
  const [rejectNotes, setRejectNotes] = useState<Record<string, string>>({});

  async function loadPayments() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/payments");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "โหลดรายการไม่สำเร็จ");
        return;
      }
      setRows(Array.isArray(data.payments) ? data.payments : []);
    } catch {
      setError("เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadPayments();
  }, []);

  async function handleReview(row: AdminPaymentRow, decision: "approve" | "reject") {
    const planLabel =
      row.targetPlan === "premium_plus"
        ? "PREMIUM+"
        : row.targetPlan === "premium"
        ? "PREMIUM"
        : "PRO";
    const label =
      decision === "approve"
        ? `อนุมัติเปลี่ยนบัญชี "${row.displayName}" เป็น ${planLabel} (${
            row.billingCycle === "yearly" ? "1 ปี" : "30 วัน"
          }) ยอด ฿${row.amountThb.toLocaleString("th-TH")} ใช่หรือไม่?`
        : `ยืนยันปฏิเสธสลิปของ "${row.displayName}" ใช่หรือไม่?`;
    if (!window.confirm(label)) return;

    setBusyId(row.id);
    setError(null);
    try {
      const res = await fetch("/api/admin/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentId: row.id,
          decision,
          adminNote: rejectNotes[row.id] ?? "",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "ดำเนินการไม่สำเร็จ");
        return;
      }
      await loadPayments();
    } finally {
      setBusyId(null);
    }
  }

  const visible =
    filter === "pending" ? rows.filter((r) => r.status === "pending") : rows;
  const pendingCount = rows.filter((r) => r.status === "pending").length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full bg-[#EFEFEA] p-1">
          <button
            type="button"
            onClick={() => setFilter("pending")}
            className={`h-9 rounded-full px-4 text-[13px] font-semibold transition cursor-pointer ${
              filter === "pending" ? "bg-white text-ink shadow-xs" : "text-[#555550]"
            }`}
          >
            รอตรวจสอบ ({pendingCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`h-9 rounded-full px-4 text-[13px] font-semibold transition cursor-pointer ${
              filter === "all" ? "bg-white text-ink shadow-xs" : "text-[#555550]"
            }`}
          >
            ทั้งหมด ({rows.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => void loadPayments()}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#F3F3F0] px-4 text-[13px] font-semibold text-ink hover:bg-[#E5E5E0] cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          รีเฟรช
        </button>
      </div>

      {error ? (
        <div className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-[13px] font-medium text-red-700">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="card-float py-14 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-cerulean" />
        </div>
      ) : visible.length === 0 ? (
        <div className="card-float py-14 text-center text-[14px] text-[#666662]">
          {filter === "pending" ? "ไม่มีสลิปรอตรวจสอบในขณะนี้" : "ยังไม่มีรายการแจ้งชำระเงิน"}
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((row) => (
            <div
              key={row.id}
              className="card-float p-5 grid gap-5 md:grid-cols-[240px_minmax(0,1fr)] items-start"
            >
              {/* Slip Image */}
              <div className="rounded-xl bg-[#F5F5F3] p-2 text-center space-y-2">
                {row.slipSignedUrl ? (
                  <a href={row.slipSignedUrl} target="_blank" rel="noopener noreferrer">
                    <img
                      src={row.slipSignedUrl}
                      alt="สลิปการโอนเงิน"
                      className="mx-auto max-h-64 rounded-lg object-contain"
                    />
                  </a>
                ) : (
                  <div className="py-12 text-[12px] text-[#888882]">ไม่พบรูปสลิป</div>
                )}
                {row.slipSignedUrl ? (
                  <a
                    href={row.slipSignedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-cerulean hover:underline"
                  >
                    เปิดรูปขนาดเต็ม <ExternalLink className="h-3 w-3" />
                  </a>
                ) : null}
              </div>

              {/* Details & Actions */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/shop/${row.shopSlug}`}
                        className="text-[16.5px] font-bold text-ink hover:text-brand"
                      >
                        {row.displayName}
                      </Link>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11.5px] font-bold text-amber-900">
                        <Crown className="h-3 w-3" />
                        ขอสมัคร{" "}
                        {row.targetPlan === "premium_plus"
                          ? "Premium+"
                          : row.targetPlan === "premium"
                          ? "Premium"
                          : "Pro"}{" "}
                        (
                        {row.billingCycle === "yearly" ? "รายปี" : "รายเดือน"})
                      </span>
                    </div>
                    <p className="text-[12.5px] text-[#666662] mt-0.5">
                      แพ็กเกจเดิม: <strong>{row.currentPlanTier}</strong>
                      {row.email ? ` · ${row.email}` : ""}
                      {row.lineId ? ` · LINE: ${row.lineId}` : ""}
                      {row.phone ? ` · โทร: ${row.phone}` : ""}
                    </p>
                  </div>

                  <div className="text-right">
                    <div className="text-2xl font-extrabold tabular-nums text-brand">
                      ฿{row.amountThb.toLocaleString("th-TH")}
                    </div>
                    <div className="text-[11.5px] text-[#787872]">
                      {new Date(row.createdAt).toLocaleString("th-TH")}
                    </div>
                  </div>
                </div>

                {row.transferNote ? (
                  <div className="rounded-xl bg-[#F7F7F5] px-3.5 py-2 text-[13px] text-[#3B3B37]">
                    <strong>หมายเหตุผู้โอน:</strong> {row.transferNote}
                  </div>
                ) : null}

                {row.status === "pending" ? (
                  <div className="space-y-2.5 pt-2 border-t border-black/[0.06]">
                    <input
                      type="text"
                      value={rejectNotes[row.id] ?? ""}
                      onChange={(e) =>
                        setRejectNotes((p) => ({ ...p, [row.id]: e.target.value }))
                      }
                      placeholder="หมายเหตุถึงผู้สมัคร (เช่น ยอดไม่ตรง / สลิปไม่ชัด — ไม่บังคับ)"
                      className="h-9 w-full rounded-xl bg-[#F5F5F3] px-3 text-[13px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={busyId === row.id}
                        onClick={() => handleReview(row, "approve")}
                        className="inline-flex h-10 items-center gap-1.5 rounded-full bg-sage-dark px-5 text-[13.5px] font-semibold text-white hover:opacity-95 cursor-pointer disabled:opacity-50"
                      >
                        {busyId === row.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4" />
                        )}
                        อนุมัติ &amp; อัปเกรดสิทธิ์ทันที
                      </button>
                      <button
                        type="button"
                        disabled={busyId === row.id}
                        onClick={() => handleReview(row, "reject")}
                        className="inline-flex h-10 items-center gap-1.5 rounded-full bg-red-50 px-4 text-[13.5px] font-semibold text-red-700 hover:bg-red-100 cursor-pointer disabled:opacity-50"
                      >
                        <XCircle className="h-4 w-4" />
                        ปฏิเสธสลิป
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 pt-2 border-t border-black/[0.06] text-[13px]">
                    <span
                      className={`rounded-full px-3 py-0.5 text-[12px] font-bold ${
                        row.status === "approved"
                          ? "bg-sage-soft text-sage-dark"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {row.status === "approved" ? "อนุมัติแล้ว" : "ปฏิเสธแล้ว"}
                    </span>
                    {row.adminNote ? (
                      <span className="text-[#666662]">{row.adminNote}</span>
                    ) : null}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
