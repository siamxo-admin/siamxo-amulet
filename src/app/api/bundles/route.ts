import { NextRequest, NextResponse } from "next/server";
import { isAdminSession } from "@/lib/auth/admin";
import { getCurrentSession } from "@/lib/auth/session";
import {
  getPlanLimits,
  resolveEffectivePlanTier,
} from "@/lib/plans";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import {
  fetchActiveBundles,
  fetchBundleById,
  fetchSellerBundles,
  fetchSellerEligibleListings,
} from "@/lib/supabase/bundles";
import { logAuditEvent } from "@/lib/audit";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(req: NextRequest) {
  const mine = req.nextUrl.searchParams.get("mine") === "1";

  if (!mine) {
    const bundles = await fetchActiveBundles();
    return NextResponse.json({ bundles });
  }

  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบก่อน" }, { status: 401 });
  }

  const admin = createSupabaseAdminClient();
  const adminFlag = isAdminSession(session);
  let effectiveTier = resolveEffectivePlanTier("free", null, adminFlag);
  if (admin && UUID_RE.test(session.userId)) {
    const { data: profileRow } = await admin
      .from("profiles")
      .select("plan_tier, plan_expires_at")
      .eq("id", session.userId)
      .maybeSingle();
    if (profileRow) {
      effectiveTier = resolveEffectivePlanTier(
        profileRow.plan_tier,
        profileRow.plan_expires_at ? String(profileRow.plan_expires_at) : null,
        adminFlag
      );
    }
  }
  const planLimits = getPlanLimits(effectiveTier, adminFlag);

  const [bundles, eligibleListings] = await Promise.all([
    fetchSellerBundles(session.userId),
    fetchSellerEligibleListings(session.userId),
  ]);

  return NextResponse.json({
    bundles,
    eligibleListings,
    canCreateBundle: planLimits.canCreateBundle,
    planTier: planLimits.tier,
  });
}

