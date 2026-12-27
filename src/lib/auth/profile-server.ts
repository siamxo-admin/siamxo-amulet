import { createSupabaseAdminClient } from "@/lib/supabase/server";
import type { SessionUser } from "@/lib/auth/session";
import type { SellerProfilePayload } from "@/app/api/profile/route";

export async function loadSellerProfile(session: SessionUser): Promise<{
  profile: SellerProfilePayload;
  listingCount: number;
  activeCount: number;
}> {
  let listingCount = 0;
  let activeCount = 0;
  let profile: SellerProfilePayload = {
    displayName: session.displayName,
    phonePublic: "",
    lineIdPublic: "",
    province: "กรุงเทพมหานคร",
    senderName: session.displayName,
    senderAddress: "",
    defaultGuarantee: "รับประกันแท้ 30 วัน",
  };

  const admin = createSupabaseAdminClient();
  if (admin && !session.userId.startsWith("line:")) {
    const { data: rows } = await admin
      .from("listings")
      .select("status")
      .eq("seller_id", session.userId);
    listingCount = rows?.length ?? 0;
    activeCount = rows?.filter((r) => r.status === "active").length ?? 0;

    const fullProfile = await admin
      .from("profiles")
      .select(
        "display_name, phone_public, line_id_public, province, sender_name, sender_address, default_guarantee"
      )
      .eq("id", session.userId)
      .maybeSingle();

    if (!fullProfile.error && fullProfile.data) {
      const d = fullProfile.data;
      profile = {
        displayName: d.display_name || session.displayName,
        phonePublic: d.phone_public || "",
        lineIdPublic: d.line_id_public || "",
        province: d.province || "กรุงเทพมหานคร",
        senderName: d.sender_name || d.display_name || session.displayName,
        senderAddress: d.sender_address || "",
        defaultGuarantee: d.default_guarantee || "รับประกันแท้ 30 วัน",
      };
    } else {
      const baseProfile = await admin
        .from("profiles")
        .select("display_name, phone_public, line_id_public, province")
        .eq("id", session.userId)
        .maybeSingle();
      if (!baseProfile.error && baseProfile.data) {
        const d = baseProfile.data;
        profile = {
          ...profile,
          displayName: d.display_name || session.displayName,
          phonePublic: d.phone_public || "",
          lineIdPublic: d.line_id_public || "",
          province: d.province || "กรุงเทพมหานคร",
        };
      }
    }
  }

  return { profile, listingCount, activeCount };
}
