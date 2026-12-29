"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Film,
  ImagePlus,
  Loader2,
  Send,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { amuletVerticalConfig } from "@/config/verticals/amulet";
import { computeImageDHash, findDuplicateHashes } from "@/lib/image-hash";
import { compressImageForAiScan, processImageVersions } from "@/lib/image-optimize";
import type { AiScanResult } from "@/types/collectible";
import type { ShortScriptResult } from "@/app/api/ai/script/route";

interface ExtraPhoto {
  id: string;
  file: File;
  previewUrl: string;
  phash: string;
}

interface BulkRow {
  uid: string;
  file?: File;
  previewUrl?: string;
  fileName: string;
  phash: string;
  extraPhotos: ExtraPhoto[];
  status: "pending" | "analyzing" | "ready" | "publishing" | "published" | "error";
  publishedId?: string;
  errorMsg?: string;
  title: string;
  entitySlug: string;
  material: string;
  yearBe: string;
  priceThb: string;
  certificateIssuer: string;
  description: string;
  scriptLoading?: boolean;
  script?: ShortScriptResult;
  scriptOpen?: boolean;
}

interface BulkImporterClientProps {
  planLabel: string;
  photoFullEdgePx: number;
  maxPhotosPerListing: number;
  defaultProvince: string;
  defaultPhone: string;
  defaultLineId: string;
  defaultGuarantee: string;
  initialRemainingQuota: number | null;
}

