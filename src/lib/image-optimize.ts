/**
 * Client-side Image Optimization Pipeline (zero server CPU, works offline).
 * Produces 2 WebP versions (Thumb 600px + High-Res 1800px) with automatic
 * JPEG fallback for older browsers (e.g. legacy iOS Safari).
 */

export interface OptimizedImageVersions {
  thumbBlob: Blob;
  thumbWidth: number;
  thumbHeight: number;
  fullBlob: Blob;
  fullWidth: number;
  fullHeight: number;
  mimeType: "image/webp" | "image/jpeg";
  originalBytes: number;
  optimizedBytes: number;
  savingsPct: number;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function decodeImage(source: Blob | File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(source);
  try {
    const img = new Image();
    img.decoding = "async";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("ไม่สามารถอ่านไฟล์รูปภาพได้"));
      img.src = url;
    });
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function canvasToBlobWithFallback(
  canvas: HTMLCanvasElement,
  quality: number
): Promise<{ blob: Blob; mimeType: "image/webp" | "image/jpeg" }> {
  const webp = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/webp", quality)
  );
  if (webp && webp.type === "image/webp" && webp.size > 0) {
    return { blob: webp, mimeType: "image/webp" };
  }
  const jpeg = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/jpeg", Math.min(0.92, quality + 0.04))
  );
  if (!jpeg) throw new Error("ไม่สามารถบีบอัดรูปภาพได้");
  return { blob: jpeg, mimeType: "image/jpeg" };
}

function drawResized(
  img: HTMLImageElement,
  maxEdge: number
): { canvas: HTMLCanvasElement; width: number; height: number } {
  const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("เบราว์เซอร์ไม่รองรับการประมวลผลภาพ");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, width, height);
  return { canvas, width, height };
}

export async function processImageVersions(
  source: Blob | File,
  opts: { thumbMax?: number; fullMax?: number; thumbQuality?: number; fullQuality?: number } = {}
): Promise<OptimizedImageVersions> {
  const thumbMax = opts.thumbMax ?? 600;
  const fullMax = opts.fullMax ?? 1800;
  const thumbQuality = opts.thumbQuality ?? 0.78;
  const fullQuality = opts.fullQuality ?? 0.84;

  const img = await decodeImage(source);
  const fullResized = drawResized(img, fullMax);
  const thumbResized = drawResized(img, thumbMax);

  const [fullOut, thumbOut] = await Promise.all([
    canvasToBlobWithFallback(fullResized.canvas, fullQuality),
    canvasToBlobWithFallback(thumbResized.canvas, thumbQuality),
  ]);

  const originalBytes = source.size;
  const optimizedBytes = fullOut.blob.size + thumbOut.blob.size;
  const savingsPct =
    originalBytes > 0
      ? Math.max(0, Math.round(((originalBytes - fullOut.blob.size) / originalBytes) * 100))
      : 0;

  return {
    thumbBlob: thumbOut.blob,
    thumbWidth: thumbResized.width,
    thumbHeight: thumbResized.height,
    fullBlob: fullOut.blob,
    fullWidth: fullResized.width,
    fullHeight: fullResized.height,
    mimeType: fullOut.mimeType,
    originalBytes,
    optimizedBytes,
    savingsPct,
  };
}

/**
 * Compresses a camera/gallery photo before sending to `/api/ai/scan` so up to 4 mobile
 * photos stay well below Vercel's 4.5 MB serverless request body limit (~150-250 KB each)
 * while preserving crisp engraving/code detail at 1280px.
 */
export async function compressImageForAiScan(
  file: File,
  maxEdge = 1280,
  quality = 0.82
): Promise<File> {
  try {
    if (file.size <= 350 * 1024 && (file.type === "image/jpeg" || file.type === "image/webp")) {
      return file;
    }
    const img = await decodeImage(file);
    const { canvas } = drawResized(img, maxEdge);
    const out = await canvasToBlobWithFallback(canvas, quality);
    const ext = out.mimeType === "image/webp" ? "webp" : "jpg";
    const baseName = file.name.replace(/\.[^.]+$/, "") || "amulet";
    return new File([out.blob], `${baseName}-ai.${ext}`, {
      type: out.mimeType,
      lastModified: Date.now(),
    });
  } catch {
    return file;
  }
}

