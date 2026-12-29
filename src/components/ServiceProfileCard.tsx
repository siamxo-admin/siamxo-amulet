"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  Save,
  Trash2,
  Upload,
  Wrench,
} from "lucide-react";
import {
  SERVICE_CATEGORIES,
  SERVICE_DELIVERY_TAGS,
  type ServicePortfolioItem,
} from "@/config/services";

export function ServiceProfileCard() {
  const [loaded, setLoaded] = useState(false);
  const [shopType, setShopType] = useState<"amulet_shop" | "service_shop" | "both">(
    "amulet_shop"
  );
  const [categories, setCategories] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [startingPrice, setStartingPrice] = useState<string>("");
  const [portfolio, setPortfolio] = useState<ServicePortfolioItem[]>([]);
  const [maxPortfolio, setMaxPortfolio] = useState(4);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/profile/services")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const s = data?.service;
        if (s) {
          setShopType(s.shopType);
          setCategories(s.serviceCategories ?? []);
          setTags(s.serviceTags ?? []);
          setStartingPrice(
            s.serviceStartingPriceThb !== "" ? String(s.serviceStartingPriceThb) : ""
          );
          setPortfolio(s.servicePortfolio ?? []);
          setMaxPortfolio(Number(s.maxPortfolio ?? 4));
        }
      })
      .finally(() => setLoaded(true));
  }, []);

  async function handleUploadPortfolio(file: File | undefined) {
    if (!file || portfolio.length >= maxPortfolio) return;
    setUploading(true);
    setErrorMsg(null);
    try {
      const fd = new FormData();
      fd.append("full", file);
      fd.append("folder", "services");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "อัปโหลดรูปผลงานไม่สำเร็จ");
        return;
      }
      setPortfolio((prev) => [
        ...prev,
        { url: data.fullUrl || data.publicUrl, caption: "" },
      ]);
    } finally {
      setUploading(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/profile/services", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shopType,
          serviceCategories: categories,
          serviceStartingPriceThb: startingPrice ? Number(startingPrice) : null,
          serviceTags: tags,
          servicePortfolio: portfolio,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "บันทึกข้อมูลไม่สำเร็จ");
        return;
      }
      setNotice(
        shopType === "amulet_shop"
          ? "บันทึกประเภทร้านเป็น 'ร้านขายพระ' เรียบร้อยแล้ว"
          : "บันทึกข้อมูลร้านบริการ/ช่างแล้ว — ร้านของคุณจะแสดงในหน้า /services ทันที"
      );
    } finally {
      setSaving(false);
    }
  }

  if (!loaded) return null;

  const isServiceEnabled = shopType === "service_shop" || shopType === "both";

  return (
    <section className="card-float p-4 sm:p-6 space-y-4 sm:space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 border-b border-black/[0.06] pb-3.5">
        <div className="min-w-0">
          <h2 className="text-[15.5px] sm:text-[16px] font-bold text-ink flex items-start gap-2 leading-snug">
            <Wrench className="h-4.5 w-4.5 text-cerulean shrink-0 mt-0.5" />
            <span>ประเภทร้านค้า &amp; ไดเรกทอรีงานช่าง (/services)</span>
          </h2>
          <p className="text-[12px] sm:text-[12.5px] text-[#666662] mt-1 leading-snug">
            แยกชัดเจนระหว่างร้านขายพระกับร้านบริการ/ช่างเลี่ยมกรอบ–ซ่อมพระ–ถ่ายรูป ไม่ปนกันในตลาด /amulet
          </p>
        </div>
        {isServiceEnabled ? (
          <Link
            href="/services"
            className="text-[12.5px] font-semibold text-cerulean hover:underline shrink-0"
          >
            ดูหน้าไดเรกทอรี /services →
          </Link>
        ) : null}
      </div>

      {notice ? (
        <div className="flex items-center gap-2 rounded-xl bg-sage-soft px-4 py-2.5 text-[13px] font-medium text-sage-dark">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      ) : null}
      {errorMsg ? (
        <div className="rounded-xl bg-red-50 px-4 py-2.5 text-[13px] font-medium text-red-700">
          {errorMsg}
        </div>
      ) : null}

      {/* Shop Type Radio Pills */}
      <div className="space-y-2">
        <div className="text-[13px] font-semibold text-ink">ประเภทร้านค้าของคุณ</div>
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "amulet_shop", label: "ร้านขายพระ" },
              { id: "service_shop", label: "ร้านบริการ / ช่าง" },
              { id: "both", label: "ทำทั้งสองอย่าง" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setShopType(opt.id)}
              className={`min-h-[40px] flex-1 sm:flex-none rounded-full px-3.5 sm:px-4 py-2 text-[13px] sm:text-[13.5px] font-semibold whitespace-nowrap transition cursor-pointer ${
                shopType === opt.id
                  ? "bg-ink text-white"
                  : "bg-[#F3F3F0] text-[#4B4B47] hover:bg-[#E7E7E2]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {isServiceEnabled ? (
        <div className="space-y-4 border-t border-black/[0.06] pt-4">
          <div className="space-y-2">
            <div className="text-[13px] font-semibold text-ink">ประเภทงานบริการที่รับทำ</div>
            <div className="flex flex-wrap gap-2">
              {SERVICE_CATEGORIES.map((cat) => {
                const active = categories.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() =>
                      setCategories((prev) =>
                        prev.includes(cat.id)
                          ? prev.filter((x) => x !== cat.id)
                          : [...prev, cat.id]
                      )
                    }
                    className={`min-h-[36px] sm:min-h-0 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition cursor-pointer ${
                      active
                        ? "bg-cerulean text-white"
                        : "bg-[#F3F3F0] text-[#4B4B47] hover:bg-cerulean-soft hover:text-cerulean"
                    }`}
                  >
                    {cat.labelTh}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[13px] font-semibold text-ink">
                ราคาเริ่มต้น (บาท)
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={startingPrice}
                onChange={(e) => setStartingPrice(e.target.value)}
                placeholder="เช่น 150"
                className="h-11 sm:h-10 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 text-[16px] sm:text-[14px]"
              />
            </div>
            <div className="space-y-1.5">
              <div className="text-[13px] font-semibold text-ink">รูปแบบการรับงาน</div>
              <div className="flex flex-wrap gap-2">
                {SERVICE_DELIVERY_TAGS.map((t) => {
                  const active = tags.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() =>
                        setTags((prev) =>
                          prev.includes(t.id)
                            ? prev.filter((x) => x !== t.id)
                            : [...prev, t.id]
                        )
                      }
                      className={`min-h-[36px] sm:min-h-0 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition cursor-pointer ${
                        active
                          ? "bg-sage-dark text-white"
                          : "bg-[#F3F3F0] text-[#4B4B47]"
                      }`}
                    >
                      {t.labelTh}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Portfolio */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[13px] font-semibold text-ink">
                รูปผลงานร้าน ({portfolio.length}/{maxPortfolio} รูป)
                {maxPortfolio === 4 ? (
                  <Link
                    href="/pricing"
                    className="ml-2 text-[11.5px] font-semibold text-amber-700 hover:underline"
                  >
                    อัปเกรด Pro เพื่อลงได้ 12 รูป HD →
                  </Link>
                ) : null}
              </div>
              {portfolio.length < maxPortfolio ? (
                <label className="inline-flex h-9 sm:h-8 items-center gap-1.5 rounded-full bg-cerulean-soft px-3.5 text-[12.5px] sm:text-[12px] font-semibold text-cerulean cursor-pointer">
                  {uploading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  เพิ่มรูปผลงาน
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => void handleUploadPortfolio(e.target.files?.[0])}
                  />
                </label>
              ) : null}
            </div>

            {portfolio.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {portfolio.map((p, idx) => (
                  <div
                    key={`${p.url}-${idx}`}
                    className="relative aspect-square overflow-hidden rounded-xl bg-[#F3F3F0] ring-1 ring-black/[0.06]"
                  >
                    <img
                      src={p.url}
                      alt={p.caption || `ผลงาน ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPortfolio((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="ลบรูปผลงาน"
                      className="absolute right-1.5 top-1.5 inline-flex h-8 w-8 sm:h-6 sm:w-6 items-center justify-center rounded-full bg-white/95 text-[#555550] shadow-sm hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="flex justify-end pt-1">
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSave()}
          className="inline-flex h-11 sm:h-10 w-full sm:w-auto items-center justify-center gap-1.5 rounded-full bg-cerulean px-5 text-[14px] sm:text-[13.5px] font-semibold text-white hover:bg-cerulean-dark active:scale-[0.99] transition cursor-pointer disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          บันทึกข้อมูลงานช่าง
        </button>
      </div>
    </section>
  );
}
