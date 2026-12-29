import type { CatalogEntity, Listing, Seller } from "@/types/collectible";

export function formatThb(amount: number): string {
  return `฿${amount.toLocaleString("th-TH")}`;
}

export function normalizeThaiQuery(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replaceAll("ลป.", "หลวงปู่")
    .replaceAll("ลป ", "หลวงปู่ ")
    .replaceAll("ลพ.", "หลวงพ่อ")
    .replaceAll("ลพ ", "หลวงพ่อ ")
    .replaceAll("วัดช้างไห้", "วัดช้างให้")
    .replace(/\s+/g, " ");
}

export function formatRelativeThai(isoDate: string): string {
  const then = new Date(isoDate).getTime();
  if (!Number.isFinite(then)) return "";
  const now = Date.now();
  const diffHours = Math.max(1, Math.floor((now - then) / (1000 * 60 * 60)));
  if (diffHours < 24) return `${diffHours} ชม.ที่แล้ว`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays} วันที่แล้ว`;
  const diffMonths = Math.floor(diffDays / 30);
  return `${diffMonths} เดือนที่แล้ว`;
}

export function getPriceAnomalyWarning(
  listing: Listing,
  entity: CatalogEntity | undefined,
  seller: Seller
): string | null {
  if (listing.status !== "active" || listing.priceType === "call" || listing.priceType === "show") {
    return null;
  }
  if (!entity?.medianPriceThb || seller.kycVerified) {
    return null;
  }
  if (listing.priceThb > 0 && listing.priceThb < entity.medianPriceThb * 0.3) {
    return `ราคาต่ำกว่าราคากลางโดยประมาณ (${formatThb(entity.medianPriceThb)}) เกิน 70% และผู้ขายยังไม่ยืนยันตัวตน (KYC) — แนะนำนัดรับและตรวจสอบองค์จริงก่อนโอนเงิน`;
  }
  return null;
}

export function formatThaiPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10 && digits.startsWith("0")) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  if (digits.length === 9 && digits.startsWith("02")) {
    return `${digits.slice(0, 2)}-${digits.slice(2, 5)}-${digits.slice(5)}`;
  }
  if (digits.length === 9 && digits.startsWith("0")) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  return raw.trim();
}

export function buildLineUrl(lineId: string): string {
  const clean = lineId.trim();
  if (!clean) return "#";
  if (clean.startsWith("@")) {
    return `https://line.me/R/ti/p/${encodeURIComponent(clean)}`;
  }
  return `https://line.me/ti/p/~${encodeURIComponent(clean)}`;
}

export const TONE_STYLES: Record<
  "gold" | "bronze" | "clay" | "silver" | "dark" | "jade",
  { bg: string; ring: string; text: string; sub: string }
> = {
  gold: {
    bg: "linear-gradient(145deg, #3B2B13 0%, #8A6421 48%, #C89B3C 100%)",
    ring: "rgba(255, 232, 163, 0.45)",
    text: "#FFF8E1",
    sub: "#FDE68A",
  },
  bronze: {
    bg: "linear-gradient(145deg, #271913 0%, #5C3A21 55%, #8D5B34 100%)",
    ring: "rgba(235, 198, 158, 0.35)",
    text: "#FDF4E7",
    sub: "#E6C7A3",
  },
  clay: {
    bg: "linear-gradient(145deg, #3D2B22 0%, #7C5B47 52%, #B69578 100%)",
    ring: "rgba(255, 239, 219, 0.4)",
    text: "#FAF5EE",
    sub: "#EBD8C3",
  },
  silver: {
    bg: "linear-gradient(145deg, #1E293B 0%, #475569 52%, #94A3B8 100%)",
    ring: "rgba(255, 255, 255, 0.4)",
    text: "#F8FAFC",
    sub: "#CBD5E1",
  },
  dark: {
    bg: "linear-gradient(145deg, #111111 0%, #262626 55%, #3F3F46 100%)",
    ring: "rgba(217, 180, 91, 0.42)",
    text: "#F8F8F5",
    sub: "#D4AF37",
  },
  jade: {
    bg: "linear-gradient(145deg, #0D2820 0%, #1F5B48 52%, #3B8269 100%)",
    ring: "rgba(167, 243, 208, 0.38)",
    text: "#ECFDF5",
    sub: "#A7F3D0",
  },
};