export type FrameMode = "original" | "contain" | "cover";

/** Safe-zone inner ratio (82% of 1:1 square = 9% clean breathing margin per side) */
export const SAFE_FRAME_RATIO = 0.82;

export interface PhotoTransform {
  /** Horizontal offset as fraction of output canvas width (-0.5 to 0.5, 0 = centered) */
  offsetX: number;
  /** Vertical offset as fraction of output canvas height (-0.5 to 0.5, 0 = centered) */
  offsetY: number;
  /** Zoom multiplier on top of base fit (0.5 to 3.0, default 1.0) */
  zoom: number;
  /** Rotation in degrees (-180 to 180, default 0) */
  rotationDeg: number;
}

export const DEFAULT_PHOTO_TRANSFORM: PhotoTransform = {
  offsetX: 0,
  offsetY: 0,
  zoom: 1,
  rotationDeg: 0,
};

export interface StudioBackdrop {
  id: string;
  label: string;
  innerColor: string;
  outerColor: string;
  cssPreview: string;
  ring: string;
  isDark?: boolean;
}

export const STUDIO_BACKDROPS: StudioBackdrop[] = [
  {
    id: "pearl",
    label: "ขาวมุกสตูดิโอ",
    innerColor: "#FFFFFF",
    outerColor: "#E8E8E2",
    cssPreview: "radial-gradient(circle at 50% 42%, #FFFFFF 0%, #E8E8E2 100%)",
    ring: "border-[#D8D8D0]",
  },
  {
    id: "studio-gray",
    label: "เทาสปอตไลต์",
    innerColor: "#F5F5F2",
    outerColor: "#CFD0CA",
    cssPreview: "radial-gradient(circle at 50% 42%, #F5F5F2 0%, #CFD0CA 100%)",
    ring: "border-[#C8C8C0]",
  },
  {
    id: "velvet-dark",
    label: "ดำกำมะหยี่",
    innerColor: "#3D3D38",
    outerColor: "#11110F",
    cssPreview: "radial-gradient(circle at 50% 42%, #3D3D38 0%, #11110F 100%)",
    ring: "border-[#3B3B37]",
    isDark: true,
  },
  {
    id: "warm-gold",
    label: "ครีมทองอบอุ่น",
    innerColor: "#FDF9F0",
    outerColor: "#DFCFAF",
    cssPreview: "radial-gradient(circle at 50% 42%, #FDF9F0 0%, #DFCFAF 100%)",
    ring: "border-[#D5C39F]",
  },
  {
    id: "velvet-ruby",
    label: "แดงกำมะหยี่",
    innerColor: "#752624",
    outerColor: "#290B0B",
    cssPreview: "radial-gradient(circle at 50% 42%, #752624 0%, #290B0B 100%)",
    ring: "border-[#662422]",
    isDark: true,
  },
];

function fillBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  backdrop: StudioBackdrop | string
) {
  if (typeof backdrop === "string") {
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, width, height);
    return;
  }
  const cx = width * 0.5;
  const cy = height * 0.44;
  const r = Math.max(width, height) * 0.72;
  const grad = ctx.createRadialGradient(cx, cy, Math.min(width, height) * 0.05, cx, cy, r);
  grad.addColorStop(0, backdrop.innerColor);
  grad.addColorStop(1, backdrop.outerColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
}

/**
 * Computes base fitted dimensions inside a square canvas of size S
 * so CSS live preview and Canvas export match 100% pixel-for-pixel.
 */
export function computeBaseFitRect(
  naturalWidth: number,
  naturalHeight: number,
  mode: FrameMode,
  stageSize = 100
): { width: number; height: number } {
  if (!naturalWidth || !naturalHeight) {
    return { width: stageSize * SAFE_FRAME_RATIO, height: stageSize * SAFE_FRAME_RATIO };
  }
  if (mode === "contain") {
    const maxInner = stageSize * SAFE_FRAME_RATIO;
    const scale = Math.min(maxInner / naturalWidth, maxInner / naturalHeight);
    return { width: naturalWidth * scale, height: naturalHeight * scale };
  }
  const scale = Math.max(stageSize / naturalWidth, stageSize / naturalHeight);
  return { width: naturalWidth * scale, height: naturalHeight * scale };
}

