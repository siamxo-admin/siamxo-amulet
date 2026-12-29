"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Crown,
  Download,
  Loader2,
  QrCode,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import {
  BIRTH_MATCH_FEATURE_ENABLED,
  getPlanDisplayLabel,
  getSubscriptionAmountThb,
  LAUNCH_PROMO_ENDS_LABEL_TH,
  LAUNCH_PROMO_FREE_LISTINGS,
  PRICING_PLANS,
  type BillingCycle,
  type PaidPlanTier,
  type PlanTier,
} from "@/lib/plans";

interface PaymentSubmission {
  id: string;
  targetPlan: string;
  billingCycle: string;
  amountThb: number;
  status: string;
  adminNote: string | null;
  createdAt: string;
}

interface PricingCheckoutClientProps {
  isLoggedIn: boolean;
  currentTier: PlanTier;
  planExpiresAt: string | null;
  initialSubmissions: PaymentSubmission[];
  headerTitle?: string;
  headerSubtitle?: string;
}

const COMPARISON_ROWS: {
  label: string;
  free: string;
  pro: string;
  premium: string;
  premiumPlus: string;
}[] = [
  {
    label: "จำนวนประกาศที่เปิดขายพร้อมกัน",
    free: `โปรเปิดตัว ${LAUNCH_PROMO_FREE_LISTINGS} องค์ (ปกติ 4)`,
    pro: "สูงสุด 50 องค์",
    premium: "สูงสุด 200 องค์",
    premiumPlus: "สูงสุด 500 องค์",
  },
  ...(BIRTH_MATCH_FEATURE_ENABLED
    ? [
        {
          label: "แนะนำสินค้าตามวันเดือนปีเกิดลูกค้า",
          free: "—",
          pro: "—",
          premium: "รองรับ",
          premiumPlus: "รองรับ · ลำดับก่อน",
        },
      ]
    : []),
  {
    label: "จำนวนรูปถ่ายต่อประกาศ",
    free: "4 รูป (มาตรฐาน)",
    pro: "8 รูป (HD)",
    premium: "12 รูป (HD)",
    premiumPlus: "12 รูป (HD)",
  },
  {
    label: "กล้องส่องพระ (Mouse Hover Zoom)",
    free: "—",
    pro: "รองรับ",
    premium: "รองรับ",
    premiumPlus: "รองรับ",
  },
  {
    label: "ระยะเวลาแสดงประกาศ",
    free: "30 วัน (พักไว้เมื่อครบ)",
    pro: "60 วัน (Toggle เปิดใหม่ได้)",
    premium: "1 ปี (365 วัน)",
    premiumPlus: "1 ปี (365 วัน)",
  },
  {
    label: "จัดชุดโปรโมชัน (Bundle สไตล์ Steam)",
    free: "—",
    pro: "สูงสุด 3 ชุด",
    premium: "ไม่จำกัดชุด",
    premiumPlus: "ไม่จำกัดชุด",
  },
  {
    label: "ปักหมุดแผนที่ Google Maps หน้าร้าน",
    free: "—",
    pro: "แสดงกรอบ + กดนำทาง",
    premium: "แสดงกรอบ + กดนำทาง",
    premiumPlus: "แสดงกรอบ + กดนำทาง",
  },
  {
    label: "โฆษณาหน้าสินค้า & หน้าติดต่อผู้ขาย",
    free: "มีโฆษณา / สปอนเซอร์",
    pro: "ไร้โฆษณา 100%",
    premium: "ไร้โฆษณา + ซ่อนคู่แข่ง",
    premiumPlus: "ไร้โฆษณา + ซ่อนคู่แข่ง",
  },
  {
    label: "ปกหน้าร้าน & ป้ายระดับสมาชิก",
    free: "ปกมาตรฐาน",
    pro: "ปกเอง + ป้าย Pro",
    premium: "ปกเอง + ป้าย Premium",
    premiumPlus: "ปกเอง + ป้าย Premium+",
  },
  {
    label: "ลงหลายองค์พร้อมกัน (Bulk Import)",
    free: "—",
    pro: "—",
    premium: "รองรับ",
    premiumPlus: "รองรับ",
  },
];

