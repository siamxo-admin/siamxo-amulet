export interface BlessingAspect {
  id: string;
  label: string;
  shortLabel: string;
  desc: string;
}

export const MAX_BLESSINGS_PER_LISTING = 2;

export const BLESSING_ASPECTS: BlessingAspect[] = [
  { id: "wealth", label: "โชคลาภ / การเงิน", shortLabel: "โชคลาภ", desc: "เสริมทรัพย์ ค้าคล่อง เงินทองไหลมา" },
  { id: "metta", label: "เมตตามหานิยม / ค้าขาย", shortLabel: "เมตตาค้าขาย", desc: "เจรจาราบรื่น ผู้ใหญ่เอ็นดู ลูกค้าอุดหนุน" },
  { id: "protection", label: "แคล้วคลาด / คงกระพัน", shortLabel: "แคล้วคลาด", desc: "เดินทางปลอดภัย คุ้มภัยอันตราย" },
  { id: "career", label: "การงาน / อำนาจ / บารมี", shortLabel: "การงานบารมี", desc: "เลื่อนขั้น มั่นคง เป็นที่เคารพ" },
  { id: "health", label: "สุขภาพ / อายุยืน", shortLabel: "สุขภาพ", desc: "ร่มเย็นเป็นสุข แคล้วคลาดโรคภัย" },
  { id: "love", label: "ความรัก / เสน่ห์", shortLabel: "ความรัก", desc: "สัมพันธ์ราบรื่น มิตรไมตรีดี" },
  { id: "progress", label: "เสริมดวง / พลิกชีวิต / กันชง", shortLabel: "เสริมดวง", desc: "หนุนดวงชะตา ผ่านอุปสรรค" },
  { id: "wisdom", label: "สติปัญญา / การเรียน", shortLabel: "สติปัญญา", desc: "สมาธิดี การตัดสินใจแม่นยำ" },
];

export function getBlessingById(id: string): BlessingAspect | undefined {
  return BLESSING_ASPECTS.find((b) => b.id === id);
}

const DAY_GUIDANCE: Record<
  number,
  {
    name: string;
    colorName: string;
    colorHex: string;
    recommendedBlessings: string[];
    recommendedMaterials: string[];
    styleNote: string;
  }
> = {
  0: {
    name: "วันอาทิตย์",
    colorName: "สีแดง / ทอง / ส้ม",
    colorHex: "#D4472C",
    recommendedBlessings: ["career", "protection"],
    recommendedMaterials: ["เนื้อทองแดง", "เนื้อทองผสม", "เนื้อทองคำ", "เนื้อดิน"],
    styleNote: "ตามความเชื่อไทย เหมาะกับพระพิมพ์ทรงสง่า เนื้อโลหะสีอบอุ่นหรือเนื้อดิน เสริมบารมีและอำนาจ",
  },
  1: {
    name: "วันจันทร์",
    colorName: "สีเหลือง / ขาว / ครีม",
    colorHex: "#C9A227",
    recommendedBlessings: ["metta", "wealth"],
    recommendedMaterials: ["เนื้อผง", "เนื้อเงิน", "เนื้อทองผสม", "เนื้อว่าน"],
    styleNote: "เหมาะกับพระเนื้อผงหรือเนื้อเงินที่มีพุทธคุณด้านเมตตามหานิยม เจรจา และเสน่ห์",
  },
  2: {
    name: "วันอังคาร",
    colorName: "สีชมพู / แดงอ่อน",
    colorHex: "#C86B85",
    recommendedBlessings: ["protection", "career"],
    recommendedMaterials: ["เนื้อชิน", "เนื้อทองแดง", "เนื้อนวะโลหะ", "เนื้ออัลปาก้า"],
    styleNote: "เหมาะกับพระเหรียญ พระกริ่ง หรือเนื้อโลหะเข้ม เสริมความมั่นคง แคล้วคลาด และความกล้า",
  },
  3: {
    name: "วันพุธ",
    colorName: "สีเขียว / หยก",
    colorHex: "#3D6B48",
    recommendedBlessings: ["metta", "wealth"],
    recommendedMaterials: ["เนื้อว่าน", "เนื้อผง", "เนื้อทองผสม", "เนื้อดิน"],
    styleNote: "เหมาะกับพระเนื้อว่านหรือเนื้อผงที่เน้นด้านการค้าขาย การสื่อสาร และโชคลาภ",
  },
  4: {
    name: "วันพฤหัสบดี",
    colorName: "สีส้ม / ทอง / น้ำตาลอ่อน",
    colorHex: "#B86B2B",
    recommendedBlessings: ["wisdom", "career"],
    recommendedMaterials: ["เนื้อผง", "เนื้อดิน", "เนื้อว่าน", "เนื้อทองคำ"],
    styleNote: "เหมาะกับพระสายกรรมฐาน พระสมเด็จ หรือพระเนื้อผง เสริมปัญญา ความน่าเชื่อถือ และผู้ใหญ่อุปถัมภ์",
  },
  5: {
    name: "วันศุกร์",
    colorName: "สีฟ้า / น้ำเงินอ่อน",
    colorHex: "#077187",
    recommendedBlessings: ["love", "wealth"],
    recommendedMaterials: ["เนื้อเงิน", "เนื้อผง", "เนื้ออัลปาก้า", "เนื้อทองแดง"],
    styleNote: "เหมาะกับพระปิดตาหรือเหรียญคณาจารย์สายเมตตา เนื้อเงินหรือเนื้อผง เสริมเสน่ห์และทรัพย์สิน",
  },
  6: {
    name: "วันเสาร์",
    colorName: "สีม่วง / ดำ / เทาเข้ม",
    colorHex: "#3F3D4A",
    recommendedBlessings: ["progress", "protection"],
    recommendedMaterials: ["เนื้อนวะโลหะ", "เนื้อชิน", "เนื้อทองแดง", "เนื้อผง"],
    styleNote: "เหมาะกับพระปางนาคปรก พระเนื้อชิน หรือเนื้อนวะโลหะ เสริมความหนักแน่น คุ้มครองดวง และกันอุปสรรค",
  },
};

