"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  Plus,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { amuletVerticalConfig } from "@/config/verticals/amulet";

interface ArticleRecord {
  id?: string;
  slug: string;
  title: string;
  excerpt: string;
  coverUrl: string;
  entitySlug: string;
  readTimeMinutes: number;
  sections: { heading: string; body: string }[];
  faqs: { question: string; answer: string }[];
  seoTitle: string;
  seoDescription: string;
  status: "draft" | "published";
}

function emptyDraft(): ArticleRecord {
  return {
    slug: "",
    title: "",
    excerpt: "",
    coverUrl: "",
    entitySlug: "phra-somdej",
    readTimeMinutes: 3,
    sections: [{ heading: "1. หัวข้อหลัก", body: "" }],
    faqs: [],
    seoTitle: "",
    seoDescription: "",
    status: "draft",
  };
}

export function AdminArticlesClient() {
  const [articles, setArticles] = useState<ArticleRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState<ArticleRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadArticles = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/articles");
      const data = await res.json().catch(() => ({}));
      if (res.ok) setArticles(data.articles ?? []);
      else setErrorMsg(data.error || "โหลดรายการบทความไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadArticles();
  }, [loadArticles]);

  async function handleCoverUpload(file: File | undefined) {
    if (!file || !draft) return;
    setUploadingCover(true);
    try {
      const fd = new FormData();
      fd.append("full", file);
      fd.append("folder", "articles");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "อัปโหลดรูปปกไม่สำเร็จ");
        return;
      }
      setDraft({ ...draft, coverUrl: data.fullUrl || data.publicUrl });
    } finally {
      setUploadingCover(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setSaving(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      const isEdit = Boolean(draft.id);
      const res = await fetch("/api/admin/articles", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "บันทึกบทความไม่สำเร็จ");
        return;
      }
      setNotice(isEdit ? "บันทึกการแก้ไขบทความแล้ว" : "สร้างบทความใหม่เรียบร้อยแล้ว");
      setDraft(null);
      await loadArticles();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(art: ArticleRecord) {
    if (!art.id) return;
    if (!window.confirm(`ยืนยันลบบทความ "${art.title}"?`)) return;
    const res = await fetch(`/api/admin/articles?id=${encodeURIComponent(art.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setNotice("ลบบทความแล้ว");
      await loadArticles();
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-[13.5px] text-[#666662]">
          บทความที่เผยแพร่แล้วจะแสดงบนหน้า <strong>/knowledge</strong> และเข้า{" "}
          <strong>sitemap.xml</strong> อัตโนมัติ
        </span>
        <button
          type="button"
          onClick={() => {
            setDraft(emptyDraft());
            setNotice(null);
            setErrorMsg(null);
          }}
          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-brand px-5 text-[13.5px] font-semibold text-white hover:bg-brand-dark cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          เขียนบทความใหม่
        </button>
      </div>

      {notice ? (
        <div className="flex items-center gap-2 rounded-xl bg-sage-soft px-4 py-2.5 text-[13.5px] font-medium text-sage-dark">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      ) : null}
      {errorMsg ? (
        <div className="rounded-xl bg-red-50 px-4 py-2.5 text-[13.5px] font-medium text-red-700">
          {errorMsg}
        </div>
      ) : null}

      {/* Editor Modal / Inline Card */}
      {draft ? (
        <form onSubmit={handleSave} className="card-float p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-black/[0.06] pb-3">
            <h2 className="text-[17px] font-bold text-ink">
              {draft.id ? "แก้ไขบทความ" : "เขียนบทความใหม่"}
            </h2>
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="text-[13px] font-medium text-[#666662] hover:text-ink cursor-pointer"
            >
              ยกเลิก
            </button>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[13px] font-semibold text-ink">
                หัวข้อบทความ *
              </label>
              <input
                type="text"
                required
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                className="h-10 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 text-[14px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-semibold text-ink">
                URL Slug (ภาษาอังกฤษ/ขีด) *
              </label>
              <input
                type="text"
                required
                value={draft.slug}
                onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                placeholder="how-to-check-phra-somdej"
                className="h-10 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 text-[13.5px] font-mono"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[13px] font-semibold text-ink">
                  หมวดที่เชื่อมโยง
                </label>
                <select
                  value={draft.entitySlug}
                  onChange={(e) => setDraft({ ...draft, entitySlug: e.target.value })}
                  className="h-10 w-full rounded-xl border border-[#DCDCD6] bg-white px-2 text-[13px]"
                >
                  {amuletVerticalConfig.entities.map((en) => (
                    <option key={en.slug} value={en.slug}>
                      {en.nameTh}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[13px] font-semibold text-ink">
                  สถานะ
                </label>
                <select
                  value={draft.status}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      status: e.target.value === "published" ? "published" : "draft",
                    })
                  }
                  className="h-10 w-full rounded-xl border border-[#DCDCD6] bg-white px-2 text-[13px]"
                >
                  <option value="draft">ฉบับร่าง (Draft)</option>
                  <option value="published">เผยแพร่แล้ว (Published)</option>
                </select>
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[13px] font-semibold text-ink">
                คำโปรย (Excerpt)
              </label>
              <textarea
                rows={2}
                value={draft.excerpt}
                onChange={(e) => setDraft({ ...draft, excerpt: e.target.value })}
                className="w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 py-2 text-[13.5px]"
              />
            </div>

            {/* Cover Upload */}
            <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
              {draft.coverUrl ? (
                <img
                  src={draft.coverUrl}
                  alt="cover"
                  className="h-16 w-28 rounded-xl object-cover ring-1 ring-black/[0.08]"
                />
              ) : null}
              <label className="inline-flex h-9 items-center gap-1.5 rounded-full bg-cerulean-soft px-4 text-[13px] font-semibold text-cerulean hover:bg-cerulean hover:text-white transition cursor-pointer">
                {uploadingCover ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                อัปโหลดรูปปก
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => void handleCoverUpload(e.target.files?.[0])}
                />
              </label>
              <input
                type="number"
                min={1}
                max={60}
                value={draft.readTimeMinutes}
                onChange={(e) =>
                  setDraft({ ...draft, readTimeMinutes: Number(e.target.value) || 3 })
                }
                className="h-9 w-24 rounded-xl border border-[#DCDCD6] bg-white px-2.5 text-[13px]"
                title="เวลาอ่าน (นาที)"
              />
              <span className="text-[12.5px] text-[#666662]">นาทีในการอ่าน</span>
            </div>
          </div>

          {/* Sections Builder */}
          <div className="space-y-3 border-t border-black/[0.06] pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[14px] font-bold text-ink">เนื้อหาแบ่งหัวข้อ (Sections)</h3>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    sections: [
                      ...draft.sections,
                      { heading: `${draft.sections.length + 1}. หัวข้อใหม่`, body: "" },
                    ],
                  })
                }
                className="text-[12.5px] font-semibold text-cerulean hover:underline cursor-pointer"
              >
                + เพิ่มหัวข้อ
              </button>
            </div>
            {draft.sections.map((sec, i) => (
              <div key={i} className="rounded-xl bg-[#F7F7F4] p-3 space-y-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={sec.heading}
                    onChange={(e) => {
                      const next = [...draft.sections];
                      next[i] = { ...sec, heading: e.target.value };
                      setDraft({ ...draft, sections: next });
                    }}
                    placeholder="หัวข้อ"
                    className="h-9 flex-1 rounded-lg border border-[#DCDCD6] bg-white px-3 text-[13.5px] font-semibold"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        sections: draft.sections.filter((_, idx) => idx !== i),
                      })
                    }
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#787872] hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={sec.body}
                  onChange={(e) => {
                    const next = [...draft.sections];
                    next[i] = { ...sec, body: e.target.value };
                    setDraft({ ...draft, sections: next });
                  }}
                  placeholder="เนื้อหาย่อหน้า..."
                  className="w-full rounded-lg border border-[#DCDCD6] bg-white px-3 py-2 text-[13.5px]"
                />
              </div>
            ))}
          </div>

          {/* FAQ Builder */}
          <div className="space-y-2.5 border-t border-black/[0.06] pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[14px] font-bold text-ink">
                คำถามที่พบบ่อย (FAQ — เพิ่ม Rich Snippet บน Google)
              </h3>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    faqs: [...draft.faqs, { question: "", answer: "" }],
                  })
                }
                className="text-[12.5px] font-semibold text-cerulean hover:underline cursor-pointer"
              >
                + เพิ่ม FAQ
              </button>
            </div>
            {draft.faqs.map((faq, i) => (
              <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto] rounded-xl bg-[#F7F7F4] p-2.5">
                <input
                  type="text"
                  value={faq.question}
                  onChange={(e) => {
                    const next = [...draft.faqs];
                    next[i] = { ...faq, question: e.target.value };
                    setDraft({ ...draft, faqs: next });
                  }}
                  placeholder="คำถาม"
                  className="h-9 rounded-lg border border-[#DCDCD6] bg-white px-3 text-[13px]"
                />
                <input
                  type="text"
                  value={faq.answer}
                  onChange={(e) => {
                    const next = [...draft.faqs];
                    next[i] = { ...faq, answer: e.target.value };
                    setDraft({ ...draft, faqs: next });
                  }}
                  placeholder="คำตอบ"
                  className="h-9 rounded-lg border border-[#DCDCD6] bg-white px-3 text-[13px]"
                />
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      faqs: draft.faqs.filter((_, idx) => idx !== i),
                    })
                  }
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#787872] hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          {/* SEO Override */}
          <div className="grid gap-3 sm:grid-cols-2 border-t border-black/[0.06] pt-4">
            <input
              type="text"
              value={draft.seoTitle}
              onChange={(e) => setDraft({ ...draft, seoTitle: e.target.value })}
              placeholder="SEO Title (เว้นว่างใช้หัวข้อบทความ)"
              className="h-9 rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 text-[13px]"
            />
            <input
              type="text"
              value={draft.seoDescription}
              onChange={(e) => setDraft({ ...draft, seoDescription: e.target.value })}
              placeholder="SEO Description (เว้นว่างใช้คำโปรย)"
              className="h-9 rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 text-[13px]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="h-10 rounded-full bg-[#F3F3F0] px-5 text-[13.5px] font-semibold text-ink cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-brand px-6 text-[13.5px] font-bold text-white hover:bg-brand-dark cursor-pointer disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              บันทึกบทความ
            </button>
          </div>
        </form>
      ) : null}

      {/* List */}
      <div className="space-y-2.5">
        {loading ? (
          <div className="card-float flex items-center justify-center py-12 gap-2 text-[#666662]">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>กำลังโหลดบทความ...</span>
          </div>
        ) : articles.length === 0 ? (
          <div className="card-float py-12 text-center text-[14px] text-[#666662]">
            ยังไม่มีบทความในฐานข้อมูล
          </div>
        ) : (
          articles.map((art) => (
            <div
              key={art.id || art.slug}
              className="card-float p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                {art.coverUrl ? (
                  <img
                    src={art.coverUrl}
                    alt={art.title}
                    className="h-14 w-24 shrink-0 rounded-xl object-cover ring-1 ring-black/[0.06]"
                  />
                ) : null}
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                        art.status === "published"
                          ? "bg-sage-soft text-sage-dark"
                          : "bg-amber-100 text-amber-900"
                      }`}
                    >
                      {art.status === "published" ? "เผยแพร่แล้ว" : "ฉบับร่าง"}
                    </span>
                    <span className="font-mono text-[11px] text-[#787872]">
                      /knowledge/{art.slug}
                    </span>
                  </div>
                  <div className="truncate text-[14.5px] font-bold text-ink">
                    {art.title}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {art.status === "published" ? (
                  <Link
                    href={`/knowledge/${art.slug}`}
                    target="_blank"
                    className="inline-flex h-8 items-center gap-1 rounded-full bg-[#F3F3F0] px-3 text-[12px] font-medium text-ink"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    ดูหน้าจริง
                  </Link>
                ) : null}
                <button
                  type="button"
                  onClick={() => setDraft(art)}
                  className="inline-flex h-8 items-center rounded-full bg-cerulean-soft px-3.5 text-[12px] font-semibold text-cerulean cursor-pointer"
                >
                  แก้ไข
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(art)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F3F0] text-[#787872] hover:bg-red-50 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
