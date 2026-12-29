"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, Crown, ExternalLink, Loader2 } from "lucide-react";
import { getServiceCategoryLabel } from "@/config/services";

interface AdminServiceRow {
  id: string;
  display_name: string;
  shop_slug: string | null;
  province: string | null;
  kyc_status: string;
  plan_tier: string;
  shop_type: string;
  service_categories: string[];
  service_starting_price_thb: number | null;
  service_featured_province: boolean;
}

export function AdminServicesClient() {
  const [shops, setShops] = useState<AdminServiceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/services");
      const data = await res.json().catch(() => ({}));
      if (res.ok) setShops(data.shops ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function togglePin(s: AdminServiceRow) {
    setBusyId(s.id);
    try {
      await fetch("/api/admin/services", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: s.id,
          serviceFeaturedProvince: !s.service_featured_province,
        }),
      });
      await load();
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return (
      <div className="card-float flex items-center justify-center py-12 gap-2 text-[#666662]">
        <Loader2 className="h-5 w-5 animate-spin" />
        <span>กำลังโหลดรายชื่อร้านช่าง...</span>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {shops.length === 0 ? (
        <div className="card-float py-12 text-center text-[14px] text-[#666662]">
          ยังไม่มีร้านที่ตั้งประเภทร้านเป็น &quot;ร้านบริการ / ช่าง&quot; หรือ &quot;ทำทั้งสองอย่าง&quot;
        </div>
      ) : (
        shops.map((s) => (
          <div
            key={s.id}
            className="card-float p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-bold text-[15px] text-ink">{s.display_name}</span>
                {s.kyc_status === "verified" ? (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-cerulean-soft px-2 py-0.5 text-[10.5px] font-semibold text-cerulean">
                    <BadgeCheck className="h-3 w-3" />
                    KYC
                  </span>
                ) : null}
                {s.service_featured_province ? (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500 px-2 py-0.5 text-[10.5px] font-bold text-white">
                    <Crown className="h-3 w-3" />
                    ปักหมุด B2B
                  </span>
                ) : null}
                <span className="text-[12px] text-[#666662]">{s.province}</span>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[11.5px] text-[#555550]">
                {(s.service_categories ?? []).map((c) => (
                  <span key={c} className="rounded-full bg-[#F3F3F0] px-2 py-0.5">
                    {getServiceCategoryLabel(c)}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={busyId === s.id}
                onClick={() => void togglePin(s)}
                className={`inline-flex h-8.5 items-center gap-1 rounded-full px-3.5 text-[12px] font-semibold cursor-pointer disabled:opacity-50 ${
                  s.service_featured_province
                    ? "bg-amber-500 text-white"
                    : "bg-amber-50 text-amber-900 hover:bg-amber-100"
                }`}
              >
                <Crown className="h-3.5 w-3.5" />
                {s.service_featured_province ? "เลิกปักหมุดจังหวัด" : "ปักหมุดจังหวัด (B2B)"}
              </button>
              {s.shop_slug ? (
                <Link
                  href={`/shop/${s.shop_slug}`}
                  target="_blank"
                  className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-full bg-[#F3F3F0] text-[#555550]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              ) : null}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
