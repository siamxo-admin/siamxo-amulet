"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Camera,
  CheckCircle2,
  Loader2,
  Plus,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import { amuletVerticalConfig } from "@/config/verticals/amulet";
import { consumeScanHandoff } from "@/lib/scan-handoff";
import { AdSlot } from "@/components/AdSlot";
import type { AiScanResult } from "@/types/collectible";

const MAX_PHOTOS = 4;
const PHOTO_LABELS = ["ด้านหน้า", "ด้านหลัง", "ขอบ/ใต้ฐาน", "กล่อง/บัตร"];

interface SellPhoto {
  id: string;
  file: File;
  previewUrl: string;
}

function matchMaterialOption(raw: string): string {
  const options =
    amuletVerticalConfig.attributes.find((a) => a.key === "material")?.options ?? [];
  const exact = options.find((o) => o.value === raw);
  if (exact) return exact.value;
  const lower = raw.toLowerCase();
  const fuzzy = options.find(
    (o) =>
      o.value !== "อื่นๆ" &&
      (lower.includes(o.value.replace("เนื้อ", "")) || lower.includes(o.value))
  );
  return fuzzy?.value ?? "อื่นๆ";
}

function matchCasingOption(raw: string): string {
  const options =
    amuletVerticalConfig.attributes.find((a) => a.key === "casing")?.options ?? [];
  const exact = options.find((o) => o.value === raw);
  if (exact) return exact.value;
  const lower = raw.toLowerCase();
  const fuzzy = options.find(
    (o) => lower.includes(o.value.toLowerCase()) || lower.includes(o.label.toLowerCase())
  );
  if (fuzzy) return fuzzy.value;
  if (lower.includes("ทองคำ") || lower.includes("ตลับทอง")) return "ตลับทอง";
  if (lower.includes("ทอง")) return "เลี่ยมทอง";
  if (lower.includes("เงิน")) return "เลี่ยมเงิน";
  if (lower.includes("กันน้ำ") || lower.includes("พลาสติก") || lower.includes("อะคริลิก")) {
    return "เลี่ยมกันน้ำ";
  }
  return "ไม่เลี่ยม";
}

