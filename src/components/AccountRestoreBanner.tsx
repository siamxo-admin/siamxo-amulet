"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertTriangle, Loader2, RotateCcw } from "lucide-react";

export function AccountRestoreBanner({
  deletionScheduledAt,
}: {
  deletionScheduledAt: string | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!deletionScheduledAt) return null;

  const formattedDate = new Date(deletionScheduledAt).toLocaleDateString("th-TH", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  async function handleRestore() {
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/profile/account-deletion", {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "กู้คืนบัญชีไม่สำเร็จ");
        return;
      }
      router.refresh();
    } catch {
      setErrorMsg("เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-3.5 text-[13.5px] text-amber-950">
      <div className="flex items-start gap-2.5 min-w-0">
        <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-bold">
            บัญชีนี้อยู่ระหว่างพักรอการลบ — กำหนดลบถาวรวันที่ {formattedDate}
          </p>
          <p className="text-[12.5px] text-amber-900">
            หน้าร้านถูกซ่อนอยู่ชั่วคราว หากต้องการใช้งานต่อกดกู้คืนได้ทันทีก่อนครบ 30 วัน
          </p>
          {errorMsg ? (
            <p className="text-[12.5px] font-medium text-red-700">{errorMsg}</p>
          ) : null}
        </div>
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={handleRestore}
        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-amber-700 px-4 text-[13px] font-semibold text-white hover:bg-amber-800 transition cursor-pointer disabled:opacity-60"
      >
        {busy ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <RotateCcw className="h-3.5 w-3.5" />
        )}
        กู้คืนบัญชี
      </button>
    </div>
  );
}
