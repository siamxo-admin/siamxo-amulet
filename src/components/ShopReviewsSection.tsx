"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  BadgeCheck,
  CheckCircle2,
  Loader2,
  Receipt,
  ShieldCheck,
  Star,
  X,
} from "lucide-react";

interface ReviewItem {
  id: string;
  buyerName: string;
  reviewerKycVerified?: boolean;
  reviewerHasLine?: boolean;
  reviewerJoinedMonth?: string;
  paymentVerified?: boolean;
  listingCode: string;
  listingTitle: string;
  accuracyRating: number;
  shippingRating: number;
  overallRating: number;
  comment: string;
  createdAt: string;
}

interface ReviewStats {
  avgAccuracy: number;
  avgShipping: number;
  avgOverall: number;
  count: number;
  paymentVerifiedCount?: number;
}

interface SoldListingRef {
  id: string;
  title: string;
}

export function ShopReviewsSection({
  sellerId,
  soldListings,
}: {
  sellerId: string;
  soldListings: SoldListingRef[];
}) {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [stats, setStats] = useState<ReviewStats>({
    avgAccuracy: 0,
    avgShipping: 0,
    avgOverall: 0,
    count: 0,
    paymentVerifiedCount: 0,
  });
  const [slipVerifyEnabled, setSlipVerifyEnabled] = useState(false);
  const [reviewedThisMonth, setReviewedThisMonth] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [listingId, setListingId] = useState(soldListings[0]?.id ?? "");
  const [accuracy, setAccuracy] = useState(5);
  const [shipping, setShipping] = useState(5);
  const [comment, setComment] = useState("");
  const [slipFile, setSlipFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/reviews?sellerId=${encodeURIComponent(sellerId)}`
      );
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setReviews(data.reviews ?? []);
        if (data.stats) setStats(data.stats);
        setSlipVerifyEnabled(Boolean(data.slipVerifyEnabled));
        setReviewedThisMonth(Boolean(data.reviewedThisMonth));
      }
    } finally {
      setLoading(false);
    }
  }, [sellerId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      let res: Response;
      if (slipFile) {
        const fd = new FormData();
        fd.append("sellerId", sellerId);
        fd.append("listingId", listingId);
        fd.append("accuracyRating", String(accuracy));
        fd.append("shippingRating", String(shipping));
        fd.append("comment", comment);
        fd.append("slip", slipFile);
        res = await fetch("/api/reviews", { method: "POST", body: fd });
      } else {
        res = await fetch("/api/reviews", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sellerId,
            listingId,
            accuracyRating: accuracy,
            shippingRating: shipping,
            comment,
          }),
        });
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "ส่งรีวิวไม่สำเร็จ");
        return;
      }
      setComment("");
      setSlipFile(null);
      setShowForm(false);
      setNotice(
        data.paymentVerified
          ? "ขอบคุณสำหรับรีวิวครับ ระบบยืนยันสลิปและแสดงป้าย Payment Verified เรียบร้อยแล้ว (ไม่บันทึกไฟล์รูปสลิป)"
          : "ขอบคุณสำหรับรีวิวครับ ระบบบันทึกคะแนนเรียบร้อยแล้ว"
      );
      await load();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="space-y-4">
      <div className="card-float px-5 py-3 flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <h2 className="text-[17px] font-bold text-[#141413]">
            รีวิวจากผู้เช่าบูชาจริง ({stats.count})
          </h2>
          {stats.count > 0 ? (
            <p className="text-[13px] text-[#555550]">
              เฉลี่ย <strong className="text-ink">{stats.avgOverall.toFixed(1)}/5</strong> ·{" "}
              ความตรงปก <strong>{stats.avgAccuracy.toFixed(1)}</strong> ·{" "}
              ความไวในการจัดส่ง <strong>{stats.avgShipping.toFixed(1)}</strong>
              {(stats.paymentVerifiedCount ?? 0) > 0 ? (
                <>
                  {" "}
                  ·{" "}
                  <span className="font-semibold text-sage-dark">
                    Payment Verified {stats.paymentVerifiedCount}
                  </span>
                </>
              ) : null}
            </p>
          ) : null}
        </div>
        {soldListings.length > 0 ? (
          reviewedThisMonth ? (
            <span className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#F2F2EE] px-4 text-[12.5px] font-medium text-[#666662]">
              <CheckCircle2 className="h-3.5 w-3.5 text-sage-dark" />
              รีวิวร้านนี้ไปแล้วในเดือนนี้
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-cerulean-soft px-4 text-[13px] font-semibold text-cerulean hover:bg-cerulean hover:text-white transition cursor-pointer"
            >
              <Star className="h-3.5 w-3.5" />
              {showForm ? "ปิดฟอร์มรีวิว" : "เขียนรีวิวจากดีลที่ปิดแล้ว"}
            </button>
          )
        ) : null}
      </div>

      {notice ? (
        <div className="flex items-center gap-2 rounded-xl bg-sage-soft px-4 py-2.5 text-[13.5px] font-medium text-sage-dark">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      ) : null}

      {showForm && soldListings.length > 0 && !reviewedThisMonth ? (
        <form onSubmit={handleSubmit} className="card-float p-5 space-y-3.5">
          {errorMsg ? (
            <div className="rounded-xl bg-red-50 px-3.5 py-2 text-[13px] font-medium text-red-700">
              {errorMsg}
            </div>
          ) : null}
          <div>
            <label className="mb-1 block text-[13px] font-semibold text-ink">
              รายการที่ปิดการขายแล้ว
            </label>
            <select
              value={listingId}
              onChange={(e) => setListingId(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#DCDCD6] bg-white px-3 text-[13.5px]"
            >
              {soldListings.map((l) => (
                <option key={l.id} value={l.id}>
                  #{l.id} {l.title}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[13px] font-semibold text-ink">
                ความตรงปก ({accuracy}/5)
              </label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setAccuracy(n)}
                    className="p-1 cursor-pointer"
                  >
                    <Star
                      className={`h-6 w-6 ${
                        n <= accuracy
                          ? "fill-amber-400 text-amber-400"
                          : "text-[#D4D4CE]"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-semibold text-ink">
                ความไวในการจัดส่ง ({shipping}/5)
              </label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setShipping(n)}
                    className="p-1 cursor-pointer"
                  >
                    <Star
                      className={`h-6 w-6 ${
                        n <= shipping
                          ? "fill-amber-400 text-amber-400"
                          : "text-[#D4D4CE]"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
          <textarea
            rows={2}
            maxLength={600}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="เล่าประสบการณ์เช่าบูชา การแพ็กของ หรือความตรงปก..."
            className="w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 py-2 text-[13.5px]"
          />

          {/* Optional Slip Upload for Payment Verified Badge */}
          <div className="rounded-xl border border-dashed border-[#D8E5DA] bg-[#F6FAF7] p-3.5 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[13px] font-semibold text-sage-dark">
                <Receipt className="h-4 w-4" />
                <span>แนบสลิปโอนเงินเพื่อรับป้าย Payment Verified</span>
                <span className="rounded-full bg-white px-2 py-0.5 text-[10.5px] font-medium text-[#666662] border border-[#E5E5E0]">
                  ไม่บังคับ
                </span>
              </div>
              {slipVerifyEnabled ? (
                slipFile ? (
                  <button
                    type="button"
                    onClick={() => setSlipFile(null)}
                    className="inline-flex items-center gap-1 text-[12px] text-[#666662] hover:text-red-600 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    เอาไฟล์ออก
                  </button>
                ) : null
              ) : (
                <span className="text-[11px] font-medium text-amber-700">
                  จะเปิดใช้เมื่อเชื่อมต่อ SlipOK / EasySlip
                </span>
              )}
            </div>
            {slipVerifyEnabled ? (
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-sage-line bg-white px-3 text-[12.5px] font-medium text-ink hover:bg-[#F2F7F3] transition">
                  <span>{slipFile ? slipFile.name : "เลือกรูปสลิป (JPG / PNG / WebP)"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(e) => setSlipFile(e.target.files?.[0] ?? null)}
                  />
                </label>
              </div>
            ) : null}
            <p className="text-[11.5px] text-[#556157] leading-relaxed">
              ระบบตรวจสอบสลิปเพียงครั้งเดียวเพื่อยืนยันว่ามีรายการโอนเงินจริงไม่ซ้ำ แล้วลบทิ้งทันที{" "}
              <strong>ไม่บันทึกและไม่แสดงรูปสลิปให้ร้านค้าหรือบุคคลอื่นเห็น</strong>{" "}
              (ป้าย Payment Verified ยืนยันเฉพาะการโอนเงิน ไม่ใช่การรับรองพระแท้)
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11.5px] text-[#787872]">
              กติกา: 1 บัญชี (หรือบัญชี LINE) รีวิวร้านนี้ได้เดือนละ 1 ครั้ง — มีหรือไม่มีสลิปก็ได้
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-brand px-5 text-[13px] font-semibold text-white cursor-pointer disabled:opacity-60"
            >
              {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              ส่งรีวิว
            </button>
          </div>
        </form>
      ) : null}

      {loading ? (
        <div className="rounded-lg border border-[#E5E5E0] bg-[#FAFAFA] p-5 text-sm text-[#666662]">
          กำลังโหลดรีวิว...
        </div>
      ) : reviews.length > 0 ? (
        <div className="divide-y divide-[#E5E5E0] rounded-2xl border border-[#E5E5E0] bg-white">
          {reviews.map((rev) => (
            <div key={rev.id} className="p-4 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-[#141413]">
                    {rev.buyerName}
                  </span>
                  {rev.paymentVerified ? (
                    <span
                      title="ยืนยันจากสลิปโอนเงินจริงไม่ซ้ำ (ระบบไม่เก็บรูปสลิป และไม่ใช่การรับรองพระแท้)"
                      className="inline-flex items-center gap-1 rounded-full bg-sage-soft border border-sage-line px-2 py-0.5 text-[11px] font-semibold text-sage-dark"
                    >
                      <ShieldCheck className="h-3 w-3" />
                      Payment Verified
                    </span>
                  ) : null}
                  {rev.reviewerKycVerified ? (
                    <span
                      title="ผู้รีวิวผ่านการยืนยันตัวตน KYC กับ SiamXO แล้ว"
                      className="inline-flex items-center gap-1 rounded-full bg-cerulean-soft px-2 py-0.5 text-[10.5px] font-semibold text-cerulean"
                    >
                      <BadgeCheck className="h-3 w-3" />
                      KYC
                    </span>
                  ) : null}
                  {rev.reviewerHasLine ? (
                    <span className="inline-flex items-center rounded-full bg-[#F2F2EE] px-2 py-0.5 text-[10.5px] font-medium text-[#555550]">
                      LINE
                    </span>
                  ) : null}
                  <span className="text-xs font-semibold text-amber-600 tabular-nums">
                    ★ {rev.overallRating.toFixed(1)}
                  </span>
                  <span className="text-[11.5px] text-[#666662]">
                    (ตรงปก {rev.accuracyRating} · จัดส่ง {rev.shippingRating})
                  </span>
                </div>
                <span className="text-xs text-[#888882]">
                  {rev.createdAt.slice(0, 10)}
                </span>
              </div>
              {rev.listingTitle ? (
                <Link
                  href={`/item/${rev.listingCode}`}
                  className="inline-block text-[12px] text-cerulean hover:underline"
                >
                  รายการ: {rev.listingTitle}
                </Link>
              ) : null}
              {rev.comment ? (
                <p className="text-sm text-[#444440]">{rev.comment}</p>
              ) : null}
            </div>
          ))}
        </div>
      ) : (
        <div className="card-float p-5 text-sm text-[#555550]">
          ยังไม่มีรีวิวที่ยืนยันจากผู้เช่าบูชาจริง — แนะนำตรวจสอบป้าย KYC และขอดูภาพองค์จริงคู่ป้ายชื่อ–วันที่ก่อนโอนเงิน
        </div>
      )}
    </section>
  );
}
