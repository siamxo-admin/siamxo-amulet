"use client";

import { useEffect, useState } from "react";
import {
  Check,
  Crop,
  Loader2,
  Maximize2,
  RotateCcw,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { renderFramedPhoto, type FrameMode } from "@/lib/image-optimize";
import { removeImageBackgroundClient } from "@/lib/remove-bg";

const STUDIO_BACKGROUNDS = [
  { label: "ขาวคลีน", value: "#FFFFFF", ring: "border-[#DCDCD6]" },
  { label: "เทาสตูดิโอ", value: "#F1F1EE", ring: "border-[#DCDCD6]" },
  { label: "ดำกำมะหยี่", value: "#1E1E1C", ring: "border-[#3B3B37]" },
];

interface SellPhotoEditorModalProps {
  originalFile: File;
  isCover: boolean;
  onSave: (editedFile: File, note: string) => void;
  onReset: () => void;
  onClose: () => void;
}

export function SellPhotoEditorModal({
  originalFile,
  isCover,
  onSave,
  onReset,
  onClose,
}: SellPhotoEditorModalProps) {
  const [frameMode, setFrameMode] = useState<FrameMode>("contain");
  const [bgColor, setBgColor] = useState("#FFFFFF");
  const [cutoutBlob, setCutoutBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [removingBg, setRemovingBg] = useState(false);
  const [progressLabel, setProgressLabel] = useState("");
  const [progressPct, setProgressPct] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    let active = true;
    let currentUrl = "";
    const baseSource = cutoutBlob ?? originalFile;

    renderFramedPhoto(baseSource, frameMode, bgColor, 720)
      .then((file) => {
        if (!active) return;
        currentUrl = URL.createObjectURL(file);
        setPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return currentUrl;
        });
      })
      .catch(() => {});

    return () => {
      active = false;
      if (currentUrl) URL.revokeObjectURL(currentUrl);
    };
  }, [originalFile, cutoutBlob, frameMode, bgColor]);

  async function handleRemoveBg() {
    setRemovingBg(true);
    setError(null);
    setProgressLabel("กำลังเริ่มตัดพื้นหลัง...");
    setProgressPct(5);
    try {
      const blob = await removeImageBackgroundClient(originalFile, (label, pct) => {
        setProgressLabel(label);
        setProgressPct(pct);
      });
      setCutoutBlob(blob);
    } catch (err) {
      console.error("Background removal failed:", err);
      setError("ไม่สามารถตัดพื้นหลังในเบราว์เซอร์นี้ได้ — สามารถใช้การจัดกรอบ 1:1 แทนได้เลยครับ");
    } finally {
      setRemovingBg(false);
    }
  }

  async function handleApply() {
    setApplying(true);
    try {
      const baseSource = cutoutBlob ?? originalFile;
      const editedFile = await renderFramedPhoto(baseSource, frameMode, bgColor, 1600);
      const tags: string[] = [];
      if (cutoutBlob) tags.push("ตัดพื้นหลัง");
      if (frameMode === "contain") tags.push("จัดกรอบ 1:1");
      if (frameMode === "cover") tags.push("ครอป 1:1");
      onSave(editedFile, tags.join(" + ") || "แต่งภาพแล้ว");
    } finally {
      setApplying(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="สตูดิโอแต่งรูปสินค้า"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-white p-5 sm:p-6 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <Wand2 className="h-5 w-5 text-cerulean" />
              สตูดิโอจัดรูปสินค้า (Optional)
            </h2>
            <p className="mt-0.5 text-[13px] text-[#555550]">
              {isCover
                ? "เหมาะมากสำหรับรูปปก (รูปที่ 1) เพื่อให้หน้าฟีดดูสะอาดตาแบบร้านมืออาชีพ"
                : "แนะนำเก็บภาพด้านหลัง/ขอบตัด/บัตรรับรองแบบดิบ เพื่อให้ผู้ซื้อตรวจสอบรายละเอียดจริงได้"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิด"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F3F0] text-ink hover:bg-[#E5E5E0] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-5 sm:grid-cols-[280px_minmax(0,1fr)] items-start">
          {/* Live Preview */}
          <div className="space-y-2">
            <div className="relative overflow-hidden rounded-2xl bg-[#F2F2EF] aspect-square flex items-center justify-center shadow-inner">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="ตัวอย่างรูปที่แต่งแล้ว"
                  className="h-full w-full object-contain"
                />
              ) : (
                <Loader2 className="h-6 w-6 animate-spin text-cerulean" />
              )}
              {removingBg ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/85 px-4 text-center backdrop-blur-xs">
                  <Loader2 className="h-7 w-7 animate-spin text-cerulean" />
                  <p className="text-[12.5px] font-semibold text-ink">{progressLabel}</p>
                  <div className="h-1.5 w-full max-w-[180px] overflow-hidden rounded-full bg-[#E5E5E0]">
                    <div
                      className="h-full rounded-full bg-cerulean transition-all"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              ) : null}
            </div>
            <p className="text-center text-[11.5px] text-[#787872]">
              รันในเครื่องของคุณเอง · ไม่เสียค่า API · ไม่ทำลายรูปต้นฉบับ
            </p>
          </div>

          {/* Controls */}
          <div className="space-y-4">
            {/* Frame / Resize */}
            <div className="space-y-2">
              <div className="text-[13px] font-bold text-ink">1. การจัดกรอบภาพ</div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "contain", label: "เต็มกรอบ 1:1", icon: Maximize2 },
                    { id: "cover", label: "ครอป 1:1", icon: Crop },
                    { id: "original", label: "สัดส่วนเดิม", icon: RotateCcw },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = frameMode === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFrameMode(item.id)}
                      className={`flex flex-col items-center gap-1 rounded-xl px-2 py-2.5 text-[12px] font-semibold transition cursor-pointer ${
                        active
                          ? "bg-cerulean-soft text-cerulean ring-1 ring-cerulean/40"
                          : "bg-[#F5F5F3] text-[#4B4B47] hover:bg-[#ECECE8]"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11.5px] text-[#787872]">
                แนะนำ <strong>เต็มกรอบ 1:1</strong> สำหรับเหรียญทรงยาว เพื่อไม่ให้โดนตัดห่วงหรือฐานเหรียญ
              </p>
            </div>

            {/* Optional Background Removal */}
            <div className="space-y-2">
              <div className="text-[13px] font-bold text-ink">2. ตัดพื้นหลังสตูดิโอ (Optional)</div>
              <button
                type="button"
                onClick={handleRemoveBg}
                disabled={removingBg}
                className={`inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl text-[13.5px] font-semibold transition cursor-pointer disabled:opacity-60 ${
                  cutoutBlob
                    ? "bg-sage-soft text-sage-dark ring-1 ring-sage-line"
                    : "bg-cerulean text-white hover:bg-cerulean-dark"
                }`}
              >
                {removingBg ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : cutoutBlob ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {cutoutBlob ? "ตัดพื้นหลังเรียบร้อย (กดอีกครั้งเพื่อรันใหม่)" : "ตัดพื้นหลังอัตโนมัติ (ฟรี)"}
              </button>
              {error ? (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">
                  {error}
                </p>
              ) : null}
              <p className="text-[11.5px] text-[#787872]">
                * กรณีพระเลี่ยมพลาสติกใสหรือขอบบาง อาจกินขอบเล็กน้อย กรุณาดูภาพตัวอย่างก่อนกดใช้
              </p>
            </div>

            {/* Studio Background Color */}
            <div className="space-y-2">
              <div className="text-[13px] font-bold text-ink">3. สีพื้นหลัง</div>
              <div className="flex flex-wrap gap-2">
                {STUDIO_BACKGROUNDS.map((bg) => (
                  <button
                    key={bg.value}
                    type="button"
                    onClick={() => setBgColor(bg.value)}
                    className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[12.5px] font-medium transition cursor-pointer ${
                      bgColor === bg.value
                        ? "bg-ink text-white"
                        : "bg-[#F5F5F3] text-ink hover:bg-[#EAEAE6]"
                    }`}
                  >
                    <span
                      className={`h-3.5 w-3.5 rounded-full border ${bg.ring}`}
                      style={{ backgroundColor: bg.value }}
                    />
                    {bg.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-4">
          <button
            type="button"
            onClick={() => {
              setCutoutBlob(null);
              onReset();
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[13.5px] font-medium text-[#555550] hover:bg-[#F5F5F3] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            คืนภาพต้นฉบับ
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-full bg-[#F3F3F0] px-4 text-[13.5px] font-medium text-ink hover:bg-[#E7E7E2] cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              onClick={handleApply}
              disabled={applying || removingBg}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-brand px-5 text-[14px] font-semibold text-white hover:bg-brand-dark cursor-pointer disabled:opacity-60"
            >
              {applying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              ใช้รูปนี้
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
