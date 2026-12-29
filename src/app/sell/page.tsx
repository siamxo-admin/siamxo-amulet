"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import QRCode from "qrcode";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  ChevronDown,
  Copy,
  Crown,
  Download,
  FileText,
  GripVertical,
  Layers,
  Loader2,
  Package,
  Plus,
  ShieldAlert,
  Sparkles,
  Star,
  Tag,
  Upload,
  Wand2,
  X,
} from "lucide-react";
import { amuletVerticalConfig } from "@/config/verticals/amulet";
import {
  BLESSING_ASPECTS,
  MAX_BLESSINGS_PER_LISTING,
} from "@/data/amulet-auspicious";
import { consumeScanHandoff } from "@/lib/scan-handoff";
import { consumeSellDraft, saveSellDraft } from "@/lib/sell-draft-db";
import { computeImageDHash, findDuplicateHashes } from "@/lib/image-hash";
import {
  compressImageForAiScan,
  processImageVersions,
  type OptimizedImageVersions,
} from "@/lib/image-optimize";
import { convertPdfToImageFiles } from "@/lib/pdf-to-images";
import { AdSlot } from "@/components/AdSlot";
import { ProvinceCombobox } from "@/components/ProvinceCombobox";
import { MonkCombobox } from "@/components/MonkCombobox";
import {
  SellPhotoEditorModal,
  type PhotoEditState,
} from "@/components/SellPhotoEditorModal";
import type { AiScanResult } from "@/types/collectible";

const MAX_PHOTOS = 4;
const MAX_ADMIN_PHOTOS = 12;
const MAX_TAGS = 8;
const MAX_TAG_LEN = 30;
const CONTACT_STORAGE_KEY = "siamxo-seller-contact-v1";
const LAST_STOCK_STORAGE_KEY = "siamxo-last-stock-code-v1";

function incrementStockCode(code: string): string {
  const trimmed = code.trim();
  if (!trimmed) return "SX-001";
  const match = trimmed.match(/^(.*?)(\d+)$/);
  if (!match) return `${trimmed}-2`;
  const prefix = match[1];
  const digits = match[2];
  const nextNum = String(Number(digits) + 1).padStart(digits.length, "0");
  return `${prefix}${nextNum}`;
}

type PriceMode = "fixed" | "call" | "show";

interface SellPhoto {
  id: string;
  originalFile: File;
  file: File;
  previewUrl: string;
  editNote?: string;
  editState?: PhotoEditState;
  dhash?: string;
  optimized?: OptimizedImageVersions;
}

interface AiHints {
  suggestedCategorySlug?: string;
  suggestedCategoryName?: string;
  yearLabel?: string;
  yearBe?: number;
  edition?: string;
  codes: string[];
}

function matchMaterialOption(raw: string): string {
  const options =
    amuletVerticalConfig.attributes.find((a) => a.key === "material")?.options ?? [];
  const exact = options.find((o) => o.value === raw);
  if (exact) return exact.value;
  const lower = raw.toLowerCase();
  const fuzzy = options.find(
    (o) =>
      o.value !== "อื่นๆ" &&
      (lower.includes(o.value.replace("เนื้อ", "")) || lower.includes(o.value))
  );
  return fuzzy?.value ?? "อื่นๆ";
}

function matchCasingOption(raw: string): string {
  const options =
    amuletVerticalConfig.attributes.find((a) => a.key === "casing")?.options ?? [];
  const exact = options.find((o) => o.value === raw);
  if (exact) return exact.value;
  const lower = raw.toLowerCase();
  const fuzzy = options.find(
    (o) => lower.includes(o.value.toLowerCase()) || lower.includes(o.label.toLowerCase())
  );
  if (fuzzy) return fuzzy.value;
  if (lower.includes("ทองคำ") || lower.includes("ตลับทอง")) return "ตลับทอง";
  if (lower.includes("ทอง")) return "เลี่ยมทอง";
  if (lower.includes("เงิน")) return "เลี่ยมเงิน";
  if (lower.includes("กันน้ำ") || lower.includes("พลาสติก") || lower.includes("อะคริลิก")) {
    return "เลี่ยมกันน้ำ";
  }
  return "ไม่เลี่ยม";
}

