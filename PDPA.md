# บันทึกการออกแบบและจัดการข้อมูลส่วนบุคคล (PDPA) — SiamXO

> **วัตถุประสงค์ของเอกสารนี้:** บันทึกว่าข้อมูลแต่ละส่วนในระบบ SiamXO ถูกเก็บ ใช้งาน ปกป้อง และลบทิ้งอย่างไร รวมถึง **เหตุผลเบื้องหลังการตัดสินใจ** เพื่อกลับมาอ่านทบทวนได้ง่ายทั้งตอนพัฒนาต่อและก่อนเปิดใช้งานจริง
>
> **อัปเดตล่าสุด:** 29 ธันวาคม 2569  
> **หน้าสำหรับผู้ใช้:** [src/app/privacy/page.tsx](src/app/privacy/page.tsx) (`/privacy`)

---

## 1. หลักการออกแบบหลัก (Core Principles)

1. **เก็บเท่าที่จำเป็น (Data Minimization):** เก็บเฉพาะข้อมูลที่จำเป็นต่อการทำงานของฟีเจอร์จริง ไม่ดึงแชทส่วนตัว อีเมล หรือข้อมูลที่ไม่เกี่ยวข้อง
2. **ไม่เก็บรูปเอกสารอ่อนไหวเกินจำเป็น (Zero-Retention for Sensitive Images):** รูปที่ต้องใช้เพื่อ "ตรวจสอบเพียงครั้งเดียว" (เช่น รูปบัตรประชาชนหลังแอดมินตรวจเสร็จ, รูปสลิปยืนยันรีวิว, รูปสแกนพระ AI) จะ **ไม่เก็บถาวร** หรือ **ลบทิ้งทันทีหลังตรวจจบ**
3. **ใช้ Salted HMAC-SHA256 Hash แทนข้อมูลดิบ:** เมื่อต้องกันซ้ำ (เลขบัตรประชาชน, เลข `transRef` บนสลิป, ชื่อผู้โอน, `line_user_id` ของผู้รีวิว) เก็บเฉพาะค่า hash เพื่อกันสแปม/จับซ้ำโดยไม่เก็บข้อมูลจริงไว้เสี่ยงรั่วไหล
4. **ปิดสิทธิ์เข้าถึงระดับฐานข้อมูล (Least Privilege / RLS):** ตารางและไฟล์ที่มีข้อมูลส่วนบุคคลทั้งหมดปิดสิทธิ์ `anon` / `authenticated` โดยให้เข้าถึงได้ผ่าน `service_role` ฝั่ง server เท่านั้น
5. **สื่อสารขอบเขตชัดเจน:** แยกความหมายของป้าย เช่น **`Payment Verified`** หมายถึง *ยืนยันเฉพาะว่ามีสลิปโอนเงินจริงไม่ซ้ำ* **ไม่ใช่** การรับรองพระแท้

---

## 2. ตารางสรุปข้อมูลส่วนบุคคลแต่ละส่วน (Data Inventory)

