import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { isAdminSession } from "@/lib/auth/admin";
import { loadSellerProfile } from "@/lib/auth/profile-server";
import { getCurrentSession } from "@/lib/auth/session";
import { isUuidString } from "@/lib/listing-utils";
import { getPlanLimits } from "@/lib/plans";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import {
  EditListingForm,
  type EditableListingInitial,
} from "@/components/EditListingForm";

export const dynamic = "force-dynamic";

export default async function EditListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }

  const { id } = await params;
  const admin = createSupabaseAdminClient();
  if (!admin) notFound();

  const isNumeric = /^\d+$/.test(id);
  if (!isNumeric && !isUuidString(id)) notFound();

  const query = admin
    .from("listings")
    .select(
      "id, public_code, title, description, price_thb, price_type, status, province, tags, attributes, entity:catalog_entities(slug), media:listing_media(id, r2_key, webp_urls, sort_order, phash)"
    )
    .eq("seller_id", session.userId);

  const [{ data: row }, { profile }] = await Promise.all([
    isNumeric
      ? query.eq("public_code", Number(id)).maybeSingle()
      : query.eq("id", id).maybeSingle(),
    loadSellerProfile(session),
  ]);

  if (!row) notFound();

  const adminFlag = isAdminSession(session);
  const planLimits = getPlanLimits(profile.planTier, adminFlag);

  const entityRaw = (row.entity ?? {}) as { slug?: string };
  const mediaRows = Array.isArray(row.media) ? row.media : [];
  const media = [...mediaRows]
    .sort(
      (a: { sort_order?: number }, b: { sort_order?: number }) =>
        (a.sort_order ?? 0) - (b.sort_order ?? 0)
    )
    .map(
      (m: {
        id: string;
        r2_key?: string;
        webp_urls?: { public?: string; full?: string; thumb?: string };
        phash?: string | null;
      }) => ({
        id: String(m.id),
        path: String(m.r2_key ?? ""),
        fullUrl: String(
          m.webp_urls?.full || m.webp_urls?.public || m.webp_urls?.thumb || ""
        ),
        thumbUrl: String(
          m.webp_urls?.thumb || m.webp_urls?.full || m.webp_urls?.public || ""
        ),
        phash: m.phash ? String(m.phash) : undefined,
      })
    )
    .filter((m) => Boolean(m.fullUrl));

  const initial: EditableListingInitial = {
    id: String(row.public_code ?? row.id),
    title: String(row.title ?? ""),
    entitySlug: String(entityRaw.slug ?? "rian-kanajarn"),
    description: String(row.description ?? ""),
    priceThb: Number(row.price_thb ?? 0),
    priceType:
      (row.price_type as EditableListingInitial["priceType"]) ?? "fixed",
    status: String(row.status ?? "active"),
    province: String(row.province ?? profile.province ?? "กรุงเทพมหานคร"),
    tags: Array.isArray(row.tags) ? row.tags.map(String) : [],
    attributes: (row.attributes as Record<string, unknown>) ?? {},
    media,
  };

  return (
    <div className="mx-auto max-w-[960px] px-4 pt-4 pb-14 sm:px-6 space-y-4">
      <div className="card-float px-5 py-3.5 sm:px-6 space-y-1">
        <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-[#666662]">
          <Link href="/dashboard" className="hover:text-brand">
            บัญชีและร้านของฉัน
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-[#A8A8A0]" />
          <span className="font-medium text-ink truncate">
            แก้ไขประกาศ #{initial.id}
          </span>
        </nav>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <h1 className="text-xl sm:text-2xl font-bold text-ink">แก้ไขประกาศเดิม</h1>
          <p className="text-[13.5px] text-[#666662]">
            ปรับแก้ชื่อรุ่น ราคา สเปก และรูปภาพได้ไม่ต้องลบลงใหม่ (สูงสุด{" "}
            {planLimits.maxPhotosPerListing} รูป · {planLimits.labelTh})
          </p>
        </div>
      </div>

      <EditListingForm
        initial={initial}
        maxPhotos={planLimits.maxPhotosPerListing}
        photoFullEdgePx={planLimits.photoFullEdgePx}
        defaultPhone={profile.phonePublic}
        defaultLineId={profile.lineIdPublic}
      />
    </div>
  );
}
