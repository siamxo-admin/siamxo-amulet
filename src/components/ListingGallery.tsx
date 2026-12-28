"use client";

import { useState } from "react";
import { Crown, ZoomIn } from "lucide-react";
import type { ListingMedia } from "@/types/collectible";
import { AmuletVisual } from "./AmuletVisual";

interface ListingGalleryProps {
  media: ListingMedia[];
  /** Enabled for Pro / Premium / Admin listings — activates optical Mouse Hover Zoom ("กล้องส่องพระ HD") */
  allowHoverZoom?: boolean;
}

export function ListingGallery({
  media,
  allowHoverZoom = false,
}: ListingGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [zoomActive, setZoomActive] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });

  const current = media[selectedIndex] ?? media[0];
  const hasRealImage = Boolean(current?.url);
  const canZoomCurrent = allowHoverZoom && hasRealImage;

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!canZoomCurrent) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
    setZoomOrigin({ x, y });
    if (!zoomActive) setZoomActive(true);
  }

  return (
    <div className="space-y-3">
      <div
        onMouseEnter={() => {
          if (canZoomCurrent) setZoomActive(true);
        }}
        onMouseLeave={() => setZoomActive(false)}
        onMouseMove={handleMouseMove}
        className={`relative overflow-hidden rounded-3xl border border-[#E9E4DA] bg-white ${
          canZoomCurrent ? "md:cursor-zoom-in" : ""
        }`}
      >
        {canZoomCurrent ? (
          <div className="relative aspect-[4/3] sm:aspect-[5/4] w-full overflow-hidden bg-[#F7F6F2]">
            <img
              src={current.url}
              alt={current.label}
              style={{
                transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                transform: zoomActive ? "scale(2.6)" : "scale(1)",
              }}
              className="h-full w-full object-contain transition-transform duration-150 ease-out will-change-transform select-none"
              draggable={false}
            />
            {!zoomActive ? (
              <span className="hidden md:inline-flex pointer-events-none absolute bottom-3 right-3 items-center gap-1.5 rounded-full bg-black/65 px-3 py-1 text-[11.5px] font-semibold text-white backdrop-blur-xs">
                <ZoomIn className="h-3.5 w-3.5 text-[#8BE0F2]" />
                กล้องส่องพระ HD · เลื่อนเมาส์เพื่อซูม
              </span>
            ) : null}
          </div>
        ) : (
          <div className="relative">
            <AmuletVisual media={current} aspectClass="aspect-[4/3] sm:aspect-[5/4]" />
            {hasRealImage && !allowHoverZoom ? (
              <span className="hidden md:inline-flex pointer-events-none absolute bottom-3 right-3 items-center gap-1 rounded-full bg-black/50 px-2.5 py-1 text-[11px] font-medium text-white/90 backdrop-blur-xs">
                <Crown className="h-3 w-3 text-amber-300" />
                ร้าน Pro/Premium รองรับกล้องส่องพระ HD Zoom
              </span>
            ) : null}
          </div>
        )}
      </div>

      {media.length > 1 ? (
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
          {media.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSelectedIndex(idx);
                setZoomActive(false);
              }}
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
