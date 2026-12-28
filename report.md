# SiamXO — Use Case Coverage & Gap Analysis Report

วันที่ตรวจประเมิน: 29 ธันวาคม 2569  
ขอบเขตการตรวจ: ตรวจสอบ **96 Use Cases** จาก [USE_CASES.md](./USE_CASES.md) เทียบกับโค้ดจริงในโปรเจกต์, ตารางฐานข้อมูลจริง 16 ตารางบน Supabase (`siamxo-amulet-db`) และแผนงานใน [Roadmap.md](./Roadmap.md)

---

## 1. ภาพรวมผลการตรวจ (Executive Summary)

| สถานะ | จำนวน Use Cases | ความหมาย |
| :--- | :---: | :--- |
| ✅ **พร้อมใช้งานแล้ว (Done)** | **34** | มีทั้งหน้า UI, Backend API และฐานข้อมูลจริงทำงานครบ |
| ⚠️ **ทำไว้บางส่วน / มีช่องโหว่ (Partial / Bug)** | **16** | มีหน้าหรือหลังบ้านบางส่วนแล้ว แต่ยังขาดตัวกันสแปม, เชื่อมข้อมูลไม่ครบ หรือยังมีจุดหลุด |
| 🗓️ **ยังไม่ได้ทำ — อยู่ใน Roadmap แล้ว** | **34** | วางแผนไว้แล้วใน [Roadmap.md](./Roadmap.md) (Phase 1–5) |
| 🆕 **ช่องโหว่ใหม่ที่เพิ่งพบ (ยังไม่มีใน Roadmap!)** | **12** | จุดสำคัญที่เพิ่งเจอจากการไล่ Use Cases + ตรวจโค้ดจริง ควรเพิ่มเข้า Roadmap ทันที |
| **รวมทั้งหมด** | **96** | ครอบคลุมทั้ง 10 บทบาทผู้ใช้งาน |

> **สรุปสั้นๆ สำหรับผู้ก่อตั้ง:** แกนหลักของตลาดพระ (`ลงขาย + แต่งรูป + AI สแกน + จัดชุด Bundle + แพ็กเกจ 4 ระดับ + PromptPay QR + KYC กล้องสด + รายงาน/อุทธรณ์`) **แข็งแรงมากและเสร็จไปแล้วเกือบ 40%** แต่ก่อนเปิดรับคนจริง มี **"ช่องโหว่ด่วนด้านความปลอดภัย/ต้นทุน API/การแชร์ลิงก์"** ที่ต้องอุดก่อน และมีส่วน **Admin Backoffice + ระบบช่างที่ขายของสำเร็จรูปด้วย** ที่ต้องวางโครงสร้างให้ชัดครับ

---

## 2. 🚨 12 ช่องโหว่ใหม่ที่เพิ่งค้นพบ (ยังไม่ได้ลง Roadmap!)

รายการเหล่านี้ตรวจเจอจากโค้ดและฐานข้อมูลจริงคืนนี้ เรียงตามความสำคัญ:

