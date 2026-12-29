"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, ExternalLink, Loader2, Star, XCircle } from "lucide-react";
import { formatThb } from "@/lib/format";

interface BoostOrderRow {
  id: string;
  sellerName: string;
  listingCode: string;
  listingTitle: string;
  packKey: string;
  amountThb: number;
  autoVerified: boolean;
  status: string;
  slipUrl: string | null;
  createdAt: string;
}

export function AdminBoostOrdersPanel() {
  const [orders, setOrders] = useState<BoostOrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/boost");
      const data = await res.json().catch(() => ({}));
      if (res.ok) setOrders(data.orders ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function review(orderId: string, decision: "approve" | "reject") {
    setBusyId(orderId);
    try {
      await fetch("/api/admin/boost", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, decision }),
      });
      await load();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="space-y-3 pt-4 border-t border-black/[0.08]">
      <h2 className="text-lg font-bold text-ink flex items-center gap-2">
        <Star className="h-5 w-5 text-sage-dark fill-sage-dark" />
        คิวตรวจสลิปแพ็กดันประกาศ (Featured / Bump)
      </h2>

      {loading ? (
        <div className="card-float py-8 flex items-center justify-center gap-2 text-[#666662]">
          <Loader2 className="h-4 w-4 animate-spin" />
          กำลังโหลด...
        </div>
      ) : orders.length === 0 ? (
        <div className="card-float py-8 text-center text-[13.5px] text-[#666662]">
          ยังไม่มีคำสั่งซื้อดันประกาศเด่น
        </div>
      ) : (
        <div className="space-y-2.5">
          {orders.map((o) => (
            <div
              key={o.id}
              className="card-float p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-0.5 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
                  <span className="font-mono text-[#787872]">#{o.listingCode}</span>
                  <span className="font-bold text-ink">{o.sellerName}</span>
                  <span className="rounded-full bg-[#F3F3F0] px-2 py-0.5 font-mono">
                    {o.packKey}
                  </span>
                  <span className="font-bold text-brand tabular-nums">
                    {formatThb(o.amountThb)}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-bold ${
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
                <div className="truncate text-[14px] font-semibold text-ink">
                  {o.listingTitle}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {o.slipUrl ? (
                  <a
                    href={o.slipUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 items-center gap-1 rounded-full bg-[#F3F3F0] px-3 text-[12px] font-medium text-ink"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    ดูสลิป
                  </a>
                ) : null}
                {o.status === "pending" ? (
                  <>
                    <button
                      type="button"
                      disabled={busyId === o.id}
                      onClick={() => void review(o.id, "approve")}
                      className="inline-flex h-8 items-center gap-1 rounded-full bg-sage-dark px-3 text-[12px] font-semibold text-white cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      อนุมัติ
                    </button>
                    <button
                      type="button"
                      disabled={busyId === o.id}
                      onClick={() => void review(o.id, "reject")}
                      className="inline-flex h-8 items-center gap-1 rounded-full bg-red-100 px-3 text-[12px] font-semibold text-red-700 cursor-pointer disabled:opacity-50"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      ปฏิเสธ
                    </button>
                  </>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
