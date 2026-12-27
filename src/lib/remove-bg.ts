/**
 * Lazy client-side background removal wrapper using @imgly/background-removal.
 * Zero initial bundle impact — the WASM/ONNX model loads ONLY when a seller
 * explicitly clicks "ตัดพื้นหลังสตูดิโอ" inside the optional photo editor.
 */
export async function removeImageBackgroundClient(
  source: Blob | File,
  onProgress?: (label: string, pct: number) => void
): Promise<Blob> {
  onProgress?.("กำลังเตรียมโมเดลตัดพื้นหลัง (ครั้งแรกอาจใช้เวลา 5–10 วิ)...", 10);
  const { removeBackground } = await import("@imgly/background-removal");

  const resultBlob = await removeBackground(source, {
    output: { format: "image/png", quality: 0.92 },
    progress: (key, current, total) => {
      if (total > 0) {
        const pct = Math.min(99, Math.max(10, Math.round((current / total) * 100)));
        const label = key.includes("fetch")
          ? `กำลังดาวน์โหลดโมเดลตัดพื้นหลัง (${pct}%)`
          : `กำลังตัดพื้นหลัง (${pct}%)`;
        onProgress?.(label, pct);
      }
    },
  });

  onProgress?.("ตัดพื้นหลังเสร็จเรียบร้อย", 100);
  return resultBlob;
}