| # | ระดับความเร่งด่วน | ช่องโหว่ที่พบในโค้ดจริง | ผลกระทบถ้าปล่อยไว้ | วิธีแก้ที่แนะนำ |
| :-: | :---: | :--- | :--- | :--- |
| **1** | 🔴 วิกฤต | **`/api/ai/script` เปิดสาธารณะ 100% (ไม่มี Login Check + ไม่มี Rate Limit)** และ `/api/ai/scan` ยังไม่มี Rate Limit | บอทหรือผู้ไม่หวังดียิง POST ใส่ API รัวๆ จนค่า Gemini API พุ่งเกินงบ | บังคับ Login ใน `/api/ai/script` + ทำ Rate Limit ต่อ IP/User/Tier ทั้ง 2 endpoint |
| **2** | 🔴 วิกฤต | **ไม่มีคูลดาวน์การกด "ดันประกาศ" (Bump Cooldown)** ใน `PATCH /api/listings/[id]` | ผู้ใช้ Free กดดันประกาศรัวๆ ทุก 10 วินาทีเพื่อยึดอันดับ 1 ของตลาดตลอดเวลา | เช็ก `last_bumped_at` หลังบ้าน: Free ดันได้ทุก 24 ชม., Pro+ ทุก 8–12 ชม. |
| **3** | 🔴 สูงมาก | **ไม่มี `openGraph.images` ใน `/item/[id]`, `/bundles/[id]`, `/shop/[slug]`** | เวลาร้านแชร์ลิงก์ลงกลุ่ม LINE หรือ Facebook **ไม่ขึ้นรูปพระปก** (ขึ้นแค่ตัวหนังสือโล่งๆ) เสียโอกาสคลิกมหาศาล | เพิ่ม `openGraph.images` + `twitter.images` ดึงรูปปกจริง (`listing.media[0].url`) ใน `generateMetadata` |
| **4** | 🔴 สูงมาก | **`/api/kyc` ยังไม่เช็ก `id_card_hash` ซ้ำกับบัญชีที่ถูกแบน (`suspended`) หรือบัญชีที่ `verified` แล้ว** | มิจฉาชีพที่โดนแบนสามารถสมัคร Gmail ใหม่แล้วยื่นบัตรประชาชนใบเดิมเพื่อกลับมาขอ KYC ใหม่ได้ | ก่อนบันทึกใน `/api/kyc` ค้นหา `id_card_hash` ใน `profiles` หากซ้ำบัญชี `suspended` → บล็อกทันที, หากซ้ำบัญชี `verified` → แจ้งธงแดงเตือน Admin |
| **5** | 🟠 สูง | **ไม่มีหน้า `not-found.tsx` (404) และ `error.tsx` (500) ภาษาไทย** | ลูกค้ากดลิงก์พระที่ถูกลบหรือพิมพ์ URL ผิดจะเจอหน้า 404 ภาษาอังกฤษดิบๆ ของ Next.js | สร้าง `src/app/not-found.tsx` และ `src/app/error.tsx` ภาษาไทย พร้อมปุ่มกลับตลาดพระ |
| **6** | 🟠 สูง | **`sitemap.ts` ขาด `/bundles`, `/bundles/[id]`, `/pricing` และ `robots.ts` ยังไม่ได้กัน `/match`** | Google ไม่เก็บหน้าชุดโปรโมชันและหน้าราคา + อาจเผลอไต่เข้า `/match` ที่ซ่อนไว้ | อัปเดต `src/app/sitemap.ts` ดึง Active Bundles + เพิ่ม `/pricing`, `/bundles` และเพิ่ม `disallow: "/match"` ใน `robots.ts` |
| **7** | 🟠 สูง | **โมเดล "ช่างขายของสำเร็จรูปด้วย" (สินค้ามีหลายชิ้น vs พระ 1 องค์)** | กรอบพระ/กล่องเก็บพระ 1 แบบมีขาย **20 ใบ** แต่ระบบปัจจุบันออกแบบมาสำหรับพระ 1 องค์ (พอกด "ปิดการขาย" คือหายหมด ต้องลงใหม่ทุกครั้ง!) | เพิ่มคอลัมน์ `stock_qty` (default `1`, optional `>1` สำหรับหมวด `accessories`) + ปุ่ม `-1` หรือ `"มีสินค้าพร้อมส่ง"` |
| **8** | 🟡 กลาง | **แก้ไขชุด Bundle ที่มีอยู่แล้วไม่ได้ใน UI (`/dashboard/bundles`)** | Backend `PATCH /api/bundles/[id]` เขียนรองรับแก้ชื่อ/ราคาไว้แล้ว แต่หน้า UI ยังไม่มีปุ่ม "แก้ไข" (ต้องลบแล้วสร้างใหม่) | เพิ่มปุ่ม "แก้ไขชุด" ใน `BundleManagerClient.tsx` |
| **9** | 🟡 กลาง | **`/api/alerts` (`stock_alerts`) รับคำขอลงฐานข้อมูล แต่ไม่มีระบบแจ้งเตือนจริง** | ลูกค้าฝาก LINE/อีเมลไว้ตามหาพระ แต่พอมีคนมาลงจริงระบบไม่เคยส่งแจ้งเตือน (Dead-end UX) | ผูก Trigger หลัง `POST /api/listings` ให้จับคู่ `stock_alerts` แล้วส่งแจ้งเตือน (หรือซ่อนฟอร์มไว้ก่อนจนกว่าจะทำระบบส่งแจ้งเตือน) |
| **10** | 🟡 กลาง | **ยังไม่มีระบบขอลบบัญชี / Export ข้อมูลตาม PDPA** | ในหน้า `/privacy` ระบุสิทธิ์ตาม PDPA ไว้แล้ว แต่ยังไม่มีปุ่มให้ผู้ใช้กดยื่นคำขอใน `/dashboard/settings` | เพิ่มปุ่ม "ขอลบบัญชี" ใน `/dashboard/settings` (ล้างข้อมูลส่วนตัวสาธารณะ/ปิดบัญชี แต่คง Audit Log ตามอายุความกฎหมาย) |
| **11** | 🟡 กลาง | **ยังไม่มีกฎชัดเจนเวลาอัปเกรดกลางรอบ (Pro → Premium) และหน้า `/dashboard/billing`** | ปัจจุบัน `api/admin/payments` จะรีเซ็ตวันนับใหม่หากเปลี่ยนจาก `pro` เป็น `premium` (วันคงเหลือของ Pro หายไป) และไม่มีหน้าสรุปใบเสร็จ/ประวัติการเงินแยกชัด | เพิ่ม logic ชดเชยวันคงเหลือหรือแจ้งเตือนชัด + เพิ่มแท็บ/หน้า `/dashboard/billing` |
| **12** | 🟢 ระยะยาว | **ไฟล์รูปขยะค้างใน Storage (Orphaned Media) & ยังไม่มีป้าย QR ตั้งตู้หน้าร้าน (Standee)** | เวลาลบ/เปลี่ยนรูป รูปเก่าใน `siamxo-media` ไม่ถูกลบออก + เสียโอกาสไวรัลออฟไลน์ในสนามพระ | เพิ่ม Storage cleanup ใน Cron 90 วัน + ทำปุ่มดาวน์โหลด **ป้าย QR หน้าร้านขนาด A5** ใน `/dashboard` |

---

## 3. 🗄️ ตรวจพบตารางฐานข้อมูลที่ "สร้างไว้แล้ว แต่ยังไม่ได้ต่อใช้งาน!"

จากการตรวจฐานข้อมูล Supabase จริง (`16 ตาราง`) พบว่ามี **5 ตารางที่พร้อมอยู่แล้วใน DB** แค่รอทำ API/UI มาเชื่อมได้เลย (ไม่ต้องออกแบบตารางใหม่!):

| ตารางใน Supabase | คอลัมน์ที่มีอยู่แล้ว | สถานะปัจจุบัน | ใช้ต่อยอดงานอะไรได้ทันที |
| :--- | :--- | :--- | :--- |
| **`knowledge_articles`** | `slug, title, excerpt, content_md, faq_json, read_time_minutes, published_at` | สร้างแล้วแต่ยังว่าง (หน้า `/knowledge` ยังอ่านไฟล์ Mock) | ทำ **CMS บทความ `/admin/articles`** ได้เลยทันที! |
| **`reviews`** | `seller_id, reviewer_id, listing_id, rating, comment` | สร้างแล้วแต่ยังว่าง (หน้า `/shop` ยังอ่าน `MOCK_REVIEWS`) | ทำ **ระบบรีวิวจริง** ได้เลย! |
| **`credit_transactions`** | `user_id, amount_thb, tx_type, ref_listing_id, slip_r2_key, verified_at` | สร้างแล้วแต่ยังไม่เชื่อม | ทำ **ระบบเครดิตดันประกาศเด่น (Add-on)** |
| **`boost_schedules`** | `listing_id, interval_hours, next_run_at, remaining_runs, status` | สร้างแล้วแต่ยังไม่เชื่อม | ทำ **Auto-Boost ตั้งเวลาดันอัตโนมัติ** (ชน ENNXO ตรงๆ!) |
| **`stock_alerts`** | `vertical_slug, entity_slug, query_hint, contact_channel, status` | `/api/alerts` เขียนลงได้แล้ว แต่ยังไม่มีคนส่งแจ้งเตือน | ทำ **ระบบแจ้งเตือนเมื่อมีพระตรงรุ่นมาลง** |

