# SiamXO (`siamxo.com`) — AI-Native Amulet & Collectibles Engine

ตลาดพระเครื่องยุคใหม่ (Reusable Collectibles Engine) ที่ออกแบบให้สะอาดตา ไม่มีโฆษณารก พร้อม **AI สแกนรูปเช็กรุ่น + เทียบราคากลาง (`/scan`)**, **ลงประกาศไวด้วย AI (`/sell`)**, **ปุ่มโหลดการ์ดพระพร้อมแชร์ PNG + QR**, **ตัวกรองละเอียดภาษาเซียน**, และ **SEO ครบวงจร (`Product`/`Offer`/`FAQ`/`BreadcrumbList` JSON-LD + Auto Sitemap)**

## โครงสร้างแบรนด์ & เอกสาร
- **โดเมน:** `siamxo.com`
- **โลโก้หลัก (Concept 3 — Red XO Collector Seal):** `assets/branding/` และ `public/brand/` (`siamxo-logo.svg`, `siamxo-icon-square.svg`, `siamxo-icon-circle.svg`)
- **เอกสารแผนงาน & วิเคราะห์คู่แข่ง:**
  1. [01-collectibles-platform-blueprint.md](./docs/01-collectibles-platform-blueprint.md)
  2. [02-competitive-audit-prapantip-vs-ennxo.md](./docs/02-competitive-audit-prapantip-vs-ennxo.md)
  3. [03-financials-and-growth-playbook.md](./docs/03-financials-and-growth-playbook.md)

## เริ่มรันในเครื่อง (Local Dev)
```bash
npm install
copy .env.example .env.local   # (ไม่บังคับ: ใส่ GEMINI_API_KEY เพื่อเปิด AI วิเคราะห์รูปจริง)
npm run dev
```
เปิดที่ `http://localhost:3000`

### หน้าที่พร้อมใช้งานใน MVP
- `/` — หน้าแรก (ไม่มีโฆษณาป๊อปอัป, แสดงพระเด่นแนะนำทันทีบนจอแรก + Entity Chips)
- `/amulet` — ตลาดพระเครื่องพร้อม Filter ครบ (เนื้อพระ, บัตรรับรอง, กรอบ/เลี่ยม, ราคา, จังหวัด, KYC, ซ่อน/แสดง Sold Archive, เข้าใจคำย่อ `ลป.` / `ลพ.`)
- `/amulet/[slug]` — หน้า SEO Entity (เช่น `/amulet/phra-somdej`, `/amulet/luang-pu-thuat`, `/amulet/luang-phor-koon`) พร้อมช่วงราคากลาง + คู่มือ + FAQ JSON-LD
- `/item/[id]` — หน้ารายละเอียดพระ (Gallery, `Product`/`Offer` JSON-LD, ปุ่ม LINE/โทร 1-Click, **AI Price Anomaly Banner**, **ปุ่มโหลดการ์ด PNG + QR**, Seller Trust Card, Sold Archive banner)
- `/scan` — AI สแกนรูปเช็กรุ่น + เทียบราคากลางฟรี (เชื่อม `gemini-2.5-flash` เมื่อใส่ `GEMINI_API_KEY` หรือทำงานโหมดสาธิตอัตโนมัติ)
- `/sell` — หน้าลงขายพระเครื่องด้วย AI Auto-Fill ก่อนต้องล็อกอิน
- `/knowledge` & `/knowledge/[slug]` — คลังความรู้ SEO + รายการพระที่เปิดเช่าอยู่จริง
- `/sitemap.xml` & `/robots.txt` — Auto-generated SEO + Crawl-budget hygiene
- `supabase/schema.sql` — สคีมาฐานข้อมูล PostgreSQL + `pgvector` พร้อมวางใน Supabase
