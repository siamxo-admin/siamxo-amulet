import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ChevronRight, Printer } from "lucide-react";
import { loadSellerProfile } from "@/lib/auth/profile-server";
import { getCurrentSession } from "@/lib/auth/session";
import { fetchSellerListings } from "@/lib/supabase/data";
import { ShippingLabelClient } from "@/components/ShippingLabelClient";

export const dynamic = "force-dynamic";

export default async function ShippingLabelPage({
  searchParams,
}: {
  searchParams: Promise<{ listing?: string }>;
}) {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login?next=%2Fdashboard%2Fshipping-label");
  }

  const sp = await searchParams;
  const [{ profile }, myListings] = await Promise.all([
    loadSellerProfile(session),
    fetchSellerListings(session.userId),
  ]);

  const listingOptions = myListings.map((l) => ({
    id: l.id,
    title: l.title,
    stockCode: l.attributes.stockCode ? String(l.attributes.stockCode) : undefined,
  }));

  return (
    <div className="mx-auto max-w-[1320px] px-3 pt-3 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-4 md:pb-14 space-y-3.5 sm:space-y-4">
      <div className="card-float px-3.5 py-3 sm:px-6 sm:py-3.5 space-y-1">
        <nav className="hidden sm:flex items-center gap-1.5 text-[13px] text-[#666662]">
          <Link href="/dashboard" className="hover:text-brand">
            บัญชีและร้านของฉัน
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-[#A8A8A0]" />
          <span className="font-medium text-ink">พิมพ์ใบจ่าหน้าซองพัสดุ</span>
        </nav>
        <div className="flex items-start sm:items-baseline gap-2.5 sm:gap-3">
          <Link
            href="/dashboard"
            aria-label="กลับหน้าบัญชี"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F3F3F0] text-ink hover:bg-[#E7E7E2] active:scale-95 transition sm:hidden"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0 flex-1 space-y-0.5 sm:flex sm:flex-wrap sm:items-baseline sm:gap-x-3">
            <h1 className="text-[17px] sm:text-2xl font-bold text-ink inline-flex items-center gap-1.5 sm:gap-2 leading-snug">
              <Printer className="h-4.5 w-4.5 sm:h-5 sm:w-5 text-cerulean shrink-0" />
              <span>
                พิมพ์ใบจ่าหน้าซองพัสดุ
                <span className="hidden sm:inline"> (100×150 mm Thermal &amp; A4)</span>
              </span>
            </h1>
            <p className="text-[12px] sm:text-[13.5px] text-[#666662] leading-snug">
              ดึงที่อยู่ผู้ส่งจาก{" "}
              <Link href="/dashboard/settings" className="text-cerulean hover:underline font-medium">
                ตั้งค่าข้อมูลผู้ขาย
              </Link>{" "}
              อัตโนมัติ — วางที่อยู่ผู้รับจาก LINE แล้วพิมพ์ได้ทันที
            </p>
          </div>
        </div>
      </div>

      <ShippingLabelClient
        initialSenderName={profile.senderName || profile.displayName}
        initialSenderPhone={profile.phonePublic}
        initialSenderAddress={profile.senderAddress}
        listings={listingOptions}
        initialListingId={sp.listing}
      />
    </div>
  );
}