| ส่วนของระบบ | ข้อมูลที่เก็บ | วิธีเก็บ / Bucket | การลบ / ระยะเวลาเก็บ | ไฟล์อ้างอิง |
|---|---|---|---|---|
| **บัญชี & การเข้าสู่ระบบ** (LINE Login / Google) | `display_name`, `avatar_url`, `line_user_id`, `google_sub`, `google_email` | ตาราง `profiles` (ปิดสิทธิ์ `anon`/`authenticated` อ่านตรง) | เก็บตลอดอายุสมาชิก | `supabase/007_harden_profiles_privacy_and_buckets.sql` |
| **ข้อมูลผู้ขายสาธารณะ** | ชื่อร้าน, `phone_public`, `line_id_public`, `province`, `bio`, `google_maps_url` | ตาราง `profiles` (ส่งออกเฉพาะฟิลด์สาธารณะผ่าน API/SSR) | ผู้ขายแก้ไขเองได้ตลอดที่ `/dashboard/settings` | `src/app/shop/[slug]/page.tsx` |
| **ข้อมูลผู้ส่ง (ความลับ)** | `sender_name`, `sender_address` (สำหรับพิมพ์ใบจ่าหน้าซอง) | ตาราง `profiles` — **ไม่แสดงสาธารณะ** | แก้ไข/ลบเองได้ที่ `/dashboard/settings` | `supabase/007_harden_profiles_privacy_and_buckets.sql` |
| **Hybrid KYC (ยืนยันตัวตนผู้ขาย)** | รูป Selfie ถือป้าย, `verified_legal_name`, `id_card_last4`, `id_card_hash` (HMAC-SHA256), `kyc_bank_name`, `consent_at`, `submitted_ip` | รูป Selfie อยู่ใน Private bucket `siamxo-kyc` (**แอดมินเท่านั้น**) | **รูปบัตรประชาชนลบทิ้งทันที** หลังแอดมินกดอนุมัติหรือปฏิเสธ | `supabase/008_kyc_and_audit_logs.sql`, `src/app/api/kyc/route.ts`, `src/app/api/admin/kyc/route.ts` |
| **รีวิวผู้เช่าบูชา & `Payment Verified`** | คะแนน `accuracy_rating`, `shipping_rating`, ข้อความรีวิว, `review_month`, `payment_verified`, `trans_ref_hash`, `sender_hash`, `reviewer_line_hash` | ตาราง `seller_reviews` (ปิดสิทธิ์ `anon`/`authenticated` อ่านตรง; API ไม่คืนค่า hash) | **ไม่เก็บรูปสลิปเลย** — ส่งตรวจผ่าน SlipOK/EasySlip แล้วทิ้งจากหน่วยความจำทันที | `supabase/014_phase4_services_and_reviews.sql`, `supabase/015_review_monthly_limit_and_payment_verified.sql`, `src/app/api/reviews/route.ts` |
| **สลิปชำระแพ็กเกจ / Boost** | รูปสลิป, `trans_ref`, `auto_verified`, ยอดเงิน, สถานะคำสั่งซื้อ | ตาราง `subscription_payments` / `boost_orders` + Private bucket `siamxo-payments` | เก็บตามรอบตรวจสอบ/บัญชีและภาษี *(แนะนำกำหนดรอบล้างรูปสลิปเก่าภายหลัง)* | `src/app/api/payments/route.ts`, `src/app/api/boost/route.ts` |
| **AI สแกนรูปพระ (`/scan`)** | ไม่เก็บรูปถาวร; เก็บเฉพาะตัวนับโควตารายวันใน `ai_scan_usage` | ส่งภาพไปประมวลผลชั่วคราวผ่าน Gemini API | ไม่บันทึกรูปลงคลังถาวร (เว้นแต่ผู้ใช้กดนำไปลงขายเองที่ `/sell`) | `supabase/012_scan_rate_limits_and_favorites.sql`, `src/app/api/ai/scan/route.ts` |
| **แจ้งปัญหา & หลักฐานข้อร้องเรียน** | รายละเอียดร้องเรียน, คำชี้แจงผู้ขาย, ไฟล์ภาพหลักฐาน | ตาราง `reports` + Private bucket `siamxo-evidence` (**แอดมินเท่านั้น**) | ไม่เผยแพร่ต่อสาธารณะ | `supabase/006_reports_evidence_and_visibility.sql`, `supabase/007_harden_profiles_privacy_and_buckets.sql` |
| **Log จราจรคอมพิวเตอร์ (Audit Logs)** | `actor_id`, `event_type`, `target_type`, `target_id`, `ip_address`, `user_agent`, `meta` (ไม่มีข้อมูลบัตร/สลิปดิบ) | ตาราง `audit_logs` (`service_role` เท่านั้น) | เก็บ **ไม่น้อยกว่า 90 วัน** ตาม พ.ร.บ. คอมพิวเตอร์ฯ | `supabase/008_kyc_and_audit_logs.sql`, `src/lib/audit.ts` |
| **ประกาศที่พักไว้นาน (Free)** | ข้อมูลประกาศ + รูปใน Storage | `listings` / `listing_media` | `nightly cron` ลบประกาศ Free ที่ `paused` นานเกิน **90 วัน** พร้อมไฟล์ภาพ | `src/app/api/cron/nightly/route.ts` |
| **คุกกี้ & โฆษณา (AdSense)** | คุกกี้ session ที่จำเป็น และคุกกี้บุคคลที่สามหากเปิด AdSense | Browser Cookie | ผู้ใช้ปิดโฆษณาตามความสนใจได้ที่ Google Ads Settings | `src/app/privacy/page.tsx` |

