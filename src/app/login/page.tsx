"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, MessageCircle } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

function GoogleIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function LoginFormInner() {
  const router = useRouter();
  const params = useSearchParams();
  const nextParam = params.get("next");
  const safeNext =
    nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
      ? nextParam
      : "/dashboard";
  const [error] = useState<string | null>(params.get("error"));
  const [lineConfigured, setLineConfigured] = useState(true);
  const [googleConfigured, setGoogleConfigured] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (data.user) {
          router.replace(safeNext);
          return;
        }
        setLineConfigured(Boolean(data.lineConfigured));
        setGoogleConfigured(Boolean(data.googleConfigured));
      })
      .catch(() => {});
  }, [router, safeNext]);

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <div className="card-float p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex justify-center">
            <BrandLogo size="sm" />
          </div>
          <h1 className="text-xl font-bold text-ink">เข้าสู่ระบบ / สมัครสมาชิก</h1>
          <p className="text-[13.5px] text-[#666662]">
            จัดการประกาศวัตถุมงคล หน้าร้านส่วนตัว และรหัสสต็อกได้ทันที
          </p>
        </div>

        {error ? (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="space-y-3">
          {/* Primary: LINE Login */}
          <a
            href={`/api/auth/line/login?next=${encodeURIComponent(safeNext)}`}
            className={`inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-full bg-[#06C755] px-5 text-[15px] font-semibold text-white shadow-sm hover:brightness-95 transition ${
              !lineConfigured ? "opacity-60" : ""
            }`}
          >
            <MessageCircle className="h-5 w-5" />
            เข้าสู่ระบบด้วย LINE
          </a>

          {/* Secondary: Google (Gmail) Login */}
          <a
            href={`/api/auth/google/login?next=${encodeURIComponent(safeNext)}`}
            className={`inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-full bg-white px-5 text-[15px] font-semibold text-ink shadow-sm ring-1 ring-black/[0.12] hover:bg-[#F7F7F4] transition ${
              !googleConfigured ? "opacity-60" : ""
            }`}
          >
            <GoogleIcon className="h-5 w-5" />
            เข้าสู่ระบบด้วย Google
          </a>
        </div>

        {!lineConfigured || !googleConfigured ? (
          <p className="text-[11.5px] text-center text-[#787872] leading-relaxed">
            {!googleConfigured ? (
              <span>
                Google Login พร้อมใช้งานหลังตั้งค่า <code>GOOGLE_CLIENT_ID</code> และ{" "}
                <code>GOOGLE_CLIENT_SECRET</code>
              </span>
            ) : null}
            {!lineConfigured ? (
              <span className="block">
                LINE Login พร้อมใช้งานหลังตั้งค่า <code>LINE_CHANNEL_ID</code> และ{" "}
                <code>LINE_CHANNEL_SECRET</code>
              </span>
            ) : null}
          </p>
        ) : null}

        <p className="text-center text-[11.5px] text-[#787872] leading-relaxed pt-1">
          การเข้าสู่ระบบหรือสมัครสมาชิก ถือว่าคุณยอมรับ{" "}
          <Link href="/terms" className="underline hover:text-cerulean">
            เงื่อนไขการใช้งาน
          </Link>{" "}
          และ{" "}
          <Link href="/privacy" className="underline hover:text-cerulean">
            นโยบายความเป็นส่วนตัว
          </Link>
        </p>

        <p className="text-center text-xs text-[#888882]">
          <Link href="/" className="hover:text-[#141413]">
            ← กลับหน้าแรก
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-[#666662]">กำลังโหลด...</div>}>
      <LoginFormInner />
    </Suspense>
  );
}
