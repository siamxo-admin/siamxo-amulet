import { NextRequest, NextResponse } from "next/server";
import { isAdminSession } from "@/lib/auth/admin";
import { getCurrentSession } from "@/lib/auth/session";
import { logAuditEvent } from "@/lib/audit";
import { getBoostPack } from "@/lib/boost-packs";
import { isUuidString } from "@/lib/listing-utils";
import { notifySeller } from "@/lib/notifications";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

const PAYMENTS_BUCKET = "siamxo-payments";

export async function GET() {
  const session = await getCurrentSession();
  if (!session || !isAdminSession(session)) {
    return NextResponse.json({ error: "ไม่มีสิทธิ์เข้าถึง" }, { status: 403 });
  }
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ไม่สามารถเชื่อมต่อฐานข้อมูลได้" }, { status: 503 });
  }

  const { data, error } = await admin
    .from("boost_orders")
    .select(
      `
      id, profile_id, listing_id, pack_key, amount_thb, slip_path, auto_verified,
      status, admin_note, created_at,
      profile:profiles!boost_orders_profile_id_fkey(display_name),
      listing:listings!boost_orders_listing_id_fkey(public_code, title)
    `
    )
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const orders = await Promise.all(
    (data ?? []).map(async (r) => {
      let slipUrl: string | null = null;
      if (r.slip_path) {
        const { data: s } = await admin.storage
          .from(PAYMENTS_BUCKET)
          .createSignedUrl(String(r.slip_path), 600);
        slipUrl = s?.signedUrl ?? null;
      }
      const rawP = Array.isArray(r.profile) ? r.profile[0] : r.profile;
      const rawL = Array.isArray(r.listing) ? r.listing[0] : r.listing;
      const p = (rawP ?? {}) as { display_name?: string };
      const l = (rawL ?? {}) as { public_code?: number; title?: string };
      return {
        id: String(r.id),
        sellerName: String(p.display_name ?? "ร้านค้า"),
        listingCode: l.public_code ? String(l.public_code) : String(r.listing_id),
        listingTitle: String(l.title ?? ""),
        packKey: String(r.pack_key),
        amountThb: Number(r.amount_thb),
        autoVerified: Boolean(r.auto_verified),
        status: String(r.status),
        adminNote: r.admin_note ? String(r.admin_note) : null,
        slipUrl,
        createdAt: String(r.created_at),
      };
    })
  );

  return NextResponse.json({ orders });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session || !isAdminSession(session)) {
    return NextResponse.json({ error: "ไม่มีสิทธิ์ดำเนินการ" }, { status: 403 });
  }
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ไม่สามารถเชื่อมต่อฐานข้อมูลได้" }, { status: 503 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    orderId?: string;
    decision?: "approve" | "reject";
    adminNote?: string;
  };
  const orderId = String(body.orderId ?? "");
  const decision = body.decision;
  if (!isUuidString(orderId) || (decision !== "approve" && decision !== "reject")) {
    return NextResponse.json({ error: "ข้อมูลคำขอไม่ถูกต้อง" }, { status: 400 });
  }

  const { data: order } = await admin
    .from("boost_orders")
    .select("id, profile_id, listing_id, pack_key, status")
    .eq("id", orderId)
    .maybeSingle();

  if (!order) return NextResponse.json({ error: "ไม่พบคำสั่งซื้อ" }, { status: 404 });
  if (order.status !== "pending") {
    return NextResponse.json({ error: "รายการนี้ถูกตรวจสอบไปแล้ว" }, { status: 409 });
  }

  const nowIso = new Date().toISOString();
  const pack = getBoostPack(String(order.pack_key));

  if (decision === "approve" && pack) {
    const { data: listing } = await admin
      .from("listings")
      .select("id, public_code, title, featured_until")
      .eq("id", order.listing_id)
      .maybeSingle();

    if (listing) {
      const patch: Record<string, unknown> = {
        last_bumped_at: nowIso,
        updated_at: nowIso,
      };
      if (pack.featuredDays > 0) {
        const cur = listing.featured_until ? Date.parse(String(listing.featured_until)) : 0;
        const baseMs = cur > Date.now() ? cur : Date.now();
        patch.is_featured = true;
        patch.featured_until = new Date(
          baseMs + pack.featuredDays * 24 * 60 * 60 * 1000
        ).toISOString();
      }
      await admin.from("listings").update(patch).eq("id", listing.id);

      void notifySeller(String(order.profile_id), {
        title: `อนุมัติแพ็กดันประกาศแล้ว (${pack.labelTh})`,
        body: `ประกาศ #${listing.public_code} "${listing.title}" เปิดสิทธิ์เรียบร้อยแล้ว`,
        linkPath: `/item/${listing.public_code ?? listing.id}`,
      });
    }
  }

  await admin
    .from("boost_orders")
    .update({
      status: decision === "approve" ? "approved" : "rejected",
      admin_note: String(body.adminNote ?? "").trim() || null,
      reviewed_by: isUuidString(session.userId) ? session.userId : null,
      reviewed_at: nowIso,
    })
    .eq("id", orderId);

  void logAuditEvent(req, {
    actorId: session.userId,
    eventType: decision === "approve" ? "boost.approve" : "boost.reject",
    targetType: "boost_order",
    targetId: orderId,
  });

  return NextResponse.json({ ok: true });
}