---

## 3. เหตุผลเบื้องหลังการตัดสินใจสำคัญ (Why We Did It This Way)

### 3.1 ทำไม Hybrid KYC ถึงลบรูปบัตรประชาชนทันที แต่เก็บ Selfie + Hash?
- **ความเสี่ยงถ้าเก็บบัตรประชาชน:** หากระบบหรือบัญชีแอดมินถูกเจาะ รูปบัตรประชาชนเต็มใบก่อความเสียหายร้ายแรงมาก (เอาไปสวมรอยเปิดบัญชี/กู้เงินได้)
- **ทำไมยังเก็บ Selfie ถือป้าย + `id_card_hash` + `id_card_last4`:**
  - `id_card_hash` (HMAC-SHA256) ใช้ **กันการเอาบัตรใบเดิมไปสมัครหลอกหลายร้าน** และใช้จับคู่เมื่อมีหมายเรียกตามกฎหมายได้ โดยไม่เก็บเลขบัตร 13 หลักแบบอ่านได้ตรง
  - รูป Selfie ถือป้าย (อยู่ใน private bucket `siamxo-kyc`) ใช้ยืนยันย้อนหลังกรณีมีคดีฉ้อโกง
  - ต้องติ๊ก `consent` ก่อนส่ง และบันทึก `consent_at` + `submitted_ip` เป็นหลักฐานความยินยอมตาม PDPA

### 3.2 ทำไมระบบรีวิวให้ “ผู้ซื้อ” แนบสลิปแบบไม่บังคับ (Optional) แทนที่จะให้ “ผู้ขาย” แนบ?
- **ถ้าให้ผู้ขายแนบ:**
  1. กันหน้าม้าไม่ได้ (ผู้ขายโอนวนกับเพื่อนแล้วอัปสลิปเองง่ายมาก)
  2. เสี่ยง PDPA สูง เพราะร้านเอาข้อมูลสลิป/ชื่อบัญชีลูกค้าไปอัปเว็บอื่นโดยลูกค้าไม่ได้ยินยอมตรง
- **ถ้าให้ผู้ซื้อแนบ (Optional):**
  1. เจ้าของข้อมูลเป็นคนกดส่งและยินยอมเอง
  2. **ไม่เก็บรูปสลิป** — อัปขึ้น API ส่งตรงให้ SlipOK/EasySlip ตรวจ → เก็บเฉพาะ `payment_verified = true`, `trans_ref_hash`, `sender_hash` แล้วทิ้งไฟล์ทันที
  3. ใช้ `skipAmountCheck: true` เพราะการเช่าพระเครื่องมีการต่อรองราคาบ่อย (ยอดโอนอาจไม่ตรงราคาป้าย)
  4. ถ้าร้านยืนยัน KYC แล้ว ระบบช่วยเทียบชื่อผู้รับ (`receiverName`) กับ `verified_legal_name` (รองรับกรณีธนาคารปิดนามสกุลบางส่วน)
