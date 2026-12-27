# Blueprint & MVP Spec: แพลตฟอร์มตลาดของสะสม AI-Native (Vertical #1: พระเครื่อง)

> **เป้าหมายหลัก:** ชนะ `prapantip.com` ให้ได้ภายใน **6 เดือนหลัง Launch** โดยใช้คลังพระ **100 องค์ในมือ** เป็นจุดเริ่มต้น และออกแบบแกนกลางเป็น **Reusable Collectibles Engine** (แยกโดเมนตามสายของสะสม และใช้ Banner โปรโมตข้ามเว็บเมื่อเปิดสายใหม่)

---

## 1. ภาพรวมกลยุทธ์การแยกโดเมน & Cross-Promo
- **แยกโดเมนพระเครื่องโดยเฉพาะ** → ชื่อแบรนด์จำง่าย, คนวงการพระเชื่อถือ, SEO เฉพาะทางแรงกว่า
- **โค้ดเบสเดียว (Config-Driven Engine)** → เมื่อ Vertical #1 สำเร็จ สามารถโคลนไปเปิดโดเมนใหม่ (เช่น นาฬิกา, การ์ดสะสม, Art Toys, เหรียญกษาปณ์, ของเก่า) ได้โดยเปลี่ยนแค่ Config, Taxonomy, และ Prompt Pack
- **Cross-Promotion:** เวลามีเว็บสายของสะสมใหม่ ค่อยติด Banner บนเว็บพระเครื่องเพื่อส่งฐานผู้ใช้งานข้ามไป

---

## 2. สถาปัตยกรรม Reusable Collectibles Engine

```mermaid
flowchart LR
    subgraph Core["Core Platform Engine (ใช้ร่วมกันทุกสายของสะสม)"]
        Auth["Auth & KYC (LINE / Phone OTP / Google)"]
        Listing["Listing & Media Engine (WebP + R2)"]
        AI["AI Pipeline (Gemini Vision + Embeddings + Guard)"]
        Search["Hybrid Search (PostgreSQL + pgvector)"]
        SEO["Programmatic SEO & Sold Price Archive"]
        Money["Credit Wallet, Boost, Featured & Sponsors"]
    end

    subgraph Verticals["Vertical Config Plug-ins (แยกโดเมนแต่ละสาย)"]
        V1["Vertical #1: พระเครื่อง (Amulets)"]
        V2["Vertical #2: นาฬิกา (Watches)"]
        V3["Vertical #3: การ์ดสะสม / Art Toys"]
        V4["Vertical #4: เหรียญกษาปณ์ / ของเก่า"]
    end

    V1 --> Core
    V2 -.-> Core
    V3 -.-> Core
    V4 -.-> Core
```

### สิ่งที่แยกเป็น `VerticalConfig` (เปลี่ยนแค่ Config ไม่ต้องรื้อโค้ด)
1. **Taxonomy & Entity Hierarchy:**
   - *พระเครื่อง:* `หมวดหลัก (10–14 ประเภท)` → `เกจิ/สายพระ (48+ ตัวหลัก)` → `วัด` → `รุ่น` → `ปี พ.ศ.`
   - *นาฬิกา (อนาคต):* `แบรนด์ (Rolex/Omega/Seiko)` → `รุ่น` → `Ref.` → `ปีผลิต`
   - *การ์ดสะสม (อนาคต):* `เกม (Pokemon/One Piece)` → `ชุด (Set)` → `รหัสการ์ด` → `เกรด (PSA/BGS)`
2. **Dynamic Attribute Schema (`attributes_schema`):** นิยามฟิลด์เฉพาะของแต่ละสาย (เช่น พระเครื่องมี `material`, `casing`, `certificate_issuer`, `guarantee_type`) ซึ่งหน้าเว็บจะเรนเดอร์ Filter + Form + Card Badges ให้อัตโนมัติ
3. **AI Prompt Pack:** ชุด System Prompt + JSON Schema สำหรับ Gemini Vision เพื่อให้สกัดข้อมูลจากรูป, สร้าง SEO Copy, และคำนวณราคากลางได้ตรงศัพท์ของวงการนั้นๆ
4. **SEO Template Pack:** รูปแบบ URL, `<title>`, `<h1>`, FAQ, และ Knowledge Hub ประจำแต่ละสาย

