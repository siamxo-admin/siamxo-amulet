"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, ImagePlus, Loader2, Send, X } from "lucide-react";

interface DashboardAppealBannerProps {
  visibilityStatus: "normal" | "restricted" | "suspended";
  restrictionNote: string | null;
}

export function DashboardAppealBanner({
  visibilityStatus,
  restrictionNote,
}: DashboardAppealBannerProps) {
  const [openForm, setOpenForm] = useState(false);
  const [appealNote, setAppealNote] = useState("");
  const [files, setFiles] = useState<{ id: string; file: File; previewUrl: string }[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (visibilityStatus === "normal") return null;

  const isSuspended = visibilityStatus === "suspended";

  function addFiles(fileList: FileList | null) {
    if (!fileList) return;
    const incoming = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
    const batch = incoming.slice(0, 4).map((file, idx) => ({
      id: `${Date.now()}-${idx}`,
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    setFiles((prev) => [...prev, ...batch].slice(0, 4));
  }

  function removeFile(id: string) {
    setFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((f) => f.id !== id);
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("appealNote", appealNote.trim());
      for (const f of files) fd.append("evidence", f.file);
      const res = await fetch("/api/reports/appeal", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "ส่งคำชี้แจงไม่สำเร็จ");
        return;
      }
      setSent(true);
      setOpenForm(false);
    } catch {
      setError("เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      className={`rounded-2xl p-5 sm:p-6 space-y-4 ring-1 ${
        isSuspended
          ? "bg-red-50/90 ring-red-200 text-red-950"
          : "bg-amber-50/95 ring-amber-200 text-amber-950"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <AlertTriangle
            className={`h-5 w-5 shrink-0 mt-0.5 ${
              isSuspended ? "text-red-600" : "text-amber-700"
            }`}
          />
          <div className="space-y-1">
            <h2 className="text-[15.5px] font-bold">
              {isSuspended
                ? "บัญชีของคุณถูกระงับการแสดงผลชั่วคราว (เห็นเฉพาะคุณ)"
                : "บัญชีของคุณถูกจำกัดการมองเห็นชั่วคราว (เห็นเฉพาะคุณ)"}
            </h2>
            <p className="text-[13.5px] leading-relaxed opacity-90">
              {restrictionNote ||
                "ทีมผู้ดูแลได้รับรายงานเกี่ยวกับประกาศหรือการใช้งานในบัญชีนี้ จึงจำกัดการมองเห็นไว้ชั่วคราวโดยไม่มีการเผยแพร่ต่อสาธารณะ กรุณาส่งหลักฐานชี้แจงเพื่อให้ทีมงานตรวจสอบและปลดล็อก"}
            </p>
          </div>
        </div>

        {!sent ? (
          <button
            type="button"
            onClick={() => setOpenForm((v) => !v)}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-ink px-4 text-[13px] font-semibold text-white hover:bg-[#2C2C2A] transition cursor-pointer"
          >
            {openForm ? "ซ่อนฟอร์ม" : "ส่งหลักฐานชี้แจง"}
          </button>
        ) : null}
      </div>

      {sent ? (
        <div className="flex items-center gap-2 rounded-xl bg-white/90 px-4 py-3 text-[13.5px] font-semibold text-sage-dark">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>ส่งคำชี้แจงและหลักฐานเรียบร้อยแล้ว ทีมงานจะตรวจสอบและแจ้งผลโดยเร็วที่สุด</span>
        </div>
      ) : null}

      {openForm && !sent ? (
        <form onSubmit={handleSubmit} className="rounded-xl bg-white p-4 sm:p-5 space-y-3.5 text-ink">
          {error ? (
            <div className="rounded-lg bg-red-50 px-3.5 py-2 text-[13px] font-medium text-red-700">
              {error}
            </div>
          ) : null}

          <div>
            <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">
              คำชี้แจงของคุณ *
            </label>
            <textarea
              required
              minLength={10}
              rows={3}
              value={appealNote}
              onChange={(e) => setAppealNote(e.target.value)}
              placeholder="อธิบายข้อเท็จจริง เช่น แสดงหลักฐานความเป็นเจ้าของพระ เลขพัสดุ หรือการแก้ไขข้อพิพาท..."
              className="w-full rounded-xl bg-[#F5F5F3] px-3.5 py-2.5 text-[14px] focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-[13px] font-semibold text-[#3B3B37]">
              แนบภาพหลักฐานยืนยัน ({files.length}/4 รูป — เช่น พระคู่กระดาษเขียนวันที่และชื่อร้าน, สลิปส่งของ)
            </label>
            {files.length > 0 ? (
              <div className="grid grid-cols-4 gap-2">
                {files.map((item) => (
                  <div
                    key={item.id}
                    className="relative aspect-square overflow-hidden rounded-lg bg-[#F5F5F3]"
                  >
                    <img src={item.previewUrl} alt="หลักฐานชี้แจง" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeFile(item.id)}
                      className="absolute right-1 top-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-white text-[#444] shadow-xs cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
            {files.length < 4 ? (
              <label className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#F5F5F3] px-4 text-[12.5px] font-semibold text-ink hover:bg-cerulean-soft hover:text-cerulean transition cursor-pointer">
                <ImagePlus className="h-3.5 w-3.5" />
                <span>เพิ่มรูปหลักฐาน</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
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

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-cerulean px-5 text-[13.5px] font-semibold text-white hover:bg-cerulean-dark transition cursor-pointer disabled:opacity-60"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              <span>ส่งคำชี้แจงให้แอดมิน</span>
            </button>
          </div>
        </form>
      ) : null}
    </section>
  );
}
