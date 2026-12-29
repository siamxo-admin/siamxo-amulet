"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Printer, Sparkles, X } from "lucide-react";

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
  const [parseNotice, setParseNotice] = useState<string | null>(null);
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

    const phoneWithLabelRe =
      /(?:เบอร์โทรศัพท์|เบอร์โทร\.?|โทร\.?|tel\.?|mobile\.?)\s*:?\s*0\d{1,2}[-\s]?\d{3}[-\s]?\d{3,4}|0\d{1,2}[-\s]?\d{3}[-\s]?\d{3,4}/gi;
    const stripPhoneAndLabels = (text: string) =>
      text
        .replace(phoneWithLabelRe, " ")
        .replace(/(?:เบอร์โทรศัพท์|เบอร์โทร\.?|โทร\.?|tel\.?|mobile\.?)\s*:?\s*$/gi, "")
        .replace(/\s+/g, " ")
        .trim();

    if (lines.length >= 2) {
      guessedName = stripPhoneAndLabels(lines[0]);
      guessedAddress = stripPhoneAndLabels(lines.slice(1).join(" "));
    } else {
      guessedAddress = stripPhoneAndLabels(raw);
    }

    if (guessedName && !receiverName) setReceiverName(guessedName);
    if (extractedPhone) setReceiverPhone(extractedPhone);
    if (extractedPostal) setReceiverPostal(extractedPostal);
    if (guessedAddress) setReceiverAddress(guessedAddress);
    setParseNotice("แยกข้อมูลลงช่องผู้รับแล้ว — กรุณาตรวจสอบความถูกต้องก่อนพิมพ์ครับ");
    setTimeout(() => setParseNotice(null), 4000);
  }

  function handlePrint() {
    window.print();
  }

  const labelContent = (
    <div
      className={`shipping-label-card bg-white text-[#111] border-2 border-[#111] flex flex-col justify-between ${
        format === "thermal_100x150"
          ? "w-full max-w-[100mm] min-h-[135mm] sm:w-[100mm] sm:min-h-[150mm] p-4 sm:p-[6mm] mx-auto"
          : "w-full max-w-[148mm] min-h-[105mm] p-4 sm:p-6 mx-auto"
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
        <div className="pt-3 flex items-center justify-end gap-1 sm:gap-1.5">
          <span className="text-[10.5px] sm:text-[11px] font-bold mr-1">รหัสไปรษณีย์</span>
          {[0, 1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="flex h-9 w-8 sm:h-10 sm:w-9 items-center justify-center border-2 border-[#111] text-[18px] sm:text-[20px] font-extrabold tabular-nums"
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
            width: ${format === "thermal_100x150" ? "100mm" : "148mm"} !important;
            max-width: none !important;
            min-height: ${format === "thermal_100x150" ? "150mm" : "105mm"} !important;
            padding: ${format === "thermal_100x150" ? "6mm" : "8mm"} !important;
            margin: ${format === "thermal_100x150" ? "0" : "0 auto"} !important;
          }
        }
      `}</style>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-[1.05fr_1fr] lg:items-start">
        {/* LEFT: Form Controls */}
        <div className="space-y-3.5 sm:space-y-4">
          {/* Format Toggle + Print Button */}
          <div className="card-float p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="grid grid-cols-2 sm:inline-flex items-center gap-1 rounded-full bg-[#F3F3F0] p-1">
              <button
                type="button"
                onClick={() => setFormat("thermal_100x150")}
                className={`h-9 rounded-full px-3 sm:px-3.5 text-[12.5px] sm:text-[13px] font-semibold whitespace-nowrap transition cursor-pointer ${
                  format === "thermal_100x150"
                    ? "bg-ink text-white shadow-2xs"
                    : "text-[#4B4B47] hover:text-ink"
                }`}
              >
                100×150 mm
              </button>
              <button
                type="button"
                onClick={() => setFormat("a4")}
                className={`h-9 rounded-full px-3 sm:px-3.5 text-[12.5px] sm:text-[13px] font-semibold whitespace-nowrap transition cursor-pointer ${
                  format === "a4"
                    ? "bg-ink text-white shadow-2xs"
                    : "text-[#4B4B47] hover:text-ink"
                }`}
              >
                กระดาษ A4
              </button>
            </div>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex h-11 sm:h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-brand px-5 text-[14px] font-bold text-white shadow-sm hover:bg-brand-dark active:scale-[0.99] transition cursor-pointer"
            >
              <Printer className="h-4 w-4 shrink-0" />
              พิมพ์ใบจ่าหน้าซอง
            </button>
          </div>

          {/* Quick LINE Address Paste */}
          <div className="card-float p-4 sm:p-5 space-y-2.5">
            <div className="flex items-start gap-2">
              <Sparkles className="h-4 w-4 text-cerulean shrink-0 mt-0.5" />
              <label htmlFor="line-paste-box" className="min-w-0">
                <span className="block text-[14px] font-bold text-ink leading-snug">
                  วางที่อยู่จากแชท LINE
                </span>
                <span className="block text-[12px] text-[#666662] leading-snug">
                  ระบบช่วยแยกชื่อ / เบอร์โทร / รหัสไปรษณีย์ให้อัตโนมัติ
                </span>
              </label>
            </div>
            <textarea
              id="line-paste-box"
              rows={3}
              value={pasteBox}
              onChange={(e) => setPasteBox(e.target.value)}
              placeholder={"สมชาย ใจดี\n123/4 ถ.สุขุมวิท แขวงคลองเตย กรุงเทพฯ 10110 โทร 081-234-5678"}
              className="w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3.5 py-2.5 text-[16px] sm:text-[13.5px] leading-relaxed focus:bg-white focus:border-cerulean focus:outline-none"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!pasteBox.trim()}
                onClick={parseThaiAddress}
                className="inline-flex h-10 sm:h-9 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-full bg-cerulean-soft px-4 text-[13px] font-semibold text-cerulean hover:bg-cerulean hover:text-white active:scale-[0.99] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                แยกข้อมูลใส่ช่องผู้รับ
              </button>
              {pasteBox ? (
                <button
                  type="button"
                  onClick={() => {
                    setPasteBox("");
                    setParseNotice(null);
                  }}
                  aria-label="ล้างช่องวางข้อความ"
                  className="inline-flex h-10 sm:h-9 items-center justify-center gap-1 rounded-full bg-[#F3F3F0] px-3.5 text-[12.5px] font-medium text-[#555550] hover:bg-[#E7E7E2] transition cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                  ล้าง
                </button>
              ) : null}
            </div>
            {parseNotice ? (
              <div className="flex items-center gap-1.5 rounded-xl bg-sage-soft px-3 py-2 text-[12.5px] font-medium text-sage-dark">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{parseNotice}</span>
              </div>
            ) : null}
          </div>

          {/* Receiver */}
          <div className="card-float p-4 sm:p-5 space-y-3">
            <h2 className="text-[15.5px] font-bold text-ink">ข้อมูลผู้รับ (ปลายทาง)</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[12.5px] font-semibold text-[#4B4B47]">
                  ชื่อ–นามสกุล ผู้รับ
                </label>
                <input
                  type="text"
                  value={receiverName}
                  onChange={(e) => setReceiverName(e.target.value)}
                  placeholder="ชื่อ–นามสกุล ผู้รับ"
                  className="h-11 sm:h-10 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3.5 text-[16px] sm:text-[14px] focus:bg-white focus:border-cerulean focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12.5px] font-semibold text-[#4B4B47]">
                  เบอร์โทรผู้รับ
                </label>
                <input
                  type="tel"
                  inputMode="tel"
                  value={receiverPhone}
                  onChange={(e) => setReceiverPhone(e.target.value)}
                  placeholder="08xxxxxxxx"
                  className="h-11 sm:h-10 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3.5 text-[16px] sm:text-[14px] tabular-nums focus:bg-white focus:border-cerulean focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-semibold text-[#4B4B47]">
                ที่อยู่ผู้รับ
              </label>
              <textarea
                rows={3}
                value={receiverAddress}
                onChange={(e) => setReceiverAddress(e.target.value)}
                placeholder="บ้านเลขที่ หมู่ ถนน ตำบล/แขวง อำเภอ/เขต จังหวัด"
                className="w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3.5 py-2.5 text-[16px] sm:text-[14px] leading-relaxed focus:bg-white focus:border-cerulean focus:outline-none"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[12.5px] font-semibold text-[#4B4B47]">
                  รหัสไปรษณีย์ 5 หลัก
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={5}
                  value={receiverPostal}
                  onChange={(e) =>
                    setReceiverPostal(e.target.value.replace(/\D/g, "").slice(0, 5))
                  }
                  placeholder="10110"
                  className="h-11 sm:h-10 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3.5 text-[16px] sm:text-[14px] font-bold tabular-nums tracking-widest focus:bg-white focus:border-cerulean focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12.5px] font-semibold text-[#4B4B47]">
                  รายการพระ (ไม่บังคับ)
                </label>
                <select
                  value={selectedListingId}
                  onChange={(e) => setSelectedListingId(e.target.value)}
                  className="h-11 sm:h-10 w-full rounded-xl border border-[#DCDCD6] bg-white px-3 text-[16px] sm:text-[13.5px] focus:border-cerulean focus:outline-none"
                >
                  <option value="">-- ไม่ระบุรายการพระ --</option>
                  {listings.map((l) => (
                    <option key={l.id} value={l.id}>
                      #{l.id} {l.stockCode ? `[${l.stockCode}] ` : ""}{l.title.slice(0, 36)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-semibold text-[#4B4B47]">
                หมายเหตุบนกล่อง
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="หมายเหตุบนกล่อง"
                className="h-11 sm:h-10 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3.5 text-[16px] sm:text-[13.5px] focus:bg-white focus:border-cerulean focus:outline-none"
              />
            </div>
          </div>

          {/* Sender */}
          <div className="card-float p-4 sm:p-5 space-y-3">
            <div>
              <h2 className="text-[15.5px] font-bold text-ink">ข้อมูลผู้ส่ง</h2>
              <p className="text-[12px] text-[#666662]">ดึงจากตั้งค่าข้อมูลผู้ขายให้อัตโนมัติ แก้ไขเฉพาะใบนี้ได้</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[12.5px] font-semibold text-[#4B4B47]">
                  ชื่อผู้ส่ง / ชื่อร้าน
                </label>
                <input
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="ชื่อผู้ส่ง / ชื่อร้าน"
                  className="h-11 sm:h-10 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3.5 text-[16px] sm:text-[14px] focus:bg-white focus:border-cerulean focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12.5px] font-semibold text-[#4B4B47]">
                  เบอร์โทรผู้ส่ง
                </label>
                <input
                  type="tel"
                  inputMode="tel"
                  value={senderPhone}
                  onChange={(e) => setSenderPhone(e.target.value)}
                  placeholder="08xxxxxxxx"
                  className="h-11 sm:h-10 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3.5 text-[16px] sm:text-[14px] tabular-nums focus:bg-white focus:border-cerulean focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-semibold text-[#4B4B47]">
                ที่อยู่ผู้ส่ง
              </label>
              <textarea
                rows={2}
                value={senderAddress}
                onChange={(e) => setSenderAddress(e.target.value)}
                placeholder="ที่อยู่ผู้ส่ง"
                className="w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3.5 py-2.5 text-[16px] sm:text-[14px] leading-relaxed focus:bg-white focus:border-cerulean focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* RIGHT: Live Printable Preview */}
        <div className="lg:sticky lg:top-28 space-y-2.5">
          <div className="text-[12.5px] font-semibold text-[#666662] text-center">
            ตัวอย่างก่อนพิมพ์ ({format === "thermal_100x150" ? "100×150 mm Thermal" : "A4"})
          </div>
          <div id="printable-shipping-label" className="py-1">
            {labelContent}
          </div>
          <button
            type="button"
            onClick={handlePrint}
            className="lg:hidden inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand px-5 text-[15px] font-bold text-white shadow-sm hover:bg-brand-dark active:scale-[0.99] transition cursor-pointer"
          >
            <Printer className="h-4.5 w-4.5 shrink-0" />
            พิมพ์ใบจ่าหน้าซอง
          </button>
        </div>
      </div>
    </div>
  );
}
