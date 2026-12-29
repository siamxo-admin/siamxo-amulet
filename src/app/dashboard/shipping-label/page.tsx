import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight, Printer } from "lucide-react";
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
    <div className="mx-auto max-w-[1320px] px-4 pt-4 pb-14 sm:px-6 space-y-4">
      <div className="card-float px-5 py-3.5 sm:px-6 space-y-1">
        <nav className="flex items-center gap-1.5 text-[13px] text-[#666662]">
          <Link href="/dashboard" className="hover:text-brand">
            บัญชีและร้านของฉัน
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-[#A8A8A0]" />
          <span className="font-medium text-ink">พิมพ์ใบจ่าหน้าซองพัสดุ</span>
        </nav>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <h1 className="text-xl sm:text-2xl font-bold text-ink inline-flex items-center gap-2">
            <Printer className="h-5 w-5 text-cerulean shrink-0" />
            <span>พิมพ์ใบจ่าหน้าซองพัสดุ (100×150 mm Thermal &amp; A4)</span>
          </h1>
          <p className="text-[13.5px] text-[#666662]">
            ดึงที่อยู่ผู้ส่งจาก{" "}
            <Link href="/dashboard/settings" className="text-cerulean hover:underline">
              ตั้งค่าข้อมูลผู้ขาย
            </Link>{" "}
            อัตโนมัติ — วางที่อยู่ผู้รับจาก LINE แล้วพิมพ์ได้ทันที
          </p>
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
