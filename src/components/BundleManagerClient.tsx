"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Crown,
  ExternalLink,
  Layers,
  Loader2,
  Lock,
  Plus,
  Trash2,
} from "lucide-react";
import type { BundleListingItem, BundleView } from "@/types/collectible";
import { formatThb } from "@/lib/format";

interface BundleManagerClientProps {
  initialBundles: BundleView[];
  eligibleListings: BundleListingItem[];
  canCreateBundle: boolean;
}

const DISCOUNT_PRESETS = [5, 10, 15, 20];

export function BundleManagerClient({
  initialBundles,
  eligibleListings,
  canCreateBundle,
}: BundleManagerClientProps) {
  const [bundles, setBundles] = useState<BundleView[]>(initialBundles);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [bundlePrice, setBundlePrice] = useState("");
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const selectedItems = useMemo(() => {
    const byId = new Map(eligibleListings.map((l) => [l.dbId, l]));
    return selectedIds
      .map((id) => byId.get(id))
      .filter((x): x is BundleListingItem => Boolean(x));
  }, [eligibleListings, selectedIds]);

  const originalTotal = useMemo(
    () => selectedItems.reduce((sum, it) => sum + it.priceThb, 0),
    [selectedItems]
  );

  const numericBundlePrice = Math.floor(Number(bundlePrice || 0));
  const discountThb =
    originalTotal > 0 && numericBundlePrice > 0 && numericBundlePrice < originalTotal
      ? originalTotal - numericBundlePrice
      : 0;
  const discountPct =
    originalTotal > 0 && discountThb > 0
      ? Math.round((discountThb / originalTotal) * 100)
      : 0;

  function toggleItem(dbId: string) {
    setError(null);
    setSelectedIds((prev) => {
      if (prev.includes(dbId)) {
        return prev.filter((id) => id !== dbId);
      }
      if (prev.length >= 10) return prev;
      return [...prev, dbId];
    });
  }

  function applyDiscountPreset(pct: number) {
    if (originalTotal <= 0) return;
    const raw = Math.round((originalTotal * (100 - pct)) / 100);
    // Round cleanly to nearest 10 or 50 THB for natural Thai amulet pricing when >= 1,000
    const clean =
      raw >= 1000 ? Math.max(100, Math.round(raw / 50) * 50) : Math.max(1, raw);
    setBundlePrice(String(Math.min(originalTotal - 1, clean)));
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (selectedIds.length < 2) {
      setError("กรุณาเลือกพระอย่างน้อย 2 องค์เพื่อนำมาจัดชุดครับ");
      return;
    }
    if (!title.trim()) {
      setError("กรุณาตั้งชื่อชุดโปรโมชัน");
      return;
    }
    if (!numericBundlePrice || numericBundlePrice >= originalTotal) {
      setError(
        `ราคาโปรยกชุดต้องน้อยกว่าราคารวมปกติ (${formatThb(originalTotal)}) ครับ`
      );
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/bundles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          bundlePriceThb: numericBundlePrice,
          listingIds: selectedIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "สร้างชุดโปรโมชันไม่สำเร็จ");
        return;
      }
      if (data.bundle) {
        setBundles((prev) => [data.bundle as BundleView, ...prev]);
      }
      setSelectedIds([]);
      setTitle("");
      setDescription("");
      setBundlePrice("");
      setSuccessMsg(
        "สร้างชุดโปรโมชันเรียบร้อยแล้ว! ระบบจะแสดงชุดนี้ในหมวดจัดชุดสุดคุ้มและแนะนำอัตโนมัติในหน้าสินค้าแต่ละองค์ครับ"
      );
    } catch {
      setError("เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่");
    } finally {
      setCreating(false);
    }
  }

  async function handleMarkSold(bundle: BundleView) {
    const ok = window.confirm(
      `ยืนยันปิดการขายชุด "${bundle.title}" และเปลี่ยนสถานะพระทั้ง ${bundle.items.length} องค์ในชุดเป็น "ปิดการขายแล้ว" พร้อมกันหรือไม่?`
    );
    if (!ok) return;
    setBusyId(bundle.id);
    setError(null);
    try {
      const res = await fetch(`/api/bundles/${bundle.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "sold", markListingsSold: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "อัปเดตสถานะไม่สำเร็จ");
        return;
      }
      if (data.bundle) {
        setBundles((prev) =>
          prev.map((b) => (b.id === bundle.id ? (data.bundle as BundleView) : b))
        );
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(bundle: BundleView) {
    const ok = window.confirm(
      `ต้องการลบชุดโปรโมชัน "${bundle.title}" ใช่ไหม? (ประกาศพระเดี่ยวแต่ละองค์จะยังคงอยู่ตามปกติ)`
    );
    if (!ok) return;
    setBusyId(bundle.id);
    setError(null);
    try {
      const res = await fetch(`/api/bundles/${bundle.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "ลบชุดโปรโมชันไม่สำเร็จ");
        return;
      }
      setBundles((prev) => prev.filter((b) => b.id !== bundle.id));
    } finally {
      setBusyId(null);
    }
  }

  // Free Member Upgrade Gate
  if (!canCreateBundle) {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 via-[#FFFBF2] to-white p-6 sm:p-8 space-y-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-[12px] font-bold text-amber-900">
                <Lock className="h-3.5 w-3.5" />
                ฟีเจอร์สำหรับสมาชิกรายเดือน (Pro Shop)
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-ink">
                จับคู่พระในร้านขายแบบ Bundle ราคาโปร — เพิ่มยอดปิดการขายทีละหลายองค์!
              </h2>
              <p className="text-[14.5px] text-[#555550] leading-relaxed">
                นำพระเครื่องที่คุณตั้งราคาไว้แล้วตั้งแต่ 2 องค์ขึ้นไป มารวมเป็นชุดโปรโมชันราคาพิเศษ ระบบจะแสดงในหน้า <strong>หมวดจัดชุดสุดคุ้ม</strong> และ <strong>เด้งแนะนำอัตโนมัติในหน้าสินค้าแต่ละองค์</strong> เมื่อลูกค้ากำลังส่องพระชิ้นใดชิ้นหนึ่งในชุดอยู่
              </p>
            </div>
            <Link
              href="/pricing"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-amber-600 px-5 text-[14px] font-semibold text-white shadow-sm hover:bg-amber-700 transition shrink-0"
            >
              <Crown className="h-4 w-4" />
              ดูแพ็กเกจ &amp; สมัคร Pro / Premium
            </Link>
          </div>

          {/* High-Converting Visual Example Mockup of Bundle Card */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#13222B] via-[#1B313D] to-[#111E26] p-5 sm:p-6 text-white shadow-[0_12px_32px_rgba(16,32,40,0.28)] ring-1 ring-white/10">
            {/* Subtle warm spotlight glow behind the price block */}
            <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-[#4C7A27]/25 blur-3xl" />

            <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              {/* Left: Title + Visual Item Pair */}
              <div className="space-y-3.5 min-w-0 flex-1">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[#34A4BE]/25 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-[#8BE0F2] ring-1 ring-[#8BE0F2]/30">
                      ตัวอย่าง · BUNDLE
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-200 ring-1 ring-amber-300/30">
                      ประหยัดทันที ฿1,200
                    </span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-white leading-snug pt-0.5">
                    ชุดคู่หลวงพ่อคูณ ปี 36 + ปี 37
                  </h3>
                </div>

                {/* Visual Amulet Pair Tiles */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex items-center gap-2.5 rounded-xl bg-white/[0.08] p-2 pr-3.5 ring-1 ring-white/10 backdrop-blur-xs">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#8B6334] via-[#C89B3C] to-[#573A1C] text-[10px] font-extrabold text-[#FFF8E1] shadow-inner">
                      องค์ 1
                    </div>
                    <div className="leading-tight">
                      <div className="text-[12.5px] font-bold text-white">เหรียญปี 36</div>
                      <div className="text-[12px] text-[#9CC7D8] tabular-nums">฿4,500</div>
                    </div>
                  </div>

                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white/80 shrink-0">
                    <Plus className="h-4 w-4" />
                  </span>

                  <div className="flex items-center gap-2.5 rounded-xl bg-white/[0.08] p-2 pr-3.5 ring-1 ring-white/10 backdrop-blur-xs">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#3C3B38] via-[#6B6258] to-[#232220] text-[10px] font-extrabold text-[#F5EEDB] shadow-inner">
                      องค์ 2
                    </div>
                    <div className="leading-tight">
                      <div className="text-[12.5px] font-bold text-white">เหรียญปี 37</div>
                      <div className="text-[12px] text-[#9CC7D8] tabular-nums">฿3,500</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Prominent Deal & Savings Block */}
              <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-between gap-3 rounded-2xl bg-black/40 p-4 sm:p-5 ring-1 ring-[#9BF0B1]/25 shrink-0 lg:min-w-[260px]">
                <div className="flex items-center lg:justify-end gap-2">
                  <span className="inline-flex items-center rounded-lg bg-[#5A9A27] px-3 py-1 text-base font-extrabold tabular-nums text-white shadow-sm">
                    -15%
                  </span>
                  <div className="text-left lg:text-right leading-tight">
                    <div className="text-[11px] font-medium text-white/60">
                      จากราคารวมแยกซื้อ
                    </div>
                    <div className="text-[14px] font-semibold text-white/55 line-through tabular-nums">
                      ฿8,000
                    </div>
                  </div>
                </div>

                <div className="text-left sm:text-right">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#A8F08D]">
                    ราคาโปรยกชุด
                  </div>
                  <div className="text-3xl sm:text-[38px] font-extrabold leading-none tracking-tight text-[#C9FF9B] tabular-nums">
                    ฿6,800
                  </div>
                </div>

                <span className="inline-flex h-9 items-center justify-center rounded-full bg-[#06C755] px-4 text-[12.5px] font-bold text-white shadow-sm">
                  ตัวอย่างปุ่ม: ทัก LINE เช่ายกชุด
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[13px]">
            <Link
              href="/pricing"
              className="font-semibold text-cerulean hover:underline"
            >
              ดูราคาและเปรียบเทียบแพ็กเกจทั้งหมด →
            </Link>
            <span className="text-[#C0C0B8]">·</span>
            <Link href="/bundles" className="text-[#555550] hover:text-ink">
              ดูตัวอย่างหน้าหมวดจัดชุดสุดคุ้ม
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error ? (
        <div className="flex items-start gap-2.5 rounded-2xl bg-red-50 px-4 py-3 text-[13.5px] font-medium text-red-700">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      ) : null}

      {successMsg ? (
        <div className="flex items-start gap-2.5 rounded-2xl bg-sage-soft px-4 py-3 text-[13.5px] font-medium text-sage-dark">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{successMsg}</span>
        </div>
      ) : null}

      {/* Create New Bundle Form */}
      <form onSubmit={handleCreate} className="card-float p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.06] pb-3.5">
          <div>
            <h2 className="text-[17px] font-bold text-ink flex items-center gap-2">
              <Layers className="h-5 w-5 text-cerulean" />
              สร้างชุดโปรโมชันใหม่ (เลือกพระ 2–10 องค์)
            </h2>
            <p className="text-[13px] text-[#666662] mt-0.5">
              เลือกจากพระในร้านที่เปิดเช่าและตั้งราคาไว้แล้ว ระบบจะนำราคามารวมกันและคำนวณส่วนลดให้อัตโนมัติ
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-[11.5px] font-bold text-amber-900">
            <Crown className="h-3.5 w-3.5" />
            สิทธิ์สมาชิก Pro
          </span>
        </div>

        {/* Step 1: Pick Eligible Listings */}
        {eligibleListings.length < 2 ? (
          <div className="rounded-2xl bg-[#F7F7F5] p-6 text-center space-y-2.5">
            <p className="text-[14.5px] font-semibold text-ink">
              ต้องมีพระที่เปิดเช่าและตั้งราคาแล้วอย่างน้อย 2 องค์ (ตอนนี้มี {eligibleListings.length} องค์)
            </p>
            <p className="text-[13px] text-[#666662]">
              ลงประกาศพระรายองค์พร้อมตั้งราคาให้ครบก่อน แล้วกลับมาเลือกจับคู่จัดชุดลดราคาได้เลยครับ
            </p>
            <div className="pt-1">
              <Link
                href="/sell"
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-brand px-5 text-[13.5px] font-semibold text-white hover:bg-brand-dark transition"
              >
                <Plus className="h-4 w-4" />
                ไปลงประกาศพระเพิ่ม
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-bold text-ink">
                  1. เลือกพระที่จะจับใส่ชุด ({selectedIds.length}/10 องค์)
                </span>
                {selectedIds.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="text-[12px] font-semibold text-[#666662] hover:text-brand cursor-pointer"
                  >
                    ล้างที่เลือก
                  </button>
                ) : null}
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 max-h-[360px] overflow-y-auto pr-1">
                {eligibleListings.map((item) => {
                  const selected = selectedIds.includes(item.dbId);
                  return (
                    <button
                      key={item.dbId}
                      type="button"
                      onClick={() => toggleItem(item.dbId)}
                      className={`flex items-center gap-3 rounded-xl p-2.5 text-left transition cursor-pointer ${
                        selected
                          ? "bg-cerulean-soft/70 ring-2 ring-cerulean"
                          : "bg-[#F7F7F5] ring-1 ring-black/[0.06] hover:bg-[#EFEFEA]"
                      }`}
                    >
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-white ring-1 ring-black/[0.06]">
                        {item.thumbUrl ? (
                          <img
                            src={item.thumbUrl}
                            alt={item.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[10px] text-[#888882]">
                            ไม่มีรูป
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-[13px] font-semibold text-ink leading-snug">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-[13px] font-bold tabular-nums text-brand">
                          {formatThb(item.priceThb)}
                        </p>
                      </div>
                      <div
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? "border-cerulean bg-cerulean text-white"
                            : "border-[#CCCCCC] bg-white"
                        }`}
                      >
                        {selected ? <Check className="h-3.5 w-3.5" /> : null}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Title, Promo Price & Live Discount Calculation */}
            <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr] pt-2 border-t border-black/[0.06]">
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">
                    2. ตั้งชื่อชุดโปรโมชัน *
                  </label>
                  <input
                    required
                    type="text"
                    maxLength={120}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="เช่น ชุดคู่หลวงพ่อคูณ รุ่นเจริญพร + รุ่นเศรษฐี"
                    className="h-10 w-full rounded-xl bg-[#F5F5F3] px-3.5 text-[14px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">
                    คำอธิบายสั้นๆ (ไม่บังคับ)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={1000}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="เช่น เช่าคู่คุ้มกว่า จัดส่งด่วนฟรีพร้อมกล่องเดิมทั้ง 2 องค์"
                    className="w-full rounded-xl bg-[#F5F5F3] px-3.5 py-2 text-[13.5px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
                  />
                </div>
              </div>

              <div className="rounded-2xl bg-[#F7F7F5] p-4 space-y-3">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-[#555550]">
                    ราคารวมปกติ ({selectedItems.length} องค์)
                  </span>
                  <span className="font-bold tabular-nums text-ink">
                    {formatThb(originalTotal)}
                  </span>
                </div>

                <div>
                  <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">
                    3. ราคาโปรยกชุด (บาท) *
                  </label>
                  <input
                    required
                    type="number"
                    min={1}
                    max={originalTotal > 1 ? originalTotal - 1 : undefined}
                    value={bundlePrice}
                    onChange={(e) => setBundlePrice(e.target.value)}
                    placeholder="ตั้งราคาให้น้อยกว่าราคารวมปกติ"
                    disabled={selectedItems.length < 2}
                    className="h-10 w-full rounded-xl bg-white px-3.5 text-[16px] font-bold tabular-nums text-ink ring-1 ring-black/10 focus:ring-2 focus:ring-cerulean/30 focus:outline-none disabled:opacity-50"
                  />
                </div>

                {/* Quick Discount Chips */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11.5px] text-[#666662] mr-1">ลดด่วน:</span>
                  {DISCOUNT_PRESETS.map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      disabled={selectedItems.length < 2}
                      onClick={() => applyDiscountPreset(pct)}
                      className="rounded-full bg-white px-2.5 py-1 text-[12px] font-semibold text-cerulean ring-1 ring-cerulean/25 hover:bg-cerulean hover:text-white transition disabled:opacity-40 cursor-pointer"
                    >
                      -{pct}%
                    </button>
                  ))}
                </div>

                {/* Live Savings Preview Pill */}
                {discountThb > 0 ? (
                  <div className="flex items-center justify-between rounded-xl bg-[#1B2B34] px-3.5 py-2.5 text-white">
                    <span className="rounded bg-[#4C7A27] px-2 py-0.5 text-[13px] font-extrabold text-[#C9FF9B]">
                      -{discountPct}%
                    </span>
                    <div className="text-right leading-tight">
                      <div className="text-[11px] text-white/55 line-through tabular-nums">
                        {formatThb(originalTotal)}
                      </div>
                      <div className="text-[15px] font-extrabold text-[#C9FF9B] tabular-nums">
                        {formatThb(numericBundlePrice)} (ลด {formatThb(discountThb)})
                      </div>
                    </div>
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={creating || selectedItems.length < 2 || discountThb <= 0}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-brand text-[14px] font-semibold text-white hover:bg-brand-dark transition disabled:opacity-45 cursor-pointer"
                >
                  {creating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Layers className="h-4 w-4" />
                  )}
                  สร้างชุดโปรโมชันเลย
                </button>
              </div>
            </div>
          </>
        )}
      </form>

      {/* Existing Bundles Management List */}
      <section className="card-float p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[17px] font-bold text-ink">
            ชุดโปรโมชันของร้านคุณ ({bundles.length})
          </h2>
          <Link
            href="/bundles"
            className="text-[13px] font-semibold text-cerulean hover:underline"
          >
            ดูหน้าหมวดจัดชุดสุดคุ้ม →
          </Link>
        </div>

        {bundles.length === 0 ? (
          <p className="rounded-xl bg-[#F7F7F5] py-8 text-center text-[13.5px] text-[#666662]">
            คุณยังไม่ได้สร้างชุดโปรโมชัน — เลือกพระด้านบนอย่างน้อย 2 องค์เพื่อเริ่มจัดชุดแรกได้เลยครับ
          </p>
        ) : (
          <div className="space-y-3">
            {bundles.map((b) => (
              <div
                key={b.id}
                className="rounded-2xl border border-black/[0.07] bg-[#FAF9F7] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/bundles/${b.id}`}
                        className="text-[15.5px] font-bold text-ink hover:text-brand"
                      >
                        {b.title}
                      </Link>
                      {b.isAvailable ? (
                        <span className="rounded-full bg-sage-soft px-2.5 py-0.5 text-[11px] font-semibold text-sage-dark">
                          กำลังแสดงในตลาด
                        </span>
                      ) : (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                          {b.unavailableReason ?? "ไม่พร้อมขาย"}
                        </span>
                      )}
                    </div>
                    <p className="text-[13px] text-[#555550] tabular-nums">
                      รวม {b.items.length} องค์ · ปกติ{" "}
                      <span className="line-through">{formatThb(b.originalTotalThb)}</span> →{" "}
                      <strong className="text-brand">{formatThb(b.bundlePriceThb)}</strong>{" "}
                      <span className="text-sage-dark font-semibold">
                        (ประหยัด {b.discountPct}% / {formatThb(b.discountThb)})
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/bundles/${b.id}`}
                      className="inline-flex h-8 items-center gap-1 rounded-full bg-white px-3 text-[12px] font-semibold text-ink ring-1 ring-black/10 hover:bg-cerulean-soft hover:text-cerulean transition"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      ดูหน้าชุด
                    </Link>
                    {b.isAvailable ? (
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={() => handleMarkSold(b)}
                        className="inline-flex h-8 items-center gap-1 rounded-full bg-ink px-3 text-[12px] font-semibold text-white hover:bg-[#2C2C2A] transition cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        ปิดการขายยกชุด
                      </button>
                    ) : null}
                    <button
                      type="button"
                      disabled={busyId === b.id}
                      onClick={() => handleDelete(b)}
                      className="inline-flex h-8 items-center gap-1 rounded-full bg-white px-3 text-[12px] font-semibold text-red-600 ring-1 ring-red-200 hover:bg-red-50 transition cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      ลบชุด
                    </button>
                  </div>
                </div>

                {/* Included Thumbnails */}
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                  {b.items.map((it) => (
                    <Link
                      key={it.dbId}
                      href={`/item/${it.id}`}
                      className="flex items-center gap-2 rounded-xl bg-white px-2.5 py-1.5 ring-1 ring-black/[0.06] hover:ring-cerulean/40 transition shrink-0"
                    >
                      {it.thumbUrl ? (
                        <img
                          src={it.thumbUrl}
                          alt={it.title}
                          className="h-8 w-8 rounded-md object-cover shrink-0"
                        />
                      ) : null}
                      <div className="max-w-[140px]">
                        <p className="truncate text-[11.5px] font-semibold text-ink">
                          {it.title}
                        </p>
                        <p className="text-[11px] tabular-nums text-[#666662]">
                          {formatThb(it.priceThb)}
                          {it.status !== "active" ? " · ปิดขายแล้ว" : ""}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
