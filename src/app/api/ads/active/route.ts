import { NextResponse } from "next/server";
import { getSiteSettings } from "@/lib/supabase/site-settings";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const settings = await getSiteSettings();
  const admin = createSupabaseAdminClient();
  const banners: Record<string, unknown> = {};

  if (admin) {
    const nowIso = new Date().toISOString();
    const { data, error } = await admin
      .from("sponsor_banners")
      .select(
        "id, placement, sponsor_name, headline, subline, cta_label, href, image_url_desktop, image_url_mobile, badge_text, starts_at, ends_at"
      )
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(50);

    if (!error && Array.isArray(data)) {
      for (const b of data) {
        if (b.starts_at && String(b.starts_at) > nowIso) continue;
        if (b.ends_at && String(b.ends_at) < nowIso) continue;
        const p = String(b.placement);
        if (banners[p]) continue;
        banners[p] = {
          id: String(b.id),
          sponsorName: String(b.sponsor_name),
          headline: String(b.headline),
          subline: b.subline ? String(b.subline) : undefined,
          ctaLabel: b.cta_label ? String(b.cta_label) : undefined,
          href: String(b.href),
          imageUrlDesktop: b.image_url_desktop ? String(b.image_url_desktop) : undefined,
          imageUrlMobile: b.image_url_mobile ? String(b.image_url_mobile) : undefined,
          badgeText: b.badge_text ? String(b.badge_text) : undefined,
        };
      }
    }
  }

  return NextResponse.json({
    banners,
    adsenseSlots: settings.adsenseSlots,
  });
}
