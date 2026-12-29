"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowUpCircle,
  CheckCircle2,
  Clock,
  Crown,
  ExternalLink,
  Eye,
  Loader2,
  Package,
  PauseCircle,
  Pencil,
  PhoneCall,
  Printer,
  RotateCcw,
  Share2,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type { Listing } from "@/types/collectible";
import type { UserBumpStatus } from "@/lib/bump-quota";
import { formatRelativeThai, formatThb } from "@/lib/format";
import {
  ListingShareModal,
  type ShareSellerInfo,
} from "@/components/ListingShareModal";

interface DashboardListingsManagerProps {
  initialListings: Listing[];
  initialBumpStatus: UserBumpStatus;
  seller: ShareSellerInfo;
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

function formatDurationThai(ms: number): string {
  const totalMinutes = Math.max(1, Math.ceil(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0 && minutes > 0) return `${hours} ชม. ${minutes} นาที`;
  if (hours > 0) return `${hours} ชั่วโมง`;
  return `${minutes} นาที`;
}

function formatThaiClock(targetMs: number): string {
  try {
    const d = new Date(targetMs);
    const now = new Date();
    const fmtDate = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Bangkok",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    const isSameDay = fmtDate.format(d) === fmtDate.format(now);
    const timeStr = new Intl.DateTimeFormat("th-TH", {
      timeZone: "Asia/Bangkok",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(d);
    return isSameDay ? `วันนี้ ${timeStr} น.` : `พรุ่งนี้ ${timeStr} น.`;
  } catch {
    return "";
  }
}

function formatItemPrice(item: Listing): string {
  if (item.priceType === "call") return "โทรสอบถาม";
  if (item.priceType === "show") return "พระโชว์";
  return formatThb(item.priceThb);
}

export function DashboardListingsManager({
  initialListings,
  initialBumpStatus,
  seller,
}: DashboardListingsManagerProps) {
  const [items, setItems] = useState<Listing[]>(initialListings);
  const [bumpStatus, setBumpStatus] = useState<UserBumpStatus>(initialBumpStatus);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Confirmation & Share dialogs
  const [bumpModalItem, setBumpModalItem] = useState<Listing | null>(null);
  const [deleteModalItem, setDeleteModalItem] = useState<Listing | null>(null);
  const [shareModalItem, setShareModalItem] = useState<Listing | null>(null);
  const [dialogNowMs, setDialogNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (!bumpModalItem && !deleteModalItem) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !busyId) {
        setBumpModalItem(null);
        setDeleteModalItem(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [bumpModalItem, deleteModalItem, busyId]);

  function getItemCooldownInfo(item: Listing, nowMs: number): {
    inCooldown: boolean;
    remainingMs: number;
    nextAvailableMs: number;
  } {
    if (bumpStatus.cooldownHours <= 0) {
      return { inCooldown: false, remainingMs: 0, nextAvailableMs: nowMs };
    }
    const lastIso = bumpStatus.itemLastBumpedAt[item.id];
    if (!lastIso) {
      return { inCooldown: false, remainingMs: 0, nextAvailableMs: nowMs };
    }
    const nextAvailableMs =
      Date.parse(lastIso) + bumpStatus.cooldownHours * 60 * 60 * 1000;
    const remainingMs = nextAvailableMs - nowMs;
    return {
      inCooldown: remainingMs > 0,
      remainingMs: Math.max(0, remainingMs),
      nextAvailableMs,
    };
  }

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
      setDeleteModalItem(null);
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

  async function confirmBump(item: Listing) {
    setBusyId(item.id);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/listings/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bump: true }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.bumpStatus) {
        setBumpStatus(data.bumpStatus as UserBumpStatus);
      }
      if (!res.ok) {
        setErrorMsg(data.error || "ดันประกาศไม่สำเร็จ");
        setBumpModalItem(null);
        return;
      }
      const now = new Date().toISOString();
      setItems((prev) =>
        prev.map((x) => (x.id === item.id ? { ...x, lastBumpedAt: now } : x))
      );
      setBumpModalItem(null);
      setNotice(`ดันประกาศ "${item.title}" ขึ้นด้านบนเรียบร้อยแล้ว`);
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete(item: Listing) {
    setBusyId(item.id);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/listings/${item.id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "ลบประกาศไม่สำเร็จ");
        setDeleteModalItem(null);
        return;
      }
      setItems((prev) => prev.filter((x) => x.id !== item.id));
      setDeleteModalItem(null);
      setNotice(`ลบประกาศ "${item.title}" ออกจากหน้าร้านเรียบร้อยแล้ว`);
    } finally {
      setBusyId(null);
    }
  }

  // Computed modal info for bump confirmation dialog
  const bumpModalCooldown = bumpModalItem
    ? getItemCooldownInfo(bumpModalItem, dialogNowMs)
    : null;
  const dailyExhausted =
    bumpStatus.dailyLimit !== null &&
    bumpStatus.remainingToday !== null &&
    bumpStatus.remainingToday <= 0;
  const canConfirmBump =
    Boolean(bumpModalItem) &&
    !dailyExhausted &&
    !(bumpModalCooldown?.inCooldown ?? false);

  return (
    <section className="card-float p-4 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-black/[0.06] pb-3.5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[16px] font-bold text-ink">
              จัดการประกาศของคุณ ({items.length} องค์)
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-cerulean-soft px-2.5 py-0.5 text-[11.5px] font-semibold text-cerulean">
              <ArrowUpCircle className="h-3.5 w-3.5" />
              {bumpStatus.dailyLimit === null
                ? "สิทธิ์ดันฟรี: ไม่จำกัด"
                : `โควต้าดันฟรีวันนี้: เหลือ ${bumpStatus.remainingToday}/${bumpStatus.dailyLimit} ครั้ง`}
            </span>
          </div>
          <p className="text-[12.5px] text-[#666662]">
            สลับสวิตช์เพื่อเปิดขาย/พักประกาศ หรือกดปิดการขายเมื่อปล่อยเช่าแล้ว
          </p>
        </div>
        <Link
          href="/sell"
          className="inline-flex h-10 sm:h-9 w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl sm:rounded-full bg-brand px-4 text-[13.5px] sm:text-[13px] font-semibold text-white hover:bg-brand-dark transition shrink-0"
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
        <div className="space-y-3">
          {items.map((item) => {
            const stockCode = item.attributes.stockCode
              ? String(item.attributes.stockCode)
              : "";
            const isSold = item.status === "sold";
            const expiry = getExpiryMeta(item);
            const isLive = item.status === "active" && !expiry.isExpired;
            const busy = busyId === item.id;
            const thumb = item.media[0]?.url;
            const itemCooldown = getItemCooldownInfo(item, dialogNowMs);

            return (
              <div
                key={item.id}
                className="rounded-2xl bg-[#FAF9F6] p-3.5 sm:p-4 ring-1 ring-black/[0.06] space-y-3"
              >
                {/* Row 1: Status Meta (left) + Open/Pause Switch (right) */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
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
                      <span className="rounded-full bg-white px-2 py-0.5 text-[10.5px] font-semibold text-[#555550] ring-1 ring-black/[0.06] tabular-nums">
                        {stockCode}
                      </span>
                    ) : null}
                    {expiry.label ? (
                      <span
                        className={`text-[11.5px] ${
                          expiry.isExpired
                            ? "font-semibold text-amber-800"
                            : "text-[#787872]"
                        }`}
                      >
                        {expiry.label}
                      </span>
                    ) : (
                      <span className="text-[11.5px] text-[#787872]">
                        อัปเดต {formatRelativeThai(item.lastBumpedAt)}
                      </span>
                    )}
                  </div>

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
                      className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white pl-2.5 pr-1.5 py-1 text-[12px] font-semibold text-ink ring-1 ring-black/[0.08] hover:bg-[#F3F3F0] transition cursor-pointer disabled:opacity-50"
                    >
                      <span className={isLive ? "text-sage-dark" : "text-[#666662]"}>
                        {isLive ? "เปิดขาย" : "พักไว้"}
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
                </div>

                {/* Row 2: Thumbnail + Full Title + Price & Metrics */}
                <div className="flex items-start gap-3.5 min-w-0">
                  <Link
                    href={`/item/${item.id}`}
                    className="h-18 w-18 sm:h-16 sm:w-16 shrink-0 overflow-hidden rounded-xl bg-white ring-1 ring-black/[0.08]"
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
                  <div className="min-w-0 flex-1 space-y-1">
                    <Link
                      href={`/item/${item.id}`}
                      className="block text-[14.5px] font-bold leading-snug text-ink hover:text-cerulean break-words"
                    >
                      {item.title}
                    </Link>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="text-[15px] font-extrabold tabular-nums text-brand">
                        {formatItemPrice(item)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[12px] text-[#666662] tabular-nums">
                        <Eye className="h-3.5 w-3.5 text-[#888882]" />
                        เข้าชม {item.viewCount.toLocaleString("th-TH")}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[12px] text-[#666662] tabular-nums">
                        <PhoneCall className="h-3.5 w-3.5 text-[#888882]" />
                        กดติดต่อ {item.contactClickCount.toLocaleString("th-TH")}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Row 3: Practical Action Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-t border-black/[0.06] pt-3">
                  {/* Primary Actions */}
                  <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
                    {isLive ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setDialogNowMs(Date.now());
                          setBumpModalItem(item);
                        }}
                        className={`inline-flex h-10 sm:h-9 items-center justify-center gap-1.5 rounded-xl px-3.5 text-[13px] font-semibold transition cursor-pointer disabled:opacity-50 ${
                          itemCooldown.inCooldown || dailyExhausted
                            ? "bg-[#EFEFEA] text-[#666662] hover:bg-[#E5E5DF]"
                            : "bg-cerulean-soft text-cerulean hover:bg-cerulean hover:text-white"
                        }`}
                      >
                        {busy ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : itemCooldown.inCooldown ? (
                          <Clock className="h-4 w-4" />
                        ) : (
                          <ArrowUpCircle className="h-4 w-4" />
                        )}
                        <span>
                          {itemCooldown.inCooldown ? "รอคูลดาวน์" : "ดันขึ้นบน (ฟรี)"}
                        </span>
                      </button>
                    ) : isSold ? (
                      <Link
                        href={`/dashboard/shipping-label?listing=${item.id}`}
                        className="inline-flex h-10 sm:h-9 items-center justify-center gap-1.5 rounded-xl bg-cerulean-soft px-3.5 text-[13px] font-semibold text-cerulean hover:bg-cerulean hover:text-white transition"
                      >
                        <Printer className="h-4 w-4" />
                        <span>ใบจ่าหน้า</span>
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleToggleActive(item, false)}
                        className="inline-flex h-10 sm:h-9 items-center justify-center gap-1.5 rounded-xl bg-sage-dark px-3.5 text-[13px] font-semibold text-white hover:brightness-105 transition cursor-pointer disabled:opacity-50"
                      >
                        <RotateCcw className="h-4 w-4" />
                        <span>เปิดขายใหม่</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggleSold(item)}
                      className={`inline-flex h-10 sm:h-9 items-center justify-center gap-1.5 rounded-xl px-3.5 text-[13px] font-semibold transition cursor-pointer disabled:opacity-50 ${
                        isSold
                          ? "bg-sage-soft text-sage-dark hover:bg-sage-dark hover:text-white"
                          : "bg-ink text-white hover:bg-[#2C2C2A]"
                      }`}
                    >
                      {isSold ? (
                        <RotateCcw className="h-4 w-4" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" />
                      )}
                      <span>{isSold ? "เปิดเช่าอีกครั้ง" : "ปิดการขาย"}</span>
                    </button>
                  </div>

                  {/* Secondary Utilities */}
                  <div className="flex items-center justify-between sm:justify-end gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <Link
                        href={`/dashboard/edit/${item.id}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-2.5 sm:px-3 text-[12.5px] font-semibold text-amber-900 ring-1 ring-amber-200 hover:bg-amber-50 transition"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>แก้ไข</span>
                      </Link>
                      <Link
                        href={`/item/${item.id}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-2.5 sm:px-3 text-[12.5px] font-medium text-ink ring-1 ring-black/[0.08] hover:bg-[#F3F3F0] transition"
                      >
                        <ExternalLink className="h-3.5 w-3.5 text-[#666662]" />
                        <span>ดูหน้าจริง</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => setShareModalItem(item)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-cerulean-soft/70 px-2.5 sm:px-3 text-[12.5px] font-semibold text-cerulean ring-1 ring-cerulean/20 hover:bg-cerulean hover:text-white transition cursor-pointer"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                        <span>แชร์</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setDeleteModalItem(item)}
                      aria-label="ลบประกาศ"
                      className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl px-2 text-[12.5px] font-medium text-[#787872] hover:bg-red-50 hover:text-red-600 transition cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span className="sm:hidden">ลบ</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ================================================================ */}
      {/* Dialog 1: Confirm Bump (shows quota reduction + cooldown clearly) */}
      {/* ================================================================ */}
      {bumpModalItem ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="bump-dialog-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-0 sm:p-4 backdrop-blur-xs"
          onClick={() => {
            if (!busyId) setBumpModalItem(null);
          }}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white p-5 sm:p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-cerulean-soft text-cerulean">
                  <ArrowUpCircle className="h-5 w-5" />
                </span>
                <div>
                  <h3 id="bump-dialog-title" className="text-[16.5px] font-bold text-ink">
                    {canConfirmBump ? "ยืนยันการดันประกาศ" : "ยังไม่สามารถดันประกาศนี้ได้"}
                  </h3>
                  <p className="text-[12px] text-[#666662]">
                    แพ็กเกจของคุณ: <strong className="text-ink">{bumpStatus.labelTh}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={Boolean(busyId)}
                onClick={() => setBumpModalItem(null)}
                aria-label="ปิดหน้าต่าง"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#787872] hover:bg-[#F3F3F0] cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Item Preview */}
            <div className="flex items-start gap-3 rounded-xl bg-[#FAF9F6] p-3 ring-1 ring-black/[0.06]">
              {bumpModalItem.media[0]?.url ? (
                <img
                  src={bumpModalItem.media[0].url}
                  alt={bumpModalItem.title}
                  className="h-12 w-12 shrink-0 rounded-lg object-cover ring-1 ring-black/[0.06]"
                />
              ) : null}
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-bold text-ink leading-snug break-words">
                  {bumpModalItem.title}
                </p>
                <p className="text-[13px] font-bold text-brand tabular-nums mt-0.5">
                  {formatItemPrice(bumpModalItem)}
                </p>
              </div>
            </div>

            {/* Impact & Quota Details */}
            {bumpModalCooldown?.inCooldown ? (
              <div className="rounded-xl bg-amber-50 p-3.5 ring-1 ring-amber-200 space-y-2 text-[13px] text-amber-950">
                <div className="flex items-center gap-1.5 font-bold">
                  <Clock className="h-4 w-4 text-amber-700 shrink-0" />
                  <span>องค์นี้ยังติดระยะเวลารอ (Cooldown)</span>
                </div>
                <p className="leading-relaxed">
                  คุณเพิ่งดันประกาศนี้ไปไม่นาน — ต้องรออีก{" "}
                  <strong>{formatDurationThai(bumpModalCooldown.remainingMs)}</strong>{" "}
                  (ประมาณ <strong>{formatThaiClock(bumpModalCooldown.nextAvailableMs)}</strong>)
                  จึงจะดันองค์นี้ซ้ำได้อีกครั้ง
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Link
                    href="/dashboard/boost"
                    onClick={() => setBumpModalItem(null)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-amber-600 px-3 text-[12px] font-semibold text-white hover:bg-amber-700"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    ปักหมุดแนะนำทันที
                  </Link>
                  <Link
                    href="/pricing"
                    onClick={() => setBumpModalItem(null)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-white px-3 text-[12px] font-semibold text-amber-950 ring-1 ring-amber-300 hover:bg-amber-100/60"
                  >
                    <Crown className="h-3.5 w-3.5" />
                    ลดเวลารอด้วยแพ็กเกจสูงขึ้น
                  </Link>
                </div>
              </div>
            ) : dailyExhausted ? (
              <div className="rounded-xl bg-amber-50 p-3.5 ring-1 ring-amber-200 space-y-2 text-[13px] text-amber-950">
                <div className="flex items-center gap-1.5 font-bold">
                  <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" />
                  <span>โควต้าดันประกาศวันนี้หมดแล้ว</span>
                </div>
                <p className="leading-relaxed">
                  คุณใช้สิทธิ์ดันประกาศครบ{" "}
                  <strong>
                    {bumpStatus.usedToday}/{bumpStatus.dailyLimit} ครั้ง
                  </strong>{" "}
                  สำหรับวันนี้แล้ว — โควต้าจะรีเซ็ตใหม่เวลา <strong>00:00 น.</strong>{" "}
                  (อีกประมาณ{" "}
                  <strong>
                    {formatDurationThai(Date.parse(bumpStatus.nextResetAt) - dialogNowMs)}
                  </strong>
                  )
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Link
                    href="/pricing"
                    onClick={() => setBumpModalItem(null)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-amber-600 px-3 text-[12px] font-semibold text-white hover:bg-amber-700"
                  >
                    <Crown className="h-3.5 w-3.5" />
                    อัปเกรดเพิ่มสิทธิ์ดัน/วัน
                  </Link>
                  <Link
                    href="/dashboard/boost"
                    onClick={() => setBumpModalItem(null)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-white px-3 text-[12px] font-semibold text-amber-950 ring-1 ring-amber-300 hover:bg-amber-100/60"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    ซื้อแพ็กปักหมุดแนะนำ
                  </Link>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-[#F4F9FB] p-3.5 ring-1 ring-cerulean-line/60 space-y-2.5 text-[13px] text-[#2E2E2B]">
                <p className="font-bold text-cerulean">
                  สิ่งที่เกิดขึ้นหลังจากกดยืนยัน:
                </p>
                <ul className="space-y-2">
                  <li className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-cerulean" />
                    <span>
                      ประกาศนี้จะเด้งขึ้นบนสุดในกลุ่มแพ็กเกจ{" "}
                      <strong>{bumpStatus.labelTh}</strong> และอัปเดตเวลาเป็น &ldquo;เมื่อสักครู่&rdquo;
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-cerulean" />
                    {bumpStatus.dailyLimit === null ? (
                      <span>
                        โควต้าดันวันนี้: <strong className="text-sage-dark">ไม่จำกัด</strong>{" "}
                        (สิทธิ์ Admin)
                      </span>
                    ) : (
                      <span>
                        โควต้าดันประกาศวันนี้จะลดลง:{" "}
                        <strong className="tabular-nums">
                          {bumpStatus.remainingToday}/{bumpStatus.dailyLimit}
                        </strong>{" "}
                        →{" "}
                        <strong className="text-brand tabular-nums">
                          เหลือ {Math.max(0, (bumpStatus.remainingToday ?? 1) - 1)}/
                          {bumpStatus.dailyLimit} ครั้ง
                        </strong>{" "}
                        <span className="text-[12px] text-[#666662]">(รีเซ็ต 00:00 น.)</span>
                      </span>
                    )}
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-cerulean" />
                    {bumpStatus.cooldownHours === 0 ? (
                      <span>
                        ระยะเวลารอ (Cooldown): <strong>ไม่มี</strong>
                      </span>
                    ) : (
                      <span>
                        องค์นี้จะติดคูลดาวน์ <strong>{bumpStatus.cooldownHours} ชั่วโมง</strong>{" "}
                        — ดันองค์นี้ซ้ำได้อีกครั้ง{" "}
                        <strong>
                          {formatThaiClock(
                            dialogNowMs + bumpStatus.cooldownHours * 60 * 60 * 1000
                          )}
                        </strong>
                      </span>
                    )}
                  </li>
                </ul>
              </div>
            )}

            {/* Footer Buttons */}
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={Boolean(busyId)}
                onClick={() => setBumpModalItem(null)}
                className="inline-flex h-10 flex-1 sm:flex-none items-center justify-center rounded-xl bg-[#F3F3F0] px-4 text-[13.5px] font-semibold text-ink hover:bg-[#E7E7E2] transition cursor-pointer disabled:opacity-50"
              >
                {canConfirmBump ? "ยกเลิก" : "ปิดหน้าต่าง"}
              </button>
              {canConfirmBump ? (
                <button
                  type="button"
                  disabled={busyId === bumpModalItem.id}
                  onClick={() => confirmBump(bumpModalItem)}
                  className="inline-flex h-10 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl bg-cerulean px-5 text-[13.5px] font-semibold text-white hover:brightness-105 transition cursor-pointer disabled:opacity-50"
                >
                  {busyId === bumpModalItem.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ArrowUpCircle className="h-4 w-4" />
                  )}
                  <span>ยืนยันดันประกาศ</span>
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {/* ================================================================ */}
      {/* Dialog 2: Confirm Delete (replaces browser window.confirm)       */}
      {/* ================================================================ */}
      {deleteModalItem ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-0 sm:p-4 backdrop-blur-xs"
          onClick={() => {
            if (!busyId) setDeleteModalItem(null);
          }}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white p-5 sm:p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                  <Trash2 className="h-5 w-5" />
                </span>
                <div>
                  <h3 id="delete-dialog-title" className="text-[16.5px] font-bold text-ink">
                    ยืนยันลบประกาศนี้จริงหรือไม่?
                  </h3>
                  <p className="text-[12px] text-red-600 font-medium">
                    ประกาศจะถูกนำออกจากหน้าร้านทันทีและกู้คืนเองไม่ได้
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={Boolean(busyId)}
                onClick={() => setDeleteModalItem(null)}
                aria-label="ปิดหน้าต่าง"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#787872] hover:bg-[#F3F3F0] cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Item Preview */}
            <div className="flex items-start gap-3 rounded-xl bg-[#FAF9F6] p-3 ring-1 ring-black/[0.06]">
              {deleteModalItem.media[0]?.url ? (
                <img
                  src={deleteModalItem.media[0].url}
                  alt={deleteModalItem.title}
                  className="h-12 w-12 shrink-0 rounded-lg object-cover ring-1 ring-black/[0.06]"
                />
              ) : null}
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-bold text-ink leading-snug break-words">
                  {deleteModalItem.title}
                </p>
                <p className="text-[13px] font-bold text-brand tabular-nums mt-0.5">
                  {formatItemPrice(deleteModalItem)}
                </p>
              </div>
            </div>

            {/* Safer alternative tip when listing is currently active */}
            {deleteModalItem.status === "active" ? (
              <div className="rounded-xl bg-amber-50/80 p-3 ring-1 ring-amber-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12.5px] text-amber-950">
                <span>
                  หากแค่อยากหยุดขายชั่วคราว แนะนำ <strong>พักประกาศไว้</strong> เพื่อเก็บรูปและข้อมูลไว้เปิดขายทีหลังได้ครับ
                </span>
                <button
                  type="button"
                  disabled={busyId === deleteModalItem.id}
                  onClick={() => handleToggleActive(deleteModalItem, true)}
                  className="inline-flex h-8 shrink-0 items-center justify-center gap-1 rounded-lg bg-white px-3 text-[12px] font-semibold text-amber-950 ring-1 ring-amber-300 hover:bg-amber-100/70 transition cursor-pointer disabled:opacity-50"
                >
                  <PauseCircle className="h-3.5 w-3.5" />
                  <span>พักประกาศแทน</span>
                </button>
              </div>
            ) : null}

            {/* Footer Buttons */}
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={Boolean(busyId)}
                onClick={() => setDeleteModalItem(null)}
                className="inline-flex h-10 flex-1 sm:flex-none items-center justify-center rounded-xl bg-[#F3F3F0] px-4 text-[13.5px] font-semibold text-ink hover:bg-[#E7E7E2] transition cursor-pointer disabled:opacity-50"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={busyId === deleteModalItem.id}
                onClick={() => confirmDelete(deleteModalItem)}
                className="inline-flex h-10 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl bg-red-600 px-5 text-[13.5px] font-semibold text-white hover:bg-red-700 transition cursor-pointer disabled:opacity-50"
              >
                {busyId === deleteModalItem.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
                <span>ยืนยันลบจริง</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {/* ================================================================ */}
      {/* Dialog 3: Share Card Preview + Download + Direct Share           */}
      {/* ================================================================ */}
      {shareModalItem ? (
        <ListingShareModal
          listing={shareModalItem}
          seller={seller}
          onClose={() => setShareModalItem(null)}
        />
      ) : null}
    </section>
  );
}
