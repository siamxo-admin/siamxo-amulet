"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Loader2, MessageCircle } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

function LoginFormInner() {
  const router = useRouter();
  const params = useSearchParams();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const nextParam = params.get("next");
  const safeNext =
    nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
      ? nextParam
      : "/dashboard";
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(params.get("error"));
  const [lineConfigured, setLineConfigured] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (data.user) {
          router.replace(safeNext);
          return;
        }
        setLineConfigured(Boolean(data.lineConfigured));
      })
      .catch(() => {});
  }, [router, safeNext]);

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, email, password, displayName }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "ดำเนินการไม่สำเร็จ");
        return;
      }
      router.push(safeNext);
      router.refresh();
    } catch {
      setError("เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาลองใหม่");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:py-14">
      <div className="card-float p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex justify-center">
            <BrandLogo size="sm" />
          </div>
          <h1 className="text-xl font-bold text-ink">
            {mode === "login" ? "เข้าสู่ระบบสมาชิก" : "สมัครสมาชิก SiamXO ฟรี"}
          </h1>
          <p className="text-[13px] text-[#666662]">
            จัดการประกาศพระเครื่อง หน้าร้านส่วนตัว รหัสสต็อก และติดตามข่าวสารผ่าน LINE OA
          </p>
        </div>

        {/* Primary CTA for Thai amulet users: LINE Login (+ linked LINE OA add-friend prompt) */}
        <div className="space-y-2">
          <a
            href={`/api/auth/line/login?next=${encodeURIComponent(safeNext)}`}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#06C755] px-4 text-sm font-semibold text-white shadow-sm hover:brightness-95 transition"
          >
            <MessageCircle className="h-4 w-4" />
            เข้าสู่ระบบด้วย LINE
          </a>
          {!lineConfigured ? (
            <p className="text-[11.5px] text-center text-[#787872] leading-relaxed">
              พร้อมใช้งานทันทีหลังใส่ <code>LINE_CHANNEL_ID</code> และ{" "}
              <code>LINE_CHANNEL_SECRET</code> ใน Environment Variables
            </p>
          ) : null}
        </div>

        <div className="relative flex items-center">
          <div className="flex-1 border-t border-[#E5E5E0]" />
          <span className="px-3 text-xs text-[#888882]">หรือใช้อีเมล</span>
          <div className="flex-1 border-t border-[#E5E5E0]" />
        </div>

        {/* Email / Password Auth (live immediately via Supabase Auth!) */}
        <div className="grid grid-cols-2 rounded-lg border border-[#E5E5E0] bg-[#F7F7F5] p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`rounded-md py-1.5 transition cursor-pointer ${
              mode === "login" ? "bg-white text-[#141413] shadow-2xs" : "text-[#666662]"
            }`}
          >
            เข้าสู่ระบบ
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setError(null);
            }}
            className={`rounded-md py-1.5 transition cursor-pointer ${
              mode === "signup" ? "bg-white text-[#141413] shadow-2xs" : "text-[#666662]"
            }`}
          >
            สมัครสมาชิกใหม่
          </button>
        </div>

        {error ? (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        ) : null}

        <form onSubmit={handleEmailSubmit} className="space-y-3.5">
          {mode === "signup" ? (
            <div>
              <label className="mb-1 block text-xs font-medium text-[#444440]">
                ชื่อที่แสดง / ชื่อร้าน
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="เช่น ร้านพระสวยนครปฐม"
                className="h-10 w-full rounded-lg border border-[#DCDCD6] px-3 text-sm focus:border-[#141413] focus:outline-none"
              />
            </div>
          ) : null}

          <div>
            <label className="mb-1 block text-xs font-medium text-[#444440]">อีเมล</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="h-10 w-full rounded-lg border border-[#DCDCD6] px-3 text-sm focus:border-[#141413] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#444440]">
              รหัสผ่าน (อย่างน้อย 6 ตัวอักษร)
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="h-10 w-full rounded-lg border border-[#DCDCD6] px-3 text-sm focus:border-[#141413] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#141413] text-sm font-semibold text-white hover:bg-[#2C2C2A] transition cursor-pointer disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {mode === "login" ? "เข้าสู่ระบบ" : "สร้างบัญชีฟรี"}
          </button>
        </form>

        <p className="text-center text-[11.5px] text-[#787872] leading-relaxed">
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