---

## 3. สเปก 5 เสาหลัก AI-Native

### เสาที่ 1: Photo-First AI Listing + LINE Bot (ลดเวลาลงขายเหลือ ~15 วินาที)
1. **Pre-Login Magic Dropzone (`/sell`):** เปิดหน้ามาก็ลากรูปพระ (หน้า–หลัง) วางได้ทันที **ก่อนต้องสมัครสมาชิก**
2. **Gemini Vision Structured Extraction:** ส่งรูปให้ `gemini-2.5-flash` สกัดเป็น JSON อัตโนมัติ:
   - `title` (ชื่อประกาศแบบติด SEO ภาษาเซียน)
   - `category_slug`, `monk_entity`, `temple`, `edition`, `year_be`, `material`, `casing`, `has_certificate`
   - `description` (คำบรรยายสุภาพ ชัดเจน ครบถ้วน)
   - `suggested_tags`
   - ผู้ขายตรวจแก้ + ใส่ราคา + เบอร์/LINE ก่อนกดโพสต์
3. **AI Auto-Crop & Enhance (Non-Destructive):** ตัดขอบจัดแนวตรง + ปรับสมดุลแสงเท่านั้น **ห้าม Generative Edit/Retouch เนื้อพระเด็ดขาด** เพื่อรักษาความน่าเชื่อถือขององค์จริง
4. **LINE OA Quick-Post Bot (เดือนที่ 2):** พ่อค้าส่งรูปพระ + พิมพ์ราคาในแชท LINE → บอทสร้างหน้าประกาศบนเว็บให้อัตโนมัติ พร้อมส่ง **Showcase Card (รูปสรุปพระ + ราคา + QR กลับเข้าเว็บ)** ให้เอาไปโพสต์ต่อในกลุ่ม Facebook / OpenChat ได้ทันที

### เสาที่ 2: Web Visual Search (`/scan`) + Thai Semantic Search
1. **Visual Search (`/scan`) แบ่งเป็น 2 ส่วนชัดเจน (ไม่ตั้งราคากลางเองเพื่อไม่เสียฝั่งผู้ขาย):**
   - **ส่วนที่ 1 — สรุปข้อมูลเบื้องต้น:** ระบุชื่อรุ่นที่คาดว่าใกล้เคียง · วัด/สำนัก · ปี พ.ศ. · เนื้อพระ · จุดสังเกตเบื้องต้น (+ ปุ่มลงขายองค์นี้ฟรีโดยข้อมูลกรอกพร้อมแล้ว)
   - **ส่วนที่ 2 — สินค้าใกล้เคียงบน SiamXO:** ดึงรายการจริงที่เปิดเช่าอยู่มาแสดงเทียบกัน (ถ้ายังไม่มีของรุ่นนี้ให้แสดงฟอร์มรับแจ้งเตือนเมื่อมีของเข้าใหม่ และปุ่ม "เป็นคนแรกที่ลงขายรุ่นนี้")
2. **Thai Semantic Search:** เข้าใจคำย่อวงการพระ (`ลป.`, `ลพ.`, `พ.ศ. 36`, `เนื้อนวะ`, `พิมพ์ใหญ่`) + แปลงคำค้นภาษาธรรมชาติ เช่น *"หลวงพ่อคูณ ปี 36 ไม่เกิน 5000 มีบัตรรับรอง"* เป็น Structured Filter อัตโนมัติ

