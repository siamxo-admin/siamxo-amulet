"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertTriangle, Loader2, RotateCcw, Trash2 } from "lucide-react";

const CONFIRM_PHRASE = "ยืนยันลบบัญชี";

export function AccountDeletionCard({
  deletionRequestedAt,
  deletionScheduledAt,
}: {
  deletionRequestedAt: string | null;
  deletionScheduledAt: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const isPending = Boolean(deletionRequestedAt && deletionScheduledAt);
  const formattedDate = deletionScheduledAt
    ? new Date(deletionScheduledAt).toLocaleDateString("th-TH", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "";

  async function handleRequestDelete(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setNotice(null);
    if (confirmText.trim() !== CONFIRM_PHRASE) {
      setErrorMsg(`กรุณาพิมพ์คำว่า "${CONFIRM_PHRASE}" ให้ถูกต้อง`);
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/profile/account-deletion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmText: confirmText.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "ไม่สามารถขอลบบัญชีได้");
        return;
      }
      router.push("/?deleted=pending");
      router.refresh();
    } catch {
      setErrorMsg("เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่");
    } finally {
      setBusy(false);
    }
  }

  async function handleCancelDelete() {
    setErrorMsg(null);
    setNotice(null);
    setBusy(true);
    try {
      const res = await fetch("/api/profile/account-deletion", {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "กู้คืนบัญชีไม่สำเร็จ");
        return;
      }
      setNotice("กู้คืนบัญชีเรียบร้อยแล้วครับ — สามารถเปิดขายประกาศที่พักไว้อีกครั้งได้จากหน้าจัดการร้าน");
      router.refresh();
    } catch {
      setErrorMsg("เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่");
    } finally {
      setBusy(false);
    }
  }

  if (isPending) {
    return (
      <section className="card-float border border-amber-300 bg-amber-50/70 p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-[15.5px] sm:text-[16px] font-bold text-amber-950 flex items-start gap-2 leading-snug">
              <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
              <span>บัญชีนี้อยู่ระหว่างพักรอการลบ (30 วัน)</span>
            </h2>
            <p className="text-[13px] sm:text-[13.5px] text-amber-900 leading-relaxed">
              หน้าร้านและประกาศของคุณถูกซ่อนไว้ชั่วคราว ระบบจะลบ/ทำให้ข้อมูลส่วนบุคคลไม่ระบุตัวตนอัตโนมัติในวันที่{" "}
              <strong>{formattedDate}</strong>
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleCancelDelete}
            className="inline-flex h-11 sm:h-10 w-full sm:w-auto shrink-0 items-center justify-center gap-1.5 rounded-full bg-amber-700 px-5 text-[13.5px] font-semibold text-white hover:bg-amber-800 transition cursor-pointer disabled:opacity-60"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RotateCcw className="h-4 w-4" />
            )}
            ยกเลิกการลบ &amp; กู้คืนบัญชี
          </button>
        </div>
        {errorMsg ? (
          <p className="text-[13px] font-medium text-red-700">{errorMsg}</p>
        ) : null}
        {notice ? (
          <p className="text-[13px] font-medium text-sage-dark">{notice}</p>
        ) : null}
      </section>
    );
  }

  return (
    <section className="card-float border border-red-200/80 p-4 sm:p-5 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <h2 className="text-[15.5px] font-bold text-ink flex items-start gap-2 leading-snug">
            <Trash2 className="h-4.5 w-4.5 text-red-600 shrink-0 mt-0.5" />
            <span>ปิดและลบบัญชีผู้ใช้ (PDPA)</span>
          </h2>
          <p className="text-[12.5px] sm:text-[13px] text-[#666662] leading-snug">
            พักบัญชีและซ่อนหน้าร้านไว้ 30 วันก่อนลบ/ทำให้ไม่ระบุตัวตนอัตโนมัติ (กู้คืนได้ก่อนครบกำหนด)
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setOpen((v) => !v);
            setErrorMsg(null);
            setConfirmText("");
          }}
          className="inline-flex h-10 sm:h-9 w-full sm:w-auto shrink-0 items-center justify-center rounded-full border border-red-200 bg-red-50 px-4 text-[13px] font-semibold text-red-700 hover:bg-red-100 transition cursor-pointer"
        >
          {open ? "ยกเลิก" : "ขอลบบัญชี"}
        </button>
      </div>

      {notice ? (
        <div className="rounded-xl bg-sage-soft px-3.5 py-2 text-[13px] font-medium text-sage-dark">
          {notice}
        </div>
      ) : null}

      {open ? (
        <form
          onSubmit={handleRequestDelete}
          className="rounded-xl border border-red-200 bg-red-50/50 p-3.5 sm:p-4 space-y-3"
        >
          <ul className="list-disc pl-5 space-y-1 text-[12.5px] sm:text-[13px] text-[#4B3B3A] leading-relaxed">
            <li>
              <strong>ทันทีที่กดยืนยัน:</strong> หน้าร้านถูกซ่อน ประกาศที่เปิดขายถูกพักไว้ทั้งหมด และระบบออกจากระบบให้ทันที
            </li>
            <li>
              <strong>ภายใน 30 วัน:</strong> หากเปลี่ยนใจสามารถล็อกอินกลับมาแล้วกด <em>“กู้คืนบัญชี”</em> ได้
            </li>
            <li>
              <strong>ครบ 30 วัน:</strong> ระบบลบ/ทำให้ข้อมูลส่วนบุคคลไม่ระบุตัวตน (ชื่อ, เบอร์โทร, LINE ID, ที่อยู่ผู้ส่ง, รูปโปรไฟล์/ปก, อีเมล) และลบรูปประกาศที่ไม่ได้ปิดการขาย
            </li>
            <li>
              <strong>ข้อยกเว้นตามกฎหมาย (PDPA ม.33):</strong> ยังคงเก็บเฉพาะ Log จราจรคอมพิวเตอร์ (≥ 90 วัน), ประวัติชำระเงิน/ภาษี, หลักฐานข้อร้องเรียน และค่า hash ยืนยันตัวตน (กรณีเคยทำ KYC) เพื่อป้องกันการสวมรอยและปฏิบัติตามกฎหมาย
            </li>
          </ul>

          {errorMsg ? (
            <div className="rounded-lg bg-white px-3 py-2 text-[13px] font-medium text-red-700 border border-red-200">
              {errorMsg}
            </div>
          ) : null}

          <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center">
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder={`พิมพ์ "${CONFIRM_PHRASE}" เพื่อยืนยัน`}
              className="h-11 sm:h-10 flex-1 rounded-xl border border-red-200 bg-white px-3.5 text-[16px] sm:text-[14px] text-ink focus:border-red-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy || confirmText.trim() !== CONFIRM_PHRASE}
              className="inline-flex h-11 sm:h-10 w-full sm:w-auto shrink-0 items-center justify-center gap-1.5 rounded-full bg-red-600 px-5 text-[13.5px] font-semibold text-white hover:bg-red-700 transition cursor-pointer disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              ยืนยันพักบัญชี 30 วันก่อนลบ
            </button>
          </div>
        </form>
      ) : null}
    </section>
  );
}
