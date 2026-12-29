"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Bell,
  Camera,
  CheckCircle2,
  Loader2,
  Plus,
  ShieldAlert,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { amuletVerticalConfig } from "@/config/verticals/amulet";
import type { AiScanResult, Listing, Seller } from "@/types/collectible";
import type { AiScanQuotaInfo } from "@/lib/ai-scan-rate-limit";
import { ListingCard } from "@/components/ListingCard";
import { AdSlot } from "@/components/AdSlot";
import { saveScanHandoff } from "@/lib/scan-handoff";
import { compressImageForAiScan } from "@/lib/image-optimize";

const MAX_PHOTOS = 4;
const PHOTO_LABELS = ["ด้านหน้า", "ด้านหลัง", "ขอบ/ใต้ฐาน", "กล่อง/บัตร"];

interface SelectedPhoto {
  id: string;
  file: File;
  previewUrl: string;
}

export default function AiScanPage() {
  const router = useRouter();
  const [photos, setPhotos] = useState<SelectedPhoto[]>([]);
  const [hint, setHint] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiScanResult | null>(null);
  const [alertContact, setAlertContact] = useState("");
  const [alertSaved, setAlertSaved] = useState(false);
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);
  const [liveListings, setLiveListings] = useState<Listing[]>([]);
  const [liveSellers, setLiveSellers] = useState<Seller[]>([]);
  const [quota, setQuota] = useState<AiScanQuotaInfo | null>(null);
  const [rateLimitReached, setRateLimitReached] = useState(false);

  useEffect(() => {
    fetch("/api/listings")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.listings) setLiveListings(data.listings);
        if (data?.sellers) setLiveSellers(data.sellers);
      })
      .catch(() => {});
    fetch("/api/ai/scan")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.quota) setQuota(data.quota);
      })
      .catch(() => {});
  }, []);

  function addFiles(fileList: FileList | File[] | null) {
    if (!fileList) return;
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;
    setError(null);
    setResult(null);
    setAlertSaved(false);
    setPhotos((prev) => {
      const remaining = MAX_PHOTOS - prev.length;
      if (remaining <= 0) {
        setError(`อัปโหลดได้สูงสุด ${MAX_PHOTOS} รูป`);
        return prev;
      }
      const added = incoming.slice(0, remaining).map((file, idx) => ({
        id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      }));
      return [...prev, ...added];
    });
  }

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
      setPasteNotice(`วางรูปจาก Clipboard แล้ว (${imageFiles.length} รูป)`);
      setTimeout(() => setPasteNotice(null), 2500);
    }

    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, []);

  function removePhoto(id: string) {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
    setResult(null);
  }

  async function handleScan(e: React.FormEvent) {
    e.preventDefault();
    if (photos.length === 0 && !hint.trim()) {
      setError("กรุณาอัปโหลดรูปพระอย่างน้อย 1 รูป หรือพิมพ์คำใบ้สั้นๆ");
      return;
    }

    setLoading(true);
    setError(null);
    setAlertSaved(false);
    try {
      const formData = new FormData();
      const compressedFiles = await Promise.all(
        photos.slice(0, MAX_PHOTOS).map((p) => compressImageForAiScan(p.file))
      );
      for (const file of compressedFiles) {
        formData.append("images", file);
      }
      formData.append("hint", hint);

      const res = await fetch("/api/ai/scan", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => null);
      if (data?.quota) setQuota(data.quota);
      if (!res.ok) {
        setRateLimitReached(res.status === 429);
        if (res.status === 413) {
          setError("ขนาดรูปภาพรวมกันใหญ่เกินไป กรุณาลองส่งทีละ 1–2 รูปครับ");
        } else {
          setError(data?.error || `วิเคราะห์ไม่สำเร็จ (รหัส ${res.status})`);
        }
        return;
      }
      setRateLimitReached(false);
      setResult(data);
    } catch {
      setError("เชื่อมต่อระบบ AI ไม่ได้ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setLoading(false);
    }
  }

  function handleSendToSell() {
    if (!result) return;
    saveScanHandoff({
      result,
      files: photos.map((p) => p.file),
    });
    router.push("/sell?from=scan");
  }

  // Section 2: Match strictly by monkName/title keywords first, NOT broad unrelated categories!
  const comparableListings = result
    ? liveListings.filter((l) => {
        if (l.status !== "active") return false;
        const monkToken = (result.monkName ?? "")
          .replace(/(ปัญญาวุโธ|ปริสุทโธ|ฐิตสีโล|ปาสาทิโก|สิริจันโท)/g, "")
          .trim()
          .split(/\s+/)[0];
        if (monkToken && monkToken.length >= 4) {
          return (
            l.title.includes(monkToken) ||
            l.description.includes(monkToken) ||
            l.tags.some((t) => t.includes(monkToken))
          );
        }
        return l.entitySlug === result.categoryEntitySlug;
      }).slice(0, 3)
    : [];

  const sellerLookup = (sellerId: string): Seller =>
    liveSellers.find((s) => s.id === sellerId) ??
    liveSellers[0] ?? {
      id: sellerId,
      shopSlug: "siamxo",
      displayName: "ร้านค้า SiamXO",
      province: "กรุงเทพมหานคร",
      kycVerified: false,
      joinedDate: "",
      ratingAvg: 0,
      reviewCount: 0,
      completedSales: 0,
      responseRate: "",
      phone: "",
      lineId: "",
      bio: "",
      avatarColor: "#077187",
    };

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
    <div className="mx-auto max-w-[1320px] px-4 pt-4 pb-12 sm:px-6 space-y-4">
      {/* Compact White Header Card */}
      <div className="card-float px-5 py-3.5 sm:px-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink">
            สแกนรูปพระเครื่องด้วย AI (ฟรี)
          </h1>
          <p className="text-[13.5px] sm:text-[14px] text-[#555550]">
            อัปโหลดรูปเพื่อดูข้อมูลรุ่น วัด ปี เนื้อ และจุดสังเกตเบื้องต้น
          </p>
        </div>
        {quota ? (
          <div className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#E5E5E0] bg-[#F8F8F6] px-3.5 py-1.5 text-[12.5px] font-medium text-[#4B4B47]">
            <Sparkles className="h-3.5 w-3.5 text-cerulean shrink-0" />
            {quota.limit === null ? (
              <span>สิทธิ์สแกนวันนี้: <strong className="text-ink">ไม่จำกัด</strong></span>
            ) : (
              <span>
                สแกนเหลือวันนี้{" "}
                <strong className={quota.remaining === 0 ? "text-red-600" : "text-ink"}>
                  {quota.remaining}/{quota.limit}
                </strong>{" "}
                ครั้ง ({quota.labelTh}{quota.isFairUse ? " · Fair Use" : ""})
              </span>
            )}
          </div>
        ) : null}
      </div>

      {/* 2-Column Side-by-Side Workspace (Desktop) */}
      <div className="grid gap-6 lg:grid-cols-[440px_minmax(0,1fr)] lg:items-start">
        {/* LEFT COLUMN: Compact Upload Form + Photo (never clips button on any screen) */}
        <form
          onSubmit={handleScan}
          className="lg:sticky lg:top-28 lg:self-start card-float p-5 space-y-3.5"
        >
          {photos.length === 0 ? (
            <label className="group flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-cerulean/55 bg-gradient-to-b from-[#F2F8FA] to-[#E6F1F4]/75 px-5 py-9 text-center transition hover:border-cerulean hover:from-[#EAF5F8] hover:to-[#DCECF0] cursor-pointer">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-cerulean text-white shadow-md ring-8 ring-cerulean/10 group-hover:scale-105 group-hover:ring-cerulean/15 transition mb-4">
                <Camera className="h-8 w-8" />
              </div>
              <span className="text-[16.5px] font-bold text-ink">
                ใส่รูปพระที่นี่เพื่อเริ่มวิเคราะห์
              </span>
              <span className="mt-1 text-[13px] text-[#4B4B47]">
                ใส่ได้สูงสุด {MAX_PHOTOS} รูป · ด้านหน้า · ด้านหลัง · ขอบ/ใต้ฐาน · กล่องเดิม
              </span>
              <span className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-cerulean px-5 text-[13.5px] font-semibold text-white shadow-sm group-hover:bg-cerulean-dark transition">
                <Plus className="h-4 w-4" />
                <span className="md:hidden">เลือกรูป / ถ่ายจากมือถือ</span>
                <span className="hidden md:inline">เลือกรูปจากเครื่อง</span>
              </span>
              <span className="hidden md:block mt-3 text-[12px] text-[#55666D]">
                หรือกด <strong className="text-ink">Ctrl+V</strong> วางรูปจากคลิปบอร์ดได้เลย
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
              <div className="flex items-center justify-between text-[13.5px]">
                <span className="font-semibold text-[#141413]">
                  รูปที่เลือก ({photos.length}/{MAX_PHOTOS})
                </span>
                {photos.length < MAX_PHOTOS ? (
                  <label className="inline-flex items-center gap-1 font-medium text-[#D4472C] hover:underline cursor-pointer">
                    <Plus className="h-4 w-4" />
                    เพิ่มรูป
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
                <label className="flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#C8C8C0] bg-[#FAFAFA] text-[13.5px] font-medium text-[#4B4B47] hover:border-[#141413] hover:text-[#141413] transition cursor-pointer">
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

          <div>
            <label className="mb-1.5 block text-[14.5px] font-semibold text-[#2E2E2B]">
              คำใบ้เพิ่มเติม (ช่วยให้แม่นยำขึ้น)
            </label>
            <input
              type="text"
              value={hint}
              onChange={(e) => setHint(e.target.value)}
              placeholder="เช่น หลวงปู่อิ่ม, ลพ.คูณ ปี 36 ทองแดง"
              className="h-11 w-full rounded-lg border border-[#DCDCD6] bg-[#F7F7F5] px-3.5 text-[15.5px] text-[#141413] placeholder:text-[#787872] focus:border-[#141413] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[13.5px]">
            <span className="text-[#555550]">ตัวอย่าง:</span>
            {[
              "พระสมเด็จ วัดระฆัง 2515",
              "หลวงปู่ทวด หลังเตารีด 2505",
              "ลพ.คูณ เจริญพรล่าง ปี 36",
            ].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => setHint(sample)}
                className="rounded-md border border-[#E0E0DA] bg-white px-2.5 py-1 text-[#2E2E2B] hover:border-[#141413] transition cursor-pointer"
              >
                {sample}
              </button>
            ))}
          </div>

          {pasteNotice ? (
            <div className="flex items-center gap-2 rounded-lg bg-sage-soft border border-sage-line px-3.5 py-2 text-[13.5px] font-medium text-sage-dark">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {pasteNotice}
            </div>
          ) : null}

          {error ? (
            <div className="space-y-2 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-[13.5px] font-medium text-red-700">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
              {rateLimitReached ? (
                <div className="flex flex-wrap gap-2 pl-6">
                  {quota?.requireLogin ? (
                    <Link
                      href="/login?next=%2Fscan"
                      className="rounded-full bg-ink px-3.5 py-1 text-[12px] font-semibold text-white hover:bg-[#2C2C2A]"
                    >
                      เข้าสู่ระบบฟรี (5 ครั้ง/วัน)
                    </Link>
                  ) : null}
                  <Link
                    href="/pricing"
                    className="rounded-full bg-amber-600 px-3.5 py-1 text-[12px] font-semibold text-white hover:bg-amber-700"
                  >
                    ดูแพ็กเกจเพิ่มโควตาสแกน
                  </Link>
                </div>
              ) : null}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-full px-4 text-[15.5px] font-semibold transition cursor-pointer disabled:opacity-60 ${
              photos.length > 0
                ? "bg-brand text-white shadow-sm hover:bg-brand-dark"
                : "bg-[#EAEAE5] text-[#787872] hover:bg-[#DFDFD9]"
            }`}
          >
            {loading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                กำลังวิเคราะห์ข้อมูลพระ...
              </>
            ) : (
              <>
                <Sparkles className="h-5 w-5" />
                วิเคราะห์ข้อมูลพระเครื่อง
              </>
            )}
          </button>

          <div className="flex items-start gap-2 rounded-lg bg-[#FAFAFA] border border-[#E5E5E0] p-3 text-[13px] leading-relaxed text-[#4B4B47]">
            <ShieldAlert className="h-4 w-4 text-[#D4472C] shrink-0 mt-0.5" />
            <p>
              {amuletVerticalConfig.aiScanDisclaimer}{" "}
              <span className="text-[#666662]">
                โดยเฉพาะพระผง พระกรุ หรือพระที่ไม่มีตัวอักษรบนองค์ อาจคาดเดาทรงพิมพ์คลาดเคลื่อนสูงครับ
              </span>
            </p>
          </div>
        </form>

        {/* RIGHT COLUMN: Live AI Results (Visible Right Beside Photo!) */}
        <div className="min-w-0 space-y-6">
          {!result && !loading ? (
            <div className="card-float p-6 sm:p-8 space-y-4">
              <h2 className="text-xl font-bold text-ink">
                สิ่งที่จะแสดงหลังจากกดวิเคราะห์
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 text-[15px] text-[#3B3B37]">
                <div className="rounded-xl bg-cerulean-soft/75 p-4">
                  <div className="font-bold text-cerulean-dark">ส่วนที่ 1 · สรุปข้อมูลพระ</div>
                  <p className="mt-1 text-[14px] text-[#4B4B47] leading-relaxed">
                    ชื่อรุ่นที่คาดว่าใกล้เคียง วัด/สำนัก ปี พ.ศ. เนื้อพระ และจุดสังเกตเบื้องต้น 3–4 ข้อ
                  </p>
                </div>
                <div className="rounded-xl bg-sage-soft/80 p-4">
                  <div className="font-bold text-sage-dark">ส่วนที่ 2 · สินค้าใกล้เคียง</div>
                  <p className="mt-1 text-[14px] text-[#4B4B47] leading-relaxed">
                    ดึงรายการพระที่เปิดเช่าอยู่จริงบน SiamXO มาให้เทียบดู (ไม่ปั้นราคากลางเอง)
                  </p>
                </div>
              </div>
              <p className="text-[14px] text-[#555550]">
                แนะนำถ่ายรูปหน้า–หลังคมชัด พื้นหลังเรียบ ไม่มีแสงสะท้อนบังอักขระ จะช่วยให้ AI อ่านรายละเอียดได้แม่นที่สุดครับ
              </p>
            </div>
          ) : null}

          {loading ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#E5E5E0] bg-white p-10 text-center space-y-3">
                <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#D4472C]" />
                <p className="text-[17px] font-semibold text-[#141413]">
                  กำลังอ่านภาพและอักขระบนองค์พระ...
                </p>
                <p className="text-[14.5px] text-[#555550]">ใช้เวลาประมาณ 3–6 วินาที</p>
              </div>
              <AdSlot label="ผู้สนับสนุน" />
            </div>
          ) : null}

          {result ? (
            <>
              {/* SECTION 1: Identification Summary */}
              <section className="card-float p-5 sm:p-7 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-black/[0.06] pb-4">
                  <div>
                    <p className="text-[13px] font-semibold text-cerulean">
                      ส่วนที่ 1 · สรุปข้อมูลเบื้องต้น
                    </p>
                    <h2 className="mt-1 text-2xl sm:text-[26px] font-bold text-ink leading-snug">
                      {result.suggestedTitle}
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {result.mode === "live" && result.hasVisibleText === true ? (
                      <span className="rounded-full bg-sage-soft px-3 py-1 text-[12px] font-semibold text-sage-dark">
                        พบตัวอักษรบนภาพ
                      </span>
                    ) : result.mode === "live" && result.hasVisibleText === false ? (
                      <span className="rounded-full bg-amber-100 px-3 py-1 text-[12px] font-bold text-amber-900">
                        คาดเดาจากทรงพิมพ์
                      </span>
                    ) : null}
                    <span className="rounded-full bg-cerulean px-3.5 py-1 text-[12.5px] font-semibold text-white">
                      {result.mode === "live" ? "ผลวิเคราะห์เบื้องต้น" : "โหมดตัวอย่าง"}
                    </span>
                  </div>
                </div>

                {/* Big, Clear Soft Fact Grid (no harsh nested borders!) */}
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl bg-cerulean-soft/75 px-4 py-3.5">
                    <dt className="text-[13px] font-medium text-cerulean-dark">หมวด / เกจิที่ใกล้เคียง</dt>
                    <dd className="mt-0.5 text-[17px] font-bold text-ink">
                      <Link
                        href={`/amulet/${result.categoryEntitySlug}`}
                        className="hover:text-cerulean hover:underline"
                      >
                        {result.categoryNameTh}
                      </Link>
                    </dd>
                  </div>
                  <div className="rounded-xl bg-cerulean-soft/75 px-4 py-3.5">
                    <dt className="text-[13px] font-medium text-cerulean-dark">วัด / สำนัก</dt>
                    <dd className="mt-0.5 text-[17px] font-bold text-ink">
                      {String(result.extractedAttributes.temple || "ตรวจสอบจากองค์จริง")}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-cerulean-soft/75 px-4 py-3.5">
                    <dt className="text-[13px] font-medium text-cerulean-dark">ปี พ.ศ.</dt>
                    <dd className="mt-0.5 text-[16px] font-bold tabular-nums text-ink">
                      {result.yearLabel ||
                        (result.extractedAttributes.yearBe
                          ? String(result.extractedAttributes.yearBe)
                          : "ไม่ระบุ / รอตรวจสอบจากกล่องเดิม")}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-cerulean-soft/75 px-4 py-3.5">
                    <dt className="text-[13px] font-medium text-cerulean-dark">เนื้อพระ</dt>
                    <dd className="mt-0.5 text-[17px] font-bold text-ink">
                      {String(result.extractedAttributes.material || "ตรวจสอบจากองค์จริง")}
                    </dd>
                  </div>
                </dl>

                {/* Explicit accuracy warning (stronger when no engraved text is visible on the amulet) */}
                {result.mode === "live" && result.hasVisibleText === false ? (
                  <div className="flex items-start gap-2.5 rounded-xl border border-orange-300 bg-orange-50 px-4 py-3.5 text-[13.5px] leading-relaxed text-orange-950">
                    <AlertCircle className="h-4.5 w-4.5 text-orange-600 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-bold">
                        ไม่พบตัวหนังสือชัดเจนบนองค์พระ — ผลลัพธ์นี้มีโอกาสคลาดเคลื่อนสูง
                      </p>
                      <p className="text-[13px] text-orange-900">
                        พระผง พระกรุ หรือพระปิดตาที่ไม่มีอักษรให้ AI อ่าน ระบบจะคาดเดาจากทรงพิมพ์และสีผิวเท่านั้น (อาจคล้ายพิมพ์ยอดนิยมรุ่นอื่นได้) แนะนำพิมพ์คำใบ้ เช่น ชื่อพระเกจิ ชื่อวัด หรือจังหวัด ในช่องด้านซ้ายแล้วกดวิเคราะห์ใหม่ หรือให้ผู้ชำนาญการสายตรงตรวจสอบจากองค์จริงครับ
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/85 px-4 py-3 text-[13.5px] leading-relaxed text-amber-950">
                    <AlertCircle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                    <p>
                      <strong>คำเตือน:</strong> ชื่อรุ่น ฉายาพระ และปี พ.ศ. (โดยเฉพาะอักษรโบราณ เลขไทยโค้งตามขอบเหรียญ หรือมีแสงสะท้อน) รวมถึงพระสายท้องถิ่นอาจมีความคลาดเคลื่อนได้ และ AI ไม่สามารถรับรองพระแท้–เก๊ กรุณาตรวจสอบจากองค์จริง กล่องเดิม หรือใบรายการจัดสร้างอีกครั้งครับ
                    </p>
                  </div>
                )}

                {/* Visible Collector Codes / Serial Numbers (ไทย/อารบิก/โค้ดตอก) */}
                {result.visibleCodes && result.visibleCodes.length > 0 ? (
                  <div className="rounded-lg border border-cerulean-line bg-cerulean-soft/45 px-4 py-3 space-y-2">
                    <div className="text-[13.5px] font-semibold text-cerulean-dark">
                      โค้ดและเลขรันที่มองเห็นในภาพ
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {result.visibleCodes.map((code, idx) => (
                        <span
                          key={idx}
                          className="rounded-md border border-cerulean/35 bg-white px-3 py-1 text-[15px] font-bold text-cerulean"
                        >
                          {code}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}

                {/* Key Observations — Easy to read for all ages! */}
                {result.keyObservations.length > 0 ? (
                  <div className="space-y-2.5">
                    <h3 className="text-[17px] font-bold text-ink">
                      จุดสังเกตเบื้องต้น
                    </h3>
                    <ul className="space-y-2.5 text-[16px] leading-relaxed text-[#2E2E2B]">
                      {result.keyObservations.map((obs, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span className="mt-2.5 h-2.5 w-2.5 rounded-full bg-sage shrink-0" />
                          <span>{obs}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                <p className="text-[14px] text-[#555550] leading-relaxed">
                  {result.confidenceNote}
                </p>

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-cerulean-line/70 pt-4">
                  <p className="text-[14.5px] text-[#4B4B47]">
                    ต้องการเปิดเช่าองค์นี้? คุณกำหนดราคาเองได้ทั้งหมด
                  </p>
                  <button
                    type="button"
                    onClick={handleSendToSell}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-cerulean px-5 text-[15px] font-semibold text-white hover:bg-cerulean-dark transition shrink-0 cursor-pointer"
                  >
                    <Upload className="h-4 w-4" />
                    {comparableListings.length > 0
                      ? "ลงขายองค์นี้ฟรี (กรอกให้แล้ว)"
                      : "เป็นคนแรกที่ลงขายรุ่นนี้ (ฟรี)"}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </section>

              {/* Persistent Ad / Sponsor Slot (stays visible after scan for policy compliance & RPM) */}
              <AdSlot label="ผู้สนับสนุน" />

              {/* SECTION 2: Matching Comparable Listings */}
              <section className="space-y-4">
                <div className="flex items-baseline justify-between gap-2 border-b-2 border-sage-line pb-2.5">
                  <div>
                    <p className="text-[13px] font-semibold text-sage-dark">
                      ส่วนที่ 2 · สินค้าใกล้เคียงบน SiamXO
                    </p>
                    <h2 className="mt-0.5 text-xl font-bold text-[#141413]">
                      {comparableListings.length > 0
                        ? `พบรายการที่ใกล้เคียงเปิดเช่าอยู่จริง ${comparableListings.length} รายการ`
                        : `ยังไม่มีรายการ "${result.monkName || result.categoryNameTh}" เปิดเช่าในตอนนี้`}
                    </h2>
                  </div>
                  {comparableListings.length > 0 ? (
                    <Link
                      href={`/amulet/${result.categoryEntitySlug}`}
                      className="text-[14.5px] font-medium text-[#4B4B47] hover:text-[#141413] shrink-0"
                    >
                      ดูทั้งหมด →
                    </Link>
                  ) : null}
                </div>

                {comparableListings.length > 0 ? (
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3">
                    {comparableListings.map((item) => (
                      <ListingCard
                        key={item.id}
                        listing={item}
                        seller={sellerLookup(item.sellerId)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#E5E5E0] bg-white p-6 space-y-4">
                    <p className="text-[15.5px] text-[#4B4B47] leading-relaxed">
                      ยังไม่มีรายการรุ่นนี้เปิดเช่าจริงบนเว็บ — ฝากช่องทางไว้เพื่อให้เราแจ้งเตือนเมื่อมีผู้ขายลงรุ่นนี้เข้ามาใหม่ได้เลยครับ
                    </p>
                    {alertSaved ? (
                      <div className="inline-flex items-center gap-2 rounded-lg bg-sage-soft border border-sage-line px-4 py-2.5 text-[14.5px] font-medium text-sage-dark">
                        <CheckCircle2 className="h-4 w-4" />
                        บันทึกคำขอแจ้งเตือนเรียบร้อยแล้ว
                      </div>
                    ) : (
                      <form onSubmit={handleSaveAlert} className="flex flex-col sm:flex-row gap-2.5 max-w-lg">
                        <input
                          type="text"
                          required
                          value={alertContact}
                          onChange={(e) => setAlertContact(e.target.value)}
                          placeholder="LINE ID หรืออีเมลสำหรับรับแจ้งเตือน"
                          className="h-11 flex-1 rounded-lg border border-[#DCDCD6] px-3.5 text-[15px] focus:border-[#141413] focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg bg-[#D4472C] px-5 text-[15px] font-semibold text-white hover:bg-[#B63920] cursor-pointer shrink-0"
                        >
                          <Bell className="h-4 w-4" />
                          แจ้งเตือนเมื่อมีของเข้า
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </section>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
