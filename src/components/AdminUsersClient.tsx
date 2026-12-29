"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  BadgeCheck,
  Ban,
  CheckCircle2,
  Crown,
  ExternalLink,
  EyeOff,
  Loader2,
  Search,
  ShieldCheck,
} from "lucide-react";

import { getPlanDisplayLabel } from "@/lib/plans";

interface AdminUserRow {
  id: string;
  displayName: string;
  shopSlug: string;
  email: string;
  phone: string;
  lineId: string;
  hasLineLogin: boolean;
  province: string;
  kycStatus: string;
  planTier: string;
  planExpiresAt: string | null;
  visibilityStatus: string;
  restrictionNote: string | null;
  createdAt: string;
  listingCount: number;
  activeCount: number;
}

export function AdminUsersClient() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [tierFilter, setTierFilter] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [grantDays, setGrantDays] = useState<Record<string, number>>({});

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const sp = new URLSearchParams();
      if (q.trim()) sp.set("q", q.trim());
      if (statusFilter) sp.set("status", statusFilter);
      if (tierFilter) sp.set("tier", tierFilter);
      const res = await fetch(`/api/admin/users?${sp.toString()}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "โหลดรายชื่อสมาชิกไม่สำเร็จ");
        return;
      }
      setUsers(data.users ?? []);
    } finally {
      setLoading(false);
    }
  }, [q, statusFilter, tierFilter]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  async function updateVisibility(
    user: AdminUserRow,
    nextStatus: "normal" | "restricted" | "suspended"
  ) {
    let reason = "";
    if (nextStatus !== "normal") {
      const promptLabel =
        nextStatus === "suspended"
          ? `ระบุเหตุผลการแบน/ระงับบัญชี "${user.displayName}"`
          : `ระบุเหตุผลการลดการมองเห็น "${user.displayName}"`;
      const input = window.prompt(promptLabel, user.restrictionNote ?? "");
      if (input === null) return;
      reason = input.trim();
    }

    setBusyId(user.id);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.id,
          visibilityStatus: nextStatus,
          restrictionNote: reason,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "อัปเดตสถานะไม่สำเร็จ");
        return;
      }
      setUsers((prev) =>
        prev.map((u) =>
          u.id === user.id
            ? {
                ...u,
                visibilityStatus: nextStatus,
                restrictionNote: nextStatus === "normal" ? null : reason || u.restrictionNote,
              }
            : u
        )
      );
      setNotice(
        nextStatus === "suspended"
          ? `ระงับบัญชี "${user.displayName}" แล้ว`
          : nextStatus === "restricted"
          ? `ลดการมองเห็น "${user.displayName}" แล้ว`
          : `ปลดแบน/คืนสถานะปกติให้ "${user.displayName}" แล้ว`
      );
    } finally {
      setBusyId(null);
    }
  }

  async function updatePlan(
    user: AdminUserRow,
    planTier: "free" | "pro" | "premium" | "premium_plus"
  ) {
    const days = grantDays[user.id] ?? 30;
    const label =
      planTier === "free"
        ? `ปรับ "${user.displayName}" กลับเป็น Free?`
        : `ตั้งแพ็กเกจ "${user.displayName}" เป็น ${planTier} (${days} วัน)?`;
    if (!window.confirm(label)) return;

    setBusyId(user.id);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.id,
          planTier,
          planDays: days,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "ปรับแพ็กเกจไม่สำเร็จ");
        return;
      }
      setUsers((prev) =>
        prev.map((u) =>
          u.id === user.id
            ? {
                ...u,
                planTier: data.planTier,
                planExpiresAt: data.planExpiresAt,
              }
            : u
        )
      );
      setNotice(
        `อัปเดตแพ็กเกจของ "${user.displayName}" เป็น ${planTier}${planTier === "free" ? "" : ` (${days} วัน)`} เรียบร้อยแล้ว`
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      {/* Search & Filter Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void loadUsers();
        }}
        className="card-float p-4 flex flex-col sm:flex-row gap-2.5"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#888882]" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ค้นหาชื่อร้าน, slug, อีเมล, เบอร์โทร หรือ LINE ID..."
            className="h-10 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] pl-9 pr-3 text-[14px] focus:border-cerulean focus:bg-white focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-xl border border-[#DCDCD6] bg-white px-3 text-[13.5px]"
        >
          <option value="">ทุกสถานะบัญชี</option>
          <option value="normal">ปกติ</option>
          <option value="restricted">ลดการมองเห็น</option>
          <option value="suspended">ระงับบัญชี (แบน)</option>
        </select>
        <select
          value={tierFilter}
          onChange={(e) => setTierFilter(e.target.value)}
          className="h-10 rounded-xl border border-[#DCDCD6] bg-white px-3 text-[13.5px]"
        >
          <option value="">ทุกแพ็กเกจ</option>
          <option value="free">Free</option>
          <option value="pro">Pro</option>
          <option value="premium">Premium</option>
          <option value="premium_plus">Premium+</option>
          <option value="admin">Admin</option>
        </select>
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

      {/* Users List */}
      <div className="space-y-3">
        {loading ? (
          <div className="card-float flex items-center justify-center py-12 gap-2 text-[#666662]">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>กำลังโหลดรายชื่อสมาชิก...</span>
          </div>
        ) : users.length === 0 ? (
          <div className="card-float py-12 text-center text-[14px] text-[#666662]">
            ไม่พบสมาชิกตามเงื่อนไขที่ค้นหา
          </div>
        ) : (
          users.map((user) => {
            const busy = busyId === user.id;
            return (
              <div
                key={user.id}
                className={`card-float p-4 sm:p-5 space-y-3 ${
                  user.visibilityStatus === "suspended"
                    ? "ring-1 ring-red-300 bg-red-50/20"
                    : user.visibilityStatus === "restricted"
                    ? "ring-1 ring-amber-300 bg-amber-50/20"
                    : ""
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[15.5px] font-bold text-ink">
                        {user.displayName}
                      </span>
                      {user.kycStatus === "verified" ? (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-cerulean-soft px-2 py-0.5 text-[11px] font-semibold text-cerulean">
                          <BadgeCheck className="h-3 w-3" />
                          KYC
                        </span>
                      ) : null}
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          user.planTier === "premium_plus"
                            ? "bg-amber-600 text-white"
                            : user.planTier === "premium"
                            ? "bg-amber-500 text-white"
                            : user.planTier === "pro"
                            ? "bg-cerulean-soft text-cerulean"
                            : user.planTier === "admin"
                            ? "bg-ink text-white"
                            : "bg-[#EFEFEA] text-[#555550]"
                        }`}
                      >
                        {user.planTier !== "free" ? <Crown className="h-2.5 w-2.5" /> : null}
                        {getPlanDisplayLabel(user.planTier)}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          user.visibilityStatus === "suspended"
                            ? "bg-red-100 text-red-700"
                            : user.visibilityStatus === "restricted"
                            ? "bg-amber-100 text-amber-900"
                            : "bg-sage-soft text-sage-dark"
                        }`}
                      >
                        {user.visibilityStatus === "suspended"
                          ? "แบน / ระงับบัญชี"
                          : user.visibilityStatus === "restricted"
                          ? "ลดการมองเห็น"
                          : "ปกติ"}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 text-[12.5px] text-[#555550]">
                      {user.email ? <span>{user.email}</span> : null}
                      {user.phone ? <span className="tabular-nums">โทร: {user.phone}</span> : null}
                      {user.lineId ? <span>LINE: {user.lineId}</span> : null}
                      {user.province ? <span>{user.province}</span> : null}
                      <span>
                        ประกาศ: <strong>{user.activeCount}</strong>/{user.listingCount}
                      </span>
                      {user.planExpiresAt ? (
                        <span>
                          หมดอายุแพ็กเกจ: {user.planExpiresAt.slice(0, 10)}
                        </span>
                      ) : null}
                    </div>

                    {user.restrictionNote ? (
                      <p className="text-[12px] text-amber-900 bg-amber-50 rounded-lg px-2.5 py-1 inline-block">
                        หมายเหตุ: {user.restrictionNote}
                      </p>
                    ) : null}
                  </div>

                  {/* Moderation Actions */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {user.shopSlug ? (
                      <Link
                        href={`/shop/${user.shopSlug}`}
                        target="_blank"
                        className="inline-flex h-8 items-center gap-1 rounded-full bg-[#F3F3F0] px-3 text-[12px] font-medium text-ink hover:bg-[#E7E7E2]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        หน้าร้าน
                      </Link>
                    ) : null}
                    {user.visibilityStatus !== "normal" ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => updateVisibility(user, "normal")}
                        className="inline-flex h-8 items-center gap-1 rounded-full bg-sage-soft px-3 text-[12px] font-semibold text-sage-dark hover:bg-sage-dark hover:text-white transition cursor-pointer disabled:opacity-50"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        ปลดแบน / ปกติ
                      </button>
                    ) : null}
                    {user.planTier !== "admin" && user.visibilityStatus !== "restricted" ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => updateVisibility(user, "restricted")}
                        className="inline-flex h-8 items-center gap-1 rounded-full bg-amber-100 px-3 text-[12px] font-semibold text-amber-900 hover:bg-amber-500 hover:text-white transition cursor-pointer disabled:opacity-50"
                      >
                        <EyeOff className="h-3.5 w-3.5" />
                        ลดการมองเห็น
                      </button>
                    ) : null}
                    {user.planTier !== "admin" && user.visibilityStatus !== "suspended" ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => updateVisibility(user, "suspended")}
                        className="inline-flex h-8 items-center gap-1 rounded-full bg-red-100 px-3 text-[12px] font-semibold text-red-700 hover:bg-red-600 hover:text-white transition cursor-pointer disabled:opacity-50"
                      >
                        <Ban className="h-3.5 w-3.5" />
                        แบนบัญชี
                      </button>
                    ) : null}
                  </div>
                </div>

                {/* Manual Plan Override / Trial Gift */}
                <div className="flex flex-wrap items-center gap-2 border-t border-black/[0.06] pt-2.5 text-[12px]">
                  <span className="font-semibold text-[#666662]">ปรับแพ็กเกจด้วยมือ:</span>
                  <select
                    value={grantDays[user.id] ?? 30}
                    onChange={(e) =>
                      setGrantDays((prev) => ({
                        ...prev,
                        [user.id]: Number(e.target.value),
                      }))
                    }
                    className="h-7 rounded-lg border border-[#DCDCD6] bg-white px-2 text-[12px]"
                  >
                    <option value={7}>7 วัน (ทดลอง)</option>
                    <option value={14}>14 วัน (ทดลอง)</option>
                    <option value={30}>30 วัน (1 เดือน)</option>
                    <option value={90}>90 วัน (3 เดือน)</option>
                    <option value={365}>365 วัน (1 ปี)</option>
                  </select>
                  {(["free", "pro", "premium", "premium_plus"] as const).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      disabled={busy}
                      onClick={() => updatePlan(user, tier)}
                      className={`h-7 rounded-full px-2.5 font-semibold transition cursor-pointer disabled:opacity-50 ${
                        user.planTier === tier
                          ? "bg-ink text-white"
                          : "bg-[#F3F3F0] text-[#444440] hover:bg-cerulean-soft hover:text-cerulean"
                      }`}
                    >
                      {tier === "premium_plus" ? "Premium+" : tier.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
