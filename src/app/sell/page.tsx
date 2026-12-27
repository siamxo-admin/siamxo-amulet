"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Camera, CheckCircle2, Loader2, ShieldAlert, Sparkles } from "lucide-react";
import { amuletVerticalConfig } from "@/config/verticals/amulet";
import type { AiScanResult } from "@/types/collectible";

function SellWizardInner() {
  const params = useSearchParams();
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const [title, setTitle] = useState(params.get("title") ?? "");
  const [entitySlug, setEntitySlug] = useState(
    params.get("entity") ?? amuletVerticalConfig.entities[0].slug
  );
  const [temple, setTemple] = useState("");
  const [yearBe, setYearBe] = useState("");
  const [material, setMaterial] = useState("เนื้อผง");
  const [casing, setCasing] = useState("ไม่เลี่ยม");
  const [certIssuer, setCertIssuer] = useState("none");
  const [guarantee, setGuarantee] = useState("รับประกันแท้ 30 วัน");
  const [price, setPrice] = useState(params.get("price") ?? "");
  const [province, setProvince] = useState("กรุงเทพมหานคร");
  const [lineId, setLineId] = useState("");
  const [phone, setPhone] = useState("");
  const [description, setDescription] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function onSelectFile(file: File | null) {
    setImageFile(file);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(file ? URL.createObjectURL(file) : null);
  }

  useEffect(() => {
    function handlePaste(e: ClipboardEvent) {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            onSelectFile(file);
            break;
          }
        }
      }
    }
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewUrl]);

  async function runAiAutoFill() {
    setAiLoading(true);
    try {
      const formData = new FormData();
      if (imageFile) formData.append("image", imageFile);
      formData.append("hint", title || temple);
      const res = await fetch("/api/ai/scan", { method: "POST", body: formData });
      if (!res.ok) return;
      const data: AiScanResult = await res.json();
      setTitle(data.suggestedTitle);
      setEntitySlug(data.categoryEntitySlug);
      setDescription(data.suggestedDescription);
      if (data.extractedAttributes.temple) setTemple(String(data.extractedAttributes.temple));
      if (data.extractedAttributes.yearBe) setYearBe(String(data.extractedAttributes.yearBe));
      if (data.extractedAttributes.material) setMaterial(String(data.extractedAttributes.material));
      if (data.extractedAttributes.casing) setCasing(String(data.extractedAttributes.casing));
    } finally {
      setAiLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
  }

  const materialOptions =
    amuletVerticalConfig.attributes.find((a) => a.key === "material")?.options ?? [];
  const casingOptions =
    amuletVerticalConfig.attributes.find((a) => a.key === "casing")?.options ?? [];
  const certOptions =
    amuletVerticalConfig.attributes.find((a) => a.key === "certificateIssuer")?.options ?? [];

  if (submitted) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-5">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <h1 className="text-2xl font-extrabold text-[#1A1A1A]">
          เตรียมประกาศเสร็จเรียบร้อย! (MVP Preview)
        </h1>
        <p className="text-sm text-[#57534E] leading-relaxed">
          ข้อมูล <strong>{title}</strong> ราคา <strong>฿{Number(price || 0).toLocaleString("th-TH")}</strong>{" "}
          พร้อมส่งเข้าฐานข้อมูล Supabase + Cloudflare R2 ทันทีที่เชื่อมต่อ `.env.local` ครับ
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => setSubmitted(false)}
            className="rounded-full border border-[#1A1A1A] px-5 py-2.5 text-sm font-semibold text-[#1A1A1A]"
          >
            แก้ไข / ลงเพิ่มอีกองค์
          </button>
          <Link
            href="/amulet"
            className="rounded-full bg-[#C84B31] px-5 py-2.5 text-sm font-semibold text-white"
          >
            กลับไปหน้าตลาดพระ
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-4 pb-12 sm:px-6 sm:pt-5 space-y-5">
      <div className="border-b border-[#E5E5E0] pb-4">
        <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#141413]">
          ลงประกาศขายพระเครื่อง
        </h1>
        <p className="mt-1 text-[15px] text-[#4B4B47]">
          ลงฟรีไม่มีค่าธรรมเนียม · อัปโหลดรูปแล้วให้ AI ช่วยกรอกรายละเอียดก่อนยืนยันตัวตนได้ทันที
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid gap-6 lg:grid-cols-[440px_minmax(0,1fr)] lg:items-start"
      >
        {/* LEFT COLUMN: Photo upload + AI Auto-Fill */}
        <div className="lg:sticky lg:top-28 lg:self-start rounded-xl border border-[#E5E5E0] bg-white p-5 space-y-3.5">
          <label className="block text-[15px] font-bold text-[#141413]">
            1. อัปโหลดรูปพระ (หน้า – หลัง – ขอบข้าง)
          </label>
          <label className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#C8C8C0] bg-[#FAFAFA] px-4 py-8 text-center cursor-pointer hover:border-[#141413] transition">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="พรีวิวรูปพระ"
                className="max-h-60 rounded-lg object-contain mb-2.5"
              />
            ) : (
              <Camera className="h-8 w-8 text-[#D4472C] mb-2" />
            )}
            <span className="text-[15px] font-semibold text-[#141413]">
              {imageFile ? imageFile.name : "เลือกรูปถ่ายพระจริง (หรือกด Ctrl+V วางรูป)"}
            </span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => onSelectFile(e.target.files?.[0] ?? null)}
            />
          </label>

          <button
            type="button"
            onClick={runAiAutoFill}
            disabled={aiLoading}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#DCDCD6] bg-[#FAFAFA] text-[14.5px] font-semibold text-[#141413] hover:bg-[#F2F2EE] transition cursor-pointer disabled:opacity-60"
          >
            {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-[#D4472C]" />}
            ให้ AI ช่วยกรอกชื่อ หมวดหมู่ และคำบรรยายอัตโนมัติ
          </button>

          <div className="flex items-start gap-2 rounded-lg bg-[#FAFAFA] border border-[#E5E5E0] p-3 text-[13px] text-[#4B4B47] leading-relaxed">
            <ShieldAlert className="h-4 w-4 text-[#D4472C] shrink-0 mt-0.5" />
            <p>
              ห้ามลงรูปพระของผู้อื่นโดยไม่ได้รับอนุญาต ระบบมี AI ตรวจจับรูปซ้ำ (pHash) และแจ้งเตือนความเสี่ยงอัตโนมัติ
            </p>
          </div>
        </div>

        {/* RIGHT COLUMN: Listing Details + Contact + Submit */}
        <div className="min-w-0 rounded-xl border border-[#E5E5E0] bg-white p-5 sm:p-6 space-y-6">
          {/* Step 2: Core listing fields */}
          <div className="space-y-4">
            <h2 className="text-[16px] font-bold text-[#141413]">2. ตรวจสอบข้อมูลและตั้งราคา</h2>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#44403C]">หัวข้อประกาศ *</label>
            <input
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="เช่น เหรียญหลวงพ่อคูณ รุ่นเจริญพรล่าง เนื้อทองแดง ปี 2536"
              className="w-full rounded-xl border border-[#E0D9CC] px-3.5 py-2.5 text-sm focus:border-[#C84B31] focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#44403C]">
                {amuletVerticalConfig.entityLabel} *
              </label>
              <select
                value={entitySlug}
                onChange={(e) => setEntitySlug(e.target.value)}
                className="w-full rounded-xl border border-[#E0D9CC] bg-white px-3 py-2.5 text-sm focus:border-[#C84B31] focus:outline-none"
              >
                {amuletVerticalConfig.entities.map((e) => (
                  <option key={e.slug} value={e.slug}>
                    {e.nameTh}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#44403C]">ราคาเช่า (บาท) *</label>
              <input
                required
                type="number"
                min={0}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="เช่น 8900"
                className="w-full rounded-xl border border-[#E0D9CC] px-3.5 py-2.5 text-sm focus:border-[#C84B31] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#44403C]">วัด / สำนัก</label>
              <input
                type="text"
                value={temple}
                onChange={(e) => setTemple(e.target.value)}
                placeholder="เช่น วัดบ้านไร่"
                className="w-full rounded-xl border border-[#E0D9CC] px-3 py-2 text-sm focus:border-[#C84B31] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#44403C]">ปี พ.ศ.</label>
              <input
                type="number"
                value={yearBe}
                onChange={(e) => setYearBe(e.target.value)}
                placeholder="เช่น 2536"
                className="w-full rounded-xl border border-[#E0D9CC] px-3 py-2 text-sm focus:border-[#C84B31] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#44403C]">เนื้อพระ</label>
              <select
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                className="w-full rounded-xl border border-[#E0D9CC] bg-white px-3 py-2 text-sm"
              >
                {materialOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#44403C]">กรอบ / เลี่ยม</label>
              <select
                value={casing}
                onChange={(e) => setCasing(e.target.value)}
                className="w-full rounded-xl border border-[#E0D9CC] bg-white px-3 py-2 text-sm"
              >
                {casingOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#44403C]">บัตรรับรอง</label>
              <select
                value={certIssuer}
                onChange={(e) => setCertIssuer(e.target.value)}
                className="w-full rounded-xl border border-[#E0D9CC] bg-white px-3 py-2 text-sm"
              >
                {certOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#44403C]">การรับประกัน</label>
              <select
                value={guarantee}
                onChange={(e) => setGuarantee(e.target.value)}
                className="w-full rounded-xl border border-[#E0D9CC] bg-white px-3 py-2 text-sm"
              >
                <option value="รับประกันแท้ตลอดชีพ">รับประกันแท้ตลอดชีพ</option>
                <option value="รับประกันแท้ 30 วัน">รับประกันแท้ 30 วัน</option>
                <option value="พิจารณาตามรูป">พิจารณาตามรูป</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#44403C]">คำบรรยาย</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="สภาพองค์พระ จุดสังเกต กล่องเดิม เงื่อนไขนัดรับหรือส่งพัสดุ..."
              className="w-full rounded-xl border border-[#E0D9CC] px-3.5 py-2.5 text-sm focus:border-[#C84B31] focus:outline-none"
            />
          </div>
        </div>

        {/* Step 3: Contact */}
        <div className="space-y-4 border-t border-[#F1EDE4] pt-5">
          <h2 className="text-sm font-bold text-[#1A1A1A]">3. ช่องทางติดต่อ (กดโทร / แอด LINE 1-Click)</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#44403C]">เบอร์โทรศัพท์ *</label>
              <input
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="08xxxxxxxx"
                className="w-full rounded-xl border border-[#E0D9CC] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#44403C]">LINE ID</label>
              <input
                type="text"
                value={lineId}
                onChange={(e) => setLineId(e.target.value)}
                placeholder="เช่น @shopname"
                className="w-full rounded-xl border border-[#E0D9CC] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#44403C]">จังหวัด</label>
              <select
                value={province}
                onChange={(e) => setProvince(e.target.value)}
                className="w-full rounded-xl border border-[#E0D9CC] bg-white px-3 py-2 text-sm"
              >
                {amuletVerticalConfig.provinces.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="h-11 w-full rounded-lg bg-[#D4472C] text-[15.5px] font-semibold text-white hover:bg-[#B63920] transition cursor-pointer"
        >
          เผยแพร่ประกาศฟรี
        </button>
        </div>
      </form>
    </div>
  );
}

export default function SellPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm text-[#78716C]">กำลังโหลด...</div>}>
      <SellWizardInner />
    </Suspense>
  );
}
