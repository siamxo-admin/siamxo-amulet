"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowUpCircle,
  CheckCircle2,
  ExternalLink,
  Eye,
  Loader2,
  Package,
  Pencil,
  PhoneCall,
  Printer,
  RotateCcw,
  Trash2,
} from "lucide-react";
import type { Listing } from "@/types/collectible";
import { formatRelativeThai, formatThb } from "@/lib/format";

interface DashboardListingsManagerProps {
  initialListings: Listing[];
}

function getExpiryMeta(item: Listing): { isExpired: boolean; label: string } {
  if (item.status === "sold") return { isExpired: false, label: "" };
  if (item.status === "paused") {
    return { isExpired: false, label: "พักประกาศไว้ · เปิดสวิตช์เพื่อขายใหม่" };
  }
  if (!item.expiresAt) return { isExpired: false, label: "" };
  const diffMs = Date.parse(item.expiresAt) - Date.now();
  if (!Number.isFinite(diffMs)) return { isExpired: false, label: "" };
  if (diffMs <= 0) {
    return { isExpired: true, label: "ครบกำหนดแสดงผล · เปิดสวิตช์เพื่อขายใหม่" };
  }
  const daysLeft = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  return { isExpired: false, label: `เหลือแสดง ${daysLeft} วัน` };
}

