import type { Metadata } from "next";
import Link from "next/link";
import { Cookie, Lock, Scale, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "นโยบายความเป็นส่วนตัว (Privacy Policy)",
  description:
    "นโยบายคุ้มครองข้อมูลส่วนบุคคล (PDPA) การใช้คุกกี้ Google AdSense และ LINE Login ของ SiamXO",
};

const UPDATED_DATE = "29 ธันวาคม 2569";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-6 pb-16 sm:px-6 space-y-6">
      {/* Header */}
      <header className="card-float p-6 sm:p-8 space-y-3">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-sage-soft px-3 py-1 text-[12px] font-semibold text-sage-dark">
          <ShieldCheck className="h-3.5 w-3.5" />
          PDPA · LINE Login · Google AdSense · อัปเดตล่าสุด {UPDATED_DATE}
        </div>
        <h1 className="text-2xl sm:text-[30px] font-bold tracking-tight text-ink">
          นโยบายความเป็นส่วนตัว (Privacy Policy)
        </h1>
        <p className="text-[14.5px] text-[#555550] leading-relaxed">
          <strong>SiamXO</strong> ให้ความสำคัญกับการคุ้มครองข้อมูลส่วนบุคคลของท่านตามพระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล
          พ.ศ. 2562 (PDPA) นโยบายนี้อธิบายว่าเราเก็บรวบรวม ใช้ เปิดเผย และดูแลข้อมูลของท่านอย่างไร
        </p>
      </header>

      {/* Body */}
      <article className="card-float p-6 sm:p-9 space-y-7 text-[15px] leading-[1.8] text-[#2E2E2B]">
        <section className="space-y-2.5">
          <h2 className="text-[18px] font-bold text-ink">1. ข้อมูลส่วนบุคคลที่เราเก็บรวบรวม</h2>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>
              <strong>ข้อมูลการเข้าสู่ระบบ (LINE Login / Google):</strong>{" "}
              เมื่อท่านเข้าสู่ระบบด้วย LINE หรือ Google เราจะได้รับเฉพาะ{" "}
              <em>ชื่อโปรไฟล์, รูปโปรไฟล์, อีเมลที่ยืนยันแล้ว (กรณี Google) และรหัสผู้ใช้ภายใน</em>{" "}
              (เราไม่สามารถอ่านแชทส่วนตัว อีเมล หรือโพสต์แทนท่านได้)
            </li>
            <li>
              <strong>ข้อมูลผู้ขายที่ท่านเลือกเปิดเผยบนประกาศ:</strong> ชื่อร้าน, เบอร์โทรศัพท์, LINE ID
              และจังหวัด เพื่อให้ผู้สนใจซื้อติดต่อท่านได้โดยตรง
            </li>
            <li>
              <strong>ข้อมูลผู้ส่งที่เก็บเป็นความลับ:</strong> ชื่อและที่อยู่ผู้ส่งที่ท่านกรอกในหน้าตั้งค่าบัญชี
              เพื่อใช้สำหรับสร้างใบจ่าหน้าซองพัสดุของท่านเอง ข้อมูลส่วนนี้<strong>ไม่เผยแพร่ต่อสาธารณะ</strong>
            </li>
            <li>
              <strong>ข้อมูลยืนยันตัวตนผู้ขาย (Hybrid KYC):</strong>{" "}
              เมื่อผู้ขายยื่นขอยืนยันตัวตน ระบบจะใช้รูปบัตรประชาชนเพื่อตรวจสอบใบหน้าและชื่อ–นามสกุลจริงเท่านั้น
              และจะ <strong>ลบรูปบัตรประชาชนออกจากระบบทันทีหลังกดอนุมัติหรือปฏิเสธ</strong>{" "}
              โดยเก็บรักษาไว้เฉพาะรูปถ่ายยืนยันตัวตนถือป้าย (เข้าถึงได้เฉพาะผู้ดูแลระบบ),
              ชื่อ–นามสกุลที่ยืนยันแล้ว, รหัสอ้างอิงที่เข้ารหัสแล้วแทนเลขบัตรประชาชน,
              เลขท้ายบัตร 4 หลัก และบันทึกเวลาการยินยอมเพื่อป้องกันการสวมรอยและการตรวจสอบตามกฎหมาย
            </li>
            <li>
              <strong>ข้อมูลรีวิวผู้เช่าบูชาและป้าย Payment Verified:</strong>{" "}
              คะแนนและข้อความรีวิวจะแสดงต่อสาธารณะในหน้าร้าน (จำกัด 1 ครั้งต่อเดือนต่อบัญชี / บัญชี LINE เพื่อป้องกันการปั่นรีวิว)
              หากผู้ซื้อเลือกแนบสลิปโอนเงินเพื่อรับป้าย <strong>Payment Verified</strong> (ไม่บังคับ)
              ระบบจะส่งสลิปไปตรวจสอบผ่านผู้ให้บริการตรวจสลิปอัตโนมัติ (SlipOK หรือ EasySlip) เพียงครั้งเดียวแล้ว{" "}
              <strong>ไม่บันทึกและไม่แสดงรูปสลิปให้ร้านค้าหรือบุคคลอื่นเห็น</strong>{" "}
              โดยเก็บเฉพาะสถานะการยืนยันและรหัสอ้างอิงที่เข้ารหัสแบบทางเดียวเพื่อป้องกันการใช้สลิปซ้ำเท่านั้น
              (ป้าย Payment Verified ยืนยันเฉพาะรายการโอนเงินจริง ไม่ใช่การรับรองพระแท้)
            </li>
            <li>
              <strong>สลิปชำระค่าแพ็กเกจและบริการดันประกาศ (Boost):</strong>{" "}
              เมื่อผู้ขายสมัครแพ็กเกจหรือซื้อบริการ Boost ระบบจะจัดเก็บรูปสลิป ยอดเงิน และเลขอ้างอิงการโอน
              ไว้ในพื้นที่ปิดที่เข้าถึงได้เฉพาะผู้ดูแลระบบเพื่อการตรวจสอบคำสั่งซื้อและหลักฐานทางบัญชี
            </li>
            <li>
              <strong>ข้อมูลประกาศ รายงานปัญหา และภาพหลักฐาน (เก็บเป็นความลับ):</strong>{" "}
              รูปภาพสินค้า รายละเอียดประกาศ รวมถึงข้อมูลและภาพหลักฐานจากการแจ้งปัญหาหรือคำชี้แจงของผู้ขาย
              โดยภาพหลักฐานข้อร้องเรียนจะจัดเก็บในพื้นที่ปิดที่เข้าถึงได้เฉพาะผู้ดูแลระบบเพื่อการตรวจสอบภายในเท่านั้น{" "}
              <strong>ไม่นำออกเผยแพร่ต่อสาธารณะ</strong>{" "}
              และเก็บข้อมูลจราจรทางคอมพิวเตอร์ (เช่น IP Address, เบราว์เซอร์, เวลาเข้าใช้งาน) เพื่อความปลอดภัยและการปฏิบัติตามกฎหมาย
            </li>
          </ul>
        </section>

        <section className="space-y-2.5 border-t border-black/[0.06] pt-6">
          <h2 className="text-[18px] font-bold text-ink">2. วัตถุประสงค์ในการใช้ข้อมูล</h2>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>ยืนยันตัวตนในการเข้าสู่ระบบและจัดการบัญชีสมาชิก ประกาศ และร้านค้าของท่าน</li>
            <li>แสดงช่องทางติดต่อที่ท่านระบุไว้เพื่อให้ผู้ซื้อและผู้ขายสื่อสารกันโดยตรง</li>
            <li>ช่วยกรอกข้อมูลเริ่มต้นในการลงประกาศและการสร้างการ์ดแชร์หรือใบจ่าหน้าซองพัสดุ</li>
            <li>ป้องกันสแปม การสวมรอย การละเมิดสิทธิ์ และการฉ้อโกงบนแพลตฟอร์ม</li>
            <li>ปรับปรุงคุณภาพเว็บไซต์และการแสดงโฆษณาที่เหมาะสม</li>
          </ul>
        </section>

        <section className="space-y-2.5 border-t border-black/[0.06] pt-6">
          <h2 className="text-[18px] font-bold text-ink">
            3. การประมวลผลรูปภาพด้วย AI
          </h2>
          <p>
            เมื่อท่านใช้เครื่องมือสแกนรูปพระเครื่องฟรี (<code>/scan</code>)
            รูปภาพที่อัปโหลดจะถูกส่งไปประมวลผลชั่วคราวผ่านบริการ AI เพื่อสรุปข้อมูลเบื้องต้นเท่านั้น{" "}
            <strong>SiamXO ไม่บันทึกรูปภาพจากหน้าสแกนเก็บไว้ในคลังภาพถาวร</strong>{" "}
            เว้นแต่ท่านจะเลือกนำรูปนั้นไปลงประกาศขายด้วยตนเองในหน้า <code>/sell</code>
          </p>
        </section>

        <section className="space-y-2.5 border-t border-black/[0.06] pt-6">
          <h2 className="text-[18px] font-bold text-ink flex items-center gap-2">
            <Cookie className="h-5 w-5 text-cerulean" />
            4. คุกกี้และโฆษณาบุคคลที่สาม (Google AdSense)
          </h2>
          <p>
            SiamXO ใช้คุกกี้ที่จำเป็นต่อการทำงานของเว็บไซต์ (เช่น การคงสถานะการเข้าสู่ระบบอย่างปลอดภัย)
            และอาจแสดงโฆษณาจากผู้ให้บริการบุคคลที่สาม รวมถึง <strong>Google AdSense</strong>:
          </p>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>
              ผู้ให้บริการบุคคลที่สาม รวมถึง Google อาจใช้คุกกี้เพื่อแสดงโฆษณาตามประวัติการเข้าชมเว็บไซต์นี้หรือเว็บไซต์อื่นของผู้ใช้
            </li>
            <li>
              การใช้คุกกี้โฆษณาของ Google ช่วยให้ Google และพาร์ตเนอร์สามารถแสดงโฆษณาที่ตรงกับความสนใจของผู้ใช้งานได้
            </li>
            <li>
              ท่านสามารถเลือกปิดโฆษณาตามความสนใจ (Personalized Advertising) ได้ตลอดเวลาที่{" "}
              <a
                href="https://adssettings.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-cerulean underline"
              >
                การตั้งค่าโฆษณาของ Google (Google Ads Settings)
              </a>{" "}
              หรือตั้งค่าปฏิเสธคุกกี้ผ่านเบราว์เซอร์ของท่าน
            </li>
          </ul>
        </section>

        <section className="space-y-2.5 border-t border-black/[0.06] pt-6">
          <h2 className="text-[18px] font-bold text-ink">5. การเปิดเผยข้อมูลแก่บุคคลภายนอก</h2>
          <p>
            <strong>เราไม่ขายข้อมูลส่วนบุคคลของท่านให้แก่บุคคลภายนอก</strong>{" "}
            ข้อมูลจะถูกประมวลผลผ่านผู้ให้บริการโครงสร้างพื้นฐานที่เชื่อถือได้เท่าที่จำเป็นต่อการให้บริการเท่านั้น
            ได้แก่ <strong>Supabase</strong> (ฐานข้อมูลและพื้นที่จัดเก็บไฟล์),{" "}
            <strong>Vercel</strong> (คลาวด์โฮสติ้ง),{" "}
            <strong>Cloudflare R2</strong> (การจัดเก็บรูปภาพประกาศและ CDN),{" "}
            <strong>Google Gemini</strong> (AI วิเคราะห์รูปพระชั่วคราว),{" "}
            <strong>LINE Login / Google Login</strong> (การยืนยันตัวตน),{" "}
            <strong>SlipOK / EasySlip</strong> (การตรวจสอบสลิปอัตโนมัติเมื่อเปิดใช้งาน), และ{" "}
            <strong>Sentry</strong> (การตรวจจับข้อผิดพลาดทางเทคนิค)
            หรือเปิดเผยตามหมายเรียก/คำสั่งของศาลและพนักงานเจ้าหน้าที่ตามที่กฎหมายกำหนด
          </p>
        </section>

        <section className="space-y-2.5 border-t border-black/[0.06] pt-6">
          <h2 className="text-[18px] font-bold text-ink flex items-center gap-2">
            <Lock className="h-5 w-5 text-sage-dark" />
            6. การเก็บรักษาความปลอดภัยและระยะเวลาจัดเก็บ
          </h2>
          <p>
            เราใช้มาตรการรักษาความปลอดภัยตามมาตรฐาน เช่น การเข้ารหัสการเชื่อมต่อ (HTTPS),
            การเข้ารหัสทางเดียว (Salted HMAC-SHA256) แทนการเก็บเลขบัตรประชาชนหรือรหัสอ้างอิงสลิปแบบเปิดเผย,
            และการจำกัดสิทธิ์เข้าถึงฐานข้อมูลและพื้นที่เก็บไฟล์ส่วนตัว (เฉพาะผู้ดูแลระบบ)
            เราจะเก็บรักษาข้อมูลส่วนบุคคลของท่านเท่าที่จำเป็นตลอดระยะเวลาที่ท่านเป็นสมาชิก
            หรือตามระยะเวลาที่กฎหมายกำหนด (เช่น ข้อมูลจราจรทางคอมพิวเตอร์ไม่น้อยกว่า 90 วันตาม พ.ร.บ. คอมพิวเตอร์)
            และประกาศสำหรับสมาชิกฟรีที่ถูกพักไว้โดยไม่แก้ไขนานเกิน 90 วันจะถูกลบออกอัตโนมัติพร้อมไฟล์ภาพที่เกี่ยวข้อง
          </p>
        </section>

        <section className="space-y-2.5 border-t border-black/[0.06] pt-6">
          <h2 className="text-[18px] font-bold text-ink">
            7. สิทธิของเจ้าของข้อมูลส่วนบุคคล (PDPA) การลบบัญชี และช่องทางติดต่อ
          </h2>
          <p>
            ท่านมีสิทธิขอเข้าถึง ขอรับสำเนา ขอแก้ไขข้อมูลให้ถูกต้อง ขอให้ลบหรือระงับการใช้ข้อมูล
            รวมถึงขอถอนความยินยอมหรือลบบัญชีผู้ใช้งานได้ตลอดเวลา โดยสามารถแก้ไขข้อมูลด้วยตนเองหรือกด{" "}
            <strong>“ขอลบบัญชี”</strong> ได้ทันทีที่หน้า{" "}
            <Link href="/dashboard/settings" className="font-semibold text-cerulean hover:underline">
              ตั้งค่าข้อมูลผู้ขาย
            </Link>{" "}
            หรือส่งคำขอมาที่อีเมลด้านล่าง
          </p>
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-[14px] space-y-1.5 text-[#3B3B37]">
            <p className="font-bold text-ink">
              ขั้นตอนการลบบัญชีผู้ใช้ (พักบัญชี 30 วันก่อนลบ/ทำให้ไม่ระบุตัวตน)
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <strong>พักบัญชีทันที 30 วัน:</strong> เมื่อกดยืนยันลบบัญชี หน้าร้านจะถูกซ่อน ประกาศที่เปิดขายถูกพักไว้ทั้งหมด
                และระบบออกจากระบบทันที (หากเปลี่ยนใจสามารถล็อกอินกลับมาเพื่อกด <em>“กู้คืนบัญชี”</em> ได้ก่อนครบ 30 วัน)
              </li>
              <li>
                <strong>ครบกำหนด 30 วัน:</strong> ระบบจะลบและทำให้ข้อมูลส่วนบุคคลไม่ระบุตัวตนอัตโนมัติ
                (ชื่อแสดงผล, รูปโปรไฟล์/ปก, เบอร์โทรศัพท์, LINE ID, อีเมล, ที่อยู่ผู้ส่ง, รายการที่ถูกใจ และรูปประกาศที่ยังไม่ปิดการขาย)
              </li>
              <li>
                <strong>ข้อยกเว้นตามกฎหมาย (PDPA มาตรา 33):</strong>{" "}
                ระบบจะระงับการลบชั่วคราวหากมีข้อร้องเรียนค้างอยู่ และยังคงเก็บรักษาเฉพาะข้อมูลที่จำเป็นตามกฎหมายหรือเพื่อป้องกันการสวมรอย
                ได้แก่ Log จราจรคอมพิวเตอร์ (ไม่น้อยกว่า 90 วันตาม พ.ร.บ. คอมพิวเตอร์ฯ), ประวัติการชำระเงินและบัญชี/ภาษี,
                หลักฐานข้อร้องเรียน และรหัสอ้างอิงที่เข้ารหัสแล้วแทนเลขบัตรประชาชน (กรณีเคยยืนยันตัวตน KYC)
              </li>
            </ul>
          </div>
          <div className="rounded-xl bg-[#F5F5F3] p-4 text-[14px] space-y-1">
            <p className="font-semibold text-ink">ผู้ควบคุมข้อมูลส่วนบุคคล — SiamXO</p>
            <p>
              อีเมล:{" "}
              <a
                href="mailto:siamxo.admin@gmail.com"
                className="font-semibold text-cerulean hover:underline"
              >
                siamxo.admin@gmail.com
              </a>
            </p>
            <p className="text-[13px] text-[#666662]">
              เราจะตรวจสอบและดำเนินการตามคำขอของท่านภายใน 15–30 วันทำการ
            </p>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.06] pt-5 text-[13.5px]">
          <Link
            href="/terms"
            className="inline-flex items-center gap-1.5 font-semibold text-cerulean hover:underline"
          >
            <Scale className="h-4 w-4" />
            อ่านเงื่อนไขการใช้งาน (Terms of Use) →
          </Link>
          <Link href="/" className="text-[#666662] hover:text-ink">
            ← กลับหน้าแรก
          </Link>
        </div>
      </article>
    </div>
  );
}
