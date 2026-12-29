/**
 * Client-side PDF -> Image converter using dynamic `pdfjs-dist` import.
 * Keeps `/sell` initial bundle fast (loaded only when a seller selects a `.pdf`)
 * and avoids consuming Vercel Serverless CPU/RAM.
 */

export interface PdfConvertResult {
  files: File[];
  totalPages: number;
  truncated: boolean;
}

const MAX_PDF_BYTES = 10 * 1024 * 1024;
const MAX_TARGET_EDGE = 1600;

export async function convertPdfToImageFiles(
  pdfFile: File,
  maxPages = 2
): Promise<PdfConvertResult> {
  if (pdfFile.size > MAX_PDF_BYTES) {
    throw new Error("ไฟล์ PDF ใหญ่เกิน 10 MB กรุณาย่อขนาดไฟล์หรือบันทึกเป็นรูปภาพครับ");
  }

  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const arrayBuffer = await pdfFile.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(arrayBuffer) });
  const pdf = await loadingTask.promise;

  const totalPages = pdf.numPages;
  const pageLimit = Math.min(totalPages, Math.max(1, maxPages));
  const baseName = pdfFile.name.replace(/\.pdf$/i, "") || "certificate";
  const files: File[] = [];

  try {
    for (let pageNum = 1; pageNum <= pageLimit; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const baseViewport = page.getViewport({ scale: 1 });
      const longest = Math.max(baseViewport.width, baseViewport.height, 1);
      const scale = Math.min(2.4, Math.max(1, MAX_TARGET_EDGE / longest));
      const viewport = page.getViewport({ scale });

      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));

      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("เบราว์เซอร์ไม่รองรับการแปลงไฟล์ PDF");
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvas, viewport }).promise;

      const webpBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/webp", 0.88)
      );
      const useWebp = Boolean(webpBlob && webpBlob.type === "image/webp" && webpBlob.size > 0);
      const blob = useWebp
        ? webpBlob!
        : await new Promise<Blob | null>((resolve) =>
            canvas.toBlob((b) => resolve(b), "image/jpeg", 0.9)
          );
      if (!blob) throw new Error(`แปลงหน้า ${pageNum} ของ PDF ไม่สำเร็จ`);

      const ext = useWebp ? "webp" : "jpg";
      const mime = useWebp ? "image/webp" : "image/jpeg";
      files.push(
        new File([blob], `${baseName}-p${pageNum}.${ext}`, {
          type: mime,
          lastModified: Date.now(),
        })
      );
      page.cleanup();
    }
  } finally {
    await loadingTask.destroy();
  }

  return {
    files,
    totalPages,
    truncated: totalPages > pageLimit,
  };
}
