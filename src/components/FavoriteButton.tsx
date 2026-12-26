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
