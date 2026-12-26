"use client";

import { useState } from "react";
import type { ListingMedia } from "@/types/collectible";
import { AmuletVisual } from "./AmuletVisual";

interface ListingGalleryProps {
  media: ListingMedia[];
}

export function ListingGallery({ media }: ListingGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const current = media[selectedIndex] ?? media[0];

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-3xl border border-[#E9E4DA] bg-white">
        <AmuletVisual media={current} aspectClass="aspect-[4/3] sm:aspect-[5/4]" />
      </div>

      {media.length > 1 ? (
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
          {media.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              className={`overflow-hidden rounded-xl border-2 transition cursor-pointer ${
                idx === selectedIndex
                  ? "border-[#C84B31] ring-2 ring-[#C84B31]/20"
                  : "border-transparent opacity-80 hover:opacity-100"
              }`}
            >
              <AmuletVisual media={item} aspectClass="aspect-square" compact hideText />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
