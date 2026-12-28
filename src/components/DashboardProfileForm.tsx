"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  Loader2,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { ProvinceCombobox } from "@/components/ProvinceCombobox";
import type { SellerProfilePayload } from "@/app/api/profile/route";

const PRESET_GUARANTEES = [
  "รับประกันแท้ตลอดชีพ",
  "รับประกันแท้ 30 วัน",
  "พิจารณาตามรูป",
];

const CONTACT_STORAGE_KEY = "siamxo-seller-contact-v1";

interface DashboardProfileFormProps {
  initialProfile: SellerProfilePayload;
}

export function DashboardProfileForm({ initialProfile }: DashboardProfileFormProps) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(initialProfile.displayName);
  const [phonePublic, setPhonePublic] = useState(initialProfile.phonePublic);
  const [lineIdPublic, setLineIdPublic] = useState(initialProfile.lineIdPublic);
  const [province, setProvince] = useState(initialProfile.province || "กรุงเทพมหานคร");
  const [senderName, setSenderName] = useState(initialProfile.senderName);
  const [senderAddress, setSenderAddress] = useState(initialProfile.senderAddress);

  const isPreset = PRESET_GUARANTEES.includes(initialProfile.defaultGuarantee);
  const [guaranteeSelect, setGuaranteeSelect] = useState(
    isPreset ? initialProfile.defaultGuarantee : "อื่นๆ"
  );
  const [guaranteeCustom, setGuaranteeCustom] = useState(
    isPreset ? "" : initialProfile.defaultGuarantee
  );

  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Hydrate any locally saved sender/guarantee values if DB migration wasn't run yet
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CONTACT_STORAGE_KEY);
      if (!raw) return;
      const local = JSON.parse(raw) as {
        phone?: string;
        lineId?: string;
        province?: string;
        senderName?: string;
        senderAddress?: string;
        defaultGuarantee?: string;
      };
      if (!phonePublic && local.phone) setPhonePublic(local.phone);
      if (!lineIdPublic && local.lineId) setLineIdPublic(local.lineId);
      if (!senderAddress && local.senderAddress) setSenderAddress(local.senderAddress);
      if (!senderName && local.senderName) setSenderName(local.senderName);
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setJustSaved(false);
    setSavedMsg(null);
    setErrorMsg(null);
    const startTime = Date.now();

    const resolvedGuarantee =
      guaranteeSelect === "อื่นๆ"
        ? guaranteeCustom.trim() || "พิจารณาตามรูป"
        : guaranteeSelect;

    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          phonePublic,
          lineIdPublic,
          province,
          senderName,
          senderAddress,
          defaultGuarantee: resolvedGuarantee,
        }),
      });
      const data = await res.json();

      // Smooth minimum duration (~700ms) so the user visibly feels the save action
      const elapsed = Date.now() - startTime;
      if (elapsed < 700) {
        await new Promise((r) => setTimeout(r, 700 - elapsed));
      }

      if (!res.ok) {
        setErrorMsg(data.error || "บันทึกข้อมูลไม่สำเร็จ");
        return;
      }

      // Sync to localStorage so /sell pre-fills instantaneously too
      try {
        window.localStorage.setItem(
          CONTACT_STORAGE_KEY,
          JSON.stringify({
            phone: phonePublic,
            lineId: lineIdPublic,
            province,
            senderName,
            senderAddress,
            defaultGuarantee: resolvedGuarantee,
          })
        );
      } catch {
        // ignore
      }

      setJustSaved(true);
      setSavedMsg(
        data.needsMigration
          ? "บันทึกเบอร์โทร/LINE แล้ว (กรุณารันไฟล์ SQL 003 เพื่อบันทึกที่อยู่ผู้ส่งและกฎรับประกันลงฐานข้อมูลด้วย)"
          : "บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว — ระบบจะช่วยกรอกให้อัตโนมัติทุกครั้งที่ลงประกาศ"
      );
      router.refresh();
      setTimeout(() => setJustSaved(false), 3500);
    } catch {
      setErrorMsg("เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="card-float p-6 sm:p-7 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-black/[0.06] pb-4">
        <div>
          <h2 className="text-[18px] font-bold text-ink">ข้อมูลผู้ขายและการตั้งค่าเริ่มต้น</h2>
          <p className="mt-0.5 text-[13.5px] text-[#555550]">
            กรอกครั้งเดียว ระบบจะดึงไปเติมให้อัตโนมัติเวลาลงประกาศและใช้สร้างใบจ่าหน้าซองพัสดุ
          </p>
        </div>
      </div>

      {/* Section 1: Public Contact */}
      <div className="space-y-3.5">
        <div className="flex items-center gap-2 text-[14px] font-bold text-ink">
          <Phone className="h-4 w-4 text-cerulean" />
          1. ช่องทางติดต่อ (แสดงให้ผู้สนใจซื้อติดต่อคุณโดยตรง)
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">
              ชื่อร้าน / ชื่อที่แสดง *
            </label>
            <input
              required
              minLength={2}
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="เช่น ร้านพระสวย"
              className="h-10 w-full rounded-xl bg-[#F5F5F3] px-3.5 text-[14px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
            />
            <p className="mt-1 text-[11.5px] text-[#787872]">ต้องไม่ซ้ำกับร้านอื่น</p>
          </div>
          <div>
            <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">
              เบอร์โทรศัพท์
            </label>
            <input
              type="tel"
              value={phonePublic}
              onChange={(e) => setPhonePublic(e.target.value)}
              placeholder="08xxxxxxxx"
              className="h-10 w-full rounded-xl bg-[#F5F5F3] px-3.5 text-[14px] text-ink tabular-nums focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">
              LINE ID (สำหรับให้ลูกค้าแอด)
            </label>
            <input
              type="text"
              value={lineIdPublic}
              onChange={(e) => setLineIdPublic(e.target.value)}
              placeholder="เช่น @shopname"
              className="h-10 w-full rounded-xl bg-[#F5F5F3] px-3.5 text-[14px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 flex items-center gap-1 text-[13px] font-semibold text-[#3B3B37]">
              <MapPin className="h-3.5 w-3.5 text-[#787872]" />
              จังหวัด
            </label>
            <ProvinceCombobox value={province} onChange={setProvince} />
          </div>
        </div>
      </div>

      {/* Section 2: Shipping Sender Info (Private — for Thermal / Packing Label) */}
      <div className="space-y-3.5 border-t border-black/[0.06] pt-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[14px] font-bold text-ink">
            <Truck className="h-4 w-4 text-sage-dark" />
            2. ชื่อ–ที่อยู่ผู้ส่ง (สำหรับสร้างใบจ่าหน้าซองพัสดุ)
          </div>
          <span className="rounded-full bg-[#F3F3F0] px-2.5 py-0.5 text-[11.5px] font-medium text-[#555550]">
            เก็บเป็นความลับ ไม่แสดงหน้าเว็บ
          </span>
        </div>
        <div className="grid gap-4 sm:grid-cols-[280px_minmax(0,1fr)]">
          <div>
            <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">
              ชื่อผู้ส่ง (หน้าซอง)
            </label>
            <input
              type="text"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder="ชื่อ–นามสกุล หรือชื่อร้าน"
              className="h-10 w-full rounded-xl bg-[#F5F5F3] px-3.5 text-[14px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">
              ที่อยู่ผู้ส่ง + รหัสไปรษณีย์
            </label>
            <textarea
              rows={2}
              value={senderAddress}
              onChange={(e) => setSenderAddress(e.target.value)}
              placeholder="บ้านเลขที่ ถนน ตำบล/แขวง อำเภอ/เขต จังหวัด รหัสไปรษณีย์"
              className="w-full rounded-xl bg-[#F5F5F3] px-3.5 py-2.5 text-[14px] text-ink leading-relaxed focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Section 3: Default Guarantee Rule */}
      <div className="space-y-3.5 border-t border-black/[0.06] pt-5">
        <div className="flex items-center gap-2 text-[14px] font-bold text-ink">
          <ShieldCheck className="h-4 w-4 text-brand" />
          3. กฎการรับประกันเริ่มต้น (ช่วยกรอกให้อัตโนมัติตอนลงขาย)
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">
              รูปแบบการรับประกันประจำร้าน
            </label>
            <select
              value={guaranteeSelect}
              onChange={(e) => setGuaranteeSelect(e.target.value)}
              className="h-10 w-full rounded-xl bg-[#F5F5F3] px-3 text-[14px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
            >
              {PRESET_GUARANTEES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
              <option value="อื่นๆ">อื่นๆ (กำหนดข้อความเอง)</option>
            </select>
          </div>
          {guaranteeSelect === "อื่นๆ" ? (
            <div>
              <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">
                ระบุเงื่อนไขการรับประกันของคุณ *
              </label>
              <input
                required
                type="text"
                value={guaranteeCustom}
                onChange={(e) => setGuaranteeCustom(e.target.value)}
                placeholder="เช่น รับประกันแท้ 15 วัน คืนเงินเต็มจำนวน (พระต้องสภาพเดิม)"
                className="h-10 w-full rounded-xl bg-cerulean-soft/60 px-3.5 text-[14px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
              />
            </div>
          ) : null}
        </div>
      </div>

      {savedMsg ? (
        <div className="flex items-center gap-2 rounded-xl bg-sage-soft px-4 py-3 text-[13.5px] font-medium text-sage-dark">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{savedMsg}</span>
        </div>
      ) : null}

      {errorMsg ? (
        <div className="rounded-xl bg-red-50 px-4 py-3 text-[13.5px] font-medium text-red-700">
          {errorMsg}
        </div>
      ) : null}

      <div className="flex justify-end pt-1">
        <button
          type="submit"
          disabled={saving}
          className={`inline-flex h-11 min-w-[190px] items-center justify-center gap-2 rounded-full px-6 text-[14.5px] font-semibold text-white shadow-sm transition cursor-pointer disabled:opacity-75 ${
            justSaved
              ? "bg-sage-dark"
              : "bg-cerulean hover:bg-cerulean-dark"
          }`}
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              กำลังบันทึก...
            </>
          ) : justSaved ? (
            <>
              <Check className="h-4 w-4" />
              บันทึกเรียบร้อยแล้ว
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              บันทึกข้อมูลส่วนตัว
            </>
          )}
        </button>
      </div>

      {/* Unmistakable floating Toast feedback */}
      {justSaved ? (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-2xl bg-ink px-5 py-3.5 text-[14px] font-semibold text-white shadow-xl"
        >
          <CheckCircle2 className="h-5 w-5 text-sage shrink-0" />
          <span>บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว</span>
        </div>
      ) : null}
    </form>
  );
}