*(หมายเหตุ: คอลัมน์ `listing_media.image_embedding` และ `listings.text_embedding` ก็ถูกสร้างรอไว้ใน DB แล้วเช่นกัน พร้อมสำหรับ AI Visual Search ใน Phase 5!)*

---

## 4. สถาปัตยกรรมแนะนำสำหรับ "ร้านช่างที่ขายกรอบ/กล่องสำเร็จรูปด้วย" (Hybrid Artisan Shop)

จากที่คุณเสริมไอเดียว่า **"ช่างเขาก็อยากขายสินค้าที่ทำเสร็จแล้วด้วย เช่น กรอบพระ กล่องเก็บพระ"** — นี่คือโครงสร้างที่สะอาดที่สุดโดยไม่ทำให้ตลาดพระปนมั่ว:

### A. แยก "สินค้าพร้อมส่ง" vs "งานสั่งทำ/บริการ" ในร้านเดียวกัน
- **1 ร้าน = 1 โปรไฟล์ (`profiles`)** เพิ่มคอลัมน์ `shop_type`:
  - `'amulet'` — ร้านขายพระเครื่อง (ค่าเริ่มต้น)
  - `'service'` — ร้านช่าง/บริการ (เช่น เลี่ยมกรอบ, ซ่อมพระ, ถ่ายรูป, ออกบัตร)
  - `'both'` — ทำทั้ง 2 อย่าง (เช่น ช่างเลี่ยมกรอบที่ขายกรอบ/กล่อง/สร้อยสำเร็จรูป หรือขายพระด้วย)
- **สินค้าพร้อมส่ง (กรอบพระ, ตลับ, กล่องเก็บพระ, สร้อย, แหนบ):**
  - ใช้ระบบลงขาย `/sell` เดิมได้เลยในหมวด **`อุปกรณ์พระเครื่อง` (`accessories`)**!
  - **สิ่งเดียวที่ต้องเพิ่ม:** คอลัมน์ `stock_qty` (`integer default 1`) — หากเป็นหมวด `accessories` ให้ผู้ขายใส่จำนวนชิ้นที่มีได้ (เช่น `20 ชิ้น` หรือ `สั่งทำได้ตลอด`) เวลาขายได้ 1 ชิ้นไม่ต้องปิดประกาศทั้งอัน!
- **งานบริการรับสั่งทำ (เลี่ยมกันน้ำ, เลี่ยมทอง, ซ่อมพระ, ถ่ายรูปพระ):**
  - สร้างตารางใหม่ **`service_profiles`** (ผูก `profile_id` 1:1) เก็บ: `service_categories[]`, `starting_price_thb`, `turnaround_text` (เช่น "รอรับได้เลย 30 นาที"), `accepts_mail_in` (รับส่งพัสดุไหม), `has_walk_in` (มีหน้าร้านไหม), `portfolio_media jsonb` (Free 4 รูป / Pro 12 รูป HD), `approval_status` (`pending` / `approved` / `rejected`), `featured_province_until` (สำหรับสปอนเซอร์ปักหมุดจังหวัด)

### B. การแสดงผลบนหน้า `/shop/[slug]` (หน้าร้านเดียวจบ!)
- ถ้าร้านเป็น `'amulet'` → แสดงรายการพระเครื่องเหมือนเดิม
- ถ้าร้านเป็น `'service'` → แสดง **หน้าบริการช่าง & แกลเลอรีผลงาน** + แผนที่ Google Maps เป็นหลัก (ถ้าเขาลงขายกรอบ/กล่องสำเร็จรูปด้วย จะขึ้นแท็บที่ 2 **`สินค้าพร้อมส่ง (กรอบ/กล่อง/อุปกรณ์)`** ให้ลูกค้ากดสั่งซื้อพร้อมกันได้เลย!)
- ถ้าร้านเป็น `'both'` → แสดง 2 แท็บสะอาดๆ บน `/shop/[slug]`: **`สินค้าพร้อมส่ง`** | **`งานบริการ & ผลงานช่าง`**

### C. โควตาแพ็กเกจสำหรับร้านช่าง (ใช้ Free / Pro เดิมได้เลย!)
- **Free ช่าง (`฿0`):** โปรไฟล์งานบริการ + **4 รูปผลงาน** + ลงขายสินค้าสำเร็จรูป (กรอบ/กล่อง) ได้ตามโควตา Free (`15 ชิ้น` ช่วงเปิดตัว / `4 ชิ้น` ปกติ)
- **Pro ช่าง (`฿199/เดือน`):** **12 รูปผลงาน HD + กล้องซูมดูลายแกะสลัก** + ลงขายกรอบ/กล่อง/พระได้ **50 รายการ** + **ปักหมุดแผนที่ Google Maps** + **ปกหน้าร้าน** + **ไร้โฆษณา** + จัดชุด Bundle (เช่น จับคู่กล่องเก็บพระ + สร้อย + แหนบ ขายลดราคา!)

---

## 5. ตารางตรวจสอบครบทุก 96 Use Cases (Full Coverage Matrix)

> สัญลักษณ์: `✅ Done` = พร้อมใช้ | `⚠️ Partial` = ทำบางส่วน/มีช่องโหว่ | `🗓️ Roadmap` = อยู่ใน Roadmap แล้ว | `🆕 New Gap` = ช่องโหว่ใหม่ยังไม่มีใน Roadmap

