"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Sparkles, Star, Upload } from "lucide-react";
import { BOOST_PACKS, type BoostPackKey } from "@/lib/boost-packs";
import { formatThb } from "@/lib/format";

interface ListingOption {
  id: string;
  title: string;
  isFeatured: boolean;
}

interface OrderRow {
  id: string;
  listingCode: string;
  listingTitle: string;
  packKey: string;
  amountThb: number;
  status: string;
  autoVerified: boolean;
  createdAt: string;
}

export function BoostCheckoutClient({
  listings,
  initialListingId,
}: {
  listings: ListingOption[];
  initialListingId?: string;
}) {
  const [selectedListing, setSelectedListing] = useState(
    initialListingId || listings[0]?.id || ""
  );
  const [packKey, setPackKey] = useState<BoostPackKey>("featured_7d");
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [accountName, setAccountName] = useState("SiamXO");
  const [promptPayDisplay, setPromptPayDisplay] = useState("");
  const [promptPayConfigured, setPromptPayConfigured] = useState(false);
  const [autoVerifyEnabled, setAutoVerifyEnabled] = useState(false);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [slipFile, setSlipFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function refreshPack(nextPack: BoostPackKey) {
    const res = await fetch(`/api/boost?pack=${encodeURIComponent(nextPack)}`);
    if (!res.ok) return;
    const data = await res.json();
    setQrDataUrl(data.qrDataUrl ?? null);
    setAccountName(data.accountName ?? "SiamXO");
    setPromptPayDisplay(data.promptPayDisplay ?? "");
    setPromptPayConfigured(Boolean(data.promptPayConfigured));
    setAutoVerifyEnabled(Boolean(data.autoVerifyEnabled));
    setOrders(data.orders ?? []);
  }

  useEffect(() => {
    void refreshPack(packKey);
  }, [packKey]);

  const activePack = BOOST_PACKS.find((p) => p.key === packKey) ?? BOOST_PACKS[1];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedListing) {
      setErrorMsg("กรุณาเลือกประกาศที่ต้องการดัน");
      return;
    }
    if (!slipFile) {
      setErrorMsg("กรุณาแนบรูปสลิปโอนเงิน");
      return;
    }
    setSubmitting(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      const fd = new FormData();
      fd.append("listingId", selectedListing);
      fd.append("packKey", packKey);
      fd.append("slip", slipFile);
      const res = await fetch("/api/boost", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "ส่งคำขอไม่สำเร็จ");
        return;
      }
      setSlipFile(null);
      setNotice(
        data.autoVerified
          ? "ตรวจสลิปอัตโนมัติสำเร็จ! ดันประกาศของคุณเรียบร้อยแล้ว"
          : "ส่งสลิปเรียบร้อยแล้ว — ทีมงานจะตรวจสอบและเปิดสิทธิ์ให้โดยเร็วครับ"
      );
      await refreshPack(packKey);
    } finally {
      setSubmitting(false);
    }
  }

  if (listings.length === 0) {
    return (
      <div className="card-float p-8 text-center space-y-3">
        <p className="text-[15px] font-semibold text-ink">
          ยังไม่มีประกาศที่เปิดเช่าอยู่ในร้าน
        </p>
        <Link
          href="/sell"
          className="inline-flex h-10 items-center rounded-full bg-brand px-5 text-[14px] font-semibold text-white"
        >
          ลงประกาศก่อน
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {notice ? (
        <div className="flex items-center gap-2 rounded-xl bg-sage-soft px-4 py-3 text-[14px] font-medium text-sage-dark">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>{notice}</span>
        </div>
      ) : null}
      {errorMsg ? (
        <div className="rounded-xl bg-red-50 px-4 py-3 text-[14px] font-medium text-red-700">
          {errorMsg}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-start">
        <div className="space-y-4">
          <div className="card-float p-5 space-y-2.5">
            <label className="text-[14.5px] font-bold text-ink">
              1. เลือกประกาศที่ต้องการโปรโมต
            </label>
            <select
              value={selectedListing}
              onChange={(e) => setSelectedListing(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#DCDCD6] bg-white px-3 text-[14px]"
            >
              {listings.map((l) => (
                <option key={l.id} value={l.id}>
                  #{l.id} {l.isFeatured ? "★ " : ""}{l.title}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2.5">
            <div className="text-[14.5px] font-bold text-ink">
              2. เลือกแพ็กโปรโมต / ปักหมุดแนะนำ
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {BOOST_PACKS.map((p) => {
                const selected = p.key === packKey;
                return (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => setPackKey(p.key)}
                    className={`card-float p-4 text-left space-y-1 transition cursor-pointer ${
                      selected ? "ring-2 ring-brand bg-brand-soft/30" : "hover:bg-[#FAF9F7]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[14px] font-bold text-ink flex items-center gap-1">
                        {p.featuredDays > 0 ? (
                          <Star className="h-3.5 w-3.5 text-sage-dark fill-sage-dark" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5 text-cerulean" />
                        )}
                        {p.labelTh}
                      </span>
                      {p.badge ? (
                        <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-white">
                          {p.badge}
                        </span>
                      ) : null}
                    </div>
                    <p className="text-[12.5px] text-[#555550]">{p.description}</p>
                    <div className="pt-1 text-xl font-extrabold text-brand tabular-nums">
                      {formatThb(p.priceThb)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* PromptPay QR & Slip Upload */}
        <form onSubmit={handleSubmit} className="card-float p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-bold text-ink">3. ชำระเงิน PromptPay</h2>
            <span className="text-xl font-extrabold text-brand tabular-nums">
              {formatThb(activePack.priceThb)}
            </span>
          </div>

          {promptPayConfigured && qrDataUrl ? (
            <div className="rounded-2xl bg-[#F7F7F4] p-4 text-center space-y-2">
              <img
                src={qrDataUrl}
                alt="PromptPay QR"
                className="mx-auto h-52 w-52 rounded-xl bg-white p-2 ring-1 ring-black/[0.06]"
              />
              <div className="text-[13px] font-bold text-ink">{accountName}</div>
              <div className="text-[12px] text-[#666662] tabular-nums">
                PromptPay: {promptPayDisplay}
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-[13px] text-amber-950">
              ยังไม่ได้ตั้งค่า <code>PROMPTPAY_ID</code> ในระบบ — เมื่อตั้งค่าแล้ว QR Code ยอดเป๊ะจะขึ้นอัตโนมัติครับ
            </div>
          )}

          {autoVerifyEnabled ? (
            <div className="rounded-xl bg-sage-soft px-3.5 py-2 text-[12px] font-semibold text-sage-dark">
              รองรับตรวจสลิปอัตโนมัติ 24 ชม. — อนุมัติทันทีหลังแนบสลิป
            </div>
          ) : null}

          <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#C8C8C0] bg-[#FAFAFA] px-4 py-5 text-center cursor-pointer hover:border-cerulean transition">
            <Upload className="h-5 w-5 text-cerulean mb-1" />
            <span className="text-[13.5px] font-semibold text-ink">
              {slipFile ? slipFile.name : "แนบรูปสลิปการโอนเงิน"}
            </span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => setSlipFile(e.target.files?.[0] ?? null)}
            />
          </label>

          <button
            type="submit"
            disabled={submitting || !slipFile}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-brand text-[14.5px] font-bold text-white hover:bg-brand-dark cursor-pointer disabled:opacity-60"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            แจ้งโอนและเปิดสิทธิ์ดันประกาศ
          </button>
        </form>
      </div>

      {/* History */}
      {orders.length > 0 ? (
        <section className="card-float p-5 space-y-3">
          <h2 className="text-[15.5px] font-bold text-ink">ประวัติคำสั่งซื้อดันประกาศ</h2>
          <div className="divide-y divide-black/[0.06] text-[13.5px]">
            {orders.map((o) => (
              <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div className="min-w-0">
                  <span className="font-mono text-[12px] text-[#787872]">#{o.listingCode}</span>{" "}
                  <span className="font-semibold text-ink">{o.listingTitle}</span>{" "}
                  <span className="text-[#666662]">({o.packKey})</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-bold tabular-nums">{formatThb(o.amountThb)}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      o.status === "approved"
                        ? "bg-sage-soft text-sage-dark"
                        : o.status === "rejected"
                        ? "bg-red-100 text-red-700"
                        : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    {o.status}
                    {o.autoVerified ? " (Auto)" : ""}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
