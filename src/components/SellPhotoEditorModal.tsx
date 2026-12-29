"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Crop,
  Crosshair,
  EyeOff,
  Grid3X3,
  Loader2,
  Maximize2,
  Move,
  RotateCcw,
  RotateCw,
  Scan,
  Sparkles,
  Square,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  computeBaseFitRect,
  DEFAULT_PHOTO_TRANSFORM,
  renderFramedPhoto,
  STUDIO_BACKDROPS,
  type FrameMode,
  type PhotoTransform,
} from "@/lib/image-optimize";
import { removeImageBackgroundClient } from "@/lib/remove-bg";

export interface PhotoEditState {
  frameMode: FrameMode;
  backdropId: string;
  transform: PhotoTransform;
  cutoutBlob?: Blob | null;
}

type GuideStyle = "box" | "amulet" | "grid" | "none";

interface SellPhotoEditorModalProps {
  originalFile: File;
  isCover: boolean;
  initialState?: PhotoEditState;
  onSave: (editedFile: File, note: string, state: PhotoEditState) => void;
  onReset: () => void;
  onClose: () => void;
}

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3.0;
const SNAP_THRESHOLD = 0.018;
const MAX_OFFSET = 0.48;

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v));
}

function normalizeAngle(deg: number) {
  let n = ((deg + 180) % 360 + 360) % 360 - 180;
  if (n === -180) n = 180;
  return Math.round(n * 10) / 10;
}

