"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Link2,
  Loader2,
  MessageCircle,
  Unlink2,
} from "lucide-react";

interface LinkedAccountsCardProps {
  lineConnected: boolean;
  googleConnected: boolean;
  googleEmail: string | null;
  lineConfigured: boolean;
  googleConfigured: boolean;
  linkedNotice?: string | null;
  linkError?: string | null;
}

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

export function LinkedAccountsCard({
  lineConnected,
  googleConnected,
  googleEmail,
  lineConfigured,
  googleConfigured,
  linkedNotice,
  linkError,
}: LinkedAccountsCardProps) {
  const router = useRouter();
  const [unlinking, setUnlinking] = useState<"line" | "google" | null>(null);
  const [error, setError] = useState<string | null>(linkError || null);
  const [success, setSuccess] = useState<string | null>(
    linkedNotice === "google"
      ? "เชื่อมบัญชี Google เรียบร้อยแล้ว — ครั้งหน้าเข้าด้วย Google ก็เข้าร้านเดิมได้ทันที"
      : linkedNotice === "line"
        ? "เชื่อมบัญชี LINE เรียบร้อยแล้ว — ครั้งหน้าเข้าด้วย LINE ก็เข้าร้านเดิมได้ทันที"
        : null
  );

  const canUnlink = lineConnected && googleConnected;

  async function handleUnlink(provider: "line" | "google") {
    if (!canUnlink) return;
    setUnlinking(provider);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch("/api/auth/unlink", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "ยกเลิกการเชื่อมต่อไม่สำเร็จ");
        return;
      }
      setSuccess(
        provider === "google"
          ? "ยกเลิกการเชื่อมบัญชี Google แล้ว"
          : "ยกเลิกการเชื่อมบัญชี LINE แล้ว"
      );
      router.refresh();
    } catch {
      setError("เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่");
    } finally {
      setUnlinking(null);
    }
  }

  return (
    <section className="card-float p-4 sm:p-7 space-y-4 sm:space-y-5">
      <div className="border-b border-black/[0.06] pb-3.5 sm:pb-4">
        <h2 className="flex items-start gap-2 text-[16.5px] sm:text-[18px] font-bold text-ink leading-snug">
          <Link2 className="h-5 w-5 text-cerulean shrink-0 mt-0.5" />
          <span>บัญชีที่เชื่อมสำหรับเข้าสู่ระบบ</span>
        </h2>
        <p className="mt-1 text-[12.5px] sm:text-[13.5px] text-[#555550] leading-snug">
          เชื่อมทั้ง LINE และ Google ไว้กับร้านเดียวกัน เพื่อเข้าสู่ระบบด้วยช่องทางไหนก็ได้
        </p>
      </div>

      {success ? (
        <div className="flex items-start sm:items-center gap-2 rounded-xl bg-sage-soft px-3.5 py-2.5 sm:px-4 sm:py-3 text-[13px] sm:text-[13.5px] font-medium text-sage-dark leading-snug">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 sm:mt-0" />
          <span>{success}</span>
        </div>
      ) : null}

      {error ? (
        <div className="flex items-start sm:items-center gap-2 rounded-xl bg-red-50 px-3.5 py-2.5 sm:px-4 sm:py-3 text-[13px] sm:text-[13.5px] font-medium text-red-700 leading-snug">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 sm:mt-0" />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="divide-y divide-black/[0.06] rounded-2xl bg-[#F7F7F4] px-3.5 sm:px-5">
        {/* LINE Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 sm:py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#06C755] text-white">
              <MessageCircle className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="text-[14.5px] font-bold text-ink">LINE</span>
                {lineConnected ? (
                  <span className="rounded-full bg-sage-soft px-2.5 py-0.5 text-[11px] sm:text-[11.5px] font-semibold text-sage-dark">
                    เชื่อมต่อแล้ว
                  </span>
                ) : (
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] sm:text-[11.5px] font-medium text-[#787872]">
                    ยังไม่เชื่อมต่อ
                  </span>
                )}
                {lineConnected && !canUnlink ? (
                  <span className="sm:hidden rounded-full bg-white px-2 py-0.5 text-[10.5px] font-medium text-[#787872]">
                    ช่องทางหลัก
                  </span>
                ) : null}
              </div>
              <p className="text-[12px] sm:text-[12.5px] text-[#666662] leading-snug mt-0.5">
                {lineConnected ? "ใช้บัญชี LINE เข้าร้านนี้ได้ทันที" : "เชื่อมเพื่อเข้าสู่ระบบด้วย LINE"}
              </p>
            </div>
          </div>

          {lineConnected ? (
            canUnlink ? (
              <button
                type="button"
                disabled={unlinking !== null}
                onClick={() => handleUnlink("line")}
                className="inline-flex h-10 sm:h-9 w-full sm:w-auto items-center justify-center gap-1.5 rounded-full bg-white px-3.5 text-[12.5px] font-semibold text-[#555550] ring-1 ring-black/[0.08] hover:bg-red-50 hover:text-red-700 hover:ring-red-200 transition cursor-pointer disabled:opacity-60"
              >
                {unlinking === "line" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Unlink2 className="h-3.5 w-3.5" />
                )}
                ยกเลิก
              </button>
            ) : (
              <span className="hidden sm:inline text-[12px] text-[#888882] shrink-0">ช่องทางหลัก</span>
            )
          ) : (
            <a
              href="/api/auth/line/login?intent=link&next=/dashboard/settings"
              className={`inline-flex h-10 sm:h-9 w-full sm:w-auto shrink-0 items-center justify-center gap-1.5 rounded-full px-4 text-[13px] font-semibold text-white transition ${
                lineConfigured
                  ? "bg-[#06C755] hover:brightness-95"
                  : "bg-[#B5B5AE] pointer-events-none"
              }`}
            >
              เชื่อมบัญชี LINE
            </a>
          )}
        </div>

        {/* Google Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 sm:py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white ring-1 ring-black/[0.08]">
              <GoogleIcon className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="text-[14.5px] font-bold text-ink">Google (Gmail)</span>
                {googleConnected ? (
                  <span className="rounded-full bg-sage-soft px-2.5 py-0.5 text-[11px] sm:text-[11.5px] font-semibold text-sage-dark">
                    เชื่อมต่อแล้ว
                  </span>
                ) : (
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] sm:text-[11.5px] font-medium text-[#787872]">
                    ยังไม่เชื่อมต่อ
                  </span>
                )}
                {googleConnected && !canUnlink ? (
                  <span className="sm:hidden rounded-full bg-white px-2 py-0.5 text-[10.5px] font-medium text-[#787872]">
                    ช่องทางหลัก
                  </span>
                ) : null}
              </div>
              <p className="text-[12px] sm:text-[12.5px] text-[#666662] leading-snug mt-0.5 break-all sm:break-normal sm:truncate">
                {googleConnected
                  ? googleEmail || "ใช้บัญชี Google เข้าร้านนี้ได้ทันที"
                  : googleConfigured
                    ? "เชื่อมเพื่อเข้าสู่ระบบด้วย Gmail"
                    : "ยังไม่เปิดใช้งาน Google Login ในระบบ"}
              </p>
            </div>
          </div>

          {googleConnected ? (
            canUnlink ? (
              <button
                type="button"
                disabled={unlinking !== null}
                onClick={() => handleUnlink("google")}
                className="inline-flex h-10 sm:h-9 w-full sm:w-auto items-center justify-center gap-1.5 rounded-full bg-white px-3.5 text-[12.5px] font-semibold text-[#555550] ring-1 ring-black/[0.08] hover:bg-red-50 hover:text-red-700 hover:ring-red-200 transition cursor-pointer disabled:opacity-60"
              >
                {unlinking === "google" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Unlink2 className="h-3.5 w-3.5" />
                )}
                ยกเลิก
              </button>
            ) : (
              <span className="hidden sm:inline text-[12px] text-[#888882] shrink-0">ช่องทางหลัก</span>
            )
          ) : (
            <a
              href="/api/auth/google/login?intent=link&next=/dashboard/settings"
              className={`inline-flex h-10 sm:h-9 w-full sm:w-auto shrink-0 items-center justify-center gap-1.5 rounded-full px-4 text-[13px] font-semibold transition ${
                googleConfigured
                  ? "bg-white text-ink ring-1 ring-black/[0.12] hover:bg-black/[0.03]"
                  : "bg-[#E5E5E0] text-[#888882] pointer-events-none"
              }`}
            >
              <GoogleIcon className="h-3.5 w-3.5" />
              เชื่อมบัญชี Google
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