### เสาที่ 3: Programmatic SEO & Sold Price Archive
1. **48+ Curated Entity Landing Pages (ระยะแรก):** เช่น `/amulet/phra-somdej`, `/amulet/luang-pu-thuat`, `/amulet/luang-phor-koon`
   - ลิงก์จาก Filter Modal ด้วย `<a href>` จริงเพื่อส่ง PageRank
   - มีกล่อง **คู่มือ + ตารางราคากลางเบื้องต้น** ย่อเก็บด้วยปุ่ม `อ่านเพิ่มเติม` ด้านล่าง Grid
2. **Full JSON-LD Schema ทุกหน้า:**
   - หน้าหมวดหมู่: `BreadcrumbList` + `CollectionPage` + `FAQPage`
   - หน้ารายละเอียดพระ: **`Product` + `Offer` (`price`, `priceCurrency: "THB"`, `availability`, `itemCondition`) + `BreadcrumbList`**
3. **Sold Archive (ห้ามลบประกาศที่ขายแล้ว):**
   - เปลี่ยนสถานะเป็น `SOLD` (ซ่อนจากหน้าแรก/ค่าเริ่มต้นของการค้นหา ไม่ปล่อยรก)
   - เก็บ URL ไว้ให้ Google Index ต่อ พร้อมแบนเนอร์ *"องค์นี้ปิดการขายแล้ว — ดูพระรุ่นเดียวกันที่ยังเปิดเช่าอยู่ด้านล่าง"* + ใช้คำนวณช่วงราคากลาง
4. **Crawl-Budget Hygiene (`robots.txt`):** บล็อกการ Crawl พารามิเตอร์ผสม (`?sort=`, `?min_price=`, `?page=...&province=...`) ให้ Google โฟกัสเฉพาะหน้า Entity, Listing, Shop และ Knowledge Hub

### เสาที่ 4: AI Trust, Anti-Scam & Moderation 24/7
1. **Stolen/Duplicate Image Guard:** เช็ก `pHash` + Vector Similarity กับรูปทั้งหมดในเว็บ ถ้าตรงกับประกาศของคนอื่นเกิน Threshold → Flag ให้แอดมินตรวจหรือบล็อกทันที
2. **Price Anomaly Banner:** ถ้าราคาต่ำกว่าค่ามัธยฐาน (Median) ของรุ่นเดียวกันในระบบเกิน 70% จากบัญชีที่ยังไม่ KYC → แสดงกล่องเตือนผู้ซื้อให้ระวัง/นัดรับ
3. **Zero-Friction Verification Ladder:**
   - **ระดับ 1 (ลงฟรีได้เลย):** ยืนยันตัวตนผ่าน LINE Login หรือ Google/Email (เพิ่ม Phone OTP ภายหลังได้)
   - **ระดับ 2 (ป้าย `ยืนยันตัวตนแล้ว` สีฟ้า):** ส่งเอกสาร KYC (ใช้ AI OCR อ่านชื่อ-เลขบัตรเบื้องต้นช่วยลดงานตรวจ)
4. **Community Report & Blacklist Check:** ปุ่มรายงานพระเก๊/มิจฉาชีพ + หน้าเช็กเบอร์โทร/ชื่อบัญชีที่ถูกรายงาน

### เสาที่ 5: AI Marketing & Distribution Loop
1. **1-Click Shareable Card:** ทุกหน้าประกาศมีปุ่มดาวน์โหลดรูปการ์ด (รูปพระชัดๆ + ชื่อรุ่น + ราคา + ลายน้ำเว็บ/QR) สำหรับโพสต์ลงกลุ่ม Facebook / TikTok / LINE
2. **AI Content Generator จากคลังพระจริง:** หยิบพระ 100 องค์ของคุณและพระเด่นในเว็บมาเจนเป็นบทความ `/knowledge/{slug}` (พร้อม Carousel พระที่เปิดเช่าอยู่แทรกกลางบทความ) และสคริปต์คลิปสั้น 30 วิ

> **กฎเหล็ก (Guardrail):** ห้ามเคลมว่า *"AI ตรวจพระแท้/เก๊ได้ 100%"* ให้สื่อสารชัดเจนว่าเป็น *"AI ช่วยค้นหารุ่นที่ใกล้เคียง เทียบราคากลาง และช่วยลงประกาศอัตโนมัติ"* เท่านั้น

