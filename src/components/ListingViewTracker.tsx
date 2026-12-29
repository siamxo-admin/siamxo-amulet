"use client";

import { useEffect } from "react";

interface ListingViewTrackerProps {
  listingId: string;
}

export function ListingViewTracker({ listingId }: ListingViewTrackerProps) {
  useEffect(() => {
    if (!listingId) return;
    const key = `sxo-viewed-${listingId}`;
    try {
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, "1");
    } catch {
      // ignore storage errors
    }

    fetch(`/api/listings/${encodeURIComponent(listingId)}/metrics`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "view" }),
      keepalive: true,
    }).catch(() => {});
  }, [listingId]);

  return null;
}
