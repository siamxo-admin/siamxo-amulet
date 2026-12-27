"use client";

import Link from "next/link";
import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Search,
  ShieldCheck,
} from "lucide-react";
import { MOCK_SCAM_REPORTS } from "@/data/mock-trust";

function ReportCenterInner() {
  const params = useSearchParams();
  const [lookup, setLookup] = useState("");
  const [listingId, setListingId] = useState(params.get("listing") ?? "");
  const [targetType, setTargetType] = useState<"phone" | "bank_account" | "line_id">("phone");
  const [targetValue, setTargetValue] = useState("");
  const [reason, setReason] = useState("stolen_photo");
  const [details, setDetails] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const normalizedQuery = lookup.trim().toLowerCase().replace(/[\s-]/g, "");

  const matchedReports = useMemo(() => {
    if (!normalizedQuery) return [];
    return MOCK_SCAM_REPORTS.filter((r) => {
      const target = r.targetValue.toLowerCase().replace(/[\s-]/g, "");
      const alias = (r.sellerAlias ?? "").toLowerCase();
      return target.includes(normalizedQuery) || alias.includes(normalizedQuery);
    });
  }, [normalizedQuery]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType,
          targetValue,
          reason,
          details,
          listingId,
        }),
      });
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-4 pb-12 sm:px-6 sm:pt-5 space-y-6">
      <div className="border-b border-[#E5E5E0] pb-4">
        <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#141413]">
          ศูนย์ตรวจสอบเครดิต & แจ้งรายงานมิจฉาชีพ
        </h1>
        <p className="mt-1 text-[15px] text-[#4B4B47]">
          เช็กเบอร์โทร เลขบัญชี หรือ LINE ID ก่อนโอนเงิน — และร่วมแจ้งรายงานรูปขโมย/พระผิดปกติเพื่อให้ทีมตรวจสอบ
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">

      {/* Blacklist lookup box */}
      <section className="rounded-xl border border-[#E5E5E0] bg-white p-5 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-[#141413]">
            ตรวจสอบประวัติก่อนโอนเงิน
          </h2>
          <p className="text-xs text-[#666662]">
            ทดลองพิมพ์ <code className="rounded bg-[#F7F7F5] px-1.5 py-0.5">0990009999</code> หรือ{" "}
            <code className="rounded bg-[#F7F7F5] px-1.5 py-0.5">fastdeal_demo88</code> เพื่อดูตัวอย่างผลค้นหา
          </p>
        </div>

        <div className="flex h-10 items-center gap-2 rounded-lg border border-[#DCDCD6] bg-[#F7F7F5] px-3 focus-within:border-[#141413] focus-within:bg-white">
          <Search className="h-4 w-4 text-[#888882] shrink-0" />
          <input
            type="search"
            value={lookup}
            onChange={(e) => setLookup(e.target.value)}
            placeholder="กรอกเบอร์โทรศัพท์, เลขบัญชี, หรือ LINE ID..."
            className="w-full bg-transparent text-sm text-[#141413] focus:outline-none"
          />
        </div>

        {normalizedQuery ? (
          matchedReports.length > 0 ? (
            <div className="space-y-2.5">
              {matchedReports.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-red-200 bg-red-50 p-4 space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-900">
                      <AlertTriangle className="h-4 w-4 text-red-600" />
                      {item.targetValue} ({item.sellerAlias})
                    </span>
                    <span className="rounded bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-800">
                      {item.status === "verified_blacklist" ? "ขึ้นบัญชีดำยืนยันแล้ว" : "อยู่ระหว่างตรวจสอบ"}
                    </span>
                  </div>
                  <p className="text-xs text-red-800 leading-relaxed">{item.reason}</p>
                  <p className="text-[11px] text-red-700/80">
                    อัปเดต {item.reportedAt} · หลักฐาน {item.evidenceCount} รายการ
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <strong>ไม่พบประวัติร้องเรียนในระบบ SiamXO</strong>
                <p className="text-xs text-emerald-800 mt-0.5">
                  ทั้งนี้ยังคงแนะนำให้โอนเข้าบัญชีที่ชื่อตรงกับป้ายยืนยันตัวตน (KYC) หรือนัดรับตรวจสอบองค์จริงทุกครั้ง
                </p>
              </div>
            </div>
          )
        ) : null}
      </section>

      {/* Report submission form */}
      <section className="rounded-xl border border-[#E5E5E0] bg-white p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#141413]">แจ้งรายงานประกาศ / พฤติกรรมน่าสงสัย</h2>

        {submitted ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-5 space-y-2 text-emerald-900">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-5 w-5 text-emerald-700" />
              รับเรื่องรายงานเรียบร้อยแล้ว (MVP Preview)
            </div>
            <p className="text-xs text-emerald-800">
              เมื่อเชื่อมต่อฐานข้อมูล Supabase ข้อมูลนี้จะถูกบันทึกลงตาราง <code>reports</code> ให้ทีมแอดมินตรวจสอบทันที
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setTargetValue("");
                  setDetails("");
                }}
                className="rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-medium text-emerald-900 cursor-pointer"
              >
                แจ้งเรื่องเพิ่มเติม
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#444440]">ประเภทข้อมูลที่แจ้ง</label>
                <select
                  value={targetType}
                  onChange={(e) => setTargetType(e.target.value as "phone" | "bank_account" | "line_id")}
                  className="h-9 w-full rounded-lg border border-[#DCDCD6] bg-white px-3 text-sm"
                >
                  <option value="phone">เบอร์โทรศัพท์</option>
                  <option value="line_id">LINE ID</option>
                  <option value="bank_account">เลขบัญชีธนาคาร</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#444440]">ค่าที่ต้องการรายงาน *</label>
                <input
                  required
                  type="text"
                  value={targetValue}
                  onChange={(e) => setTargetValue(e.target.value)}
                  placeholder="เช่น 08xxxxxxxx"
                  className="h-9 w-full rounded-lg border border-[#DCDCD6] px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#444440]">รหัสประกาศ (ถ้ามี)</label>
                <input
                  type="text"
                  value={listingId}
                  onChange={(e) => setListingId(e.target.value)}
                  placeholder="เช่น 100011"
                  className="h-9 w-full rounded-lg border border-[#DCDCD6] px-3 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#444440]">หัวข้อปัญหา</label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="h-9 w-full rounded-lg border border-[#DCDCD6] bg-white px-3 text-sm"
              >
                <option value="stolen_photo">นำรูปพระจากร้านอื่นมาแอบอ้าง</option>
                <option value="scam">หลอกโอนเงิน / บล็อกหนี</option>
                <option value="suspected_fake">สงสัยไม่ตรงรุ่น/ข้อมูลเท็จ</option>
                <option value="spam">สแปม / ผิดหมวดหมู่</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#444440]">รายละเอียดและหลักฐาน *</label>
              <textarea
                required
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="อธิบายเหตุการณ์ ลิงก์ต้นทางที่ถูกขโมยรูป หรือวันที่ทำรายการ..."
                className="w-full rounded-lg border border-[#DCDCD6] px-3 py-2 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link href="/amulet" className="text-xs text-[#666662] hover:text-[#141413]">
                ← กลับไปหน้าตลาดพระ
              </Link>
              <button
                type="submit"
                disabled={submitting}
                className="h-10 rounded-lg bg-[#D4472C] px-5 text-sm font-semibold text-white hover:bg-[#B63920] transition cursor-pointer disabled:opacity-60"
              >
                {submitting ? "กำลังบันทึก..." : "ส่งรายงานให้ทีมตรวจสอบ"}
              </button>
            </div>
          </form>
        )}
      </section>
      </div>
    </div>
  );
}

export default function ReportPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-[#666662]">กำลังโหลด...</div>}>
      <ReportCenterInner />
    </Suspense>
  );
}