---

## 4. Database Schema หลัก (PostgreSQL + `pgvector`)

| ตาราง (Table) | หน้าที่หลัก | คอลัมน์สำคัญ |
|---|---|---|
| `verticals` | นิยามสายของสะสม | `id`, `slug` (`amulet`), `name_th`, `attribute_schema` (JSONB), `ai_prompt_config` (JSONB), `seo_templates` (JSONB) |
| `catalog_entities` | หน้า SEO หลัก (เกจิ/วัด/รุ่น หรือแบรนด์/รุ่น) | `id`, `vertical_id`, `parent_id`, `entity_type` (`category`/`monk`/`temple`/`edition`), `slug`, `name_th`, `aliases` (TEXT[]), `seo_guide_md`, `median_price`, `listing_count` |
| `users` / `shops` | ผู้ใช้งานและร้านค้า | `id`, `line_user_id`, `phone`, `display_name`, `shop_slug`, `kyc_status`, `kyc_verified_at`, `credit_balance`, `rating_avg`, `review_count` |
| `listings` | ประกาศสินค้า/พระเครื่อง | `id`, `vertical_id`, `seller_id`, `primary_entity_id`, `title`, `description`, `price_thb`, `price_type` (`fixed`/`negotiable`/`call`/`show`), `status` (`active`/`sold`/`hidden`/`flagged`), `province`, `region`, `attributes` (JSONB), `is_featured`, `featured_until`, `last_bumped_at`, `view_count`, `contact_click_count`, `text_embedding` (`vector(768)`) |
| `listing_media` | รูปและวิดีโอ + ค้นหาด้วยภาพ | `id`, `listing_id`, `r2_key`, `webp_urls` (JSONB), `sort_order`, `phash` (TEXT), `image_embedding` (`vector(768)`) |
| `credit_transactions` | ประวัติเติม/ใช้เครดิต | `id`, `user_id`, `amount_thb`, `type` (`topup_promptpay`/`bump`/`auto_boost`/`featured`/`extra_post`), `ref_listing_id`, `created_at` |
| `boost_schedules` | ระบบ Auto-Boost ตั้งเวลา | `id`, `listing_id`, `interval_hours`, `next_run_at`, `remaining_runs`, `status` |
| `knowledge_articles` | บทความ SEO + ตำหนิ + ราคากลาง | `id`, `vertical_id`, `entity_id`, `slug`, `title`, `content_md`, `faq_json` (JSONB), `published_at` |
| `reports` & `reviews` | ระบบความน่าเชื่อถือ & กันโกง | รีวิวผู้ขายหลังปิดดีล + แจ้งรายงานพระเก๊/มิจฉาชีพ + สถานะตรวจสอบ |

---

## 5. Tech Stack (Free Style — Modern & Ultra-Lean)
- **Web App & SEO (SSR/ISR):** `Next.js (App Router) + TypeScript + Tailwind CSS`
- **Database + Auth + Vector:** `Supabase (PostgreSQL + pgvector)`
- **Image Storage & CDN:** `Cloudflare R2` + แปลงเป็น `WebP` หลายขนาดตอนอัปโหลด (Egress ฟรี)
- **AI Engine:** `Google Gemini API` (`gemini-2.5-flash` + Embeddings)
- **Login & Bot:** `LINE Login + LINE Messaging API` + Google/Email (เพิ่ม Phone OTP ภายหลังได้)
- **Payment (เดือนที่ 3+):** เริ่มด้วย PromptPay QR + ให้ Gemini Vision ตรวจสลิปก่อน แล้วค่อยต่อ Payment Gateway (Omise / Stripe Thailand / PaySolutions) เมื่อ Volume โต

---

