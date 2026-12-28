import { NextRequest, NextResponse } from "next/server";
import { isAdminSession } from "@/lib/auth/admin";
import { getCurrentSession } from "@/lib/auth/session";
import { getPlanLimits, normalizePlanTier } from "@/lib/plans";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { logAuditEvent } from "@/lib/audit";
import { fetchListingsWithFallback } from "@/lib/supabase/data";

export async function GET() {
  const result = await fetchListingsWithFallback();
  return NextResponse.json(result);
}

interface CreateListingMediaInput {
  path: string;
  fullUrl: string;
  thumbUrl?: string;
  phash?: string;
}

interface CreateListingBody {
  title: string;
  entitySlug: string;
  description?: string;
  priceThb?: number;
  priceType?: "fixed" | "negotiable" | "call" | "show";
  province: string;
  tags?: string[];
  attributes?: Record<string, unknown>;
  contactPhone?: string;
  contactLineId?: string;
  media: CreateListingMediaInput[];
}

function guessRegionFromProvince(province: string): string {
  if (["เชียงใหม่", "เชียงราย", "ลำพูน", "ลำปาง", "พะเยา", "แพร่", "น่าน", "แม่ฮ่องสอน", "อุตรดิตถ์"].includes(province)) {
    return "ภาคเหนือ";
  }
  if (["สงขลา", "ภูเก็ต", "สุราษฎร์ธานี", "นครศรีธรรมราช", "ปัตตานี", "ยะลา", "นราธิวาส", "กระบี่", "พังงา", "ตรัง", "พัทลุง", "สตูล", "ชุมพร", "ระนอง"].includes(province)) {
    return "ภาคใต้";
  }
  if (["นครราชสีมา", "ขอนแก่น", "อุบลราชธานี", "อุดรธานี", "บุรีรัมย์", "สุรินทร์", "ศรีสะเกษ", "ร้อยเอ็ด", "มหาสารคาม", "กาฬสินธุ์", "สกลนคร", "นครพนม", "มุกดาหาร", "ยโสธร", "อำนาจเจริญ", "ชัยภูมิ", "เลย", "หนองคาย", "หนองบัวลำภู", "บึงกาฬ"].includes(province)) {
    return "ภาคอีสาน";
  }
  if (["ชลบุรี", "ระยอง", "จันทบุรี", "ตราด", "ฉะเชิงเทรา", "ปราจีนบุรี", "สระแก้ว"].includes(province)) {
    return "ภาคตะวันออก";
  }
  if (["กาญจนบุรี", "ราชบุรี", "เพชรบุรี", "ประจวบคีรีขันธ์", "ตาก"].includes(province)) {
    return "ภาคตะวันตก";
  }
  return "ภาคกลาง";
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "กรุณาเข้าสู่ระบบก่อนเผยแพร่ประกาศ" },
      { status: 401 }
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "ยังไม่ได้ตั้งค่าการเชื่อมต่อฐานข้อมูล" },
      { status: 503 }
    );
  }

  if (session.userId.startsWith("line:") || session.userId.startsWith("google:")) {
    return NextResponse.json(
      { error: "บัญชีนี้ยังไม่ได้ซิงก์กับฐานข้อมูล กรุณาออกจากระบบแล้วเข้าสู่ระบบใหม่" },
      { status: 400 }
    );
  }

  // Check visibility status and subscription plan tier from profiles
  const { data: profileRow } = await admin
    .from("profiles")
    .select("visibility_status, plan_tier")
    .eq("id", session.userId)
    .maybeSingle();
  if (profileRow?.visibility_status === "suspended") {
    return NextResponse.json(
      {
        error:
          "บัญชีของคุณอยู่ระหว่างระงับการลงประกาศชั่วคราว กรุณาส่งหลักฐานชี้แจงในหน้าบัญชีของฉันเพื่อให้ทีมงานตรวจสอบ",
      },
      { status: 403 }
    );
  }

  const planLimits = getPlanLimits(
    normalizePlanTier(profileRow?.plan_tier),
    isAdminSession(session)
  );

  try {
    const body = (await req.json()) as CreateListingBody;
    const title = String(body.title ?? "").trim().slice(0, 160);
    const entitySlug = String(body.entitySlug ?? "rian-kanajarn").trim();
    const description = String(body.description ?? "").trim().slice(0, 4000);
    const priceType = body.priceType ?? "fixed";
    const priceThb = priceType === "fixed" ? Math.max(0, Number(body.priceThb ?? 0)) : 0;
    const province = String(body.province ?? "กรุงเทพมหานคร").trim();
    const tags = Array.isArray(body.tags)
      ? body.tags.map((t) => String(t).trim().slice(0, 30)).filter(Boolean).slice(0, 8)
      : [];
    const media = Array.isArray(body.media)
      ? body.media.slice(0, planLimits.maxPhotosPerListing)
      : [];

    // Enforce Pro-only Bundle listing feature server-side
    const rawAttrs = (body.attributes ?? {}) as Record<string, unknown>;
    const wantsBundle = Boolean(rawAttrs.isBundle);
    if (wantsBundle && !planLimits.canCreateBundle) {
      return NextResponse.json(
        {
          error:
            "ฟีเจอร์ลงขายแบบชุด (Bundle) สงวนสิทธิ์เฉพาะสมาชิกแพ็กเกจรายเดือน (Pro Shop) เท่านั้นครับ",
        },
        { status: 403 }
      );
    }

    if (!title) {
      return NextResponse.json({ error: "กรุณากรอกหัวข้อประกาศ" }, { status: 400 });
    }
    if (media.length === 0) {
      return NextResponse.json({ error: "กรุณาอัปโหลดรูปพระอย่างน้อย 1 รูป" }, { status: 400 });
    }

    // 1. Resolve vertical_id
    const { data: verticalRow, error: vErr } = await admin
      .from("verticals")
      .select("id")
      .eq("slug", "amulet")
      .single();

    if (vErr || !verticalRow) {
      return NextResponse.json(
        { error: "ไม่พบข้อมูลหมวดหลัก (amulet) ในฐานข้อมูล" },
        { status: 500 }
      );
    }

    // 2. Resolve entity_id
    const { data: entityRow } = await admin
      .from("catalog_entities")
      .select("id")
      .eq("vertical_id", verticalRow.id)
      .eq("slug", entitySlug)
      .maybeSingle();

    // 3. Keep seller's public contact updated in profiles when supplied
    const contactPhone = String(body.contactPhone ?? "").trim();
    const contactLineId = String(body.contactLineId ?? "").trim();
    if (contactPhone || contactLineId || province) {
      const profilePatch: Record<string, string> = {};
      if (contactPhone) profilePatch.phone_public = contactPhone;
      if (contactLineId) profilePatch.line_id_public = contactLineId;
      if (province) profilePatch.province = province;
      await admin.from("profiles").update(profilePatch).eq("id", session.userId);
    }

    // 4. Insert listing (sanitize bundle metadata cleanly)
    const sanitizedAttrs: Record<string, unknown> = { ...rawAttrs };
    if (wantsBundle) {
      const rawCount = Math.floor(Number(rawAttrs.bundleCount ?? 2));
      const bundleCount = Number.isFinite(rawCount) ? Math.min(999, Math.max(2, rawCount)) : 2;
      const bundleLabel = String(rawAttrs.bundleLabel ?? "").trim().slice(0, 40);
      const bundleItems = Array.isArray(rawAttrs.bundleItems)
        ? rawAttrs.bundleItems
            .map((item) => String(item).trim().slice(0, 80))
            .filter(Boolean)
            .slice(0, 15)
        : [];
      sanitizedAttrs.isBundle = true;
      sanitizedAttrs.bundleCount = bundleCount;
      if (bundleLabel) sanitizedAttrs.bundleLabel = bundleLabel;
      else delete sanitizedAttrs.bundleLabel;
      if (bundleItems.length > 0) sanitizedAttrs.bundleItems = bundleItems;
      else delete sanitizedAttrs.bundleItems;
    } else {
      delete sanitizedAttrs.isBundle;
      delete sanitizedAttrs.bundleCount;
      delete sanitizedAttrs.bundleLabel;
      delete sanitizedAttrs.bundleItems;
    }

    const attributes = {
      ...sanitizedAttrs,
      ...(contactPhone ? { contactPhone } : {}),
      ...(contactLineId ? { contactLineId } : {}),
    };

    const { data: inserted, error: insertErr } = await admin
      .from("listings")
      .insert({
        vertical_id: verticalRow.id,
        seller_id: session.userId,
        entity_id: entityRow?.id ?? null,
        title,
        description,
        price_thb: priceThb,
        price_type: priceType,
        status: "active",
        province,
        region: guessRegionFromProvince(province),
        attributes,
        tags,
      })
      .select("id, public_code")
      .single();

    if (insertErr || !inserted) {
      return NextResponse.json(
        { error: `บันทึกประกาศไม่สำเร็จ: ${insertErr?.message ?? "unknown"}` },
        { status: 500 }
      );
    }

    // 5. Insert listing media rows
    const mediaRows = media.map((m, idx) => ({
      listing_id: inserted.id,
      r2_key: m.path,
      webp_urls: {
        public: m.fullUrl,
        full: m.fullUrl,
        thumb: m.thumbUrl || m.fullUrl,
      },
      sort_order: idx,
      phash: m.phash || null,
    }));

    const { error: mediaErr } = await admin.from("listing_media").insert(mediaRows);
    if (mediaErr) {
      console.error("Failed to insert listing_media:", mediaErr.message);
    }

    void logAuditEvent(req, {
      actorId: session.userId,
      eventType: "listing_create",
      targetType: "listing",
      targetId: String(inserted.public_code ?? inserted.id),
      meta: { title, priceThb, priceType, mediaCount: media.length },
    });

    return NextResponse.json({
      ok: true,
      id: String(inserted.public_code ?? inserted.id),
      uuid: inserted.id,
    });
  } catch (err) {
    console.error("POST /api/listings error:", err);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการบันทึกประกาศ" },
      { status: 500 }
    );
  }
}