- **ทำไมจำกัด 1 ครั้ง/เดือน ต่อบัญชีและต่อบัญชี LINE (`reviewer_line_hash`):**
  - กันหน้าม้าปั่นรีวิวรัวๆ จากเพื่อนคนเดียวหรือสลับบัญชีใหม่ด้วย LINE เดิม
  - ทำให้ต้นทุนในการปั่นรีวิวสูงขึ้นมากโดยไม่ต้องเก็บค่าธรรมเนียมรีวิวแพงๆ จนร้านสุจริตเลิกใช้

### 3.3 ทำไมใช้คำว่า `Payment Verified` แทน `Verified Deal` หรือ `รับรองของแท้`?
- SiamXO **ไม่ได้เป็นตัวกลางถือเงิน (Escrow)** และ **ไม่ได้เป็นผู้ตรวจสอบพระแท้**
- คำว่า **`Payment Verified`** สื่อความหมายตรงไปตรงมาที่สุดว่ายืนยันเฉพาะ *รายการโอนเงินจริงไม่ซ้ำ* ลดความเข้าใจผิดและความเสี่ยงทางข้อพิพาท

### 3.4 ทำไมปิดสิทธิ์อ่านตรงบน `profiles` (`007_harden_profiles_privacy_and_buckets.sql`)?
- เพราะ `profiles` มีทั้งข้อมูลสาธารณะ (ชื่อร้าน/จังหวัด) และข้อมูลส่วนตัว (`sender_address`, `google_email`, `restriction_note`, `id_card_hash`, `verified_legal_name`)
- ถ้าเปิด PostgREST `select` ให้ `anon` อ่านตรง ใครก็ได้จะดึงที่อยู่ผู้ส่งและอีเมลร้านค้าได้ทั้งหมด จึงปิดสิทธิ์แล้วคัดเฉพาะฟิลด์ที่ต้องใช้ผ่านฝั่ง server เท่านั้น

### 3.5 ทำไมระบบตรวจสลิป/KYC ต้องเก็บแค่ Salted Hash?
- หากเก็บ `transRef`, `senderAccount`, `line_user_id` หรือเลขบัตรประชาชนแบบ plaintext หรือ SHA-256 ธรรมดา อาจถูกย้อนกลับ (brute-force/rainbow table) ได้ โดยเฉพาะเลขบัตร 13 หลัก
- การใช้ **HMAC-SHA256 คู่กับ secret pepper (`KYC_HASH_PEPPER`)** ทำให้เดากลับไม่ได้ แต่ยังเทียบซ้ำแบบ deterministic ได้ 100%

---

## 4. Storage Buckets & การควบคุมสิทธิ์

| Bucket | ประเภท | วัตถุประสงค์ | ใครเข้าถึงได้ |
|---|---|---|---|
| `siamxo-kyc` | **Private** | รูป Selfie ยืนยันตัวตน (และรูปบัตรชั่วคราวก่อนลบทันที) | `service_role` / Signed URL สำหรับแอดมินเท่านั้น |
| `siamxo-evidence` | **Private** | ภาพหลักฐานข้อร้องเรียนและคำชี้แจงผู้ขาย | `service_role` / Signed URL สำหรับแอดมินเท่านั้น |
| `siamxo-payments` | **Private** | สลิปชำระค่าแพ็กเกจ / Boost | `service_role` / Signed URL สำหรับแอดมินเท่านั้น |
| Public Listing Media / R2 | Public CDN | รูปพระเครื่องที่ผู้ขายต้องการเผยแพร่ + รูปโปรไฟล์/ปกร้าน | สาธารณะ |

---

## 5. สิทธิของเจ้าของข้อมูลส่วนบุคคล (PDPA Data Subject Rights)

ผู้ใช้สามารถใช้สิทธิตาม พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 ได้ดังนี้:
- **แก้ไขข้อมูลด้วยตนเอง:** หน้า `/dashboard/settings` (เบอร์โทร, LINE ID, ที่อยู่ผู้ส่ง, รูปโปรไฟล์/หน้าปก)
- **ขอเข้าถึง / ขอสำเนา / ขอให้ลบ / ถอนความยินยอม / ลบบัญชี:** ติดต่อ `siamxo.admin@gmail.com` (ดำเนินการภายใน 15–30 วันทำการ ตามที่ระบุใน `/privacy`)