## 6. แผนลงมือทำ MVP 4 สัปดาห์ → 6 เดือนชนะ `prapantip.com`
- **สัปดาห์ที่ 1 (Core Foundation):** ขึ้นโครง Next.js + Tailwind + Supabase (`pgvector`) + R2 + `VerticalConfig` ตัวแรกสำหรับ `amulet` (48 เกจิ/หมวดหลัก + 77 จังหวัด) + Auth
- **สัปดาห์ที่ 2 (AI Listing + Browse/Detail):** หน้า `/sell` (ลากรูปก่อนล็อกอิน → Gemini Vision Auto-Fill), หน้าหลัก `/`, หน้า Entity `/amulet/[slug]`, หน้ารายละเอียด `/item/[id]` (Gallery ซูม + ปุ่ม LINE/โทร 1-Click + `Product`/`Offer` JSON-LD)
- **สัปดาห์ที่ 3 (AI Scan/Search + SEO + Seed 100 องค์):** หน้า `/scan` ค้นหาด้วยรูป + Semantic Search + Auto Sitemap/`robots.txt` + Sold Archive + **ลงพระ 100 องค์แรกครบ** + บทความ Knowledge Hub 20 บทความแรก
- **สัปดาห์ที่ 4 (Share Card + Trust + Launch):** สร้างรูป Showcase Card แชร์ลง FB/LINE + AI จับรูปซ้ำ + ปุ่มแจ้งรายงาน + ติด GA4/Search Console → **Launch!**
- **เดือนที่ 2–6:** ดูรายละเอียดใน [03-financials-and-growth-playbook.md](./03-financials-and-growth-playbook.md)

---

## 7. ไอเดียต่อยอดที่คัดเลือกแล้ว (จาก Pitch รอบล่าสุด)
- **รหัสสต็อก / กล่องเก็บ (`stock_code` เช่น `A-001`, `A-095`):** ผูกกับรายการพระและแสดงบนการ์ดขายพระ ให้พ่อค้าหาของเจอไวใน 5 วิ
- **การ์ดขายพระหน้า–หลังคู่กัน + QR + รหัสสต็อก:** อัปเกรด `ShareCardGenerator` ให้วางรูปหน้า–หลังคู่กันเพิ่มพลัง Viral บน FB/LINE
- **AI Gatekeeper + โควต้า `/scan`:** ดักรูปที่ไม่ใช่พระเครื่องก่อนบันทึก + จำกัด Guest 3 ครั้ง/วัน (ล็อกอินด้วย LINE/Email ได้เพิ่ม)
- **เครื่องคำนวณราคาเลี่ยมทอง/ตลับทอง (`/tools/gold-casing`):** ดึง Traffic ซ้ำฟรีโดยไม่เปลืองค่า API
- **Pro Shop (499 บ./เดือน — เฟสกลาง):** ตู้พระไม่จำกัด + ป้าย Verified + ระบบสต็อกกล่อง + พิมพ์ใบปะหน้าพัสดุ Thermal `100×150 มม.` *(ส่วนราคาปักหมุด VIP แนะนำเริ่มใกล้เคียง ENNXO ที่ 49–79 บ./7 วัน เพื่อเร่ง Conversion)*

### วิธีเปิดใช้ LINE Login จริง (3 นาที)
1. เข้า `https://developers.line.biz/console/` → สร้าง Provider (`SiamXO`) → สร้าง Channel ประเภท **LINE Login** (Web app)
2. ในแท็บ **LINE Login** → ใส่ **Callback URL**:
   - Local: `http://localhost:3000/api/auth/line/callback`
   - Vercel: `https://siamxo.vercel.app/api/auth/line/callback`
   - Domain จริง: `https://siamxo.com/api/auth/line/callback`
3. ก๊อป `Channel ID` → `LINE_CHANNEL_ID` และ `Channel secret` → `LINE_CHANNEL_SECRET` ใส่ใน `.env.local` และ Vercel (Type: **Secret**)
4. เปลี่ยนสถานะ Channel จาก *Developing* → *Published* เพื่อให้คนทั่วไปล็อกอินได้
