"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  Film,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { amuletVerticalConfig } from "@/config/verticals/amulet";
import { MOCK_LISTINGS } from "@/data/mock-listings";
import { computeImageDHash, findDuplicateHashes } from "@/lib/image-hash";
import { compressImageForAiScan } from "@/lib/image-optimize";
import type { AiScanResult } from "@/types/collectible";
import type { ShortScriptResult } from "@/app/api/ai/script/route";

interface SeedRow {
  uid: string;
  file?: File;
  previewUrl?: string;
  fileName: string;
  phash: string;
  status: "pending" | "analyzing" | "ready" | "error";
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

export default function AdminSeedPage() {
  const [rows, setRows] = useState<SeedRow[]>([]);
  const [batchRunning, setBatchRunning] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const duplicateMap = useMemo(() => {
    const matches = findDuplicateHashes(
      rows.map((r) => ({ label: r.fileName, hash: r.phash })),
      8
    );
    return new Map(matches.map((m) => [m.index, m]));
  }, [rows]);

  async function handleFiles(fileList: FileList | File[] | null) {
    if (!fileList) return;
    const files = Array.from(fileList).slice(0, 20);
    if (files.length === 0) return;

    const newRows: SeedRow[] = [];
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
        status: "pending",
        title: file.name.replace(/\.[^/.]+$/, "").replace(/[-_]+/g, " "),
        entitySlug: amuletVerticalConfig.entities[0].slug,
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
  }, []);

  function loadSampleBatch() {
    const samples: SeedRow[] = MOCK_LISTINGS.slice(0, 3).map((item, idx) => ({
      uid: `sample-${item.id}-${Date.now()}-${idx}`,
      fileName: `${item.id}.jpg`,
      phash: `a1b2c3d4e5f6000${idx}`,
      status: "ready",
      title: item.title,
      entitySlug: item.entitySlug,
      material: String(item.attributes.material ?? "เนื้อผง"),
      yearBe: item.attributes.yearBe ? String(item.attributes.yearBe) : "",
      priceThb: String(item.priceThb),
      certificateIssuer: String(item.attributes.certificateIssuer ?? "none"),
      description: item.description,
    }));
    setRows((prev) => [...prev, ...samples]);
  }

  function updateRow(uid: string, patch: Partial<SeedRow>) {
    setRows((prev) => prev.map((r) => (r.uid === uid ? { ...r, ...patch } : r)));
  }

  function removeRow(uid: string) {
    setRows((prev) => {
      const target = prev.find((r) => r.uid === uid);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((r) => r.uid !== uid);
    });
  }

  async function analyzeOne(row: SeedRow) {
    updateRow(row.uid, { status: "analyzing" });
    try {
      const formData = new FormData();
      if (row.file) {
        const compressed = await compressImageForAiScan(row.file);
        formData.append("image", compressed);
      }
      formData.append("hint", row.title);
      const res = await fetch("/api/ai/scan", { method: "POST", body: formData });
      if (!res.ok) throw new Error(`Scan failed (${res.status})`);
      const data: AiScanResult = await res.json();
      updateRow(row.uid, {
        status: "ready",
        title: data.suggestedTitle,
        entitySlug: data.categoryEntitySlug,
        material: String(data.extractedAttributes.material ?? "เนื้อผง"),
        yearBe: data.extractedAttributes.yearBe ? String(data.extractedAttributes.yearBe) : "",
        description: data.suggestedDescription,
      });
    } catch {
      updateRow(row.uid, { status: "error" });
    }
  }

  async function analyzeAllPending() {
    setBatchRunning(true);
    try {
      const targets = rows.filter((r) => r.status === "pending" || r.status === "error");
      for (const row of targets) {
        await analyzeOne(row);
      }
    } finally {
      setBatchRunning(false);
    }
  }

