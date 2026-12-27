import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, FileText, Scale, ShieldAlert } from "lucide-react";

export const metadata: Metadata = {
  title: "เงื่อนไขการใช้งาน (Terms of Use)",
  description:
    "เงื่อนไขและข้อตกลงการใช้งานแพลตฟอร์ม SiamXO สำหรับผู้ซื้อและผู้ขายพระเครื่องและของสะสม",
};

const UPDATED_DATE = "28 ธันวาคม 2569";

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-[920px] px-4 pt-6 pb-16 sm:px-6 space-y-6">
      {/* Header */}
      <header className="card-float p-6 sm:p-8 space-y-3">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-cerulean-soft px-3 py-1 text-[12px] font-semibold text-cerulean">
          <Scale className="h-3.5 w-3.5" />
          ข้อตกลงทางกฎหมาย · อัปเดตล่าสุด {UPDATED_DATE}
        </div>
        <h1 className="text-2xl sm:text-[30px] font-bold tracking-tight text-ink">
          เงื่อนไขการใช้งาน (Terms of Use)
        </h1>
        <p className="text-[14.5px] text-[#555550] leading-relaxed">
          กรุณาอ่านเงื่อนไขการใช้งานนี้อย่างละเอียดก่อนเข้าใช้งานเว็บไซต์และบริการของ{" "}
          <strong>SiamXO</strong> การเข้าชม การสมัครสมาชิก การใช้เครื่องมือ AI
          หรือการลงประกาศ ถือว่าท่านได้อ่าน เข้าใจ และตกลงผูกพันตามเงื่อนไขทั้งหมดนี้แล้ว
        </p>

        {/* Key Summary Box */}
        <div className="flex items-start gap-3 rounded-2xl bg-amber-50/90 p-4 text-[13.5px] leading-relaxed text-amber-950">
          <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
          <p>
            <strong>สรุปสาระสำคัญ:</strong> SiamXO เป็นเพียง{" "}
            <strong>พื้นที่ลงประกาศซื้อขายออนไลน์ (คนกลางด้านพื้นที่แสดงข้อมูลเท่านั้น)</strong>{" "}
            ไม่ได้เป็นคู่สัญญา ไม่รับฝากเงิน/พักเงิน ไม่รับประกันพระแท้–เก๊
            และไม่รับผิดชอบต่อข้อพิพาทใดๆ ระหว่างผู้ซื้อและผู้ขาย
            การตกลงราคา การชำระเงิน การจัดส่ง และการรับประกันเป็นความรับผิดชอบของคู่กรณีโดยตรงทั้งสิ้น
          </p>
        </div>
      </header>

      {/* Body */}
      <article className="card-float p-6 sm:p-9 space-y-7 text-[15px] leading-[1.8] text-[#2E2E2B]">
        <section className="space-y-2.5">
          <h2 className="text-[18px] font-bold text-ink">
            1. สถานะและขอบเขตการให้บริการของแพลตฟอร์ม
          </h2>
          <p>
            เว็บไซต์ <strong>SiamXO</strong> ให้บริการในฐานะ{" "}
            <strong>พื้นที่สื่อกลางสำหรับลงประกาศแสดงข้อมูลสินค้า (Online Classifieds Platform)</strong>{" "}
            เพื่อให้ผู้ขายและผู้ซื้อติดต่อตกลงซื้อขายหรือแลกเปลี่ยนกันเองโดยตรง
          </p>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>
              SiamXO <strong>มิใช่</strong> ผู้ขาย ผู้ซื้อ นายหน้า ตัวแทนจำหน่าย ผู้จัดการประมูล
              ผู้ให้บริการรับฝากเงินหรือพักเงินกลาง (Escrow) ผู้ให้บริการขนส่ง
              หรือสถาบันตรวจสอบรับรองความแท้ของพระเครื่องและของสะสม
            </li>
            <li>
              SiamXO ไม่ได้ครอบครอง ตรวจสอบ หรือสัมผัสวัตถุมงคลและสินค้าจริงที่ลงประกาศบนเว็บไซต์
            </li>
          </ul>
        </section>

        <section className="space-y-2.5 border-t border-black/[0.06] pt-6">
          <h2 className="text-[18px] font-bold text-ink">
            2. ความรับผิดชอบของผู้ขายและผู้ซื้อแต่เพียงผู้เดียว
          </h2>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>
              <strong>ความรับผิดชอบของผู้ขาย:</strong> ผู้ขายเป็นผู้รับผิดชอบแต่เพียงผู้เดียวต่อความถูกต้อง
              ความสมบูรณ์ และความเป็นจริงของข้อมูลทั้งหมดที่เผยแพร่ ได้แก่ ชื่อรุ่น ชื่อพระเกจิ วัด ปี พ.ศ.
              เนื้อพระ โค้ด/เลขรัน รูปถ่าย บัตรรับรองพระแท้ ราคา เงื่อนไขการรับประกัน
              ตลอดจนสิทธิ์อันชอบธรรมในการครอบครองและจำหน่ายสินค้านั้น
            </li>
            <li>
              <strong>ความรับผิดชอบของผู้ซื้อ:</strong> ผู้ซื้อต้องใช้วิจารณญาณตรวจสอบข้อมูล รูปภาพ
              บัตรรับรอง ประวัติผู้ขาย และตกลงเงื่อนไขการรับประกันหรือการนัดรับกับผู้ขายโดยตรงก่อนโอนเงินทุกครั้ง
            </li>
            <li>
              <strong>การระงับข้อพิพาท:</strong> หากเกิดข้อพิพาทใดๆ เช่น พระไม่ตรงปก ปัญหาความแท้–เก๊
              การไม่จัดส่งสินค้า การชำรุดระหว่างขนส่ง หรือการขอคืนเงิน
              ผู้ซื้อและผู้ขายต้องดำเนินการเจรจา แก้ไข หรือใช้สิทธิตามกฎหมายระหว่างกันเองโดยตรง
              SiamXO ไม่มีส่วนเกี่ยวข้องและไม่มีหน้าที่ชดใช้ความเสียหายแทนฝ่ายใดทั้งสิ้น
            </li>
          </ul>
        </section>

        <section className="space-y-2.5 border-t border-black/[0.06] pt-6">
          <h2 className="text-[18px] font-bold text-ink">
            3. ข้อจำกัดของเครื่องมือ AI และข้อมูลอ้างอิงบนเว็บไซต์
          </h2>
          <p>
            ฟีเจอร์สแกนรูปด้วย AI (<code>/scan</code>) ระบบช่วยร่างคำบรรยาย
            และบทความให้ความรู้บนเว็บไซต์จัดทำขึ้นเพื่ออำนวยความสะดวกและเป็นข้อมูลประกอบการศึกษาเบื้องต้นเท่านั้น
          </p>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>
              ผลวิเคราะห์จาก AI อาจมีความคลาดเคลื่อนในชื่อรุ่น วัด ปี พ.ศ. เลขไทย หรือเนื้อพระได้
              และ <strong>ไม่ใช่การรับรองพระแท้–เก๊ 100% หรือการกำหนดราคากลาง</strong>
            </li>
            <li>
              ผู้ใช้งานต้องตรวจสอบความถูกต้องจากองค์จริง กล่องเดิม หรือใช้บริการจากสถาบันตรวจสอบมาตรฐานด้วยตนเอง
              SiamXO ไม่รับผิดชอบต่อความเสียหายใดๆ ที่เกิดจากการตัดสินใจซื้อขายโดยอ้างอิงผลจาก AI
            </li>
          </ul>
        </section>

        <section className="space-y-2.5 border-t border-black/[0.06] pt-6">
          <h2 className="text-[18px] font-bold text-ink">
            4. ป้ายยืนยันตัวตน (KYC) และหน้าตรวจสอบรายชื่อร้องเรียน
          </h2>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>
              ป้ายสถานะยืนยันตัวตน (KYC) หมายถึงผู้ขายได้ส่งข้อมูลยืนยันตัวตนเบื้องต้นตามหลักเกณฑ์ของแพลตฟอร์ม ณ
              เวลาที่ตรวจสอบเท่านั้น <strong>มิได้เป็นการค้ำประกันความแท้ของสินค้า</strong>{" "}
              หรือรับประกันความเสี่ยงทางการเงินในทุกกรณี
            </li>
            <li>
              ข้อมูลในหน้าตรวจสอบรายชื่อร้องเรียน (<code>/report</code>)
              เป็นรายงานจากผู้ใช้งานเพื่อการเฝ้าระวังเบื้องต้น
              ผู้แจ้งต้องรับผิดชอบต่อความถูกต้องของข้อความและหลักฐานที่ส่งเข้ามาด้วยตนเอง
            </li>
          </ul>
        </section>

        <section className="space-y-2.5 border-t border-black/[0.06] pt-6">
          <h2 className="text-[18px] font-bold text-ink">
            5. เนื้อหาและพฤติกรรมต้องห้าม
          </h2>
          <p>ห้ามมิให้ผู้ใช้งานกระทำการดังต่อไปนี้บน SiamXO:</p>
          <ul className="list-disc pl-6 space-y-1.5">
            <li>ลงประกาศหลอกลวง ฉ้อโกง ปลอมแปลงบัตรรับรอง หรือแอบอ้างเป็นผู้อื่น</li>
            <li>นำรูปภาพพระเครื่องหรือทรัพย์สินทางปัญญาของผู้อื่นมาลงโดยไม่ได้รับอนุญาต</li>
            <li>ลงประกาศสินค้าผิดกฎหมาย อาวุธ สารเสพติด หรือเนื้อหาที่ขัดต่อความสงบเรียบร้อยและศีลธรรมอันดี</li>
            <li>ใช้บอต สแปมประกาศ ยัดคำค้น/แท็กที่ไม่เกี่ยวข้อง หรือกระทำการใดๆ ที่รบกวนการทำงานของระบบ</li>
          </ul>
        </section>

        <section className="space-y-2.5 border-t border-black/[0.06] pt-6">
          <h2 className="text-[18px] font-bold text-ink">
            6. สิทธิในการลบประกาศ ระงับบัญชี และความร่วมมือตามกฎหมาย
          </h2>
          <p>
            SiamXO สงวนสิทธิ์ในการแก้ไข ซ่อน ลบประกาศ หรือระงับ/ยกเลิกบัญชีผู้ใช้งานได้ทันทีโดยไม่ต้องแจ้งให้ทราบล่วงหน้า
            หากพบหรือได้รับแจ้งว่ามีการละเมิดเงื่อนไขการใช้งาน การละเมิดลิขสิทธิ์ หรือมีเหตุอันควรสงสัยว่าเป็นการฉ้อโกง
          </p>
          <p>
            ในกรณีที่มีหมายเรียก คำสั่งศาล หรือคำร้องขออย่างเป็นทางการจากพนักงานเจ้าหน้าที่ตามกฎหมาย
            (รวมถึง พ.ร.บ. ว่าด้วยการกระทำความผิดเกี่ยวกับคอมพิวเตอร์) SiamXO
            ยินดีให้ความร่วมมือในการส่งมอบข้อมูลที่จัดเก็บไว้ตามขั้นตอนของกฎหมาย
          </p>
        </section>

        <section className="space-y-2.5 border-t border-black/[0.06] pt-6">
          <h2 className="text-[18px] font-bold text-ink">
            7. ข้อจำกัดความรับผิดและการชดใช้ค่าเสียหาย
          </h2>
          <p>
            ภายใต้ขอบเขตสูงสุดที่กฎหมายอนุญาต SiamXO ผู้บริหาร พนักงาน และผู้พัฒนา
            ไม่ต้องรับผิดชอบต่อความเสียหายทางตรง ทางอ้อม ความเสียหายพิเศษ การสูญเสียรายได้หรือกำไร
            อันเนื่องมาจากการใช้งานเว็บไซต์ การหยุดชะงักของระบบ หรือการซื้อขายระหว่างผู้ใช้งาน
          </p>
          <p>
            ผู้ใช้งานตกลงที่จะปกป้องและชดใช้ค่าเสียหายให้แก่ SiamXO
            จากการเรียกร้อง ข้อพิพาท ค่าปรับ หรือค่าใช้จ่ายทางกฎหมายใดๆ
            อันเกิดจากข้อมูล ประกาศ รูปภาพ หรือการกระทำของผู้ใช้งานเอง
          </p>
        </section>

        <section className="space-y-2.5 border-t border-black/[0.06] pt-6">
          <h2 className="text-[18px] font-bold text-ink">
            8. การแก้ไขเงื่อนไข กฎหมายที่ใช้บังคับ และช่องทางติดต่อ
          </h2>
          <p>
            SiamXO อาจปรับปรุงเงื่อนไขการใช้งานนี้ได้ตามความเหมาะสมโดยเผยแพร่ฉบับล่าสุดบนหน้านี้
            เงื่อนไขนี้อยู่ภายใต้บังคับและการตีความตาม <strong>กฎหมายแห่งราชอาณาจักรไทย</strong>
          </p>
          <div className="rounded-xl bg-[#F5F5F3] p-4 text-[14px] space-y-1">
            <p className="font-semibold text-ink">ติดต่อผู้ดูแลระบบ / แจ้งลบประกาศละเมิดสิทธิ์:</p>
            <p>
              อีเมล:{" "}
              <a
                href="mailto:siamxo.admin@gmail.com"
                className="font-semibold text-cerulean hover:underline"
              >
                siamxo.admin@gmail.com
              </a>
            </p>
            <p>
              หรือแจ้งเรื่องผ่านหน้า{" "}
              <Link href="/report" className="font-semibold text-cerulean hover:underline">
                ตรวจสอบรายชื่อร้องเรียน / แจ้งปัญหา
              </Link>
            </p>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.06] pt-5 text-[13.5px]">
          <Link
            href="/privacy"
            className="inline-flex items-center gap-1.5 font-semibold text-cerulean hover:underline"
          >
            <FileText className="h-4 w-4" />
            อ่านนโยบายความเป็นส่วนตัว (Privacy Policy) →
          </Link>
          <Link href="/" className="text-[#666662] hover:text-ink">
            ← กลับหน้าแรก
          </Link>
        </div>
      </article>

      <div className="flex items-start gap-2.5 px-2 text-[12.5px] text-[#787872]">
        <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
        <p>
          เอกสารนี้จัดทำขึ้นเพื่อกำหนดขอบเขตการใช้งานแพลตฟอร์มอย่างชัดเจนระหว่างผู้ให้บริการและผู้ใช้งาน
        </p>
      </div>
    </div>
  );
}
