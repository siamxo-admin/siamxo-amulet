import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { getCurrentSession } from "@/lib/auth/session";
import { logAuditEvent } from "@/lib/audit";
import { getBoostPack, type BoostPackKey } from "@/lib/boost-packs";
import { isUuidString } from "@/lib/listing-utils";
import { notifyAdmins, notifySeller } from "@/lib/notifications";
import { buildPromptPayPayload, formatPromptPayDisplay } from "@/lib/promptpay";
import { isSlipAutoVerifyConfigured, verifyBankSlipAuto } from "@/lib/slip-verify";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

const PAYMENTS_BUCKET = "siamxo-payments";
const MAX_SLIP_BYTES = 6 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function GET(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบก่อน" }, { status: 401 });
  }

  const packParam = req.nextUrl.searchParams.get("pack") ?? "featured_7d";
  const pack = getBoostPack(packParam) ?? getBoostPack("featured_7d")!;
  const promptPayId = (process.env.PROMPTPAY_ID || "").trim();
  const accountName = (process.env.PROMPTPAY_ACCOUNT_NAME || "SiamXO").trim();
  const configured = Boolean(promptPayId && buildPromptPayPayload(promptPayId, pack.priceThb));

  let qrDataUrl: string | null = null;
  if (configured) {
    const payload = buildPromptPayPayload(promptPayId, pack.priceThb);
    if (payload) {
      qrDataUrl = await QRCode.toDataURL(payload, {
        width: 320,
        margin: 2,
        color: { dark: "#141413", light: "#FFFFFF" },
      });
    }
  }

  const admin = createSupabaseAdminClient();
  let orders: Record<string, unknown>[] = [];
  if (admin && isUuidString(session.userId)) {
    const { data } = await admin
      .from("boost_orders")
      .select(
        "id, listing_id, pack_key, amount_thb, status, auto_verified, admin_note, created_at, listing:listings(public_code, title)"
      )
      .eq("profile_id", session.userId)
      .order("created_at", { ascending: false })
      .limit(20);
    orders = (data ?? []).map((r) => {
      const rawL = Array.isArray(r.listing) ? r.listing[0] : r.listing;
      const l = (rawL ?? {}) as { public_code?: number; title?: string };
      return {
        id: String(r.id),
        listingCode: l.public_code ? String(l.public_code) : String(r.listing_id),
        listingTitle: String(l.title ?? ""),
        packKey: String(r.pack_key),
        amountThb: Number(r.amount_thb),
        status: String(r.status),
        autoVerified: Boolean(r.auto_verified),
        adminNote: r.admin_note ? String(r.admin_note) : null,
        createdAt: String(r.created_at),
      };
    });
  }

  return NextResponse.json({
    promptPayConfigured: configured,
    accountName,
    promptPayDisplay: promptPayId ? formatPromptPayDisplay(promptPayId) : "",
    autoVerifyEnabled: isSlipAutoVerifyConfigured(),
    pack,
    qrDataUrl,
    orders,
  });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session || !isUuidString(session.userId)) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบก่อน" }, { status: 401 });
  }
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ระบบฐานข้อมูลยังไม่พร้อม" }, { status: 503 });
  }

  const form = await req.formData();
  const listingIdParam = String(form.get("listingId") ?? "").trim();
  const packKey = String(form.get("packKey") ?? "") as BoostPackKey;
  const slipFile = form.get("slip");

  const pack = getBoostPack(packKey);
  if (!pack) {
    return NextResponse.json({ error: "แพ็กดันประกาศไม่ถูกต้อง" }, { status: 400 });
  }
  if (!(slipFile instanceof File) || slipFile.size === 0) {
    return NextResponse.json({ error: "กรุณาแนบรูปสลิปการโอนเงิน" }, { status: 400 });
  }
  if (slipFile.size > MAX_SLIP_BYTES || !ALLOWED_MIME.has(slipFile.type)) {
    return NextResponse.json(
      { error: "รองรับเฉพาะไฟล์ JPG, PNG, WebP ขนาดไม่เกิน 6 MB" },
      { status: 400 }
    );
  }

  const isNumeric = /^\d+$/.test(listingIdParam);
  if (!isNumeric && !isUuidString(listingIdParam)) {
    return NextResponse.json({ error: "ไม่พบประกาศที่เลือก" }, { status: 400 });
  }

  const { data: listing } = isNumeric
    ? await admin
        .from("listings")
        .select("id, public_code, title, seller_id, featured_until")
        .eq("public_code", Number(listingIdParam))
        .eq("seller_id", session.userId)
        .maybeSingle()
    : await admin
        .from("listings")
        .select("id, public_code, title, seller_id, featured_until")
        .eq("id", listingIdParam)
        .eq("seller_id", session.userId)
        .maybeSingle();

  if (!listing) {
    return NextResponse.json(
      { error: "ไม่พบประกาศนี้ในร้านของคุณ" },
      { status: 404 }
    );
  }

  const ext =
    slipFile.type === "image/png"
      ? "png"
      : slipFile.type === "image/webp"
      ? "webp"
      : "jpg";
  const slipPath = `boost/${session.userId}/${Date.now()}-${pack.key}.${ext}`;
  const bytes = Buffer.from(await slipFile.arrayBuffer());

  const { error: upErr } = await admin.storage
    .from(PAYMENTS_BUCKET)
    .upload(slipPath, bytes, { contentType: slipFile.type, upsert: false });

  if (upErr) {
    return NextResponse.json(
      { error: "อัปโหลดสลิปไม่สำเร็จ กรุณาลองใหม่" },
      { status: 500 }
    );
  }

  // Attempt automatic SlipOK / EasySlip verification if configured
  const auto = await verifyBankSlipAuto({
    file: slipFile,
    fileName: slipFile.name,
    expectedAmountThb: pack.priceThb,
  });

  if (auto.verified && auto.transRef) {
    const [{ count: dupBoost }, { count: dupSub }] = await Promise.all([
      admin
        .from("boost_orders")
        .select("id", { count: "exact", head: true })
        .eq("trans_ref", auto.transRef),
      admin
        .from("subscription_payments")
        .select("id", { count: "exact", head: true })
        .eq("trans_ref", auto.transRef),
    ]);
    if ((dupBoost ?? 0) + (dupSub ?? 0) > 0) {
      return NextResponse.json(
        { error: "สลิปนี้ถูกใช้งานไปแล้ว กรุณาใช้สลิปการโอนใหม่" },
        { status: 409 }
      );
    }
  }

  const nowIso = new Date().toISOString();
  const isApprovedNow = Boolean(auto.verified);

  const { data: order, error: insErr } = await admin
    .from("boost_orders")
    .insert({
      profile_id: session.userId,
      listing_id: listing.id,
      pack_key: pack.key,
      amount_thb: pack.priceThb,
      slip_path: slipPath,
      trans_ref: auto.transRef ?? null,
      auto_verified: isApprovedNow,
      status: isApprovedNow ? "approved" : "pending",
      admin_note: isApprovedNow
        ? `อนุมัติอัตโนมัติผ่าน ${auto.provider}`
        : auto.configured && auto.reason
        ? `รอแอดมินตรวจ (${auto.reason})`
        : null,
      reviewed_at: isApprovedNow ? nowIso : null,
    })
    .select("id, status, auto_verified")
    .single();

  if (insErr) {
    return NextResponse.json({ error: insErr.message }, { status: 500 });
  }

  if (isApprovedNow) {
    const patch: Record<string, unknown> = {
      last_bumped_at: nowIso,
      updated_at: nowIso,
    };
    if (pack.featuredDays > 0) {
      const currentUntil = listing.featured_until
        ? Date.parse(String(listing.featured_until))
        : 0;
      const baseMs = currentUntil > Date.now() ? currentUntil : Date.now();
      patch.is_featured = true;
      patch.featured_until = new Date(
        baseMs + pack.featuredDays * 24 * 60 * 60 * 1000
      ).toISOString();
    }
    await admin.from("listings").update(patch).eq("id", listing.id);

    void notifySeller(session.userId, {
      title: `ดันประกาศเด่นสำเร็จ (${pack.labelTh})`,
      body: `ประกาศ #${listing.public_code} "${listing.title}" เปิดสิทธิ์เรียบร้อยแล้ว`,
      linkPath: `/item/${listing.public_code ?? listing.id}`,
    });
  } else {
    void notifyAdmins({
      title: "มีสลิปซื้อแพ็กดันประกาศใหม่",
      body: `ผู้ขาย: ${session.displayName}\nประกาศ: #${listing.public_code}\nแพ็ก: ${pack.labelTh} (฿${pack.priceThb})`,
      linkPath: "/admin/payments",
    });
  }

  void logAuditEvent(req, {
    actorId: session.userId,
    eventType: isApprovedNow ? "boost.auto_approved" : "boost.submit",
    targetType: "listing",
    targetId: String(listing.public_code ?? listing.id),
    meta: { packKey: pack.key, amountThb: pack.priceThb, autoVerified: isApprovedNow },
  });

  return NextResponse.json(
    {
      ok: true,
      orderId: order.id,
      status: order.status,
      autoVerified: order.auto_verified,
    },
    { status: 201 }
  );
}
