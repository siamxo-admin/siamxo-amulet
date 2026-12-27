import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

async function findOwnedListing(
  admin: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  idOrCode: string,
  sellerId: string
) {
  const isNumeric = /^\d+$/.test(idOrCode);
  const query = admin
    .from("listings")
    .select("id, seller_id, status")
    .eq("seller_id", sellerId);

  const { data } = isNumeric
    ? await query.eq("public_code", Number(idOrCode)).maybeSingle()
    : await query.eq("id", idOrCode).maybeSingle();
  return data;
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบก่อน" }, { status: 401 });
  }
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ระบบฐานข้อมูลยังไม่พร้อม" }, { status: 503 });
  }

  const { id } = await context.params;
  const existing = await findOwnedListing(admin, id, session.userId);
  if (!existing) {
    return NextResponse.json({ error: "ไม่พบประกาศหรือไม่มีสิทธิ์แก้ไข" }, { status: 404 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    status?: "active" | "sold" | "hidden";
    priceThb?: number;
    bump?: boolean;
  };

  const patch: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (body.status && ["active", "sold", "hidden"].includes(body.status)) {
    patch.status = body.status;
    patch.sold_at = body.status === "sold" ? new Date().toISOString() : null;
  }
  if (typeof body.priceThb === "number" && body.priceThb >= 0) {
    patch.price_thb = body.priceThb;
  }
  if (body.bump) {
    patch.last_bumped_at = new Date().toISOString();
  }

  const { error } = await admin.from("listings").update(patch).eq("id", existing.id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบก่อน" }, { status: 401 });
  }
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ระบบฐานข้อมูลยังไม่พร้อม" }, { status: 503 });
  }

  const { id } = await context.params;
  const existing = await findOwnedListing(admin, id, session.userId);
  if (!existing) {
    return NextResponse.json({ error: "ไม่พบประกาศหรือไม่มีสิทธิ์ลบ" }, { status: 404 });
  }

  const { error } = await admin.from("listings").delete().eq("id", existing.id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
