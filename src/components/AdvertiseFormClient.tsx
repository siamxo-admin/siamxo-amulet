"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";

const PLACEMENT_OPTIONS = [
  { id: "home_mid", label: "แบนเนอร์กลางหน้าแรก (/)" },
  { id: "catalog_bottom", label: "ท้ายหน้าตลาดพระ (/amulet)" },
  { id: "item_bottom", label: "ใต้หน้าสินค้า (/item/[id])" },
  { id: "knowledge_bottom", label: "ท้ายบทความ (/knowledge)" },
  { id: "contact_modal", label: "ป๊อปอัปติดต่อร้านฟรี (อัตราการคลิกสูง)" },
  { id: "scan_wait", label: "ระหว่างรอผล AI สแกนพระ (/scan)" },
];

export function AdvertiseFormClient() {
  const [sponsorName, setSponsorName] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [lineId, setLineId] = useState("");
  const [email, setEmail] = useState("");
  const [placement, setPlacement] = useState("home_mid");
  const [durationDays, setDurationDays] = useState(30);
  const [budgetThb, setBudgetThb] = useState("");
  const [details, setDetails] = useState("");
  const [assetUrl, setAssetUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/ads/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sponsorName,
          contactName,
          phone,
          lineId,
          email,
          placement,
          durationDays,
          budgetThb: Number(budgetThb || 0),
          details,
          assetUrl,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "ส่งคำขอไม่สำเร็จ กรุณาลองใหม่");
        return;
      }
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="card-float p-8 text-center space-y-3">
        <CheckCircle2 className="mx-auto h-10 w-10 text-sage-dark" />
        <h2 className="text-xl font-bold text-ink">ส่งคำขอลงโฆษณาเรียบร้อยแล้ว</h2>
        <p className="text-[14px] text-[#555550]">
          ทีมงาน SiamXO ได้รับข้อมูลของคุณแล้ว และจะติดต่อกลับทางเบอร์โทร / LINE / อีเมลที่ระบุโดยเร็วครับ
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="card-float p-6 sm:p-7 space-y-4">
      <h2 className="text-lg font-bold text-ink">ส่งคำขอจองพื้นที่โฆษณา / สปอนเซอร์</h2>

      {errorMsg ? (
        <div className="rounded-xl bg-red-50 px-4 py-2.5 text-[13.5px] font-medium text-red-700">
          {errorMsg}
        </div>
      ) : null}

      <div className="grid gap-3.5 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-[13px] font-semibold text-ink">
            ชื่อร้าน / แบรนด์ / หน่วยงาน *
          </label>
          <input
            type="text"
            required
            value={sponsorName}
            onChange={(e) => setSponsorName(e.target.value)}
            placeholder="เช่น ร้านเลี่ยมกรอบทอง เฮงเฮง"
            className="h-10 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 text-[14px]"
          />
        </div>
        <div>
          <label className="mb-1 block text-[13px] font-semibold text-ink">
            ชื่อผู้ติดต่อ *
          </label>
          <input
            type="text"
            required
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 text-[14px]"
          />
        </div>
        <div>
          <label className="mb-1 block text-[13px] font-semibold text-ink">เบอร์โทร</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="08x-xxx-xxxx"
            className="h-10 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 text-[14px]"
          />
        </div>
        <div>
          <label className="mb-1 block text-[13px] font-semibold text-ink">LINE ID</label>
          <input
            type="text"
            value={lineId}
            onChange={(e) => setLineId(e.target.value)}
            placeholder="@lineid"
            className="h-10 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 text-[14px]"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-[13px] font-semibold text-ink">อีเมล</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 text-[14px]"
          />
        </div>
        <div>
          <label className="mb-1 block text-[13px] font-semibold text-ink">
            ตำแหน่งโฆษณาที่สนใจ
          </label>
          <select
            value={placement}
            onChange={(e) => setPlacement(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#DCDCD6] bg-white px-3 text-[13.5px]"
          >
            {PLACEMENT_OPTIONS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block text-[13px] font-semibold text-ink">ระยะเวลา</label>
            <select
              value={durationDays}
              onChange={(e) => setDurationDays(Number(e.target.value))}
              className="h-10 w-full rounded-xl border border-[#DCDCD6] bg-white px-2 text-[13.5px]"
            >
              <option value={7}>7 วัน</option>
              <option value={14}>14 วัน</option>
              <option value={30}>30 วัน</option>
              <option value={90}>90 วัน</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[13px] font-semibold text-ink">
              งบประมาณ (บาท)
            </label>
            <input
              type="number"
              min={0}
              value={budgetThb}
              onChange={(e) => setBudgetThb(e.target.value)}
              placeholder="ตามเรท"
              className="h-10 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 text-[13.5px]"
            />
          </div>
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-[13px] font-semibold text-ink">
            ลิงก์ปลายทาง / รูปแบนเนอร์ (ถ้ามี)
          </label>
          <input
            type="text"
            value={assetUrl}
            onChange={(e) => setAssetUrl(e.target.value)}
            placeholder="https://..."
            className="h-10 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 text-[13.5px]"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-[13px] font-semibold text-ink">
            รายละเอียดเพิ่มเติม
          </label>
          <textarea
            rows={3}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="บอกรายละเอียดโปรโมชัน งานประกวด หรือช่วงวันที่ต้องการลงโฆษณา"
            className="w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 py-2 text-[14px]"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-6 text-[14.5px] font-bold text-white hover:bg-brand-dark cursor-pointer disabled:opacity-60"
      >
        {submitting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Send className="h-4 w-4" />
        )}
        ส่งคำขอลงโฆษณา
      </button>
    </form>
  );
}
