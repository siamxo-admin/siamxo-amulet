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

export type FrameMode = "original" | "contain" | "cover";

/**
 * Renders a photo into either its original aspect or a clean 1:1 square studio canvas.
 * `contain` pads cleanly so amulet loops, bases, and corners are never cropped off.
 */
export async function renderFramedPhoto(
  source: Blob | File,
  mode: FrameMode,
  bgColor = "#FFFFFF",
  outputSize = 1600
): Promise<File> {
  if (mode === "original" && bgColor === "transparent") {
    return source instanceof File
      ? source
      : new File([source], "photo.png", { type: source.type || "image/png" });
  }

  const img = await decodeImage(source);
  const canvas = document.createElement("canvas");

  if (mode === "original") {
    const scale = Math.min(1, outputSize / Math.max(img.naturalWidth, img.naturalHeight));
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable");
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  } else {
    canvas.width = outputSize;
    canvas.height = outputSize;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable");
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, outputSize, outputSize);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    if (mode === "contain") {
      // Gentle 6% studio margin around subject
      const maxInner = outputSize * 0.88;
      const scale = Math.min(maxInner / img.naturalWidth, maxInner / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      const dx = (outputSize - dw) / 2;
      const dy = (outputSize - dh) / 2;
      ctx.drawImage(img, dx, dy, dw, dh);
    } else {
      const scale = Math.max(outputSize / img.naturalWidth, outputSize / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      const dx = (outputSize - dw) / 2;
      const dy = (outputSize - dh) / 2;
      ctx.drawImage(img, dx, dy, dw, dh);
    }
  }

  const { blob, mimeType } = await canvasToBlobWithFallback(canvas, 0.86);
  const ext = mimeType === "image/webp" ? "webp" : "jpg";
  return new File([blob], `siamxo-edited-${Date.now()}.${ext}`, { type: mimeType });
}
