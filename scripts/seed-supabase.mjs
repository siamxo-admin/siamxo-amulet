import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const bucketName = process.env.NEXT_PUBLIC_STORAGE_BUCKET || "siamxo-media";

if (!url || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const ENTITIES = [
  // 14 Categories
  { slug: "phra-somdej", name_th: "พระสมเด็จ", name_en: "Phra Somdej", entity_type: "category", region: "ภาคกลาง", aliases: ["สมเด็จ", "วัดระฆัง", "บางขุนพรหม", "เกศไชโย"], is_popular: true, listing_count: 0 },
  { slug: "phra-kru", name_th: "พระกรุ / พระเก่า", name_en: "Ancient & Krue Amulets", entity_type: "category", region: "ทุกภาค", aliases: ["พระกรุ", "พระเก่า", "เบญจภาคี", "พระรอด", "พระซุ้มกอ", "พระนางพญา", "พระผงสุพรรณ", "พระท่ากระดาน", "ขุนแผนกรุ"], is_popular: true, listing_count: 0 },
  { slug: "phra-pidta", name_th: "พระปิดตา", name_en: "Phra Pidta", entity_type: "category", region: "ภาคกลาง", aliases: ["ปิดตา", "จัมโบ้", "ปลดหนี้", "หลวงปู่โต๊ะ"], is_popular: true, listing_count: 0 },
  { slug: "rian-kanajarn", name_th: "เหรียญคณาจารย์ / เหรียญรูปเหมือน", name_en: "Monk Portrait Coins", entity_type: "category", region: "ภาคกลาง", aliases: ["เหรียญรูปเหมือน", "เหรียญคณาจารย์", "เหรียญเสมา", "เหรียญหล่อ", "เหรียญปั๊ม", "เหรียญ"], is_popular: true, listing_count: 0 },
  { slug: "phra-kring", name_th: "พระกริ่ง / พระชัยวัฒน์", name_en: "Phra Kring", entity_type: "category", region: "ภาคกลาง", aliases: ["พระกริ่ง", "พระชัยวัฒน์", "พระชัย", "กริ่ง"], is_popular: false, listing_count: 0 },
  { slug: "phra-phong", name_th: "พระเนื้อผง / ดิน / ว่าน", name_en: "Powder & Clay Amulets", entity_type: "category", region: "ภาคกลาง", aliases: ["เนื้อผง", "เนื้อดิน", "เนื้อว่าน", "พระผง", "ขุนแผน"], is_popular: false, listing_count: 0 },
  { slug: "roop-lor", name_th: "รูปหล่อ / ลอยองค์", name_en: "Cast Statuettes", entity_type: "category", region: "ภาคกลาง", aliases: ["รูปหล่อ", "ลอยองค์", "หล่อโบราณ", "หล่อฉีด"], is_popular: false, listing_count: 0 },
  { slug: "phra-bucha", name_th: "พระบูชา", name_en: "Altar Statues", entity_type: "category", region: "ภาคกลาง", aliases: ["พระบูชา", "หน้าตัก", "พระประธาน"], is_popular: false, listing_count: 0 },
  { slug: "kruang-rang", name_th: "เครื่องราง / ของขลัง", name_en: "Talismans", entity_type: "category", region: "ทุกภาค", aliases: ["ตะกรุด", "เบี้ยแก้", "มีดหมอ", "ปลัดขิก", "เสือ", "สิงห์", "ราหู", "ลูกอม", "หินมงคล"], is_popular: false, listing_count: 0 },
  { slug: "phayant-locket", name_th: "ผ้ายันต์ / รูปถ่าย / ล็อกเก็ต", name_en: "Yantra Cloth & Lockets", entity_type: "category", region: "ทุกภาค", aliases: ["ผ้ายันต์", "รูปถ่าย", "ภาพถ่าย", "ล็อกเก็ต", "ล็อคเก็ต", "ซีเปีย"], is_popular: false, listing_count: 0 },
  { slug: "ong-thep", name_th: "องค์เทพ / เทวรูป", name_en: "Sacred Deities", entity_type: "category", region: "ทุกภาค", aliases: ["พระพิฆเนศ", "พิฆเนศ", "ท้าวเวสสุวรรณ", "เวสสุวรรณ", "พญาครุฑ", "ครุฑ", "พญานาค", "พระพรหม", "พระแม่ลักษมี", "กวนอู", "ไฉ่ซิงเอี๊ย", "เทวรูป"], is_popular: true, listing_count: 0 },
  { slug: "phutthasin", name_th: "งานพุทธศิลป์", name_en: "Buddhist Art", entity_type: "category", region: "ทุกภาค", aliases: ["พุทธศิลป์", "art amulet", "เหรียญอาร์ต", "งานหล่อพุทธศิลป์", "ลิมิเต็ด"], is_popular: false, listing_count: 0 },
  { slug: "accessories", name_th: "อุปกรณ์พระเครื่อง", name_en: "Amulet Accessories", entity_type: "category", region: "ทุกภาค", aliases: ["กรอบพระ", "ตลับทอง", "ตลับเงิน", "สร้อยพระ", "กล้องส่องพระ", "กล่องเก็บพระ", "ถาดกำมะหยี่"], is_popular: false, listing_count: 0 },
  { slug: "others", name_th: "อื่นๆ", name_en: "Other Collectibles", entity_type: "category", region: "ทุกภาค", aliases: ["หนังสือพระ", "จีวร", "ย่าม", "อื่นๆ"], is_popular: false, listing_count: 0 },
  // 12 Top Monks
  { slug: "luang-pu-thuat", name_th: "หลวงปู่ทวด", name_en: "Luang Pu Thuat", entity_type: "monk", region: "ภาคใต้", aliases: ["ลป.ทวด", "วัดช้างให้", "เหยียบน้ำทะเลจืด", "หลังเตารีด"], is_popular: true, listing_count: 0 },
  { slug: "luang-phor-koon", name_th: "หลวงพ่อคูณ", name_en: "Luang Phor Koon", entity_type: "monk", region: "ภาคอีสาน", aliases: ["ลพ.คูณ", "วัดบ้านไร่", "คูณ ปริสุทโธ"], is_popular: true, listing_count: 0 },
  { slug: "luang-phor-ngern", name_th: "หลวงพ่อเงิน", name_en: "Luang Phor Ngern", entity_type: "monk", region: "ภาคเหนือ", aliases: ["ลพ.เงิน", "บางคลาน", "วัดบางคลาน", "พิจิตร"], is_popular: true, listing_count: 0 },
  { slug: "luang-pu-toh", name_th: "หลวงปู่โต๊ะ", name_en: "Luang Pu Toh", entity_type: "monk", region: "ภาคกลาง", aliases: ["ลป.โต๊ะ", "วัดประดู่ฉิมพลี", "ปิดตาปลดหนี้", "จัมโบ้"], is_popular: false, listing_count: 0 },
  { slug: "luang-phor-kuay", name_th: "หลวงพ่อกวย", name_en: "Luang Phor Kuay", entity_type: "monk", region: "ภาคกลาง", aliases: ["ลพ.กวย", "วัดโฆสิตาราม", "แหวกม่าน", "หลังหนุมาน"], is_popular: false, listing_count: 0 },
  { slug: "luang-pu-mun", name_th: "หลวงปู่หมุน", name_en: "Luang Pu Mun", entity_type: "monk", region: "ภาคอีสาน", aliases: ["ลป.หมุน", "วัดบ้านจาน", "เจริญลาภ", "หมุนเงินหมุนทอง"], is_popular: false, listing_count: 0 },
  { slug: "luang-phor-ruay", name_th: "หลวงพ่อรวย", name_en: "Luang Phor Ruay", entity_type: "monk", region: "ภาคกลาง", aliases: ["ลพ.รวย", "วัดตะโก", "เลสหลวงพ่อรวย", "รวยเจริญสุข"], is_popular: false, listing_count: 0 },
  { slug: "luang-pu-sila", name_th: "หลวงปู่ศิลา", name_en: "Luang Pu Sila", entity_type: "monk", region: "ภาคอีสาน", aliases: ["ลป.ศิลา", "พระธาตุหมื่นหิน", "หลวงปู่มหาศิลา"], is_popular: false, listing_count: 0 },
  { slug: "luang-pu-tim", name_th: "หลวงปู่ทิม", name_en: "Luang Pu Tim", entity_type: "monk", region: "ภาคตะวันออก", aliases: ["ลป.ทิม", "วัดละหารไร่", "ขุนแผนผงพรายกุมาร", "กริ่งชินบัญชร"], is_popular: false, listing_count: 0 },
  { slug: "luang-phor-derm", name_th: "หลวงพ่อเดิม", name_en: "Luang Phor Derm", entity_type: "monk", region: "ภาคกลาง", aliases: ["ลพ.เดิม", "วัดหนองโพ", "มีดหมอหลวงพ่อเดิม", "สิงห์งาแกะ"], is_popular: false, listing_count: 0 },
  { slug: "luang-phor-parn", name_th: "หลวงพ่อปาน", name_en: "Luang Phor Parn", entity_type: "monk", region: "ภาคกลาง", aliases: ["ลพ.ปาน", "วัดบางนมโค", "ทรงสัตว์", "ขี่ไก่", "ขี่ครุฑ"], is_popular: false, listing_count: 0 },
  { slug: "luang-phor-sothorn", name_th: "หลวงพ่อโสธร", name_en: "Luang Phor Sothorn", entity_type: "monk", region: "ภาคตะวันออก", aliases: ["ลพ.โสธร", "วัดโสธร", "วัดโสธรวราราม", "แปดริ้ว"], is_popular: false, listing_count: 0 },
];

async function main() {
  console.log("1. Checking Storage bucket:", bucketName);
  const { data: buckets, error: listErr } = await supabase.storage.listBuckets();
  if (listErr) throw new Error(`Storage listBuckets failed: ${listErr.message}`);

  if (!buckets.some((b) => b.name === bucketName)) {
    const { error: createErr } = await supabase.storage.createBucket(bucketName, {
      public: true,
      fileSizeLimit: 8 * 1024 * 1024,
      allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
    });
    if (createErr) throw new Error(`Storage createBucket failed: ${createErr.message}`);
    console.log("   -> Created public bucket:", bucketName);
  } else {
    console.log("   -> Bucket already exists:", bucketName);
  }

  console.log("2. Upserting vertical: amulet");
  const { data: vertical, error: vErr } = await supabase
    .from("verticals")
    .upsert(
      {
        slug: "amulet",
        name_th: "พระเครื่อง",
        route_base: "/amulet",
      },
      { onConflict: "slug" }
    )
    .select("id, slug")
    .single();
  if (vErr) throw new Error(`Vertical upsert failed: ${vErr.message}`);
  console.log("   -> Vertical ID:", vertical.id);

  console.log("3. Upserting catalog_entities:", ENTITIES.length);
  const rows = ENTITIES.map((e) => ({
    ...e,
    vertical_id: vertical.id,
  }));
  const { data: seeded, error: eErr } = await supabase
    .from("catalog_entities")
    .upsert(rows, { onConflict: "vertical_id,slug" })
    .select("slug");
  if (eErr) throw new Error(`Entities upsert failed: ${eErr.message}`);
  console.log("   -> Upserted entities:", seeded.length);

  console.log("Done! Supabase is connected, bucket is ready, and amulet taxonomy is seeded.");
}

main().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