export function SellPhotoEditorModal({
  originalFile,
  isCover,
  initialState,
  onSave,
  onReset,
  onClose,
}: SellPhotoEditorModalProps) {
  const [frameMode, setFrameMode] = useState<FrameMode>(
    initialState?.frameMode ?? "contain"
  );
  const [backdropId, setBackdropId] = useState(
    initialState?.backdropId ?? STUDIO_BACKDROPS[0].id
  );
  const [cutoutBlob, setCutoutBlob] = useState<Blob | null>(
    initialState?.cutoutBlob ?? null
  );
  const [transform, setTransform] = useState<PhotoTransform>(
    initialState?.transform ?? DEFAULT_PHOTO_TRANSFORM
  );
  const [guideStyle, setGuideStyle] = useState<GuideStyle>("box");

  const [sourceUrl, setSourceUrl] = useState<string>("");
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({
    w: 0,
    h: 0,
  });
  const [isDragging, setIsDragging] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const [snapX, setSnapX] = useState(false);
  const [snapY, setSnapY] = useState(false);

  const [removingBg, setRemovingBg] = useState(false);
  const [progressLabel, setProgressLabel] = useState("");
  const [progressPct, setProgressPct] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [resetNotice, setResetNotice] = useState(false);
  const [applying, setApplying] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragStartRef = useRef<{
    x: number;
    y: number;
    offsetX: number;
    offsetY: number;
  } | null>(null);
  const pinchStartRef = useRef<{
    dist: number;
    angle: number;
    rotationDeg: number;
    rotationUnlocked: boolean;
    zoom: number;
    midX: number;
    midY: number;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  const activeBackdrop =
    STUDIO_BACKDROPS.find((b) => b.id === backdropId) ?? STUDIO_BACKDROPS[0];

  // Create object URL for the active source (original or cutout)
  useEffect(() => {
    const baseSource = cutoutBlob ?? originalFile;
    const url = URL.createObjectURL(baseSource);
    setSourceUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [originalFile, cutoutBlob]);

  // Support smooth mouse wheel zoom without scrolling modal
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    function onWheel(e: WheelEvent) {
      e.preventDefault();
      const delta = -e.deltaY * 0.0014;
      setFrameMode((prev) => (prev === "original" ? "contain" : prev));
      setTransform((prev) => ({
        ...prev,
        zoom: clamp(Math.round((prev.zoom + delta) * 100) / 100, MIN_ZOOM, MAX_ZOOM),
      }));
    }
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const baseFitPct = useMemo(() => {
    return computeBaseFitRect(
      naturalSize.w || 1000,
      naturalSize.h || 1000,
      frameMode === "original" ? "contain" : frameMode,
      100
    );
  }, [naturalSize, frameMode]);

  const isAdjusted =
    Math.abs(transform.offsetX) > 0.001 ||
    Math.abs(transform.offsetY) > 0.001 ||
    Math.abs(transform.zoom - 1) > 0.005 ||
    Math.abs(transform.rotationDeg) > 0.1;

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (removingBg) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (frameMode === "original") {
      setFrameMode("contain");
    }

    if (pointersRef.current.size === 1) {
      setIsDragging(true);
      dragStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        offsetX: transform.offsetX,
        offsetY: transform.offsetY,
      };
      pinchStartRef.current = null;
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const angle = (Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x) * 180) / Math.PI;
      pinchStartRef.current = {
        dist: Math.max(10, dist),
        angle,
        rotationDeg: transform.rotationDeg,
        rotationUnlocked: false,
        zoom: transform.zoom,
        midX: (pts[0].x + pts[1].x) / 2,
        midY: (pts[0].y + pts[1].y) / 2,
        offsetX: transform.offsetX,
        offsetY: transform.offsetY,
      };
      dragStartRef.current = null;
    }
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const size = Math.max(1, rect.width);

    if (pointersRef.current.size === 2 && pinchStartRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const curAngle = (Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x) * 180) / Math.PI;
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const start = pinchStartRef.current;
      const nextZoom = clamp(
        Math.round(start.zoom * (dist / start.dist) * 100) / 100,
        MIN_ZOOM,
        MAX_ZOOM
      );
      const rawX = clamp(start.offsetX + (midX - start.midX) / size, -MAX_OFFSET, MAX_OFFSET);
      const rawY = clamp(start.offsetY + (midY - start.midY) / size, -MAX_OFFSET, MAX_OFFSET);

      // 2-finger twist rotation with 4° deadzone (prevents accidental tilt while pinching) & magnetic snap at 0°/±90°/180°
      let deltaAngle = curAngle - start.angle;
      if (deltaAngle > 180) deltaAngle -= 360;
      if (deltaAngle < -180) deltaAngle += 360;
      let nextRotation = start.rotationDeg;
      if (start.rotationUnlocked || Math.abs(deltaAngle) >= 4) {
        start.rotationUnlocked = true;
        if (!isRotating) setIsRotating(true);
        const rawRot = normalizeAngle(start.rotationDeg + deltaAngle);
        const nearestQuarter = Math.round(rawRot / 90) * 90;
        nextRotation =
          Math.abs(rawRot - nearestQuarter) <= 2.5
            ? normalizeAngle(nearestQuarter)
            : rawRot;
      }

      setTransform((prev) => ({
        ...prev,
        zoom: nextZoom,
        offsetX: rawX,
        offsetY: rawY,
        rotationDeg: nextRotation,
      }));
      return;
    }

    if (pointersRef.current.size === 1 && dragStartRef.current) {
      const start = dragStartRef.current;
      let nextX = clamp(start.offsetX + (e.clientX - start.x) / size, -MAX_OFFSET, MAX_OFFSET);
      let nextY = clamp(start.offsetY + (e.clientY - start.y) / size, -MAX_OFFSET, MAX_OFFSET);

      const snappedX = Math.abs(nextX) < SNAP_THRESHOLD;
      const snappedY = Math.abs(nextY) < SNAP_THRESHOLD;
      if (snappedX) nextX = 0;
      if (snappedY) nextY = 0;

      setSnapX(snappedX);
      setSnapY(snappedY);
      setTransform((prev) => ({ ...prev, offsetX: nextX, offsetY: nextY }));
    }
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size === 1) {
      const [remaining] = Array.from(pointersRef.current.values());
      dragStartRef.current = {
        x: remaining.x,
        y: remaining.y,
        offsetX: transform.offsetX,
        offsetY: transform.offsetY,
      };
      pinchStartRef.current = null;
    } else if (pointersRef.current.size === 0) {
      setIsDragging(false);
      setIsRotating(false);
      setSnapX(false);
      setSnapY(false);
      dragStartRef.current = null;
      pinchStartRef.current = null;
    }
  }

  function resetTransform() {
    setTransform(DEFAULT_PHOTO_TRANSFORM);
  }

  function rotateBy90() {
    setTransform((prev) => ({
      ...prev,
      rotationDeg: normalizeAngle(prev.rotationDeg + 90),
    }));
  }

  function handleResetOriginal() {
    setCutoutBlob(null);
    setTransform(DEFAULT_PHOTO_TRANSFORM);
    setBackdropId(STUDIO_BACKDROPS[0].id);
    setFrameMode("contain");
    setError(null);
    setResetNotice(true);
    onReset();
    window.setTimeout(() => setResetNotice(false), 2600);
  }

  async function handleRemoveBg() {
    setRemovingBg(true);
    setError(null);
    setResetNotice(false);
    setProgressLabel("กำลังเตรียมโมเดลตัดพื้นหลัง...");
    setProgressPct(5);
    try {
      const blob = await removeImageBackgroundClient(originalFile, (label, pct) => {
        setProgressLabel(label);
        setProgressPct(pct);
      });
      setCutoutBlob(blob);
    } catch (err) {
      console.error("Background removal failed:", err);
      setError("ไม่สามารถตัดพื้นหลังในเบราว์เซอร์นี้ได้ — สามารถขยับจัดกรอบ 1:1 แทนได้เลยครับ");
    } finally {
      setRemovingBg(false);
    }
  }

  async function handleApply() {
    setApplying(true);
    try {
      const baseSource = cutoutBlob ?? originalFile;
      const editedFile = await renderFramedPhoto(
        baseSource,
        frameMode,
        activeBackdrop,
        1600,
        Boolean(cutoutBlob),
        transform
      );
      const tags: string[] = [];
      if (cutoutBlob) tags.push("ตัดพื้นหลัง");
      if (frameMode === "contain") tags.push("จัดกรอบ 1:1");
      if (frameMode === "cover") tags.push("ครอป 1:1");
      if (!tags.length && isAdjusted) tags.push("ปรับตำแหน่งแล้ว");
      onSave(editedFile, tags.join(" + ") || "แต่งภาพแล้ว", {
        frameMode,
        backdropId,
        transform,
        cutoutBlob,
      });
    } finally {
      setApplying(false);
    }
  }

  // Fine tilt slider stays within -25..25 relative to nearest 90° step
  const baseQuarter = Math.round(transform.rotationDeg / 90) * 90;
  const fineTilt = Math.round(clamp(transform.rotationDeg - baseQuarter, -25, 25));

  const guideBorderColor = activeBackdrop.isDark
    ? "rgba(255,255,255,0.68)"
    : "rgba(18,122,145,0.68)";
  const guideSubtleColor = activeBackdrop.isDark
    ? "rgba(255,255,255,0.28)"
    : "rgba(18,122,145,0.28)";
  const guideBracketColor = activeBackdrop.isDark ? "#FFFFFF" : "#127A91";

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/65 p-0 sm:p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="จัดกรอบและแต่งรูปสินค้า"
    >
      <div className="flex h-[100dvh] sm:h-auto sm:max-h-[92vh] w-full sm:max-w-3xl flex-col bg-white sm:rounded-2xl shadow-2xl overflow-hidden">
        {/* Sticky Compact Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-black/[0.06] px-4 py-3 sm:px-6 sm:py-4">
          <div className="min-w-0">
            <h2 className="text-[16px] sm:text-lg font-bold text-ink flex items-center gap-2">
              <Wand2 className="h-4.5 w-4.5 sm:h-5 sm:w-5 text-cerulean shrink-0" />
              <span className="truncate">จัดกรอบ &amp; แต่งรูปสินค้า</span>
            </h2>
            <p className="hidden sm:block mt-0.5 text-[12.5px] text-[#555550]">
              {isCover
                ? "ขยับและซูมองค์พระให้อยู่พอดีกรอบเส้นประ เพื่อให้รูปปกหน้าร้านดูสวยเป็นระเบียบ"
                : "ขยับจัดมุมให้เห็นองค์พระชัดตรงกลางกรอบ หรือเก็บภาพเดิมไว้ให้ผู้ซื้อตรวจสอบได้"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิด"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F3F3F0] text-ink hover:bg-[#E5E5E0] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-3.5 sm:px-6 sm:py-5">
          {resetNotice ? (
            <div className="mb-3 flex items-center gap-2 rounded-xl bg-sage-soft px-3.5 py-2 text-[12.5px] font-semibold text-sage-dark">
              <Check className="h-4 w-4 shrink-0" />
              <span>คืนภาพต้นฉบับแล้ว — สามารถปรับแต่งใหม่ต่อ หรือกด &ldquo;ใช้รูปนี้&rdquo; ได้เลย</span>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 md:gap-5 md:grid-cols-[350px_minmax(0,1fr)] items-start">
            {/* BLOCK A (Col 1, Row 1): Guide Picker (Top) + Interactive 1:1 Stage */}
            <div className="min-w-0 space-y-2.5 md:col-start-1 md:row-start-1">
              {/* Single-row Guide Style Picker above Preview */}
              <div className="grid w-full grid-cols-4 gap-1.5">
                {(
                  [
                    { id: "box", label: "กรอบ", icon: Square },
                    { id: "amulet", label: "ทรงเหรียญ", icon: Scan },
                    { id: "grid", label: "3×3", icon: Grid3X3 },
                    { id: "none", label: "ซ่อนเส้น", icon: EyeOff },
                  ] as const
                ).map((g) => {
                  const Icon = g.icon;
                  const active = guideStyle === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setGuideStyle(g.id)}
                      className={`inline-flex h-8 items-center justify-center gap-1 rounded-xl px-1.5 text-[11px] font-semibold transition cursor-pointer whitespace-nowrap ${
                        active
                          ? "bg-cerulean-soft text-cerulean ring-1 ring-cerulean/35"
                          : "bg-[#F5F5F3] text-[#555550] hover:bg-[#EAEAE6]"
                      }`}
                    >
                      <Icon className="h-3 w-3 shrink-0" />
                      <span>{g.label}</span>
                    </button>
                  );
                })}
              </div>

              <div
                ref={stageRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                style={{ background: activeBackdrop.cssPreview }}
                className={`relative w-full aspect-square overflow-hidden rounded-2xl shadow-inner ring-1 ring-black/[0.08] touch-none select-none ${
                  isDragging ? "cursor-grabbing" : "cursor-grab"
                }`}
              >
                {/* Transformed Product Image */}
                {sourceUrl ? (
                  <img
                    src={sourceUrl}
                    alt="ตัวอย่างรูปสินค้า"
                    draggable={false}
                    onLoad={(e) => {
                      const img = e.currentTarget;
                      setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
                    }}
                    style={{
                      position: "absolute",
                      left: `${50 + transform.offsetX * 100}%`,
                      top: `${50 + transform.offsetY * 100}%`,
                      width: `${baseFitPct.width}%`,
                      height: `${baseFitPct.height}%`,
                      transform: `translate(-50%, -50%) rotate(${transform.rotationDeg}deg) scale(${transform.zoom})`,
                      transformOrigin: "center center",
                      filter: cutoutBlob
                        ? "drop-shadow(0px 8px 14px rgba(0, 0, 0, 0.28))"
                        : undefined,
                    }}
                    className="pointer-events-none max-w-none will-change-transform"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <Loader2 className="h-6 w-6 animate-spin text-cerulean" />
                  </div>
                )}

                {/* Guideline Overlay */}
                {guideStyle !== "none" && frameMode !== "original" ? (
                  <div className="pointer-events-none absolute inset-0">
                    {guideStyle === "box" || guideStyle === "amulet" ? (
                      <div
                        className="absolute inset-[9%] rounded-xl transition-colors"
                        style={{
                          border: `1.5px dashed ${guideBorderColor}`,
                          boxShadow: activeBackdrop.isDark
                            ? "0 0 0 9999px rgba(0,0,0,0.22)"
                            : "0 0 0 9999px rgba(18,122,145,0.06)",
                        }}
                      >
                        <span
                          className="absolute -left-[2px] -top-[2px] h-4 w-4 rounded-tl-md border-l-[3px] border-t-[3px]"
                          style={{ borderColor: guideBracketColor }}
                        />
                        <span
                          className="absolute -right-[2px] -top-[2px] h-4 w-4 rounded-tr-md border-r-[3px] border-t-[3px]"
                          style={{ borderColor: guideBracketColor }}
                        />
                        <span
                          className="absolute -bottom-[2px] -left-[2px] h-4 w-4 rounded-bl-md border-b-[3px] border-l-[3px]"
                          style={{ borderColor: guideBracketColor }}
                        />
                        <span
                          className="absolute -bottom-[2px] -right-[2px] h-4 w-4 rounded-br-md border-b-[3px] border-r-[3px]"
                          style={{ borderColor: guideBracketColor }}
                        />
                      </div>
                    ) : null}

                    {guideStyle === "amulet" ? (
                      <div
                        className="absolute left-1/2 top-1/2 h-[78%] w-[58%] -translate-x-1/2 -translate-y-1/2 rounded-[50%_50%_46%_46%/44%_44%_56%_56%]"
                        style={{ border: `2px dashed ${guideBracketColor}` }}
                      />
                    ) : null}

                    {guideStyle === "grid" ? (
                      <div className="absolute inset-0">
                        <div
                          className="absolute inset-y-0 left-1/3 w-px"
                          style={{ backgroundColor: guideBorderColor }}
                        />
                        <div
                          className="absolute inset-y-0 left-2/3 w-px"
                          style={{ backgroundColor: guideBorderColor }}
                        />
                        <div
                          className="absolute inset-x-0 top-1/3 h-px"
                          style={{ backgroundColor: guideBorderColor }}
                        />
                        <div
                          className="absolute inset-x-0 top-2/3 h-px"
                          style={{ backgroundColor: guideBorderColor }}
                        />
                      </div>
                    ) : null}

                    <div
                      className="absolute left-1/2 top-0 bottom-0 w-px -translate-x-1/2 transition-opacity"
                      style={{
                        backgroundColor: snapX ? "#127A91" : guideSubtleColor,
                        opacity: snapX ? 1 : isDragging ? 0.8 : 0.35,
                      }}
                    />
                    <div
                      className="absolute top-1/2 left-0 right-0 h-px -translate-y-1/2 transition-opacity"
                      style={{
                        backgroundColor: snapY ? "#127A91" : guideSubtleColor,
                        opacity: snapY ? 1 : isDragging ? 0.8 : 0.35,
                      }}
                    />
                    <div
                      className={`absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border transition-transform ${
                        snapX && snapY ? "scale-125" : "scale-100"
                      }`}
                      style={{
                        borderColor: snapX || snapY ? "#127A91" : guideBracketColor,
                        backgroundColor: snapX && snapY ? "rgba(18,122,145,0.28)" : "transparent",
                      }}
                    />
                  </div>
                ) : null}

                {/* Mobile Floating Quick Actions (90° rotate + center reset) — replaces heavy slider box on touch devices */}
                {!removingBg ? (
                  <div
                    className="md:hidden absolute right-2 top-2 z-10 flex items-center gap-1.5"
                    onPointerDown={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={rotateBy90}
                      title="หมุนภาพ 90 องศา"
                      className="inline-flex h-8 items-center gap-1 rounded-full bg-black/55 px-2.5 text-[11px] font-semibold text-white backdrop-blur-xs active:scale-95 cursor-pointer"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                      90°
                    </button>
                    {isAdjusted ? (
                      <button
                        type="button"
                        onClick={resetTransform}
                        title="จัดกึ่งกลางและคืนค่าขนาด"
                        className="inline-flex h-8 items-center gap-1 rounded-full bg-black/55 px-2.5 text-[11px] font-semibold text-white backdrop-blur-xs active:scale-95 cursor-pointer"
                      >
                        <Crosshair className="h-3.5 w-3.5" />
                        กึ่งกลาง
                      </button>
                    ) : null}
                  </div>
                ) : null}

                {/* Live Rotation Degree Badge while 2-finger twisting */}
                {isRotating ? (
                  <div className="pointer-events-none absolute left-1/2 top-2.5 z-10 -translate-x-1/2 rounded-full bg-cerulean px-2.5 py-0.5 text-[11.5px] font-bold tabular-nums text-white shadow-sm">
                    {Math.round(transform.rotationDeg)}°
                  </div>
                ) : null}

                {/* Subtle drag hint */}
                {!removingBg ? (
                  <div
                    className={`pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-0.5 text-[10.5px] font-medium text-white whitespace-nowrap backdrop-blur-xs transition-opacity ${
                      isDragging || isRotating ? "opacity-0" : "opacity-90"
                    }`}
                  >
                    <Move className="h-3 w-3" />
                    <span className="md:hidden">ลากขยับ · 2 นิ้วซูม/หมุน</span>
                    <span className="hidden md:inline">ลากขยับภาพ · เลื่อนลูกกลิ้งเพื่อซูม</span>
                  </div>
                ) : (
                  <div className="pointer-events-none absolute inset-0 z-10 bg-white/25 transition-opacity" />
                )}
              </div>
            </div>

            {/* BLOCK B (1st Control on both Mobile & Desktop): 1. Frame Mode */}
            <div className="min-w-0 md:col-start-2 md:row-start-1">
              <div className="rounded-xl bg-[#FAF9F6] p-3 sm:p-3.5 ring-1 ring-black/[0.06] space-y-2">
                <div className="text-[13px] font-bold text-ink">1. รูปแบบกรอบภาพ</div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "contain", label: "เต็มกรอบ 1:1", icon: Maximize2 },
                      { id: "cover", label: "ครอปเต็ม 1:1", icon: Crop },
                      { id: "original", label: "สัดส่วนเดิม", icon: RotateCcw },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    const active = frameMode === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setFrameMode(item.id);
                          if (item.id === "original") {
                            setTransform(DEFAULT_PHOTO_TRANSFORM);
                          }
                        }}
                        className={`flex flex-col items-center gap-1 rounded-xl px-2 py-2 text-[11.5px] sm:text-[12px] font-semibold transition cursor-pointer ${
                          active
                            ? "bg-cerulean-soft text-cerulean ring-1 ring-cerulean/40"
                            : "bg-white text-[#4B4B47] ring-1 ring-black/[0.06] hover:bg-[#F3F3F0]"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-[#787872] leading-relaxed">
                  แนะนำ <strong>เต็มกรอบ 1:1</strong> แล้วลาก/ซูมองค์พระให้อยู่ในกรอบเส้นประ เพื่อไม่ให้โดนตัดห่วงหรือฐานพระ (เส้นประจะไม่ติดไปบนรูปจริง)
                </p>
              </div>
            </div>

            {/* BLOCK C (2nd Control on both Mobile & Desktop): 2. Cutout (with in-button progress bar) & Studio Backdrop Swatches */}
            <div className="min-w-0 md:col-start-2 md:row-start-2">
              <div className="min-w-0 rounded-xl bg-[#FAF9F6] p-3 sm:p-3.5 ring-1 ring-black/[0.06] space-y-3">
                <div className="text-[13px] font-bold text-ink">
                  2. ตัดพื้นหลัง &amp; พื้นหลังสตูดิโอ
                </div>

                {/* Cutout Button with Built-in Progress Bar */}
                <button
                  type="button"
                  onClick={handleRemoveBg}
                  disabled={removingBg}
                  className={`relative overflow-hidden inline-flex h-11 w-full items-center justify-center rounded-xl px-3 text-[13px] sm:text-[13.5px] font-semibold transition ${
                    removingBg
                      ? "bg-[#D9EEF3] text-[#0D4F5E] ring-1 ring-cerulean/35 cursor-wait"
                      : cutoutBlob
                      ? "bg-sage-soft text-sage-dark ring-1 ring-sage-line cursor-pointer hover:brightness-95"
                      : "bg-cerulean text-white hover:bg-cerulean-dark cursor-pointer"
                  }`}
                >
                  {removingBg ? (
                    <span
                      className="pointer-events-none absolute inset-y-0 left-0 bg-cerulean/30 transition-all duration-200"
                      style={{ width: `${Math.max(4, Math.min(100, progressPct))}%` }}
                    />
                  ) : null}
                  <span className="relative z-10 inline-flex items-center gap-2 truncate">
                    {removingBg ? (
                      <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                    ) : cutoutBlob ? (
                      <Check className="h-4 w-4 shrink-0" />
                    ) : (
                      <Sparkles className="h-4 w-4 shrink-0" />
                    )}
                    <span className="truncate">
                      {removingBg
                        ? `${progressLabel || "กำลังตัดพื้นหลัง..."} ${Math.round(progressPct)}%`
                        : cutoutBlob
                        ? "ตัดพื้นหลังแล้ว (กดเพื่อรันใหม่)"
                        : "ตัดพื้นหลังอัตโนมัติ (ฟรี)"}
                    </span>
                  </span>
                </button>

                {error ? (
                  <p className="rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">
                    {error}
                  </p>
                ) : null}

                {/* Compact 1-Row Studio Color Swatches */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="font-semibold text-[#666662]">สีพื้นหลังสตูดิโอ</span>
                    <span className="font-bold text-ink">{activeBackdrop.label}</span>
                  </div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    {STUDIO_BACKDROPS.map((bg) => {
                      const selected = backdropId === bg.id;
                      return (
                        <button
                          key={bg.id}
                          type="button"
                          onClick={() => setBackdropId(bg.id)}
                          title={bg.label}
                          aria-label={bg.label}
                          aria-pressed={selected}
                          className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition cursor-pointer ${
                            bg.ring
                          } ${
                            selected
                              ? "ring-2 ring-cerulean ring-offset-2 scale-105"
                              : "hover:scale-105 opacity-90 hover:opacity-100"
                          }`}
                          style={{ background: bg.cssPreview }}
                        >
                          {selected ? (
                            <Check
                              className={`h-4 w-4 stroke-[2.75] ${
                                bg.isDark ? "text-white" : "text-ink"
                              }`}
                            />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <p className="text-[11px] text-[#787872] leading-relaxed">
                  * กรณีพระเลี่ยมพลาสติกใสหรือขอบบาง อาจกินขอบเล็กน้อย กรุณาดูภาพตัวอย่างก่อนกดใช้
                </p>
              </div>
            </div>

            {/* BLOCK D (Desktop only — Mobile uses direct 1-finger drag + 2-finger pinch/rotate + floating 90°/center pills) */}
            <div className="hidden md:block min-w-0 rounded-xl bg-[#FAF9F6] p-3 ring-1 ring-black/[0.06] space-y-2.5 md:col-start-1 md:row-start-2">
              {/* Zoom Slider */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (frameMode === "original") setFrameMode("contain");
                    setTransform((p) => ({
                      ...p,
                      zoom: clamp(Math.round((p.zoom - 0.1) * 100) / 100, MIN_ZOOM, MAX_ZOOM),
                    }));
                  }}
                  aria-label="ซูมออก"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-ink ring-1 ring-black/[0.08] hover:bg-cerulean-soft hover:text-cerulean cursor-pointer"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <div className="flex-1 space-y-0.5">
                  <div className="flex items-center justify-between text-[11.5px] font-semibold text-[#555550]">
                    <span>ขยาย / ย่อภาพ</span>
                    <span className="tabular-nums text-ink">{Math.round(transform.zoom * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={MIN_ZOOM}
                    max={MAX_ZOOM}
                    step={0.02}
                    value={transform.zoom}
                    onChange={(e) => {
                      if (frameMode === "original") setFrameMode("contain");
                      setTransform((p) => ({ ...p, zoom: Number(e.target.value) }));
                    }}
                    className="h-2 w-full accent-[#127A91] cursor-pointer"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (frameMode === "original") setFrameMode("contain");
                    setTransform((p) => ({
                      ...p,
                      zoom: clamp(Math.round((p.zoom + 0.1) * 100) / 100, MIN_ZOOM, MAX_ZOOM),
                    }));
                  }}
                  aria-label="ซูมเข้า"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-ink ring-1 ring-black/[0.08] hover:bg-cerulean-soft hover:text-cerulean cursor-pointer"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Straighten & Rotate Row */}
              <div className="flex items-center gap-2 pt-2 border-t border-black/[0.05]">
                <div className="flex-1 space-y-0.5">
                  <div className="flex items-center justify-between text-[11.5px] font-semibold text-[#555550]">
                    <span>ปรับองศา</span>
                    <span className="tabular-nums text-ink">
                      {fineTilt > 0 ? `+${fineTilt}°` : `${fineTilt}°`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-25}
                    max={25}
                    step={1}
                    value={fineTilt}
                    onChange={(e) => {
                      if (frameMode === "original") setFrameMode("contain");
                      setTransform((p) => ({
                        ...p,
                        rotationDeg: normalizeAngle(baseQuarter + Number(e.target.value)),
                      }));
                    }}
                    className="h-2 w-full accent-[#127A91] cursor-pointer"
                  />
                </div>
                <button
                  type="button"
                  onClick={rotateBy90}
                  title="หมุนภาพ 90 องศา"
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 text-[11.5px] font-semibold text-ink ring-1 ring-black/[0.08] hover:bg-cerulean-soft hover:text-cerulean cursor-pointer"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  90°
                </button>
                <button
                  type="button"
                  onClick={resetTransform}
                  disabled={!isAdjusted}
                  title="จัดกึ่งกลางและคืนค่าขนาด"
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 text-[11.5px] font-semibold text-cerulean ring-1 ring-black/[0.08] hover:bg-cerulean-soft disabled:opacity-40 cursor-pointer"
                >
                  <Crosshair className="h-3.5 w-3.5" />
                  กึ่งกลาง
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Footer Actions (always accessible on Mobile without scrolling to bottom) */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-black/[0.08] bg-white px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-3.5">
          <button
            type="button"
            onClick={handleResetOriginal}
            disabled={removingBg || applying}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#F5F5F3] px-3 sm:px-4 text-[12.5px] sm:text-[13.5px] font-semibold text-[#555550] hover:bg-[#EAEAE6] cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span className="sm:hidden">คืนต้นฉบับ</span>
            <span className="hidden sm:inline">คืนภาพต้นฉบับ</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={applying}
              className="h-10 rounded-xl bg-[#F3F3F0] px-3.5 sm:px-4 text-[13px] sm:text-[13.5px] font-medium text-ink hover:bg-[#E7E7E2] cursor-pointer disabled:opacity-50"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              onClick={handleApply}
              disabled={applying || removingBg}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand px-4 sm:px-5 text-[13.5px] sm:text-[14px] font-semibold text-white hover:bg-brand-dark cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {applying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              <span>ใช้รูปนี้</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
