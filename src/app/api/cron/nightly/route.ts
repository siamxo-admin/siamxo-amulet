import { NextRequest, NextResponse } from "next/server";
import { isAdminSession } from "@/lib/auth/admin";
import { getCurrentSession } from "@/lib/auth/session";
import { logAuditEvent } from "@/lib/audit";
import { notifySeller } from "@/lib/notifications";
import {
  createSupabaseAdminClient,
  getStorageBucketName,
} from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

async function isAuthorizedCronRequest(req: NextRequest): Promise<boolean> {
  const cronSecret = (process.env.CRON_SECRET || "").trim();
  const authHeader = req.headers.get("authorization") || "";
  if (cronSecret && authHeader === `Bearer ${cronSecret}`) {
    return true;
  }
  const session = await getCurrentSession();
  return Boolean(session && isAdminSession(session));
}

async function runNightlyMaintenance(req: NextRequest) {
  if (!(await isAuthorizedCronRequest(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const now = new Date();
  const nowIso = now.toISOString();
  const cutoff90dIso = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000).toISOString();
  const soon3dIso = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString();
  const remindedSinceIso = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();

  // 1. Auto-pause active listings whose expires_at has passed
  const { data: expiredPaused, error: pauseErr } = await admin
    .from("listings")
    .update({ status: "paused", updated_at: nowIso })
    .eq("status", "active")
    .lt("expires_at", nowIso)
    .select("id");

  const pausedCount = pauseErr ? 0 : expiredPaused?.length ?? 0;

  // 1b. Clear expired paid Featured pins whose featured_until has passed
  const { data: expiredFeatured, error: featErr } = await admin
    .from("listings")
    .update({ is_featured: false, featured_until: null, updated_at: nowIso })
    .eq("is_featured", true)
    .not("featured_until", "is", null)
    .lt("featured_until", nowIso)
    .select("id");

  const clearedFeaturedCount = featErr ? 0 : expiredFeatured?.length ?? 0;

  // 2. Downgrade expired paid accounts back to 'free' (no data deleted)
  const { data: downgradedProfiles, error: downErr } = await admin
    .from("profiles")
    .update({ plan_tier: "free", plan_expires_at: null })
    .in("plan_tier", ["pro", "premium", "premium_plus"])
    .lt("plan_expires_at", nowIso)
    .select("id");

  const downgradedCount = downErr ? 0 : downgradedProfiles?.length ?? 0;

  // 3. Garbage-collect Free users' paused listings untouched > 90 days (plus Storage images)
  let cleanedListingsCount = 0;
  let cleanedFilesCount = 0;
  const bucket = getStorageBucketName();

  const { data: staleFreeListings } = await admin
    .from("listings")
    .select(
      `
      id,
      seller:profiles!listings_seller_id_fkey(plan_tier),
      media:listing_media(r2_key, webp_urls)
    `
    )
    .eq("status", "paused")
    .lt("updated_at", cutoff90dIso)
    .limit(50);

  const idsToDelete: string[] = [];
  const storageKeysToDelete: string[] = [];

  for (const row of staleFreeListings ?? []) {
    const rawSeller = Array.isArray(row.seller) ? row.seller[0] : row.seller;
    const planTier = String(
      (rawSeller as { plan_tier?: string } | null)?.plan_tier ?? "free"
    );
    if (planTier !== "free") continue;

    idsToDelete.push(String(row.id));
    const mediaRows = Array.isArray(row.media) ? row.media : [];
    for (const m of mediaRows as {
      r2_key?: string | null;
      webp_urls?: { thumb?: string; full?: string } | null;
    }[]) {
      if (m.r2_key && m.r2_key.startsWith("listings/")) {
        storageKeysToDelete.push(m.r2_key);
        // Derive sibling _thumb path convention from /api/upload
        const thumbKey = m.r2_key.replace(/(\.[a-z0-9]+)$/i, "_thumb$1");
        if (thumbKey !== m.r2_key) storageKeysToDelete.push(thumbKey);
      }
    }
  }

  if (storageKeysToDelete.length > 0) {
    const uniqueKeys = Array.from(new Set(storageKeysToDelete));
    const { data: removed } = await admin.storage
      .from(bucket)
      .remove(uniqueKeys)
      .catch(() => ({ data: null }));
    cleanedFilesCount = Array.isArray(removed) ? removed.length : 0;
  }

  if (idsToDelete.length > 0) {
    const { data: deleted } = await admin
      .from("listings")
      .delete()
      .in("id", idsToDelete)
      .select("id");
    cleanedListingsCount = deleted?.length ?? 0;
  }

  // 4. Send gentle expiry reminder to paid sellers expiring within 3 days (once per 7 days)
  let remindersSent = 0;
  const { data: expiringProfiles } = await admin
    .from("profiles")
    .select("id, display_name, plan_tier, plan_expires_at")
    .in("plan_tier", ["pro", "premium", "premium_plus"])
    .gt("plan_expires_at", nowIso)
    .lte("plan_expires_at", soon3dIso)
    .limit(50);

  for (const prof of expiringProfiles ?? []) {
    const { count: alreadySent } = await admin
      .from("audit_logs")
      .select("id", { count: "exact", head: true })
      .eq("event_type", "notification.plan_expiry_reminder")
      .eq("target_id", String(prof.id))
      .gte("created_at", remindedSinceIso);

    if ((alreadySent ?? 0) > 0) continue;

    const expDate = String(prof.plan_expires_at).slice(0, 10);
    await notifySeller(String(prof.id), {
      title: "แพ็กเกจร้านค้าของคุณใกล้หมดอายุ",
      body: `แพ็กเกจ ${String(prof.plan_tier).toUpperCase()} ของร้าน ${prof.display_name} จะหมดอายุวันที่ ${expDate} — ต่ออายุล่วงหน้าเพื่อรักษาสิทธิ์กล้องส่องพระ HD และชุดโปรโมชันต่อเนื่องครับ`,
      linkPath: "/pricing",
    });

    await logAuditEvent(req, {
      eventType: "notification.plan_expiry_reminder",
      targetType: "profile",
      targetId: String(prof.id),
      meta: { planTier: prof.plan_tier, planExpiresAt: prof.plan_expires_at },
    });
    remindersSent += 1;
  }

  // 5. Finalize 30-day account deletions (PDPA anonymization; holds if open reports exist)
  let finalizedDeletionsCount = 0;
  let heldDeletionsCount = 0;
  const { data: pendingDeletions } = await admin
    .from("profiles")
    .select("id")
    .not("deletion_scheduled_at", "is", null)
    .is("deleted_at", null)
    .lte("deletion_scheduled_at", nowIso)
    .limit(50);

  for (const prof of pendingDeletions ?? []) {
    const uid = String(prof.id);
    const { count: openReports } = await admin
      .from("reports")
      .select("id", { count: "exact", head: true })
      .eq("target_seller_id", uid)
      .in("status", ["open", "pending", "reviewing"]);

    if ((openReports ?? 0) > 0) {
      heldDeletionsCount += 1;
      continue;
    }

    // Remove favorites
    await admin.from("favorites").delete().eq("user_id", uid);

    // Delete non-sold listings and their storage images (keep sold archive anonymized for review integrity)
    const { data: userListings } = await admin
      .from("listings")
      .select("id, media:listing_media(r2_key)")
      .eq("seller_id", uid)
      .neq("status", "sold");

    const delIds: string[] = [];
    const delKeys: string[] = [];
    for (const row of userListings ?? []) {
      delIds.push(String(row.id));
      const mediaRows = Array.isArray(row.media) ? row.media : [];
      for (const m of mediaRows as { r2_key?: string | null }[]) {
        if (m.r2_key && m.r2_key.startsWith("listings/")) {
          delKeys.push(m.r2_key);
          const thumbKey = m.r2_key.replace(/(\.[a-z0-9]+)$/i, "_thumb$1");
          if (thumbKey !== m.r2_key) delKeys.push(thumbKey);
        }
      }
    }

    if (delKeys.length > 0) {
      await admin.storage
        .from(bucket)
        .remove(Array.from(new Set(delKeys)))
        .catch(() => {});
    }
    if (delIds.length > 0) {
      await admin.from("listings").delete().in("id", delIds);
    }

    // Anonymize personal profile fields (keeps audit_logs, payments, reports & id_card_hash per PDPA s.33)
    const shortId = uid.replace(/-/g, "").slice(0, 10);
    const { error: anonErr } = await admin
      .from("profiles")
      .update({
        display_name: "บัญชีที่ปิดแล้ว",
        shop_slug: `closed-${shortId}`,
        bio: "",
        phone_public: null,
        line_id_public: null,
        sender_name: null,
        sender_address: null,
        google_email: null,
        google_sub: null,
        line_user_id: null,
        avatar_url: null,
        cover_url: null,
        google_maps_url: null,
        service_categories: [],
        service_tags: [],
        service_portfolio: [],
        service_starting_price_thb: null,
        service_featured_province: false,
        shop_type: "amulet_shop",
        plan_tier: "free",
        plan_expires_at: null,
        visibility_status: "suspended",
        restriction_note: "บัญชีนี้ถูกปิดและลบข้อมูลส่วนบุคคลตามคำขอแล้ว",
        deleted_at: nowIso,
      })
      .eq("id", uid);

    if (!anonErr) {
      finalizedDeletionsCount += 1;
      await logAuditEvent(req, {
        eventType: "account.deletion_finalized",
        targetType: "profile",
        targetId: uid,
        meta: { deletedListings: delIds.length, deletedFiles: delKeys.length },
      });
    }
  }

  const summary = {
    ranAt: nowIso,
    pausedExpiredListings: pausedCount,
    clearedExpiredFeaturedListings: clearedFeaturedCount,
    downgradedProfiles: downgradedCount,
    cleanedStaleFreeListings: cleanedListingsCount,
    cleanedStorageFiles: cleanedFilesCount,
    expiryRemindersSent: remindersSent,
    finalizedAccountDeletions: finalizedDeletionsCount,
    heldAccountDeletionsDueToReports: heldDeletionsCount,
  };

  void logAuditEvent(req, {
    eventType: "cron.nightly",
    targetType: "system",
    targetId: nowIso.slice(0, 10),
    meta: summary,
  });

  return NextResponse.json({ ok: true, summary });
}

export async function GET(req: NextRequest) {
  return runNightlyMaintenance(req);
}

export async function POST(req: NextRequest) {
  return runNightlyMaintenance(req);
}
