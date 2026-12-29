"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Bot,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { AD_PLACEMENTS, type AdPlacementKey } from "@/config/ads";

const PLACEMENTS = Object.keys(AD_PLACEMENTS) as AdPlacementKey[];

interface BannerRow {
  id: string;
  placement: string;
  sponsor_name: string;
  headline: string;
  subline: string | null;
  href: string;
  image_url_desktop: string | null;
  image_url_mobile: string | null;
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
  impressions: number;
  clicks: number;
}

interface InquiryRow {
  id: string;
  sponsor_name: string;
  contact_name: string;
  phone: string | null;
  line_id: string | null;
  email: string | null;
  placement: string;
  duration_days: number;
  budget_thb: number;
  details: string;
  asset_url: string | null;
  status: string;
  created_at: string;
}

export function AdminAdsClient() {
  const [banners, setBanners] = useState<BannerRow[]>([]);
  const [inquiries, setInquiries] = useState<InquiryRow[]>([]);
  const [adsenseSlots, setAdsenseSlots] = useState<Record<string, boolean>>({});
  const [apiKeyEnabled, setApiKeyEnabled] = useState(false);
  const [apiDocsOpen, setApiDocsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [placement, setPlacement] = useState<AdPlacementKey>("home_mid");
  const [sponsorName, setSponsorName] = useState("");
  const [headline, setHeadline] = useState("");
  const [subline, setSubline] = useState("");
  const [href, setHref] = useState("");
  const [imageUrlDesktop, setImageUrlDesktop] = useState("");
  const [imageUrlMobile, setImageUrlMobile] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [uploadingDesktop, setUploadingDesktop] = useState(false);
  const [uploadingMobile, setUploadingMobile] = useState(false);
  const [creating, setCreating] = useState(false);

  const selectedPlacementCfg = AD_PLACEMENTS[placement];

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/ads");
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setBanners(data.banners ?? []);
        setInquiries(data.inquiries ?? []);
        setAdsenseSlots(data.adsenseSlots ?? {});
        setApiKeyEnabled(Boolean(data.apiKeyAuthEnabled));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function uploadBannerImg(
    file: File | undefined,
    target: "desktop" | "mobile"
  ) {
    if (!file) return;
    setErrorMsg(null);
    if (target === "desktop") setUploadingDesktop(true);
    else setUploadingMobile(true);
    try {
      const fd = new FormData();
      fd.append("full", file);
      fd.append("folder", "ads");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "อัปโหลดรูปไม่สำเร็จ");
        return;
      }
      const url = data.fullUrl || data.publicUrl;
      if (target === "desktop") setImageUrlDesktop(url);
      else setImageUrlMobile(url);
    } finally {
      if (target === "desktop") setUploadingDesktop(false);
      else setUploadingMobile(false);
    }
  }

  async function handleCreateBanner(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/ads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          placement,
          sponsorName,
          headline,
          subline,
          href,
          imageUrlDesktop,
          imageUrlMobile,
          endsAt: endsAt ? new Date(`${endsAt}T23:59:59+07:00`).toISOString() : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "เพิ่มแบนเนอร์ไม่สำเร็จ");
        return;
      }
      setSponsorName("");
      setHeadline("");
      setSubline("");
      setHref("");
      setImageUrlDesktop("");
      setImageUrlMobile("");
      setEndsAt("");
      setNotice("เพิ่มแบนเนอร์สปอนเซอร์แล้ว");
      await loadAll();
    } finally {
      setCreating(false);
    }
  }

  async function toggleAdsenseSlot(slot: string) {
    const next = { ...adsenseSlots, [slot]: !adsenseSlots[slot] };
    setAdsenseSlots(next);
    await fetch("/api/admin/ads", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "adsense_slots", adsenseSlots: next }),
    });
    setNotice(`อัปเดตสวิตช์ AdSense ตำแหน่ง ${slot} แล้ว`);
  }

  async function toggleBanner(b: BannerRow) {
    await fetch("/api/admin/ads", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "banner", id: b.id, isActive: !b.is_active }),
    });
    await loadAll();
  }

  async function deleteBanner(id: string) {
    if (!window.confirm("ยืนยันลบแบนเนอร์นี้?")) return;
    await fetch(`/api/admin/ads?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await loadAll();
  }

  async function updateInquiryStatus(
    id: string,
    status: "pending" | "approved" | "paid" | "rejected"
  ) {
    await fetch("/api/admin/ads", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "inquiry", id, status }),
    });
    await loadAll();
  }

  if (loading) {
    return (
      <div className="card-float flex items-center justify-center py-12 gap-2 text-[#666662]">
        <Loader2 className="h-5 w-5 animate-spin" />
        <span>กำลังโหลดข้อมูลโฆษณา...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {notice ? (
        <div className="flex items-center gap-2 rounded-xl bg-sage-soft px-4 py-2.5 text-[13.5px] font-medium text-sage-dark">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      ) : null}
      {errorMsg ? (
        <div className="rounded-xl bg-red-50 px-4 py-2.5 text-[13.5px] font-medium text-red-700">
          {errorMsg}
        </div>
      ) : null}

      {/* Per-Slot AdSense Toggles */}
      <section className="card-float p-5 space-y-3">
        <h2 className="text-[16px] font-bold text-ink">
          สวิตช์เปิด–ปิด Google AdSense แยกตามตำแหน่ง (ไม่ต้องแก้โค้ด)
        </h2>
        <div className="flex flex-wrap gap-2">
          {PLACEMENTS.filter((p) => p !== "contact_modal").map((slot) => {
            const on = adsenseSlots[slot] !== false;
            return (
              <button
                key={slot}
                type="button"
                onClick={() => void toggleAdsenseSlot(slot)}
                className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition cursor-pointer ${
                  on
                    ? "bg-sage-soft text-sage-dark"
                    : "bg-[#EFEFEA] text-[#666662] line-through"
                }`}
              >
                {AD_PLACEMENTS[slot].labelTh} ({slot}): {on ? "เปิด" : "ปิด"}
              </button>
            );
          })}
        </div>
      </section>

      {/* Add Direct Sponsor Banner */}
      <form onSubmit={handleCreateBanner} className="card-float p-5 space-y-4">
        <h2 className="text-[16px] font-bold text-ink flex items-center gap-1.5">
          <Plus className="h-4.5 w-4.5 text-brand" />
          เพิ่มแบนเนอร์สปอนเซอร์ตรง
        </h2>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1">
            <label className="block text-[12.5px] font-semibold text-ink">
              ตำแหน่งที่แสดง (Placement) <span className="text-brand">*</span>
            </label>
            <select
              value={placement}
              onChange={(e) => setPlacement(e.target.value as AdPlacementKey)}
              className="h-10 w-full rounded-xl border border-[#DCDCD6] bg-white px-3 text-[13.5px]"
            >
              {PLACEMENTS.map((p) => (
                <option key={p} value={p}>
                  {AD_PLACEMENTS[p].labelTh} ({p})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="block text-[12.5px] font-semibold text-ink">
              ชื่อผู้สนับสนุน / ร้านค้า <span className="text-brand">*</span>
            </label>
            <input
              type="text"
              required
              value={sponsorName}
              onChange={(e) => setSponsorName(e.target.value)}
              placeholder="เช่น ร้านเลี่ยมทองศรีสยาม"
              className="h-10 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 text-[13.5px]"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[12.5px] font-semibold text-ink">
              หัวข้อโฆษณา <span className="text-brand">*</span>
            </label>
            <input
              type="text"
              required
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="เช่น เลี่ยมกันน้ำส่งด่วนใน 24 ชม."
              className="h-10 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 text-[13.5px]"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[12.5px] font-semibold text-ink">
              คำบรรยายรอง <span className="text-[11px] font-normal text-[#787872]">(ไม่บังคับ)</span>
            </label>
            <input
              type="text"
              value={subline}
              onChange={(e) => setSubline(e.target.value)}
              placeholder="เช่น รับงานทั่วไทย มีรับประกันความเสียหาย"
              className="h-10 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 text-[13.5px]"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[12.5px] font-semibold text-ink">
              ลิงก์ปลายทาง (URL) <span className="text-brand">*</span>
            </label>
            <input
              type="url"
              required
              value={href}
              onChange={(e) => setHref(e.target.value)}
              placeholder="https://example.com"
              className="h-10 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 text-[13.5px]"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[12.5px] font-semibold text-ink">
              วันหมดอายุแบนเนอร์ <span className="text-[11px] font-normal text-[#787872]">(ไม่บังคับ)</span>
            </label>
            <input
              type="date"
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#DCDCD6] bg-white px-3 text-[13.5px]"
            />
          </div>
        </div>

        {/* Image Uploaders with Recommended Sizes for Selected Placement */}
        <div className="grid gap-3 sm:grid-cols-2 rounded-2xl bg-[#F7F7F4] p-3.5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-1">
              <span className="text-[12.5px] font-semibold text-ink">
                รูปแบนเนอร์ Desktop
              </span>
              <span className="text-[11.5px] font-medium text-cerulean">
                แนะนำ: {selectedPlacementCfg.recommendedDesktopSize}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex h-9 items-center gap-1.5 rounded-full bg-cerulean-soft px-3.5 text-[12.5px] font-semibold text-cerulean hover:bg-cerulean hover:text-white transition cursor-pointer">
                {uploadingDesktop ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                {imageUrlDesktop ? "เปลี่ยนรูป Desktop" : "อัปโหลดรูป Desktop"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => void uploadBannerImg(e.target.files?.[0], "desktop")}
                />
              </label>
              {imageUrlDesktop ? (
                <button
                  type="button"
                  onClick={() => setImageUrlDesktop("")}
                  className="inline-flex h-8 items-center gap-1 rounded-full bg-white px-2.5 text-[11.5px] text-[#666662] hover:text-red-600 ring-1 ring-black/[0.06] cursor-pointer"
                >
                  <X className="h-3 w-3" />
                  เอาออก
                </button>
              ) : null}
            </div>
            {imageUrlDesktop ? (
              <img
                src={imageUrlDesktop}
                alt="ตัวอย่าง Desktop"
                className="max-h-16 rounded-lg border border-[#DCDCD6] bg-white object-contain"
              />
            ) : (
              <p className="text-[11px] text-[#787872]">{selectedPlacementCfg.maxFileNote}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-1">
              <span className="text-[12.5px] font-semibold text-ink">
                รูปแบนเนอร์ Mobile
              </span>
              <span className="text-[11.5px] font-medium text-cerulean">
                แนะนำ: {selectedPlacementCfg.recommendedMobileSize}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-[12.5px] font-semibold text-ink ring-1 ring-black/[0.08] hover:bg-[#EFEFEA] transition cursor-pointer">
                {uploadingMobile ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                {imageUrlMobile ? "เปลี่ยนรูป Mobile" : "อัปโหลดรูป Mobile"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => void uploadBannerImg(e.target.files?.[0], "mobile")}
                />
              </label>
              {imageUrlMobile ? (
                <button
                  type="button"
                  onClick={() => setImageUrlMobile("")}
                  className="inline-flex h-8 items-center gap-1 rounded-full bg-white px-2.5 text-[11.5px] text-[#666662] hover:text-red-600 ring-1 ring-black/[0.06] cursor-pointer"
                >
                  <X className="h-3 w-3" />
                  เอาออก
                </button>
              ) : null}
            </div>
            {imageUrlMobile ? (
              <img
                src={imageUrlMobile}
                alt="ตัวอย่าง Mobile"
                className="max-h-16 rounded-lg border border-[#DCDCD6] bg-white object-contain"
              />
            ) : (
              <p className="text-[11px] text-[#787872]">
                หากไม่แนบ ระบบจะใช้รูป Desktop แทนบนมือถือ
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className="text-[11.5px] text-[#787872]">
            ถ้าไม่อัปโหลดรูป ระบบจะแสดงเป็นการ์ดข้อความจากหัวข้อและคำบรรยายรองให้อัตโนมัติ
          </span>
          <button
            type="submit"
            disabled={creating}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-brand px-6 text-[13.5px] font-bold text-white hover:bg-brand-dark transition cursor-pointer disabled:opacity-60"
          >
            {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            บันทึกแบนเนอร์
          </button>
        </div>
      </form>

      {/* Active Banners */}
      <section className="space-y-2.5">
        <h2 className="text-[16px] font-bold text-ink">
          แบนเนอร์สปอนเซอร์ในระบบ ({banners.length})
        </h2>
        {banners.length === 0 ? (
          <div className="card-float py-8 text-center text-[13.5px] text-[#666662]">
            ยังไม่มีแบนเนอร์สปอนเซอร์
          </div>
        ) : (
          banners.map((b) => (
            <div
              key={b.id}
              className="card-float p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-0.5 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="rounded-full bg-[#F3F3F0] px-2 py-0.5 font-mono font-semibold text-ink">
                    {b.placement}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-bold ${
                      b.is_active ? "bg-sage-soft text-sage-dark" : "bg-[#EFEFEA] text-[#666662]"
                    }`}
                  >
                    {b.is_active ? "กำลังแสดง" : "ปิดอยู่"}
                  </span>
                  <span className="text-[#666662]">
                    วิว {b.impressions} · คลิก {b.clicks}
                  </span>
                  {b.ends_at ? (
                    <span className="text-[#787872]">หมดอายุ {b.ends_at.slice(0, 10)}</span>
                  ) : null}
                </div>
                <div className="font-bold text-[14.5px] text-ink truncate">
                  {b.sponsor_name} — {b.headline}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void toggleBanner(b)}
                  className="h-8 rounded-full bg-[#F3F3F0] px-3 text-[12px] font-semibold text-ink cursor-pointer"
                >
                  {b.is_active ? "ปิดชั่วคราว" : "เปิดใช้งาน"}
                </button>
                <button
                  type="button"
                  onClick={() => void deleteBanner(b.id)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F3F0] text-[#787872] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </section>

      {/* Inquiries Queue */}
      <section className="space-y-2.5">
        <h2 className="text-[16px] font-bold text-ink">
          คิวคำขอลงโฆษณาจากหน้า /advertise ({inquiries.length})
        </h2>
        {inquiries.length === 0 ? (
          <div className="card-float py-8 text-center text-[13.5px] text-[#666662]">
            ยังไม่มีคำขอลงโฆษณาเข้ามา
          </div>
        ) : (
          inquiries.map((inq) => (
            <div key={inq.id} className="card-float p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-[14.5px] text-ink">
                    {inq.sponsor_name}
                  </span>{" "}
                  <span className="text-[12.5px] text-[#666662]">
                    ({inq.contact_name} · {inq.placement} · {inq.duration_days} วัน)
                  </span>
                </div>
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                  {inq.status}
                </span>
              </div>
              <div className="text-[12.5px] text-[#555550]">
                ติดต่อ: {[inq.phone, inq.line_id, inq.email].filter(Boolean).join(" | ")}
                {inq.budget_thb > 0 ? ` · งบ ฿${inq.budget_thb.toLocaleString("th-TH")}` : ""}
              </div>
              {inq.details ? (
                <p className="text-[13px] text-[#444440]">{inq.details}</p>
              ) : null}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(["pending", "approved", "paid", "rejected"] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => void updateInquiryStatus(inq.id, st)}
                    className={`h-7 rounded-full px-3 text-[11.5px] font-semibold cursor-pointer ${
                      inq.status === st
                        ? "bg-ink text-white"
                        : "bg-[#F3F3F0] text-[#444440] hover:bg-cerulean-soft"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          ))
        )}
      </section>

      {/* AI Agent / Automation API Guide */}
      <section className="card-float overflow-hidden">
        <button
          type="button"
          onClick={() => setApiDocsOpen((v) => !v)}
          className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-[#FAF9F6] transition cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <Bot className="h-4.5 w-4.5 text-cerulean shrink-0" />
            <span className="text-[14.5px] font-bold text-ink">
              API สำหรับให้ AI Agent / Automation จัดการโฆษณาเอง
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                apiKeyEnabled
                  ? "bg-sage-soft text-sage-dark"
                  : "bg-[#EFEFEA] text-[#666662]"
              }`}
            >
              {apiKeyEnabled ? "เปิดใช้ ADMIN_API_KEY แล้ว" : "ยังไม่ได้ตั้ง ADMIN_API_KEY"}
            </span>
          </div>
          <ChevronDown
            className={`h-4 w-4 text-[#666662] transition-transform ${
              apiDocsOpen ? "rotate-180" : ""
            }`}
          />
        </button>
        {apiDocsOpen ? (
          <div className="border-t border-black/[0.06] bg-[#FAF9F6] px-5 py-4 space-y-2.5 text-[13px] text-[#3B3B37]">
            <p>
              ตั้งค่า environment variable <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[12px] ring-1 ring-black/[0.06]">ADMIN_API_KEY</code> (ยาวอย่างน้อย 16 ตัวอักษร) แล้วส่ง header{" "}
              <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[12px] ring-1 ring-black/[0.06]">Authorization: Bearer &lt;ADMIN_API_KEY&gt;</code>
            </p>
            <ul className="space-y-1 font-mono text-[12px] bg-[#16262F] text-[#E6EDF0] rounded-xl p-3.5 overflow-x-auto">
              <li>GET    /api/admin/ads            → ดึง banners, inquiries, adsenseSlots, placementSpecs</li>
              <li>POST   /api/admin/ads            → สร้างแบนเนอร์ใหม่ (JSON: placement, sponsorName, headline, href, ...)</li>
              <li>PATCH  /api/admin/ads            → แก้/ปิดแบนเนอร์, อัปเดตสถานะ inquiry, สลับ adsense_slots</li>
              <li>DELETE /api/admin/ads?id=&lt;uuid&gt; → ลบแบนเนอร์</li>
            </ul>
            <p className="text-[12px] text-[#666662]">
              ทุกคำสั่งที่สั่งผ่าน API Key จะถูกบันทึกลง <code className="font-mono">audit_logs</code> พร้อมระบุ <code className="font-mono">via: &quot;api_key&quot;</code> เสมอ
            </p>
          </div>
        ) : null}
      </section>
    </div>
  );
}