export function DashboardListingsManager({
  initialListings,
}: DashboardListingsManagerProps) {
  const [items, setItems] = useState<Listing[]>(initialListings);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleToggleActive(item: Listing, currentlyLive: boolean) {
    const nextStatus = currentlyLive ? "paused" : "active";
    setBusyId(item.id);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/listings/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "เปลี่ยนสถานะประกาศไม่สำเร็จ");
        return;
      }
      const now = new Date().toISOString();
      setItems((prev) =>
        prev.map((x) =>
          x.id === item.id
            ? {
                ...x,
                status: nextStatus,
                expiresAt: data.expiresAt ?? x.expiresAt,
                lastBumpedAt: nextStatus === "active" ? now : x.lastBumpedAt,
              }
            : x
        )
      );
      setNotice(
        nextStatus === "active"
          ? `เปิดขาย "${item.title}" และต่ออายุแสดงผลเรียบร้อยแล้ว`
          : `พักประกาศ "${item.title}" ชั่วคราวแล้ว (กดสวิตช์เปิดขายใหม่ได้ทุกเมื่อ)`
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleSold(item: Listing) {
    const nextStatus = item.status === "sold" ? "active" : "sold";
    setBusyId(item.id);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/listings/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "อัปเดตสถานะไม่สำเร็จ");
        return;
      }
      setItems((prev) =>
        prev.map((x) =>
          x.id === item.id
            ? {
                ...x,
                status: nextStatus,
                expiresAt: data.expiresAt ?? x.expiresAt,
              }
            : x
        )
      );
      setNotice(
        nextStatus === "sold"
          ? `ทำเครื่องหมาย "${item.title}" เป็นปิดการขายแล้ว`
          : `เปิดเช่า "${item.title}" อีกครั้งแล้ว`
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleBump(item: Listing) {
    setBusyId(item.id);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/listings/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bump: true }),
      });
      if (!res.ok) return;
      const now = new Date().toISOString();
      setItems((prev) =>
        prev.map((x) => (x.id === item.id ? { ...x, lastBumpedAt: now } : x))
      );
      setNotice(`ดันประกาศ "${item.title}" ขึ้นด้านบนเรียบร้อย`);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(item: Listing) {
    if (!window.confirm(`ยืนยันนำประกาศ "${item.title}" ออกจากหน้าร้าน?`)) return;
    setBusyId(item.id);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/listings/${item.id}`, { method: "DELETE" });
      if (!res.ok) return;
      setItems((prev) => prev.filter((x) => x.id !== item.id));
      setNotice(`ลบประกาศ "${item.title}" เรียบร้อยแล้ว`);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="card-float p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] pb-3.5">
        <div>
          <h2 className="text-[16px] font-bold text-ink">
            จัดการประกาศของคุณ ({items.length} องค์)
          </h2>
          <p className="text-[12.5px] text-[#666662] mt-0.5">
            สลับสวิตช์เพื่อเปิดขาย/พักประกาศ หรือกดปิดการขายเมื่อปล่อยเช่าแล้ว
          </p>
        </div>
        <Link
          href="/sell"
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-brand px-4 text-[13px] font-semibold text-white hover:bg-brand-dark transition"
        >
          + ลงประกาศเพิ่ม
        </Link>
      </div>

      {notice ? (
        <div className="flex items-center gap-2 rounded-xl bg-sage-soft px-4 py-2.5 text-[13px] font-medium text-sage-dark">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      ) : null}

      {errorMsg ? (
        <div className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-2.5 text-[13px] font-medium text-red-700">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      {items.length === 0 ? (
        <div className="rounded-2xl bg-[#F5F5F3] px-6 py-10 text-center space-y-2">
          <Package className="mx-auto h-8 w-8 text-[#888882]" />
          <p className="text-[14.5px] font-semibold text-ink">ยังไม่มีประกาศในร้านของคุณ</p>
          <p className="text-[13px] text-[#666662]">
            เริ่มลงพระองค์แรกฟรีได้เลย — ระบบจะดึงเบอร์โทรและ LINE ID ที่ตั้งค่าไว้ให้อัตโนมัติ
          </p>
        </div>
      ) : (
        <div className="divide-y divide-black/[0.06]">
          {items.map((item) => {
            const stockCode = item.attributes.stockCode
              ? String(item.attributes.stockCode)
              : "";
            const isSold = item.status === "sold";
            const expiry = getExpiryMeta(item);
            const isLive = item.status === "active" && !expiry.isExpired;
            const busy = busyId === item.id;
            const thumb = item.media[0]?.url;

            return (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <Link
                    href={`/item/${item.id}`}
                    className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#F5F5F3] ring-1 ring-black/[0.06]"
                  >
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={item.title}
                        className={`h-full w-full object-cover ${!isLive && !isSold ? "opacity-55 grayscale-[30%]" : ""}`}
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-[#888882]">
                        ไม่มีรูป
                      </div>
                    )}
                  </Link>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                          isSold
                            ? "bg-ink/85 text-white"
                            : isLive
                            ? "bg-sage-soft text-sage-dark"
                            : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        {isSold
                          ? "ปิดการขายแล้ว"
                          : isLive
                          ? "เปิดเช่าอยู่"
                          : expiry.isExpired
                          ? "หมดอายุ · ซ่อนอยู่"
                          : "พักประกาศไว้"}
                      </span>
                      {stockCode ? (
                        <span className="rounded-full bg-[#F3F3F0] px-2 py-0.5 text-[10.5px] font-semibold text-[#555550] tabular-nums">
                          {stockCode}
                        </span>
                      ) : null}
                      {expiry.label ? (
                        <span
                          className={`text-[11.5px] ${
                            expiry.isExpired
                              ? "font-semibold text-amber-800"
                              : "text-[#888882]"
                          }`}
                        >
                          {expiry.label}
                        </span>
                      ) : (
                        <span className="text-[11.5px] text-[#888882]">
                          อัปเดต {formatRelativeThai(item.lastBumpedAt)}
                        </span>
                      )}
                    </div>
                    <Link
                      href={`/item/${item.id}`}
                      className="block truncate text-[14.5px] font-bold text-ink hover:text-cerulean"
                    >
                      {item.title}
                    </Link>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="text-[14px] font-bold tabular-nums text-brand">
                        {item.priceType === "call"
                          ? "โทรสอบถาม"
                          : item.priceType === "show"
                          ? "พระโชว์"
                          : formatThb(item.priceThb)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11.5px] text-[#666662] tabular-nums">
                        <Eye className="h-3.5 w-3.5 text-[#888882]" />
                        เข้าชม {item.viewCount.toLocaleString("th-TH")}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11.5px] text-[#666662] tabular-nums">
                        <PhoneCall className="h-3.5 w-3.5 text-[#888882]" />
                        กดติดต่อ {item.contactClickCount.toLocaleString("th-TH")}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {/* Toggle Switch for Open / Pause / Relist */}
                  {!isSold ? (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isLive}
                      disabled={busy}
                      onClick={() => handleToggleActive(item, isLive)}
                      title={
                        isLive
                          ? "ปิดสวิตช์เพื่อพักประกาศชั่วคราว"
                          : "เปิดสวิตช์เพื่อเปิดขายใหม่และต่ออายุประกาศ"
                      }
                      className="inline-flex items-center gap-2 rounded-full bg-[#F5F5F3] pl-2.5 pr-1.5 py-1 text-[12px] font-semibold text-ink hover:bg-[#ECECE8] transition cursor-pointer disabled:opacity-50"
                    >
                      <span className={isLive ? "text-sage-dark" : "text-[#666662]"}>
                        {isLive ? "เปิดขาย" : "เปิดขายใหม่"}
                      </span>
                      <span
                        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                          isLive ? "bg-sage-dark" : "bg-[#C8C8C0]"
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                            isLive ? "translate-x-4.5" : "translate-x-0.5"
                          }`}
                        />
                      </span>
                    </button>
                  ) : null}

                  {isSold ? (
                    <Link
                      href={`/dashboard/shipping-label?listing=${item.id}`}
                      className="inline-flex h-8 items-center gap-1 rounded-full bg-cerulean-soft px-3 text-[12px] font-semibold text-cerulean hover:bg-cerulean hover:text-white transition"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      ใบจ่าหน้า
                    </Link>
                  ) : null}
                  <Link
                    href={`/dashboard/edit/${item.id}`}
                    className="inline-flex h-8 items-center gap-1 rounded-full bg-amber-50 px-3 text-[12px] font-semibold text-amber-900 hover:bg-amber-100 transition"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    แก้ไข
                  </Link>
                  <Link
                    href={`/item/${item.id}`}
                    className="inline-flex h-8 items-center gap-1 rounded-full bg-[#F3F3F0] px-3 text-[12px] font-medium text-ink hover:bg-[#E7E7E2] transition"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    ดูหน้าจริง
                  </Link>
                  {isLive ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleBump(item)}
                      className="inline-flex h-8 items-center gap-1 rounded-full bg-cerulean-soft px-3 text-[12px] font-semibold text-cerulean hover:bg-cerulean hover:text-white transition cursor-pointer disabled:opacity-50"
                    >
                      {busy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ArrowUpCircle className="h-3.5 w-3.5" />
                      )}
                      ดันประกาศ
                    </button>
                  ) : null}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleToggleSold(item)}
                    className={`inline-flex h-8 items-center gap-1 rounded-full px-3 text-[12px] font-semibold transition cursor-pointer disabled:opacity-50 ${
                      isSold
                        ? "bg-sage-soft text-sage-dark hover:bg-sage-dark hover:text-white"
                        : "bg-ink text-white hover:bg-[#2C2C2A]"
                    }`}
                  >
                    {isSold ? (
                      <RotateCcw className="h-3.5 w-3.5" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    {isSold ? "เปิดเช่าอีก" : "ปิดการขาย"}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDelete(item)}
                    aria-label="ลบประกาศ"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F3F0] text-[#666662] hover:bg-red-50 hover:text-red-600 transition cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
