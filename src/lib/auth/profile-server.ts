import { createSupabaseAdminClient } from "@/lib/supabase/server";
import type { SessionUser } from "@/lib/auth/session";
import type { SellerProfilePayload } from "@/app/api/profile/route";
import { isAdminSession } from "@/lib/auth/admin";
import { resolveEffectivePlanTier } from "@/lib/plans";

export interface LinkedProvidersInfo {
  lineConnected: boolean;
  googleConnected: boolean;
  googleEmail: string | null;
}

export async function loadSellerProfile(session: SessionUser): Promise<{
  profile: SellerProfilePayload;
  linked: LinkedProvidersInfo;
  visibilityStatus: "normal" | "restricted" | "suspended";
  restrictionNote: string | null;
  deletionRequestedAt: string | null;
  deletionScheduledAt: string | null;
  listingCount: number;
  activeCount: number;
}> {
  let listingCount = 0;
  let activeCount = 0;
  let visibilityStatus: "normal" | "restricted" | "suspended" = "normal";
  let restrictionNote: string | null = null;
  let deletionRequestedAt: string | null = null;
  let deletionScheduledAt: string | null = null;
  let profile: SellerProfilePayload = {
    displayName: session.displayName,
    bio: "",
    phonePublic: "",
    lineIdPublic: "",
    province: "กรุงเทพมหานคร",
    senderName: session.displayName,
    senderAddress: "",
    defaultGuarantee: "รับประกันแท้ 30 วัน",
    avatarUrl: session.avatarUrl || null,
    coverUrl: null,
    googleMapsUrl: "",
    planTier: "free",
    planExpiresAt: null,
  };
  let linked: LinkedProvidersInfo = {
    lineConnected: Boolean(session.lineUserId),
    googleConnected: Boolean(session.googleSub),
    googleEmail: session.googleSub ? session.email || null : null,
  };

  const admin = createSupabaseAdminClient();
  if (admin && !session.userId.startsWith("line:") && !session.userId.startsWith("google:")) {
    const { data: rows } = await admin
      .from("listings")
      .select("status, expires_at")
      .eq("seller_id", session.userId)
      .neq("status", "hidden");
    const nowMs = Date.now();
    listingCount = rows?.length ?? 0;
    activeCount =
      rows?.filter((r) => {
        if (r.status !== "active") return false;
        if (r.expires_at && Date.parse(String(r.expires_at)) < nowMs) return false;
        return true;
      }).length ?? 0;

    const fullProfile = await admin
      .from("profiles")
      .select(
        "display_name, bio, phone_public, line_id_public, province, sender_name, sender_address, default_guarantee, line_user_id, google_sub, google_email, avatar_url, cover_url, google_maps_url, plan_tier, plan_expires_at, visibility_status, restriction_note, deletion_requested_at, deletion_scheduled_at"
      )
      .eq("id", session.userId)
      .maybeSingle();

    if (!fullProfile.error && fullProfile.data) {
      const d = fullProfile.data;
      // Backfill DB avatar_url once from current OAuth session if the user logged in before migration 005
      if (!d.avatar_url && session.avatarUrl) {
        await admin
          .from("profiles")
          .update({ avatar_url: session.avatarUrl })
          .eq("id", session.userId);
      }
      const planExpiresAt = d.plan_expires_at ? String(d.plan_expires_at) : null;
      profile = {
        displayName: d.display_name || session.displayName,
        bio: d.bio || "",
        phonePublic: d.phone_public || "",
        lineIdPublic: d.line_id_public || "",
        province: d.province || "กรุงเทพมหานคร",
        senderName: d.sender_name || d.display_name || session.displayName,
        senderAddress: d.sender_address || "",
        defaultGuarantee: d.default_guarantee || "รับประกันแท้ 30 วัน",
        avatarUrl: d.avatar_url || session.avatarUrl || null,
        coverUrl: d.cover_url || null,
        googleMapsUrl: d.google_maps_url || "",
        planTier: resolveEffectivePlanTier(d.plan_tier, planExpiresAt, isAdminSession(session)),
        planExpiresAt,
      };
      linked = {
        lineConnected: Boolean(d.line_user_id),
        googleConnected: Boolean(d.google_sub),
        googleEmail: d.google_email || null,
      };
      visibilityStatus =
        d.visibility_status === "restricted" || d.visibility_status === "suspended"
          ? d.visibility_status
          : "normal";
      restrictionNote = d.restriction_note || null;
      deletionRequestedAt = d.deletion_requested_at ? String(d.deletion_requested_at) : null;
      deletionScheduledAt = d.deletion_scheduled_at ? String(d.deletion_scheduled_at) : null;
    } else {
      // Fallback if 003/004/005 migrations haven't been run yet
      const midProfile = await admin
        .from("profiles")
        .select(
          "display_name, bio, phone_public, line_id_public, province, line_user_id, google_sub, google_email"
        )
        .eq("id", session.userId)
        .maybeSingle();
      if (!midProfile.error && midProfile.data) {
        const d = midProfile.data;
        profile = {
          ...profile,
          displayName: d.display_name || session.displayName,
          bio: d.bio || "",
          phonePublic: d.phone_public || "",
          lineIdPublic: d.line_id_public || "",
          province: d.province || "กรุงเทพมหานคร",
        };
        linked = {
          lineConnected: Boolean(d.line_user_id),
          googleConnected: Boolean(d.google_sub),
          googleEmail: d.google_email || null,
        };
      } else {
        const baseProfile = await admin
          .from("profiles")
          .select("display_name, bio, phone_public, line_id_public, province, line_user_id")
          .eq("id", session.userId)
          .maybeSingle();
        if (!baseProfile.error && baseProfile.data) {
          const d = baseProfile.data;
          profile = {
            ...profile,
            displayName: d.display_name || session.displayName,
            bio: d.bio || "",
            phonePublic: d.phone_public || "",
            lineIdPublic: d.line_id_public || "",
            province: d.province || "กรุงเทพมหานคร",
          };
          linked = {
            ...linked,
            lineConnected: Boolean(d.line_user_id),
          };
        }
      }
    }
  }

  return {
    profile,
    linked,
    visibilityStatus,
    restrictionNote,
    deletionRequestedAt,
    deletionScheduledAt,
    listingCount,
    activeCount,
  };
}
