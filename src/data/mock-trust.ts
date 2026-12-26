export interface ScamReportEntry {
  id: string;
  targetType: "phone" | "bank_account" | "line_id";
  targetValue: string;
  sellerAlias?: string;
  reason: string;
  reportedAt: string;
  status: "verified_blacklist" | "under_review";
  evidenceCount: number;
}

/**
 * Sample trust & blacklist seed entries for MVP demo.
 * Replace with Supabase `reports` query in Phase 1+.
 */
export const MOCK_SCAM_REPORTS: ScamReportEntry[] = [
  {
    id: "RPT-001",
    targetType: "phone",
    targetValue: "0990009999",
    sellerAlias: "บัญชีตัวอย่าง (Demo Blacklist)",
    reason: "นำรูปพระจากร้านอื่นมาลงขายราคาต่ำกว่าตลาดเกิน 70% และขอให้รีบโอนมัดจำ",
    reportedAt: "2026-12-21",
    status: "verified_blacklist",
    evidenceCount: 3,
  },
  {
    id: "RPT-002",
    targetType: "line_id",
    targetValue: "fastdeal_demo88",
    sellerAlias: "แอดมินตัวอย่าง (Demo)",
    reason: "ส่งเลขบัญชีไม่ตรงกับชื่อผู้ขายที่ระบุไว้ และบล็อกหลังโอน",
    reportedAt: "2026-12-24",
    status: "under_review",
    evidenceCount: 1,
  },
];

export const MOCK_REVIEWS: {
  id: string;
  sellerId: string;
  buyerName: string;
  rating: number;
  comment: string;
  date: string;
}[] = [
  {
    id: "rev-1",
    sellerId: "seller-siamxo",
    buyerName: "คุณวิชัย (กทม.)",
    rating: 5,
    comment: "องค์จริงตรงปกมาก แพ็กกันกระแทกอย่างดี ข้อมูลครบตัดสินใจง่าย",
    date: "2026-12-22",
  },
  {
    id: "rev-2",
    sellerId: "seller-siamxo",
    buyerName: "คุณอนุชา (ชลบุรี)",
    rating: 5,
    comment: "ตอบไว ส่งจริง พร้อมเอกสารครบครับ แนะนำเลย",
    date: "2026-12-18",
  },
  {
    id: "rev-3",
    sellerId: "seller-nakorn",
    buyerName: "คุณธนกร (นนทบุรี)",
    rating: 5,
    comment: "นัดรับตรงเวลา พระสวยเดิมตามรูปครับ",
    date: "2026-12-19",
  },
  {
    id: "rev-4",
    sellerId: "seller-isan",
    buyerName: "คุณสมศักดิ์ (ขอนแก่น)",
    rating: 5,
    comment: "สายตรงจริงครับ แนะนำข้อมูลรุ่นละเอียดมาก",
    date: "2026-12-20",
  },
  {
    id: "rev-5",
    sellerId: "seller-south",
    buyerName: "คุณปกรณ์ (หาดใหญ่)",
    rating: 5,
    comment: "บัตรรับรองครบ ส่ง EMS เร็วมากครับ",
    date: "2026-12-21",
  },
];