export function BulkImporterClient({
  planLabel,
  photoFullEdgePx,
  maxPhotosPerListing,
  defaultProvince,
  defaultPhone,
  defaultLineId,
  defaultGuarantee,
  initialRemainingQuota,
}: BulkImporterClientProps) {
  const [rows, setRows] = useState<BulkRow[]>([]);
  const [batchRunning, setBatchRunning] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);
  const [remainingQuota, setRemainingQuota] = useState<number | null>(
    initialRemainingQuota
  );

  const categoryEntities = useMemo(
    () => amuletVerticalConfig.entities.filter((e) => e.entityType !== "monk"),
    []
  );

  const duplicateMap = useMemo(() => {
    const matches = findDuplicateHashes(
      rows.map((r) => ({ label: r.fileName, hash: r.phash })),
      8
    );
    return new Map(matches.map((m) => [m.index, m]));
  }, [rows]);

  async function handleFiles(fileList: FileList | File[] | null) {
    if (!fileList) return;
    const files = Array.from(fileList)
      .filter((f) => f.type.startsWith("image/"))
      .slice(0, 20);
    if (files.length === 0) return;

    setBannerError(null);
    const newRows: BulkRow[] = [];
    for (const file of files) {
      let phash = "";
      try {
        phash = await computeImageDHash(file);
      } catch {
        phash = "";
      }
      newRows.push({
        uid: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        fileName: file.name,
        phash,
        extraPhotos: [],
        status: "pending",
        title: file.name.replace(/\.[^/.]+$/, "").replace(/[-_]+/g, " "),
        entitySlug: categoryEntities[0]?.slug ?? "phra-somdej",
        material: "เนื้อผง",
        yearBe: "",
        priceThb: "",
        certificateIssuer: "none",
        description: "",
      });
    }

    setRows((prev) => [...prev, ...newRows]);
  }

  useEffect(() => {
    function handlePaste(e: ClipboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
        return;
      }
      const items = e.clipboardData?.items;
      if (!items) return;
      const imageFiles: File[] = [];
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const f = item.getAsFile();
          if (f) imageFiles.push(f);
        }
      }
      if (imageFiles.length === 0) return;
      e.preventDefault();
      void handleFiles(imageFiles);
    }
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function updateRow(uid: string, patch: Partial<BulkRow>) {
    setRows((prev) => prev.map((r) => (r.uid === uid ? { ...r, ...patch } : r)));
  }

  function removeRow(uid: string) {
    setRows((prev) => {
      const target = prev.find((r) => r.uid === uid);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      for (const ex of target?.extraPhotos ?? []) {
        URL.revokeObjectURL(ex.previewUrl);
      }
      return prev.filter((r) => r.uid !== uid);
    });
  }

  async function addExtraPhotos(uid: string, fileList: FileList | null) {
    if (!fileList) return;
    const row = rows.find((r) => r.uid === uid);
    if (!row) return;
    const room = Math.max(0, maxPhotosPerListing - 1 - row.extraPhotos.length);
    if (room === 0) return;

    const files = Array.from(fileList)
      .filter((f) => f.type.startsWith("image/"))
      .slice(0, room);
    if (files.length === 0) return;

    const additions: ExtraPhoto[] = [];
    for (const file of files) {
      let phash = "";
      try {
        phash = await computeImageDHash(file);
      } catch {
        phash = "";
      }
      additions.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        phash,
      });
    }

    setRows((prev) =>
      prev.map((r) =>
        r.uid === uid
          ? {
              ...r,
              extraPhotos: [...r.extraPhotos, ...additions].slice(
                0,
                Math.max(0, maxPhotosPerListing - 1)
              ),
            }
          : r
      )
    );
  }

  function removeExtraPhoto(uid: string, photoId: string) {
    setRows((prev) =>
      prev.map((r) => {
        if (r.uid !== uid) return r;
        const target = r.extraPhotos.find((p) => p.id === photoId);
        if (target) URL.revokeObjectURL(target.previewUrl);
        return {
          ...r,
          extraPhotos: r.extraPhotos.filter((p) => p.id !== photoId),
        };
      })
    );
  }

  async function analyzeOne(row: BulkRow): Promise<boolean> {
    updateRow(row.uid, { status: "analyzing", errorMsg: undefined });
    try {
      const formData = new FormData();
      if (row.file) {
        const compressed = await compressImageForAiScan(row.file);
        formData.append("image", compressed);
      }
      formData.append("hint", row.title);
      const res = await fetch("/api/ai/scan", { method: "POST", body: formData });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        updateRow(row.uid, {
          status: "error",
          errorMsg:
            res.status === 413
              ? "ขนาดรูปใหญ่เกินไป กรุณาใช้รูปขนาดเล็กลง"
              : data.error || `วิเคราะห์ไม่สำเร็จ (${res.status})`,
        });
        if (res.status === 429) {
          setBannerError(data.error || "ครบโควตาสแกน AI วันนี้แล้ว");
          return false;
        }
        return true;
      }
      const scan = data as AiScanResult;
      const validEntity = categoryEntities.some((e) => e.slug === scan.categoryEntitySlug)
        ? scan.categoryEntitySlug
        : row.entitySlug;
      updateRow(row.uid, {
        status: "ready",
        title: scan.suggestedTitle || row.title,
        entitySlug: validEntity,
        material: String(scan.extractedAttributes.material ?? row.material),
        yearBe: scan.extractedAttributes.yearBe
          ? String(scan.extractedAttributes.yearBe)
          : row.yearBe,
        description: scan.suggestedDescription || row.description,
      });
      return true;
    } catch {
      updateRow(row.uid, { status: "error", errorMsg: "เชื่อมต่อ AI ไม่สำเร็จ" });
      return true;
    }
  }

  async function analyzeAllPending() {
    setBatchRunning(true);
    setBannerError(null);
    setBannerNotice(null);
    try {
      const targets = rows.filter((r) => r.status === "pending" || r.status === "error");
      for (const row of targets) {
        const shouldContinue = await analyzeOne(row);
        if (!shouldContinue) break;
      }
    } finally {
      setBatchRunning(false);
    }
  }

  async function publishOne(row: BulkRow): Promise<boolean> {
    if (!row.file) {
      updateRow(row.uid, { status: "error", errorMsg: "ไม่มีไฟล์รูปภาพ" });
      return true;
    }
    if (!row.title.trim()) {
      updateRow(row.uid, { status: "error", errorMsg: "กรุณาระบุชื่อรุ่นก่อนเผยแพร่" });
      return true;
    }

    updateRow(row.uid, { status: "publishing", errorMsg: undefined });
    try {
      const allPhotos: Array<{ file: File; phash: string }> = [
        { file: row.file, phash: row.phash },
        ...row.extraPhotos.map((p) => ({ file: p.file, phash: p.phash })),
      ];
      const uploadedMedia: Array<{
        path: string;
        fullUrl: string;
        thumbUrl: string;
        phash: string;
      }> = [];

      for (const item of allPhotos) {
        const opt = await processImageVersions(item.file, { fullMax: photoFullEdgePx });
        const ext = opt.mimeType === "image/webp" ? "webp" : "jpg";
        const fd = new FormData();
        fd.append("full", new File([opt.fullBlob], `full.${ext}`, { type: opt.mimeType }));
        fd.append("thumb", new File([opt.thumbBlob], `thumb.${ext}`, { type: opt.mimeType }));
        fd.append("folder", "listings");

        const upRes = await fetch("/api/upload", { method: "POST", body: fd });
        const upData = await upRes.json().catch(() => ({}));
        if (!upRes.ok) {
          throw new Error(upData.error || "อัปโหลดรูปไม่สำเร็จ");
        }
        uploadedMedia.push({
          path: upData.path,
          fullUrl: upData.fullUrl || upData.publicUrl,
          thumbUrl: upData.thumbUrl || upData.publicUrl,
          phash: item.phash,
        });
      }

      const priceNum = Number(row.priceThb || 0);
      const priceType = priceNum > 0 ? "fixed" : "call";
      const yearNum = row.yearBe ? Number(row.yearBe) : undefined;

      const createRes = await fetch("/api/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: row.title.trim(),
          entitySlug: row.entitySlug,
          description: row.description.trim(),
          priceType,
          priceThb: priceType === "fixed" ? priceNum : 0,
          province: defaultProvince || "กรุงเทพมหานคร",
          contactPhone: defaultPhone,
          contactLineId: defaultLineId,
          attributes: {
            material: row.material,
            yearBe: yearNum && yearNum >= 2400 && yearNum <= 2600 ? yearNum : undefined,
            certificateIssuer: row.certificateIssuer,
            guarantee: defaultGuarantee || "รับประกันแท้ 30 วัน",
          },
          media: uploadedMedia,
        }),
      });
      const createData = await createRes.json().catch(() => ({}));
      if (!createRes.ok) {
        updateRow(row.uid, {
          status: "error",
          errorMsg: createData.error || "เผยแพร่ไม่สำเร็จ",
        });
        if (createRes.status === 403) {
          setBannerError(createData.error || "ครบโควตาประกาศในแพ็กเกจแล้ว");
          return false;
        }
        return true;
      }

      updateRow(row.uid, {
        status: "published",
        publishedId: String(createData.id),
      });
      setRemainingQuota((prev) => (prev === null ? null : Math.max(0, prev - 1)));
      return true;
    } catch (err) {
      updateRow(row.uid, {
        status: "error",
        errorMsg: err instanceof Error ? err.message : "เกิดข้อผิดพลาด",
      });
      return true;
    }
  }

  async function publishAllUnpublished() {
    setBatchRunning(true);
    setBannerError(null);
    setBannerNotice(null);
    let successCount = 0;
    try {
      const targets = rows.filter(
        (r) => r.status !== "published" && r.status !== "publishing"
      );
      for (const row of targets) {
        const okToContinue = await publishOne(row);
        if (!okToContinue) break;
        successCount += 1;
      }
      if (successCount > 0) {
        setBannerNotice(`ส่งเผยแพร่ประกาศชุดนี้เรียบร้อยแล้ว (${successCount} รายการ)`);
      }
    } finally {
      setBatchRunning(false);
    }
  }

  async function generateScript(row: BulkRow) {
    updateRow(row.uid, { scriptLoading: true, scriptOpen: true });
    try {
      const entity = amuletVerticalConfig.entities.find((e) => e.slug === row.entitySlug);
      const res = await fetch("/api/ai/script", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: row.title,
          entityName: entity?.nameTh ?? "พระเครื่อง",
          material: row.material,
          yearBe: row.yearBe,
          priceThb: Number(row.priceThb) || 0,
          certificateIssuer: row.certificateIssuer,
        }),
      });
      if (!res.ok) return;
      const script: ShortScriptResult = await res.json();
      updateRow(row.uid, { script, scriptLoading: false, scriptOpen: true });
    } catch {
      updateRow(row.uid, { scriptLoading: false });
    }
  }

  function exportCsv() {
    const headers = [
      "fileName",
      "title",
      "entity_slug",
      "material",
      "year_be",
      "price_thb",
      "certificate",
      "status",
      "listing_id",
    ];
    const escape = (v: string) => `"${v.replaceAll('"', '""').replace(/\r?\n/g, " ")}"`;
    const lines = [
      headers.join(","),
      ...rows.map((r) =>
        [
          r.fileName,
          r.title,
          r.entitySlug,
          r.material,
          r.yearBe,
          r.priceThb,
          r.certificateIssuer,
          r.status,
          r.publishedId ?? "",
        ]
          .map(escape)
          .join(",")
      ),
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `siamxo-bulk-import-${rows.length}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function copyScriptText(uid: string, script: ShortScriptResult) {
    const text = `[HOOK 3 วิ]\n${script.hook}\n\n[เนื้อหา]\n${script.body}\n\n[CTA]\n${script.cta}\n\n[แคปชัน]\n${script.caption}\n${script.hashtags.join(" ")}`;
    await navigator.clipboard.writeText(text);
    setCopiedId(uid);
    setTimeout(() => setCopiedId(null), 1800);
  }

  const materialOptions =
    amuletVerticalConfig.attributes.find((a) => a.key === "material")?.options ?? [];
  const certOptions =
    amuletVerticalConfig.attributes.find((a) => a.key === "certificateIssuer")?.options ?? [];

  const unpublishedCount = rows.filter((r) => r.status !== "published").length;
  const publishedCount = rows.filter((r) => r.status === "published").length;

  return (
    <div className="space-y-5">
      {/* Status Banner */}
      <div className="card-float flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-[13.5px] text-[#4B4B47]">
        <span>
          แพ็กเกจ <strong className="text-ink">{planLabel}</strong> · อัปโหลดได้ครั้งละสูงสุด{" "}
          <strong className="text-ink">20 องค์</strong> (หากเว้นราคาไว้ ระบบจะตั้งเป็น "โทรสอบถาม")
        </span>
        {remainingQuota !== null ? (
          <span className="rounded-full bg-white px-3 py-1 text-[12.5px] font-semibold text-ink ring-1 ring-black/[0.06] tabular-nums">
            โควตาประกาศคงเหลือ: {remainingQuota} องค์
          </span>
        ) : (
          <span className="rounded-full bg-white px-3 py-1 text-[12.5px] font-semibold text-sage-dark ring-1 ring-black/[0.06]">
            โควตาประกาศไม่จำกัด
          </span>
        )}
      </div>

      {bannerNotice ? (
        <div className="flex items-center gap-2 rounded-xl bg-sage-soft px-4 py-3 text-[13.5px] font-medium text-sage-dark">
          <CheckCircle2 className="h-4.5 w-4.5 shrink-0" />
          <span>{bannerNotice}</span>
        </div>
      ) : null}

      {bannerError ? (
        <div className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-[13.5px] font-medium text-red-700">
          <AlertTriangle className="h-4.5 w-4.5 shrink-0" />
          <span>{bannerError}</span>
        </div>
      ) : null}

      {/* Dropzone */}
      <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-cerulean/40 bg-cerulean-soft/30 px-6 py-9 text-center transition hover:border-cerulean hover:bg-cerulean-soft/50 cursor-pointer">
        <Upload className="h-7 w-7 text-cerulean mb-2" />
        <span className="text-[15px] font-bold text-ink">
          คลิกเลือกหรือลากรูปหน้าปกหลายไฟล์พร้อมกัน (สูงสุด 20 องค์/รอบ)
        </span>
        <span className="mt-1 text-[13px] text-[#555550]">
          1 รูปหลัก = 1 องค์ · กด &quot;+ รูปเพิ่ม&quot; ในแต่ละแถวเพื่อแนบด้านหลัง / ขอบ / กล่อง / บัตร (สูงสุด {maxPhotosPerListing} รูป/องค์) · วางรูปด้วย Ctrl+V ได้
        </span>
        <input
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            void handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </label>

      {/* Toolbar */}
      {rows.length > 0 ? (
        <div className="card-float flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-[#555550]">
            <span>
              ทั้งหมด <strong className="text-ink">{rows.length}</strong> องค์
            </span>
            {publishedCount > 0 ? (
              <span className="rounded-full bg-sage-soft px-2.5 py-0.5 text-[12px] font-semibold text-sage-dark">
                ลงขายแล้ว {publishedCount}
              </span>
            ) : null}
            {duplicateMap.size > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[12px] font-semibold text-amber-800">
                <AlertTriangle className="h-3.5 w-3.5" />
                พบรูปคล้าย/ซ้ำ {duplicateMap.size}
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={batchRunning}
              onClick={analyzeAllPending}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-cerulean px-4 text-[13px] font-semibold text-white hover:bg-cerulean-dark transition cursor-pointer disabled:opacity-60"
            >
              {batchRunning ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              AI เติมข้อมูลที่รออยู่
            </button>
            <button
              type="button"
              disabled={batchRunning || unpublishedCount === 0}
              onClick={publishAllUnpublished}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-brand px-4 text-[13px] font-semibold text-white hover:bg-brand-dark transition cursor-pointer disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              เผยแพร่ลงร้านทั้งหมด ({unpublishedCount})
            </button>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#F3F3F0] px-3.5 text-[13px] font-medium text-ink hover:bg-[#E7E7E2] cursor-pointer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              CSV
            </button>
          </div>
        </div>
      ) : null}

      {/* Editable Rows */}
      <div className="space-y-3">
        {rows.map((row, idx) => {
          const dup = duplicateMap.get(idx);
          const isPublished = row.status === "published";
          const isBusy = row.status === "analyzing" || row.status === "publishing";

          return (
            <div
              key={row.uid}
              className={`card-float p-4 space-y-3 ${
                isPublished
                  ? "ring-1 ring-sage-line bg-sage-soft/20"
                  : dup
                  ? "ring-1 ring-amber-300"
                  : ""
              }`}
            >
              <div className="grid gap-4 lg:grid-cols-[88px_minmax(0,1fr)_auto]">
                <div className="space-y-1">
                  <div className="h-20 w-20 overflow-hidden rounded-xl border border-[#E5E5E0] bg-[#F7F7F5] flex items-center justify-center">
                    {row.previewUrl ? (
                      <img
                        src={row.previewUrl}
                        alt={row.fileName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-[11px] font-mono text-[#888882]">#{idx + 1}</span>
                    )}
                  </div>
                  <div className="truncate font-mono text-[10px] text-[#888882]">
                    {isPublished ? `ID #${row.publishedId}` : row.phash.slice(0, 8)}
                  </div>
                </div>

                <div className="min-w-0 space-y-2.5">
                  {dup && !isPublished ? (
                    <div className="flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                      <span>
                        แจ้งเตือนรูปซ้ำ/คล้ายกับ <strong>{dup.duplicateOfLabel}</strong>
                      </span>
                    </div>
                  ) : null}

                  {row.errorMsg ? (
                    <div className="rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700">
                      {row.errorMsg}
                    </div>
                  ) : null}

                  <input
                    type="text"
                    disabled={isPublished}
                    value={row.title}
                    onChange={(e) => updateRow(row.uid, { title: e.target.value })}
                    placeholder="หัวข้อประกาศ / ชื่อรุ่น"
                    className="h-9 w-full rounded-lg border border-[#DCDCD6] bg-white px-3 text-sm font-medium text-ink disabled:bg-[#F5F5F3]"
                  />

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    <select
                      disabled={isPublished}
                      value={row.entitySlug}
                      onChange={(e) => updateRow(row.uid, { entitySlug: e.target.value })}
                      className="h-8 rounded-lg border border-[#DCDCD6] bg-white px-2 text-xs disabled:bg-[#F5F5F3]"
                    >
                      {categoryEntities.map((e) => (
                        <option key={e.slug} value={e.slug}>
                          {e.nameTh}
                        </option>
                      ))}
                    </select>
                    <select
                      disabled={isPublished}
                      value={row.material}
                      onChange={(e) => updateRow(row.uid, { material: e.target.value })}
                      className="h-8 rounded-lg border border-[#DCDCD6] bg-white px-2 text-xs disabled:bg-[#F5F5F3]"
                    >
                      {materialOptions.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      disabled={isPublished}
                      value={row.yearBe}
                      onChange={(e) => updateRow(row.uid, { yearBe: e.target.value })}
                      placeholder="ปี พ.ศ."
                      className="h-8 rounded-lg border border-[#DCDCD6] bg-white px-2.5 text-xs disabled:bg-[#F5F5F3]"
                    />
                    <select
                      disabled={isPublished}
                      value={row.certificateIssuer}
                      onChange={(e) =>
                        updateRow(row.uid, { certificateIssuer: e.target.value })
                      }
                      className="h-8 rounded-lg border border-[#DCDCD6] bg-white px-2 text-xs disabled:bg-[#F5F5F3]"
                    >
                      {certOptions.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      disabled={isPublished}
                      value={row.priceThb}
                      onChange={(e) => updateRow(row.uid, { priceThb: e.target.value })}
                      placeholder="ราคา (0=โทรถาม)"
                      className="h-8 rounded-lg border border-[#DCDCD6] bg-white px-2.5 text-xs font-semibold tabular-nums col-span-2 sm:col-span-1 disabled:bg-[#F5F5F3]"
                    />
                  </div>

                  {/* Per-row Extra Photos (back, rim, box, certificate) */}
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    {row.extraPhotos.map((ex, exIdx) => (
                      <div
                        key={ex.id}
                        className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-[#E5E5E0] bg-[#F7F7F5]"
                      >
                        <img
                          src={ex.previewUrl}
                          alt={`รูปเพิ่มเติม ${exIdx + 2}`}
                          className="h-full w-full object-cover"
                        />
                        {!isPublished && !isBusy ? (
                          <button
                            type="button"
                            onClick={() => removeExtraPhoto(row.uid, ex.id)}
                            aria-label="ลบรูปเพิ่มเติม"
                            className="absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-black/65 text-white hover:bg-red-600 cursor-pointer"
                          >
                            <X className="h-2.5 w-2.5" />
                          </button>
                        ) : null}
                      </div>
                    ))}
                    {!isPublished && 1 + row.extraPhotos.length < maxPhotosPerListing ? (
                      <label className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-cerulean/40 bg-cerulean-soft/25 px-3 text-[12px] font-medium text-cerulean hover:border-cerulean hover:bg-cerulean-soft/50 transition">
                        <ImagePlus className="h-3.5 w-3.5 shrink-0" />
                        <span>+ รูปเพิ่ม (หลัง/กล่อง/บัตร)</span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={(e) => {
                            void addExtraPhotos(row.uid, e.target.files);
                            e.target.value = "";
                          }}
                        />
                      </label>
                    ) : null}
                    <span className="text-[11px] font-medium text-[#787872] tabular-nums">
                      รวม {1 + row.extraPhotos.length}/{maxPhotosPerListing} รูป
                    </span>
                  </div>
                </div>

                <div className="flex lg:flex-col items-center lg:items-stretch gap-1.5 shrink-0">
                  {isPublished && row.publishedId ? (
                    <>
                      <span className="inline-flex h-8 items-center justify-center gap-1 rounded-lg bg-sage-soft px-3 text-xs font-bold text-sage-dark">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        เผยแพร่แล้ว
                      </span>
                      <Link
                        href={`/item/${row.publishedId}`}
                        className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-[#DCDCD6] bg-white px-3 text-xs font-medium text-ink hover:bg-[#F5F5F3]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        ดูสินค้า
                      </Link>
                      <Link
                        href={`/dashboard/edit/${row.publishedId}`}
                        className="inline-flex h-8 items-center justify-center gap-1 rounded-lg bg-amber-50 px-3 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                      >
                        เพิ่มรูป/แก้ไข
                      </Link>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => analyzeOne(row)}
                        className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-[#DCDCD6] bg-white px-2.5 text-xs font-medium text-ink hover:bg-[#F7F7F5] cursor-pointer disabled:opacity-50"
                      >
                        {row.status === "analyzing" ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5 text-cerulean" />
                        )}
                        AI เติมข้อมูล
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => publishOne(row)}
                        className="inline-flex h-8 items-center justify-center gap-1 rounded-lg bg-brand px-2.5 text-xs font-semibold text-white hover:bg-brand-dark cursor-pointer disabled:opacity-50"
                      >
                        {row.status === "publishing" ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Send className="h-3.5 w-3.5" />
                        )}
                        ลงขายทันที
                      </button>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          disabled={row.scriptLoading}
                          onClick={() => generateScript(row)}
                          className="flex-1 inline-flex h-8 items-center justify-center gap-1 rounded-lg bg-ink px-2 text-xs font-medium text-white hover:bg-[#2C2C2A] cursor-pointer disabled:opacity-50"
                          title="สร้างสคริปต์คลิปสั้น"
                        >
                          <Film className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeRow(row.uid)}
                          aria-label="ลบรายการ"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E5E0] text-[#888882] hover:border-red-300 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {row.scriptOpen && row.script ? (
                <div className="rounded-xl border border-[#E5E5E0] bg-[#FAFAFA] p-4 space-y-2.5 text-[13px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink">
                      สคริปต์คลิปสั้น 30 วินาที
                    </span>
                    <button
                      type="button"
                      onClick={() => copyScriptText(row.uid, row.script!)}
                      className="inline-flex h-7 items-center gap-1 rounded border border-[#DCDCD6] bg-white px-2.5 text-xs font-medium text-ink hover:bg-[#F2F2EE] cursor-pointer"
                    >
                      {copiedId === row.uid ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-sage-dark" />
                          คัดลอกแล้ว
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          คัดลอกสคริปต์
                        </>
                      )}
                    </button>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <div>
                      <div className="text-[11px] font-semibold text-brand">HOOK (3 วิ)</div>
                      <p className="mt-0.5 text-ink">{row.script.hook}</p>
                    </div>
                    <div>
                      <div className="text-[11px] font-semibold text-[#666662]">เนื้อหา</div>
                      <p className="mt-0.5 text-[#444440]">{row.script.body}</p>
                    </div>
                    <div>
                      <div className="text-[11px] font-semibold text-[#666662]">CTA</div>
                      <p className="mt-0.5 text-[#444440]">{row.script.cta}</p>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {rows.length > 0 ? (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              const payload = rows.map((r) => ({
                title: r.title,
                entity_slug: r.entitySlug,
                price_thb: Number(r.priceThb) || 0,
                phash: r.phash,
                attributes: {
                  material: r.material,
                  yearBe: r.yearBe ? Number(r.yearBe) : undefined,
                  certificateIssuer: r.certificateIssuer,
                },
                description: r.description,
                status: r.status,
                listing_id: r.publishedId ?? null,
              }));
              const blob = new Blob([JSON.stringify(payload, null, 2)], {
                type: "application/json",
              });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = `siamxo-bulk-${rows.length}.json`;
              a.click();
              URL.revokeObjectURL(url);
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#DCDCD6] bg-white px-4 text-[12.5px] font-medium text-[#555550] hover:bg-[#F5F5F3] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            สำรองรายการทั้งหมดเป็น JSON
          </button>
        </div>
      ) : null}
    </div>
  );
}