/**
 * Renders a photo into either its original aspect or a clean 1:1 square studio canvas.
 * Supports pan, zoom, rotation, smooth radial studio spotlight gradients, and optional cutout shadow.
 */
export async function renderFramedPhoto(
  source: Blob | File,
  mode: FrameMode,
  backdrop: StudioBackdrop | string = STUDIO_BACKDROPS[0],
  outputSize = 1600,
  addCutoutShadow = false,
  transform: PhotoTransform = DEFAULT_PHOTO_TRANSFORM
): Promise<File> {
  const img = await decodeImage(source);
  const canvas = document.createElement("canvas");
  const { offsetX, offsetY, zoom, rotationDeg } = {
    ...DEFAULT_PHOTO_TRANSFORM,
    ...transform,
  };

  if (mode === "original") {
    const scale = Math.min(1, outputSize / Math.max(img.naturalWidth, img.naturalHeight));
    const rotatedQuarter = Math.abs(Math.round(rotationDeg) % 180) === 90;
    const baseW = Math.max(1, Math.round(img.naturalWidth * scale));
    const baseH = Math.max(1, Math.round(img.naturalHeight * scale));
    canvas.width = rotatedQuarter ? baseH : baseW;
    canvas.height = rotatedQuarter ? baseW : baseH;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable");
    fillBackdrop(ctx, canvas.width, canvas.height, backdrop);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    if (rotationDeg) ctx.rotate((rotationDeg * Math.PI) / 180);
    if (addCutoutShadow) {
      ctx.shadowColor = "rgba(0, 0, 0, 0.28)";
      ctx.shadowBlur = Math.round(canvas.width * 0.035);
      ctx.shadowOffsetY = Math.round(canvas.height * 0.014);
    }
    ctx.drawImage(img, -baseW / 2, -baseH / 2, baseW, baseH);
    ctx.restore();
  } else {
    canvas.width = outputSize;
    canvas.height = outputSize;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable");
    fillBackdrop(ctx, outputSize, outputSize, backdrop);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    const { width: baseW, height: baseH } = computeBaseFitRect(
      img.naturalWidth,
      img.naturalHeight,
      mode,
      outputSize
    );

    ctx.save();
    ctx.translate(outputSize / 2 + offsetX * outputSize, outputSize / 2 + offsetY * outputSize);
    if (rotationDeg) ctx.rotate((rotationDeg * Math.PI) / 180);
    if (zoom !== 1) ctx.scale(zoom, zoom);
    if (addCutoutShadow) {
      ctx.shadowColor = "rgba(0, 0, 0, 0.30)";
      ctx.shadowBlur = Math.round(outputSize * 0.036);
      ctx.shadowOffsetY = Math.round(outputSize * 0.015);
    }
    ctx.drawImage(img, -baseW / 2, -baseH / 2, baseW, baseH);
    ctx.restore();
  }

  const { blob, mimeType } = await canvasToBlobWithFallback(canvas, 0.86);
  const ext = mimeType === "image/webp" ? "webp" : "jpg";
  return new File([blob], `siamxo-edited-${Date.now()}.${ext}`, { type: mimeType });
}

/**
 * Center-crops and optimizes a seller profile avatar (400×400) or storefront cover (1440×480).
 */
export async function optimizeProfileMedia(
  source: Blob | File,
  kind: "avatar" | "cover"
): Promise<File> {
  const img = await decodeImage(source);
  const targetW = kind === "avatar" ? 400 : 1440;
  const targetH = kind === "avatar" ? 400 : 480;

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("เบราว์เซอร์ไม่รองรับการประมวลผลภาพ");

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  // Cover-fit center crop
  const scale = Math.max(targetW / img.naturalWidth, targetH / img.naturalHeight);
  const drawW = img.naturalWidth * scale;
  const drawH = img.naturalHeight * scale;
  const dx = (targetW - drawW) / 2;
  const dy = (targetH - drawH) / 2;
  ctx.drawImage(img, dx, dy, drawW, drawH);

  const { blob, mimeType } = await canvasToBlobWithFallback(
    canvas,
    kind === "avatar" ? 0.84 : 0.82
  );
  const ext = mimeType === "image/webp" ? "webp" : "jpg";
  return new File([blob], `${kind}.${ext}`, { type: mimeType });
}
