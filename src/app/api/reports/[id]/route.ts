import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { isAdminSession } from "@/lib/auth/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

type ModerationAction =
  | "dismiss"
  | "restrict_seller"
  | "suspend_seller"
  | "flag_listing"
  | "restore_seller";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session || !isAdminSession(session)) {
    return NextResponse.json({ error: "เฉพาะผู้ดูแลระบบเท่านั้น" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as {
    action?: ModerationAction;
    note?: string;
  };
  const action = body.action;
  const note = String(body.note ?? "").trim().slice(0, 600);

  if (
    !action ||
    !["dismiss", "restrict_seller", "suspend_seller", "flag_listing", "restore_seller"].includes(
      action
    )
  ) {
    return NextResponse.json({ error: "คำสั่งดำเนินการไม่ถูกต้อง" }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  }

  const { data: report, error: fetchErr } = await admin
    .from("reports")
    .select("id, listing_id, target_seller_id, listing_public_code")
    .eq("id", id)
    .maybeSingle();

  if (fetchErr || !report) {
    return NextResponse.json({ error: "ไม่พบรายการรายงานนี้" }, { status: 404 });
  }

  const now = new Date().toISOString();

  if (action === "dismiss") {
    await admin
      .from("reports")
      .update({ status: "dismissed", admin_note: note || null, resolved_at: now })
      .eq("id", id);
    return NextResponse.json({ ok: true, status: "dismissed" });
  }

  if (action === "flag_listing") {
    if (report.listing_id) {
      await admin.from("listings").update({ status: "flagged" }).eq("id", report.listing_id);
    }
    await admin
      .from("reports")
      .update({
        status: "reviewing",
        admin_note: note || "ซ่อนประกาศเฉพาะรายการที่มีปัญหาชั่วคราว",
      })
      .eq("id", id);
    return NextResponse.json({ ok: true, status: "reviewing" });
  }

  if (action === "restrict_seller" || action === "suspend_seller") {
    if (!report.target_seller_id) {
      return NextResponse.json(
        { error: "รายงานนี้ไม่ได้ผูกกับบัญชีผู้ขายในระบบ (ระบุรหัสประกาศหรือร้านค้าไม่ตรง)" },
        { status: 400 }
      );
    }
    const vis = action === "suspend_seller" ? "suspended" : "restricted";
    const defaultReason = report.listing_public_code
      ? `มีผู้แจ้งรายงานเกี่ยวกับประกาศ #${report.listing_public_code} ทีมงานจึงจำกัดการมองเห็นชั่วคราว กรุณาส่งหลักฐานชี้แจงเพื่อพิจารณาปลดล็อก`
      : "ทีมงานได้รับรายงานเกี่ยวกับการใช้งานบัญชีนี้ จึงจำกัดการมองเห็นชั่วคราว กรุณาส่งหลักฐานชี้แจงเพื่อพิจารณาปลดล็อก";

    const { error: pErr } = await admin
      .from("profiles")
      .update({
        visibility_status: vis,
        restriction_note: note || defaultReason,
        restricted_at: now,
      })
      .eq("id", report.target_seller_id);

    if (pErr) {
      return NextResponse.json({ error: pErr.message }, { status: 500 });
    }

    await admin
      .from("reports")
      .update({
        status: "reviewing",
        admin_note: note || (vis === "suspended" ? "ระงับการแสดงผลชั่วคราว" : "ลดการมองเห็นชั่วคราวรอชี้แจง"),
      })
      .eq("id", id);

    return NextResponse.json({ ok: true, visibilityStatus: vis });
  }

  if (action === "restore_seller") {
    if (report.target_seller_id) {
      await admin
        .from("profiles")
        .update({
          visibility_status: "normal",
          restriction_note: null,
          restricted_at: null,
        })
        .eq("id", report.target_seller_id);
    }
    if (report.listing_id) {
      await admin.from("listings").update({ status: "active" }).eq("id", report.listing_id);
    }
    await admin
      .from("reports")
      .update({
        status: "resolved",
        admin_note: note || "ตรวจสอบคำชี้แจงเรียบร้อย ปลดล็อกการมองเห็นกลับสู่ปกติแล้ว",
        resolved_at: now,
      })
      .eq("id", id);

    return NextResponse.json({ ok: true, visibilityStatus: "normal", status: "resolved" });
  }

  return NextResponse.json({ ok: true });
}
