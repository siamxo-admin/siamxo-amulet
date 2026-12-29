"use client";

import { useState } from "react";
import { AlertTriangle, Printer, Sparkles } from "lucide-react";

interface SimpleListingOption {
  id: string;
  title: string;
  stockCode?: string;
}

interface ShippingLabelClientProps {
  initialSenderName: string;
  initialSenderPhone: string;
  initialSenderAddress: string;
  listings: SimpleListingOption[];
  initialListingId?: string;
}

type LabelFormat = "thermal_100x150" | "a4";

export function ShippingLabelClient({
  initialSenderName,
  initialSenderPhone,
  initialSenderAddress,
  listings,
  initialListingId,
}: ShippingLabelClientProps) {
  const [format, setFormat] = useState<LabelFormat>("thermal_100x150");
  const [senderName, setSenderName] = useState(initialSenderName);
  const [senderPhone, setSenderPhone] = useState(initialSenderPhone);
  const [senderAddress, setSenderAddress] = useState(initialSenderAddress);

  const [pasteBox, setPasteBox] = useState("");
  const [receiverName, setReceiverName] = useState("");
  const [receiverPhone, setReceiverPhone] = useState("");
  const [receiverAddress, setReceiverAddress] = useState("");
  const [receiverPostal, setReceiverPostal] = useState("");

  const [selectedListingId, setSelectedListingId] = useState(initialListingId || "");
  const [note, setNote] = useState("วัตถุมงคลระวังแตก · กรุณาถ่ายวิดีโอขณะเปิดกล่องพัสดุ");

  const selectedListing = listings.find((l) => l.id === selectedListingId);

  function parseThaiAddress() {
    const raw = pasteBox.trim();
    if (!raw) return;

    const phoneMatch = raw.match(/(0\d{1,2}[-\s]?\d{3}[-\s]?\d{3,4})/);
    const extractedPhone = phoneMatch ? phoneMatch[1].replace(/[-\s]/g, "") : "";
    const postalMatch = raw.match(/\b([1-9]\d{4})\b(?!\d)/);
    const extractedPostal = postalMatch ? postalMatch[1] : "";

    const lines = raw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    let guessedName = "";
    let guessedAddress = raw;

    if (lines.length >= 2) {
      guessedName = lines[0].replace(/(0\d{1,2}[-\s]?\d{3}[-\s]?\d{3,4})/, "").trim();
      guessedAddress = lines
        .slice(1)
        .join(" ")
        .replace(/(0\d{1,2}[-\s]?\d{3}[-\s]?\d{3,4})/, "")
        .replace(/\bโทร\.?:?\s*/gi, "")
        .trim();
    } else {
      guessedAddress = raw
        .replace(/(0\d{1,2}[-\s]?\d{3}[-\s]?\d{3,4})/, "")
        .replace(/\bโทร\.?:?\s*/gi, "")
        .trim();
    }

    if (guessedName && !receiverName) setReceiverName(guessedName);
    if (extractedPhone) setReceiverPhone(extractedPhone);
    if (extractedPostal) setReceiverPostal(extractedPostal);
    if (guessedAddress) setReceiverAddress(guessedAddress);
  }

  function handlePrint() {
    window.print();
  }

  const labelContent = (
    <div
      className={`shipping-label-card bg-white text-[#111] border-2 border-[#111] flex flex-col justify-between ${
        format === "thermal_100x150"
          ? "w-[100mm] min-h-[150mm] p-[6mm] mx-auto"
          : "w-full max-w-[148mm] min-h-[105mm] p-6 mx-auto"
      }`}
    >
      {/* Top Header */}
      <div className="space-y-3">
        <div className="flex items-center justify-between border-b-2 border-[#111] pb-2">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#555]">
              ผู้ส่ง (FROM)
            </div>
            <div className="text-[14px] font-extrabold leading-tight">
              {senderName || "ชื่อร้าน / ผู้ส่ง"}
            </div>
            {senderPhone ? (
              <div className="text-[12px] font-semibold tabular-nums">
                โทร: {senderPhone}
              </div>
            ) : null}
            <p className="text-[11.5px] leading-snug text-[#222] whitespace-pre-line mt-0.5 max-w-[66mm]">
              {senderAddress || "กรุณาระบุที่อยู่ผู้ส่ง"}
            </p>
          </div>
          <div className="text-right shrink-0 pl-2">
            <div className="inline-block rounded-md bg-[#111] px-2 py-1 text-[12px] font-extrabold text-white tracking-wide">
              SiamXO
            </div>
            {selectedListing ? (
              <div className="mt-1 font-mono text-[10px] font-bold text-[#333]">
                #{selectedListing.id}
                {selectedListing.stockCode ? ` / ${selectedListing.stockCode}` : ""}
              </div>
            ) : null}
          </div>
        </div>

        {/* Receiver Box */}
        <div className="pt-2 space-y-1.5">
          <div className="text-[12px] font-extrabold uppercase tracking-wider text-[#111]">
            ผู้รับ (TO)
          </div>
          <div className="text-[20px] font-extrabold leading-tight">
            {receiverName || "........................................"}
          </div>
          <div className="text-[16px] font-bold tabular-nums">
            โทร: {receiverPhone || "0xx-xxx-xxxx"}
          </div>
          <p className="text-[14.5px] leading-relaxed whitespace-pre-line pt-1">
            {receiverAddress || "กรอกที่อยู่ผู้รับปลายทางที่นี่"}
          </p>
        </div>

        {/* Postal Code Boxes */}
        <div className="pt-3 flex items-center justify-end gap-1.5">
          <span className="text-[11px] font-bold mr-1">รหัสไปรษณีย์</span>
          {[0, 1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="flex h-10 w-9 items-center justify-center border-2 border-[#111] text-[20px] font-extrabold tabular-nums"
            >
              {receiverPostal[idx] || ""}
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Warning / Item Ref */}
      <div className="border-t-2 border-dashed border-[#444] pt-2.5 mt-4 space-y-1">
        {selectedListing ? (
          <div className="text-[11px] font-semibold text-[#222] truncate">
            รายการ: {selectedListing.title}
          </div>
        ) : null}
        {note ? (
          <div className="inline-flex items-center gap-1 text-[11px] font-bold text-[#111]">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>{note}</span>
          </div>
        ) : null}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <style jsx global>{`
        @media print {
          @page {
            size: ${format === "thermal_100x150" ? "100mm 150mm" : "A4 portrait"};
            margin: ${format === "thermal_100x150" ? "0" : "12mm"};
          }
          body * {
            visibility: hidden !important;
          }
          #printable-shipping-label,
          #printable-shipping-label * {
            visibility: visible !important;
          }
          #printable-shipping-label {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            box-shadow: none !important;
          }
          .shipping-label-card {
            border-color: #000 !important;
            margin: ${format === "thermal_100x150" ? "0" : "0 auto"} !important;
          }
        }
      `}</style>

      <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr] lg:items-start">
        {/* LEFT: Form Controls */}
        <div className="space-y-4">
          {/* Format Toggle + Print Button */}
          <div className="card-float p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFormat("thermal_100x150")}
                className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition cursor-pointer ${
                  format === "thermal_100x150"
                    ? "bg-ink text-white"
                    : "bg-[#F3F3F0] text-[#4B4B47] hover:bg-[#E7E7E2]"
                }`}
              >
                100×150 mm (Thermal)
              </button>
              <button
                type="button"
                onClick={() => setFormat("a4")}
                className={`rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition cursor-pointer ${
                  format === "a4"
                    ? "bg-ink text-white"
                    : "bg-[#F3F3F0] text-[#4B4B47] hover:bg-[#E7E7E2]"
                }`}
              >
                กระดาษ A4
              </button>
            </div>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-brand px-5 text-[14px] font-bold text-white shadow-sm hover:bg-brand-dark cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              พิมพ์ใบจ่าหน้าซอง
            </button>
          </div>

          {/* Quick LINE Address Paste */}
          <div className="card-float p-5 space-y-2.5">
            <label className="text-[14px] font-bold text-ink flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-cerulean" />
              วางที่อยู่จากแชท LINE (แยกชื่อ / เบอร์ / รหัสไปรษณีย์ให้อัตโนมัติ)
            </label>
            <textarea
              rows={2}
              value={pasteBox}
              onChange={(e) => setPasteBox(e.target.value)}
              placeholder={"สมชาย ใจดี\n123/4 ถ.สุขุมวิท แขวงคลองเตย กรุงเทพฯ 10110 โทร 081-234-5678"}
              className="w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 py-2 text-[13.5px]"
            />
            <button
              type="button"
              onClick={parseThaiAddress}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-cerulean-soft px-4 text-[12.5px] font-semibold text-cerulean hover:bg-cerulean hover:text-white transition cursor-pointer"
            >
              แยกข้อมูลใส่ช่องผู้รับ
            </button>
          </div>

          {/* Receiver */}
          <div className="card-float p-5 space-y-3">
            <h2 className="text-[15px] font-bold text-ink">ข้อมูลผู้รับ (ปลายทาง)</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={receiverName}
                onChange={(e) => setReceiverName(e.target.value)}
                placeholder="ชื่อ–นามสกุล ผู้รับ"
                className="h-10 rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 text-[14px]"
              />
              <input
                type="tel"
                value={receiverPhone}
                onChange={(e) => setReceiverPhone(e.target.value)}
                placeholder="เบอร์โทรผู้รับ"
                className="h-10 rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 text-[14px] tabular-nums"
              />
            </div>
            <textarea
              rows={3}
              value={receiverAddress}
              onChange={(e) => setReceiverAddress(e.target.value)}
              placeholder="บ้านเลขที่ หมู่ ถนน ตำบล/แขวง อำเภอ/เขต จังหวัด"
              className="w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 py-2 text-[14px]"
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                maxLength={5}
                value={receiverPostal}
                onChange={(e) =>
                  setReceiverPostal(e.target.value.replace(/\D/g, "").slice(0, 5))
                }
                placeholder="รหัสไปรษณีย์ 5 หลัก"
                className="h-10 rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 text-[14px] font-bold tabular-nums tracking-widest"
              />
              <select
                value={selectedListingId}
                onChange={(e) => setSelectedListingId(e.target.value)}
                className="h-10 rounded-xl border border-[#DCDCD6] bg-white px-3 text-[13.5px]"
              >
                <option value="">-- ไม่ระบุรายการพระ --</option>
                {listings.map((l) => (
                  <option key={l.id} value={l.id}>
                    #{l.id} {l.stockCode ? `[${l.stockCode}] ` : ""}{l.title.slice(0, 36)}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="หมายเหตุบนกล่อง"
              className="h-10 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 text-[13.5px]"
            />
          </div>

          {/* Sender */}
          <div className="card-float p-5 space-y-3">
            <h2 className="text-[15px] font-bold text-ink">
              ข้อมูลผู้ส่ง (ดึงจากตั้งค่าร้านอัตโนมัติ)
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="ชื่อผู้ส่ง / ชื่อร้าน"
                className="h-10 rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 text-[14px]"
              />
              <input
                type="tel"
                value={senderPhone}
                onChange={(e) => setSenderPhone(e.target.value)}
                placeholder="เบอร์โทรผู้ส่ง"
                className="h-10 rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 text-[14px] tabular-nums"
              />
            </div>
            <textarea
              rows={2}
              value={senderAddress}
              onChange={(e) => setSenderAddress(e.target.value)}
              placeholder="ที่อยู่ผู้ส่ง"
              className="w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 py-2 text-[14px]"
            />
          </div>
        </div>

        {/* RIGHT: Live Printable Preview */}
        <div className="lg:sticky lg:top-28 space-y-2">
          <div className="text-[12.5px] font-semibold text-[#666662] text-center">
            ตัวอย่างก่อนพิมพ์ ({format === "thermal_100x150" ? "100×150 mm Thermal" : "A4"})
          </div>
          <div id="printable-shipping-label" className="overflow-x-auto py-2">
            {labelContent}
          </div>
        </div>
      </div>
    </div>
  );
}
