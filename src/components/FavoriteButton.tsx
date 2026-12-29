"use client";

import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import {
  isFavoriteLocal,
  subscribeFavorites,
  syncFavoritesFromServer,
  toggleFavorite,
} from "@/lib/favorites-client";

interface FavoriteButtonProps {
  listingId: string;
}

export function FavoriteButton({ listingId }: FavoriteButtonProps) {
  const [liked, setLiked] = useState(false);

  useEffect(() => {
    setLiked(isFavoriteLocal(listingId));
    void syncFavoritesFromServer();
    return subscribeFavorites(() => {
      setLiked(isFavoriteLocal(listingId));
    });
  }, [listingId]);

  return (
    <button
      type="button"
      aria-label={liked ? `เลิกบันทึก ${listingId}` : `บันทึกถูกใจ ${listingId}`}
      aria-pressed={liked}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void toggleFavorite(listingId);
      }}
      className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-white/90 border border-[#E5E5E0] transition hover:bg-white cursor-pointer"
    >
      <Heart
        className={`h-3.5 w-3.5 transition ${
          liked ? "fill-[#D4472C] text-[#D4472C]" : "text-[#666662]"
        }`}
      />
    </button>
  );
}
