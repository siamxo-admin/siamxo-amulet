"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Crown,
  Expand,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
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
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxZoomed, setLightboxZoomed] = useState(false);

  const current = media[selectedIndex] ?? media[0];
  const hasRealImage = Boolean(current?.url);
  const canZoomCurrent = allowHoverZoom && hasRealImage;
  const total = media.length;

  const goPrev = useCallback(() => {
    setSelectedIndex((prev) => (prev - 1 + total) % total);
    setZoomActive(false);
    setLightboxZoomed(false);
  }, [total]);

  const goNext = useCallback(() => {
    setSelectedIndex((prev) => (prev + 1) % total);
    setZoomActive(false);
    setLightboxZoomed(false);
  }, [total]);

  useEffect(() => {
    if (!lightboxOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setLightboxOpen(false);
        setLightboxZoomed(false);
      } else if (e.key === "ArrowLeft" && total > 1) {
        goPrev();
      } else if (e.key === "ArrowRight" && total > 1) {
        goNext();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxOpen, total, goPrev, goNext]);

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!canZoomCurrent || e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
    setZoomOrigin({ x, y });
    if (!zoomActive) setZoomActive(true);
  }

  return (
    <div className="space-y-3">
      {/* Main 1:1 Square Stage — matches the 1:1 uploader crop and never clips portrait/landscape photos */}
      <div
        onPointerEnter={(e) => {
          if (canZoomCurrent && e.pointerType === "mouse") setZoomActive(true);
        }}
        onPointerLeave={() => setZoomActive(false)}
        onPointerMove={handlePointerMove}
        className={`group/stage relative overflow-hidden rounded-2xl sm:rounded-3xl border border-[#E9E4DA] bg-[#F7F6F2] ${
          canZoomCurrent ? "md:cursor-zoom-in" : hasRealImage ? "cursor-pointer" : ""
        }`}
        onClick={() => {
          if (hasRealImage) {
            setLightboxOpen(true);
            setLightboxZoomed(false);
          }
        }}
      >
        {canZoomCurrent ? (
          <div className="relative aspect-square w-full overflow-hidden bg-[#F7F6F2]">
            <img
              src={current.url}
              alt={current.stampText || current.label}
              style={{
                transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                transform: zoomActive ? "scale(2.6)" : "scale(1)",
              }}
              className="h-full w-full object-contain transition-transform duration-150 ease-out will-change-transform select-none"
              draggable={false}
            />
            {!zoomActive ? (
              <>
                <span className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-black/60 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-xs">
                  {current.label}
                </span>
                <span className="hidden md:inline-flex pointer-events-none absolute bottom-3 right-3 items-center gap-1.5 rounded-full bg-black/65 px-3 py-1 text-[11.5px] font-semibold text-white backdrop-blur-xs">
                  <ZoomIn className="h-3.5 w-3.5 text-[#8BE0F2]" />
                  กล้องส่องพระ HD · เลื่อนเมาส์เพื่อซูม
                </span>
              </>
            ) : null}
          </div>
        ) : (
          <div className="relative">
            <AmuletVisual media={current} aspectClass="aspect-square" fit="contain" />
            {hasRealImage && !allowHoverZoom ? (
              <span className="hidden md:inline-flex pointer-events-none absolute bottom-3 right-3 items-center gap-1 rounded-full bg-black/50 px-2.5 py-1 text-[11px] font-medium text-white/90 backdrop-blur-xs">
                <Crown className="h-3 w-3 text-amber-300" />
                ร้าน Pro/Premium รองรับกล้องส่องพระ HD Zoom
              </span>
            ) : null}
          </div>
        )}

        {/* Top-right controls: Counter + Fullscreen expand button */}
        {!zoomActive ? (
          <div className="absolute right-3 top-3 z-10 flex items-center gap-1.5">
            {total > 1 ? (
              <span className="pointer-events-none rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-white backdrop-blur-xs">
                {selectedIndex + 1} / {total}
              </span>
            ) : null}
            {hasRealImage ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxOpen(true);
                  setLightboxZoomed(false);
                }}
                aria-label="ดูภาพเต็มจอ"
                title="ดูภาพเต็มจอ"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/75 transition backdrop-blur-xs cursor-pointer"
              >
                <Expand className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        ) : null}

        {/* Prev / Next arrows for quick browsing on mobile & desktop */}
        {total > 1 && !zoomActive ? (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goPrev();
              }}
              aria-label="รูปก่อนหน้า"
              className="absolute left-2.5 top-1/2 z-10 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white hover:bg-black/70 transition backdrop-blur-xs md:opacity-0 md:group-hover/stage:opacity-100 cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goNext();
              }}
              aria-label="รูปถัดไป"
              className="absolute right-2.5 top-1/2 z-10 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white hover:bg-black/70 transition backdrop-blur-xs md:opacity-0 md:group-hover/stage:opacity-100 cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        ) : null}
      </div>

      {/* 1:1 Thumbnail strip */}
      {total > 1 ? (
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

      {/* Fullscreen Lightbox for Mobile & Desktop Inspection */}
      {lightboxOpen && hasRealImage ? (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-black/92 backdrop-blur-xs"
          onClick={() => {
            setLightboxOpen(false);
            setLightboxZoomed(false);
          }}
        >
          {/* Top Bar */}
          <div
            className="flex items-center justify-between px-4 py-3 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 text-sm font-medium">
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs tabular-nums">
                {selectedIndex + 1} / {total}
              </span>
              <span className="text-white/85 truncate max-w-[200px] sm:max-w-md">
                {current.label}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLightboxZoomed((z) => !z)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/15 px-3 text-xs font-semibold text-white hover:bg-white/25 transition cursor-pointer"
              >
                {lightboxZoomed ? (
                  <>
                    <ZoomOut className="h-4 w-4" />
                    <span>ย่อ</span>
                  </>
                ) : (
                  <>
                    <ZoomIn className="h-4 w-4" />
                    <span>ขยาย 2x</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLightboxOpen(false);
                  setLightboxZoomed(false);
                }}
                aria-label="ปิดภาพเต็มจอ"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Center Image */}
          <div
            className="relative flex-1 overflow-auto flex items-center justify-center p-3 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={current.url}
              alt={current.stampText || current.label}
              onClick={() => setLightboxZoomed((z) => !z)}
              className={`rounded-xl transition-all duration-200 select-none ${
                lightboxZoomed
                  ? "w-[180vw] sm:w-[130vw] max-w-none cursor-zoom-out"
                  : "max-h-full max-w-full object-contain cursor-zoom-in"
              }`}
              draggable={false}
            />

            {total > 1 ? (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="รูปก่อนหน้า"
                  className="fixed left-3 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 ring-1 ring-white/20 transition cursor-pointer"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="รูปถัดไป"
                  className="fixed right-3 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 ring-1 ring-white/20 transition cursor-pointer"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            ) : null}
          </div>

          {/* Bottom Thumbnail Rail inside Lightbox */}
          {total > 1 ? (
            <div
              className="flex items-center justify-center gap-2 overflow-x-auto px-4 py-3 no-scrollbar"
              onClick={(e) => e.stopPropagation()}
            >
              {media.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedIndex(idx);
                    setLightboxZoomed(false);
                  }}
                  className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 transition cursor-pointer ${
                    idx === selectedIndex
                      ? "border-[#D4472C] opacity-100"
                      : "border-transparent opacity-55 hover:opacity-90"
                  }`}
                >
                  <AmuletVisual media={item} aspectClass="aspect-square" compact hideText />
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