### กลุ่ม 1: Guest / New User (`UC-G01` – `UC-G10`)
| ID | Use Case | สถานะ | Frontend / Page | Backend / DB | สิ่งที่ต้องทำเพิ่ม |
| :--- | :--- | :---: | :--- | :--- | :--- |
| UC-G01 | เข้าชมหน้าแรก & หมวดหมู่ | ✅ Done | `/` | `fetchListingsWithFallback` | — |
| UC-G02 | สมัครสมาชิกด้วย LINE | ✅ Done | `/login` | `/api/auth/line/*` | ตั้ง Callback `siamxo.com` ตอนขึ้นโดเมนจริง |
| UC-G03 | สมัครสมาชิกด้วย Google | ✅ Done | `/login` | `/api/auth/google/*` | เพิ่ม Env บน Vercel + Publish OAuth App |
| UC-G04 | กันชื่อร้านซ้ำตอนสมัคร | ✅ Done | อัตโนมัติ | `unique-name.ts` + DB unique | — |
| UC-G05 | กรอก `/sell` ก่อนล็อกอิน | ✅ Done | `/sell` | IndexedDB `sell-draft-db.ts` | — |
| UC-G06 | สแกนรูปพระฟรี (`/scan`) | ⚠️ Partial | `/scan` | `/api/ai/scan` | **เพิ่ม Rate Limit กันบอทยิง API** |
| UC-G07 | ดูแพ็กเกจและราคา (`/pricing`) | ✅ Done | `/pricing` | `plans.ts` | ตั้งค่า `PROMPTPAY_ID` ใน `.env` / Vercel |
| UC-G08 | อ่านบทความ (`/knowledge`) | ⚠️ Partial | `/knowledge`, `/knowledge/[slug]` | ยังอ่าน `mock-knowledge.ts` | เชื่อมตาราง `knowledge_articles` ที่มีอยู่แล้ว |
| UC-G09 | อ่านนโยบาย & เงื่อนไข | ✅ Done | `/privacy`, `/terms` | Static pages | ใส่ URL ลง LINE Console |
| UC-G10 | หน้า 404 / 500 ภาษาไทย | 🆕 New Gap | **ยังไม่มี `not-found.tsx` / `error.tsx`** | — | สร้างหน้า 404 และ Error ภาษาไทย |

