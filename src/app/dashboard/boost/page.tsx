import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight, Star } from "lucide-react";
import { getCurrentSession } from "@/lib/auth/session";
import { fetchSellerListings } from "@/lib/supabase/data";
import { BoostCheckoutClient } from "@/components/BoostCheckoutClient";

export const dynamic = "force-dynamic";

export default async function DashboardBoostPage({
  searchParams,
}: {
  searchParams: Promise<{ listing?: string }>;
}) {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login?next=%2Fdashboard%2Fboost");
  }

  const sp = await searchParams;
  const myListings = await fetchSellerListings(session.userId);
  const activeListings = myListings
    .filter((l) => l.status === "active")
    .map((l) => ({
      id: l.id,
      title: l.title,
      isFeatured: l.isFeatured,
    }));

  return (
    <div className="mx-auto max-w-[1120px] px-4 pt-4 pb-14 sm:px-6 space-y-4">
      <div className="card-float px-5 py-3.5 sm:px-6 space-y-1">
        <nav className="flex items-center gap-1.5 text-[13px] text-[#666662]">
          <Link href="/dashboard" className="hover:text-brand">
            บัญชีและร้านของฉัน
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-[#A8A8A0]" />
          <span className="font-medium text-ink">ปักหมุดแนะนำ &amp; โปรโมตพระ</span>
        </nav>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <h1 className="text-xl sm:text-2xl font-bold text-ink inline-flex items-center gap-2">
            <Star className="h-5 w-5 text-sage-dark fill-sage-dark shrink-0" />
            <span>ปักหมุดแนะนำ &amp; โปรโมตพระ</span>
          </h1>
          <p className="text-[13.5px] text-[#666662]">
            บริการเสริม (ชำระ PromptPay) เพื่อขึ้นแถบ &quot;พระเด่นแนะนำ&quot; หน้าแรกและด้านบนสุดของหมวดหมู่
          </p>
        </div>
      </div>

      <BoostCheckoutClient
        listings={activeListings}
        initialListingId={sp.listing}
      />
    </div>
  );
}
