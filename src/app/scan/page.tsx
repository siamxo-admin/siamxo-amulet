"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Camera,
  Loader2,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Upload,
} from "lucide-react";
import { amuletVerticalConfig } from "@/config/verticals/amulet";
import { MOCK_LISTINGS, getSellerById } from "@/data/mock-listings";
import { formatThb } from "@/lib/format";
import type { AiScanResult } from "@/types/collectible";
import { ListingCard } from "@/components/ListingCard";

export default function AiScanPage() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [hint, setHint] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiScanResult | null>(null);

  function handleFileChange(nextFile: File | null) {
    setFile(nextFile);
    setResult(null);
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

  const matchedListings = result
    ? MOCK_LISTINGS.filter(
        (l) => l.status === "active" && l.entitySlug === result.categoryEntitySlug
      ).slice(0, 4)
    : [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-8">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto space-y-2.5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C84B31]/10 px-3 py-1 text-xs font-semibold text-[#C84B31]">
          <Sparkles className="h-3.5 w-3.5" />
          เครื่องมือฟรี • ดึงข้อมูลด้วย Gemini Vision
        </span>
        <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#1A1A1A]">
          {amuletVerticalConfig.aiScanTitle}
        </h1>
        <p className="text-sm text-[#57534E] leading-relaxed">
          มีพระบ้านหรือพระตกทอดที่อยากรู้รุ่นและช่วงราคา? อัปโหลดรูปหน้า–หลังแล้วให้ AI ช่วยจัดหมวดหมู่ เทียบราคากลาง และพร้อมส่งต่อเป็นประกาศขายได้ใน 1 คลิก
        </p>
      </div>

      {/* Scanner form */}
      <form
        onSubmit={handleScan}
        className="rounded-3xl border border-[#E9E4DA] bg-white p-6 sm:p-8 shadow-xs space-y-5"
      >
        <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D6CEBF] bg-[#FAF8F3] px-6 py-10 text-center transition hover:border-[#C84B31] cursor-pointer">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="ตัวอย่างรูปพระที่อัปโหลด"
              className="max-h-64 rounded-xl object-contain shadow-sm mb-3"
            />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#C84B31]/10 text-[#C84B31] mb-3">
              <Camera className="h-7 w-7" />
            </div>
          )}
          <span className="text-sm font-bold text-[#1A1A1A]">
            {file ? file.name : "คลิกเลือกรูปพระ หรือถ่ายภาพจากมือถือ"}
          </span>
          <span className="mt-1 text-xs text-[#78716C]">
            รองรับ JPG, PNG, WebP (สูงสุด 6 MB) • AI จะไม่รีทัชเนื้อพระของคุณ
          </span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
          />
        </label>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#44403C]">
            คำใบ้เพิ่มเติม (ไม่บังคับ — ช่วยให้แม่นยำขึ้น)
          </label>
          <input
            type="text"
            value={hint}
            onChange={(e) => setHint(e.target.value)}
            placeholder="เช่น เหรียญ ลพ.คูณ ปี 36 เนื้อทองแดง วัดบ้านไร่"
            className="w-full rounded-xl border border-[#E0D9CC] bg-[#FAF8F3] px-4 py-2.5 text-sm focus:border-[#C84B31] focus:bg-white focus:outline-none"
          />
        </div>

        {/* Quick demo chips */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-[#78716C]">ลองกดตัวอย่าง:</span>
          {[
            "พระสมเด็จ วัดระฆัง 2515",
            "หลวงปู่ทวด หลังเตารีด 2505",
            "ลพ.คูณ เจริญพรล่าง ปี 36 ทองแดง",
          ].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => setHint(sample)}
              className="rounded-full border border-[#E9E4DA] bg-white px-3 py-1 text-[#44403C] hover:border-[#C84B31] hover:text-[#C84B31] transition cursor-pointer"
            >
              {sample}
            </button>
          ))}
        </div>

        {error ? (
          <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-xs font-medium text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#C84B31] py-3 text-sm font-bold text-white shadow-sm hover:bg-[#A63B24] transition cursor-pointer disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              กำลังวิเคราะห์ด้วย AI...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              วิเคราะห์รุ่น & เช็กราคากลางฟรี
            </>
          )}
        </button>

        {/* Mandatory Guardrail Disclaimer */}
        <div className="flex items-start gap-2 rounded-xl bg-[#FAF8F3] border border-[#E9E4DA] p-3 text-xs text-[#57534E]">
          <ShieldAlert className="h-4 w-4 text-[#C84B31] shrink-0 mt-0.5" />
          <p>{amuletVerticalConfig.aiScanDisclaimer}</p>
        </div>
      </form>

      {/* AI Result Card */}
      {result ? (
        <div className="space-y-8">
          <div className="rounded-3xl border border-[#C84B31]/30 bg-white p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-800">
                <Sparkles className="h-3.5 w-3.5" />
                {result.mode === "live" ? "วิเคราะห์จริงด้วย Gemini 2.5 Flash" : "ผลลัพธ์โหมดสาธิต MVP"}
              </span>
              <Link
                href={`/amulet/${result.categoryEntitySlug}`}
                className="text-xs font-semibold text-[#C84B31] hover:underline"
              >
                หมวดที่ใกล้เคียง: {result.categoryNameTh} →
              </Link>
            </div>

            <div className="grid gap-6 md:grid-cols-[1.4fr_1fr]">
              <div className="space-y-3">
                <h2 className="text-xl font-bold text-[#1A1A1A]">{result.suggestedTitle}</h2>
                <p className="text-sm text-[#44403C] leading-relaxed">
                  {result.suggestedDescription}
                </p>
                <p className="text-xs text-[#78716C] italic">{result.confidenceNote}</p>
              </div>

              <div className="rounded-2xl border border-[#EFECE4] bg-[#FAF8F3] p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#C84B31]">
                    <TrendingUp className="h-4 w-4" />
                    ช่วงราคากลางเบื้องต้น
                  </div>
                  <div className="mt-1.5 text-2xl font-extrabold text-[#1A1A1A]">
                    {formatThb(result.estimatedPriceMin)} – {formatThb(result.estimatedPriceMax)}
                  </div>
                  <p className="mt-1 text-[11px] text-[#78716C]">
                    ขึ้นอยู่กับสภาพผิว ความคมชัด กล่องเดิม และบัตรรับรอง
                  </p>
                </div>

                {/* Conversion CTA -> Turn scanner straight into a seller! */}
                <Link
                  href={`/sell?title=${encodeURIComponent(result.suggestedTitle)}&entity=${encodeURIComponent(result.categoryEntitySlug)}&price=${result.estimatedPriceMin}`}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1A1A1A] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#333] transition"
                >
                  <Upload className="h-4 w-4" />
                  ลงปล่อยเช่าองค์นี้ฟรี (ข้อมูลกรอกให้แล้ว)
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>

          {matchedListings.length > 0 ? (
            <section>
              <h3 className="mb-4 text-lg font-bold text-[#1A1A1A]">
                {result.categoryNameTh}ที่กำลังเปิดเช่าอยู่บน SiamXO
              </h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                {matchedListings.map((item) => (
                  <ListingCard key={item.id} listing={item} seller={getSellerById(item.sellerId)} />
                ))}
              </div>
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
