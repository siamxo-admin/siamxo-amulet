"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  Loader2,
  Lock,
  ShieldCheck,
  X,
} from "lucide-react";

const MAX_EVIDENCE = 4;

interface EvidenceItem {
  id: string;
  file: File;
  previewUrl: string;
}

function ReportCenterInner() {
  const params = useSearchParams();
  const initialListing = params.get("listing") ?? "";
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);

  const [targetType, setTargetType] = useState<
    "listing" | "shop" | "phone" | "line_id" | "bank_account"
  >(initialListing ? "listing" : "listing");
  const [listingCode, setListingCode] = useState(initialListing);
  const [targetValue, setTargetValue] = useState("");
  const [reason, setReason] = useState("stolen_photo");
  const [details, setDetails] = useState("");
  const [evidence, setEvidence] = useState<EvidenceItem[]>([]);
  const [confirmTruth, setConfirmTruth] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setIsLoggedIn(Boolean(d?.user)))
      .catch(() => setIsLoggedIn(false));
  }, []);

  function handleAddFiles(fileList: FileList | null) {
    if (!fileList) return;
    setError(null);
    const incoming = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
    if (incoming.length === 0) return;

    const batch: EvidenceItem[] = incoming.slice(0, MAX_EVIDENCE).map((file, idx) => ({
      id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    setEvidence((prev) => {
      const remaining = MAX_EVIDENCE - prev.length;
      if (remaining <= 0) return prev;
      return [...prev, ...batch.slice(0, remaining)];
    });
  }

  function removeEvidence(id: string) {
    setEvidence((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!confirmTruth) {
      setError("กรุณาติ๊กยืนยันความรับผิดชอบต่อความถูกต้องของข้อมูลและหลักฐาน");
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("targetType", targetType);
      fd.append("targetValue", targetValue.trim());
      fd.append("listingCode", listingCode.trim());
      fd.append("reason", reason);
      fd.append("details", details.trim());
      fd.append("confirmTruth", "1");
      for (const item of evidence) {
        fd.append("evidence", item.file);
      }

      const res = await fetch("/api/reports", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "ส่งรายงานไม่สำเร็จ กรุณาลองใหม่");
        return;
      }

      setSubmittedId(String(data.id ?? "OK").slice(0, 8).toUpperCase());
    } catch {
      setError("เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setSubmitting(false);
    }
  }

  const loginReturnUrl = initialListing
    ? `/login?next=${encodeURIComponent(`/report?listing=${initialListing}`)}`
    : "/login?next=%2Freport";

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-5 pb-14 sm:px-6 space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-ink">
          ศูนย์แจ้งปัญหาและรายงานพฤติกรรมน่าสงสัย
        </h1>
        <p className="text-[14.5px] text-[#555550] max-w-3xl leading-relaxed">
          แจ้งประกาศที่สงสัยว่านำรูปผู้อื่นมาแอบอ้าง ข้อมูลไม่ตรงปก หรือพฤติกรรมเข้าข่ายไม่สุจริต —
          ข้อมูลและภาพหลักฐานทั้งหมดจะถูกเก็บเป็นความลับเพื่อให้ทีมผู้ดูแลตรวจสอบภายในเท่านั้น
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.95fr_1.15fr] lg:items-start">
        {/* Left: Legal-Safe Moderation Policy + External Official Verification Links */}
        <section className="space-y-4">
          <div className="card-float p-6 space-y-4">
            <div className="flex items-center gap-2 text-[16px] font-bold text-ink">
              <Lock className="h-5 w-5 text-cerulean" />
              แนวทางการตรวจสอบของ SiamXO
            </div>
            <ul className="space-y-2.5 text-[14px] text-[#3B3B37] leading-relaxed">
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-cerulean shrink-0" />
                <span>
                  <strong>ไม่นำมาเผยแพร่ประจานต่อสาธารณะ:</strong>{" "}
                  เพื่อความเป็นธรรมและเคารพกฎหมายคุ้มครองข้อมูลส่วนบุคคล (PDPA)
                  รูปหลักฐานทั้งหมดจะถูกเก็บในพื้นที่ปิดที่เปิดดูได้เฉพาะทีมผู้ดูแลระบบ
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-cerulean shrink-0" />
                <span>
                  <strong>มาตรการลดการมองเห็นชั่วคราว:</strong>{" "}
                  เมื่อทีมงานตรวจพบหลักฐานน่าสงสัย จะจำกัดการมองเห็นประกาศหรือบัญชีนั้นชั่วคราว
                  และแจ้งให้เจ้าของบัญชีส่งหลักฐานชี้แจงเพื่อพิจารณาปลดล็อก
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-cerulean shrink-0" />
                <span>
                  <strong>ป้องกันการกลั่นแกล้ง:</strong>{" "}
                  ระบบต้องเข้าสู่ระบบก่อนส่งรายงาน และทีมงานจะตรวจสอบหลักฐานก่อนดำเนินการทุกเคส
                </span>
              </li>
            </ul>
          </div>

          <div className="card-float p-6 space-y-3.5">
            <div className="flex items-center gap-2 text-[15.5px] font-bold text-ink">
              <ShieldCheck className="h-5 w-5 text-sage-dark" />
              วิธีป้องกันตัวก่อนโอนเงิน &amp; ช่องทางทางการ
            </div>
            <ul className="space-y-1.5 text-[13.5px] text-[#4B4B47] list-disc pl-5 leading-relaxed">
              <li>ตรวจสอบชื่อบัญชีรับโอนให้ตรงกับชื่อผู้ขาย หรือขอดูรูปพระคู่กระดาษเขียนวันที่ปัจจุบัน</li>
              <li>หากเป็นรายการมูลค่าสูง แนะนำให้นัดรับตรวจสอบองค์จริงหรือเช่าผ่านร้านที่ยืนยันตัวตนแล้ว</li>
              <li>หากเกิดความเสียหายแล้ว กรุณาเก็บหลักฐานแชทและสลิปเพื่อแจ้งความดำเนินคดีได้ทันที</li>
            </ul>
            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href="https://thaipoliceonline.go.th"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#F5F5F3] px-4 text-[13px] font-semibold text-ink hover:bg-cerulean-soft hover:text-cerulean transition"
              >
                แจ้งความออนไลน์ ตำรวจไซเบอร์ (1441)
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <a
                href="https://www.blacklistseller.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#F5F5F3] px-4 text-[13px] font-semibold text-ink hover:bg-cerulean-soft hover:text-cerulean transition"
              >
                ตรวจสอบภายนอก (Blacklistseller)
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </section>

        {/* Right: Report Submission Form with Private Evidence Image Upload */}
        <section className="card-float p-6 sm:p-7 space-y-5">
          <div>
            <h2 className="text-[18px] font-bold text-ink">
              ส่งรายงานให้ทีมผู้ดูแลตรวจสอบ
            </h2>
            <p className="mt-0.5 text-[13px] text-[#666662]">
              แนบภาพหลักฐานได้สูงสุด {MAX_EVIDENCE} รูป (เช่น ภาพแชท, สลิปโอน, รูปต้นฉบับที่ถูกนำมาแอบอ้าง)
            </p>
          </div>

          {isLoggedIn === false ? (
            <div className="rounded-2xl bg-[#F7F7F4] p-6 text-center space-y-3">
              <p className="text-[15px] font-bold text-ink">
                กรุณาเข้าสู่ระบบก่อนส่งรายงาน
              </p>
              <p className="text-[13.5px] text-[#666662] max-w-md mx-auto">
                เพื่อป้องกันการแจ้งเท็จหรือกลั่นแกล้งร้านค้าอื่น ระบบขอให้ยืนยันตัวตนด้วย LINE หรือ Google ก่อนส่งเรื่องครับ
              </p>
              <div className="pt-1">
                <Link
                  href={loginReturnUrl}
                  className="inline-flex h-11 items-center justify-center rounded-full bg-brand px-6 text-[14px] font-semibold text-white hover:bg-brand-dark transition"
                >
                  เข้าสู่ระบบเพื่อส่งรายงาน
                </Link>
              </div>
            </div>
          ) : submittedId ? (
            <div className="rounded-2xl bg-sage-soft p-6 space-y-2.5 text-ink">
              <div className="flex items-center gap-2 text-[16px] font-bold text-sage-dark">
                <CheckCircle2 className="h-5 w-5" />
                รับเรื่องรายงานเรียบร้อยแล้ว (รหัสอ้างอิง #{submittedId})
              </div>
              <p className="text-[14px] text-[#3B3B37] leading-relaxed">
                ทีมผู้ดูแลจะตรวจสอบข้อมูลและภาพหลักฐานที่คุณส่งเข้ามาโดยเร็วที่สุด
                หากพบความผิดปกติจะดำเนินการจำกัดการมองเห็นและขอคำชี้แจงจากบัญชีที่เกี่ยวข้องต่อไปครับ
              </p>
              <div className="pt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedId(null);
                    setTargetValue("");
                    setDetails("");
                    setEvidence([]);
                    setConfirmTruth(false);
                  }}
                  className="rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-sage-dark shadow-xs hover:bg-white/90 cursor-pointer"
                >
                  แจ้งเรื่องเพิ่มเติม
                </button>
                <Link
                  href="/amulet"
                  className="rounded-full bg-ink px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#2C2C2A]"
                >
                  กลับหน้าตลาดพระ
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error ? (
                <div className="flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-[13.5px] font-medium text-red-700">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              ) : null}

              <div className="grid gap-3.5 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">
                    ประเภทที่ต้องการแจ้ง
                  </label>
                  <select
                    value={targetType}
                    onChange={(e) =>
                      setTargetType(
                        e.target.value as
                          | "listing"
                          | "shop"
                          | "phone"
                          | "line_id"
                          | "bank_account"
                      )
                    }
                    className="h-10 w-full rounded-xl bg-[#F5F5F3] px-3 text-[14px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
                  >
                    <option value="listing">ประกาศบนเว็บ</option>
                    <option value="shop">ชื่อร้าน / บัญชีผู้ขาย</option>
                    <option value="phone">เบอร์โทรศัพท์</option>
                    <option value="line_id">LINE ID</option>
                    <option value="bank_account">เลขบัญชีธนาคาร</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">
                    รหัสประกาศ (ถ้ามี)
                  </label>
                  <input
                    type="text"
                    value={listingCode}
                    onChange={(e) => setListingCode(e.target.value)}
                    placeholder="เช่น 100001"
                    className="h-10 w-full rounded-xl bg-[#F5F5F3] px-3.5 text-[14px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">
                    ชื่อร้าน / ข้อมูลอ้างอิง
                  </label>
                  <input
                    type="text"
                    value={targetValue}
                    onChange={(e) => setTargetValue(e.target.value)}
                    placeholder="ชื่อร้าน เบอร์ หรือ LINE"
                    className="h-10 w-full rounded-xl bg-[#F5F5F3] px-3.5 text-[14px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">
                  หัวข้อปัญหา *
                </label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="h-10 w-full rounded-xl bg-[#F5F5F3] px-3 text-[14px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
                >
                  <option value="stolen_photo">นำรูปพระจากร้านอื่นมาแอบอ้าง</option>
                  <option value="scam">สงสัยหลอกโอนเงิน / ไม่ส่งของ / บล็อกหนี</option>
                  <option value="suspected_fake">ข้อมูลไม่ตรงปก / ปลอมแปลงบัตรรับรอง</option>
                  <option value="wrong_category">ลงผิดหมวด / สินค้าต้องห้าม</option>
                  <option value="spam">สแปมประกาศซ้ำ ๆ</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">
                  รายละเอียดเหตุการณ์และข้อมูลประกอบ *
                </label>
                <textarea
                  required
                  minLength={10}
                  rows={4}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="อธิบายรายละเอียด ลิงก์ต้นทางที่ถูกขโมยรูป วันเวลาที่ติดต่อ หรือเหตุผลที่สงสัย..."
                  className="w-full rounded-xl bg-[#F5F5F3] px-3.5 py-2.5 text-[14px] text-ink leading-relaxed focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
                />
              </div>

              {/* Private Evidence Image Upload (up to 4 images) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-[13px] font-semibold text-[#3B3B37]">
                    แนบภาพหลักฐาน ({evidence.length}/{MAX_EVIDENCE} รูป)
                  </label>
                  <span className="text-[11.5px] text-[#787872]">
                    เก็บเป็นความลับ · เห็นเฉพาะผู้ดูแลระบบ
                  </span>
                </div>

                {evidence.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {evidence.map((item) => (
                      <div
                        key={item.id}
                        className="relative aspect-square overflow-hidden rounded-xl bg-[#F5F5F3] ring-1 ring-black/[0.06]"
                      >
                        <img
                          src={item.previewUrl}
                          alt="ภาพหลักฐาน"
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeEvidence(item.id)}
                          aria-label="ลบรูปหลักฐาน"
                          className="absolute right-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/95 text-[#444440] shadow-sm hover:text-red-600 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : null}

                {evidence.length < MAX_EVIDENCE ? (
                  <label className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#C8C8C0] bg-[#FAF9F6] text-[13.5px] font-medium text-[#4B4B47] hover:border-cerulean hover:text-cerulean transition cursor-pointer">
                    <ImagePlus className="h-4 w-4" />
                    <span>เลือกภาพหลักฐาน (JPG, PNG · สูงสุด 5 MB/รูป)</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        handleAddFiles(e.target.files);
                        e.target.value = "";
                      }}
                    />
                  </label>
                ) : null}
              </div>

              {/* Reporter Responsibility Confirmation */}
              <label className="flex items-start gap-2.5 rounded-xl bg-[#F7F7F4] p-3.5 text-[13px] text-[#3B3B37] leading-relaxed cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmTruth}
                  onChange={(e) => setConfirmTruth(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded accent-cerulean shrink-0"
                />
                <span>
                  ข้าพเจ้ารับรองว่าข้อมูลและภาพหลักฐานที่ส่งเข้ามาเป็นความจริงตามที่ทราบ
                  มิได้มีเจตนากลั่นแกล้ง และเข้าใจว่าทีมงานจะตรวจสอบตามขั้นตอนใน{" "}
                  <Link href="/terms" className="underline text-cerulean">
                    เงื่อนไขการใช้งาน
                  </Link>
                </span>
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <Link href="/amulet" className="text-[13px] text-[#666662] hover:text-ink">
                  ← กลับไปหน้าตลาดพระ
                </Link>
                <button
                  type="submit"
                  disabled={submitting || !confirmTruth}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-brand px-6 text-[14.5px] font-semibold text-white shadow-sm hover:bg-brand-dark transition cursor-pointer disabled:opacity-55"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      กำลังส่งรายงาน...
                    </>
                  ) : (
                    "ส่งรายงานให้ทีมตรวจสอบ"
                  )}
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}

export default function ReportPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-[#666662]">กำลังโหลด...</div>}>
      <ReportCenterInner />
    </Suspense>
  );
}
