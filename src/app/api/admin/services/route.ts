import { NextRequest, NextResponse } from "next/server";
import { authorizeAdminOrApiKey } from "@/lib/auth/admin-api";
import { logAuditEvent } from "@/lib/audit";
import { isUuidString } from "@/lib/listing-utils";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const auth = await authorizeAdminOrApiKey(req);
  if (!auth.authorized) {
    return NextResponse.json(
      { error: "เฉพาะผู้ดูแลระบบหรือ API Key ที่ได้รับอนุญาตเท่านั้น" },
      { status: 403 }
    );
  }
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  }

  const { data, error } = await admin
    .from("profiles")
    .select(
      "id, display_name, shop_slug, province, kyc_status, plan_tier, shop_type, service_categories, service_starting_price_thb, service_tags, service_featured_province, visibility_status"
    )
    .in("shop_type", ["service_shop", "both"])
    .order("service_featured_province", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(120);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ shops: data ?? [] });
}

export async function PATCH(req: NextRequest) {
  const auth = await authorizeAdminOrApiKey(req);
  if (!auth.authorized) {
    return NextResponse.json(
      { error: "เฉพาะผู้ดูแลระบบหรือ API Key ที่ได้รับอนุญาตเท่านั้น" },
      { status: 403 }
    );
  }
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    userId?: string;
    serviceFeaturedProvince?: boolean;
  };
  const userId = String(body.userId ?? "");
  if (!isUuidString(userId) || typeof body.serviceFeaturedProvince !== "boolean") {
    return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
  }

  const { error } = await admin
    .from("profiles")
    .update({ service_featured_province: body.serviceFeaturedProvince })
    .eq("id", userId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  void logAuditEvent(req, {
    actorId: auth.actorId,
    eventType: "admin.service_pin",
    targetType: "profile",
    targetId: userId,
    meta: { serviceFeaturedProvince: body.serviceFeaturedProvince, via: auth.via },
  });

  return NextResponse.json({ ok: true });
}