interface CreateBundleBody {
  title: string;
  description?: string;
  bundlePriceThb: number;
  listingIds: string[];
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "กรุณาเข้าสู่ระบบก่อนสร้างชุดโปรโมชัน" },
      { status: 401 }
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin || !UUID_RE.test(session.userId)) {
    return NextResponse.json(
      { error: "ไม่สามารถเชื่อมต่อฐานข้อมูลได้ในขณะนี้" },
      { status: 503 }
    );
  }

  const { data: profileRow } = await admin
    .from("profiles")
    .select("visibility_status, plan_tier, plan_expires_at")
    .eq("id", session.userId)
    .maybeSingle();

  if (profileRow?.visibility_status === "suspended") {
    return NextResponse.json(
      { error: "บัญชีของคุณอยู่ระหว่างระงับการใช้งานชั่วคราว" },
      { status: 403 }
    );
  }

  const adminFlag = isAdminSession(session);
  const effectiveTier = resolveEffectivePlanTier(
    profileRow?.plan_tier,
    profileRow?.plan_expires_at ? String(profileRow.plan_expires_at) : null,
    adminFlag
  );
  const planLimits = getPlanLimits(effectiveTier, adminFlag);
  if (!planLimits.canCreateBundle) {
    return NextResponse.json(
      {
        error:
          "ฟีเจอร์จัดชุดโปรโมชัน (Bundle) สงวนสิทธิ์เฉพาะสมาชิก Pro และ Premium เท่านั้นครับ",
      },
      { status: 403 }
    );
  }

  // Enforce Pro max active bundles quota (3 for Pro, unlimited for Premium/Admin)
  if (planLimits.maxActiveBundles !== null) {
    const { count: activeBundleCount } = await admin
      .from("bundles")
      .select("id", { count: "exact", head: true })
      .eq("seller_id", session.userId)
      .eq("status", "active");
    if ((activeBundleCount ?? 0) >= planLimits.maxActiveBundles) {
      return NextResponse.json(
        {
          error: `แพ็กเกจ ${planLimits.labelTh} สร้างชุดโปรโมชันพร้อมกันได้สูงสุด ${planLimits.maxActiveBundles} ชุด — ลบชุดเก่าออกหรืออัปเกรดเป็น Premium (ไม่จำกัดชุด) ครับ`,
        },
        { status: 403 }
      );
    }
  }

  try {
    const body = (await req.json()) as CreateBundleBody;
    const title = String(body.title ?? "").trim().slice(0, 120);
    const description = String(body.description ?? "").trim().slice(0, 1000);
    const bundlePriceThb = Math.floor(Number(body.bundlePriceThb ?? 0));
    const uniqueIds = Array.from(
      new Set(
        (Array.isArray(body.listingIds) ? body.listingIds : [])
          .map((id) => String(id).trim())
          .filter((id) => UUID_RE.test(id))
      )
    );

    if (!title) {
      return NextResponse.json({ error: "กรุณาตั้งชื่อชุดโปรโมชัน" }, { status: 400 });
    }
    if (uniqueIds.length < 2 || uniqueIds.length > 10) {
      return NextResponse.json(
        { error: "กรุณาเลือกสินค้าเข้าชุดอย่างน้อย 2 รายการ (สูงสุด 10 รายการ)" },
        { status: 400 }
      );
    }
    if (!Number.isFinite(bundlePriceThb) || bundlePriceThb <= 0) {
      return NextResponse.json(
        { error: "กรุณาระบุราคาโปรยกชุดให้ถูกต้อง" },
        { status: 400 }
      );
    }

    // Verify every selected listing belongs to this seller, is active, and has a fixed price > 0
    const { data: ownedRows, error: ownErr } = await admin
      .from("listings")
      .select("id, price_thb, price_type, status")
      .eq("seller_id", session.userId)
      .in("id", uniqueIds);

    if (ownErr || !ownedRows || ownedRows.length !== uniqueIds.length) {
      return NextResponse.json(
        { error: "พบรายการสินค้าที่ไม่ใช่ของร้านคุณหรือถูกลบไปแล้ว" },
        { status: 400 }
      );
    }

    const invalidItem = ownedRows.find(
      (r) => r.status !== "active" || r.price_type !== "fixed" || Number(r.price_thb ?? 0) <= 0
    );
    if (invalidItem) {
      return NextResponse.json(
        {
          error:
            "สินค้าที่นำมาจัดชุดต้องเป็นรายการที่ยังเปิดเช่าอยู่และตั้งราคาเช่าไว้แล้วทุกรายการครับ",
        },
        { status: 400 }
      );
    }

    const originalTotal = ownedRows.reduce((s, r) => s + Number(r.price_thb ?? 0), 0);
    if (bundlePriceThb >= originalTotal) {
      return NextResponse.json(
        {
          error: `ราคาโปรยกชุดต้องน้อยกว่าราคารวมปกติ (฿${originalTotal.toLocaleString("th-TH")}) ครับ`,
        },
        { status: 400 }
      );
    }

    const { data: created, error: createErr } = await admin
      .from("bundles")
      .insert({
        seller_id: session.userId,
        title,
        description,
        bundle_price_thb: bundlePriceThb,
        status: "active",
      })
      .select("id")
      .single();

    if (createErr || !created) {
      return NextResponse.json(
        { error: `ไม่สามารถสร้างชุดโปรโมชันได้: ${createErr?.message ?? "unknown"}` },
        { status: 500 }
      );
    }

    const itemRows = uniqueIds.map((listingId, idx) => ({
      bundle_id: created.id,
      listing_id: listingId,
      sort_order: idx,
    }));

    const { error: itemsErr } = await admin.from("bundle_items").insert(itemRows);
    if (itemsErr) {
      await admin.from("bundles").delete().eq("id", created.id);
      return NextResponse.json(
        { error: `ไม่สามารถผูกสินค้าเข้าชุดได้: ${itemsErr.message}` },
        { status: 500 }
      );
    }

    await logAuditEvent(req, {
      actorId: session.userId,
      eventType: "bundle.create",
      targetType: "bundle",
      targetId: String(created.id),
      meta: {
        itemCount: uniqueIds.length,
        originalTotal,
        bundlePriceThb,
      },
    });

    const bundle = await fetchBundleById(String(created.id));
    return NextResponse.json({ id: created.id, bundle }, { status: 201 });
  } catch (err) {
    console.error("POST /api/bundles error:", err);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการสร้างชุดโปรโมชัน" },
      { status: 500 }
    );
  }
}
