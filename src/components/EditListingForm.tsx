"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  GripVertical,
  Loader2,
  Plus,
  Save,
  Star,
  Tag,
  Wand2,
  X,
} from "lucide-react";
import { amuletVerticalConfig } from "@/config/verticals/amulet";
import {
  BLESSING_ASPECTS,
  MAX_BLESSINGS_PER_LISTING,
} from "@/data/amulet-auspicious";
import { computeImageDHash, findDuplicateHashes } from "@/lib/image-hash";
import {
  processImageVersions,
  type OptimizedImageVersions,
} from "@/lib/image-optimize";
import { ProvinceCombobox } from "@/components/ProvinceCombobox";
import { MonkCombobox } from "@/components/MonkCombobox";
import {
  SellPhotoEditorModal,
  type PhotoEditState,
} from "@/components/SellPhotoEditorModal";

const MAX_TAGS = 8;
const MAX_TAG_LEN = 30;
const GUARANTEE_PRESETS = [
  "รับประกันแท้ตลอดชีพ",
  "รับประกันแท้ 30 วัน",
  "พิจารณาตามรูป",
];

type PriceMode = "fixed" | "negotiable" | "call" | "show";

export interface ExistingEditableMedia {
  id: string;
  path: string;
  fullUrl: string;
  thumbUrl: string;
  phash?: string;
}

export interface EditableListingInitial {
  id: string;
  title: string;
  entitySlug: string;
  description: string;
  priceThb: number;
  priceType: PriceMode;
  status: string;
  province: string;
  tags: string[];
  attributes: Record<string, unknown>;
  media: ExistingEditableMedia[];
}

interface EditPhotoItem {
  uid: string;
  isExisting: boolean;
  existing?: ExistingEditableMedia;
  originalFile?: File;
  file?: File;
  previewUrl: string;
  editNote?: string;
  editState?: PhotoEditState;
  dhash?: string;
  optimized?: OptimizedImageVersions;
}

interface EditListingFormProps {
  initial: EditableListingInitial;
  maxPhotos: number;
  photoFullEdgePx: number;
  defaultPhone: string;
  defaultLineId: string;
}