function stripGuessedYearFromTitle(raw: string): string {
  return raw
    .replace(/\s*ปี\s*(?:พ\.ศ\.\s*)?(?:24|25|๒๔|๒๕)[0-9๐-๙]{2}\s*(?:\([^)]*\))?/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function SellWizardInner() {
  const router = useRouter();
  const params = useSearchParams();
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);
  const [planTier, setPlanTier] = useState<"free" | "pro" | "premium" | "premium_plus" | "admin">("free");
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [hasSavedContact, setHasSavedContact] = useState(false);
  const [maxPhotos, setMaxPhotos] = useState(MAX_PHOTOS);
  const maxPhotosRef = useRef(MAX_PHOTOS);
  maxPhotosRef.current = maxPhotos;
  const photoFullEdgeRef = useRef(1080);
  const [resumedNotice, setResumedNotice] = useState(false);
  const [photos, setPhotos] = useState<SellPhoto[]>([]);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [editingPhotoId, setEditingPhotoId] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [prefilledNotice, setPrefilledNotice] = useState(false);
  const [aiHints, setAiHints] = useState<AiHints>({ codes: [] });

  // Core listing fields
  const categoryEntities = useMemo(
    () => amuletVerticalConfig.entities.filter((e) => e.entityType !== "monk"),
    []
  );
  const [title, setTitle] = useState(params.get("title") ?? "");
  const [entitySlug, setEntitySlug] = useState(() => {
    const requested = params.get("entity");
    if (requested && amuletVerticalConfig.entities.some((e) => e.slug === requested && e.entityType !== "monk")) {
      return requested;
    }
    return amuletVerticalConfig.entities.find((e) => e.entityType !== "monk")?.slug ?? "phra-somdej";
  });
  const [monkName, setMonkName] = useState("");
  const [temple, setTemple] = useState("");
  const [edition, setEdition] = useState("");
  const [yearBe, setYearBe] = useState("");
  const [material, setMaterial] = useState("เนื้อผง");
  const [materialOther, setMaterialOther] = useState("");
  const [casing, setCasing] = useState("ไม่เลี่ยม");
  const [casingOther, setCasingOther] = useState("");
  const [certIssuer, setCertIssuer] = useState("none");
  const [certIssuerOther, setCertIssuerOther] = useState("");
  const [certNo, setCertNo] = useState("");
  const [certFiles, setCertFiles] = useState<{ id: string; file: File; previewUrl: string }[]>([]);
  const [certConverting, setCertConverting] = useState(false);
  const [certError, setCertError] = useState<string | null>(null);
  const [certNotice, setCertNotice] = useState<string | null>(null);
  const [guarantee, setGuarantee] = useState("รับประกันแท้ 30 วัน");
  const [guaranteeOther, setGuaranteeOther] = useState("");
  const [hasBox, setHasBox] = useState(false);
  const [blessings, setBlessings] = useState<string[]>([]);
  const [stockCode, setStockCode] = useState("");
  const [suggestedStockCode, setSuggestedStockCode] = useState("SX-001");
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState("");

  // Price modes
  const [priceMode, setPriceMode] = useState<PriceMode>("fixed");
  const [price, setPrice] = useState(params.get("price") ?? "");

  // Seller contact (auto-remembered in localStorage)
  const [province, setProvince] = useState("กรุงเทพมหานคร");
  const [lineId, setLineId] = useState("");
  const [phone, setPhone] = useState("");
  const [description, setDescription] = useState("");

  // Confirmation / Save / Success state
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmChecked, setConfirmChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveStep, setSaveStep] = useState(0);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishedId, setPublishedId] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [generatingCard, setGeneratingCard] = useState(false);
  const [openSection3, setOpenSection3] = useState(true);
  const [openSection4, setOpenSection4] = useState(false);

  // Check login state & restore IndexedDB draft if returning from LINE/Email login
  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        setIsLoggedIn(Boolean(data?.user));
        if (typeof data?.planTier === "string") {
          setPlanTier(data.planTier);
        }
        const limit = Number(data?.planLimits?.maxPhotosPerListing);
        if (limit >= MAX_PHOTOS && limit <= MAX_ADMIN_PHOTOS) {
          setMaxPhotos(limit);
        } else if (data?.isAdmin) {
          setMaxPhotos(MAX_ADMIN_PHOTOS);
        }
        const edge = Number(data?.planLimits?.photoFullEdgePx);
        if (edge >= 800 && edge <= 2000) {
          photoFullEdgeRef.current = edge;
        }
      })
      .catch(() => {
        setIsLoggedIn(false);
        setMaxPhotos(MAX_PHOTOS);
      });

    if (params.get("resume") === "1") {
      consumeSellDraft().then((draft) => {
        if (!draft) return;
        const f = draft.fields;
        if (typeof f.title === "string") setTitle(f.title);
        if (typeof f.entitySlug === "string") setEntitySlug(f.entitySlug);
        if (typeof f.monkName === "string") setMonkName(f.monkName);
        if (typeof f.temple === "string") setTemple(f.temple);
        if (typeof f.edition === "string") setEdition(f.edition);
        if (typeof f.yearBe === "string") setYearBe(f.yearBe);
        if (typeof f.material === "string") setMaterial(f.material);
        if (typeof f.materialOther === "string") setMaterialOther(f.materialOther);
        if (typeof f.casing === "string") setCasing(f.casing);
        if (typeof f.casingOther === "string") setCasingOther(f.casingOther);
        if (typeof f.certIssuer === "string") setCertIssuer(f.certIssuer);
        if (typeof f.certIssuerOther === "string") setCertIssuerOther(f.certIssuerOther);
        if (typeof f.certNo === "string") setCertNo(f.certNo);
        if (typeof f.guarantee === "string") setGuarantee(f.guarantee);
        if (typeof f.guaranteeOther === "string") setGuaranteeOther(f.guaranteeOther);
        if (typeof f.hasBox === "boolean") setHasBox(f.hasBox);
        if (Array.isArray(f.blessings)) setBlessings(f.blessings.map(String).slice(0, MAX_BLESSINGS_PER_LISTING));
        if (typeof f.stockCode === "string") setStockCode(f.stockCode);
        if (Array.isArray(f.tags)) setTags(f.tags.map(String));
        if (f.priceMode === "fixed" || f.priceMode === "call" || f.priceMode === "show") {
          setPriceMode(f.priceMode);
        }
        if (typeof f.price === "string") setPrice(f.price);
        if (typeof f.province === "string") setProvince(f.province);
        if (typeof f.lineId === "string") setLineId(f.lineId);
        if (typeof f.phone === "string") setPhone(f.phone);
        if (typeof f.description === "string") setDescription(f.description);
        if (draft.files.length > 0) addFiles(draft.files);
        if (Array.isArray(draft.certFiles) && draft.certFiles.length > 0) {
          setCertFiles(
            draft.certFiles.slice(0, 2).map((file, i) => ({
              id: `cert-resume-${Date.now()}-${i}`,
              file,
              previewUrl: URL.createObjectURL(file),
            }))
          );
        }
        setResumedNotice(true);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load saved seller contact & default guarantee (localStorage first, then live logged-in profile)
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CONTACT_STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as {
          phone?: string;
          lineId?: string;
          province?: string;
          defaultGuarantee?: string;
        };
        if (saved.phone) setPhone(saved.phone);
        if (saved.lineId) setLineId(saved.lineId);
        if (saved.province) setProvince(saved.province);
        if (saved.defaultGuarantee) {
          const presets = ["รับประกันแท้ตลอดชีพ", "รับประกันแท้ 30 วัน", "พิจารณาตามรูป"];
          if (presets.includes(saved.defaultGuarantee)) {
            setGuarantee(saved.defaultGuarantee);
          } else {
            setGuarantee("อื่นๆ");
            setGuaranteeOther(saved.defaultGuarantee);
          }
        }
      }
    } catch {
      // ignore
    }

    // Override with live logged-in profile from Supabase when available
    fetch("/api/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const p = data?.profile;
        if (!p) {
          setHasSavedContact(false);
          return;
        }
        const savedPhone = String(p.phonePublic ?? "").trim();
        const savedLine = String(p.lineIdPublic ?? "").trim();
        const savedProvince = String(p.province ?? "").trim();
        setHasSavedContact(Boolean(savedPhone));
        if (savedPhone) setPhone(savedPhone);
        if (savedLine) setLineId(savedLine);
        if (savedProvince) setProvince(savedProvince);
        if (p.defaultGuarantee) {
          const presets = ["รับประกันแท้ตลอดชีพ", "รับประกันแท้ 30 วัน", "พิจารณาตามรูป"];
          if (presets.includes(p.defaultGuarantee)) {
            setGuarantee(p.defaultGuarantee);
            setGuaranteeOther("");
          } else {
            setGuarantee("อื่นๆ");
            setGuaranteeOther(p.defaultGuarantee);
          }
        }
      })
      .catch(() => {
        setHasSavedContact(false);
      })
      .finally(() => {
        setProfileLoaded(true);
      });

    try {
      const lastCode = window.localStorage.getItem(LAST_STOCK_STORAGE_KEY);
      if (lastCode) {
        setSuggestedStockCode(incrementStockCode(lastCode));
      }
    } catch {
      // ignore
    }
  }, []);

  // Persist contact info quietly for fast bulk posting (e.g. 300 amulets)
  useEffect(() => {
    if (!phone && !lineId) return;
    try {
      window.localStorage.setItem(
        CONTACT_STORAGE_KEY,
        JSON.stringify({ phone, lineId, province })
      );
    } catch {
      // ignore
    }
  }, [phone, lineId, province]);

  // Helper: apply safe AI fields ONLY — NEVER auto-fill yearBe, edition, or codes!
  function applyAiResult(data: AiScanResult) {
    if (data.suggestedTitle) {
      setTitle(stripGuessedYearFromTitle(data.suggestedTitle));
    }
    if (
      data.categoryEntitySlug &&
      categoryEntities.some((e) => e.slug === data.categoryEntitySlug)
    ) {
      setEntitySlug(data.categoryEntitySlug);
    }
    if (data.monkName) setMonkName(data.monkName.trim());
    if (data.extractedAttributes.temple) setTemple(String(data.extractedAttributes.temple));

    if (data.extractedAttributes.material) {
      const rawMaterial = String(data.extractedAttributes.material).trim();
      const matched = matchMaterialOption(rawMaterial);
      setMaterial(matched);
      setMaterialOther(matched === "อื่นๆ" && rawMaterial !== "อื่นๆ" ? rawMaterial : "");
    }
    if (data.extractedAttributes.casing) {
      const rawCasing = String(data.extractedAttributes.casing).trim();
      const matchedCasing = matchCasingOption(rawCasing);
      setCasing(matchedCasing);
      setCasingOther(matchedCasing === "อื่นๆ" && rawCasing !== "อื่นๆ" ? rawCasing : "");
    }
    if (data.suggestedDescription) {
      setDescription(data.suggestedDescription);
    }

    const rawEdition = data.extractedAttributes.edition
      ? String(data.extractedAttributes.edition).trim()
      : "";
    const usefulEdition =
      rawEdition &&
      rawEdition !== "-" &&
      !rawEdition.includes("ไม่ระบุ") &&
      !rawEdition.includes("ไม่ทราบ") &&
      !rawEdition.includes("ตรวจสอบจากองค์จริง")
        ? rawEdition
        : undefined;

    // Store risky fields (year / edition / codes) ONLY as clickable reference hints
    setAiHints({
      suggestedCategorySlug: data.categoryEntitySlug,
      suggestedCategoryName: data.categoryNameTh,
      yearBe: data.extractedAttributes.yearBe
        ? Number(data.extractedAttributes.yearBe)
        : undefined,
      yearLabel: data.yearLabel,
      edition: usefulEdition,
      codes: Array.isArray(data.visibleCodes) ? data.visibleCodes : [],
    });
  }

  async function enrichPhoto(photoId: string, file: File) {
    try {
      const [dhash, optimized] = await Promise.all([
        computeImageDHash(file).catch(() => ""),
        processImageVersions(file, { fullMax: photoFullEdgeRef.current }).catch(() => undefined),
      ]);
      setPhotos((prev) =>
        prev.map((p) => (p.id === photoId ? { ...p, dhash, optimized } : p))
      );
    } catch {
      // ignore enrichment error
    }
  }

  function addFiles(fileList: FileList | File[] | null) {
    if (!fileList) return;
    const incoming = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
    if (incoming.length === 0) return;
    setPhotoError(null);

    // Create batch OUTSIDE setState updater so React Strict Mode double-invocation NEVER duplicates photos!
    const limit = maxPhotosRef.current;
    const batch: SellPhoto[] = incoming.slice(0, limit).map((file, i) => ({
      id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 8)}`,
      originalFile: file,
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    setPhotos((prev) => {
      const remaining = limit - prev.length;
      if (remaining <= 0) return prev;
      return [...prev, ...batch.slice(0, remaining)];
    });

    // Run dHash + WebP 2-version compression asynchronously per photo
    setTimeout(() => {
      for (const item of batch) {
        void enrichPhoto(item.id, item.file);
      }
    }, 0);
  }

  function removePhoto(id: string) {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
  }

  function setCoverPhoto(id: string) {
    setPhotos((prev) => {
      const idx = prev.findIndex((p) => p.id === id);
      if (idx <= 0) return prev;
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.unshift(item);
      return next;
    });
  }

  function movePhoto(id: string, dir: -1 | 1) {
    setPhotos((prev) => {
      const idx = prev.findIndex((p) => p.id === id);
      const targetIdx = idx + dir;
      if (idx < 0 || targetIdx < 0 || targetIdx >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
      return next;
    });
  }

  function reorderPhoto(sourceId: string, targetId: string) {
    if (sourceId === targetId) return;
    setPhotos((prev) => {
      const fromIdx = prev.findIndex((p) => p.id === sourceId);
      const toIdx = prev.findIndex((p) => p.id === targetId);
      if (fromIdx < 0 || toIdx < 0) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  }

  function handleSaveEditedPhoto(
    id: string,
    editedFile: File,
    note: string,
    state: PhotoEditState
  ) {
    setPhotos((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        URL.revokeObjectURL(p.previewUrl);
        return {
          ...p,
          file: editedFile,
          previewUrl: URL.createObjectURL(editedFile),
          editNote: note,
          editState: state,
        };
      })
    );
    setEditingPhotoId(null);
    void enrichPhoto(id, editedFile);
  }

  function handleResetPhoto(id: string) {
    setPhotos((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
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
    const target = photos.find((p) => p.id === id);
    if (target) void enrichPhoto(id, target.originalFile);
  }

  // Hydrate scanned data & photos handed off from /scan
  useEffect(() => {
    const handoff = consumeScanHandoff();
    if (!handoff) return;
    applyAiResult(handoff.result);
    if (handoff.files.length > 0) {
      addFiles(handoff.files);
    }
    setPrefilledNotice(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Support Ctrl+V pasting images directly
  useEffect(() => {
    function handlePaste(e: ClipboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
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
      addFiles(imageFiles);
    }
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  async function runAiAutoFill() {
    if (photos.length === 0) return;
    setAiLoading(true);
    setAiError(null);
    setAiNotice(null);
    try {
      const formData = new FormData();
      const compressedFiles = await Promise.all(
        photos.slice(0, 4).map((p) => compressImageForAiScan(p.file))
      );
      for (const file of compressedFiles) {
        formData.append("images", file);
      }
      formData.append("hint", title || temple);
      const res = await fetch("/api/ai/scan", { method: "POST", body: formData });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        if (res.status === 413) {
          setAiError("ขนาดรูปภาพรวมกันใหญ่เกินไป กรุณาลองใหม่หรือใช้รูปที่เล็กลงครับ");
        } else if (res.status === 429) {
          setAiError(data?.error || "ใช้งานสแกน AI ครบโควตาวันนี้แล้ว");
        } else {
          setAiError(data?.error || `วิเคราะห์ไม่สำเร็จ (รหัส ${res.status})`);
        }
        return;
      }
      if (!data) {
        setAiError("ไม่สามารถอ่านผลลัพธ์จาก AI ได้ กรุณาลองใหม่อีกครั้ง");
        return;
      }
      applyAiResult(data as AiScanResult);
      setAiNotice(
        data.mode === "demo"
          ? "AI ร่างข้อมูลเบื้องต้นแล้ว (โหมดสำรอง กรุณาตรวจสอบข้อมูลอีกครั้ง)"
          : "AI ช่วยร่างหมวดหมู่และคำบรรยายให้แล้ว กรุณาตรวจสอบก่อนเผยแพร่"
      );
    } catch {
      setAiError("เชื่อมต่อระบบ AI ไม่ได้ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setAiLoading(false);
    }
  }

  async function handleAddCertFiles(fileList: FileList | File[] | null) {
    if (!fileList) return;
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    const remaining = 2 - certFiles.length;
    if (remaining <= 0) {
      setCertError("แนบไฟล์บัตรรับรองได้สูงสุด 2 หน้า/รูปครับ");
      return;
    }

    setCertError(null);
    setCertNotice(null);
    setCertConverting(true);
    try {
      const nextItems: { id: string; file: File; previewUrl: string }[] = [];
      let slots = remaining;

      for (const file of incoming) {
        if (slots <= 0) break;
        const isPdf =
          file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
        if (isPdf) {
          const converted = await convertPdfToImageFiles(file, slots);
          if (converted.truncated) {
            setCertNotice(
              `ไฟล์ PDF มี ${converted.totalPages} หน้า — ระบบแปลง ${converted.files.length} หน้าแรกเป็นรูปภาพให้แล้วครับ`
            );
          } else {
            setCertNotice(
              `แปลงไฟล์ PDF เป็นรูปภาพแล้ว (${converted.files.length} หน้า)`
            );
          }
          for (const imgFile of converted.files) {
            nextItems.push({
              id: `cert-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
              file: imgFile,
              previewUrl: URL.createObjectURL(imgFile),
            });
            slots -= 1;
          }
        } else if (file.type.startsWith("image/")) {
          nextItems.push({
            id: `cert-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            file,
            previewUrl: URL.createObjectURL(file),
          });
          slots -= 1;
        } else {
          setCertError("รองรับเฉพาะไฟล์รูปภาพ (JPG/PNG/WebP) หรือ PDF เท่านั้นครับ");
        }
      }

      if (nextItems.length > 0) {
        setCertFiles((prev) => [...prev, ...nextItems].slice(0, 2));
      }
    } catch (err) {
      setCertError(
        err instanceof Error ? err.message : "ไม่สามารถอ่านหรือแปลงไฟล์บัตรรับรองได้"
      );
    } finally {
      setCertConverting(false);
    }
  }

  function removeCertFile(id: string) {
    setCertFiles((prev) => {
      const target = prev.find((c) => c.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((c) => c.id !== id);
    });
    setCertError(null);
  }

  function buildDraftFields() {
    return {
      title,
      entitySlug,
      monkName,
      temple,
      edition,
      yearBe,
      material,
      materialOther,
      casing,
      casingOther,
      certIssuer,
      certIssuerOther,
      certNo,
      guarantee,
      guaranteeOther,
      hasBox,
      blessings,
      stockCode,
      tags,
      priceMode,
      price,
      province,
      lineId,
      phone,
      description,
    };
  }

  async function handleGoToContactSettings() {
    await saveSellDraft({
      fields: buildDraftFields(),
      files: photos.map((p) => p.file),
      certFiles: certFiles.map((c) => c.file),
    });
    router.push("/dashboard/settings?next=%2Fsell%3Fresume%3D1");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (photos.length === 0) {
      setPhotoError("กรุณาอัปโหลดรูปพระจริงอย่างน้อย 1 รูปก่อนเผยแพร่ครับ");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (certIssuer !== "none" && certFiles.length === 0) {
      setCertIssuer("none");
      setCertIssuerOther("");
      setCertNo("");
      setCertNotice(
        'ยังไม่ได้แนบไฟล์บัตรรับรอง — ระบบปรับเป็น "ไม่มีบัตรรับรอง" ให้อัตโนมัติ (ตรวจสอบก่อนกดยืนยัน)'
      );
    }
    if (isLoggedIn === true && profileLoaded && !hasSavedContact) {
      setPublishError("กรุณาตั้งค่าเบอร์โทรศัพท์และช่องทางติดต่อในหน้าตั้งค่าร้านก่อนเผยแพร่ประกาศครับ");
      void handleGoToContactSettings();
      return;
    }
    setPhotoError(null);
    setPublishError(null);
    setConfirmChecked(false);
    setConfirmOpen(true);
  }

  async function handleConfirmPublish() {
    if (!confirmChecked) return;
    setConfirmOpen(false);
    setPublishError(null);

    // Require login (LINE primary / Email secondary) before persisting — draft & photos are saved in IndexedDB!
    if (isLoggedIn === false) {
      await saveSellDraft({
        fields: buildDraftFields(),
        files: photos.map((p) => p.file),
        certFiles: certFiles.map((c) => c.file),
      });
      router.push("/login?next=%2Fsell%3Fresume%3D1");
      return;
    }

    setSaving(true);
    setSaveStep(0);
    const startTime = Date.now();

    try {
      // Step 1: Optimize & upload all photos (Full + Thumb WebP) to Supabase Storage
      const uploadedMedia: {
        path: string;
        fullUrl: string;
        thumbUrl: string;
        phash?: string;
      }[] = [];

      for (const photo of photos) {
        const opt =
          photo.optimized ??
          (await processImageVersions(photo.file, { fullMax: photoFullEdgeRef.current }));
        const ext = opt.mimeType === "image/webp" ? "webp" : "jpg";
        const fd = new FormData();
        fd.append("full", new File([opt.fullBlob], `full.${ext}`, { type: opt.mimeType }));
        fd.append("thumb", new File([opt.thumbBlob], `thumb.${ext}`, { type: opt.mimeType }));
        fd.append("folder", "listings");

        const upRes = await fetch("/api/upload", { method: "POST", body: fd });
        const upData = await upRes.json();
        if (!upRes.ok) {
          throw new Error(upData.error || "อัปโหลดรูปภาพไม่สำเร็จ");
        }
        uploadedMedia.push({
          path: upData.path,
          fullUrl: upData.fullUrl || upData.publicUrl,
          thumbUrl: upData.thumbUrl || upData.publicUrl,
          phash: photo.dhash,
        });
      }

      // Upload certificate images if seller selected an issuer AND attached proof
      const uploadedCertMedia: {
        path: string;
        fullUrl: string;
        thumbUrl: string;
      }[] = [];

      const hasVerifiedCertUpload = certIssuer !== "none" && certFiles.length > 0;
      if (hasVerifiedCertUpload) {
        for (const certItem of certFiles.slice(0, 2)) {
          const opt = await processImageVersions(certItem.file, {
            fullMax: 1600,
            thumbMax: 600,
          });
          const ext = opt.mimeType === "image/webp" ? "webp" : "jpg";
          const fd = new FormData();
          fd.append("full", new File([opt.fullBlob], `cert.${ext}`, { type: opt.mimeType }));
          fd.append(
            "thumb",
            new File([opt.thumbBlob], `cert_thumb.${ext}`, { type: opt.mimeType })
          );
          fd.append("folder", "certificates");

          const upRes = await fetch("/api/upload", { method: "POST", body: fd });
          const upData = await upRes.json();
          if (!upRes.ok) {
            throw new Error(upData.error || "อัปโหลดไฟล์บัตรรับรองไม่สำเร็จ");
          }
          uploadedCertMedia.push({
            path: upData.path,
            fullUrl: upData.fullUrl || upData.publicUrl,
            thumbUrl: upData.thumbUrl || upData.publicUrl,
          });
        }
      }

      setSaveStep(1);

      // Step 2: Persist listing & media rows to Supabase
      const yearNum = yearBe ? Number(yearBe) : undefined;
      const effectiveCertIssuer = hasVerifiedCertUpload
        ? certIssuer === "อื่นๆ"
          ? resolvedCert
          : certIssuer
        : "none";
      const createRes = await fetch("/api/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          entitySlug,
          description,
          priceType: priceMode,
          priceThb: priceMode === "fixed" ? Number(price || 0) : 0,
          province,
          tags,
          contactPhone: phone,
          contactLineId: lineId,
          attributes: {
            monkName: monkName.trim() || undefined,
            temple: temple.trim() || undefined,
            edition: edition.trim() || undefined,
            yearBe: yearNum && yearNum >= 2400 && yearNum <= 2600 ? yearNum : undefined,
            material: resolvedMaterial,
            casing: resolvedCasing,
            certificateIssuer: effectiveCertIssuer,
            ...(hasVerifiedCertUpload
              ? {
                  certificateNo: certNo.trim() || undefined,
                  certificateMedia: uploadedCertMedia,
                }
              : {}),
            guarantee: resolvedGuarantee,
            hasBox,
            blessings: blessings.length > 0 ? blessings : undefined,
            stockCode: stockCode.trim() || undefined,
          },
          media: uploadedMedia,
        }),
      });
      const createData = await createRes.json();

      if (createRes.status === 401) {
        await saveSellDraft({
          fields: buildDraftFields(),
          files: photos.map((p) => p.file),
          certFiles: certFiles.map((c) => c.file),
        });
        setSaving(false);
        router.push("/login?next=%2Fsell%3Fresume%3D1");
        return;
      }

      if (!createRes.ok) {
        throw new Error(createData.error || "บันทึกประกาศไม่สำเร็จ");
      }

      setSaveStep(2);

      // Ensure smooth minimum ~2.5s progress presentation alongside sponsor slot
      const elapsed = Date.now() - startTime;
      if (elapsed < 2500) {
        await new Promise((r) => setTimeout(r, 2500 - elapsed));
      }

      if (stockCode.trim()) {
        try {
          window.localStorage.setItem(LAST_STOCK_STORAGE_KEY, stockCode.trim());
          setSuggestedStockCode(incrementStockCode(stockCode.trim()));
        } catch {
          // ignore
        }
      }

      setPublishedId(String(createData.id));
      setSaving(false);
      setSubmitted(true);
    } catch (err) {
      setSaving(false);
      setPublishError(
        err instanceof Error ? err.message : "เกิดข้อผิดพลาดในการบันทึกประกาศ กรุณาลองใหม่"
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function handlePostAnother() {
    for (const p of photos) URL.revokeObjectURL(p.previewUrl);
    for (const c of certFiles) URL.revokeObjectURL(c.previewUrl);
    setPhotos([]);
    setCertFiles([]);
    setCertIssuer("none");
    setCertIssuerOther("");
    setCertNo("");
    setCertError(null);
    setCertNotice(null);
    setTitle("");
    setEdition("");
    setYearBe("");
    setTemple("");
    setStockCode("");
    setTags([]);
    setTagDraft("");
    setDescription("");
    setPrice("");
    setHasBox(false);
    setBlessings([]);
    setAiHints({ codes: [] });
    setPrefilledNotice(false);
    setResumedNotice(false);
    setPublishedId(null);
    setPublishError(null);
    setSubmitted(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDownloadPairedShareCard() {
    setGeneratingCard(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1350;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.fillStyle = "#F5F5F3";
      ctx.fillRect(0, 0, 1080, 1350);

      // Top Brand Header
      ctx.fillStyle = "#171715";
      ctx.fillRect(0, 0, 1080, 112);
      ctx.fillStyle = "#D4472C";
      ctx.beginPath();
      ctx.roundRect(52, 24, 64, 64, 14);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "800 28px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("XO", 84, 66);

      ctx.textAlign = "left";
      ctx.font = "800 40px sans-serif";
      ctx.fillText("Siam", 134, 70);
      ctx.fillStyle = "#D4472C";
      ctx.fillText("XO", 232, 70);

      if (stockCode.trim()) {
        ctx.textAlign = "right";
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "700 26px sans-serif";
        ctx.fillText(`รหัส: ${stockCode.trim()}`, 1028, 66);
      } else {
        ctx.textAlign = "right";
        ctx.fillStyle = "#D6D3D1";
        ctx.font = "500 22px sans-serif";
        ctx.fillText("siamxo.com", 1028, 66);
      }

      // Paired Front & Back photo area
      const drawPhotoBox = async (photo: SellPhoto | undefined, x: number, w: number, label: string) => {
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.roundRect(x, 148, w, 660, 24);
        ctx.fill();
        if (photo) {
          const img = new Image();
          await new Promise<void>((res) => {
            img.onload = () => res();
            img.onerror = () => res();
            img.src = photo.previewUrl;
          });
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(x + 12, 160, w - 24, 636, 16);
          ctx.clip();
          const scale = Math.min((w - 24) / img.naturalWidth, 636 / img.naturalHeight);
          const dw = img.naturalWidth * scale;
          const dh = img.naturalHeight * scale;
          ctx.fillStyle = "#F5F5F3";
          ctx.fillRect(x + 12, 160, w - 24, 636);
          ctx.drawImage(img, x + 12 + (w - 24 - dw) / 2, 160 + (636 - dh) / 2, dw, dh);
          ctx.restore();
        }
        ctx.fillStyle = "rgba(23,23,21,0.72)";
        ctx.beginPath();
        ctx.roundRect(x + 24, 740, 120, 38, 10);
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.textAlign = "center";
        ctx.font = "600 18px sans-serif";
        ctx.fillText(label, x + 84, 766);
      };

      if (photos.length >= 2) {
        await drawPhotoBox(photos[0], 52, 476, "ด้านหน้า");
        await drawPhotoBox(photos[1], 552, 476, "ด้านหลัง");
      } else {
        await drawPhotoBox(photos[0], 52, 976, "รูปพระจริง");
      }

      // Details card
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.roundRect(52, 840, 976, 456, 28);
      ctx.fill();

      ctx.textAlign = "left";
      ctx.fillStyle = "#171715";
      ctx.font = "700 38px sans-serif";
      const displayTitle = title.length > 32 ? `${title.slice(0, 32)}…` : title || "พระเครื่อง SiamXO";
      ctx.fillText(displayTitle, 90, 916);

      ctx.fillStyle = "#555550";
      ctx.font = "500 26px sans-serif";
      const line2 = [
        resolvedMaterial,
        yearBe ? `ปี ${yearBe}` : "",
        hasBox ? "กล่องเดิม" : "",
      ]
        .filter(Boolean)
        .join("  •  ");
      ctx.fillText(line2 || province, 90, 968);

      ctx.fillStyle = "#D4472C";
      ctx.font = "800 66px sans-serif";
      const priceText =
        priceMode === "call"
          ? "โทรสอบถาม"
          : priceMode === "show"
          ? "พระโชว์"
          : `฿${Number(price || 0).toLocaleString("th-TH")}`;
      ctx.fillText(priceText, 90, 1068);

      ctx.fillStyle = "#3B3B37";
      ctx.font = "600 26px sans-serif";
      ctx.fillText(`ติดต่อ: ${phone || "-"}  |  LINE: ${lineId || "-"}`, 90, 1146);
      ctx.fillStyle = "#077187";
      ctx.font = "500 23px sans-serif";
      ctx.fillText(`${province}  •  สแกน QR ดูรูปชัดบน siamxo.com`, 90, 1196);

      if (tags.length > 0) {
        ctx.fillStyle = "#666662";
        ctx.font = "500 21px sans-serif";
        ctx.fillText(tags.map((t) => `#${t}`).join("  ").slice(0, 48), 90, 1244);
      }

      const qrTarget = publishedId
        ? `${window.location.origin}/item/${publishedId}`
        : `${window.location.origin}/amulet`;
      const qrDataUrl = await QRCode.toDataURL(qrTarget, {
        width: 220,
        margin: 1,
        color: { dark: "#171715", light: "#FFFFFF" },
      });
      const qrImg = new Image();
      await new Promise<void>((res) => {
        qrImg.onload = () => res();
        qrImg.onerror = () => res();
        qrImg.src = qrDataUrl;
      });
      ctx.drawImage(qrImg, 780, 1040, 200, 200);

      const link = document.createElement("a");
      link.download = `siamxo-${stockCode.trim() || "share"}-card.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } finally {
      setGeneratingCard(false);
    }
  }

  const materialOptions =
    amuletVerticalConfig.attributes.find((a) => a.key === "material")?.options ?? [];
  const casingOptions =
    amuletVerticalConfig.attributes.find((a) => a.key === "casing")?.options ?? [];
  const certOptions =
    amuletVerticalConfig.attributes.find((a) => a.key === "certificateIssuer")?.options ?? [];

  const selectedEntityName =
    amuletVerticalConfig.entities.find((e) => e.slug === entitySlug)?.nameTh ?? entitySlug;
  const resolvedMaterial =
    material === "อื่นๆ" ? materialOther.trim() || "อื่นๆ" : material;
  const resolvedCasing =
    casing === "อื่นๆ"
      ? casingOther.trim() || "อื่นๆ"
      : casingOptions.find((o) => o.value === casing)?.label ?? casing;
  const resolvedCert =
    certIssuer === "none" || certFiles.length === 0
      ? "ไม่มีบัตรรับรอง"
      : certIssuer === "อื่นๆ"
      ? certIssuerOther.trim() || "สถาบันอื่น"
      : certOptions.find((o) => o.value === certIssuer)?.label ?? certIssuer;
  const resolvedGuarantee =
    guarantee === "อื่นๆ" ? guaranteeOther.trim() || "ตามข้อตกลงกับผู้ขาย" : guarantee;
  const displayPrice =
    priceMode === "call"
      ? "โทรสอบถาม"
      : priceMode === "show"
      ? "พระโชว์"
      : `฿${Number(price || 0).toLocaleString("th-TH")}`;

  const isPaidMember =
    planTier === "pro" || planTier === "premium" || planTier === "premium_plus";
  const publishButtonLabel = isPaidMember ? "เผยแพร่ประกาศ" : "เผยแพร่ประกาศฟรี";

  const shortCasingMap: Record<string, string> = {
    ไม่เลี่ยม: "ไม่เลี่ยม",
    เลี่ยมกันน้ำ: "เลี่ยมกันน้ำ",
    กรอบเงิน: "กรอบเงิน",
    ตลับเงิน: "ตลับเงิน",
    กรอบทอง: "กรอบทอง",
    ตลับทอง: "ตลับทอง",
    อื่นๆ: "อื่นๆ",
  };
  const shortCertMap: Record<string, string> = {
    none: "ไม่มีบัตร",
    "สมาคมฯ": "สมาคมฯ",
    ท่าพระจันทร์: "ท่าพระจันทร์",
    "ดีดี-พระ": "DD-Pra",
    "จี-พระ": "G-Pra",
    การันตีพระ: "การันตีพระ",
    อื่นๆ: "สถาบันอื่น",
  };
  const guaranteeChips = [
    { value: "รับประกันแท้ตลอดชีพ", label: "แท้ตลอดชีพ" },
    { value: "รับประกันแท้ 30 วัน", label: "แท้ 30 วัน" },
    { value: "พิจารณาตามรูป", label: "ตามรูป" },
    { value: "อื่นๆ", label: "อื่นๆ" },
  ];
  const shortGuaranteeLabel =
    guarantee === "อื่นๆ"
      ? guaranteeOther.trim() || "อื่นๆ"
      : guaranteeChips.find((g) => g.value === guarantee)?.label ?? guarantee;

  const section3Summary = [
    resolvedMaterial,
    casing === "อื่นๆ" ? casingOther.trim() || "อื่นๆ" : shortCasingMap[casing] ?? casing,
    certIssuer === "none" ? "ไม่มีบัตร" : shortCertMap[certIssuer] ?? resolvedCert,
    shortGuaranteeLabel,
    hasBox ? "มีกล่อง" : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const section4Summary =
    blessings.length === 0 && tags.length === 0
      ? "ยังไม่ระบุ · กดเพื่อเพิ่มจุดเด่นและแท็ก"
      : [
          blessings.length > 0 ? `${blessings.length} ด้านพุทธคุณ` : null,
          tags.length > 0 ? `${tags.length} แท็ก` : null,
        ]
          .filter(Boolean)
          .join(" · ");

  const editingPhoto = editingPhotoId ? photos.find((p) => p.id === editingPhotoId) : null;
  const editingPhotoIndex = editingPhoto ? photos.findIndex((p) => p.id === editingPhoto.id) : -1;

  if (saving) {
    const steps = [
      "กำลังตรวจสอบรูปภาพ...",
      "กำลังจัดเตรียมรายละเอียดประกาศ...",
      "กำลังบันทึกและเผยแพร่ประกาศ...",
    ];
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 space-y-5">
        <div className="card-float p-8 sm:p-10 text-center space-y-4">
          <Loader2 className="mx-auto h-9 w-9 animate-spin text-cerulean" />
          <div className="space-y-1">
            <h1 className="text-xl font-bold text-ink">กำลังบันทึกประกาศของคุณ...</h1>
            <p className="text-[15px] text-cerulean font-medium">{steps[saveStep]}</p>
          </div>
          <div className="mx-auto max-w-xs space-y-1.5 pt-2 text-left text-[13px]">
            {steps.map((label, idx) => (
              <div
                key={label}
                className={`flex items-center gap-2 ${
                  idx < saveStep
                    ? "text-sage-dark font-medium"
                    : idx === saveStep
                    ? "text-ink font-semibold"
                    : "text-[#9A9A92]"
                }`}
              >
                <CheckCircle2
                  className={`h-4 w-4 shrink-0 ${
                    idx < saveStep
                      ? "text-sage-dark"
                      : idx === saveStep
                      ? "text-cerulean"
                      : "text-[#D4D4CC]"
                  }`}
                />
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>
        <AdSlot label="ผู้สนับสนุน" />
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 space-y-5">
        <div className="card-float p-7 sm:p-9 text-center space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-sage-soft text-sage-dark">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-ink">เผยแพร่ประกาศเรียบร้อยแล้ว!</h1>
            <p className="text-[13.5px] text-[#555550]">
              ประกาศของคุณขึ้นแสดงบน SiamXO ทันทีและพร้อมให้ผู้สนใจติดต่อโดยตรง
            </p>
          </div>
          <div className="mx-auto max-w-md rounded-xl bg-[#F5F5F3] p-4 text-left text-[14px] text-[#3B3B37] space-y-1.5">
            <p><strong>หัวข้อ:</strong> {title}</p>
            <p>
              <strong>หมวด:</strong> {selectedEntityName}
              {edition ? ` · ${edition}` : ""}
              {yearBe ? ` · ปี ${yearBe}` : ""}
            </p>
            <p><strong>เนื้อพระ:</strong> {resolvedMaterial} · <strong>ประกัน:</strong> {resolvedGuarantee}</p>
            {stockCode ? <p><strong>รหัสสต็อก:</strong> {stockCode}</p> : null}
            <p><strong>ราคา:</strong> {displayPrice} ({photos.length} รูป)</p>
          </div>

          {publishedId ? (
            <div className="pt-1">
              <Link
                href={`/item/${publishedId}`}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-sage-soft px-5 text-[14px] font-semibold text-sage-dark hover:bg-sage-dark hover:text-white transition"
              >
                เปิดดูหน้าประกาศจริงของคุณ →
              </Link>
            </div>
          ) : null}

          {/* Growth Loop Actions */}
          <div className="grid gap-2.5 sm:grid-cols-3 pt-1">
            <button
              type="button"
              onClick={handleDownloadPairedShareCard}
              disabled={generatingCard}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-cerulean px-4 text-[13.5px] font-semibold text-white hover:bg-cerulean-dark transition cursor-pointer disabled:opacity-60"
            >
              {generatingCard ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              การ์ดแชร์ (หน้า–หลัง)
            </button>
            <button
              type="button"
              onClick={() => {
                const shareUrl = publishedId
                  ? `${window.location.origin}/item/${publishedId}`
                  : `${window.location.origin}/amulet`;
                void navigator.clipboard?.writeText(shareUrl);
                setCopiedLink(true);
                setTimeout(() => setCopiedLink(false), 2000);
              }}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-[#F3F3F0] px-4 text-[13.5px] font-semibold text-ink hover:bg-[#E7E7E2] transition cursor-pointer"
            >
              <Copy className="h-4 w-4" />
              {copiedLink ? "คัดลอกแล้ว!" : "คัดลอกลิงก์"}
            </button>
            <button
              type="button"
              onClick={handlePostAnother}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-brand px-4 text-[13.5px] font-semibold text-white hover:bg-brand-dark transition cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              ลงองค์ถัดไป
            </button>
          </div>
        </div>
        <AdSlot label="ผู้สนับสนุน" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1320px] px-3.5 pt-3.5 pb-8 sm:px-6 sm:pt-4 sm:pb-14 space-y-3.5 sm:space-y-4">
      <div className="card-float px-4 py-3 sm:px-6 sm:py-3.5">
        <h1 className="text-[19px] sm:text-2xl font-bold tracking-tight text-ink leading-snug">
          ลงประกาศขายพระเครื่อง
        </h1>
        <p className="text-[12.5px] sm:text-[14px] text-[#555550]">
          ลงฟรีไม่มีค่าธรรมเนียม · สูงสุด {maxPhotos} รูป/องค์
        </p>
      </div>

      {resumedNotice ? (
        <div className="flex items-center gap-2.5 rounded-2xl bg-sage-soft px-4 py-3 text-[13.5px] font-medium text-sage-dark">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>เข้าสู่ระบบเรียบร้อยแล้ว! กู้คืนข้อมูลและรูปภาพที่กรอกไว้ครบถ้วน — กด &ldquo;{publishButtonLabel}&rdquo; ได้เลยครับ</span>
        </div>
      ) : null}

      {publishError ? (
        <div className="flex items-start gap-2.5 rounded-2xl bg-red-50 px-4 py-3 text-[13.5px] font-medium text-red-700">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{publishError}</span>
        </div>
      ) : null}

      {prefilledNotice ? (
        <div className="flex items-start gap-2.5 rounded-2xl bg-cerulean-soft px-4 py-3 text-[13.5px] leading-relaxed text-ink">
          <ShieldAlert className="h-4 w-4 text-cerulean shrink-0 mt-0.5" />
          <span>
            ดึงรูป{photos.length > 0 ? `ทั้ง ${photos.length} รูป` : ""}และข้อมูลพื้นฐานมาจากหน้าสแกนแล้ว —{" "}
            <strong>ช่องรุ่น, ปี พ.ศ. และโค้ด/เลขรัน จะไม่กรอกให้อัตโนมัติ</strong>{" "}
            เพื่อให้คุณยืนยันจากองค์จริง (มีปุ่มคำใบ้สีเทาให้กดใช้ได้ครับ)
          </span>
        </div>
      ) : null}

      <form
        onSubmit={handleSubmit}
        className="grid gap-6 lg:grid-cols-[440px_minmax(0,1fr)] lg:items-start"
      >
        {/* LEFT COLUMN: Photo Manager + Studio + dHash + WebP Stats */}
        <div className="lg:sticky lg:top-28 lg:self-start card-float p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <label className="text-[15px] font-bold text-ink">
              1. รูปถ่ายพระจริง ({photos.length}/{maxPhotos}) *
            </label>
          </div>

          {photoError ? (
            <div className="flex items-center gap-2 rounded-xl bg-red-50 px-3.5 py-2.5 text-[13px] font-medium text-red-700">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {photoError}
            </div>
          ) : null}

          {duplicateMatches.length > 0 ? (
            <div className="flex items-start gap-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-[12.5px] text-amber-900">
              <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
              <span>
                ตรวจพบภาพใกล้เคียงกันมาก ({duplicateMatches[0].label} กับ {duplicateMatches[0].duplicateOfLabel}) — แนะนำใช้รูปคนละมุมเพื่อให้ผู้ซื้อพิจารณาได้ครบ
              </span>
            </div>
          ) : null}

          {photos.length === 0 ? (
            <label className="group flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-cerulean/55 bg-gradient-to-b from-[#F2F8FA] to-[#E6F1F4]/75 px-4 py-7 sm:px-5 sm:py-9 text-center cursor-pointer transition hover:border-cerulean hover:from-[#EAF5F8] hover:to-[#DCECF0]">
              <div className="flex h-13 w-13 sm:h-15 sm:w-15 items-center justify-center rounded-2xl bg-cerulean text-white shadow-md ring-6 sm:ring-8 ring-cerulean/10 group-hover:scale-105 group-hover:ring-cerulean/15 transition mb-3 sm:mb-4">
                <Camera className="h-6 w-6 sm:h-7 sm:w-7" />
              </div>
              <span className="text-[15.5px] sm:text-[16px] font-bold text-ink">
                ใส่รูปถ่ายพระจริงที่นี่
              </span>
              <span className="mt-1 text-[12.5px] text-[#4B4B47]">
                อย่างน้อย 1 รูป · สูงสุด {maxPhotos} รูป (JPG, PNG)
              </span>
              <span className="mt-3.5 inline-flex h-10 sm:h-9 items-center gap-1.5 rounded-full bg-cerulean px-5 sm:px-4.5 text-[13.5px] sm:text-[13px] font-semibold text-white shadow-sm group-hover:bg-cerulean-dark transition">
                <Plus className="h-4 w-4" />
                <span className="md:hidden">เลือกรูป / ถ่ายจากมือถือ</span>
                <span className="hidden md:inline">เลือกรูปจากเครื่อง</span>
              </span>
              <span className="hidden md:block mt-2.5 text-[12px] text-[#55666D]">
                หรือกด <strong className="text-ink">Ctrl+V</strong> วางรูปจากคลิปบอร์ดได้เลย
              </span>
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
          ) : (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                {photos.map((photo, idx) => (
                  <div
                    key={photo.id}
                    draggable
                    onDragStart={(e) => {
                      setDraggingId(photo.id);
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData("text/plain", photo.id);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = "move";
                      if (dragOverId !== photo.id) setDragOverId(photo.id);
                    }}
                    onDragLeave={() => {
                      if (dragOverId === photo.id) setDragOverId(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const src = draggingId || e.dataTransfer.getData("text/plain");
                      if (src) reorderPhoto(src, photo.id);
                      setDraggingId(null);
                      setDragOverId(null);
                    }}
                    onDragEnd={() => {
                      setDraggingId(null);
                      setDragOverId(null);
                    }}
                    className={`group relative overflow-hidden rounded-xl bg-[#F5F5F3] transition cursor-grab active:cursor-grabbing ${
                      draggingId === photo.id
                        ? "opacity-45 scale-[0.98]"
                        : dragOverId === photo.id
                        ? "ring-2 ring-brand ring-offset-1"
                        : idx === 0
                        ? "ring-2 ring-cerulean"
                        : "ring-1 ring-black/[0.06]"
                    }`}
                  >
                    <div
                      onClick={() => setEditingPhotoId(photo.id)}
                      title="คลิกเพื่อจัดกรอบ / ขยับตำแหน่งภาพ"
                      className="relative h-36 w-full cursor-pointer"
                    >
                      <img
                        src={photo.previewUrl}
                        alt={photo.file.name}
                        draggable={false}
                        className="h-full w-full object-contain p-1 select-none pointer-events-none"
                      />
                      <span
                        className={`absolute left-1.5 top-1.5 items-center gap-0.5 rounded-full bg-black/45 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-xs ${
                          photo.editNote ? "inline-flex" : "hidden md:inline-flex"
                        }`}
                      >
                        <GripVertical className="h-3 w-3 hidden md:inline" />
                        {photo.editNote ? photo.editNote : "ลากสลับ"}
                      </span>
                      <span
                        className={`absolute bottom-1.5 left-1.5 rounded-full px-2 py-0.5 text-[10.5px] font-semibold text-white ${
                          idx === 0 ? "bg-cerulean" : "bg-black/65"
                        }`}
                      >
                        {idx === 0 ? "รูปปก" : `รูปที่ ${idx + 1}`}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removePhoto(photo.id);
                        }}
                        aria-label="ลบรูป"
                        className="absolute right-1.5 top-1.5 inline-flex h-7 w-7 md:h-6 md:w-6 items-center justify-center rounded-full bg-white/95 shadow-sm text-[#444440] hover:text-red-600 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {/* Photo Controls Bar: Cover / Move / Studio */}
                    <div className="flex items-center justify-between gap-1 bg-white px-2 py-2 md:py-1.5 text-[11.5px] md:text-[11px] border-t border-black/[0.05]">
                      <div className="flex items-center gap-0.5">
                        {idx > 0 ? (
                          <button
                            type="button"
                            onClick={() => setCoverPhoto(photo.id)}
                            title="ตั้งเป็นรูปปก"
                            className="inline-flex h-7 md:h-auto items-center gap-0.5 rounded px-1.5 py-0.5 font-semibold text-cerulean hover:bg-cerulean-soft cursor-pointer"
                          >
                            <Star className="h-3 w-3" />
                            ตั้งปก
                          </button>
                        ) : (
                          <span className="px-1 font-medium text-[#787872]">รูปแรก</span>
                        )}
                        {idx > 0 ? (
                          <button
                            type="button"
                            onClick={() => movePhoto(photo.id, -1)}
                            title="เลื่อนซ้าย"
                            className="inline-flex h-7 w-7 md:h-auto md:w-auto items-center justify-center rounded p-0.5 text-[#666662] hover:bg-[#F3F3F0] cursor-pointer"
                          >
                            <ArrowLeft className="h-3.5 w-3.5 md:h-3 md:w-3" />
                          </button>
                        ) : null}
                        {idx < photos.length - 1 ? (
                          <button
                            type="button"
                            onClick={() => movePhoto(photo.id, 1)}
                            title="เลื่อนขวา"
                            className="inline-flex h-7 w-7 md:h-auto md:w-auto items-center justify-center rounded p-0.5 text-[#666662] hover:bg-[#F3F3F0] cursor-pointer"
                          >
                            <ArrowRight className="h-3.5 w-3.5 md:h-3 md:w-3" />
                          </button>
                        ) : null}
                      </div>

                      <button
                        type="button"
                        onClick={() => setEditingPhotoId(photo.id)}
                        className={`inline-flex h-7 md:h-auto items-center gap-1 rounded-full px-2.5 md:px-2 py-0.5 font-semibold transition cursor-pointer ${
                          idx === 0
                            ? "bg-cerulean-soft text-cerulean hover:bg-cerulean hover:text-white"
                            : "text-ink hover:bg-[#F3F3F0]"
                        }`}
                      >
                        <Wand2 className="h-3 w-3" />
                        จัดกรอบ
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {photos.length < maxPhotos ? (
                <label className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#F5F5F3] text-[13px] font-medium text-[#4B4B47] hover:bg-cerulean-soft hover:text-cerulean transition cursor-pointer">
                  <Plus className="h-4 w-4" />
                  <span>เพิ่มรูปที่ {photos.length + 1} (ลง 1–{maxPhotos} รูปตามที่มีจริงได้เลย)</span>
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
          )}

          <button
            type="button"
            onClick={runAiAutoFill}
            disabled={aiLoading || photos.length === 0}
            className="inline-flex h-11 md:h-10 w-full items-center justify-center gap-2 rounded-full bg-cerulean-soft text-[14px] md:text-[13.5px] font-semibold text-cerulean hover:bg-cerulean hover:text-white transition cursor-pointer disabled:opacity-50"
          >
            {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {aiLoading ? "กำลังวิเคราะห์รูป..." : "ให้ AI ช่วยร่างหมวดหมู่และคำบรรยาย"}
          </button>

          {aiError ? (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-red-700 leading-relaxed">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{aiError}</span>
            </div>
          ) : null}

          {aiNotice ? (
            <div className="flex items-start gap-2 rounded-xl border border-sage-line bg-sage-soft px-3 py-2 text-[12.5px] text-sage-dark leading-relaxed">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{aiNotice}</span>
            </div>
          ) : null}

          <p className="text-[12px] text-[#666662] leading-relaxed px-1">
            แตะที่รูปหรือกด <strong>&ldquo;จัดกรอบ&rdquo;</strong> เพื่อขยับพระให้อยู่กลางกรอบ 1:1 (แนะนำแต่งเฉพาะรูปปก แล้วเก็บภาพที่ 2–4 แบบเดิมไว้ให้ผู้ซื้อพิจารณา)
          </p>
        </div>

        {/* RIGHT COLUMN: Clean Grouped Form Sections */}
        <div className="min-w-0 space-y-4">
          {/* Section 2: Core Info */}
          <section className="card-float p-4 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-black/[0.06] pb-3">
              <div>
                <h2 className="text-[16.5px] sm:text-[17px] font-bold text-ink">
                  2. ข้อมูลหลัก
                </h2>
                <p className="mt-0.5 text-[12px] text-[#787872]">
                  ช่องที่มีเครื่องหมาย * จำเป็นต้องกรอก
                </p>
              </div>
              <Link
                href="/dashboard/bundles"
                className="inline-flex self-start h-8.5 items-center gap-1.5 rounded-full bg-amber-50 px-3 text-[12.5px] font-semibold text-amber-900 ring-1 ring-amber-200 hover:bg-amber-100 transition"
              >
                <Layers className="h-3.5 w-3.5 text-amber-600" />
                <span>จัดชุดขายราคาโปร (Bundle)</span>
                <Crown className="h-3 w-3 text-amber-600" />
              </Link>
            </div>

            <div className="grid gap-3.5 sm:gap-4 sm:grid-cols-[180px_minmax(0,1fr)]">
              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label className="flex items-center gap-1 text-[13px] font-semibold text-[#3B3B37]">
                    <Package className="h-3.5 w-3.5 text-[#787872]" />
                    รหัสสต็อก (ถ้ามี)
                  </label>
                  {!stockCode ? (
                    <button
                      type="button"
                      onClick={() => setStockCode(suggestedStockCode)}
                      className="inline-flex h-7 items-center rounded-full bg-cerulean-soft px-2.5 text-[11.5px] font-semibold text-cerulean hover:bg-cerulean hover:text-white transition cursor-pointer"
                    >
                      + รัน {suggestedStockCode}
                    </button>
                  ) : null}
                </div>
                <input
                  type="text"
                  value={stockCode}
                  onChange={(e) => setStockCode(e.target.value)}
                  placeholder={`เช่น ${suggestedStockCode}`}
                  className="h-11 md:h-10 w-full rounded-xl bg-[#F5F5F3] px-3.5 text-[16px] md:text-[14px] text-ink tabular-nums placeholder:text-[#888882] focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">ชื่อวัตถุ/ชื่อชิ้นงาน *</label>
                <input
                  required
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="เช่น เหรียญ ลพ.คูณ รุ่นเศรษฐี ทองแดง"
                  className="h-11 md:h-10 w-full rounded-xl bg-[#F5F5F3] px-3.5 text-[16px] md:text-[14.5px] text-ink placeholder:text-[#888882] focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">คำบรรยาย</label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="สภาพองค์พระ จุดสังเกต เงื่อนไขนัดรับหรือส่งพัสดุ..."
                className="w-full rounded-xl bg-[#F5F5F3] px-3.5 py-2.5 text-[16px] md:text-[14.5px] leading-relaxed placeholder:text-[#888882] focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
              />
            </div>

            {/* 2-Axis Taxonomy: Category + Optional Monk/Lineage */}
            <div className="grid gap-3.5 sm:gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">
                  ประเภทวัตถุมงคล *
                </label>
                <div className="relative">
                  <select
                    value={entitySlug}
                    onChange={(e) => setEntitySlug(e.target.value)}
                    className="h-11 md:h-10 w-full appearance-none rounded-xl bg-[#F5F5F3] pl-3.5 pr-10 text-[16px] md:text-[14.5px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
                  >
                    {categoryEntities.map((e) => (
                      <option key={e.slug} value={e.slug}>
                        {e.nameTh}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#666662]" />
                </div>
                {aiHints.suggestedCategoryName ? (
                  <p className="mt-1.5 text-[12px] text-cerulean">
                    AI แนะนำ: <strong>{aiHints.suggestedCategoryName}</strong>
                    {aiHints.suggestedCategorySlug &&
                    categoryEntities.some((c) => c.slug === aiHints.suggestedCategorySlug) &&
                    aiHints.suggestedCategorySlug !== entitySlug ? (
                      <button
                        type="button"
                        onClick={() => setEntitySlug(aiHints.suggestedCategorySlug!)}
                        className="ml-1.5 inline-flex items-center rounded-full bg-cerulean-soft px-2 py-0.5 text-[11.5px] font-semibold text-cerulean cursor-pointer"
                      >
                        กดเปลี่ยน
                      </button>
                    ) : null}
                  </p>
                ) : null}
              </div>

              <div>
                <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">
                  พระเกจิ / สายตรง (ถ้ามี)
                </label>
                <MonkCombobox value={monkName} onChange={setMonkName} />
              </div>
            </div>
          </section>

          {/* Section 3: Origin, Material, Casing & Warranty (collapsible on mobile, always open on desktop) */}
          <section className="card-float p-4 sm:p-6 space-y-4">
            <button
              type="button"
              onClick={() => setOpenSection3((v) => !v)}
              aria-expanded={openSection3}
              className={`flex w-full items-start justify-between gap-2 text-left md:pointer-events-none cursor-pointer ${
                openSection3 ? "border-b border-black/[0.06] pb-3" : "md:border-b md:border-black/[0.06] md:pb-3"
              }`}
            >
              <div className="min-w-0">
                <h2 className="text-[16.5px] sm:text-[17px] font-bold text-ink">
                  3. รายละเอียดองค์พระ
                </h2>
                <p className="mt-0.5 text-[12px] text-[#787872] truncate">
                  {openSection3
                    ? "วัด รุ่น ปี พ.ศ. เนื้อพระ กรอบ บัตรรับรอง และการรับประกัน"
                    : section3Summary}
                </p>
              </div>
              <ChevronDown
                className={`mt-1 h-4.5 w-4.5 shrink-0 text-[#787872] transition-transform duration-200 md:hidden ${
                  openSection3 ? "rotate-180" : ""
                }`}
              />
            </button>

            <div className={openSection3 ? "space-y-4" : "hidden md:block space-y-4"}>
              {/* Temple / Edition / Year (Seller enters Edition & Year manually!) */}
              <div className="grid grid-cols-[minmax(0,1fr)_116px] gap-3 sm:gap-4 sm:grid-cols-3">
                <div className="col-span-2 sm:col-span-1">
                  <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">วัด / สำนัก</label>
                  <input
                    type="text"
                    value={temple}
                    onChange={(e) => setTemple(e.target.value)}
                    placeholder="เช่น วัดบ้านไร่"
                    className="h-11 md:h-10 w-full rounded-xl bg-[#F5F5F3] px-3.5 text-[16px] md:text-[14px] placeholder:text-[#888882] focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">รุ่น / พิมพ์</label>
                  <input
                    type="text"
                    value={edition}
                    onChange={(e) => setEdition(e.target.value)}
                    placeholder="เช่น เศรษฐี"
                    className="h-11 md:h-10 w-full rounded-xl bg-[#F5F5F3] px-3.5 text-[16px] md:text-[14px] placeholder:text-[#888882] focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
                  />
                  {aiHints.edition ? (
                    <button
                      type="button"
                      onClick={() => setEdition(aiHints.edition!)}
                      className="mt-1 inline-flex items-center rounded-full bg-cerulean-soft/70 px-2.5 py-0.5 text-left text-[11.5px] font-medium text-cerulean cursor-pointer"
                    >
                      คำใบ้: {aiHints.edition}
                    </button>
                  ) : null}
                </div>
                <div>
                  <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">ปี พ.ศ.</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={yearBe}
                    onChange={(e) => setYearBe(e.target.value)}
                    placeholder="2555"
                    className="h-11 md:h-10 w-full rounded-xl bg-[#F5F5F3] px-3 text-[16px] md:text-[14px] tabular-nums placeholder:text-[#888882] focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
                  />
                  {aiHints.yearBe ? (
                    <button
                      type="button"
                      onClick={() => setYearBe(String(aiHints.yearBe))}
                      className="mt-1 inline-flex items-center rounded-full bg-cerulean-soft/70 px-2.5 py-0.5 text-left text-[11.5px] font-medium text-cerulean cursor-pointer"
                    >
                      {aiHints.yearLabel || aiHints.yearBe}
                    </button>
                  ) : null}
                </div>
              </div>

              {/* Color-Coded Swipeable Pill Selectors */}
              <div className="space-y-4">
                {/* 1. Material — Amber/Bronze */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-amber-900">
                      <span className="h-2 w-2 rounded-full bg-amber-600" />
                      เนื้อพระ
                    </label>
                    <span className="text-[11px] text-[#9A9A92] md:hidden">รูดเลือกได้ →</span>
                  </div>
                  <div className="-mx-4 px-4 sm:mx-0 sm:px-0 flex gap-2 overflow-x-auto no-scrollbar md:flex-wrap pb-0.5">
                    {materialOptions.map((o) => {
                      const active = material === o.value;
                      return (
                        <button
                          key={o.value}
                          type="button"
                          onClick={() => setMaterial(o.value)}
                          className={`shrink-0 whitespace-nowrap rounded-full px-3.5 h-9 text-[13px] font-semibold transition cursor-pointer active:scale-95 ${
                            active
                              ? "bg-amber-600 text-white shadow-xs"
                              : "bg-amber-50/80 text-amber-900 ring-1 ring-amber-200/80 hover:bg-amber-100/80"
                          }`}
                        >
                          {o.label}
                        </button>
                      );
                    })}
                  </div>
                  {material === "อื่นๆ" ? (
                    <input
                      required
                      type="text"
                      value={materialOther}
                      onChange={(e) => setMaterialOther(e.target.value)}
                      placeholder="ระบุเนื้อพระ"
                      className="mt-2 h-10 md:h-9 w-full rounded-xl bg-amber-50/70 px-3 text-[16px] md:text-[13px] text-ink ring-1 ring-amber-200 focus:bg-white focus:ring-2 focus:ring-amber-400/40 focus:outline-none"
                    />
                  ) : null}
                </div>

                {/* 2. Casing — Cerulean */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-cerulean-dark">
                      <span className="h-2 w-2 rounded-full bg-cerulean" />
                      กรอบ / เลี่ยม
                    </label>
                    <span className="text-[11px] text-[#9A9A92] md:hidden">รูดเลือกได้ →</span>
                  </div>
                  <div className="-mx-4 px-4 sm:mx-0 sm:px-0 flex gap-2 overflow-x-auto no-scrollbar md:flex-wrap pb-0.5">
                    {casingOptions.map((o) => {
                      const active = casing === o.value;
                      return (
                        <button
                          key={o.value}
                          type="button"
                          onClick={() => setCasing(o.value)}
                          className={`shrink-0 whitespace-nowrap rounded-full px-3.5 h-9 text-[13px] font-semibold transition cursor-pointer active:scale-95 ${
                            active
                              ? "bg-cerulean text-white shadow-xs"
                              : "bg-cerulean-soft text-cerulean-dark ring-1 ring-cerulean-line hover:bg-[#DFEFF3]"
                          }`}
                        >
                          {shortCasingMap[o.value] ?? o.label}
                        </button>
                      );
                    })}
                  </div>
                  {casing === "อื่นๆ" ? (
                    <input
                      required
                      type="text"
                      value={casingOther}
                      onChange={(e) => setCasingOther(e.target.value)}
                      placeholder="เช่น กรอบสแตนเลส"
                      className="mt-2 h-10 md:h-9 w-full rounded-xl bg-cerulean-soft/70 px-3 text-[16px] md:text-[13px] text-ink ring-1 ring-cerulean-line focus:bg-white focus:ring-2 focus:ring-cerulean/30 focus:outline-none"
                    />
                  ) : null}
                </div>

                {/* 3. Certificate Issuer — Sage Green */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-sage-dark">
                      <span className="h-2 w-2 rounded-full bg-sage-dark" />
                      บัตรรับรอง
                    </label>
                    <span className="text-[11px] text-[#9A9A92] md:hidden">รูดเลือกได้ →</span>
                  </div>
                  <div className="-mx-4 px-4 sm:mx-0 sm:px-0 flex gap-2 overflow-x-auto no-scrollbar md:flex-wrap pb-0.5">
                    {certOptions.map((o) => {
                      const active = certIssuer === o.value;
                      return (
                        <button
                          key={o.value}
                          type="button"
                          onClick={() => {
                            setCertIssuer(o.value);
                            setCertError(null);
                            setCertNotice(null);
                          }}
                          className={`shrink-0 whitespace-nowrap rounded-full px-3.5 h-9 text-[13px] font-semibold transition cursor-pointer active:scale-95 ${
                            active
                              ? "bg-sage-dark text-white shadow-xs"
                              : "bg-sage-soft text-sage-dark ring-1 ring-sage-line hover:bg-[#E4EFE6]"
                          }`}
                        >
                          {shortCertMap[o.value] ?? o.label}
                        </button>
                      );
                    })}
                  </div>
                  {certIssuer === "อื่นๆ" ? (
                    <input
                      required
                      type="text"
                      value={certIssuerOther}
                      onChange={(e) => setCertIssuerOther(e.target.value)}
                      placeholder="ระบุชื่อสถาบัน"
                      className="mt-2 h-10 md:h-9 w-full rounded-xl bg-sage-soft/70 px-3 text-[16px] md:text-[13px] text-ink ring-1 ring-sage-line focus:bg-white focus:ring-2 focus:ring-sage/40 focus:outline-none"
                    />
                  ) : null}

                {certIssuer !== "none" ? (
                  <div className="mt-2.5 rounded-2xl border border-cerulean-line bg-cerulean-soft/55 p-3 space-y-2.5">
                    <div className="flex items-start gap-2">
                      <FileText className="h-4 w-4 text-cerulean shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-bold text-ink">
                          แนบไฟล์บัตรรับรอง (จำเป็นถ้าเลือกมีบัตร)
                        </p>
                        <p className="text-[11.5px] text-[#555550] leading-relaxed">
                          รองรับรูปภาพ หรือ <strong>PDF</strong> (แปลงเป็นรูปให้อัตโนมัติ สูงสุด 2 หน้า) — หากไม่แนบจะบันทึกเป็น &ldquo;ไม่มีบัตรรับรอง&rdquo;
                        </p>
                      </div>
                    </div>

                    {certFiles.length > 0 ? (
                      <div className="grid grid-cols-2 gap-2">
                        {certFiles.map((item, idx) => (
                          <div
                            key={item.id}
                            className="relative overflow-hidden rounded-xl bg-white ring-1 ring-black/[0.08] h-28"
                          >
                            <img
                              src={item.previewUrl}
                              alt={`บัตรรับรอง หน้า ${idx + 1}`}
                              className="h-full w-full object-contain p-1"
                            />
                            <span className="absolute bottom-1 left-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white">
                              หน้า {idx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeCertFile(item.id)}
                              aria-label="ลบไฟล์บัตรรับรอง"
                              className="absolute right-1 top-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/95 text-[#444440] shadow-xs hover:text-red-600 cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : null}

                    {certFiles.length < 2 ? (
                      <label className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-white text-[13px] font-semibold text-cerulean ring-1 ring-cerulean/30 hover:bg-cerulean hover:text-white transition cursor-pointer">
                        {certConverting ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>กำลังแปลงไฟล์ PDF...</span>
                          </>
                        ) : (
                          <>
                            <Upload className="h-4 w-4" />
                            <span>
                              {certFiles.length === 0
                                ? "อัปโหลดรูป / PDF บัตรรับรอง"
                                : "เพิ่มรูป / หน้าหลังบัตร"}
                            </span>
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/*,application/pdf,.pdf"
                          multiple
                          disabled={certConverting}
                          className="hidden"
                          onChange={(e) => {
                            void handleAddCertFiles(e.target.files);
                            e.target.value = "";
                          }}
                        />
                      </label>
                    ) : null}

                    <input
                      type="text"
                      value={certNo}
                      onChange={(e) => setCertNo(e.target.value)}
                      placeholder="เลขที่บัตรรับรอง (ถ้ามี)"
                      className="h-10 md:h-9 w-full rounded-xl bg-white px-3 text-[16px] md:text-[13px] text-ink placeholder:text-[#888882] ring-1 ring-black/[0.08] focus:ring-2 focus:ring-cerulean/30 focus:outline-none"
                    />

                    {certError ? (
                      <p className="text-[12px] font-medium text-red-600">{certError}</p>
                    ) : null}
                  </div>
                ) : null}

                {certNotice ? (
                  <p className="mt-1.5 text-[12px] font-medium text-cerulean">{certNotice}</p>
                ) : null}
              </div>
                {/* 4. Guarantee — Ink/Slate */}
                <div className="space-y-1.5">
                  <label className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink">
                    <span className="h-2 w-2 rounded-full bg-ink" />
                    การรับประกัน
                  </label>
                  <div className="-mx-4 px-4 sm:mx-0 sm:px-0 flex gap-2 overflow-x-auto no-scrollbar md:flex-wrap pb-0.5">
                    {guaranteeChips.map((g) => {
                      const active = guarantee === g.value;
                      return (
                        <button
                          key={g.value}
                          type="button"
                          onClick={() => setGuarantee(g.value)}
                          className={`shrink-0 whitespace-nowrap rounded-full px-3.5 h-9 text-[13px] font-semibold transition cursor-pointer active:scale-95 ${
                            active
                              ? "bg-ink text-white shadow-xs"
                              : "bg-[#F2F2EE] text-[#3B3B37] ring-1 ring-black/[0.08] hover:bg-[#E7E7E2]"
                          }`}
                        >
                          {g.label}
                        </button>
                      );
                    })}
                  </div>
                  {guarantee === "อื่นๆ" ? (
                    <input
                      required
                      type="text"
                      value={guaranteeOther}
                      onChange={(e) => setGuaranteeOther(e.target.value)}
                      placeholder="เช่น ประกัน 7 วัน"
                      className="mt-2 h-10 md:h-9 w-full rounded-xl bg-[#F2F2EE] px-3 text-[16px] md:text-[13px] text-ink ring-1 ring-black/[0.08] focus:bg-white focus:ring-2 focus:ring-ink/25 focus:outline-none"
                    />
                  ) : null}
                </div>
              </div>

              {/* Original Box Checkbox */}
              <label className="flex sm:inline-flex h-11 sm:h-auto w-full sm:w-auto items-center gap-2.5 rounded-xl bg-[#F5F5F3] px-3.5 py-2.5 text-[14px] md:text-[13.5px] font-medium text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasBox}
                  onChange={(e) => setHasBox(e.target.checked)}
                  className="h-4.5 w-4.5 md:h-4 md:w-4 rounded accent-[#077187]"
                />
                <span>มีกล่องเดิมจากวัด</span>
              </label>
            </div>
          </section>

          {/* Section 4: Highlights & Tags (collapsed by default on mobile, always open on desktop) */}
          <section className="card-float p-4 sm:p-6 space-y-4">
            <button
              type="button"
              onClick={() => setOpenSection4((v) => !v)}
              aria-expanded={openSection4}
              className={`flex w-full items-start justify-between gap-2 text-left md:pointer-events-none cursor-pointer ${
                openSection4 ? "border-b border-black/[0.06] pb-3" : "md:border-b md:border-black/[0.06] md:pb-3"
              }`}
            >
              <div className="min-w-0">
                <h2 className="text-[16.5px] sm:text-[17px] font-bold text-ink">
                  4. จุดเด่นและแท็ก
                </h2>
                <p className="mt-0.5 text-[12px] text-[#787872] truncate">
                  {openSection4
                    ? "ช่วยให้ผู้ซื้อค้นหาเจอและตัดสินใจได้เร็วขึ้น"
                    : section4Summary}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5 mt-0.5">
                <span className="rounded-full bg-[#F3F3F0] px-2.5 py-0.5 text-[11.5px] font-medium text-[#666662]">
                  ไม่บังคับ
                </span>
                <ChevronDown
                  className={`h-4.5 w-4.5 text-[#787872] transition-transform duration-200 md:hidden ${
                    openSection4 ? "rotate-180" : ""
                  }`}
                />
              </div>
            </button>

            <div className={openSection4 ? "space-y-4" : "hidden md:block space-y-4"}>

            {/* Auspicious Blessings Selector (Max 2) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[13px] font-semibold text-[#3B3B37]">
                  ด้านที่ส่งเสริม / พุทธคุณเด่น ({blessings.length}/{MAX_BLESSINGS_PER_LISTING})
                </label>
                <span className="text-[11.5px] text-[#787872]">
                  สูงสุด 2 ด้าน
                </span>
              </div>
              <div className="flex flex-wrap gap-2 sm:gap-1.5">
                {BLESSING_ASPECTS.map((b) => {
                  const selected = blessings.includes(b.id);
                  const limitReached = !selected && blessings.length >= MAX_BLESSINGS_PER_LISTING;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      disabled={limitReached}
                      onClick={() => {
                        setBlessings((prev) =>
                          prev.includes(b.id)
                            ? prev.filter((id) => id !== b.id)
                            : prev.length < MAX_BLESSINGS_PER_LISTING
                            ? [...prev, b.id]
                            : prev
                        );
                      }}
                      className={`min-h-9 md:min-h-0 rounded-full px-3.5 py-1.5 text-[13px] md:text-[12.5px] font-semibold transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        selected
                          ? "bg-brand text-white shadow-sm"
                          : "bg-[#F5F5F3] text-[#4B4B47] hover:bg-brand-soft hover:text-brand"
                      }`}
                    >
                      {b.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tags (Codes / Serial / Highlights) */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <label className="flex items-center gap-1.5 text-[13px] font-semibold text-[#3B3B37]">
                  <Tag className="h-3.5 w-3.5 text-cerulean" />
                  แท็กโค้ด / เลขรัน / จุดเด่น ({tags.length}/{MAX_TAGS})
                </label>
                <span className="text-[11.5px] text-[#787872]">คั่นด้วย Enter หรือ ,</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[#F5F5F3] p-2.5">
                {tags.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[13px] md:text-[12.5px] font-semibold text-cerulean shadow-sm"
                  >
                    #{t}
                    <button
                      type="button"
                      onClick={() => removeTag(t)}
                      aria-label={`ลบแท็ก ${t}`}
                      className="text-[#888882] hover:text-red-600 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5 md:h-3 md:w-3" />
                    </button>
                  </span>
                ))}
                {tags.length < MAX_TAGS ? (
                  <input
                    type="text"
                    value={tagDraft}
                    maxLength={MAX_TAG_LEN}
                    onChange={(e) => setTagDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === ",") {
                        e.preventDefault();
                        addTag(tagDraft);
                      }
                    }}
                    onBlur={() => {
                      if (tagDraft.trim()) addTag(tagDraft);
                    }}
                    placeholder={tags.length === 0 ? "เช่น โค้ด ก.ง, เลข ๑๖, ลงยาแดง" : "เพิ่มแท็ก..."}
                    className="flex-1 min-w-[160px] bg-transparent px-1.5 py-1 text-[16px] md:text-[13.5px] text-ink placeholder:text-[#888882] focus:outline-none"
                  />
                ) : null}
              </div>

              {aiHints.codes.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-[#787872]">
                  <span>คำใบ้โค้ดจาก AI:</span>
                  {aiHints.codes.map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => addTag(code)}
                      className="rounded-full bg-white px-3 py-1 text-[12px] font-medium text-[#555550] ring-1 ring-black/[0.08] hover:text-cerulean hover:ring-cerulean/40 cursor-pointer"
                    >
                      + {code}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
            </div>
          </section>

          {isLoggedIn === false ? (
            <section className="card-float p-4 sm:p-6 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-2 border-b border-black/[0.06] pb-3">
                <h2 className="text-[16.5px] sm:text-[17px] font-bold text-ink">5. ช่องทางติดต่อ (โทร / LINE)</h2>
                <span className="text-[12px] text-sage-dark font-medium">ระบบจำไว้ให้สำหรับองค์ถัดไป</span>
              </div>
              <div className="grid gap-3.5 sm:gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">เบอร์โทรศัพท์ *</label>
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="08xxxxxxxx"
                    className="h-11 md:h-10 w-full rounded-xl bg-[#F5F5F3] px-3.5 text-[16px] md:text-[14px] placeholder:text-[#888882] focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">LINE ID</label>
                  <input
                    type="text"
                    value={lineId}
                    onChange={(e) => setLineId(e.target.value)}
                    placeholder="เช่น @shopname"
                    className="h-11 md:h-10 w-full rounded-xl bg-[#F5F5F3] px-3.5 text-[16px] md:text-[14px] placeholder:text-[#888882] focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">จังหวัด</label>
                  <ProvinceCombobox value={province} onChange={setProvince} />
                </div>
              </div>
            </section>
          ) : isLoggedIn === true && profileLoaded && !hasSavedContact ? (
            <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-cerulean-line bg-cerulean-soft/70 p-4">
              <div className="space-y-0.5">
                <p className="text-[14px] font-bold text-ink">
                  ยังไม่ได้ตั้งค่าเบอร์โทร / ช่องทางติดต่อร้านค้า
                </p>
                <p className="text-[12.5px] text-[#4B4B47]">
                  กรอกครั้งเดียวในหน้าตั้งค่าร้าน ระบบจะเก็บข้อมูลร่างประกาศนี้ไว้ให้แล้วกลับมาลงต่อได้เลยครับ
                </p>
              </div>
              <button
                type="button"
                onClick={handleGoToContactSettings}
                className="inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-cerulean px-4 text-[13.5px] font-semibold text-white hover:bg-cerulean-dark transition cursor-pointer"
              >
                ไปตั้งค่าช่องทางติดต่อ →
              </button>
            </section>
          ) : null}

          <section className="card-float p-4 sm:p-6 space-y-4">
            <div className="border-b border-black/[0.06] pb-3">
              <h2 className="text-[16.5px] sm:text-[17px] font-bold text-ink">
                ตั้งราคาและเผยแพร่
              </h2>
              <p className="mt-0.5 text-[12px] text-[#787872]">
                ตรวจสอบราคาก่อนกดเผยแพร่ประกาศอีกครั้งครับ
              </p>
            </div>

            {/* Price Mode + Price (Final Check Before Publish) */}
            <div className="grid gap-3.5 sm:gap-4 sm:grid-cols-2 sm:items-start">
              <div>
                <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">รูปแบบราคา</label>
                <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#F5F5F3] p-1">
                  {(
                    [
                      { id: "fixed", label: "ตั้งราคา" },
                      { id: "call", label: "โทรถาม" },
                      { id: "show", label: "พระโชว์" },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPriceMode(m.id)}
                      className={`h-10 md:h-8.5 rounded-lg text-[13.5px] md:text-[13px] font-semibold transition cursor-pointer ${
                        priceMode === m.id
                          ? "bg-white text-ink shadow-sm"
                          : "text-[#666662] hover:text-ink"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                {priceMode === "call" ? (
                  <p className="mt-1 text-[12px] text-[#787872]">
                    แสดงคำว่า &ldquo;โทรสอบถาม&rdquo; สำหรับพระหายากหรือราคาสูง
                  </p>
                ) : priceMode === "show" ? (
                  <p className="mt-1 text-[12px] text-[#787872]">
                    แสดงเป็น &ldquo;พระโชว์&rdquo; เพื่ออวดพระสะสมประจำร้าน (ไม่ได้เปิดขาย)
                  </p>
                ) : null}
              </div>

              {priceMode === "fixed" ? (
                <div>
                  <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">ราคาเช่า (บาท) *</label>
                  <input
                    required
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="เช่น 8900"
                    className="h-11 md:h-10 w-full rounded-xl bg-[#F5F5F3] px-3.5 text-[16px] md:text-[15.5px] font-bold tabular-nums text-ink placeholder:text-[#888882] placeholder:font-normal focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
                  />
                  {price && Number(price) > 0 ? (
                    <p className="mt-1 text-[12.5px] font-semibold text-brand tabular-nums">
                      แสดงบนเว็บ: ฿{Number(price).toLocaleString("th-TH")}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>

            <div className="flex items-start gap-2.5 rounded-2xl bg-amber-50/90 px-3.5 py-3 text-[12.5px] sm:text-[13px] leading-relaxed text-amber-950">
              <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
              <p>
                <strong>ความรับผิดชอบของผู้ขาย:</strong> ความถูกต้องของข้อมูลทั้งหมด (ชื่อรุ่น วัด ปี พ.ศ. เนื้อพระ รูปภาพ บัตรรับรอง แท็กโค้ด การรับประกัน และราคา) เป็นความรับผิดชอบของผู้ขายแต่เพียงผู้เดียว — SiamXO เป็นเพียงพื้นที่ลงประกาศ ไม่ใช่ผู้ตรวจสอบหรือรับรองพระแท้
              </p>
            </div>

            <button
              type="submit"
              className="h-12.5 w-full rounded-full bg-brand text-[16px] font-bold text-white shadow-sm hover:bg-brand-dark active:scale-[0.99] transition cursor-pointer"
            >
              {publishButtonLabel}
            </button>
          </section>
        </div>
      </form>

      {/* Optional Photo Studio Modal */}
      {editingPhoto ? (
        <SellPhotoEditorModal
          originalFile={editingPhoto.originalFile}
          isCover={editingPhotoIndex === 0}
          initialState={editingPhoto.editState}
          onSave={(file, note, state) =>
            handleSaveEditedPhoto(editingPhoto.id, file, note, state)
          }
          onReset={() => handleResetPhoto(editingPhoto.id)}
          onClose={() => setEditingPhotoId(null)}
        />
      ) : null}

      {/* Final Confirmation Modal (bottom sheet on mobile, centered dialog on desktop) */}
      {confirmOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 sm:p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-publish-title"
        >
          <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="confirm-publish-title" className="text-lg font-bold text-ink">
                  ยืนยันความถูกต้องก่อนเผยแพร่ประกาศ
                </h2>
                <p className="mt-0.5 text-[13px] text-[#555550]">
                  กรุณาตรวจสอบรายละเอียดสำคัญด้านล่างอีกครั้งครับ
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                aria-label="ปิด"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F3F0] text-[#555550] hover:bg-[#E5E5E0] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <dl className="rounded-xl bg-cerulean-soft/65 p-4 space-y-2 text-[14px]">
              <div className="flex justify-between gap-3">
                <dt className="text-[#555550] shrink-0">ชื่อวัตถุ/ชื่อชิ้นงาน</dt>
                <dd className="font-semibold text-ink text-right">{title || "-"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#555550] shrink-0">หมวด / วัด</dt>
                <dd className="font-medium text-ink text-right">
                  {selectedEntityName}
                  {temple ? ` · ${temple}` : ""}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#555550] shrink-0">รุ่น / ปี พ.ศ.</dt>
                <dd className="font-semibold tabular-nums text-ink text-right">
                  {edition || "-"} · {yearBe || "ไม่ระบุ"}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#555550] shrink-0">เนื้อพระ / กรอบ</dt>
                <dd className="font-medium text-ink text-right">
                  {resolvedMaterial} · {resolvedCasing} {hasBox ? "· กล่องเดิม" : ""}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#555550] shrink-0">บัตรรับรอง / รับประกัน</dt>
                <dd className="font-medium text-ink text-right">
                  {resolvedCert} · {resolvedGuarantee}
                </dd>
              </div>
              {phone || lineId || province ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-[#555550] shrink-0">ช่องทางติดต่อ</dt>
                  <dd className="font-medium text-ink text-right">
                    {[phone, lineId].filter(Boolean).join(" · ")}
                    {province ? ` (${province})` : ""}
                    {isLoggedIn ? (
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmOpen(false);
                          void handleGoToContactSettings();
                        }}
                        className="ml-1.5 text-[12px] font-semibold text-cerulean underline cursor-pointer"
                      >
                        แก้ไข
                      </button>
                    ) : null}
                  </dd>
                </div>
              ) : null}
              {tags.length > 0 ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-[#555550] shrink-0">แท็ก</dt>
                  <dd className="text-[13px] font-medium text-cerulean text-right">
                    {tags.map((t) => `#${t}`).join(" ")}
                  </dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-3 border-t border-black/[0.06] pt-2">
                <dt className="text-[#555550] shrink-0">
                  ราคา ({photos.length} รูป{stockCode ? ` · ${stockCode}` : ""})
                </dt>
                <dd className="text-[16px] font-bold tabular-nums text-brand text-right">
                  {displayPrice}
                </dd>
              </div>
            </dl>

            <label className="flex items-start gap-2.5 rounded-xl bg-amber-50/80 p-3 text-[13px] leading-relaxed text-amber-950 cursor-pointer">
              <input
                type="checkbox"
                checked={confirmChecked}
                onChange={(e) => setConfirmChecked(e.target.checked)}
                className="mt-1 h-4 w-4 shrink-0 rounded accent-[#D4472C]"
              />
              <span>
                ข้าพเจ้ายืนยันว่ารายละเอียด รูปภาพ ปี พ.ศ. รุ่น และเงื่อนไขการรับประกันทั้งหมดถูกต้องตรงตามองค์จริง และรับผิดชอบต่อประกาศนี้แต่เพียงผู้เดียว
              </span>
            </label>

            <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 sm:gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="h-11 sm:h-10 w-full sm:w-auto rounded-full bg-[#F3F3F0] px-4 text-[14.5px] sm:text-[14px] font-medium text-ink hover:bg-[#E7E7E2] transition cursor-pointer"
              >
                กลับไปแก้ไข
              </button>
              <button
                type="button"
                onClick={handleConfirmPublish}
                disabled={!confirmChecked}
                className="h-11.5 sm:h-10 w-full sm:w-auto rounded-full bg-brand px-5 text-[14.5px] sm:text-[14px] font-semibold text-white hover:bg-brand-dark transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {isLoggedIn === false
                  ? "เข้าสู่ระบบด้วย LINE / Google เพื่อเผยแพร่"
                  : "ยืนยันและเผยแพร่ประกาศ"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function SellPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm text-[#666662]">กำลังโหลด...</div>}>
      <SellWizardInner />
    </Suspense>
  );
}
