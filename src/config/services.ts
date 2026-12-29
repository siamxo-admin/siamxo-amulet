export type ShopType = "amulet_shop" | "service_shop" | "both";

export interface ServiceCategoryDef {
  id: string;
  labelTh: string;
  shortLabel: string;
}

export const SERVICE_CATEGORIES: ServiceCategoryDef[] = [
  { id: "waterproof_casing", labelTh: "เลี่ยมพลาสติกกันน้ำ", shortLabel: "เลี่ยมกันน้ำ" },
  { id: "gold_casing", labelTh: "เลี่ยมทอง / ตลับทอง / เงิน", shortLabel: "เลี่ยมทอง/เงิน" },
  { id: "repair_restore", labelTh: "ซ่อมพระ / ล้างผิว / บูรณะ", shortLabel: "ซ่อมพระ" },
  { id: "photo_studio", labelTh: "สตูดิโอถ่ายรูปพระ / มาโคร", shortLabel: "ถ่ายรูปพระ" },
  { id: "cert_agency", labelTh: "รับเดินบัตร / ออกบัตรรับรอง", shortLabel: "ออกบัตรแท้" },
  { id: "framing_box", labelTh: "กรอบพระ / สร้อย / กล่อง / ตู้โชว์", shortLabel: "อุปกรณ์พระ" },
];

export const SERVICE_DELIVERY_TAGS = [
  { id: "walk_in", labelTh: "หน้าร้านรอรับได้" },
  { id: "mail_in", labelTh: "รับส่งพัสดุทั่วไทย" },
];

export function getServiceCategoryLabel(id: string): string {
  return SERVICE_CATEGORIES.find((c) => c.id === id)?.labelTh ?? id;
}

export function getServiceTagLabel(id: string): string {
  return SERVICE_DELIVERY_TAGS.find((t) => t.id === id)?.labelTh ?? id;
}

export interface ServicePortfolioItem {
  url: string;
  caption?: string;
}

export interface ServiceShopView {
  id: string;
  shopSlug: string;
  displayName: string;
  province: string;
  bio: string;
  avatarUrl?: string;
  coverUrl?: string;
  phone: string;
  lineId: string;
  googleMapsUrl?: string;
  kycVerified: boolean;
  planTier: "free" | "pro" | "premium" | "premium_plus" | "admin";
  shopType: ShopType;
  serviceCategories: string[];
  serviceStartingPriceThb: number | null;
  serviceTags: string[];
  servicePortfolio: ServicePortfolioItem[];
  serviceFeaturedProvince: boolean;
}
