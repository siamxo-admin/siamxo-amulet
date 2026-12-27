"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Bell,
  Camera,
  CheckCircle2,
  Loader2,
  ShieldAlert,
  Sparkles,
  Upload,
} from "lucide-react";
import { amuletVerticalConfig } from "@/config/verticals/amulet";
import { MOCK_LISTINGS, getSellerById } from "@/data/mock-listings";
import type { AiScanResult } from "@/types/collectible";
import { ListingCard } from "@/components/ListingCard";

export default function AiScanPage() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [hint, setHint] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiScanResult | null>(null);
  const [alertContact, setAlertContact] = useState("");
  const [alertSaved, setAlertSaved] = useState(false);

  function handleFileChange(nextFile: File | null) {
    setFile(nextFile);
    setResult(null);
    setAlertSaved(false);
    setError(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(nextFile ? URL.createObjectURL(nextFile) : null);
  }

  async function handleScan(e: React.FormEvent) {
    e.preventDefault();
    if (!file && !hint.trim()) {
      setError("กรุณาอัปโหลดรูปพระ หรือพิมพ์คำใบ้สั้นๆ อย่างน้อย 1 อย่าง");
      return;
    }

    setLoading(true);
    setError(null);
    setAlertSaved(false);
    try {
      const formData = new FormData();
      if (file) formData.append("image", file);
      formData.append("hint", hint);

      const res = await fetch("/api/ai/scan", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "วิเคราะห์ไม่สำเร็จ");
        return;
      }
      setResult(data);
    } catch {
      setError("เชื่อมต่อระบบ AI ไม่ได้ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setLoading(false);
    }
  }

  // Section 2: Match real comparable active listings (if any exist in our catalog)
  const comparableListings = result
    ? MOCK_LISTINGS.filter(
        (l) => l.status === "active" && l.entitySlug === result.categoryEntitySlug
      ).slice(0, 4)
    : [];

  async function handleSaveAlert(e: React.FormEvent) {
    e.preventDefault();
    if (!alertContact.trim() || !result) return;
    try {
      await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entitySlug: result.categoryEntitySlug,
          queryHint: hint || result.suggestedTitle,
          contactChannel: alertContact.trim(),
        }),
      });
    } finally {
      setAlertSaved(true);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 pt-4 pb-12 sm:px-6 sm:pt-5 space-y-6">
      {/* Header */}
      <div className="border-b border-[#E5E5E0] pb-4 space-y-1">
        <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-[#141413]">
          สแกนรูปพระเครื่องด้วย AI (ฟรี)
        </h1>
        <p className="text-sm text-[#666662]">
          สรุปข้อมูลรุ่นที่คาดว่าใกล้เคียง (วัด · ปี · เนื้อ · จุดสังเกตเบื้องต้น) และดึงรายการที่เปิดเช่าอยู่จริงในระบบมาให้เทียบดูทันที
        </p>
      </div>

      {/* Upload & scan form */}
      <form
        onSubmit={handleScan}
        className="rounded-xl border border-[#E5E5E0] bg-white p-5 sm:p-6 space-y-4"
      >
        <label className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#C8C8C0] bg-[#FAFAFA] px-6 py-9 text-center transition hover:border-[#141413] cursor-pointer">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="ตัวอย่างรูปพระที่อัปโหลด"
              className="max-h-60 rounded-lg object-contain mb-3"
            />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#F0F0EC] text-[#141413] mb-2.5">
              <Camera className="h-6 w-6" />
            </div>
          )}
          <span className="text-sm font-semibold text-[#141413]">
            {file ? file.name : "คลิกเลือกรูปพระ หรือถ่ายจากมือถือ"}
          </span>
          <span className="mt-1 text-xs text-[#666662]">
            รองรับ JPG, PNG, WebP (สูงสุด 6 MB) · AI ไม่รีทัชเนื้อพระของคุณ
          </span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
          />
        </label>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#444440]">
            คำใบ้เพิ่มเติม (ไม่บังคับ — ช่วยให้ AI ระบุรุ่นได้แม่นขึ้น)
          </label>
          <input
            type="text"
            value={hint}
            onChange={(e) => setHint(e.target.value)}
            placeholder="เช่น เหรียญ ลพ.คูณ ปี 36 เนื้อทองแดง วัดบ้านไร่"
            className="h-10 w-full rounded-lg border border-[#DCDCD6] bg-[#F7F7F5] px-3.5 text-sm text-[#141413] focus:border-[#141413] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-[#888882]">ลองตัวอย่าง:</span>
          {[
            "พระสมเด็จ วัดระฆัง 2515",
            "หลวงปู่ทวด หลังเตารีด 2505",
            "ลพ.คูณ เจริญพรล่าง ปี 36 ทองแดง",
          ].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => setHint(sample)}
              className="rounded-md border border-[#E5E5E0] bg-white px-2.5 py-1 text-[#444440] hover:border-[#141413] transition cursor-pointer"
            >
              {sample}
            </button>
          ))}
        </div>

        {error ? (
          <div className="flex items-center gap-2 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#D4472C] px-4 text-sm font-semibold text-white hover:bg-[#B63920] transition cursor-pointer disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              กำลังวิเคราะห์ข้อมูลพระ...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              วิเคราะห์ข้อมูลพระเครื่อง
            </>
          )}
        </button>

        <div className="flex items-start gap-2 rounded-lg bg-[#FAFAFA] border border-[#E5E5E0] p-3 text-xs text-[#666662]">
          <ShieldAlert className="h-4 w-4 text-[#D4472C] shrink-0 mt-0.5" />
          <p>{amuletVerticalConfig.aiScanDisclaimer}</p>
        </div>
      </form>

      {/* Two-Section Result */}
      {result ? (
        <div className="space-y-6">
          {/* SECTION 1: Identification Summary (What amulet is this?) */}
          <section className="rounded-xl border border-[#E5E5E0] bg-white p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0F0EC] pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#D4472C]">
                  ส่วนที่ 1 · สรุปข้อมูลเบื้องต้น
                </p>
                <h2 className="mt-0.5 text-xl font-semibold text-[#141413]">
                  {result.suggestedTitle}
                </h2>
              </div>
              <span className="rounded-md bg-[#F7F7F5] border border-[#E5E5E0] px-2.5 py-1 text-[11px] font-medium text-[#555550]">
                {result.mode === "live" ? "Gemini 2.5 Flash" : "โหมดสาธิต MVP"}
              </span>
            </div>

            {/* Structured Identification Facts */}
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <div className="rounded-lg border border-[#F0F0EC] bg-[#FAFAFA] px-3.5 py-2.5">
                <dt className="text-[11px] text-[#888882]">หมวด / เกจิที่ใกล้เคียง</dt>
                <dd className="mt-0.5 font-semibold text-[#141413]">
                  <Link href={`/amulet/${result.categoryEntitySlug}`} className="hover:text-[#D4472C] hover:underline">
                    {result.categoryNameTh}
                  </Link>
                </dd>
              </div>
              <div className="rounded-lg border border-[#F0F0EC] bg-[#FAFAFA] px-3.5 py-2.5">
                <dt className="text-[11px] text-[#888882]">วัด / สำนัก</dt>
                <dd className="mt-0.5 font-semibold text-[#141413]">
                  {String(result.extractedAttributes.temple || "ตรวจสอบจากองค์จริง")}
                </dd>
              </div>
              <div className="rounded-lg border border-[#F0F0EC] bg-[#FAFAFA] px-3.5 py-2.5">
                <dt className="text-[11px] text-[#888882]">ปี พ.ศ. (คาดการณ์)</dt>
                <dd className="mt-0.5 font-semibold text-[#141413]">
                  {result.extractedAttributes.yearBe
                    ? String(result.extractedAttributes.yearBe)
                    : "ไม่ระบุ"}
                </dd>
              </div>
              <div className="rounded-lg border border-[#F0F0EC] bg-[#FAFAFA] px-3.5 py-2.5">
                <dt className="text-[11px] text-[#888882]">เนื้อพระ</dt>
                <dd className="mt-0.5 font-semibold text-[#141413]">
                  {String(result.extractedAttributes.material || "ตรวจสอบจากองค์จริง")}
                </dd>
              </div>
            </dl>

            {/* Key Observations */}
            {result.keyObservations.length > 0 ? (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-[#141413]">จุดสังเกตเบื้องต้น</h3>
                <ul className="space-y-1.5 text-sm text-[#444440]">
                  {result.keyObservations.map((obs, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#D4472C] shrink-0" />
                      <span>{obs}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <p className="text-xs text-[#888882]">{result.confidenceNote}</p>

            {/* Hand-off CTA to sell wizard (pre-filled, seller sets their own price!) */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F0F0EC] pt-4">
              <p className="text-xs text-[#666662]">
                ต้องการแบ่งปันหรือเปิดเช่าองค์นี้? คุณเป็นผู้กำหนดราคาเองได้ทั้งหมด
              </p>
              <Link
                href={`/sell?title=${encodeURIComponent(result.suggestedTitle)}&entity=${encodeURIComponent(result.categoryEntitySlug)}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#141413] px-4 text-[13px] font-semibold text-white hover:bg-[#2C2C2A] transition"
              >
                <Upload className="h-3.5 w-3.5" />
                {comparableListings.length > 0
                  ? "ลงขายองค์นี้ฟรี (ข้อมูลกรอกให้แล้ว)"
                  : "เป็นคนแรกที่ลงขายรุ่นนี้ (ฟรี)"}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </section>

          {/* SECTION 2: Matching Comparable Listings (ONLY real listings in our catalog!) */}
          <section className="space-y-4">
            <div className="flex items-baseline justify-between gap-2 border-b border-[#E5E5E0] pb-2.5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#666662]">
                  ส่วนที่ 2 · สินค้าใกล้เคียงบน SiamXO
                </p>
                <h2 className="mt-0.5 text-lg font-semibold text-[#141413]">
                  {comparableListings.length > 0
                    ? `พบ ${result.categoryNameTh}ที่เปิดเช่าอยู่จริง ${comparableListings.length} รายการ`
                    : `ยังไม่มีรายการ${result.categoryNameTh}เปิดเช่าในตอนนี้`}
                </h2>
              </div>
              {comparableListings.length > 0 ? (
                <Link
                  href={`/amulet/${result.categoryEntitySlug}`}
                  className="text-[13px] font-medium text-[#666662] hover:text-[#141413]"
                >
                  ดูทั้งหมด →
                </Link>
              ) : null}
            </div>

            {comparableListings.length > 0 ? (
              <div className="grid grid-cols-2 gap-x-3.5 gap-y-6 sm:grid-cols-4 sm:gap-x-5">
                {comparableListings.map((item) => (
                  <ListingCard key={item.id} listing={item} seller={getSellerById(item.sellerId)} />
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-[#E5E5E0] bg-white p-6 space-y-4">
                <p className="text-sm text-[#666662]">
                  ระบบจะไม่เดาราคาเองเมื่อยังไม่มีรายการจริงเทียบได้ — คุณสามารถฝากช่องทางไว้เพื่อรับแจ้งเตือนเมื่อมีผู้ขายลงรุ่นนี้เข้ามาใหม่ครับ
                </p>
                {alertSaved ? (
                  <div className="inline-flex items-center gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-xs font-medium text-emerald-800">
                    <CheckCircle2 className="h-4 w-4" />
                    บันทึกคำขอแจ้งเตือนเรียบร้อย (MVP Preview)
                  </div>
                ) : (
                  <form onSubmit={handleSaveAlert} className="flex flex-col sm:flex-row gap-2 max-w-md">
                    <input
                      type="text"
                      required
                      value={alertContact}
                      onChange={(e) => setAlertContact(e.target.value)}
                      placeholder="LINE ID หรืออีเมลสำหรับรับแจ้งเตือน"
                      className="h-9 flex-1 rounded-lg border border-[#DCDCD6] px-3 text-sm focus:border-[#141413] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#D4472C] px-4 text-xs font-semibold text-white hover:bg-[#B63920] cursor-pointer shrink-0"
                    >
                      <Bell className="h-3.5 w-3.5" />
                      แจ้งเตือนเมื่อมีของเข้า
                    </button>
                  </form>
                )}
              </div>
            )}
          </section>
        </div>
      ) : null}
    </div>
  );
}
