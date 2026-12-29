"use client";

import { useEffect } from "react";
import Link from "next/link";
import * as Sentry from "@sentry/nextjs";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-[680px] px-4 py-16 sm:py-24">
      <div className="card-float p-8 sm:p-10 text-center space-y-5">
        <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
          <AlertTriangle className="h-7 w-7" />
        </div>

        <div className="space-y-2">
          <p className="text-[12.5px] font-bold tracking-wider uppercase text-amber-700">
            เกิดข้อผิดพลาดชั่วคราว
          </p>
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-ink">
            ไม่สามารถโหลดหน้านี้ได้ในขณะนี้
          </h1>
          <p className="text-[14.5px] text-[#666662] leading-relaxed">
            ทีมงานได้รับรายงานข้อผิดพลาดนี้แล้ว กรุณาลองโหลดใหม่อีกครั้ง
            หรือกลับไปหน้าแรกเพื่อใช้งานต่อครับ
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-brand px-5 text-[14px] font-semibold text-white shadow-xs hover:bg-brand-hover transition cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>ลองใหม่อีกครั้ง</span>
          </button>
          <Link
            href="/"
            className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-5 text-[14px] font-semibold text-ink ring-1 ring-black/10 hover:bg-[#F5F5F2] transition"
          >
            <Home className="h-4 w-4" />
            <span>กลับหน้าแรก</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
