"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, ZoomIn, ZoomOut } from "lucide-react";

interface ProfileImageLightboxProps {
  src: string;
  alt: string;
  caption?: string;
  kind?: "avatar" | "cover";
  className?: string;
  imgClassName?: string;
  showHint?: boolean;
  hintPosition?: "bottom-right" | "bottom-left";
}

/**
 * Click/tap-to-expand image viewer for seller avatars and storefront covers.
 * Uses a portal so sticky headers or card overflow-hidden never clip the modal.
 */
export function ProfileImageLightbox({
  src,
  alt,
  caption,
  kind = "avatar",
  className = "",
  imgClassName = "h-full w-full object-cover object-top",
  showHint = true,
  hintPosition = "bottom-right",
}: ProfileImageLightboxProps) {
  const [open, setOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        setZoomed(false);
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  function handleClose() {
    setOpen(false);
    setZoomed(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen(true);
        }}
        aria-label={`ขยายดู${caption || alt}`}
        className={`group relative block h-full w-full cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-cerulean ${className}`}
      >
        <img src={src} alt={alt} className={imgClassName} />
        {showHint ? (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute bottom-1.5 ${
              hintPosition === "bottom-left" ? "left-1.5" : "right-1.5"
            } inline-flex h-6 w-6 sm:h-6 sm:w-6 items-center justify-center rounded-full bg-black/55 text-white shadow-sm ring-1 ring-white/40 backdrop-blur-[2px] transition group-hover:bg-black/75 group-active:scale-95`}
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </span>
        ) : null}
      </button>

      {open && mounted
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label={caption || alt}
              onClick={handleClose}
              className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/90 p-4 backdrop-blur-xs"
            >
              {/* Top Bar */}
              <div
                className="flex w-full max-w-3xl items-center justify-between gap-3 pb-3 text-white"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-bold">
                    {caption || alt}
                  </p>
                  <p className="text-[12px] text-white/70">
                    {zoomed ? "แตะที่รูปเพื่อย่อกลับ" : "แตะที่รูปเพื่อซูมขยายใกล้ขึ้น"}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setZoomed((z) => !z)}
                    aria-label={zoomed ? "ย่อรูป" : "ซูมขยาย"}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 active:scale-95 transition cursor-pointer"
                  >
                    {zoomed ? (
                      <ZoomOut className="h-5 w-5" />
                    ) : (
                      <ZoomIn className="h-5 w-5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleClose}
                    aria-label="ปิดรูปขยาย"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 active:scale-95 transition cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Image Stage */}
              <div
                className={`relative flex max-h-[78vh] w-full items-center justify-center ${
                  zoomed ? "overflow-auto" : "overflow-hidden"
                }`}
                onClick={(e) => {
                  e.stopPropagation();
                  setZoomed((z) => !z);
                }}
              >
                <img
                  src={src}
                  alt={alt}
                  className={`rounded-2xl shadow-2xl transition-transform duration-200 select-none ${
                    kind === "avatar"
                      ? zoomed
                        ? "max-w-none w-[min(150vw,640px)] h-auto cursor-zoom-out"
                        : "w-[min(92vw,420px)] max-h-[72vh] object-contain cursor-zoom-in"
                      : zoomed
                      ? "max-w-none w-[min(190vw,1200px)] h-auto cursor-zoom-out"
                      : "max-w-[94vw] max-h-[72vh] object-contain cursor-zoom-in"
                  }`}
                />
              </div>

              {/* Bottom Dismiss Button (easy thumb reach on mobile) */}
              <button
                type="button"
                onClick={handleClose}
                className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-full bg-white/15 px-5 text-[13.5px] font-semibold text-white hover:bg-white/25 active:scale-95 transition cursor-pointer"
              >
                <X className="h-4 w-4" />
                ปิดรูป
              </button>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
