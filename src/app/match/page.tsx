"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CalendarHeart,
  Check,
  Copy,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import {
  BLESSING_ASPECTS,
  calculateBirthMatch,
  type BirthMatchResult,
} from "@/data/amulet-auspicious";
import { ListingCard } from "@/components/ListingCard";
import { AdSlot } from "@/components/AdSlot";
import type { Listing, Seller } from "@/types/collectible";

const THAI_MONTHS = [
  "มกราคม",
  "กุมภาพันธ์",
  "มีนาคม",
  "เมษายน",
  "พฤษภาคม",
  "มิถุนายน",
  "กรกฎาคม",
  "สิงหาคม",
  "กันยายน",
  "ตุลาคม",
  "พฤศจิกายน",
  "ธันวาคม",
];

export default function BirthMatchPage() {
  const [day, setDay] = useState("15");
  const [month, setMonth] = useState("5");
  const [yearBe, setYearBe] = useState("2535");
  const [focusBlessing, setFocusBlessing] = useState<string>("");
  const [result, setResult] = useState<BirthMatchResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [liveListings, setLiveListings] = useState<Listing[]>([]);
  const [liveSellers, setLiveSellers] = useState<Seller[]>([]);

  useEffect(() => {
    fetch("/api/listings")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.listings) setLiveListings(data.listings);
        if (data?.sellers) setLiveSellers(data.sellers);
      })
      .catch(() => {});
  }, []);

  function handleCheck(e: React.FormEvent) {
    e.preventDefault();
    const parsed = calculateBirthMatch({
      day: Number(day),
      month: Number(month),
      yearBe: Number(yearBe),
    });
    if (!parsed) {
      setError("กรุณากรอกวัน เดือน ปี พ.ศ. เกิดให้ถูกต้อง (เช่น 15 พฤษภาคม 2535)");
      setResult(null);
      return;
    }
    setError(null);
    setResult(parsed);
  }

  const matchedListings = useMemo(() => {
    if (!result) return [];
    const targetBlessingIds = focusBlessing
      ? [focusBlessing]
      : result.recommendedBlessings.map((b) => b.id);

    const sellerMap = new Map(liveSellers.map((s) => [s.id, s]));
    const active = liveListings.filter((l) => l.status === "active");
    const scored = active.map((l) => {
      const attrs = l.attributes as Record<string, unknown>;
      const blessings = Array.isArray(attrs.blessings) ? attrs.blessings.map(String) : [];
      const mat = String(attrs.material ?? "");
      const seller = sellerMap.get(l.sellerId);
      let score = 0;
      for (const bId of targetBlessingIds) {
        if (blessings.includes(bId)) score += 3;
      }
      if (result.recommendedMaterials.includes(mat)) score += 1;
      // Prioritize Premium / Premium+ / Admin shops when listing matches
      const isPriorityShop =
        seller?.planTier === "premium" ||
        seller?.planTier === "premium_plus" ||
        seller?.planTier === "admin";
      if (score > 0 && isPriorityShop) score += 2;
      return { listing: l, score };
    });

    return scored
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8)
      .map((x) => x.listing);
  }, [result, focusBlessing, liveListings]);

  const sellerLookup = (sellerId: string): Seller =>
    liveSellers.find((s) => s.id === sellerId) ??
    liveSellers[0] ?? {
      id: sellerId,
      shopSlug: "siamxo",
      displayName: "ร้านค้า SiamXO",
      province: "กรุงเทพมหานคร",
      kycVerified: false,
      joinedDate: "",
      ratingAvg: 0,
      reviewCount: 0,
      completedSales: 0,
      responseRate: "",
      phone: "",
      lineId: "",
      bio: "",
      avatarColor: "#077187",
    };

  function handleCopyResult() {
    if (!result) return;
    const text = `ผลเช็กพระมงคล SiamXO: ${result.dayName} · ${result.zodiacName} (${result.element}) · ${result.yearAnimal}\nเสริมด้าน: ${result.recommendedBlessings.map((b) => b.label).join(", ")}\nเนื้อถูกโฉลก: ${result.recommendedMaterials.join(", ")}\nเช็กของคุณฟรีที่ ${window.location.origin}/match`;
    void navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-5 pb-16 sm:px-6 space-y-6">
      <div className="space-y-1">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-[12px] font-semibold text-brand">
          <CalendarHeart className="h-3.5 w-3.5" />
          ตามความเชื่อและโหราศาสตร์ไทย
        </div>
        <h1 className="text-2xl sm:text-[30px] font-bold tracking-tight text-ink">
          เช็กพระมงคลประจำวันเกิด &amp; ราศี (ฟรี)
        </h1>
        <p className="text-[14.5px] text-[#555550]">
          กรอกวันเดือนปีเกิดเพื่อดูวันเกิด ราศี ปีนักษัตร และแนะนำด้านพุทธคุณ–เนื้อพระที่เหมาะกับคุณ
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[400px_minmax(0,1fr)] lg:items-start">
        {/* LEFT: Birth Date Input Form */}
        <form onSubmit={handleCheck} className="card-float p-6 space-y-5">
          <h2 className="text-[16px] font-bold text-ink">กรอกวันเดือนปีเกิดของคุณ</h2>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="mb-1 block text-[12.5px] font-semibold text-[#3B3B37]">
                วันที่
              </label>
              <select
                value={day}
                onChange={(e) => setDay(e.target.value)}
                className="h-11 w-full rounded-xl bg-[#F5F5F3] px-3 text-[14.5px] text-ink tabular-nums focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
              >
                {Array.from({ length: 31 }, (_, i) => String(i + 1)).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-semibold text-[#3B3B37]">
                เดือน
              </label>
              <select
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="h-11 w-full rounded-xl bg-[#F5F5F3] px-2 text-[14px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
              >
                {THAI_MONTHS.map((m, idx) => (
                  <option key={m} value={String(idx + 1)}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[12.5px] font-semibold text-[#3B3B37]">
                ปี พ.ศ.
              </label>
              <input
                type="number"
                required
                min={2443}
                max={2570}
                value={yearBe}
                onChange={(e) => setYearBe(e.target.value)}
                placeholder="2535"
                className="h-11 w-full rounded-xl bg-[#F5F5F3] px-3 text-[14.5px] text-ink tabular-nums focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-[12.5px] font-semibold text-[#3B3B37]">
              ด้านที่อยากเสริมเป็นพิเศษ (ไม่บังคับ)
            </label>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setFocusBlessing("")}
                className={`rounded-full px-3 py-1.5 text-[12.5px] font-medium transition cursor-pointer ${
                  focusBlessing === ""
                    ? "bg-ink text-white"
                    : "bg-[#F5F5F3] text-[#4B4B47] hover:bg-[#EAEAE6]"
                }`}
              >
                ตามพื้นดวง
              </button>
              {BLESSING_ASPECTS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setFocusBlessing(b.id)}
                  className={`rounded-full px-3 py-1.5 text-[12.5px] font-medium transition cursor-pointer ${
                    focusBlessing === b.id
                      ? "bg-cerulean text-white"
                      : "bg-[#F5F5F3] text-[#4B4B47] hover:bg-cerulean-soft hover:text-cerulean"
                  }`}
                >
                  {b.shortLabel}
                </button>
              ))}
            </div>
          </div>

          {error ? (
            <div className="rounded-xl bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700">
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand text-[15px] font-semibold text-white shadow-sm hover:bg-brand-dark transition cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            ดูพระมงคลที่เหมาะกับดวงคุณ
          </button>

          <div className="flex items-start gap-2 rounded-xl bg-[#F5F5F3] p-3 text-[12px] text-[#666662] leading-relaxed">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-[#787872]" />
            <p>
              ข้อมูลจัดทำตามตำราความเชื่อและโหราศาสตร์ไทยเบื้องต้นเพื่อเป็นแนวทางประกอบการเลือกบูชาเท่านั้น ไม่ใช่การรับประกันผลลัพธ์ใดๆ
            </p>
          </div>
        </form>

        {/* RIGHT: Match Result + Live Matching Amulets */}
        <div className="min-w-0 space-y-6">
          {!result ? (
            <div className="card-float p-8 text-center space-y-3">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cerulean-soft text-cerulean">
                <CalendarHeart className="h-7 w-7" />
              </div>
              <h2 className="text-lg font-bold text-ink">
                กรอกวันเดือนปีเกิดทางซ้ายเพื่อเริ่มจับคู่
              </h2>
              <p className="text-[14px] text-[#666662] max-w-md mx-auto leading-relaxed">
                ระบบจะคำนวณวันเกิด ราศี ธาตุ และปีนักษัตรของคุณ แล้วคัดแนะนำด้านพุทธคุณและเนื้อพระที่เหมาะตามความเชื่อไทย
              </p>
            </div>
          ) : (
            <>
              <section className="card-float p-6 sm:p-7 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-black/[0.06] pb-4">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-cerulean-soft px-3 py-0.5 text-[12px] font-semibold text-cerulean">
                      ผลวิเคราะห์พื้นดวงเบื้องต้น
                    </span>
                    <h2 className="text-2xl font-bold text-ink">
                      {result.dayName} · {result.zodiacName} · {result.yearAnimal}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyResult}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#F3F3F0] px-4 text-[13px] font-semibold text-ink hover:bg-[#E7E7E2] transition cursor-pointer"
                  >
                    {copied ? <Check className="h-4 w-4 text-sage-dark" /> : <Copy className="h-4 w-4" />}
                    {copied ? "คัดลอกแล้ว!" : "คัดลอกผลแชร์"}
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl bg-[#F5F5F3] p-4">
                    <div className="text-[12px] text-[#666662]">สีมงคลประจำวัน</div>
                    <div className="mt-1 flex items-center gap-2 font-bold text-ink">
                      <span
                        className="h-4 w-4 rounded-full shrink-0 ring-1 ring-black/10"
                        style={{ backgroundColor: result.colorHex }}
                      />
                      <span>{result.colorName}</span>
                    </div>
                  </div>
                  <div className="rounded-xl bg-cerulean-soft/75 p-4">
                    <div className="text-[12px] text-cerulean-dark">ราศีและธาตุ</div>
                    <div className="mt-1 font-bold text-ink">
                      {result.zodiacName} ({result.element})
                    </div>
                  </div>
                  <div className="rounded-xl bg-sage-soft/80 p-4">
                    <div className="text-[12px] text-sage-dark">ปีนักษัตร</div>
                    <div className="mt-1 font-bold text-ink">{result.yearAnimal}</div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <div className="text-[13.5px] font-bold text-ink">ด้านที่ควรเสริม</div>
                    <div className="flex flex-wrap gap-2">
                      {result.recommendedBlessings.map((b) => (
                        <span
                          key={b.id}
                          className="rounded-full bg-brand-soft px-3 py-1 text-[13px] font-semibold text-brand"
                        >
                          {b.label}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="text-[13.5px] font-bold text-ink">เนื้อพระที่ถูกโฉลก</div>
                    <div className="flex flex-wrap gap-1.5">
                      {result.recommendedMaterials.map((m) => (
                        <span
                          key={m}
                          className="rounded-full bg-white px-3 py-1 text-[12.5px] font-semibold text-cerulean ring-1 ring-cerulean-line"
                        >
                          {m}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <p className="text-[14.5px] text-[#4B4B47] leading-relaxed">
                  {result.styleNote}
                </p>
              </section>

              <AdSlot label="ผู้สนับสนุน" />

              <section className="space-y-4">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="text-[19px] font-bold text-ink">
                    {matchedListings.length > 0
                      ? `พระเครื่องที่ตรงกับดวงคุณ (${matchedListings.length} รายการ)`
                      : "รายการที่แนะนำตรงกับดวงคุณ"}
                  </h2>
                  <Link
                    href="/amulet"
                    className="inline-flex items-center gap-1 text-[13.5px] font-semibold text-cerulean hover:underline"
                  >
                    ดูตลาดทั้งหมด
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {matchedListings.length > 0 ? (
                  <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
                    {matchedListings.map((item) => (
                      <ListingCard
                        key={item.id}
                        listing={item}
                        seller={sellerLookup(item.sellerId)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="card-float p-8 text-center space-y-2.5">
                    <p className="text-[15px] font-bold text-ink">
                      ยังไม่มีรายการที่ตรงกับเงื่อนไขนี้เปิดเช่าในตอนนี้
                    </p>
                    <p className="text-[13.5px] text-[#666662]">
                      คุณสามารถลองเลือกด้านที่อยากเสริมอื่น หรือเข้าดูตลาดพระเครื่องทั้งหมดได้เลย
                    </p>
                    <div className="pt-2 flex flex-wrap justify-center gap-2">
                      <Link
                        href="/amulet"
                        className="rounded-full bg-cerulean px-5 py-2.5 text-[13.5px] font-semibold text-white hover:bg-cerulean-dark transition"
                      >
                        เข้าตลาดพระ
                      </Link>
                      <Link
                        href="/sell"
                        className="rounded-full bg-[#F3F3F0] px-5 py-2.5 text-[13.5px] font-semibold text-ink hover:bg-[#E7E7E2] transition"
                      >
                        ลงขายพระเสริมด้านนี้
                      </Link>
                    </div>
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
