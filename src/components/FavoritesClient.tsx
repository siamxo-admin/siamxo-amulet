"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Heart, Loader2, Search } from "lucide-react";
import type { Listing, Seller } from "@/types/collectible";
import {
  getFavoriteIdsLocal,
  subscribeFavorites,
} from "@/lib/favorites-client";
import { ListingCard } from "@/components/ListingCard";

export function FavoritesClient() {
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [listings, setListings] = useState<Listing[]>([]);
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [localIds, setLocalIds] = useState<string[]>([]);

  async function loadFavorites() {
    const ids = getFavoriteIdsLocal();
    setLocalIds(ids);
    try {
      const qs = ids.length > 0 ? `?ids=${encodeURIComponent(ids.join(","))}` : "";
      const res = await fetch(`/api/favorites${qs}`);
      if (!res.ok) return;
      const data = (await res.json()) as {
        authenticated?: boolean;
        ids?: string[];
        listings?: Listing[];
        sellers?: Seller[];
      };
      setAuthenticated(Boolean(data.authenticated));
      setListings(data.listings ?? []);
      setSellers(data.sellers ?? []);
      if (data.ids && data.ids.length > 0) {
        setLocalIds((prev) => Array.from(new Set([...prev, ...data.ids!])));
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadFavorites();
    return subscribeFavorites(() => {
      const nextIds = getFavoriteIdsLocal();
      setLocalIds(nextIds);
      setListings((prev) => prev.filter((item) => nextIds.includes(item.id)));
    });
  }, []);

  const sellerMap = useMemo(
    () => new Map(sellers.map((s) => [s.id, s])),
    [sellers]
  );

  const visibleListings = useMemo(() => {
    const allowed = new Set(localIds);
    return listings.filter((l) => allowed.has(l.id));
  }, [listings, localIds]);

  const fallbackSeller: Seller = {
    id: "seller-siamxo",
    shopSlug: "siamxo",
    displayName: "ร้านค้า SiamXO",
    province: "กรุงเทพมหานคร",
    kycVerified: false,
    joinedDate: "",
    ratingAvg: 0,
    reviewCount: 0,
    completedSales: 0,
    responseRate: "",
    phone: "",
    lineId: "",
    bio: "",
    avatarColor: "#077187",
  };

  if (loading) {
    return (
      <div className="card-float flex flex-col items-center justify-center py-16 text-center gap-3">
        <Loader2 className="h-7 w-7 animate-spin text-cerulean" />
        <p className="text-[14px] text-[#666662]">กำลังโหลดรายการที่บันทึกไว้...</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {!authenticated && visibleListings.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-cerulean-soft/75 px-5 py-3.5 text-[13.5px] text-cerulean-dark">
          <span>
            รายการที่บันทึกไว้จะถูกเก็บไว้ในเครื่องนี้ — เข้าสู่ระบบเพื่อซิงก์ข้ามอุปกรณ์และไม่หายเมื่อเปลี่ยนมือถือ
          </span>
          <Link
            href="/login?next=%2Ffavorites"
            className="rounded-full bg-cerulean px-4 py-1.5 text-[12.5px] font-semibold text-white hover:bg-cerulean-dark transition shrink-0"
          >
            เข้าสู่ระบบ
          </Link>
        </div>
      ) : null}

      {visibleListings.length === 0 ? (
        <div className="card-float flex flex-col items-center justify-center px-6 py-16 text-center space-y-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
            <Heart className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-bold text-ink">ยังไม่มีรายการที่ถูกใจ / บันทึกไว้</h2>
          <p className="max-w-md text-[14px] text-[#666662] leading-relaxed">
            กดรูปหัวใจบนการ์ดพระที่สนใจในตลาดพระเพื่อเก็บไว้เปรียบเทียบและกลับมาดูได้ทุกเมื่อครับ
          </p>
          <Link
            href="/amulet"
            className="mt-2 inline-flex h-10 items-center gap-2 rounded-full bg-brand px-5 text-[14px] font-semibold text-white hover:bg-brand-dark transition"
          >
            <Search className="h-4 w-4" />
            ไปเลือกชมตลาดพระเครื่อง
          </Link>
        </div>
      ) : (
        <>
          <div className="text-[13.5px] text-[#666662]">
            ทั้งหมด <strong className="text-ink">{visibleListings.length}</strong> รายการ
          </div>
          <div className="grid grid-cols-2 gap-x-3.5 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 sm:gap-x-5">
            {visibleListings.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                seller={sellerMap.get(listing.sellerId) ?? fallbackSeller}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
