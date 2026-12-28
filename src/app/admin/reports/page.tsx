"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  EyeOff,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Slash,
  XCircle,
} from "lucide-react";

interface AdminReportRow {
  id: string;
  listingId: string | null;
  listingPublicCode: string | null;
  targetType: string;
  targetValue: string;
  reason: string;
  details: string;
  status: string;
  evidenceUrls: string[];
  appealNote: string | null;
  appealEvidenceUrls: string[];
  appealedAt: string | null;
  adminNote: string | null;
  createdAt: string;
  reporterName: string;
  targetSeller: {
    id: string;
    displayName: string;
    shopSlug: string | null;
    visibilityStatus: string;
    restrictionNote: string | null;
  } | null;
}

const REASON_LABELS: Record<string, string> = {
  stolen_photo: "แอบอ้างนำรูปจากร้านอื่น",
  scam: "สงสัยหลอกโอนเงิน / บล็อกหนี",
  suspected_fake: "ข้อมูลไม่ตรงปก / ปลอมบัตรรับรอง",
  wrong_category: "ผิดหมวด / สินค้าต้องห้าม",
  spam: "สแปมประกาศ",
};

const STATUS_LABELS: Record<string, { text: string; cls: string }> = {
  open: { text: "รอตรวจสอบ", cls: "bg-amber-50 text-amber-800" },
  reviewing: { text: "อยู่ระหว่างดำเนินการ / มีคำชี้แจง", cls: "bg-cerulean-soft text-cerulean" },
  resolved: { text: "แก้ไขและปิดเคสแล้ว", cls: "bg-sage-soft text-sage-dark" },
  dismissed: { text: "ยกฟ้อง (ไม่พบความผิด)", cls: "bg-[#F3F3F0] text-[#666662]" },
};

