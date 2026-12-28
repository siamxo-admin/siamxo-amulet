import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { fetchBundleById } from "@/lib/supabase/bundles";
import { logAuditEvent } from "@/lib/audit";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const bundle = await fetchBundleById(id);
  if (!bundle) {
    return NextResponse.json({ error: "ไม่พบชุดสินค้านี้" }, { status: 404 });
  }
  return NextResponse.json({ bundle });
}

interface PatchBundleBody {
  status?: "active" | "sold" | "archived";
  markListingsSold?: boolean;
  title?: string;
  description?: string;
  bundlePriceThb?: number;
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบก่อน" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "รหัสชุดสินค้าไม่ถูกต้อง" }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ไม่สามารถเชื่อมต่อฐานข้อมูลได้" }, { status: 503 });
  }

  const existing = await fetchBundleById(id);
  if (!existing) {
    return NextResponse.json({ error: "ไม่พบชุดสินค้านี้" }, { status: 404 });
  }
  if (existing.sellerId !== session.userId) {
    return NextResponse.json({ error: "ไม่มีสิทธิ์แก้ไขชุดสินค้านี้" }, { status: 403 });
  }

  const body = (await req.json()) as PatchBundleBody;
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };

  if (body.title !== undefined) {
    const clean = String(body.title).trim().slice(0, 120);
    if (!clean) {
      return NextResponse.json({ error: "ชื่อชุดต้องไม่ว่าง" }, { status: 400 });
    }
    patch.title = clean;
  }

  if (body.description !== undefined) {
    patch.description = String(body.description).trim().slice(0, 1000);
  }

  if (body.bundlePriceThb !== undefined) {
    const nextPrice = Math.floor(Number(body.bundlePriceThb));
    if (!Number.isFinite(nextPrice) || nextPrice <= 0) {
      return NextResponse.json({ error: "ราคาโปรยกชุดไม่ถูกต้อง" }, { status: 400 });
    }
    if (existing.originalTotalThb > 0 && nextPrice >= existing.originalTotalThb) {
      return NextResponse.json(
        {
          error: `ราคาโปรยกชุดต้องน้อยกว่าราคารวมปกติ (฿${existing.originalTotalThb.toLocaleString("th-TH")})`,
        },
        { status: 400 }
      );
    }
    patch.bundle_price_thb = nextPrice;
  }

  if (body.status === "active" || body.status === "sold" || body.status === "archived") {
    patch.status = body.status;
  }

  const { error: updErr } = await admin.from("bundles").update(patch).eq("id", id);
  if (updErr) {
    return NextResponse.json({ error: "อัปเดตชุดสินค้าไม่สำเร็จ" }, { status: 500 });
  }

  // Optional 1-click "ปิดการขายยกชุด": also mark every constituent listing as sold
  if (body.status === "sold" && body.markListingsSold && existing.items.length > 0) {
    const listingDbIds = existing.items.map((it) => it.dbId);
    await admin
      .from("listings")
      .update({ status: "sold", updated_at: new Date().toISOString() })
      .eq("seller_id", session.userId)
      .in("id", listingDbIds);
  }

  await logAuditEvent(req, {
    actorId: session.userId,
    eventType: body.status === "sold" ? "bundle.mark_sold" : "bundle.update",
    targetType: "bundle",
    targetId: id,
    meta: { status: body.status, markListingsSold: Boolean(body.markListingsSold) },
  });

  const updated = await fetchBundleById(id);
  return NextResponse.json({ bundle: updated });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบก่อน" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "รหัสชุดสินค้าไม่ถูกต้อง" }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ไม่สามารถเชื่อมต่อฐานข้อมูลได้" }, { status: 503 });
  }

  const { data: row } = await admin
    .from("bundles")
    .select("id, seller_id")
    .eq("id", id)
    .maybeSingle();

  if (!row) {
    return NextResponse.json({ error: "ไม่พบชุดสินค้านี้" }, { status: 404 });
  }
  if (String(row.seller_id) !== session.userId) {
    return NextResponse.json({ error: "ไม่มีสิทธิ์ลบชุดสินค้านี้" }, { status: 403 });
  }

  const { error: delErr } = await admin.from("bundles").delete().eq("id", id);
  if (delErr) {
    return NextResponse.json({ error: "ลบชุดสินค้าไม่สำเร็จ" }, { status: 500 });
  }

  await logAuditEvent(req, {
    actorId: session.userId,
    eventType: "bundle.delete",
    targetType: "bundle",
    targetId: id,
  });

  return NextResponse.json({ ok: true });
}
