"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Camera,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  Lock,
  ShieldCheck,
  X,
} from "lucide-react";
import { LiveCameraCaptureModal } from "@/components/LiveCameraCaptureModal";

interface KycStatusData {
  kycStatus: "unverified" | "pending" | "verified" | "rejected";
  verifiedAt: string | null;
  verifiedLegalName: string | null;
  idLast4: string | null;
  bankName: string | null;
  latestSubmission: {
    id: string;
    status: string;
    legal_name: string;
    id_last4: string;
    bank_name: string | null;
    admin_note: string | null;
    created_at: string;
    reviewed_at: string | null;
  } | null;
}

const THAI_BANKS = [
  "",
  "ธนาคารกสิกรไทย (KBANK)",
  "ธนาคารไทยพาณิชย์ (SCB)",
  "ธนาคารกรุงเทพ (BBL)",
  "ธนาคารกรุงไทย (KTB)",
  "ธนาคารกรุงศรีอยุธยา (BAY)",
  "ธนาคารทหารไทยธนชาต (ttb)",
  "ธนาคารออมสิน (GSB)",
  "พร้อมเพย์ (PromptPay)",
  "อื่นๆ",
];

export default function DashboardKycPage() {
  const [statusData, setStatusData] = useState<KycStatusData | null>(null);
  const [loading, setLoading] = useState(true);
  const [shopName, setShopName] = useState("");

  const [legalName, setLegalName] = useState("");
  const [idCardNumber, setIdCardNumber] = useState("");
  const [bankName, setBankName] = useState("");
  const [selfieFile, setSelfieFile] = useState<File | null>(null);
  const [selfiePreview, setSelfiePreview] = useState<string | null>(null);
  const [idCardFile, setIdCardFile] = useState<File | null>(null);
  const [idCardPreview, setIdCardPreview] = useState<string | null>(null);
  const [activeCamera, setActiveCamera] = useState<"selfie" | "idCard" | null>(null);
  const [consent, setConsent] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justSubmitted, setJustSubmitted] = useState(false);

  const todayLabel = new Date().toLocaleDateString("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  useEffect(() => {
    Promise.all([
      fetch("/api/kyc").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/auth/me").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([kyc, me]) => {
        if (kyc) setStatusData(kyc);
        if (me?.user?.displayName) setShopName(me.user.displayName);
      })
      .finally(() => setLoading(false));
  }, []);

  function pickFile(kind: "selfie" | "idCard", file: File | null) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    if (kind === "selfie") {
      if (selfiePreview) URL.revokeObjectURL(selfiePreview);
      setSelfieFile(file);
      setSelfiePreview(url);
    } else {
      if (idCardPreview) URL.revokeObjectURL(idCardPreview);
      setIdCardFile(file);
      setIdCardPreview(url);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!selfieFile || !idCardFile) {
      setError("กรุณาแนบทั้งรูป Selfie ถือป้ายกระดาษ และรูปหน้าบัตรประชาชน");
      return;
    }
    if (!consent) {
      setError("กรุณาติ๊กยินยอมตามนโยบาย PDPA ก่อนส่งคำขอ");
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("legalName", legalName.trim());
      fd.append("idCardNumber", idCardNumber.trim());
      fd.append("bankName", bankName);
      fd.append("consent", "1");
      fd.append("selfie", selfieFile);
      fd.append("idCard", idCardFile);

      const res = await fetch("/api/kyc", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "ส่งคำขอไม่สำเร็จ");
        return;
      }
      setJustSubmitted(true);
      setStatusData((prev) =>
        prev
          ? { ...prev, kycStatus: "pending" }
          : {
              kycStatus: "pending",
              verifiedAt: null,
              verifiedLegalName: null,
              idLast4: null,
              bankName: null,
              latestSubmission: null,
            }
      );
    } catch {
      setError("เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-5 pb-14 sm:px-6 space-y-5">
      <div className="space-y-1">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1 text-[13px] font-medium text-cerulean hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          กลับหน้าบัญชี
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-ink flex items-center gap-2">
          <BadgeCheck className="h-6 w-6 text-cerulean" />
          ยืนยันตัวตนผู้ขาย (KYC)
        </h1>
        <p className="text-[14px] text-[#555550]">
          เพิ่มความน่าเชื่อถือให้ร้านค้าของคุณด้วยป้าย <strong>KYC แล้ว</strong> — ช่วยให้ผู้ซื้อกล้าตัดสินใจโอนเร็วขึ้น
        </p>
      </div>

      {loading ? (
        <div className="card-float p-12 text-center text-sm text-[#666662] flex items-center justify-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" />
          กำลังโหลดสถานะ KYC...
        </div>
      ) : statusData?.kycStatus === "verified" ? (
        <div className="card-float p-7 space-y-3 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-cerulean-soft text-cerulean">
            <BadgeCheck className="h-8 w-8" />
          </div>
          <h2 className="text-xl font-bold text-ink">บัญชีของคุณผ่านการยืนยันตัวตนแล้ว</h2>
          <p className="text-[14px] text-[#555550]">
            ชื่อที่ยืนยัน: <strong className="text-ink">{statusData.verifiedLegalName || "-"}</strong>
            {statusData.idLast4 ? ` · เลขท้ายบัตร ${statusData.idLast4}` : ""}
          </p>
          <p className="text-[12.5px] text-[#787872]">
            ข้อมูลการยืนยันตัวตนของคุณถูกจัดเก็บเป็นความลับตามนโยบายความเป็นส่วนตัว
          </p>
        </div>
      ) : statusData?.kycStatus === "pending" || justSubmitted ? (
        <div className="card-float p-7 space-y-3 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-700">
            <Clock className="h-8 w-8" />
          </div>
          <h2 className="text-xl font-bold text-ink">อยู่ระหว่างรอทีมงานตรวจสอบ</h2>
          <p className="text-[14px] text-[#555550] max-w-md mx-auto leading-relaxed">
            ได้รับคำขอและภาพยืนยันตัวตนของคุณเรียบร้อยแล้ว ทีมงานจะตรวจสอบและแจ้งผลภายใน 24–48 ชั่วโมงครับ
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {statusData?.kycStatus === "rejected" && statusData.latestSubmission?.admin_note ? (
            <div className="flex items-start gap-2.5 rounded-2xl bg-red-50 px-4 py-3.5 text-[13.5px] text-red-800 ring-1 ring-red-200">
              <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-red-600" />
              <div>
                <strong>คำขอก่อนหน้าไม่ผ่านการอนุมัติ:</strong>{" "}
                {statusData.latestSubmission.admin_note} — กรุณาส่งใหม่อีกครั้ง
              </div>
            </div>
          ) : null}

          {/* Privacy Guarantee Box */}
          <div className="card-float p-5 bg-[#F7F9FA] flex items-start gap-3">
            <Lock className="h-5 w-5 text-cerulean shrink-0 mt-0.5" />
            <div className="text-[13.5px] text-[#3B3B37] leading-relaxed space-y-1">
              <div className="font-bold text-ink">ข้อมูลของคุณถูกเก็บเป็นความลับ</div>
              <p>
                เราใช้รูปบัตรประชาชนเพื่อตรวจสอบความตรงกันของชื่อและใบหน้าเท่านั้น
                <strong> ไม่แสดงข้อมูลส่วนตัวหรือเลขบัตรประชาชนให้บุคคลอื่นเห็นบนหน้าเว็บ</strong>{" "}
                และเก็บรักษาเฉพาะเท่าที่จำเป็นตามนโยบายความเป็นส่วนตัว
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="card-float p-6 sm:p-7 space-y-6">
            {error ? (
              <div className="flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-[13.5px] font-medium text-red-700">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">
                  ชื่อ–นามสกุลจริง (ตามบัตรประชาชน) *
                </label>
                <input
                  required
                  minLength={4}
                  type="text"
                  value={legalName}
                  onChange={(e) => setLegalName(e.target.value)}
                  placeholder="เช่น นายสมชาย ใจดี"
                  className="h-10 w-full rounded-xl bg-[#F5F5F3] px-3.5 text-[14px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">
                  เลขประจำตัวประชาชน 13 หลัก *
                </label>
                <input
                  required
                  inputMode="numeric"
                  value={idCardNumber}
                  onChange={(e) => setIdCardNumber(e.target.value)}
                  placeholder="x-xxxx-xxxxx-xx-x"
                  className="h-10 w-full rounded-xl bg-[#F5F5F3] px-3.5 text-[14px] tabular-nums text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
                />
                <p className="mt-1 text-[11.5px] text-[#787872]">
                  เก็บเป็นความลับ ไม่แสดงบนหน้าเว็บ
                </p>
              </div>

              <div>
                <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">
                  ธนาคารหลักที่ใช้รับโอน (ไม่บังคับ)
                </label>
                <select
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="h-10 w-full rounded-xl bg-[#F5F5F3] px-3 text-[14px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
                >
                  {THAI_BANKS.map((b) => (
                    <option key={b} value={b}>
                      {b || "เลือกธนาคาร (ไม่ระบุก็ได้)"}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 sm:items-stretch">
              {/* Photo 1: Selfie holding handwritten sign */}
              <div className="flex flex-col gap-3 rounded-2xl bg-[#F7FAFB] p-4 ring-1 ring-black/[0.05]">
                <div className="text-[14.5px] font-bold text-ink flex items-center gap-1.5">
                  <Camera className="h-4 w-4 text-cerulean" />
                  1. รูป Selfie ถือป้ายกระดาษ *
                </div>

                {/* Visual Example Guide */}
                <div className="flex flex-1 flex-col overflow-hidden rounded-xl bg-[#F2F6F8] ring-1 ring-black/[0.06]">
                  <img
                    src="/images/kyc-guide-selfie.jpg"
                    alt="ตัวอย่างการถ่ายรูป Selfie ถือป้าย SiamXO"
                    className="aspect-[16/9] w-full object-contain"
                  />
                  <div className="flex flex-1 flex-col justify-between border-t border-black/[0.05] bg-white px-3.5 py-3 text-[12px] text-[#4B4B47] space-y-2">
                    <div className="space-y-1.5">
                      <div className="font-semibold text-cerulean">
                        เขียน 4 บรรทัดนี้ลงกระดาษให้ชัดเจน:
                      </div>
                      <div className="rounded-lg bg-[#F2F6F8] px-3 py-2 text-[12.5px] leading-relaxed text-ink">
                        <div className="font-bold text-cerulean">ยืนยันตัวตน SiamXO</div>
                        <div className="font-semibold">{legalName.trim() || "ชื่อ–นามสกุลจริง (เช่น นายสมชาย ใจดี)"}</div>
                        <div>{shopName || "ชื่อร้านของคุณ"}</div>
                        <div>{todayLabel}</div>
                      </div>
                    </div>
                    <ul className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11.5px] text-[#666662]">
                      <li>✓ แสงสว่างชัดเจน</li>
                      <li>✓ ไม่สวมแว่นดำ/หมวก</li>
                      <li>✓ กระดาษไม่บังใบหน้า</li>
                    </ul>
                  </div>
                </div>

                {selfiePreview ? (
                  <div className="relative h-52 w-full overflow-hidden rounded-2xl bg-white ring-1 ring-black/[0.08]">
                    <img src={selfiePreview} alt="Selfie" className="h-full w-full object-contain" />
                    <button
                      type="button"
                      onClick={() => {
                        URL.revokeObjectURL(selfiePreview);
                        setSelfieFile(null);
                        setSelfiePreview(null);
                      }}
                      className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white shadow-sm text-[#444] cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveCamera("selfie")}
                      className="absolute bottom-2.5 right-2.5 inline-flex h-8 items-center gap-1 rounded-full bg-ink/85 px-3 text-[12px] font-semibold text-white hover:bg-ink cursor-pointer"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      ถ่ายใหม่
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveCamera("selfie")}
                    className="mt-auto flex h-32 w-full flex-col items-center justify-center rounded-2xl border border-dashed border-cerulean/40 bg-white px-4 text-center cursor-pointer hover:border-cerulean hover:bg-cerulean-soft/30 transition"
                  >
                    <Camera className="h-6 w-6 text-cerulean mb-1.5" />
                    <span className="text-[13.5px] font-semibold text-ink">
                      เปิดกล้องถ่ายรูป Selfie สด
                    </span>
                    <span className="text-[11.5px] text-[#787872] mt-0.5">
                      ถ่ายจากกล้องเท่านั้น (ไม่อนุญาตให้อัปโหลดไฟล์)
                    </span>
                  </button>
                )}
              </div>

              {/* Photo 2: ID card front */}
              <div className="flex flex-col gap-3 rounded-2xl bg-[#FCF9F6] p-4 ring-1 ring-black/[0.05]">
                <div className="text-[14.5px] font-bold text-ink flex items-center gap-1.5">
                  <CreditCard className="h-4 w-4 text-brand" />
                  2. รูปหน้าบัตรประชาชน *
                </div>

                {/* Visual Example Guide */}
                <div className="flex flex-1 flex-col overflow-hidden rounded-xl bg-[#FAF6F3] ring-1 ring-black/[0.06]">
                  <img
                    src="/images/kyc-guide-idcard.jpg"
                    alt="ตัวอย่างการถ่ายรูปด้านหน้าบัตรประชาชน"
                    className="aspect-[16/9] w-full object-contain"
                  />
                  <div className="flex flex-1 flex-col justify-between border-t border-black/[0.05] bg-white px-3.5 py-3 text-[12px] text-[#4B4B47] space-y-2">
                    <div className="space-y-1.5">
                      <div className="font-semibold text-brand">
                        เช็กข้อมูลสำคัญให้เห็นครบก่อนถ่าย:
                      </div>
                      <div className="rounded-lg bg-[#FAF6F3] px-3 py-2 text-[12.5px] leading-relaxed text-ink">
                        <div className="font-semibold text-brand">ด้านหน้าบัตรประชาชนเท่านั้น</div>
                        <div>• ชื่อ–นามสกุลตรงกับที่กรอกด้านบน</div>
                        <div>• เลขบัตรและรูปถ่ายใบหน้าคมชัด</div>
                        <div>• ไม่ต้องถ่ายด้านหลังบัตร</div>
                      </div>
                    </div>
                    <ul className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11.5px] text-[#666662]">
                      <li>✓ วางตรงเห็นครบ 4 มุม</li>
                      <li>✓ ไม่มีแสงแฟลชสะท้อน</li>
                      <li>✓ ตัวหนังสือคมชัด</li>
                    </ul>
                  </div>
                </div>

                {idCardPreview ? (
                  <div className="relative h-52 w-full overflow-hidden rounded-2xl bg-white ring-1 ring-black/[0.08]">
                    <img src={idCardPreview} alt="ID Card" className="h-full w-full object-contain" />
                    <button
                      type="button"
                      onClick={() => {
                        URL.revokeObjectURL(idCardPreview);
                        setIdCardFile(null);
                        setIdCardPreview(null);
                      }}
                      className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white shadow-sm text-[#444] cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveCamera("idCard")}
                      className="absolute bottom-2.5 right-2.5 inline-flex h-8 items-center gap-1 rounded-full bg-ink/85 px-3 text-[12px] font-semibold text-white hover:bg-ink cursor-pointer"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      ถ่ายใหม่
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveCamera("idCard")}
                    className="mt-auto flex h-32 w-full flex-col items-center justify-center rounded-2xl border border-dashed border-brand/40 bg-white px-4 text-center cursor-pointer hover:border-brand hover:bg-brand-soft/30 transition"
                  >
                    <CreditCard className="h-6 w-6 text-brand mb-1.5" />
                    <span className="text-[13.5px] font-semibold text-ink">
                      เปิดกล้องถ่ายรูปบัตรสด
                    </span>
                    <span className="text-[11.5px] text-[#787872] mt-0.5">
                      ถ่ายจากกล้องเท่านั้น (ไม่อนุญาตให้อัปโหลดไฟล์)
                    </span>
                  </button>
                )}
              </div>
            </div>

            <label className="flex items-start gap-2.5 rounded-xl bg-[#F7F7F4] p-3.5 text-[13px] text-[#3B3B37] leading-relaxed cursor-pointer">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-1 h-4 w-4 rounded accent-cerulean shrink-0"
              />
              <span>
                ข้าพเจ้ายินยอมให้ SiamXO ตรวจสอบข้อมูลยืนยันตัวตนตาม{" "}
                <Link href="/privacy" className="underline text-cerulean">
                  นโยบายความเป็นส่วนตัว
                </Link>{" "}
                และรับรองว่าข้อมูลที่ยื่นเป็นความจริงทุกประการ
              </span>
            </label>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting || !consent}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-cerulean px-7 text-[14.5px] font-semibold text-white shadow-sm hover:bg-cerulean-dark transition cursor-pointer disabled:opacity-55"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    กำลังส่งคำขอ...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    ส่งคำขอยืนยันตัวตน
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {activeCamera ? (
        <LiveCameraCaptureModal
          mode={activeCamera}
          guideText={
            activeCamera === "selfie"
              ? {
                  line1: "ยืนยันตัวตน SiamXO",
                  line2: legalName.trim() || "ชื่อ–นามสกุลจริง",
                  line3: shopName || "ชื่อร้านของคุณ",
                  line4: todayLabel,
                }
              : undefined
          }
          onCapture={(file) => {
            pickFile(activeCamera, file);
            setActiveCamera(null);
          }}
          onClose={() => setActiveCamera(null)}
        />
      ) : null}
    </div>
  );
}