---

## 6. Checklist ที่ต้องเก็บตกก่อนเปิดใช้งานจริง (Pre-Launch PDPA)

- [x] **อัปเดตหน้า `/privacy` (`src/app/privacy/page.tsx`):** *(อัปเดตแล้ว 29 ธ.ค. 2569)*
  - เพิ่มหัวข้อ **ระบบรีวิวและป้าย `Payment Verified`** (อธิบายว่าใช้ผู้ให้บริการ SlipOK/EasySlip ตรวจครั้งเดียวแล้วไม่เก็บรูปสลิป เก็บเฉพาะค่า hash กันซ้ำ และไม่ใช่การรับรองพระแท้)
  - เพิ่มหัวข้อ **สลิปชำระค่าแพ็กเกจและบริการ Boost** (เก็บใน private bucket เพื่อการตรวจสอบและบัญชี)
  - ระบุชื่อผู้ให้บริการบุคคลที่สามที่ใช้งานจริง (Supabase, Vercel, Cloudflare R2, Google Gemini, LINE Login, Google Login, SlipOK/EasySlip, Sentry)
- [ ] **ตั้งค่า Secret Pepper ให้ถาวร:** ตั้งค่า `KYC_HASH_PEPPER` แบบสุ่มยาวใน Production และ **ห้ามเปลี่ยน** หลังมีข้อมูลผู้ใช้จริง (ถ้าเปลี่ยน ค่า hash เดิมใน `profiles` และ `seller_reviews` จะเทียบซ้ำไม่ได้)
- [x] **ทำขั้นตอนลบบัญชี (30-Day Deactivation → Auto Anonymization):** *(ทำแล้ว 29 ธ.ค. 2569 — `supabase/016_account_deletion_30d.sql`, `src/app/api/profile/account-deletion/route.ts`, `src/components/AccountDeletionCard.tsx`, `src/components/AccountRestoreBanner.tsx`, และเพิ่มขั้นตอนใน `src/app/api/cron/nightly/route.ts`)* พักบัญชี/ซ่อนหน้าร้านทันที 30 วัน กู้คืนได้ก่อนครบกำหนด และครบ 30 วันจะลบ/ทำให้ข้อมูลส่วนตัวไม่ระบุตัวตนอัตโนมัติ (ระงับไว้หากมีข้อร้องเรียนค้าง และคงเก็บ `audit_logs`, ประวัติชำระเงิน/ภาษี, `reports`, `id_card_hash` ตาม PDPA ม.33)
- [ ] **กำหนดนโยบายลบสลิปเก่าใน `siamxo-payments`:** หลังตรวจสอบ/บันทึกบัญชีเรียบร้อยแล้ว กำหนดระยะเวลาล้างรูปสลิปเก่า (เช่น 90–180 วัน หรือแยกเก็บตามข้อกำหนดภาษี ≥ 5 ปีเฉพาะรายการที่จำเป็น)
- [ ] **กำหนด Retention ของ `audit_logs`:** เก็บ ≥ 90 วันตาม พ.ร.บ. คอมพิวเตอร์ฯ และตั้งรอบล้างข้อมูลที่เก่ากว่ากรอบเวลาที่กำหนด
- [ ] **Consent / Cookie Banner:** หากเปิด Google AdSense หรือเครื่องมือวัดผลบุคคลที่สามแบบเต็มรูปแบบ ให้เพิ่มแถบแจ้ง/เลือกจัดการคุกกี้ตามความเหมาะสม
- [ ] **Sentry Privacy Scrubbing:** ตรวจสอบก่อน Launch ว่าไม่ส่ง PII (เช่น เลขบัตร, ที่อยู่ผู้ส่ง, รูปสลิป, token) ขึ้น Sentry event logs
