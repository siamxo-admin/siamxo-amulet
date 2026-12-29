export type BoostPackKey = "bump" | "featured_7d" | "featured_14d" | "featured_30d";

export interface BoostPackDef {
  key: BoostPackKey;
  labelTh: string;
  priceThb: number;
  featuredDays: number;
  description: string;
  badge?: string;
}

export const BOOST_PACKS: BoostPackDef[] = [
  {
    key: "bump",
    labelTh: "ดันขึ้นบนสุด (Bump 1 ครั้ง)",
    priceThb: 29,
    featuredDays: 0,
    description: "อัปเดตเวลาล่าสุดให้ประกาศเด้งขึ้นบนสุดของหมวดทันที",
  },
  {
    key: "featured_7d",
    labelTh: "ปักหมุด \"แนะนำ\" 7 วัน",
    priceThb: 99,
    featuredDays: 7,
    description: "ติดป้ายแนะนำสีเขียว + แสดงบนแถบต้นๆ หน้าแรกและหมวดหมู่ 7 วัน",
  },
  {
    key: "featured_14d",
    labelTh: "ปักหมุด \"แนะนำ\" 14 วัน",
    priceThb: 169,
    featuredDays: 14,
    description: "คุ้มกว่า 15% — ปักหมุดแนะนำต่อเนื่อง 14 วันเต็ม",
    badge: "คุ้มสุด",
  },
  {
    key: "featured_30d",
    labelTh: "ปักหมุด \"แนะนำ\" 30 วัน",
    priceThb: 299,
    featuredDays: 30,
    description: "สำหรับพระองค์เด่น/องค์ท็อปของร้าน ปักหมุดยาวทั้งเดือน",
  },
];

export function getBoostPack(key: string): BoostPackDef | undefined {
  return BOOST_PACKS.find((p) => p.key === key);
}
