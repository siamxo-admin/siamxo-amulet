"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowUpCircle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Package,
  RotateCcw,
  Trash2,
} from "lucide-react";
import type { Listing } from "@/types/collectible";
import { formatRelativeThai, formatThb } from "@/lib/format";

interface DashboardListingsManagerProps {
  initialListings: Listing[];
}

export function DashboardListingsManager({
  initialListings,
}: DashboardListingsManagerProps) {
  const [items, setItems] = useState<Listing[]>(initialListings);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleToggleSold(item: Listing) {
    const nextStatus = item.status === "sold" ? "active" : "sold";
    setBusyId(item.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/listings/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) return;
      setItems((prev) =>
        prev.map((x) => (x.id === item.id ? { ...x, status: nextStatus } : x))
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
            กดปิดการขายเมื่อปล่อยเช่าแล้ว ดันประกาศ หรือเปิดดูหน้าจริงได้จากที่นี่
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
                        className="h-full w-full object-cover"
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
                            : "bg-sage-soft text-sage-dark"
                        }`}
                      >
                        {isSold ? "ปิดการขายแล้ว" : "เปิดเช่าอยู่"}
                      </span>
                      {stockCode ? (
                        <span className="rounded-full bg-[#F3F3F0] px-2 py-0.5 text-[10.5px] font-semibold text-[#555550] tabular-nums">
                          {stockCode}
                        </span>
                      ) : null}
                      <span className="text-[11.5px] text-[#888882]">
                        อัปเดต {formatRelativeThai(item.lastBumpedAt)}
                      </span>
                    </div>
                    <Link
                      href={`/item/${item.id}`}
                      className="block truncate text-[14.5px] font-bold text-ink hover:text-cerulean"
                    >
                      {item.title}
                    </Link>
                    <div className="text-[14px] font-bold tabular-nums text-brand">
                      {item.priceType === "call"
                        ? "โทรสอบถาม"
                        : item.priceType === "show"
                        ? "พระโชว์"
                        : formatThb(item.priceThb)}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <Link
                    href={`/item/${item.id}`}
                    className="inline-flex h-8 items-center gap-1 rounded-full bg-[#F3F3F0] px-3 text-[12px] font-medium text-ink hover:bg-[#E7E7E2] transition"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    ดูหน้าจริง
                  </Link>
                  {!isSold ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleBump(item)}
                      className="inline-flex h-8 items-center gap-1 rounded-full bg-cerulean-soft px-3 text-[12px] font-semibold text-cerulean hover:bg-cerulean hover:text-white transition cursor-pointer disabled:opacity-50"
                    >
                      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowUpCircle className="h-3.5 w-3.5" />}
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
                    {isSold ? <RotateCcw className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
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
