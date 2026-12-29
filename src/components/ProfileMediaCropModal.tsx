"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Move, RotateCcw, X, ZoomIn, ZoomOut } from "lucide-react";

interface ProfileMediaCropModalProps {
  kind: "avatar" | "cover";
  file: File;
  onCancel: () => void;
  onConfirm: (croppedFile: File) => void | Promise<void>;
}

export function ProfileMediaCropModal({
  kind,
  file,
  onCancel,
  onConfirm,
}: ProfileMediaCropModalProps) {
  const isAvatar = kind === "avatar";
  const targetW = isAvatar ? 400 : 1440;
  const targetH = isAvatar ? 400 : 480;
  // Preview viewport dimensions in CSS px matching exact output aspect ratio (1:1 or 3:1)
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [natSize, setNatSize] = useState<{ w: number; h: number } | null>(null);
  const [frameSize, setFrameSize] = useState<{ w: number; h: number }>({
    w: isAvatar ? 300 : 600,
    h: isAvatar ? 300 : 200,
  });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [exporting, setExporting] = useState(false);

  const frameRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const dragStartRef = useRef<{
    clientX: number;
    clientY: number;
    startX: number;
    startY: number;
  } | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setImageUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    function updateFrame() {
      if (!frameRef.current) return;
      const rect = frameRef.current.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setFrameSize({ w: rect.width, h: rect.height });
      }
    }
    updateFrame();
    window.addEventListener("resize", updateFrame);
    return () => window.removeEventListener("resize", updateFrame);
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !exporting) onCancel();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [exporting, onCancel]);

  const computeCoverMetrics = useCallback(
    (z: number) => {
      if (!natSize) {
        return { drawW: frameSize.w, drawH: frameSize.h, maxX: 0, maxY: 0 };
      }
      const baseScale = Math.max(frameSize.w / natSize.w, frameSize.h / natSize.h);
      const drawW = natSize.w * baseScale * z;
      const drawH = natSize.h * baseScale * z;
      return {
        drawW,
        drawH,
        maxX: Math.max(0, (drawW - frameSize.w) / 2),
        maxY: Math.max(0, (drawH - frameSize.h) / 2),
      };
    },
    [natSize, frameSize]
  );

  const clampOffset = useCallback(
    (x: number, y: number, z: number) => {
      const { maxX, maxY } = computeCoverMetrics(z);
      return {
        x: Math.min(maxX, Math.max(-maxX, x)),
        y: Math.min(maxY, Math.max(-maxY, y)),
      };
    },
    [computeCoverMetrics]
  );

  function handleZoomChange(nextZoom: number) {
    const clampedZ = Math.min(3, Math.max(1, nextZoom));
    setZoom(clampedZ);
    setOffset((prev) => clampOffset(prev.x, prev.y, clampedZ));
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      startX: offset.x,
      startY: offset.y,
    };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const start = dragStartRef.current;
    if (!start) return;
    const dx = e.clientX - start.clientX;
    const dy = e.clientY - start.clientY;
    setOffset(clampOffset(start.startX + dx, start.startY + dy, zoom));
  }

  function handlePointerUp() {
    dragStartRef.current = null;
    setDragging(false);
  }

  function handleWheel(e: React.WheelEvent<HTMLDivElement>) {
    e.preventDefault();
    handleZoomChange(zoom + (e.deltaY < 0 ? 0.1 : -0.1));
  }

  async function handleExport() {
    const img = imgRef.current;
    if (!img || !natSize) return;
    setExporting(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      // Convert normalized preview offset into target canvas coordinates
      const ratioX = targetW / frameSize.w;
      const ratioY = targetH / frameSize.h;
      const baseScaleTarget = Math.max(targetW / natSize.w, targetH / natSize.h);
      const drawW = natSize.w * baseScaleTarget * zoom;
      const drawH = natSize.h * baseScaleTarget * zoom;
      const dx = (targetW - drawW) / 2 + offset.x * ratioX;
      const dy = (targetH - drawH) / 2 + offset.y * ratioY;

      ctx.drawImage(img, dx, dy, drawW, drawH);

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => {
            if (b) resolve(b);
            else {
              canvas.toBlob(
                (j) => (j ? resolve(j) : reject(new Error("Encode failed"))),
                "image/jpeg",
                isAvatar ? 0.88 : 0.85
              );
            }
          },
          "image/webp",
          isAvatar ? 0.88 : 0.85
        );
      });

      const ext = blob.type === "image/webp" ? "webp" : "jpg";
      const outFile = new File([blob], `${kind}.${ext}`, { type: blob.type });
      await onConfirm(outFile);
    } finally {
      setExporting(false);
    }
  }

  const metrics = computeCoverMetrics(zoom);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={isAvatar ? "ปรับแต่งรูปโปรไฟล์" : "ปรับแต่งรูปปกหน้าร้าน"}
    >
      <div className="w-full max-w-2xl rounded-2xl bg-white p-4 sm:p-6 shadow-2xl space-y-3.5 sm:space-y-4 max-h-[94vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-[16px] sm:text-[17px] font-bold text-ink">
              {isAvatar ? "จัดตำแหน่งรูปโปรไฟล์ร้าน (1:1)" : "จัดตำแหน่งรูปปกหน้าร้าน (3:1)"}
            </h2>
            <p className="text-[12px] sm:text-[12.5px] text-[#666662] inline-flex items-start sm:items-center gap-1 leading-snug">
              <Move className="h-3.5 w-3.5 text-cerulean shrink-0 mt-0.5 sm:mt-0" />
              <span className="sm:hidden">ลากรูปเพื่อจัดตำแหน่ง · เลื่อนแถบด้านล่างเพื่อซูม</span>
              <span className="hidden sm:inline">ลากรูปเพื่อจัดตำแหน่ง · หมุนลูกกลิ้งเมาส์หรือเลื่อนแถบซูมได้</span>
            </p>
          </div>
          <button
            type="button"
            disabled={exporting}
            onClick={onCancel}
            aria-label="ปิด"
            className="inline-flex h-9 w-9 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full bg-[#F3F3F0] text-[#555550] hover:bg-[#E7E7E2] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Crop Viewport */}
        <div className="flex items-center justify-center rounded-2xl bg-[#1A1C1D] p-4 sm:p-6 select-none">
          <div
            ref={frameRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={handleWheel}
            className={`relative overflow-hidden bg-[#26292B] touch-none ring-2 ring-white/80 shadow-xl ${
              dragging ? "cursor-grabbing" : "cursor-grab"
            } ${
              isAvatar
                ? "w-[260px] h-[260px] sm:w-[300px] sm:h-[300px] rounded-2xl"
                : "w-full aspect-[3/1] rounded-xl"
            }`}
          >
            {imageUrl ? (
              <img
                ref={imgRef}
                src={imageUrl}
                alt="ตัวอย่างการจัดตำแหน่ง"
                draggable={false}
                onLoad={(e) => {
                  const el = e.currentTarget;
                  setNatSize({ w: el.naturalWidth, h: el.naturalHeight });
                  setZoom(1);
                  setOffset({ x: 0, y: 0 });
                }}
                style={{
                  width: `${metrics.drawW}px`,
                  height: `${metrics.drawH}px`,
                  left: `calc(50% + ${offset.x}px)`,
                  top: `calc(50% + ${offset.y}px)`,
                  transform: "translate(-50%, -50%)",
                }}
                className="pointer-events-none absolute max-w-none select-none"
              />
            ) : null}

            {/* Subtle rule-of-thirds guide while dragging */}
            {dragging ? (
              <div className="pointer-events-none absolute inset-0 border border-white/40">
                <div className="absolute inset-y-0 left-1/3 w-px bg-white/30" />
                <div className="absolute inset-y-0 left-2/3 w-px bg-white/30" />
                <div className="absolute inset-x-0 top-1/3 h-px bg-white/30" />
                <div className="absolute inset-x-0 top-2/3 h-px bg-white/30" />
              </div>
            ) : null}
          </div>
        </div>

        {/* Zoom Slider */}
        <div className="flex items-center gap-2.5 sm:gap-3 px-0.5 sm:px-1">
          <button
            type="button"
            onClick={() => handleZoomChange(zoom - 0.15)}
            aria-label="ซูมออก"
            className="inline-flex h-9 w-9 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full bg-[#F3F3F0] text-ink hover:bg-[#E7E7E2] cursor-pointer"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <input
            type="range"
            min={1}
            max={3}
            step={0.01}
            value={zoom}
            onChange={(e) => handleZoomChange(Number(e.target.value))}
            className="flex-1 accent-[#077187] cursor-pointer"
          />
          <button
            type="button"
            onClick={() => handleZoomChange(zoom + 0.15)}
            aria-label="ซูมเข้า"
            className="inline-flex h-9 w-9 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full bg-[#F3F3F0] text-ink hover:bg-[#E7E7E2] cursor-pointer"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <span className="w-10 text-right text-[12.5px] font-semibold text-[#555550] tabular-nums">
            {zoom.toFixed(1)}×
          </span>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 border-t border-black/[0.06] pt-3.5">
          <button
            type="button"
            disabled={exporting}
            onClick={() => {
              setZoom(1);
              setOffset({ x: 0, y: 0 });
            }}
            className="inline-flex h-10 sm:h-9 w-full sm:w-auto items-center justify-center gap-1.5 rounded-full bg-[#F3F3F0] px-4 text-[13px] font-medium text-ink hover:bg-[#E7E7E2] cursor-pointer disabled:opacity-60"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            รีเซ็ตตำแหน่ง
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              disabled={exporting}
              onClick={onCancel}
              className="inline-flex h-11 sm:h-10 items-center justify-center rounded-full bg-[#F3F3F0] px-4 text-[13.5px] font-semibold text-ink hover:bg-[#E7E7E2] cursor-pointer disabled:opacity-60"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              disabled={exporting || !natSize}
              onClick={() => void handleExport()}
              className="inline-flex h-11 sm:h-10 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-full bg-brand px-5 text-[13.5px] font-semibold text-white hover:bg-brand-dark transition cursor-pointer disabled:opacity-60"
            >
              {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              ใช้รูปนี้ &amp; บันทึก
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
