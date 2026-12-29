"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Search,
  Star,
} from "lucide-react";
import { amuletVerticalConfig } from "@/config/verticals/amulet";
import { formatThb } from "@/lib/format";

interface AdminListingRow {
  uuid: string;
  id: string;
  title: string;
  priceThb: number;
  priceType: string;
  status: string;
  province: string;
  isFeatured: boolean;
  featuredUntil: string | null;
  viewCount: number;
  contactClickCount: number;
  entitySlug: string;
  entityName: string;
  thumbUrl: string;
  sellerName: string;
  sellerSlug: string;
  sellerVisibility: string;
  createdAt: string;
}

export function AdminListingsClient() {
  const [items, setItems] = useState<AdminListingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const categoryEntities = useMemo(
    () => amuletVerticalConfig.entities.filter((e) => e.entityType !== "monk"),
    []
  );

  const loadListings = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const sp = new URLSearchParams();
      if (q.trim()) sp.set("q", q.trim());
      if (statusFilter) sp.set("status", statusFilter);
      if (featuredOnly) sp.set("featured", "1");
      const res = await fetch(`/api/admin/listings?${sp.toString()}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "โหลดรายการประกาศไม่สำเร็จ");
        return;
      }
      setItems(data.listings ?? []);
    } finally {
      setLoading(false);
    }
  }, [q, statusFilter, featuredOnly]);

  useEffect(() => {
    void loadListings();
  }, [loadListings]);

  async function patchListing(
    item: AdminListingRow,
    payload: Record<string, unknown>,
    successText: string
  ) {
    setBusyId(item.uuid);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/listings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uuid: item.uuid, ...payload }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "ดำเนินการไม่สำเร็จ");
        return;
      }
      setItems((prev) =>
        prev.map((x) => {
          if (x.uuid !== item.uuid) return x;
          return {
            ...x,
            status: typeof payload.status === "string" ? payload.status : x.status,
            isFeatured:
              typeof payload.isFeatured === "boolean"
                ? payload.isFeatured
                : x.isFeatured,
            entitySlug:
              typeof payload.entitySlug === "string"
                ? payload.entitySlug
                : x.entitySlug,
          };
        })
      );
      setNotice(successText);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      {/* Filter Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void loadListings();
        }}
        className="card-float p-4 flex flex-col sm:flex-row flex-wrap gap-2.5 items-stretch sm:items-center"
      >
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#888882]" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ค้นหาชื่อรุ่น หรือรหัสประกาศ (#100001)..."
            className="h-10 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] pl-9 pr-3 text-[14px] focus:border-cerulean focus:bg-white focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-xl border border-[#DCDCD6] bg-white px-3 text-[13.5px]"
        >
          <option value="">ทุกสถานะประกาศ</option>
          <option value="active">เปิดเช่าอยู่</option>
          <option value="paused">พักประกาศ</option>
          <option value="sold">ปิดการขายแล้ว</option>
          <option value="flagged">ถูกรายงาน (flagged)</option>
          <option value="hidden">ซ่อน / ลบโดยผู้ดูแล</option>
        </select>
        <label className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#F3F3F0] px-3 text-[13px] font-medium text-ink cursor-pointer">
          <input
            type="checkbox"
            checked={featuredOnly}
            onChange={(e) => setFeaturedOnly(e.target.checked)}
            className="h-4 w-4 accent-sage-dark"
          />
          เฉพาะที่ปักหมุดแนะนำ
        </label>
        <button
          type="submit"
          className="inline-flex h-10 items-center justify-center rounded-xl bg-ink px-5 text-[13.5px] font-semibold text-white hover:bg-[#2C2C2A] cursor-pointer"
        >
          ค้นหา
        </button>
      </form>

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

      {/* Listings Table/Cards */}
      <div className="space-y-2.5">
        {loading ? (
          <div className="card-float flex items-center justify-center py-12 gap-2 text-[#666662]">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>กำลังโหลดประกาศทั้งหมด...</span>
          </div>
        ) : items.length === 0 ? (
          <div className="card-float py-12 text-center text-[14px] text-[#666662]">
            ไม่พบประกาศตามเงื่อนไขที่ค้นหา
          </div>
        ) : (
          items.map((item) => {
            const busy = busyId === item.uuid;
            return (
              <div
                key={item.uuid}
                className={`card-float p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
                  item.status === "hidden" ? "opacity-75 bg-[#FAFAFA]" : ""
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#F3F3F0] ring-1 ring-black/[0.06]">
                    {item.thumbUrl ? (
                      <img
                        src={item.thumbUrl}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[11px] text-[#888882]">
                        ไม่มีรูป
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="font-mono text-[#787872]">#{item.id}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-semibold ${
                          item.status === "active"
                            ? "bg-sage-soft text-sage-dark"
                            : item.status === "sold"
                            ? "bg-ink/85 text-white"
                            : item.status === "hidden"
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        {item.status}
                      </span>
                      {item.isFeatured ? (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-sage-dark px-2 py-0.5 font-bold text-white">
                          <Star className="h-2.5 w-2.5 fill-white" />
                          แนะนำ
                        </span>
                      ) : null}
                      <span className="text-[#787872]">
                        โดย{" "}
                        {item.sellerSlug ? (
                          <Link
                            href={`/shop/${item.sellerSlug}`}
                            target="_blank"
                            className="font-medium text-ink hover:underline"
                          >
                            {item.sellerName}
                          </Link>
                        ) : (
                          item.sellerName
                        )}
                      </span>
                    </div>
                    <Link
                      href={`/item/${item.id}`}
                      target="_blank"
                      className="block text-[14.5px] font-bold leading-snug text-ink hover:text-brand break-words"
                    >
                      {item.title}
                    </Link>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px] text-[#666662]">
                      <span className="font-bold text-brand tabular-nums">
                        {item.priceType === "call"
                          ? "โทรสอบถาม"
                          : item.priceType === "show"
                          ? "พระโชว์"
                          : formatThb(item.priceThb)}
                      </span>
                      <span>วิว {item.viewCount}</span>
                      <span>กดติดต่อ {item.contactClickCount}</span>
                      <span>{item.province}</span>
                    </div>
                  </div>
                </div>

                {/* Admin Actions */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    disabled={busy}
                    value={item.entitySlug}
                    onChange={(e) =>
                      patchListing(
                        item,
                        { entitySlug: e.target.value },
                        `ย้ายหมวดหมู่ประกาศ #${item.id} เรียบร้อยแล้ว`
                      )
                    }
                    className="h-8 rounded-lg border border-[#DCDCD6] bg-white px-2 text-[12px]"
                    title="แก้ไขหมวดหมู่"
                  >
                    {categoryEntities.map((e) => (
                      <option key={e.slug} value={e.slug}>
                        {e.nameTh}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      patchListing(
                        item,
                        { isFeatured: !item.isFeatured, featuredDays: 14 },
                        !item.isFeatured
                          ? `ปักหมุดแนะนำประกาศ #${item.id} (14 วัน) แล้ว`
                          : `ยกเลิกปักหมุดแนะนำประกาศ #${item.id} แล้ว`
                      )
                    }
                    className={`inline-flex h-8 items-center gap-1 rounded-full px-3 text-[12px] font-semibold transition cursor-pointer disabled:opacity-50 ${
                      item.isFeatured
                        ? "bg-sage-dark text-white"
                        : "bg-sage-soft text-sage-dark hover:bg-sage-dark hover:text-white"
                    }`}
                  >
                    <Star className="h-3.5 w-3.5" />
                    {item.isFeatured ? "เลิกปักหมุด" : "ปักหมุดแนะนำ"}
                  </button>

                  {item.status !== "hidden" ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        if (!window.confirm(`ยืนยันซ่อนประกาศ "${item.title}" ออกจากตลาด?`)) return;
                        void patchListing(
                          item,
                          { status: "hidden" },
                          `ซ่อนประกาศ #${item.id} แล้ว`
                        );
                      }}
                      className="inline-flex h-8 items-center gap-1 rounded-full bg-red-100 px-3 text-[12px] font-semibold text-red-700 hover:bg-red-600 hover:text-white transition cursor-pointer disabled:opacity-50"
                    >
                      <EyeOff className="h-3.5 w-3.5" />
                      ซ่อนประกาศ
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        patchListing(
                          item,
                          { status: "active" },
                          `กู้คืนประกาศ #${item.id} กลับมาแสดงในตลาดแล้ว`
                        )
                      }
                      className="inline-flex h-8 items-center gap-1 rounded-full bg-cerulean-soft px-3 text-[12px] font-semibold text-cerulean hover:bg-cerulean hover:text-white transition cursor-pointer disabled:opacity-50"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      กู้คืน
                    </button>
                  )}

                  <Link
                    href={`/item/${item.id}`}
                    target="_blank"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F3F0] text-[#555550] hover:bg-[#E7E7E2]"
                    title="เปิดดูหน้าสินค้า"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
