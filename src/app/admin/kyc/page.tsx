"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Trash2,
  XCircle,
} from "lucide-react";

interface KycRow {
  id: string;
  userId: string;
  shopName: string;
  shopSlug: string | null;
  legalName: string;
  idLast4: string;
  bankName: string | null;
  selfieUrl: string | null;
  idCardUrl: string | null;
  idCardDeleted: boolean;
  consentAt: string;
  submittedIp: string | null;
  status: "pending" | "approved" | "rejected";
  adminNote: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  pending: { label: "รอตรวจสอบ", cls: "bg-amber-50 text-amber-800" },
  approved: { label: "อนุมัติแล้ว", cls: "bg-sage-soft text-sage-dark" },
  rejected: { label: "ไม่ผ่าน", cls: "bg-red-50 text-red-700" },
};

export default function AdminKycPage() {
  const [rows, setRows] = useState<KycRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/kyc");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "โหลดคำขอ KYC ไม่สำเร็จ");
        return;
      }
      setRows(data.submissions || []);
    } catch {
      setError("เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function decide(id: string, action: "approve" | "reject") {
    const label =
      action === "approve"
        ? "ยืนยันอนุมัติ KYC และลบรูปบัตรประชาชนทิ้งทันที?"
        : "ยืนยันปฏิเสธคำขอและลบรูปบัตรประชาชนทิ้งทันที?";
    if (!window.confirm(label)) return;

    setBusyId(id);
    setError(null);
    try {
      const res = await fetch("/api/admin/kyc", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action, note: notes[id] || "" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "ดำเนินการไม่สำเร็จ");
        return;
      }
      await load();
    } catch {
      setError("เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-5 pb-14 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1 text-[13px] font-medium text-cerulean hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            กลับหน้าบัญชี
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-ink flex items-center gap-2">
            <BadgeCheck className="h-6 w-6 text-cerulean" />
            ตรวจอนุมัติยืนยันตัวตน (KYC — Admin เท่านั้น)
          </h1>
          <p className="text-[13.5px] text-[#666662]">
            กดอนุมัติหรือปฏิเสธแล้ว <strong>รูปบัตรประชาชนจะถูกลบออกจาก Storage ทันที</strong>{" "}
            เหลือเก็บเฉพาะรูป Selfie ถือป้าย + ชื่อจริง + Hash เลขบัตร + IP Log ไว้ตรวจสอบย้อนหลัง
          </p>
        </div>

        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-[13.5px] font-semibold text-ink shadow-xs ring-1 ring-black/[0.08] hover:bg-[#F5F5F3] cursor-pointer"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          รีเฟรช
        </button>
      </div>

      {error ? (
        <div className="rounded-2xl bg-red-50 px-4 py-3 text-[13.5px] font-medium text-red-700">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="card-float p-12 text-center text-sm text-[#666662] flex items-center justify-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" />
          กำลังโหลดคำขอ KYC...
        </div>
      ) : rows.length === 0 ? (
        <div className="card-float p-12 text-center space-y-2">
          <BadgeCheck className="h-8 w-8 text-cerulean mx-auto" />
          <p className="text-[15.5px] font-bold text-ink">ยังไม่มีคำขอยืนยันตัวตน</p>
          <p className="text-[13.5px] text-[#666662]">
            เมื่อผู้ขายยื่นเอกสารจากหน้า /dashboard/kyc คำขอจะมาแสดงที่นี่
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {rows.map((r) => {
            const st = STATUS_BADGE[r.status] ?? { label: r.status, cls: "bg-[#F3F3F0] text-ink" };
            const isBusy = busyId === r.id;

            return (
              <article key={r.id} className="card-float p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-black/[0.06] pb-3.5">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${st.cls}`}>
                        {st.label}
                      </span>
                      <span className="text-[15px] font-bold text-ink">{r.legalName}</span>
                      <span className="text-[12.5px] text-[#666662] tabular-nums">
                        เลขท้ายบัตร: <strong>{r.idLast4}</strong>
                      </span>
                    </div>
                    <div className="text-[13px] text-[#555550]">
                      ร้าน:{" "}
                      {r.shopSlug ? (
                        <Link
                          href={`/shop/${r.shopSlug}`}
                          target="_blank"
                          className="font-semibold text-cerulean hover:underline"
                        >
                          {r.shopName} ↗
                        </Link>
                      ) : (
                        <strong>{r.shopName}</strong>
                      )}
                      {r.bankName ? ` · ธนาคาร: ${r.bankName}` : ""}
                      {` · ยื่นเมื่อ ${new Date(r.createdAt).toLocaleString("th-TH")}`}
                      {r.submittedIp ? ` · IP: ${r.submittedIp}` : ""}
                    </div>
                  </div>

                  {r.idCardDeleted ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-sage-soft px-3 py-1 text-[11.5px] font-semibold text-sage-dark">
                      <Trash2 className="h-3.5 w-3.5" />
                      ลบรูปบัตรแล้ว (PDPA)
                    </span>
                  ) : null}
                </div>

                {/* Signed Private Images */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <div className="text-[12.5px] font-semibold text-[#555550]">
                      1. Selfie ถือป้าย (เก็บเป็นหลักฐานยืนยันย้อนหลัง)
                    </div>
                    {r.selfieUrl ? (
                      <a
                        href={r.selfieUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block h-56 overflow-hidden rounded-2xl bg-[#F5F5F3] ring-1 ring-black/[0.08]"
                      >
                        <img src={r.selfieUrl} alt="Selfie" className="h-full w-full object-contain" />
                      </a>
                    ) : (
                      <div className="flex h-36 items-center justify-center rounded-2xl bg-[#F5F5F3] text-xs text-[#888882]">
                        ไม่พบรูป Selfie
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[12.5px] font-semibold text-[#555550]">
                      2. หน้าบัตรประชาชน (จะถูกลบทันทีหลังตัดสิน)
                    </div>
                    {r.idCardUrl ? (
                      <a
                        href={r.idCardUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block h-56 overflow-hidden rounded-2xl bg-[#F5F5F3] ring-1 ring-black/[0.08]"
                      >
                        <img src={r.idCardUrl} alt="ID Card" className="h-full w-full object-contain" />
                      </a>
                    ) : (
                      <div className="flex h-56 items-center justify-center rounded-2xl bg-[#F7F7F4] text-[13px] font-medium text-sage-dark ring-1 ring-dashed ring-black/[0.08]">
                        ลบรูปบัตรประชาชนออกจากระบบแล้วหลังการตรวจสอบ
                      </div>
                    )}
                  </div>
                </div>

                {r.status === "pending" ? (
                  <div className="border-t border-black/[0.06] pt-3.5 space-y-3">
                    <input
                      type="text"
                      value={notes[r.id] ?? ""}
                      onChange={(e) => setNotes((prev) => ({ ...prev, [r.id]: e.target.value }))}
                      placeholder="หมายเหตุ (จำเป็นกรณีปฏิเสธ เช่น ภาพเบลอ / ชื่อไม่ตรงกับบัตร)..."
                      className="h-9 w-full rounded-xl bg-[#F5F5F3] px-3.5 text-[13px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void decide(r.id, "approve")}
                        className="inline-flex h-10 items-center gap-1.5 rounded-full bg-sage-dark px-5 text-[13px] font-semibold text-white hover:brightness-95 cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        อนุมัติ KYC + ลบรูปบัตร
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void decide(r.id, "reject")}
                        className="inline-flex h-10 items-center gap-1.5 rounded-full bg-red-600 px-5 text-[13px] font-semibold text-white hover:bg-red-700 cursor-pointer disabled:opacity-50"
                      >
                        <XCircle className="h-4 w-4" />
                        ปฏิเสธ + ลบรูปบัตร
                      </button>
                    </div>
                  </div>
                ) : r.adminNote ? (
                  <p className="text-[13px] text-[#666662]">หมายเหตุแอดมิน: {r.adminNote}</p>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
