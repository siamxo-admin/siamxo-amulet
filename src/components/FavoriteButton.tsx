"use client";

import { useState } from "react";
import { Heart } from "lucide-react";

interface FavoriteButtonProps {
  listingId: string;
}

export function FavoriteButton({ listingId }: FavoriteButtonProps) {
  const [liked, setLiked] = useState(false);

  return (
    <button
      type="button"
      aria-label={liked ? `เลิกบันทึก ${listingId}` : `บันทึกถูกใจ ${listingId}`}
      aria-pressed={liked}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setLiked((v) => !v);
      }}
      className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/95 shadow-sm backdrop-blur-sm transition hover:scale-105 cursor-pointer"
    >
      <Heart
        className={`h-4 w-4 transition ${
          liked ? "fill-[#D4472C] text-[#D4472C]" : "text-slate-500"
        }`}
      />
    </button>
  );
}