function SellWizardInner() {
  const params = useSearchParams();
  const [photos, setPhotos] = useState<SellPhoto[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [prefilledNotice, setPrefilledNotice] = useState(false);
  const [aiFilled, setAiFilled] = useState(false);

  const [title, setTitle] = useState(params.get("title") ?? "");
  const [entitySlug, setEntitySlug] = useState(
    params.get("entity") ?? amuletVerticalConfig.entities[0].slug
  );
  const [temple, setTemple] = useState("");
  const [yearBe, setYearBe] = useState("");
  const [material, setMaterial] = useState("เนื้อผง");
  const [materialOther, setMaterialOther] = useState("");
  const [casing, setCasing] = useState("ไม่เลี่ยม");
  const [certIssuer, setCertIssuer] = useState("none");
  const [certIssuerOther, setCertIssuerOther] = useState("");
  const [guarantee, setGuarantee] = useState("รับประกันแท้ 30 วัน");
  const [guaranteeOther, setGuaranteeOther] = useState("");
  const [price, setPrice] = useState(params.get("price") ?? "");
  const [province, setProvince] = useState("กรุงเทพมหานคร");
  const [lineId, setLineId] = useState("");
  const [phone, setPhone] = useState("");
  const [description, setDescription] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmChecked, setConfirmChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveStep, setSaveStep] = useState(0);
  const [submitted, setSubmitted] = useState(false);

  function applyAiResult(data: AiScanResult) {
    if (data.suggestedTitle) setTitle(data.suggestedTitle);
    if (data.categoryEntitySlug) setEntitySlug(data.categoryEntitySlug);
    if (data.extractedAttributes.temple) setTemple(String(data.extractedAttributes.temple));
    if (data.extractedAttributes.yearBe) setYearBe(String(data.extractedAttributes.yearBe));
    if (data.extractedAttributes.material) {
      const rawMaterial = String(data.extractedAttributes.material).trim();
      const matched = matchMaterialOption(rawMaterial);
      setMaterial(matched);
      if (matched === "อื่นๆ" && rawMaterial && rawMaterial !== "อื่นๆ") {
        setMaterialOther(rawMaterial);
      } else {
        setMaterialOther("");
      }
    }
    if (data.extractedAttributes.casing) {
      setCasing(matchCasingOption(String(data.extractedAttributes.casing)));
    }

    const parts: string[] = [];
    if (data.suggestedDescription) parts.push(data.suggestedDescription);
    if (data.visibleCodes && data.visibleCodes.length > 0) {
      parts.push(`โค้ด/เลขรันที่มองเห็น: ${data.visibleCodes.join(", ")}`);
    }
    if (data.keyObservations && data.keyObservations.length > 0) {
      parts.push(`จุดสังเกตเบื้องต้น:\n- ${data.keyObservations.join("\n- ")}`);
    }
    if (parts.length > 0) setDescription(parts.join("\n\n"));
    setAiFilled(true);
  }

  function addFiles(fileList: FileList | File[] | null) {
    if (!fileList) return;
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;
    setPhotos((prev) => {
      const remaining = MAX_PHOTOS - prev.length;
      if (remaining <= 0) return prev;
      const added = incoming.slice(0, remaining).map((file, idx) => ({
        id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      }));
      return [...prev, ...added];
    });
  }

  function removePhoto(id: string) {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
  }

  // Hydrate ALL scanned photos & metadata passed from /scan!
  useEffect(() => {
    const handoff = consumeScanHandoff();
    if (!handoff) return;
    applyAiResult(handoff.result);
    if (handoff.files.length > 0) {
      addFiles(handoff.files);
    }
    setPrefilledNotice(true);
  }, []);

  // Support Ctrl+V pasting images directly
  useEffect(() => {
    function handlePaste(e: ClipboardEvent) {
      const items = e.clipboardData?.items;
      if (!items) return;
      const imageFiles: File[] = [];
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const f = item.getAsFile();
          if (f) imageFiles.push(f);
        }
      }
      if (imageFiles.length === 0) return;
      e.preventDefault();
      addFiles(imageFiles);
    }
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, []);

  async function runAiAutoFill() {
    setAiLoading(true);
    try {
      const formData = new FormData();
      for (const p of photos) {
        formData.append("images", p.file);
      }
      formData.append("hint", title || temple);
      const res = await fetch("/api/ai/scan", { method: "POST", body: formData });
      if (!res.ok) return;
      const data: AiScanResult = await res.json();
      applyAiResult(data);
    } finally {
      setAiLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setConfirmChecked(false);
    setConfirmOpen(true);
  }

  async function handleConfirmPublish() {
    if (!confirmChecked) return;
    setConfirmOpen(false);
    setSaving(true);
    setSaveStep(0);
    // Smooth minimum save duration (~3.2s) so save steps and sponsor slot render cleanly
    await new Promise((r) => setTimeout(r, 1100));
    setSaveStep(1);
    await new Promise((r) => setTimeout(r, 1100));
    setSaveStep(2);
    await new Promise((r) => setTimeout(r, 1000));
    setSaving(false);
    setSubmitted(true);
  }

  const materialOptions =
    amuletVerticalConfig.attributes.find((a) => a.key === "material")?.options ?? [];
  const casingOptions =
    amuletVerticalConfig.attributes.find((a) => a.key === "casing")?.options ?? [];
  const certOptions =
    amuletVerticalConfig.attributes.find((a) => a.key === "certificateIssuer")?.options ?? [];

  const selectedEntityName =
    amuletVerticalConfig.entities.find((e) => e.slug === entitySlug)?.nameTh ?? entitySlug;
  const resolvedMaterial =
    material === "อื่นๆ" ? materialOther.trim() || "อื่นๆ" : material;
  const resolvedCert =
    certIssuer === "none"
      ? "ไม่มีบัตรรับรอง"
      : certIssuer === "อื่นๆ"
      ? certIssuerOther.trim() || "สถาบันอื่น"
      : certOptions.find((o) => o.value === certIssuer)?.label ?? certIssuer;
  const resolvedGuarantee =
    guarantee === "อื่นๆ" ? guaranteeOther.trim() || "ตามข้อตกลงกับผู้ขาย" : guarantee;

  if (saving) {
    const steps = [
      "กำลังตรวจสอบรูปภาพและขนาดไฟล์...",
      "กำลังจัดเตรียมข้อมูลประกาศและแท็กค้นหา...",
      "กำลังบันทึกและเผยแพร่ประกาศ...",
    ];
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 space-y-5">
        <div className="rounded-xl border border-cerulean-line bg-white p-8 sm:p-10 text-center space-y-4">
          <Loader2 className="mx-auto h-9 w-9 animate-spin text-cerulean" />
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-ink">กำลังบันทึกประกาศของคุณ...</h1>
            <p className="text-[15px] text-cerulean font-medium">{steps[saveStep]}</p>
          </div>
          <div className="mx-auto max-w-xs space-y-1.5 pt-2 text-left text-[13px]">
            {steps.map((label, idx) => (
              <div
                key={label}
                className={`flex items-center gap-2 ${
                  idx < saveStep
                    ? "text-sage-dark font-medium"
                    : idx === saveStep
                    ? "text-ink font-semibold"
                    : "text-[#9A9A92]"
                }`}
              >
                <CheckCircle2
                  className={`h-4 w-4 shrink-0 ${
                    idx < saveStep
                      ? "text-sage-dark"
                      : idx === saveStep
                      ? "text-cerulean"
                      : "text-[#D4D4CC]"
                  }`}
                />
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>
        {/* Policy-safe non-blocking sponsor / AdSense slot during save */}
        <AdSlot label="ผู้สนับสนุน" />
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 space-y-6">
        <div className="rounded-xl border border-sage-line bg-white p-8 text-center space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-sage-soft border border-sage-line text-sage-dark">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h1 className="text-2xl font-bold text-ink">
            เตรียมประกาศเสร็จเรียบร้อย! (MVP Preview)
          </h1>
          <div className="mx-auto max-w-md rounded-lg bg-[#FAFAFA] border border-[#E5E5E0] p-4 text-left text-[14px] text-[#3B3B37] space-y-1.5">
            <p><strong>หัวข้อ:</strong> {title}</p>
            <p><strong>หมวด:</strong> {selectedEntityName} {yearBe ? `· ปี ${yearBe}` : ""}</p>
            <p><strong>เนื้อพระ:</strong> {resolvedMaterial} · <strong>การรับประกัน:</strong> {resolvedGuarantee}</p>
            <p><strong>ราคาเช่า:</strong> ฿{Number(price || 0).toLocaleString("th-TH")} ({photos.length} รูป)</p>
          </div>
          <p className="text-[13px] text-[#555550] leading-relaxed">
            พร้อมเชื่อมต่อการบันทึกลง Supabase + อัปโหลดเข้า <code>siamxo-media</code> ครับ
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="h-10 rounded-lg border border-ink px-5 text-sm font-semibold text-ink hover:bg-[#F7F7F5] transition cursor-pointer"
            >
              แก้ไข / ลงเพิ่มอีกองค์
            </button>
            <Link
              href="/amulet"
              className="inline-flex h-10 items-center rounded-lg bg-[#D4472C] px-5 text-sm font-semibold text-white hover:bg-[#B63920] transition"
            >
              กลับไปหน้าตลาดพระ
            </Link>
          </div>
        </div>
        {/* Persistent AdSense / Sponsor slot after save */}
        <AdSlot label="ผู้สนับสนุน" />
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
          ลงฟรีไม่มีค่าธรรมเนียม · อัปโหลดได้สูงสุด 4 รูป (กด <strong>Ctrl+V</strong> วางรูปได้) ให้ AI กรอกข้อมูลอัตโนมัติ
        </p>
      </div>

      {prefilledNotice ? (
        <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/80 px-4 py-3 text-[14px] leading-relaxed text-amber-950">
          <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
          <span>
            ดึงข้อมูล{photos.length > 0 ? `และรูปภาพทั้ง ${photos.length} รูป` : ""}จากหน้าสแกนมาให้ครบแล้ว —{" "}
            <strong>กรุณาตรวจสอบชื่อรุ่นและปี พ.ศ. อีกครั้งก่อนเผยแพร่</strong> (ข้อมูลจาก AI อาจคลาดเคลื่อนได้ โดยเฉพาะเลขไทยตามขอบเหรียญ)
          </span>
        </div>
      ) : null}

      <form
        onSubmit={handleSubmit}
        className="grid gap-6 lg:grid-cols-[440px_minmax(0,1fr)] lg:items-start"
      >
        {/* LEFT COLUMN: Multi-photo upload + AI Auto-Fill */}
        <div className="lg:sticky lg:top-28 lg:self-start rounded-xl border border-[#E5E5E0] bg-white p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <label className="text-[15px] font-bold text-[#141413]">
              1. รูปถ่ายพระจริง ({photos.length}/{MAX_PHOTOS})
            </label>
          </div>

          {photos.length === 0 ? (
            <label className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#C8C8C0] bg-[#FAFAFA] px-4 py-8 text-center cursor-pointer hover:border-[#141413] transition">
              <Camera className="h-8 w-8 text-[#D4472C] mb-2" />
              <span className="text-[15px] font-semibold text-[#141413]">
                เลือกรูปถ่ายพระจริง (สูงสุด {MAX_PHOTOS} รูป)
              </span>
              <span className="mt-1 text-[13px] text-[#555550]">
                หรือกด <strong>Ctrl+V</strong> วางรูปจาก Clipboard ได้เลย
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  addFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
          ) : (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                {photos.map((photo, idx) => (
                  <div
                    key={photo.id}
                    className="relative overflow-hidden rounded-lg border border-[#E5E5E0] bg-[#FAFAFA] h-36"
                  >
                    <img
                      src={photo.previewUrl}
                      alt={photo.file.name}
                      className="h-full w-full object-contain p-1"
                    />
                    <span className="absolute bottom-1.5 left-1.5 rounded bg-black/65 px-2 py-0.5 text-[11px] font-medium text-white">
                      {PHOTO_LABELS[idx] ?? `รูป ${idx + 1}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => removePhoto(photo.id)}
                      aria-label="ลบรูป"
                      className="absolute right-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/95 border border-[#E5E5E0] text-[#444440] hover:text-red-600 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              {photos.length < MAX_PHOTOS ? (
                <label className="flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#C8C8C0] bg-[#FAFAFA] text-[13.5px] font-medium text-[#4B4B47] hover:border-[#141413] cursor-pointer">
                  <Plus className="h-4 w-4" />
                  <span>เพิ่มรูป{PHOTO_LABELS[photos.length] ? ` (${PHOTO_LABELS[photos.length]})` : ""}</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      addFiles(e.target.files);
                      e.target.value = "";
                    }}
                  />
                </label>
              ) : null}
            </div>
          )}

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
          <div className="space-y-4">
            <h2 className="text-[16px] font-bold text-[#141413]">2. ตรวจสอบข้อมูลและตั้งราคา</h2>

            <div>
              <label className="mb-1 block text-[13.5px] font-semibold text-[#2E2E2B]">หัวข้อประกาศ *</label>
              <input
                required
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="เช่น เหรียญหลวงพ่อคูณ รุ่นเจริญพรล่าง เนื้อทองแดง ปี 2536"
                className="h-10 w-full rounded-lg border border-[#DCDCD6] px-3.5 text-[15px] focus:border-[#141413] focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[13.5px] font-semibold text-[#2E2E2B]">
                  {amuletVerticalConfig.entityLabel} *
                </label>
                <select
                  value={entitySlug}
                  onChange={(e) => setEntitySlug(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#DCDCD6] bg-white px-3 text-[15px] focus:border-[#141413] focus:outline-none"
                >
                  {amuletVerticalConfig.entities.map((e) => (
                    <option key={e.slug} value={e.slug}>
                      {e.nameTh}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[13.5px] font-semibold text-[#2E2E2B]">ราคาเช่า (บาท) *</label>
                <input
                  required
                  type="number"
                  min={0}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="เช่น 8900"
                  className="h-10 w-full rounded-lg border border-[#DCDCD6] px-3.5 text-[15px] focus:border-[#141413] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[13.5px] font-semibold text-[#2E2E2B]">วัด / สำนัก</label>
                <input
                  type="text"
                  value={temple}
                  onChange={(e) => setTemple(e.target.value)}
                  placeholder="เช่น วัดบ้านไร่"
                  className="h-10 w-full rounded-lg border border-[#DCDCD6] px-3 text-[14.5px] focus:border-[#141413] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[13.5px] font-semibold text-[#2E2E2B]">ปี พ.ศ.</label>
                <input
                  type="number"
                  value={yearBe}
                  onChange={(e) => setYearBe(e.target.value)}
                  placeholder="เช่น 2555"
                  className="h-10 w-full rounded-lg border border-[#DCDCD6] px-3 text-[14.5px] focus:border-[#141413] focus:outline-none"
                />
                {aiFilled ? (
                  <p className="mt-1 text-[12px] text-amber-800">
                    * กรุณาตรวจสอบปี พ.ศ. กับองค์จริงอีกครั้ง
                  </p>
                ) : null}
              </div>
              <div>
                <label className="mb-1 block text-[13.5px] font-semibold text-[#2E2E2B]">เนื้อพระ</label>
                <select
                  value={material}
                  onChange={(e) => setMaterial(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#DCDCD6] bg-white px-3 text-[14.5px]"
                >
                  {materialOptions.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
                {material === "อื่นๆ" ? (
                  <input
                    required
                    type="text"
                    value={materialOther}
                    onChange={(e) => setMaterialOther(e.target.value)}
                    placeholder="ระบุเนื้อพระ เช่น เนื้อโลหะลงยา"
                    className="mt-2 h-9 w-full rounded-lg border border-cerulean/50 bg-cerulean-soft/40 px-3 text-[13.5px] text-ink focus:border-cerulean focus:bg-white focus:outline-none"
                  />
                ) : null}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[13.5px] font-semibold text-[#2E2E2B]">กรอบ / เลี่ยม</label>
                <select
                  value={casing}
                  onChange={(e) => setCasing(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#DCDCD6] bg-white px-3 text-[14.5px]"
                >
                  {casingOptions.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[13.5px] font-semibold text-[#2E2E2B]">บัตรรับรอง</label>
                <select
                  value={certIssuer}
                  onChange={(e) => setCertIssuer(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#DCDCD6] bg-white px-3 text-[14.5px]"
                >
                  {certOptions.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
                {certIssuer === "อื่นๆ" ? (
                  <input
                    required
                    type="text"
                    value={certIssuerOther}
                    onChange={(e) => setCertIssuerOther(e.target.value)}
                    placeholder="ระบุชื่อสถาบันออกบัตร"
                    className="mt-2 h-9 w-full rounded-lg border border-cerulean/50 bg-cerulean-soft/40 px-3 text-[13.5px] text-ink focus:border-cerulean focus:bg-white focus:outline-none"
                  />
                ) : null}
              </div>
              <div>
                <label className="mb-1 block text-[13.5px] font-semibold text-[#2E2E2B]">การรับประกัน</label>
                <select
                  value={guarantee}
                  onChange={(e) => setGuarantee(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#DCDCD6] bg-white px-3 text-[14.5px]"
                >
                  <option value="รับประกันแท้ตลอดชีพ">รับประกันแท้ตลอดชีพ</option>
                  <option value="รับประกันแท้ 30 วัน">รับประกันแท้ 30 วัน</option>
                  <option value="พิจารณาตามรูป">พิจารณาตามรูป</option>
                  <option value="อื่นๆ">อื่นๆ (ระบุเอง)</option>
                </select>
                {guarantee === "อื่นๆ" ? (
                  <input
                    required
                    type="text"
                    value={guaranteeOther}
                    onChange={(e) => setGuaranteeOther(e.target.value)}
                    placeholder="เช่น ประกันแท้ 7 วัน หัก 20%"
                    className="mt-2 h-9 w-full rounded-lg border border-cerulean/50 bg-cerulean-soft/40 px-3 text-[13.5px] text-ink focus:border-cerulean focus:bg-white focus:outline-none"
                  />
                ) : null}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[13.5px] font-semibold text-[#2E2E2B]">คำบรรยาย</label>
              <textarea
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="สภาพองค์พระ จุดสังเกต โค้ด/เลขรัน กล่องเดิม เงื่อนไขนัดรับหรือส่งพัสดุ..."
                className="w-full rounded-lg border border-[#DCDCD6] px-3.5 py-2.5 text-[15px] leading-relaxed focus:border-[#141413] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-4 border-t border-[#EFEFEA] pt-5">
            <h2 className="text-[16px] font-bold text-[#141413]">3. ช่องทางติดต่อ (กดโทร / แอด LINE 1-Click)</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[13.5px] font-semibold text-[#2E2E2B]">เบอร์โทรศัพท์ *</label>
                <input
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="08xxxxxxxx"
                  className="h-10 w-full rounded-lg border border-[#DCDCD6] px-3 text-[14.5px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[13.5px] font-semibold text-[#2E2E2B]">LINE ID</label>
                <input
                  type="text"
                  value={lineId}
                  onChange={(e) => setLineId(e.target.value)}
                  placeholder="เช่น @shopname"
                  className="h-10 w-full rounded-lg border border-[#DCDCD6] px-3 text-[14.5px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[13.5px] font-semibold text-[#2E2E2B]">จังหวัด</label>
                <select
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#DCDCD6] bg-white px-3 text-[14.5px]"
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

          <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/80 px-4 py-3 text-[13.5px] leading-relaxed text-amber-950">
            <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
            <p>
              <strong>ความรับผิดชอบของผู้ขาย:</strong> รายละเอียดความถูกต้องของข้อมูลทั้งหมด (ชื่อรุ่น วัด ปี พ.ศ. เนื้อพระ รูปภาพ บัตรรับรอง เงื่อนไขการรับประกัน และราคา) เป็นความรับผิดชอบของผู้ขายแต่เพียงผู้เดียว — SiamXO เป็นเพียงพื้นที่ลงประกาศ ไม่ใช่ผู้ตรวจสอบหรือรับรองพระแท้
            </p>
          </div>

          <button
            type="submit"
            className="h-11 w-full rounded-lg bg-[#D4472C] text-[15.5px] font-semibold text-white hover:bg-[#B63920] transition cursor-pointer"
          >
            เผยแพร่ประกาศฟรี
          </button>
        </div>
      </form>

      {/* Final Confirmation Modal */}
      {confirmOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-publish-title"
        >
          <div className="w-full max-w-lg rounded-xl border border-[#E5E5E0] bg-white p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="confirm-publish-title" className="text-lg font-bold text-ink">
                  ยืนยันความถูกต้องก่อนเผยแพร่ประกาศ
                </h2>
                <p className="mt-0.5 text-[13.5px] text-[#555550]">
                  กรุณาตรวจสอบรายละเอียดสำคัญด้านล่างอีกครั้งครับ
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                aria-label="ปิด"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#666662] hover:bg-[#F7F7F5] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <dl className="rounded-lg border border-cerulean-line bg-cerulean-soft/45 p-4 space-y-2 text-[14px]">
              <div className="flex justify-between gap-3">
                <dt className="text-[#555550] shrink-0">หัวข้อประกาศ</dt>
                <dd className="font-semibold text-ink text-right">{title || "-"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#555550] shrink-0">หมวด / วัด</dt>
                <dd className="font-medium text-ink text-right">
                  {selectedEntityName}
                  {temple ? ` · ${temple}` : ""}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#555550] shrink-0">ปี พ.ศ.</dt>
                <dd className="font-semibold tabular-nums text-ink text-right">
                  {yearBe || "ไม่ระบุ"}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#555550] shrink-0">เนื้อพระ / กรอบ</dt>
                <dd className="font-medium text-ink text-right">
                  {resolvedMaterial} · {casing}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#555550] shrink-0">บัตรรับรอง / รับประกัน</dt>
                <dd className="font-medium text-ink text-right">
                  {resolvedCert} · {resolvedGuarantee}
                </dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-cerulean-line/80 pt-2">
                <dt className="text-[#555550] shrink-0">ราคาเช่า ({photos.length} รูป)</dt>
                <dd className="text-[16px] font-bold tabular-nums text-[#D4472C] text-right">
                  ฿{Number(price || 0).toLocaleString("th-TH")}
                </dd>
              </div>
            </dl>

            <label className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-[13.5px] leading-relaxed text-amber-950 cursor-pointer">
              <input
                type="checkbox"
                checked={confirmChecked}
                onChange={(e) => setConfirmChecked(e.target.checked)}
                className="mt-1 h-4 w-4 shrink-0 rounded accent-[#D4472C]"
              />
              <span>
                ข้าพเจ้ายืนยันว่ารายละเอียด รูปภาพ ปี พ.ศ. และเงื่อนไขการรับประกันทั้งหมดถูกต้องตรงตามองค์จริง และรับผิดชอบต่อความถูกต้องของประกาศนี้แต่เพียงผู้เดียว
              </span>
            </label>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="h-10 rounded-lg border border-[#DCDCD6] bg-white px-4 text-[14px] font-medium text-ink hover:bg-[#F7F7F5] transition cursor-pointer"
              >
                กลับไปแก้ไข
              </button>
              <button
                type="button"
                onClick={handleConfirmPublish}
                disabled={!confirmChecked}
                className="h-10 rounded-lg bg-[#D4472C] px-5 text-[14.5px] font-semibold text-white hover:bg-[#B63920] transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                ยืนยันและเผยแพร่ประกาศ
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function SellPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm text-[#666662]">กำลังโหลด...</div>}>
      <SellWizardInner />
    </Suspense>
  );
}