export function EditListingForm({
  initial,
  maxPhotos,
  photoFullEdgePx,
  defaultPhone,
  defaultLineId,
}: EditListingFormProps) {
  const router = useRouter();
  const maxPhotosRef = useRef(maxPhotos);
  maxPhotosRef.current = maxPhotos;

  const materialOptions =
    amuletVerticalConfig.attributes.find((a) => a.key === "material")?.options ?? [];
  const casingOptions =
    amuletVerticalConfig.attributes.find((a) => a.key === "casing")?.options ?? [];
  const certOptions =
    amuletVerticalConfig.attributes.find((a) => a.key === "certificateIssuer")?.options ?? [];
  const categoryEntities = useMemo(
    () => amuletVerticalConfig.entities.filter((e) => e.entityType !== "monk"),
    []
  );

  const initAttrs = initial.attributes ?? {};
  const initMaterialRaw = String(initAttrs.material ?? "เนื้อผง");
  const materialMatches = materialOptions.some((o) => o.value === initMaterialRaw);
  const initCasingRaw = String(initAttrs.casing ?? "ไม่เลี่ยม");
  const casingMatchedOption = casingOptions.find(
    (o) => o.value === initCasingRaw || o.label === initCasingRaw
  );
  const initCertRaw = String(initAttrs.certificateIssuer ?? "none");
  const certMatchedOption = certOptions.find(
    (o) => o.value === initCertRaw || o.label === initCertRaw
  );
  const initGuaranteeRaw = String(initAttrs.guarantee ?? "รับประกันแท้ 30 วัน");
  const guaranteeMatches = GUARANTEE_PRESETS.includes(initGuaranteeRaw);

  const [photos, setPhotos] = useState<EditPhotoItem[]>(() =>
    initial.media.map((m, idx) => ({
      uid: `existing-${m.id}-${idx}`,
      isExisting: true,
      existing: m,
      previewUrl: m.fullUrl,
      dhash: m.phash,
    }))
  );
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [editingPhotoId, setEditingPhotoId] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const [title, setTitle] = useState(initial.title);
  const [entitySlug, setEntitySlug] = useState(
    categoryEntities.some((e) => e.slug === initial.entitySlug)
      ? initial.entitySlug
      : categoryEntities[0]?.slug ?? "phra-somdej"
  );
  const [monkName, setMonkName] = useState(String(initAttrs.monkName ?? ""));
  const [temple, setTemple] = useState(String(initAttrs.temple ?? ""));
  const [edition, setEdition] = useState(String(initAttrs.edition ?? ""));
  const [yearBe, setYearBe] = useState(initAttrs.yearBe ? String(initAttrs.yearBe) : "");
  const [material, setMaterial] = useState(materialMatches ? initMaterialRaw : "อื่นๆ");
  const [materialOther, setMaterialOther] = useState(materialMatches ? "" : initMaterialRaw);
  const [casing, setCasing] = useState(casingMatchedOption ? casingMatchedOption.value : "อื่นๆ");
  const [casingOther, setCasingOther] = useState(casingMatchedOption ? "" : initCasingRaw);
  const [certIssuer, setCertIssuer] = useState(
    certMatchedOption ? certMatchedOption.value : initCertRaw === "none" ? "none" : "อื่นๆ"
  );
  const [certIssuerOther, setCertIssuerOther] = useState(
    certMatchedOption || initCertRaw === "none" ? "" : initCertRaw
  );
  const [guarantee, setGuarantee] = useState(guaranteeMatches ? initGuaranteeRaw : "อื่นๆ");
  const [guaranteeOther, setGuaranteeOther] = useState(guaranteeMatches ? "" : initGuaranteeRaw);
  const [hasBox, setHasBox] = useState(Boolean(initAttrs.hasBox));
  const [blessings, setBlessings] = useState<string[]>(
    Array.isArray(initAttrs.blessings)
      ? initAttrs.blessings.map(String).slice(0, MAX_BLESSINGS_PER_LISTING)
      : []
  );
  const [stockCode, setStockCode] = useState(String(initAttrs.stockCode ?? ""));
  const [tags, setTags] = useState<string[]>(initial.tags ?? []);
  const [tagDraft, setTagDraft] = useState("");

  const [priceMode, setPriceMode] = useState<PriceMode>(initial.priceType);
  const [price, setPrice] = useState(initial.priceThb > 0 ? String(initial.priceThb) : "");
  const [province, setProvince] = useState(initial.province || "กรุงเทพมหานคร");
  const [phone, setPhone] = useState(String(initAttrs.contactPhone ?? defaultPhone ?? ""));
  const [lineId, setLineId] = useState(String(initAttrs.contactLineId ?? defaultLineId ?? ""));
  const [description, setDescription] = useState(initial.description);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  async function enrichPhoto(uid: string, file: File) {
    try {
      const [dhash, optimized] = await Promise.all([
        computeImageDHash(file).catch(() => ""),
        processImageVersions(file, { fullMax: photoFullEdgePx }).catch(() => undefined),
      ]);
      setPhotos((prev) => prev.map((p) => (p.uid === uid ? { ...p, dhash, optimized } : p)));
    } catch {
      // ignore
    }
  }

  function addFiles(fileList: FileList | File[] | null) {
    if (!fileList) return;
    const incoming = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
    if (incoming.length === 0) return;
    setPhotoError(null);

    const limit = maxPhotosRef.current;
    const batch: EditPhotoItem[] = incoming.slice(0, limit).map((file, i) => ({
      uid: `new-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 8)}`,
      isExisting: false,
      originalFile: file,
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    setPhotos((prev) => {
      const remaining = limit - prev.length;
      if (remaining <= 0) return prev;
      return [...prev, ...batch.slice(0, remaining)];
    });

    setTimeout(() => {
      for (const item of batch) {
        if (item.file) void enrichPhoto(item.uid, item.file);
      }
    }, 0);
  }

  function removePhoto(uid: string) {
    setPhotos((prev) => {
      const target = prev.find((p) => p.uid === uid);
      if (target && !target.isExisting) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.uid !== uid);
    });
  }

  function setCoverPhoto(uid: string) {
    setPhotos((prev) => {
      const idx = prev.findIndex((p) => p.uid === uid);
      if (idx <= 0) return prev;
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.unshift(item);
      return next;
    });
  }

  function movePhoto(uid: string, dir: -1 | 1) {
    setPhotos((prev) => {
      const idx = prev.findIndex((p) => p.uid === uid);
      const targetIdx = idx + dir;
      if (idx < 0 || targetIdx < 0 || targetIdx >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
      return next;
    });
  }

  function reorderPhoto(sourceUid: string, targetUid: string) {
    if (sourceUid === targetUid) return;
    setPhotos((prev) => {
      const fromIdx = prev.findIndex((p) => p.uid === sourceUid);
      const toIdx = prev.findIndex((p) => p.uid === targetUid);
      if (fromIdx < 0 || toIdx < 0) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  }

  function handleSaveEditedPhoto(
    uid: string,
    editedFile: File,
    note: string,
    state: PhotoEditState
  ) {
    setPhotos((prev) =>
      prev.map((p) => {
        if (p.uid !== uid) return p;
        if (!p.isExisting) URL.revokeObjectURL(p.previewUrl);
        return {
          ...p,
          isExisting: false,
          existing: undefined,
          file: editedFile,
          previewUrl: URL.createObjectURL(editedFile),
          editNote: note,
          editState: state,
        };
      })
    );
    setEditingPhotoId(null);
    void enrichPhoto(uid, editedFile);
  }

  function handleResetPhoto(uid: string) {
    const target = photos.find((p) => p.uid === uid);
    if (!target || !target.originalFile) return;
    setPhotos((prev) =>
      prev.map((p) => {
        if (p.uid !== uid || !p.originalFile) return p;
        URL.revokeObjectURL(p.previewUrl);
        return {
          ...p,
          file: p.originalFile,
          previewUrl: URL.createObjectURL(p.originalFile),
          editNote: undefined,
          editState: undefined,
        };
      })
    );
    setEditingPhotoId(null);
    void enrichPhoto(uid, target.originalFile);
  }

  const duplicateMatches = useMemo(() => {
    return findDuplicateHashes(
      photos.map((p, idx) => ({
        label: idx === 0 ? "รูปปก" : `รูปที่ ${idx + 1}`,
        hash: p.dhash ?? "",
      }))
    );
  }, [photos]);

  function addTag(raw: string) {
    const clean = raw.replace(/[,#]+/g, " ").trim().slice(0, MAX_TAG_LEN);
    if (!clean) return;
    setTags((prev) => {
      if (prev.length >= MAX_TAGS || prev.includes(clean)) return prev;
      return [...prev, clean];
    });
    setTagDraft("");
  }

  function removeTag(tag: string) {
    setTags((prev) => prev.filter((t) => t !== tag));
  }

  const resolvedMaterial =
    material === "อื่นๆ" ? materialOther.trim() || "อื่นๆ" : material;
  const resolvedCasing =
    casing === "อื่นๆ"
      ? casingOther.trim() || "อื่นๆ"
      : casingOptions.find((o) => o.value === casing)?.label ?? casing;
  const resolvedCert =
    certIssuer === "none"
      ? "none"
      : certIssuer === "อื่นๆ"
      ? certIssuerOther.trim() || "สถาบันอื่น"
      : certIssuer;
  const resolvedGuarantee =
    guarantee === "อื่นๆ" ? guaranteeOther.trim() || "ตามข้อตกลงกับผู้ขาย" : guarantee;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSavedNotice(false);

    if (!title.trim()) {
      setErrorMsg("กรุณากรอกหัวข้อประกาศ");
      return;
    }
    if (photos.length === 0) {
      setPhotoError("ต้องมีรูปพระจริงอย่างน้อย 1 รูป");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setPhotoError(null);
    setSaving(true);

    try {
      const finalMedia: {
        path: string;
        fullUrl: string;
        thumbUrl: string;
        phash?: string;
      }[] = [];

      for (const photo of photos) {
        if (photo.isExisting && photo.existing) {
          finalMedia.push({
            path: photo.existing.path,
            fullUrl: photo.existing.fullUrl,
            thumbUrl: photo.existing.thumbUrl,
            phash: photo.dhash ?? photo.existing.phash,
          });
          continue;
        }
        if (!photo.file) continue;
        const opt =
          photo.optimized ??
          (await processImageVersions(photo.file, { fullMax: photoFullEdgePx }));
        const ext = opt.mimeType === "image/webp" ? "webp" : "jpg";
        const fd = new FormData();
        fd.append("full", new File([opt.fullBlob], `full.${ext}`, { type: opt.mimeType }));
        fd.append("thumb", new File([opt.thumbBlob], `thumb.${ext}`, { type: opt.mimeType }));
        fd.append("folder", "listings");

        const upRes = await fetch("/api/upload", { method: "POST", body: fd });
        const upData = await upRes.json();
        if (!upRes.ok) {
          throw new Error(upData.error || "อัปโหลดรูปใหม่ไม่สำเร็จ");
        }
        finalMedia.push({
          path: upData.path,
          fullUrl: upData.fullUrl || upData.publicUrl,
          thumbUrl: upData.thumbUrl || upData.publicUrl,
          phash: photo.dhash,
        });
      }

      const yearNum = yearBe ? Number(yearBe) : undefined;
      const numericPrice =
        priceMode === "fixed" || priceMode === "negotiable"
          ? Math.max(0, Number(price || 0))
          : 0;

      const res = await fetch(`/api/listings/${initial.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          entitySlug,
          description: description.trim(),
          priceType: priceMode,
          priceThb: numericPrice,
          province,
          tags,
          contactPhone: phone.trim(),
          contactLineId: lineId.trim(),
          attributes: {
            ...initAttrs,
            monkName: monkName.trim() || undefined,
            temple: temple.trim() || undefined,
            edition: edition.trim() || undefined,
            yearBe: yearNum && yearNum >= 2400 && yearNum <= 2600 ? yearNum : undefined,
            material: resolvedMaterial,
            casing: resolvedCasing,
            certificateIssuer: resolvedCert,
            guarantee: resolvedGuarantee,
            hasBox,
            blessings: blessings.length > 0 ? blessings : undefined,
            stockCode: stockCode.trim() || undefined,
          },
          media: finalMedia,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "บันทึกการแก้ไขไม่สำเร็จ");
      }

      setSavedNotice(true);
      router.refresh();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "เกิดข้อผิดพลาดในการบันทึก กรุณาลองใหม่"
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSaving(false);
    }
  }

  const editingPhoto = editingPhotoId ? photos.find((p) => p.uid === editingPhotoId) : null;
  const editingPhotoIndex = editingPhoto
    ? photos.findIndex((p) => p.uid === editingPhoto.uid)
    : -1;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {savedNotice ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sage-line bg-sage-soft px-5 py-3.5 text-[14px] text-sage-dark">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span>บันทึกการแก้ไขประกาศเรียบร้อยแล้ว</span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={`/item/${initial.id}`}
              className="rounded-full bg-sage-dark px-4 py-1.5 text-[12.5px] font-semibold text-white hover:opacity-90"
            >
              ดูหน้าสินค้าจริง →
            </Link>
            <Link
              href="/dashboard"
              className="rounded-full bg-white px-4 py-1.5 text-[12.5px] font-semibold text-ink ring-1 ring-black/10 hover:bg-[#F5F5F3]"
            >
              กลับหน้าจัดการร้าน
            </Link>
          </div>
        </div>
      ) : null}

      {errorMsg ? (
        <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-5 py-3.5 text-[14px] font-medium text-red-700">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      {/* Section 1: Photos */}
      <section className="card-float p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[17px] font-bold text-ink">
              1. รูปภาพพระเครื่อง ({photos.length}/{maxPhotos})
            </h2>
            <p className="text-[13px] text-[#666662]">
              ลากสลับลำดับได้ รูปแรกคือรูปปก — เพิ่มรูปใหม่หรือลบ/แทนที่รูปเดิมได้ทันที
            </p>
          </div>
          {photos.length < maxPhotos ? (
            <label className="inline-flex h-9 items-center gap-1.5 rounded-full bg-cerulean px-4 text-[13px] font-semibold text-white hover:bg-cerulean-dark transition cursor-pointer">
              <Plus className="h-4 w-4" />
              เพิ่มรูปภาพ
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  addFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
          ) : null}
        </div>

        {photoError ? (
          <div className="rounded-xl bg-red-50 px-4 py-2.5 text-[13px] font-medium text-red-700">
            {photoError}
          </div>
        ) : null}

        {duplicateMatches.length > 0 ? (
          <div className="flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-2.5 text-[13px] text-amber-950">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              พบรูปคล้ายหรือซ้ำกันในชุดนี้ ({duplicateMatches[0].label} กับ {duplicateMatches[0].duplicateOfLabel}) กรุณาตรวจสอบก่อนบันทึก
            </span>
          </div>
        ) : null}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {photos.map((photo, idx) => (
            <div
              key={photo.uid}
              draggable
              onDragStart={() => setDraggingId(photo.uid)}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverId(photo.uid);
              }}
              onDragLeave={() => setDragOverId(null)}
              onDrop={() => {
                if (draggingId) reorderPhoto(draggingId, photo.uid);
                setDraggingId(null);
                setDragOverId(null);
              }}
              onDragEnd={() => {
                setDraggingId(null);
                setDragOverId(null);
              }}
              className={`group relative overflow-hidden rounded-xl border bg-[#FAFAFA] transition ${
                dragOverId === photo.uid
                  ? "border-cerulean ring-2 ring-cerulean/30"
                  : idx === 0
                  ? "border-brand"
                  : "border-[#E5E5E0]"
              }`}
            >
              <div className="relative aspect-square overflow-hidden bg-[#F5F5F3]">
                <img
                  src={photo.previewUrl}
                  alt={`รูปที่ ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
                {idx === 0 ? (
                  <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-brand px-2.5 py-0.5 text-[10.5px] font-bold text-white shadow-sm">
                    <Star className="h-3 w-3 fill-white" />
                    รูปปก
                  </span>
                ) : (
                  <span className="absolute left-2 top-2 rounded-full bg-black/65 px-2 py-0.5 text-[10.5px] font-medium text-white">
                    รูป {idx + 1}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => removePhoto(photo.uid)}
                  aria-label="ลบรูป"
                  className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-[#444440] shadow-sm hover:text-red-600 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
                <span className="absolute bottom-2 left-2 hidden sm:inline-flex items-center gap-0.5 rounded bg-black/50 px-1.5 py-0.5 text-[10px] text-white">
                  <GripVertical className="h-3 w-3" />
                  ลากสลับ
                </span>
              </div>

              <div className="flex items-center justify-between gap-1 border-t border-[#ECECE6] bg-white px-2 py-1.5 text-[11px]">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => movePhoto(photo.uid, -1)}
                    aria-label="เลื่อนซ้าย"
                    className="inline-flex h-6 w-6 items-center justify-center rounded hover:bg-[#F3F3F0] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowLeft className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === photos.length - 1}
                    onClick={() => movePhoto(photo.uid, 1)}
                    aria-label="เลื่อนขวา"
                    className="inline-flex h-6 w-6 items-center justify-center rounded hover:bg-[#F3F3F0] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
                <div className="flex items-center gap-1">
                  {!photo.isExisting && photo.file ? (
                    <button
                      type="button"
                      onClick={() => setEditingPhotoId(photo.uid)}
                      className="inline-flex h-6 items-center gap-1 rounded px-1.5 font-medium text-cerulean hover:bg-cerulean-soft cursor-pointer"
                    >
                      <Wand2 className="h-3 w-3" />
                      แต่ง
                    </button>
                  ) : null}
                  {idx > 0 ? (
                    <button
                      type="button"
                      onClick={() => setCoverPhoto(photo.uid)}
                      className="inline-flex h-6 items-center rounded px-1.5 font-medium text-brand hover:bg-brand-soft cursor-pointer"
                    >
                      ตั้งปก
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: Core Details */}
      <section className="card-float p-5 sm:p-6 space-y-4">
        <h2 className="text-[17px] font-bold text-ink">2. ข้อมูลและสเปกพระเครื่อง</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-[14px] font-semibold text-ink">
              ชื่อรุ่น / หัวข้อประกาศ <span className="text-brand">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3.5 text-[15px] text-ink focus:border-cerulean focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[14px] font-semibold text-ink">
              ประเภทวัตถุมงคล
            </label>
            <select
              value={entitySlug}
              onChange={(e) => setEntitySlug(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#DCDCD6] bg-white px-3 text-[14.5px] text-ink focus:border-cerulean focus:outline-none"
            >
              {categoryEntities.map((e) => (
                <option key={e.slug} value={e.slug}>
                  {e.nameTh}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-[14px] font-semibold text-ink">
              พระเกจิ / สายสำนัก (ถ้ามี)
            </label>
            <MonkCombobox value={monkName} onChange={setMonkName} />
          </div>

          <div>
            <label className="mb-1.5 block text-[14px] font-semibold text-ink">
              วัด / สำนัก
            </label>
            <input
              type="text"
              value={temple}
              onChange={(e) => setTemple(e.target.value)}
              placeholder="เช่น วัดบ้านไร่"
              className="h-11 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3.5 text-[14.5px] focus:border-cerulean focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[14px] font-semibold text-ink">
              ชื่อรุ่น / พิมพ์
            </label>
            <input
              type="text"
              value={edition}
              onChange={(e) => setEdition(e.target.value)}
              placeholder="เช่น เจริญพรล่าง"
              className="h-11 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3.5 text-[14.5px] focus:border-cerulean focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[14px] font-semibold text-ink">
              ปี พ.ศ.
            </label>
            <input
              type="number"
              min={2400}
              max={2600}
              value={yearBe}
              onChange={(e) => setYearBe(e.target.value)}
              placeholder="เช่น 2536"
              className="h-11 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3.5 text-[14.5px] tabular-nums focus:border-cerulean focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[14px] font-semibold text-ink">
              รหัสพระในร้าน (Stock Code)
            </label>
            <input
              type="text"
              value={stockCode}
              onChange={(e) => setStockCode(e.target.value)}
              placeholder="เช่น SX-012"
              className="h-11 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3.5 text-[14.5px] focus:border-cerulean focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[14px] font-semibold text-ink">
              เนื้อพระ
            </label>
            <select
              value={material}
              onChange={(e) => setMaterial(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#DCDCD6] bg-white px-3 text-[14.5px] focus:border-cerulean focus:outline-none"
            >
              {materialOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            {material === "อื่นๆ" ? (
              <input
                type="text"
                value={materialOther}
                onChange={(e) => setMaterialOther(e.target.value)}
                placeholder="ระบุเนื้อพระเพิ่มเติม"
                className="mt-2 h-10 w-full rounded-xl border border-[#DCDCD6] px-3 text-[14px]"
              />
            ) : null}
          </div>

          <div>
            <label className="mb-1.5 block text-[14px] font-semibold text-ink">
              กรอบ / การเลี่ยม
            </label>
            <select
              value={casing}
              onChange={(e) => setCasing(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#DCDCD6] bg-white px-3 text-[14.5px] focus:border-cerulean focus:outline-none"
            >
              {casingOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            {casing === "อื่นๆ" ? (
              <input
                type="text"
                value={casingOther}
                onChange={(e) => setCasingOther(e.target.value)}
                placeholder="ระบุลักษณะกรอบ"
                className="mt-2 h-10 w-full rounded-xl border border-[#DCDCD6] px-3 text-[14px]"
              />
            ) : null}
          </div>

          <div>
            <label className="mb-1.5 block text-[14px] font-semibold text-ink">
              บัตรรับรองพระแท้
            </label>
            <select
              value={certIssuer}
              onChange={(e) => setCertIssuer(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#DCDCD6] bg-white px-3 text-[14.5px] focus:border-cerulean focus:outline-none"
            >
              {certOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            {certIssuer === "อื่นๆ" ? (
              <input
                type="text"
                value={certIssuerOther}
                onChange={(e) => setCertIssuerOther(e.target.value)}
                placeholder="ระบุชื่อสถาบัน"
                className="mt-2 h-10 w-full rounded-xl border border-[#DCDCD6] px-3 text-[14px]"
              />
            ) : null}
          </div>

          <div>
            <label className="mb-1.5 block text-[14px] font-semibold text-ink">
              เงื่อนไขรับประกัน
            </label>
            <select
              value={guarantee}
              onChange={(e) => setGuarantee(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#DCDCD6] bg-white px-3 text-[14.5px] focus:border-cerulean focus:outline-none"
            >
              {GUARANTEE_PRESETS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
              <option value="อื่นๆ">อื่นๆ (ระบุเอง)</option>
            </select>
            {guarantee === "อื่นๆ" ? (
              <input
                type="text"
                value={guaranteeOther}
                onChange={(e) => setGuaranteeOther(e.target.value)}
                placeholder="เช่น รับประกันแท้คืนเต็มจำนวน 7 วัน"
                className="mt-2 h-10 w-full rounded-xl border border-[#DCDCD6] px-3 text-[14px]"
              />
            ) : null}
          </div>

          <div className="sm:col-span-2">
            <label className="inline-flex items-center gap-2.5 cursor-pointer text-[14.5px] font-medium text-ink">
              <input
                type="checkbox"
                checked={hasBox}
                onChange={(e) => setHasBox(e.target.checked)}
                className="h-4.5 w-4.5 rounded border-[#C8C8C0] accent-brand"
              />
              มีกล่องเดิมจากวัด
            </label>
          </div>

          <div className="sm:col-span-2 space-y-2">
            <label className="block text-[14px] font-semibold text-ink">
              พุทธคุณ / เด่นด้าน (เลือกได้สูงสุด {MAX_BLESSINGS_PER_LISTING} ข้อ)
            </label>
            <div className="flex flex-wrap gap-2">
              {BLESSING_ASPECTS.map((b) => {
                const selected = blessings.includes(b.id);
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      setBlessings((prev) => {
                        if (prev.includes(b.id)) return prev.filter((x) => x !== b.id);
                        if (prev.length >= MAX_BLESSINGS_PER_LISTING) return prev;
                        return [...prev, b.id];
                      });
                    }}
                    className={`rounded-full px-3 py-1.5 text-[12.5px] font-medium transition cursor-pointer ${
                      selected
                        ? "bg-brand text-white"
                        : "bg-[#F3F3F0] text-[#4B4B47] hover:bg-brand-soft hover:text-brand"
                    }`}
                  >
                    {b.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-[14px] font-semibold text-ink">
              รายละเอียดเพิ่มเติม
            </label>
            <textarea
              rows={5}
              maxLength={4000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="เล่าสภาพพระ ตำหนิสำคัญ นัดรับได้ที่ไหน หรือเงื่อนไขการส่งพัสดุ"
              className="w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3.5 py-3 text-[14.5px] leading-relaxed focus:border-cerulean focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2 space-y-2">
            <label className="block text-[14px] font-semibold text-ink">
              แท็กค้นหา ({tags.length}/{MAX_TAGS})
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#888882]" />
                <input
                  type="text"
                  value={tagDraft}
                  onChange={(e) => setTagDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      addTag(tagDraft);
                    }
                  }}
                  placeholder="พิมพ์แท็กแล้วกด Enter เช่น เหรียญยอดนิยม"
                  className="h-10 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] pl-9 pr-3 text-[14px] focus:border-cerulean focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => addTag(tagDraft)}
                className="inline-flex h-10 items-center rounded-xl bg-[#F3F3F0] px-4 text-[13.5px] font-semibold text-ink hover:bg-[#E7E7E2] cursor-pointer"
              >
                เพิ่มแท็ก
              </button>
            </div>
            {tags.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {tags.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 rounded-full bg-cerulean-soft px-3 py-1 text-[12.5px] font-medium text-cerulean"
                  >
                    #{t}
                    <button
                      type="button"
                      onClick={() => removeTag(t)}
                      aria-label={`ลบแท็ก ${t}`}
                      className="hover:text-red-600 cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* Section 3: Price & Contact */}
      <section className="card-float p-5 sm:p-6 space-y-4">
        <h2 className="text-[17px] font-bold text-ink">3. ราคาและข้อมูลติดต่อผู้ขาย</h2>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "fixed", label: "ระบุราคา" },
              { id: "negotiable", label: "ระบุราคา (ต่อรองได้)" },
              { id: "call", label: "โทรสอบถาม" },
              { id: "show", label: "พระโชว์" },
            ] as { id: PriceMode; label: string }[]
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setPriceMode(mode.id)}
              className={`rounded-full px-4 py-2 text-[13.5px] font-semibold transition cursor-pointer ${
                priceMode === mode.id
                  ? "bg-ink text-white"
                  : "bg-[#F3F3F0] text-[#4B4B47] hover:bg-[#E7E7E2]"
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        {priceMode === "fixed" || priceMode === "negotiable" ? (
          <div className="max-w-xs">
            <label className="mb-1.5 block text-[14px] font-semibold text-ink">
              ราคาเปิดเช่า (บาท)
            </label>
            <input
              type="number"
              min={0}
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="เช่น 3500"
              className="h-11 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3.5 text-[16px] font-bold tabular-nums text-brand focus:border-brand focus:bg-white focus:outline-none"
            />
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-[14px] font-semibold text-ink">
              จังหวัด
            </label>
            <ProvinceCombobox value={province} onChange={setProvince} />
          </div>
          <div>
            <label className="mb-1.5 block text-[14px] font-semibold text-ink">
              เบอร์โทรติดต่อ
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="08x-xxx-xxxx"
              className="h-11 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3.5 text-[14.5px] focus:border-cerulean focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[14px] font-semibold text-ink">
              LINE ID
            </label>
            <input
              type="text"
              value={lineId}
              onChange={(e) => setLineId(e.target.value)}
              placeholder="@lineid"
              className="h-11 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3.5 text-[14.5px] focus:border-cerulean focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Submit Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <Link
          href="/dashboard"
          className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#F3F3F0] px-5 text-[14px] font-semibold text-ink hover:bg-[#E7E7E2] transition"
        >
          <ArrowLeft className="h-4 w-4" />
          กลับหน้าจัดการร้าน
        </Link>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-7 text-[15px] font-bold text-white shadow-sm hover:bg-brand-dark transition cursor-pointer disabled:opacity-60"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              กำลังบันทึกการแก้ไข...
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              บันทึกการแก้ไขประกาศ
            </>
          )}
        </button>
      </div>

      {editingPhoto && editingPhoto.originalFile ? (
        <SellPhotoEditorModal
          originalFile={editingPhoto.originalFile}
          isCover={editingPhotoIndex === 0}
          initialState={editingPhoto.editState}
          onClose={() => setEditingPhotoId(null)}
          onReset={() => handleResetPhoto(editingPhoto.uid)}
          onSave={(file, note, state) =>
            handleSaveEditedPhoto(editingPhoto.uid, file, note, state)
          }
        />
      ) : null}
    </form>
  );
}