function formatThaiDate(iso: string | null): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString("th-TH", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

export function PricingCheckoutClient({
  isLoggedIn,
  currentTier,
  planExpiresAt,
  initialSubmissions,
  headerTitle,
  headerSubtitle,
}: PricingCheckoutClientProps) {
  const [cycle, setCycle] = useState<BillingCycle>("monthly");
  const [checkoutPlan, setCheckoutPlan] = useState<PaidPlanTier | null>(null);
  const [submissions, setSubmissions] = useState<PaymentSubmission[]>(initialSubmissions);

  // PromptPay QR modal state
  const [qrLoading, setQrLoading] = useState(false);
  const [promptPayConfigured, setPromptPayConfigured] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [accountName, setAccountName] = useState("SiamXO");
  const [promptPayDisplay, setPromptPayDisplay] = useState("");
  const [slipFile, setSlipFile] = useState<File | null>(null);
  const [slipPreview, setSlipPreview] = useState<string | null>(null);
  const [transferNote, setTransferNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitDone, setSubmitDone] = useState(false);

  useEffect(() => {
    if (!checkoutPlan) return;
    let active = true;
    setQrLoading(true);
    setSubmitError(null);
    setSubmitDone(false);

    fetch(`/api/payments?plan=${checkoutPlan}&cycle=${cycle}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setPromptPayConfigured(Boolean(data.promptPayConfigured));
        setQrDataUrl(data.qrDataUrl ?? null);
        setAccountName(data.accountName || "SiamXO");
        setPromptPayDisplay(data.promptPayDisplay || "");
        if (Array.isArray(data.submissions)) {
          setSubmissions(data.submissions);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setQrLoading(false);
      });

    return () => {
      active = false;
    };
  }, [checkoutPlan, cycle]);

  function openCheckout(plan: PaidPlanTier) {
    setSlipFile(null);
    if (slipPreview) URL.revokeObjectURL(slipPreview);
    setSlipPreview(null);
    setTransferNote("");
    setSubmitError(null);
    setSubmitDone(false);
    setCheckoutPlan(plan);
  }

  function handleSelectSlip(file: File | null) {
    setSubmitError(null);
    if (slipPreview) URL.revokeObjectURL(slipPreview);
    if (!file) {
      setSlipFile(null);
      setSlipPreview(null);
      return;
    }
    setSlipFile(file);
    setSlipPreview(URL.createObjectURL(file));
  }

  async function handleSubmitSlip(e: React.FormEvent) {
    e.preventDefault();
    if (!checkoutPlan) return;
    if (!slipFile) {
      setSubmitError("กรุณาแนบรูปสลิปการโอนเงินก่อนกดส่งครับ");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const fd = new FormData();
      fd.append("targetPlan", checkoutPlan);
      fd.append("billingCycle", cycle);
      fd.append("transferNote", transferNote.trim());
      fd.append("slip", slipFile);

      const res = await fetch("/api/payments", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || "ส่งสลิปไม่สำเร็จ กรุณาลองใหม่");
        return;
      }
      if (data.submission) {
        setSubmissions((prev) => [data.submission as PaymentSubmission, ...prev]);
      }
      setSubmitDone(true);
    } catch {
      setSubmitError("เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่");
    } finally {
      setSubmitting(false);
    }
  }

  const checkoutAmount = checkoutPlan ? getSubscriptionAmountThb(checkoutPlan, cycle) : 0;

  return (
    <div className="space-y-5">
      {/* Unified Full-Width Header Bar with Title + Billing Cycle Toggle */}
      <div className="card-float px-5 py-4 sm:px-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1 min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-cerulean">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>ค่าคอมมิชชั่น 0% ทุกแพ็กเกจ · ติดต่อซื้อขายตรง</span>
          </div>
          {headerTitle ? (
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink">
              {headerTitle}
            </h1>
          ) : null}
          {headerSubtitle ? (
            <p className="text-[13.5px] sm:text-[14px] text-[#555550]">
              {headerSubtitle}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col items-start lg:items-end gap-1.5 shrink-0">
          <div className="inline-flex items-center rounded-full bg-[#EFEFEA] p-1 shadow-inner">
            <button
              type="button"
              onClick={() => setCycle("monthly")}
              className={`h-9 rounded-full px-4.5 text-[13.5px] font-semibold transition cursor-pointer ${
                cycle === "monthly"
                  ? "bg-white text-ink shadow-sm"
                  : "text-[#555550] hover:text-ink"
              }`}
            >
              รายเดือน
            </button>
            <button
              type="button"
              onClick={() => setCycle("yearly")}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4.5 text-[13.5px] font-semibold transition cursor-pointer ${
                cycle === "yearly"
                  ? "bg-white text-ink shadow-sm"
                  : "text-[#555550] hover:text-ink"
              }`}
            >
              <span>รายปี</span>
              <span className="rounded-full bg-sage-dark px-2 py-0.5 text-[10.5px] font-bold text-white">
                ฟรี 2 เดือน
              </span>
            </button>
          </div>
          <p className="text-[12px] text-[#666662]">
            {cycle === "yearly"
              ? "จ่ายเพียง 10 เดือน ใช้งานได้เต็ม 12 เดือน"
              : "ไม่ผูกมัดต่ออายุอัตโนมัติ · สแกน PromptPay ได้ทันที"}
          </p>
        </div>
      </div>

      {/* 4 Tier Cards: Free / Pro / Premium / Premium+ */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4 xl:items-stretch">
        {/* FREE CARD */}
        <div className="card-float p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="space-y-1">
              <div className="text-[12.5px] font-bold uppercase tracking-wider text-[#787872]">
                Free
              </div>
              <h2 className="text-lg font-bold text-ink">สมาชิกทั่วไป</h2>
              <p className="text-[12.5px] text-[#555550] leading-snug">
                ลองลงขายฟรี · โปรเปิดตัวถึง {LAUNCH_PROMO_ENDS_LABEL_TH}
              </p>
            </div>

            <div className="border-y border-black/[0.06] py-3.5 space-y-0.5">
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold tabular-nums text-ink">฿0</span>
                <span className="text-[13px] text-[#666662]">/ ตลอดไป</span>
              </div>
              <p className="text-[11.5px] text-sage-dark font-medium">
                โปรเปิดตัวสูงสุด {LAUNCH_PROMO_FREE_LISTINGS} องค์ (ปกติ 4)
              </p>
            </div>

            <ul className="space-y-2 text-[13px] text-[#3B3B37]">
              {[
                `เปิดขายได้ ${LAUNCH_PROMO_FREE_LISTINGS} องค์ ถึง ${LAUNCH_PROMO_ENDS_LABEL_TH}`,
                "อัปโหลด 4 รูป/องค์ (ความละเอียดมาตรฐาน)",
                "อายุประกาศ 30 วัน (ครบกำหนดพักไว้ ไม่ลบ)",
                "จัดกรอบ 1:1 + ตัดพื้นหลัง + การ์ดแชร์ QR",
                "AI สแกนเช็กรุ่นเบื้องต้นฟรี",
              ].map((line) => (
                <li key={line} className="flex items-start gap-2">
                  <Check className="h-4 w-4 text-sage-dark shrink-0 mt-0.5" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            {currentTier === "free" && isLoggedIn ? (
              <div className="flex h-10 w-full items-center justify-center rounded-full bg-[#F3F3F0] text-[13px] font-semibold text-[#555550]">
                แพ็กเกจปัจจุบันของคุณ
              </div>
            ) : (
              <Link
                href={isLoggedIn ? "/sell" : "/login?next=/sell"}
                className="inline-flex h-10 w-full items-center justify-center rounded-full bg-[#F3F3F0] text-[13.5px] font-semibold text-ink hover:bg-[#E5E5E0] transition"
              >
                เริ่มลงขายฟรีเลย
              </Link>
            )}
          </div>
        </div>

        {/* PRO CARD */}
        <div className="card-float p-5 sm:p-6 flex flex-col justify-between space-y-5 ring-1 ring-cerulean/25">
          <div className="space-y-4">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12.5px] font-bold uppercase tracking-wider text-cerulean">
                  Pro
                </span>
                {currentTier === "pro" ? (
                  <span className="rounded-full bg-cerulean-soft px-2 py-0.5 text-[10.5px] font-bold text-cerulean">
                    {planExpiresAt ? `ถึง ${formatThaiDate(planExpiresAt)}` : "ใช้งานอยู่"}
                  </span>
                ) : null}
              </div>
              <h2 className="text-lg font-bold text-ink">Pro Shop</h2>
              <p className="text-[12.5px] text-[#555550] leading-snug">
                {PRICING_PLANS.pro.tagline}
              </p>
            </div>

            <div className="border-y border-black/[0.06] py-3.5 space-y-0.5">
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold tabular-nums text-ink">
                  ฿
                  {(cycle === "yearly"
                    ? PRICING_PLANS.pro.yearlyThb
                    : PRICING_PLANS.pro.monthlyThb
                  ).toLocaleString("th-TH")}
                </span>
                <span className="text-[13px] text-[#666662]">
                  {cycle === "yearly" ? "/ ปี" : "/ เดือน"}
                </span>
              </div>
              <p className="text-[11.5px] text-cerulean font-medium">
                {cycle === "yearly"
                  ? "เฉลี่ย ฿166/ด. (ประหยัด ฿398)"
                  : "รายปี ฿1,990 (ฟรี 2 เดือน)"}
              </p>
            </div>

            <ul className="space-y-2 text-[13px] text-[#3B3B37]">
              {[
                "เปิดขายพร้อมกันสูงสุด 50 องค์",
                "8 รูป/องค์ ความละเอียด HD",
                "กล้องส่องพระ (Mouse Hover Zoom)",
                "อายุประกาศ 60 วัน + Toggle เปิดใหม่ได้",
                "จัดชุดโปรโมชัน (Bundle) สูงสุด 3 ชุด",
                "ปักหมุดแผนที่ Google Maps หน้าร้าน",
                "ไร้โฆษณา 100% + ปกหน้าร้านเอง",
              ].map((line) => (
                <li key={line} className="flex items-start gap-2">
                  <Check className="h-4 w-4 text-cerulean shrink-0 mt-0.5" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            {isLoggedIn ? (
              <button
                type="button"
                onClick={() => openCheckout("pro")}
                className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-cerulean text-[13.5px] font-semibold text-white hover:bg-cerulean-dark transition cursor-pointer"
              >
                <QrCode className="h-4 w-4" />
                {currentTier === "pro" ? "ต่ออายุ Pro" : "สมัคร Pro"}
              </button>
            ) : (
              <Link
                href="/login?next=/pricing"
                className="inline-flex h-10 w-full items-center justify-center rounded-full bg-cerulean text-[13.5px] font-semibold text-white hover:bg-cerulean-dark transition"
              >
                เข้าสู่ระบบเพื่อสมัคร Pro
              </Link>
            )}
          </div>
        </div>

        {/* PREMIUM CARD (Highlighted Best Value) */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#1A262E] via-[#1B2B34] to-[#131E24] p-5 sm:p-6 text-white shadow-[0_14px_38px_rgba(16,32,40,0.22)] ring-2 ring-amber-400/75 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1 text-[12.5px] font-bold uppercase tracking-wider text-amber-300">
                  <Crown className="h-3.5 w-3.5" />
                  Premium
                </span>
                {currentTier === "premium" ? (
                  <span className="rounded-full bg-sage-soft px-2 py-0.5 text-[10.5px] font-bold text-sage-dark">
                    {planExpiresAt ? `ถึง ${formatThaiDate(planExpiresAt)}` : "ใช้งานอยู่"}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-400 px-2 py-0.5 text-[10.5px] font-extrabold text-[#1A1A18]">
                    <Sparkles className="h-2.5 w-2.5" />
                    คุ้มสุด
                  </span>
                )}
              </div>
              <h2 className="text-lg font-bold text-white">Premium Shop</h2>
              <p className="text-[12.5px] text-[#C2D4DD] leading-snug">
                {PRICING_PLANS.premium.tagline}
              </p>
            </div>

            <div className="border-y border-white/15 py-3.5 space-y-0.5">
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold tabular-nums text-white">
                  ฿
                  {(cycle === "yearly"
                    ? PRICING_PLANS.premium.yearlyThb
                    : PRICING_PLANS.premium.monthlyThb
                  ).toLocaleString("th-TH")}
                </span>
                <span className="text-[13px] text-white/70">
                  {cycle === "yearly" ? "/ ปี" : "/ เดือน"}
                </span>
              </div>
              <p className="text-[11.5px] text-amber-300 font-medium">
                {cycle === "yearly"
                  ? "เฉลี่ย ฿249/ด. (ประหยัด ฿598)"
                  : "รายปี ฿2,990 (ฟรี 2 เดือน)"}
              </p>
            </div>

            <ul className="space-y-2 text-[13px] text-white/90">
              {[
                "เปิดขายพร้อมกันสูงสุด 200 องค์",
                ...(BIRTH_MATCH_FEATURE_ENABLED
                  ? ["แนะนำสินค้าจากระบบวันเดือนปีเกิด"]
                  : []),
                "12 รูป/องค์ HD + กล้องส่องพระ Hover Zoom",
                "อายุประกาศ 1 ปี (365 วัน) + Toggle เปิดใหม่",
                "จัดชุด Bundle ไม่จำกัด + Google Maps",
                "ไร้โฆษณา + ซ่อนสินค้าคู่แข่งในหน้าพระ",
                "Bulk Import ลงหลายองค์ + ป้าย Premium",
              ].map((line) => (
                <li key={line} className="flex items-start gap-2">
                  <Check className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            {isLoggedIn ? (
              <button
                type="button"
                onClick={() => openCheckout("premium")}
                className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-amber-400 text-[13.5px] font-extrabold text-[#1A1A18] hover:bg-amber-300 transition cursor-pointer shadow-md"
              >
                <QrCode className="h-4 w-4" />
                {currentTier === "premium" ? "ต่ออายุ Premium" : "สมัคร Premium"}
              </button>
            ) : (
              <Link
                href="/login?next=/pricing"
                className="inline-flex h-10 w-full items-center justify-center rounded-full bg-amber-400 text-[13.5px] font-extrabold text-[#1A1A18] hover:bg-amber-300 transition"
              >
                เข้าสู่ระบบเพื่อสมัคร Premium
              </Link>
            )}
          </div>
        </div>

        {/* PREMIUM+ CARD */}
        <div className="card-float p-5 sm:p-6 flex flex-col justify-between space-y-5 ring-1 ring-amber-500/35 bg-gradient-to-b from-[#FFFBF2] to-white">
          <div className="space-y-4">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[12.5px] font-bold uppercase tracking-wider text-amber-800">
                  <Crown className="h-3.5 w-3.5 text-amber-600" />
                  Premium+
                </span>
                {currentTier === "premium_plus" ? (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10.5px] font-bold text-amber-900">
                    {planExpiresAt ? `ถึง ${formatThaiDate(planExpiresAt)}` : "ใช้งานอยู่"}
                  </span>
                ) : null}
              </div>
              <h2 className="text-lg font-bold text-ink">Premium+ ร้านใหญ่</h2>
              <p className="text-[12.5px] text-[#555550] leading-snug">
                {PRICING_PLANS.premium_plus.tagline}
              </p>
            </div>

            <div className="border-y border-black/[0.06] py-3.5 space-y-0.5">
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold tabular-nums text-ink">
                  ฿
                  {(cycle === "yearly"
                    ? PRICING_PLANS.premium_plus.yearlyThb
                    : PRICING_PLANS.premium_plus.monthlyThb
                  ).toLocaleString("th-TH")}
                </span>
                <span className="text-[13px] text-[#666662]">
                  {cycle === "yearly" ? "/ ปี" : "/ เดือน"}
                </span>
              </div>
              <p className="text-[11.5px] text-amber-800 font-medium">
                {cycle === "yearly"
                  ? "เฉลี่ย ฿416/ด. (ประหยัด ฿998)"
                  : "รายปี ฿4,990 (ฟรี 2 เดือน)"}
              </p>
            </div>

            <ul className="space-y-2 text-[13px] text-[#3B3B37]">
              {[
                "เปิดขายพร้อมกันสูงสุด 500 องค์",
                ...(BIRTH_MATCH_FEATURE_ENABLED
                  ? ["แนะนำก่อนจากระบบวันเดือนปีเกิด"]
                  : []),
                "ทุกสิทธิ์ในแพ็กเกจ Premium ครบทั้งหมด",
                "12 รูป/องค์ HD + กล้องส่องพระ Hover Zoom",
                "อายุประกาศ 1 ปี (365 วัน) + Bundle ไม่จำกัด",
                "Google Maps + ไร้โฆษณา + ซ่อนคู่แข่ง",
                "ดันลำดับมองเห็นสูงสุด + ป้าย Premium+",
              ].map((line) => (
                <li key={line} className="flex items-start gap-2">
                  <Check className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            {isLoggedIn ? (
              <button
                type="button"
                onClick={() => openCheckout("premium_plus")}
                className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-amber-600 text-[13.5px] font-bold text-white hover:bg-amber-700 transition cursor-pointer"
              >
                <QrCode className="h-4 w-4" />
                {currentTier === "premium_plus" ? "ต่ออายุ Premium+" : "สมัคร Premium+"}
              </button>
            ) : (
              <Link
                href="/login?next=/pricing"
                className="inline-flex h-10 w-full items-center justify-center rounded-full bg-amber-600 text-[13.5px] font-bold text-white hover:bg-amber-700 transition"
              >
                เข้าสู่ระบบเพื่อสมัคร Premium+
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Clear Policy Footnotes */}
      <div className="card-float px-5 py-3.5 text-[12.5px] text-[#454541] leading-relaxed">
        <p>
          • <strong>เงื่อนไขโปรเปิดตัว Free Tier:</strong> เปิดขายได้สูงสุด{" "}
          <strong>{LAUNCH_PROMO_FREE_LISTINGS} องค์</strong> ถึงวันที่{" "}
          <strong>{LAUNCH_PROMO_ENDS_LABEL_TH}</strong> (หลังจบโปรกลับสู่เกณฑ์ปกติ 4 องค์)
          โดยระบบ<strong>ไม่ลบรูปภาพหรือข้อมูลทิ้ง</strong> — เพียงพักประกาศส่วนเกินไว้ให้เลือกเปิดขายต่อหรืออัปเกรดได้ทุกเมื่อ
        </p>
      </div>

      {/* Recent Payment Submissions Status (for logged-in user) */}
      {isLoggedIn && submissions.length > 0 ? (
        <section className="card-float p-5 sm:p-6 space-y-3">
          <h3 className="text-[16px] font-bold text-ink flex items-center gap-2">
            <Clock className="h-4.5 w-4.5 text-cerulean" />
            ประวัติการแจ้งโอนเงินของคุณ
          </h3>
          <div className="divide-y divide-black/[0.06]">
            {submissions.map((s) => (
              <div
                key={s.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3 text-[13.5px]"
              >
                <div>
                  <span className="font-bold text-ink">
                    {getPlanDisplayLabel(s.targetPlan)} (
                    {s.billingCycle === "yearly" ? "รายปี" : "รายเดือน"})
                  </span>{" "}
                  ·{" "}
                  <span className="font-semibold tabular-nums text-brand">
                    ฿{s.amountThb.toLocaleString("th-TH")}
                  </span>
                  <div className="text-[12px] text-[#787872]">
                    แจ้งเมื่อ {formatThaiDate(s.createdAt)}
                    {s.adminNote ? ` · ${s.adminNote}` : ""}
                  </div>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-[11.5px] font-bold ${
                    s.status === "approved"
                      ? "bg-sage-soft text-sage-dark"
                      : s.status === "rejected"
                      ? "bg-red-50 text-red-700"
                      : "bg-amber-50 text-amber-800"
                  }`}
                >
                  {s.status === "approved"
                    ? "อนุมัติแล้ว"
                    : s.status === "rejected"
                    ? "ไม่ผ่านการตรวจ"
                    : "รอตรวจสอบสลิป"}
                </span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Full Comparison Table */}
      <section className="card-float overflow-hidden">
        <div className="px-5 py-4 sm:px-6 border-b border-black/[0.06]">
          <h2 className="text-[18px] font-bold text-ink">เปรียบเทียบสิทธิประโยชน์ทั้งหมด</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[13.5px]">
            <thead>
              <tr className="bg-[#F7F7F4] text-[#555550] border-b border-black/[0.06]">
                <th className="px-5 py-3.5 font-semibold">ฟีเจอร์ / สิทธิ์</th>
                <th className="px-3.5 py-3.5 font-semibold text-center">Free (฿0)</th>
                <th className="px-3.5 py-3.5 font-semibold text-center text-cerulean">
                  Pro (฿199/ด.)
                </th>
                <th className="px-3.5 py-3.5 font-bold text-center text-amber-900 bg-amber-50/70">
                  Premium (฿299/ด.)
                </th>
                <th className="px-3.5 py-3.5 font-bold text-center text-amber-800">
                  Premium+ (฿499/ด.)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05]">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.label} className="hover:bg-[#FAF9F7]">
                  <td className="px-5 py-3 font-medium text-ink">{row.label}</td>
                  <td className="px-3.5 py-3 text-center text-[#666662]">{row.free}</td>
                  <td className="px-3.5 py-3 text-center font-medium text-ink">{row.pro}</td>
                  <td className="px-3.5 py-3 text-center font-semibold text-ink bg-amber-50/35">
                    {row.premium}
                  </td>
                  <td className="px-3.5 py-3 text-center font-semibold text-ink">
                    {row.premiumPlus}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* PromptPay QR + Slip Upload Checkout Modal */}
      {checkoutPlan ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="ชำระเงินแพ็กเกจด้วย PromptPay QR"
          onClick={() => setCheckoutPlan(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white p-5 sm:p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-ink flex items-center gap-2">
                  <QrCode className="h-5 w-5 text-cerulean" />
                  สมัครแพ็กเกจ {getPlanDisplayLabel(checkoutPlan)} (
                  {cycle === "yearly" ? "รายปี" : "รายเดือน"})
                </h2>
                <p className="text-[13px] text-[#555550] mt-0.5">
                  ยอดชำระ{" "}
                  <strong className="text-brand tabular-nums">
                    ฿{checkoutAmount.toLocaleString("th-TH")}.00
                  </strong>{" "}
                  · สแกน QR แล้วแนบสลิปด้านล่างได้เลย
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutPlan(null)}
                aria-label="ปิด"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F3F0] text-[#555550] hover:bg-[#E5E5E0] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {submitDone ? (
              <div className="rounded-2xl bg-sage-soft p-5 text-center space-y-3">
                <CheckCircle2 className="mx-auto h-10 w-10 text-sage-dark" />
                <div className="space-y-1">
                  <h3 className="text-[16px] font-bold text-ink">ส่งสลิปเรียบร้อยแล้วครับ!</h3>
                  <p className="text-[13px] text-[#4B4B47] leading-relaxed">
                    ทีมงานจะตรวจสอบยอดโอนและเปิดสิทธิ์แพ็กเกจ{" "}
                    <strong>{getPlanDisplayLabel(checkoutPlan)}</strong>{" "}
                    ให้คุณโดยเร็วที่สุด (ปกติภายใน 15–30 นาที)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCheckoutPlan(null)}
                  className="inline-flex h-10 items-center justify-center rounded-full bg-sage-dark px-6 text-[13.5px] font-semibold text-white hover:opacity-95 cursor-pointer"
                >
                  ตกลง
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitSlip} className="space-y-4">
                <div className="rounded-2xl border border-[#DCE6EC] bg-[#F7FAFC] p-4 text-center space-y-3">
                  <div className="text-[12.5px] font-bold text-cerulean">
                    1. สแกน QR PromptPay เพื่อโอนยอด ฿{checkoutAmount.toLocaleString("th-TH")}.00
                  </div>

                  {qrLoading ? (
                    <div className="py-10 flex items-center justify-center">
                      <Loader2 className="h-6 w-6 animate-spin text-cerulean" />
                    </div>
                  ) : promptPayConfigured && qrDataUrl ? (
                    <>
                      <div className="mx-auto inline-block rounded-2xl bg-white p-3 shadow-sm ring-1 ring-black/[0.06]">
                        <img
                          src={qrDataUrl}
                          alt="PromptPay QR Code"
                          className="h-52 w-52 object-contain"
                        />
                      </div>
                      <div className="space-y-0.5 text-[13px]">
                        <div className="font-bold text-ink">ชื่อบัญชี: {accountName}</div>
                        <div className="text-[#555550] tabular-nums">
                          พร้อมเพย์: {promptPayDisplay}
                        </div>
                      </div>
                      <a
                        href={qrDataUrl}
                        download={`siamxo-${checkoutPlan}-${cycle}-${checkoutAmount}thb.png`}
                        className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-3.5 text-[12px] font-semibold text-cerulean ring-1 ring-cerulean/25 hover:bg-cerulean-soft transition"
                      >
                        <Download className="h-3.5 w-3.5" />
                        บันทึกรูป QR ไว้สแกนในแอปธนาคาร
                      </a>
                    </>
                  ) : (
                    <div className="rounded-xl bg-amber-50 p-3.5 text-[12.5px] text-amber-950 leading-relaxed">
                      ระบบรับชำระเงิน PromptPay อยู่ระหว่างเตรียมเปิดใช้งาน — กรุณาตั้งค่าบัญชีรับโอนให้เรียบร้อย หรือสอบถามทีมงานที่ LINE @siamxo
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="block text-[13px] font-bold text-ink">
                    2. แนบรูปสลิปการโอนเงิน *
                  </label>
                  <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-cerulean/45 bg-[#F7FAFC] p-4 text-center cursor-pointer hover:border-cerulean transition">
                    {slipPreview ? (
                      <div className="space-y-2">
                        <img
                          src={slipPreview}
                          alt="ตัวอย่างสลิป"
                          className="mx-auto max-h-48 rounded-xl object-contain shadow-xs"
                        />
                        <span className="inline-block text-[12px] font-semibold text-cerulean">
                          คลิกเพื่อเปลี่ยนรูปสลิป
                        </span>
                      </div>
                    ) : (
                      <>
                        <Upload className="h-6 w-6 text-cerulean" />
                        <span className="text-[13.5px] font-semibold text-ink">
                          เลือกรูปสลิปโอนเงิน (JPG, PNG)
                        </span>
                        <span className="text-[11.5px] text-[#666662]">
                          สลิปจะถูกเก็บเป็นความลับสำหรับตรวจสอบยอดเงินเท่านั้น
                        </span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => handleSelectSlip(e.target.files?.[0] ?? null)}
                    />
                  </label>
                </div>

                <div>
                  <label className="mb-1 block text-[12.5px] font-semibold text-[#555550]">
                    หมายเหตุ / เวลาโอน (ไม่บังคับ)
                  </label>
                  <input
                    type="text"
                    maxLength={240}
                    value={transferNote}
                    onChange={(e) => setTransferNote(e.target.value)}
                    placeholder="เช่น โอนจากกสิกรไทย เวลา 14:25 น."
                    className="h-10 w-full rounded-xl bg-[#F5F5F3] px-3.5 text-[13.5px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
                  />
                </div>

                {submitError ? (
                  <div className="flex items-start gap-2 rounded-xl bg-red-50 px-3.5 py-2.5 text-[12.5px] font-medium text-red-700">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{submitError}</span>
                  </div>
                ) : null}

                <div className="flex items-center gap-2 rounded-xl bg-[#F7F7F5] px-3 py-2 text-[11.5px] text-[#666662]">
                  <ShieldCheck className="h-4 w-4 text-cerulean shrink-0" />
                  <span>ไม่มีการหักเงินอัตโนมัติ เมื่อครบกำหนดคุณสามารถเลือกต่ออายุได้เอง</span>
                </div>

                <button
                  type="submit"
                  disabled={submitting || !slipFile}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-brand text-[14.5px] font-semibold text-white hover:bg-brand-dark transition disabled:opacity-45 cursor-pointer"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  ยืนยันการส่งสลิปโอนเงิน
                </button>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