### กลุ่ม 2: Buyer / Collector (`UC-B01` – `UC-B14`)
| ID | Use Case | สถานะ | Frontend / Page | Backend / DB | สิ่งที่ต้องทำเพิ่ม |
| :--- | :--- | :---: | :--- | :--- | :--- |
| UC-B01 | ค้นหา & กรองตลาดพระ | ✅ Done | `/amulet`, `MarketplaceBrowser` | `listings` + 2-axis filter | — |
| UC-B02 | หน้ารวมหมวด/พระเกจิ | ✅ Done | `/amulet/[slug]` | `catalog_entities` (26 รายการ) | — |
| UC-B03 | ส่องพระ + กล้อง Hover Zoom HD | ⚠️ Partial | `/item/[id]`, `ListingGallery` | `fetchListingByIdWithFallback` | **เพิ่มการนับ `view_count` จริง** |
| UC-B04 | ดูชุดโปรโมชัน (Bundle) | ✅ Done | `/bundles`, `/bundles/[id]`, `/item/[id]` | `bundles`, `bundle_items` | เพิ่ม `/bundles` เข้า `sitemap.ts` |
| UC-B05 | เปิดดูช่องทางติดต่อผู้ขาย | ⚠️ Partial | `SellerContactButtonGroup` | `profiles` + `ads.ts` | **เพิ่มการนับ `contact_click_count` จริง** |
| UC-B06 | แชร์ลิงก์ลง LINE/FB เห็นรูปปก | 🆕 New Gap | `generateMetadata` ยังขาด `images` | — | **เพิ่ม `openGraph.images` ใน `/item`, `/bundles`, `/shop`** |
| UC-B07 | ดูรายการที่กดหัวใจเก็บไว้ | 🗓️ Roadmap | ปุ่มหัวใจมีแล้ว แต่**ไม่มีหน้า `/favorites`** | ยังเก็บแค่ localStorage | สร้างหน้า `/favorites` (Phase 1 #6) |
| UC-B08 | ดูประวัติราคาปิดการขาย | ✅ Done | `/amulet?includeSold=1` | `listings` (`status='sold'`) | — |
| UC-B09 | ดูหน้าร้านค้า + Google Maps | ⚠️ Partial | `/shop/[slug]` | `fetchShopBySlugWithFallback` | ถอด `MOCK_REVIEWS` ออกก่อนเปิดตัว |
| UC-B10 | ตั้งแจ้งเตือนพระที่ตามหา | 🆕 New Gap | ฟอร์ม/API มี (`/api/alerts`) | `stock_alerts` เขียนลง DB แล้ว | **ยังไม่มีตัวส่งแจ้งเตือนจริงเมื่อมีพระมาลง** |
| UC-B11 | จับคู่พระตามวันเดือนปีเกิด | 🗓️ Roadmap | `/match` (ซ่อน `noindex` อยู่) | `amulet-auspicious.ts` | เปิดเมื่อครบ 100+ องค์ + กันใน `robots.ts` |
| UC-B12 | ค้นหาช่างเลี่ยมกรอบ/บริการ | 🗓️ Roadmap | **ยังไม่มี `/services`** | **ยังไม่มีตาราง `service_profiles`** | สร้างใน Phase 4 #18 |
| UC-B13 | เขียนรีวิวร้านค้า | 🗓️ Roadmap | ยังไม่มีฟอร์ม | ตาราง `reviews` มีใน DB แล้ว | สร้าง API + UI ใน Phase 4 #21 |
| UC-B14 | รายงานประกาศพร้อมหลักฐาน | ✅ Done | `/report` | `/api/reports` + `siamxo-evidence` | — |

### กลุ่ม 3: Member — Free Seller (`UC-S01` – `UC-S18`)
| ID | Use Case | สถานะ | Frontend / Page | Backend / DB | สิ่งที่ต้องทำเพิ่ม |
| :--- | :--- | :---: | :--- | :--- | :--- |
| UC-S01 | ตั้งค่าข้อมูลผู้ขาย | ✅ Done | `/dashboard/settings` | `/api/profile` | — |
| UC-S02 | อัปโหลด Avatar & Cover | ✅ Done | `DashboardProfileForm` | `/api/profile/media` | — |
| UC-S03 | เชื่อม/ยกเลิก LINE ↔ Google | ✅ Done | `LinkedAccountsCard` | `/api/auth/*/login`, `/unlink` | — |
| UC-S04 | ลงประกาศ + Guideline แต่งรูป | ✅ Done | `/sell`, `SellPhotoEditorModal` | `/api/listings`, `/api/upload` | — |
| UC-S05 | ส่งต่อผลจาก `/scan` มา `/sell` | ✅ Done | `/scan` → `/sell` | `scan-handoff.ts` | — |
| UC-S06 | สวิตช์เปิด/พัก, ปิดการขาย, ลบ | ✅ Done | `DashboardListingsManager` | `PATCH/DELETE /api/listings/[id]` | — |
| UC-S07 | แก้ไขรายละเอียด/รูปประกาศเดิม | 🗓️ Roadmap | **ยังไม่มี `/dashboard/edit/[id]`** | `PATCH /api/listings/[id]` ยังไม่รับ title/media | **Phase 1 #1 (ด่วนมาก!)** |
| UC-S08 | ดันประกาศ (Bump) | ⚠️ Partial | มีปุ่มใน `/dashboard` | `PATCH /api/listings/[id]` | **เพิ่มคูลดาวน์กันสแปม (24 ชม. / 8 ชม.)** |
| UC-S09 | การ์ดแชร์ QR Code | ⚠️ Partial | `/sell` ✅, `/item/[id]` ⚠️ (ยังเป็นกรอบ Mock) | Canvas + `qrcode` | **อัปเกรด `ShareCardGenerator.tsx` (Phase 1 #2)** |
| UC-S10 | สคริปต์คลิปสั้น TikTok/Reels | ⚠️ Partial | ยังไม่มีปุ่มเรียกที่ชัดเจนในหน้าสินค้า | `/api/ai/script` มีแต่ **ไม่เช็ก Login/Rate Limit** | **ปิดช่องโหว่ Auth + Rate Limit ด่วน!** |
| UC-S11 | พิมพ์ใบจ่าหน้าซอง `100×150 mm` | 🗓️ Roadmap | เก็บที่อยู่ผู้ส่งแล้ว แต่**ยังไม่มีหน้าพิมพ์** | `profiles.sender_address` | Phase 3 #13 |
| UC-S12 | ป้าย QR หน้าร้านตั้งตู้ (Standee) | 🆕 New Gap | **ยังไม่มี** | ใช้ `qrcode` + Canvas | เพิ่มปุ่มดาวน์โหลดป้าย A5 ใน `/dashboard` |
| UC-S13 | ยืนยันตัวตน KYC กล้องสด | ⚠️ Partial | `/dashboard/kyc` ✅ | `/api/kyc` ✅ | **เพิ่มเช็ก `id_card_hash` ซ้ำกับบัญชีโดนแบน** |
| UC-S14 | เช็กโควตา Free (15/4 องค์) | ✅ Done | `/pricing`, `/dashboard` | `/api/listings` + `plans.ts` | — |
| UC-S15 | ประกาศครบ 30 วัน & เปิดใหม่ | ⚠️ Partial | Toggle ใน `/dashboard` ✅ | กรองตอนอ่านแล้ว แต่**ยังไม่มี Cron** | เพิ่ม Daily Cron (Phase 2 #12) |
| UC-S16 | อัปเกรด Pro/Premium/Premium+ | ✅ Done | `/pricing` (QR + แนบสลิป) | `/api/payments` + `siamxo-payments` | ตั้งค่า `PROMPTPAY_ID` ใน `.env` / Vercel |
| UC-S17 | ดูประวัติชำระเงิน & วันหมดอายุ | ⚠️ Partial | โชว์บางส่วนใน `/pricing` | `subscription_payments` | สร้างหน้า `/dashboard/billing` แยกชัด |
| UC-S18 | ส่งสลิปใหม่เมื่อถูกปฏิเสธ | ✅ Done | `/pricing` แสดงเหตุผลและส่งใหม่ได้ | `/api/payments` | — |

### กลุ่ม 4: Paid Member — Pro / Premium / Premium+ (`UC-P01` – `UC-P14`)
| ID | Use Case | สถานะ | Frontend / Page | Backend / DB | สิ่งที่ต้องทำเพิ่ม |
| :--- | :--- | :---: | :--- | :--- | :--- |
| UC-P01 | รูป HD 8–12 รูป + Hover Zoom | ✅ Done | `/sell`, `ListingGallery` | `plans.ts` (`1800px`) | — |
| UC-P02 | ปักหมุด Google Maps หน้าร้าน | ✅ Done | `/dashboard/settings`, `/shop/[slug]` | `profiles.google_maps_url` | — |
| UC-P03 | สร้างชุด Bundle (Pro 3 / Prem ∞) | ✅ Done | `/dashboard/bundles` | `/api/bundles` | — |
| UC-P04 | แก้ไขชุด Bundle เดิม | 🆕 New Gap | **ยังไม่มีปุ่มแก้ไขใน UI** | `PATCH /api/bundles/[id]` รองรับแล้ว | เพิ่มปุ่มแก้ไขใน `BundleManagerClient` |
| UC-P05 | ปิดการขายยกชุด 1 คลิก / ลบชุด | ✅ Done | `BundleManagerClient` | `PATCH/DELETE /api/bundles/[id]` | — |
| UC-P06 | การ์ดแชร์ชุด Bundle พร้อม QR | 🗓️ Roadmap | **ยังไม่มีใน `/bundles/[id]`** | Canvas + `qrcode` | Phase 1 #2 |
| UC-P07 | ไร้โฆษณา & ซ่อนคู่แข่ง | ✅ Done | `/item/[id]`, `/bundles/[id]`, Contact Modal | `plans.ts` | — |
| UC-P08 | Bulk Import สำหรับ Premium+ | 🗓️ Roadmap | **ยังไม่มี `/dashboard/bulk-import`** | มีเฉพาะ `/admin/seed` | **Phase 1 #5 (ด่วนก่อนมีคนซื้อ Premium)** |
| UC-P09 | สถิติยอดวิว/คลิกรายองค์ | 🗓️ Roadmap | ยังไม่แสดงกราฟ/ตัวเลขจริง | คอลัมน์มีแล้วแต่ยังไม่ increment | Phase 1 #4 |
| UC-P10 | ซื้อเครดิตดันประกาศ / Auto-Boost | 🗓️ Roadmap | ยังไม่มี UI | `credit_transactions`, `boost_schedules` มีแล้ว | Phase 3 #16 |
| UC-P11 | ต่ออายุล่วงหน้า 7 วัน (ไม่เสียวัน) | ✅ Done | แถบเตือนใน `/dashboard` + `/pricing` | `api/admin/payments` บวกวันต่อให้อัตโนมัติ | — |
| UC-P12 | อัปเกรดกลางรอบ (Pro → Premium) | 🆕 New Gap | ส่งคำขอได้ | วันคงเหลือของ Pro เดิมยังไม่ถูกคำนวณชดเชย | กำหนดกติกาชดเชยวันใน `api/admin/payments` |
| UC-P13 | หมดอายุแล้วลดสิทธิ์ไม่ลบข้อมูล | ✅ Done | `resolveEffectivePlanTier` + Toggle | `plans.ts` + `data.ts` | เสริม Cron ปรับ DB จริงใน Phase 2 #12 |
| UC-P14 | แนะนำสินค้าตามวันเดือนปีเกิด | 🗓️ Roadmap | ซ่อนหลัง `BIRTH_MATCH_FEATURE_ENABLED` | `plans.ts` (`featuredInBirthMatch`) | เปิดใน Phase 4 #19 |

### กลุ่ม 5: Artisan / Service Provider & Hybrid Shop (`UC-AR01` – `UC-AR09`)
| ID | Use Case | สถานะ | Frontend / Page | Backend / DB | สิ่งที่ต้องทำเพิ่ม |
| :--- | :--- | :---: | :--- | :--- | :--- |
| UC-AR01 | ตั้งค่า `shop_type` | 🗓️ Roadmap | ยังไม่มีใน `/dashboard/settings` | ยังไม่มีคอลัมน์ `profiles.shop_type` | Phase 4 #18 |
| UC-AR02 | โปรไฟล์ช่าง Free (4 รูปผลงาน) | 🗓️ Roadmap | ยังไม่มี `/dashboard/service` | ยังไม่มีตาราง `service_profiles` | Phase 4 #18 |
| UC-AR03 | Pro ช่าง (12 รูป HD + Maps) | 🗓️ Roadmap | ใช้ระบบแพ็กเกจเดิมต่อยอดได้เลย | `plans.ts` รองรับแล้ว | Phase 4 #18 |
| UC-AR04 | ช่างขายกรอบ/กล่องสำเร็จรูปด้วย | ⚠️ Partial | ลงในหมวด `อุปกรณ์พระเครื่อง` ได้แล้ว | `listings` มีหมวด `accessories` แล้ว | ผูกกับหน้าร้าน 2 แท็บ |
| UC-AR05 | หน้าร้าน 2 แท็บ (`/shop/[slug]`) | 🗓️ Roadmap | ตอนนี้แสดงเฉพาะพระเครื่อง | — | อัปเกรด `/shop/[slug]` ใน Phase 4 #18 |
| UC-AR06 | สต็อกหลายชิ้น (`stock_qty`) สำหรับกรอบ/กล่อง | 🆕 New Gap | **ยังไม่มีช่องจำนวนสต็อก** | **ยังไม่มี `listings.stock_qty`** | เพิ่มรองรับของมีหลายชิ้นสำหรับหมวด `accessories` |
| UC-AR07 | แสดงใน `/services` + Cross-Sell | 🗓️ Roadmap | ยังไม่มี `/services` | — | Phase 4 #18 |
| UC-AR08 | KYC สำหรับช่างรับส่งพัสดุ | ✅ Done | `/dashboard/kyc` ใช้ได้เลยทันที | `kyc_submissions` | — |
| UC-AR09 | ปักหมุดแนะนำประจำจังหวัด (B2B) | 🗓️ Roadmap | ยังไม่มี `/advertise` | ยังไม่มี `featured_province_until` | Phase 3 #15 + Phase 4 #18 |

### กลุ่ม 6: B2B Advertiser / Sponsor (`UC-SP01` – `UC-SP06`)
| ID | Use Case | สถานะ | Frontend / Page | Backend / DB | สิ่งที่ต้องทำเพิ่ม |
| :--- | :--- | :---: | :--- | :--- | :--- |
| UC-SP01 | ดูเรทราคา & ตำแหน่งโฆษณา | 🗓️ Roadmap | **ยังไม่มี `/advertise`** | — | Phase 3 #15 |
| UC-SP02 | ส่งคำขอลงโฆษณา | 🗓️ Roadmap | ยังไม่มีฟอร์ม | **ยังไม่มีตาราง `ad_inquiries`** | Phase 3 #15 |
| UC-SP03 | ชำระค่าโฆษณา PromptPay + สลิป | 🗓️ Roadmap | ต่อยอดจากระบบ PromptPay QR ได้ | — | Phase 3 #15 |
| UC-SP04 | แสดงแบนเนอร์ตามช่วงวัน | ⚠️ Partial | `AdSlot.tsx` มี Waterfall แล้ว | ยัง Hardcode ใน `src/config/ads.ts` | ย้ายลงตาราง `ad_campaigns` |
| UC-SP05 | รายงานยอดแสดงผล & ยอดคลิก | 🗓️ Roadmap | ยังไม่มี | ยังไม่มีคอลัมน์ `impressions`/`clicks` | Phase 3 #15 |
| UC-SP06 | แบนเนอร์หมดอายุสลับกลับอัตโนมัติ | 🗓️ Roadmap | — | เช็ก `starts_at`/`ends_at` ใน DB | Phase 3 #15 |

### กลุ่ม 7: Reported / Restricted / Suspended User (`UC-RP01` – `UC-RP04`)
| ID | Use Case | สถานะ | Frontend / Page | Backend / DB | สิ่งที่ต้องทำเพิ่ม |
| :--- | :--- | :---: | :--- | :--- | :--- |
| UC-RP01 | แจ้งเตือนลดการมองเห็นส่วนตัว | ✅ Done | `DashboardAppealBanner` | `profiles.visibility_status` | — |
| UC-RP02 | ส่งหลักฐานชี้แจงอุทธรณ์ | ✅ Done | `DashboardAppealBanner` | `/api/reports/appeal` | — |
| UC-RP03 | ระงับสิทธิ์ลงขายชั่วคราว | ✅ Done | บล็อกใน `/api/listings`, `/api/bundles` | `visibility_status='suspended'` | — |
| UC-RP04 | ปลดล็อกคืนสิทธิ์ปกติ | ✅ Done | `/admin/reports` | `PATCH /api/reports/[id]` | — |

### กลุ่ม 8: Admin / Moderator (`UC-AD01` – `UC-AD17`)
| ID | Use Case | สถานะ | Frontend / Page | Backend / DB | สิ่งที่ต้องทำเพิ่ม |
| :--- | :--- | :---: | :--- | :--- | :--- |
| UC-AD01 | ศูนย์รวม Admin Dashboard | 🗓️ Roadmap | **ยังไม่มี `/admin`** | — | Phase 2 #8 |
| UC-AD02 | ตรวจ KYC & ลบรูปบัตรอัตโนมัติ | ✅ Done | `/admin/kyc` | `/api/admin/kyc` | — |
| UC-AD03 | ตรวจสลิป & อัปเกรดแพ็กเกจ | ✅ Done | `/admin/payments` | `/api/admin/payments` | — |
| UC-AD04 | ตรวจรายงาน & อุทธรณ์ | ✅ Done | `/admin/reports` | `/api/reports/[id]` | — |
| UC-AD05 | ค้นหา & แบนคนโดยตรง | 🗓️ Roadmap | **ยังไม่มี `/admin/users`** | **ยังไม่มี `/api/admin/users`** | Phase 2 #8 |
| UC-AD06 | ปรับ Tier / แจก Pro ด้วยมือ | 🗓️ Roadmap | **ยังไม่มี `/admin/users`** | — | Phase 2 #8 |
| UC-AD07 | จัดการประกาศทั้งเว็บ / ปักหมุด | 🗓️ Roadmap | **ยังไม่มี `/admin/listings`** | **ยังไม่มี `/api/admin/listings`** | Phase 2 #9 |
| UC-AD08 | เขียน/แก้บทความ SEO (CMS) | 🗓️ Roadmap | **ยังไม่มี `/admin/articles`** | ตาราง `knowledge_articles` มีแล้ว! | Phase 3 #14 |
| UC-AD09 | รับงานโฆษณา & จัดการแบนเนอร์ | 🗓️ Roadmap | **ยังไม่มี `/admin/ads`** | **ยังไม่มี `ad_campaigns`/`ad_inquiries`** | Phase 3 #15 |
| UC-AD10 | อนุมัติร้านช่าง/บริการ | 🗓️ Roadmap | **ยังไม่มี `/admin/services`** | **ยังไม่มี `service_profiles`** | Phase 4 #18 |
| UC-AD11 | ลงประกาศจำนวนมาก (Seed) | ✅ Done | `/admin/seed` | `/api/listings` | — |
| UC-AD12 | ค้นหา/Export `audit_logs` | 🗓️ Roadmap | **ยังไม่มี `/admin/audit-logs`** | ตาราง `audit_logs` เก็บจริงอยู่แล้ว! | Phase 2 #11 |
| UC-AD13 | คุม Feature Flags / ค่ากลาง | 🗓️ Roadmap | **ยังไม่มี `/admin/settings`** | **ยังไม่มีตาราง `site_settings`** | Phase 3 #15 |
| UC-AD14 | แจ้งเตือน Admin ทันทีเมื่อมีงาน | 🗓️ Roadmap | ยังไม่มี Webhook แจ้งเตือน | LINE Messaging Token มีใน `.env` แล้ว | Phase 2 #10 |
| UC-AD15 | กลั่นกรองลบรีวิวสแปม | 🗓️ Roadmap | ทำคู่กับระบบรีวิว | `reviews` มีใน DB แล้ว | Phase 4 #21 |
| UC-AD16 | ซ่อน/ลบ Bundle ผิดกฎ | 🆕 New Gap | Admin ยังกดลบ Bundle ของคนอื่นไม่ได้ | `DELETE /api/bundles/[id]` เช็กเฉพาะเจ้าของ | เพิ่มสิทธิ์ Admin ใน `bundles/[id]` + `/admin/listings` |
| UC-AD17 | ดำเนินการคำร้อง PDPA | 🆕 New Gap | ยังไม่มี | ยังไม่มีตาราง `account_deletion_requests` | ทำคู่กับ `UC-LG01` |

### กลุ่ม 9: System / Cron / Security (`UC-SY01` – `UC-SY10`)
| ID | Use Case | สถานะ | สถานะจริงในโค้ด | สิ่งที่ต้องทำเพิ่ม |
| :--- | :--- | :---: | :--- | :--- |
| UC-SY01 | Rate Limit `/api/ai/scan` & `/api/ai/script` | 🆕 New Gap | **ยังไม่มีทั้งคู่** (เสี่ยงค่า API บาน!) | **ทำด่วนใน Phase 1 #3** |
| UC-SY02 | คูลดาวน์ดันประกาศ (Bump Cooldown) | 🆕 New Gap | **ยังไม่มี** (กดรัวๆ ได้!) | **ทำด่วนใน Phase 1** |
| UC-SY03 | กันบัตรประชาชนซ้ำบัญชีโดนแบน (KYC) | 🆕 New Gap | **ยังไม่มีเช็กซ้ำใน `/api/kyc`** | **ทำด่วนใน Phase 1** |
| UC-SY04 | Cron พักประกาศหมดอายุทุกคืน | 🗓️ Roadmap | หน้าเว็บกรองซ่อนแล้ว แต่ DB ยังไม่เปลี่ยนสถานะ | Vercel Cron (Phase 2 #12) |
| UC-SY05 | ล้างประกาศ Free พักเกิน 90 วัน + ลบรูปขยะ | 🆕 New Gap | ยังไม่มี Storage cleanup | ทำใน Cron เดียวกับ UC-SY04 |
| UC-SY06 | Cron ปรับแพ็กเกจหมดอายุกลับ Free | 🗓️ Roadmap | แอปคำนวณสดแล้ว แต่ DB ยังไม่ sync | ทำใน Cron เดียวกับ UC-SY04 |
| UC-SY07 | ส่งแจ้งเตือน `stock_alerts` จริง | 🆕 New Gap | เก็บลง DB แล้วแต่ไม่ส่งจริง | ทำ Trigger หลังสร้างประกาศ หรือซ่อนฟอร์มก่อน |
| UC-SY08 | ตรวจสลิปอัตโนมัติ (SlipOK/EasySlip) | 🗓️ Roadmap | ตรวจมือผ่าน `/admin/payments` | Phase 3 #17 |
| UC-SY09 | Sitemap & Robots ครบถ้วน | ⚠️ Partial | ขาด `/bundles`, `/pricing` และยังไม่ได้กัน `/match` | **แก้ด่วน 5 นาทีใน Phase 1!** |
| UC-SY10 | ย้ายสื่อไป Cloudflare R2 | 🗓️ Roadmap | ใช้ Supabase Storage อยู่ (พร้อมย้ายเมื่อโต) | Phase 4 #22 |

### กลุ่ม 10: PDPA & Legal Compliance (`UC-LG01` – `UC-LG04`)
| ID | Use Case | สถานะ | สถานะจริงในโค้ด | สิ่งที่ต้องทำเพิ่ม |
| :--- | :--- | :---: | :--- | :--- |
| UC-LG01 | ขอลบบัญชีตาม PDPA | 🆕 New Gap | สัญญาไว้ใน `/privacy` แต่ยังไม่มีปุ่ม/API | เพิ่มปุ่มขอลบบัญชีใน `/dashboard/settings` |
| UC-LG02 | ขอสำเนาข้อมูลส่วนตัว | 🆕 New Gap | ยังไม่มีปุ่ม Export | เพิ่มปุ่ม Export JSON ข้อมูลตัวเอง หรือรับเรื่องทางอีเมล |
| UC-LG03 | ส่งข้อมูลย้อนหลังตามหมายตำรวจ | ⚠️ Partial | เก็บ `audit_logs` + Selfie + Hash จริงแล้ว | สร้าง UI ค้นหา/Export ใน `/admin/audit-logs` |
| UC-LG04 | ออกใบเสร็จ / ใบกำกับภาษี | 🗓️ Roadmap | รอหลังจดทะเบียนบริษัท | Phase 5 #24 |

---

## 6. สรุปชิ้นส่วนที่ยังขาด (Missing Pages, APIs & DB Tables)

### หน้าที่ยังต้องสร้าง (Missing Pages)
- **ฝั่งผู้ใช้ทั่วไป / ผู้ซื้อ:** `src/app/not-found.tsx`, `src/app/error.tsx`, `/favorites`, `/services`, `/advertise`
- **ฝั่งผู้ขาย / ช่าง:** `/dashboard/edit/[id]`, `/dashboard/bulk-import`, `/dashboard/billing`, `/dashboard/service`
- **ฝั่ง Admin:** `/admin` (Hub), `/admin/users`, `/admin/listings`, `/admin/articles`, `/admin/ads`, `/admin/audit-logs`, `/admin/settings`, `/admin/services`

### Backend APIs ที่ยังต้องสร้าง / อุดรูรั่ว
- **อุดรูรั่วด่วน (Security & Growth):**
  - Rate limit + Auth guard ใน `/api/ai/scan` และ `/api/ai/script`
  - Bump cooldown ใน `PATCH /api/listings/[id]`
  - Duplicate/Banned `id_card_hash` check ใน `POST /api/kyc`
  - `openGraph.images` ใน `/item/[id]`, `/bundles/[id]`, `/shop/[slug]`
  - อัปเดต `sitemap.ts` + `robots.ts`
- **API ใหม่ที่ต้องทำ:**
  - `POST /api/listings/[id]/track` (นับ `view_count` และ `contact_click_count`)
  - `PUT /api/listings/[id]` (แก้ไขข้อมูลและรูปประกาศเดิม)
  - `GET/POST /api/cron/maintenance` (พักประกาศหมดอายุ, ลบรูปขยะ, ลด Tier หมดอายุ)
  - `/api/admin/users`, `/api/admin/listings`, `/api/admin/articles`, `/api/admin/ads`, `/api/admin/audit-logs`, `/api/admin/settings`
  - `/api/services` & `/api/advertise`

### ตาราง/คอลัมน์ DB ที่ยังต้องเพิ่ม (Future Migrations)
- `profiles.shop_type` (`'amulet' | 'service' | 'both'`)
- `listings.stock_qty` (`integer default 1` สำหรับกรอบพระ/กล่อง/อุปกรณ์ที่มีหลายชิ้น)
- `service_profiles` (งานช่าง, รูปผลงาน, ราคาเริ่มต้น, ปักหมุดจังหวัด)
- `ad_inquiries` + `ad_campaigns` (รับงานโฆษณา + แบนเนอร์ + ยอดแสดงผล/คลิก)
- `site_settings` (คุม Feature Flags & ประกาศข่าวสารจากหน้า Admin)
- `account_deletion_requests` (คำร้อง PDPA)

---

## 7. แผนลุยงานแนะนำเมื่อตื่นขึ้นมา (Next 3 Sprints)

1. **Sprint A — อุดช่องโหว่ด่วน & ขัดเงาไวรัล (ครึ่งวัน):**
   - Rate Limit `/api/ai/scan` + บังคับ Login `/api/ai/script`
   - Bump Cooldown + เช็ก `id_card_hash` ซ้ำบัญชีแบนใน `/api/kyc`
   - เพิ่ม `openGraph.images` ให้แชร์ลิงก์ LINE/FB ขึ้นรูปพระ + อัปเกรด `ShareCardGenerator.tsx` วาดรูปพระจริง
   - สร้าง `not-found.tsx` / `error.tsx` ภาษาไทย + แก้ `sitemap.ts` / `robots.ts`
2. **Sprint B — ปิดงาน Phase 1 ให้ครบพร้อม Soft Launch (1–2 วัน):**
   - หน้าแก้ไขประกาศเดิม `/dashboard/edit/[id]` + ปุ่มแก้ชุด Bundle
   - นับ `view_count` / `contact_click_count` จริง + หน้า `/favorites`
   - หน้า `/dashboard/bulk-import` สำหรับ Premium/Premium+ + ถอด `MOCK_REVIEWS`
3. **Sprint C — ศูนย์รวม Admin Backoffice (1–2 วัน):**
   - สร้าง `/admin` + `/admin/users` (แบนคน/ปรับ Tier ตรงๆ) + `/admin/listings` + `/admin/audit-logs` + แจ้งเตือน LINE เมื่อมีสลิป/KYC เข้า