const YEAR_ANIMALS = [
  "ชวด (หนู)",
  "ฉลู (วัว)",
  "ขาล (เสือ)",
  "เถาะ (กระต่าย)",
  "มะโรง (งูใหญ่)",
  "มะเส็ง (งูเล็ก)",
  "มะเมีย (ม้า)",
  "มะแม (แพะ)",
  "วอก (ลิง)",
  "ระกา (ไก่)",
  "จอ (สุนัข)",
  "กุน (หมู)",
];

function getThaiZodiacSign(day: number, month: number): { name: string; element: string } {
  const md = month * 100 + day;
  if (md >= 115 && md <= 212) return { name: "ราศีมังกร", element: "ธาตุดิน" };
  if (md >= 213 && md <= 314) return { name: "ราศีกุมภ์", element: "ธาตุลม" };
  if (md >= 315 && md <= 412) return { name: "ราศีมีน", element: "ธาตุน้ำ" };
  if (md >= 413 && md <= 514) return { name: "ราศีเมษ", element: "ธาตุไฟ" };
  if (md >= 515 && md <= 614) return { name: "ราศีพฤษภ", element: "ธาตุดิน" };
  if (md >= 615 && md <= 716) return { name: "ราศีเมถุน", element: "ธาตุลม" };
  if (md >= 717 && md <= 816) return { name: "ราศีกรกฎ", element: "ธาตุน้ำ" };
  if (md >= 817 && md <= 916) return { name: "ราศีสิงห์", element: "ธาตุไฟ" };
  if (md >= 917 && md <= 1016) return { name: "ราศีกันย์", element: "ธาตุดิน" };
  if (md >= 1017 && md <= 1115) return { name: "ราศีตุล", element: "ธาตุลม" };
  if (md >= 1116 && md <= 1215) return { name: "ราศีพิจิก", element: "ธาตุน้ำ" };
  return { name: "ราศีธนู", element: "ธาตุไฟ" };
}

export interface BirthMatchResult {
  dayName: string;
  colorName: string;
  colorHex: string;
  zodiacName: string;
  element: string;
  yearAnimal: string;
  recommendedBlessings: BlessingAspect[];
  recommendedMaterials: string[];
  styleNote: string;
}

export function calculateBirthMatch(input: {
  day: number;
  month: number;
  yearBe: number;
}): BirthMatchResult | null {
  const { day, month, yearBe } = input;
  const yearCe = yearBe - 543;
  if (yearCe < 1900 || yearCe > 2030 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const dateObj = new Date(yearCe, month - 1, day);
  if (dateObj.getMonth() !== month - 1 || dateObj.getDate() !== day) {
    return null;
  }

  const dayOfWeek = dateObj.getDay();
  const guide = DAY_GUIDANCE[dayOfWeek] ?? DAY_GUIDANCE[0];
  const zodiac = getThaiZodiacSign(day, month);
  // 1900 CE was Year of the Rat (ชวด = index 0)
  const animalIndex = (((yearCe - 1900) % 12) + 12) % 12;

  return {
    dayName: guide.name,
    colorName: guide.colorName,
    colorHex: guide.colorHex,
    zodiacName: zodiac.name,
    element: zodiac.element,
    yearAnimal: `ปี${YEAR_ANIMALS[animalIndex]}`,
    recommendedBlessings: guide.recommendedBlessings
      .map((id) => getBlessingById(id))
      .filter((x): x is BlessingAspect => Boolean(x)),
    recommendedMaterials: guide.recommendedMaterials,
    styleNote: guide.styleNote,
  };
}