export default function AdminReportsPage() {
  const [reports, setReports] = useState<AdminReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/reports");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "โหลดรายการรายงานไม่สำเร็จ");
        return;
      }
      if (data.error) setError(data.error);
      setReports(data.reports || []);
    } catch {
      setError("เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  async function runAction(
    reportId: string,
    action: "dismiss" | "restrict_seller" | "suspend_seller" | "flag_listing" | "restore_seller"
  ) {
    setBusyId(reportId);
    setError(null);
    try {
      const res = await fetch(`/api/reports/${reportId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, note: notes[reportId] || "" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "ดำเนินการไม่สำเร็จ");
        return;
      }
      await loadReports();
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
            <ShieldAlert className="h-6 w-6 text-brand" />
            จัดการรายงานและคำชี้แจง (Admin เท่านั้น)
          </h1>
          <p className="text-[13.5px] text-[#666662]">
            ตรวจสอบหลักฐานแบบปิด ลดการมองเห็นชั่วคราว และปลดล็อกบัญชีเมื่อผู้ขายชี้แจงเรียบร้อย
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadReports()}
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
          กำลังโหลดรายการรายงาน...
        </div>
      ) : reports.length === 0 ? (
        <div className="card-float p-12 text-center space-y-2">
          <ShieldCheck className="h-8 w-8 text-sage-dark mx-auto" />
          <p className="text-[15.5px] font-bold text-ink">ยังไม่มีรายงานปัญหาเข้ามา</p>
          <p className="text-[13.5px] text-[#666662]">
            เมื่อสมาชิกส่งรายงานพร้อมภาพหลักฐานจากหน้า /report รายการจะมาปรากฏที่นี่
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {reports.map((r) => {
            const st = STATUS_LABELS[r.status] ?? { text: r.status, cls: "bg-[#F3F3F0] text-ink" };
            const isBusy = busyId === r.id;

            return (
              <article key={r.id} className="card-float p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-black/[0.06] pb-3.5">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${st.cls}`}>
                        {st.text}
                      </span>
                      <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[11.5px] font-semibold text-brand">
                        {REASON_LABELS[r.reason] || r.reason}
                      </span>
                      {r.listingPublicCode ? (
                        <Link
                          href={`/item/${r.listingPublicCode}`}
                          target="_blank"
                          className="text-[12.5px] font-semibold text-cerulean hover:underline"
                        >
                          ประกาศ #{r.listingPublicCode} ↗
                        </Link>
                      ) : null}
                    </div>
                    <div className="text-[13px] text-[#555550]">
                      ผู้แจ้ง: <strong className="text-ink">{r.reporterName}</strong> · เป้าหมาย:{" "}
                      <strong className="text-ink">{r.targetValue || "-"}</strong> ·{" "}
                      {new Date(r.createdAt).toLocaleString("th-TH")}
                    </div>
                  </div>

                  {r.targetSeller ? (
                    <div className="rounded-xl bg-[#F7F7F4] px-3.5 py-2 text-[12.5px]">
                      <div>
                        ร้าน:{" "}
                        <Link
                          href={`/shop/${r.targetSeller.shopSlug || ""}`}
                          target="_blank"
                          className="font-bold text-ink hover:text-cerulean"
                        >
                          {r.targetSeller.displayName}
                        </Link>
                      </div>
                      <div className="text-[#666662]">
                        สถานะการมองเห็น:{" "}
                        <strong
                          className={
                            r.targetSeller.visibilityStatus === "suspended"
                              ? "text-red-700"
                              : r.targetSeller.visibilityStatus === "restricted"
                                ? "text-amber-800"
                                : "text-sage-dark"
                          }
                        >
                          {r.targetSeller.visibilityStatus}
                        </strong>
                      </div>
                    </div>
                  ) : (
                    <span className="text-[12px] text-[#888882]">ยังไม่ผูกบัญชีร้านในระบบ</span>
                  )}
                </div>

                {/* Reporter details & private signed evidence images */}
                <div className="space-y-2.5">
                  <p className="text-[14px] text-ink leading-relaxed whitespace-pre-line">
                    {r.details}
                  </p>
                  {r.evidenceUrls.length > 0 ? (
                    <div className="space-y-1.5">
                      <div className="text-[12px] font-semibold text-[#666662]">
                        ภาพหลักฐานจากผู้แจ้ง ({r.evidenceUrls.length} รูป · ลิงก์ลับชั่วคราว):
                      </div>
                      <div className="flex flex-wrap gap-2.5">
                        {r.evidenceUrls.map((url, idx) => (
                          <a
                            key={idx}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block h-24 w-24 overflow-hidden rounded-xl ring-1 ring-black/[0.08] hover:ring-cerulean"
                          >
                            <img src={url} alt={`หลักฐาน ${idx + 1}`} className="h-full w-full object-cover" />
                          </a>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>

                {/* Seller Appeal section if submitted */}
                {r.appealNote ? (
                  <div className="rounded-2xl bg-cerulean-soft/60 p-4 space-y-2">
                    <div className="text-[13px] font-bold text-cerulean">
                      คำชี้แจงจากเจ้าของร้าน{" "}
                      {r.appealedAt ? `(${new Date(r.appealedAt).toLocaleString("th-TH")})` : ""}
                    </div>
                    <p className="text-[14px] text-ink leading-relaxed whitespace-pre-line">
                      {r.appealNote}
                    </p>
                    {r.appealEvidenceUrls.length > 0 ? (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {r.appealEvidenceUrls.map((url, idx) => (
                          <a
                            key={idx}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block h-20 w-20 overflow-hidden rounded-lg ring-1 ring-black/[0.08]"
                          >
                            <img src={url} alt={`หลักฐานชี้แจง ${idx + 1}`} className="h-full w-full object-cover" />
                          </a>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {/* Admin Note + Moderation Actions */}
                <div className="border-t border-black/[0.06] pt-3.5 space-y-3">
                  <input
                    type="text"
                    value={notes[r.id] ?? ""}
                    onChange={(e) => setNotes((prev) => ({ ...prev, [r.id]: e.target.value }))}
                    placeholder="ข้อความแจ้งเจ้าของร้าน (เห็นเฉพาะเจ้าของร้านใน /dashboard) หรือบันทึกแอดมิน..."
                    className="h-9 w-full rounded-xl bg-[#F5F5F3] px-3.5 text-[13px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy || !r.targetSeller}
                      onClick={() => void runAction(r.id, "restrict_seller")}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-amber-600 px-3.5 text-[12.5px] font-semibold text-white hover:bg-amber-700 cursor-pointer disabled:opacity-45"
                    >
                      <EyeOff className="h-3.5 w-3.5" />
                      ลดการมองเห็นชั่วคราว (รอชี้แจง)
                    </button>

                    <button
                      type="button"
                      disabled={isBusy || !r.listingId}
                      onClick={() => void runAction(r.id, "flag_listing")}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#F3F3F0] px-3.5 text-[12.5px] font-semibold text-ink hover:bg-ink hover:text-white cursor-pointer disabled:opacity-45"
                    >
                      พักเฉพาะประกาศนี้
                    </button>

                    <button
                      type="button"
                      disabled={isBusy || !r.targetSeller}
                      onClick={() => void runAction(r.id, "suspend_seller")}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-red-600 px-3.5 text-[12.5px] font-semibold text-white hover:bg-red-700 cursor-pointer disabled:opacity-45"
                    >
                      <Slash className="h-3.5 w-3.5" />
                      ระงับบัญชีชั่วคราว
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void runAction(r.id, "restore_seller")}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-sage-dark px-3.5 text-[12.5px] font-semibold text-white hover:brightness-95 cursor-pointer disabled:opacity-45"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      ปลดล็อกกลับสู่ปกติ
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void runAction(r.id, "dismiss")}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-[12.5px] font-semibold text-[#666662] ring-1 ring-black/[0.1] hover:bg-[#F5F5F3] cursor-pointer disabled:opacity-45"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      ยกฟ้อง
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