  async function generateScript(row: SeedRow) {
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

  async function generateAllScripts() {
    setBatchRunning(true);
    try {
      for (const row of rows) {
        if (!row.script) {
          await generateScript(row);
        }
      }
    } finally {
      setBatchRunning(false);
    }
  }

  function exportJson() {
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
      tiktok_script: r.script ?? null,
    }));
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `siamxo-seed-batch-${rows.length}.json`;
    a.click();
    URL.revokeObjectURL(url);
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
      "phash",
      "tiktok_hook",
      "tiktok_caption",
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
          r.phash,
          r.script?.hook ?? "",
          r.script?.caption ?? "",
        ]
          .map(escape)
          .join(",")
      ),
    ];
    // UTF-8 BOM for proper Thai rendering in Excel
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `siamxo-seed-batch-${rows.length}.csv`;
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

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-4 pb-12 sm:px-6 sm:pt-5 space-y-6">
      {/* Header */}
      <div className="card-float px-5 py-3.5 sm:px-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <p className="text-[11.5px] font-semibold text-cerulean">เครื่องมือแอดมิน · Concierge &amp; Seed 100 องค์</p>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink">
            นำเข้าพระเครื่องแบบกลุ่มด้วย AI (Bulk Importer)
          </h1>
          <p className="text-[13.5px] text-[#666662]">
            ลากรูปเข้าทีเดียวสูงสุด 20 องค์ → ช่วยตรวจรูปซ้ำ → ช่วยร่างข้อมูล + สคริปต์วิดีโอ → ดาวน์โหลดรายการ
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={loadSampleBatch}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#DCDCD6] bg-white px-3 text-[13px] font-medium text-[#141413] hover:bg-[#F7F7F5] transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            โหลดตัวอย่าง 3 องค์
          </button>
          <Link
            href="/amulet"
            className="inline-flex h-9 items-center rounded-lg border border-[#E5E5E0] px-3 text-[13px] font-medium text-[#666662] hover:text-[#141413]"
          >
            กลับตลาดพระ
          </Link>
        </div>
      </div>

      {/* Dropzone */}
      <label className="card-float flex flex-col items-center justify-center border-2 border-dashed border-cerulean/40 px-6 py-8 text-center transition hover:border-cerulean cursor-pointer">
        <Upload className="h-6 w-6 text-[#D4472C] mb-2" />
        <span className="text-sm font-semibold text-[#141413]">
          <span className="md:hidden">แตะเลือกรูปพระเครื่องหลายไฟล์พร้อมกัน (สูงสุด 20 รูป/ล็อต)</span>
          <span className="hidden md:inline">
            คลิกเลือกหรือลากรูปพระเครื่องหลายไฟล์พร้อมกัน (สูงสุด 20 รูป/ล็อต)
          </span>
        </span>
        <span className="mt-1 text-xs text-[#666662]">
          ช่วยตรวจสอบรูปซ้ำให้อัตโนมัติก่อนลงประกาศจริง
        </span>
        <input
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </label>

      {/* Batch Toolbar */}
      {rows.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E5E5E0] bg-white px-4 py-3">
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-[#666662]">
            <span>
              ทั้งหมด <strong className="text-[#141413]">{rows.length}</strong> องค์
            </span>
            {duplicateMap.size > 0 ? (
              <span className="inline-flex items-center gap-1 rounded bg-amber-50 border border-amber-200 px-2 py-0.5 text-xs font-medium text-amber-800">
                <AlertTriangle className="h-3.5 w-3.5" />
                พบรูปคล้าย/ซ้ำ {duplicateMap.size} รายการ
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={batchRunning}
              onClick={analyzeAllPending}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#D4472C] px-3.5 text-[13px] font-semibold text-white hover:bg-[#B63920] transition cursor-pointer disabled:opacity-60"
            >
              {batchRunning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              AI วิเคราะห์ที่รออยู่
            </button>
            <button
              type="button"
              disabled={batchRunning}
              onClick={generateAllScripts}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#141413] px-3.5 text-[13px] font-medium text-white hover:bg-[#2C2C2A] transition cursor-pointer disabled:opacity-60"
            >
              <Film className="h-3.5 w-3.5" />
              สร้างสคริปต์ทั้งหมด
            </button>
            <button
              type="button"
              onClick={exportJson}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#DCDCD6] bg-white px-3 text-[13px] font-medium text-[#141413] hover:bg-[#F7F7F5] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              JSON
            </button>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#DCDCD6] bg-white px-3 text-[13px] font-medium text-[#141413] hover:bg-[#F7F7F5] cursor-pointer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              CSV (Excel)
            </button>
          </div>
        </div>
      ) : null}

      {/* Editable Rows */}
      <div className="space-y-3">
        {rows.map((row, idx) => {
          const dup = duplicateMap.get(idx);
          return (
            <div
              key={row.uid}
              className={`rounded-lg border bg-white p-4 space-y-3 ${
                dup ? "border-amber-300" : "border-[#E5E5E0]"
              }`}
            >
              <div className="grid gap-4 lg:grid-cols-[88px_minmax(0,1fr)_auto]">
                {/* Thumbnail + hash */}
                <div className="space-y-1">
                  <div className="h-20 w-20 overflow-hidden rounded-md border border-[#E5E5E0] bg-[#F7F7F5] flex items-center justify-center">
                    {row.previewUrl ? (
                      <img src={row.previewUrl} alt={row.fileName} className="h-full w-full object-cover" />
                    ) : (
                      <span className="text-[11px] font-mono text-[#888882]">#{idx + 1}</span>
                    )}
                  </div>
                  {row.phash ? (
                    <div className="truncate font-mono text-[10px] text-[#888882]" title={`dHash: ${row.phash}`}>
                      {row.phash.slice(0, 8)}
                    </div>
                  ) : null}
                </div>

                {/* Inline editable fields */}
                <div className="min-w-0 space-y-2.5">
                  {dup ? (
                    <div className="flex items-center gap-1.5 rounded bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                      <span>
                        แจ้งเตือนรูปซ้ำ/คล้าย: ใกล้เคียงกับ <strong>{dup.duplicateOfLabel}</strong>
                      </span>
                    </div>
                  ) : null}

                  <input
                    type="text"
                    value={row.title}
                    onChange={(e) => updateRow(row.uid, { title: e.target.value })}
                    placeholder="หัวข้อประกาศ"
                    className="h-9 w-full rounded-md border border-[#DCDCD6] px-3 text-sm font-medium text-[#141413] focus:border-[#141413] focus:outline-none"
                  />

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    <select
                      value={row.entitySlug}
                      onChange={(e) => updateRow(row.uid, { entitySlug: e.target.value })}
                      className="h-8 rounded-md border border-[#DCDCD6] bg-white px-2 text-xs"
                    >
                      {amuletVerticalConfig.entities.map((e) => (
                        <option key={e.slug} value={e.slug}>
                          {e.nameTh}
                        </option>
                      ))}
                    </select>
                    <select
                      value={row.material}
                      onChange={(e) => updateRow(row.uid, { material: e.target.value })}
                      className="h-8 rounded-md border border-[#DCDCD6] bg-white px-2 text-xs"
                    >
                      {materialOptions.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      value={row.yearBe}
                      onChange={(e) => updateRow(row.uid, { yearBe: e.target.value })}
                      placeholder="ปี พ.ศ."
                      className="h-8 rounded-md border border-[#DCDCD6] px-2.5 text-xs"
                    />
                    <select
                      value={row.certificateIssuer}
                      onChange={(e) => updateRow(row.uid, { certificateIssuer: e.target.value })}
                      className="h-8 rounded-md border border-[#DCDCD6] bg-white px-2 text-xs"
                    >
                      {certOptions.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      value={row.priceThb}
                      onChange={(e) => updateRow(row.uid, { priceThb: e.target.value })}
                      placeholder="ราคา (บาท)"
                      className="h-8 rounded-md border border-[#DCDCD6] px-2.5 text-xs font-semibold tabular-nums col-span-2 sm:col-span-1"
                    />
                  </div>
                </div>

                {/* Row Actions */}
                <div className="flex lg:flex-col items-center lg:items-stretch gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={row.status === "analyzing"}
                    onClick={() => analyzeOne(row)}
                    className="inline-flex h-8 items-center justify-center gap-1 rounded-md border border-[#DCDCD6] bg-white px-2.5 text-xs font-medium text-[#141413] hover:bg-[#F7F7F5] cursor-pointer disabled:opacity-50"
                  >
                    {row.status === "analyzing" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5 text-[#D4472C]" />
                    )}
                    AI เติมข้อมูล
                  </button>
                  <button
                    type="button"
                    disabled={row.scriptLoading}
                    onClick={() => generateScript(row)}
                    className="inline-flex h-8 items-center justify-center gap-1 rounded-md bg-[#141413] px-2.5 text-xs font-medium text-white hover:bg-[#2C2C2A] cursor-pointer disabled:opacity-50"
                  >
                    {row.scriptLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Film className="h-3.5 w-3.5" />
                    )}
                    สคริปต์คลิป
                  </button>
                  <button
                    type="button"
                    onClick={() => removeRow(row.uid)}
                    aria-label="ลบรายการ"
                    className="inline-flex h-8 w-8 lg:w-auto items-center justify-center rounded-md border border-[#E5E5E0] text-[#888882] hover:border-red-300 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Generated TikTok/Reels Script Panel */}
              {row.scriptOpen && row.script ? (
                <div className="rounded-md border border-[#E5E5E0] bg-[#FAFAFA] p-4 space-y-2.5 text-[13px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#141413]">
                      สคริปต์คลิปสั้น 30 วินาที ({row.script.mode === "live" ? "Gemini AI (Live)" : "โหมดสาธิต"})
                    </span>
                    <button
                      type="button"
                      onClick={() => copyScriptText(row.uid, row.script!)}
                      className="inline-flex h-7 items-center gap-1 rounded border border-[#DCDCD6] bg-white px-2.5 text-xs font-medium text-[#141413] hover:bg-[#F2F2EE] cursor-pointer"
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
                      <div className="text-[11px] font-semibold text-[#D4472C]">HOOK (3 วินาทีแรก)</div>
                      <p className="mt-0.5 text-[#141413]">{row.script.hook}</p>
                    </div>
                    <div>
                      <div className="text-[11px] font-semibold text-[#666662]">เนื้อหาหลัก</div>
                      <p className="mt-0.5 text-[#444440]">{row.script.body}</p>
                    </div>
                    <div>
                      <div className="text-[11px] font-semibold text-[#666662]">CTA ปิดท้าย</div>
                      <p className="mt-0.5 text-[#444440]">{row.script.cta}</p>
                    </div>
                  </div>
                  <div className="border-t border-[#E5E5E0] pt-2 text-xs text-[#666662]">
                    <span className="font-semibold text-[#141413]">แคปชัน:</span> {row.script.caption}{" "}
                    <span className="text-[#D4472C]">{row.script.hashtags.join(" ")}</span>
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
