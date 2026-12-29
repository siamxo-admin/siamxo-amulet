import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookie, getCurrentSession } from "@/lib/auth/session";
import { logAuditEvent } from "@/lib/audit";
import { isUuidString } from "@/lib/listing-utils";
import { notifyAdmins } from "@/lib/notifications";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

const CONFIRM_PHRASE = "ยืนยันลบบัญชี";
const GRACE_DAYS = 30;
const SELF_DELETION_NOTE =
  "บัญชีอยู่ระหว่างพักรอการลบ 30 วัน — กู้คืนได้ทุกเมื่อก่อนครบกำหนด";

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session || !isUuidString(session.userId)) {
    return NextResponse.json(
      { error: "กรุณาเข้าสู่ระบบก่อนดำเนินการ" },
      { status: 401 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as { confirmText?: string };
  if (String(body.confirmText ?? "").trim() !== CONFIRM_PHRASE) {
    return NextResponse.json(
      { error: `กรุณาพิมพ์คำว่า "${CONFIRM_PHRASE}" ให้ถูกต้องก่อนกดดำเนินการ` },
      { status: 400 }
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ระบบฐานข้อมูลยังไม่พร้อม" }, { status: 503 });
  }

  // Block self-deletion if account is already suspended or restricted by moderation
  const { data: currentProfile } = await admin
    .from("profiles")
    .select("visibility_status, deletion_requested_at")
    .eq("id", session.userId)
    .maybeSingle();

  if (
    currentProfile &&
    (currentProfile.visibility_status === "suspended" ||
      currentProfile.visibility_status === "restricted") &&
    !currentProfile.deletion_requested_at
  ) {
    return NextResponse.json(
      {
        error:
          "บัญชีของคุณอยู่ระหว่างถูกจำกัดสิทธิ์โดยผู้ดูแลระบบ ไม่สามารถขอลบบัญชีด้วยตนเองได้ กรุณาติดต่อ siamxo.admin@gmail.com",
      },
      { status: 403 }
    );
  }

  // Block self-deletion when there is an open/pending report against this account
  const { count: openReportCount } = await admin
    .from("reports")
    .select("id", { count: "exact", head: true })
    .eq("target_seller_id", session.userId)
    .in("status", ["open", "pending", "reviewing"]);

  if ((openReportCount ?? 0) > 0) {
    return NextResponse.json(
      {
        error:
          "ไม่สามารถลบบัญชีได้ในขณะนี้ เนื่องจากมีรายการข้อร้องเรียนที่อยู่ระหว่างตรวจสอบ กรุณาติดต่อ siamxo.admin@gmail.com",
      },
      { status: 409 }
    );
  }

  const now = new Date();
  const scheduled = new Date(now.getTime() + GRACE_DAYS * 24 * 60 * 60 * 1000);
  const nowIso = now.toISOString();
  const scheduledIso = scheduled.toISOString();

  const { error: updErr } = await admin
    .from("profiles")
    .update({
      deletion_requested_at: nowIso,
      deletion_scheduled_at: scheduledIso,
      visibility_status: "suspended",
      restriction_note: SELF_DELETION_NOTE,
      restricted_at: nowIso,
    })
    .eq("id", session.userId);

  if (updErr) {
    return NextResponse.json({ error: updErr.message }, { status: 500 });
  }

  // Pause all active listings immediately so the shop goes offline during the 30-day window
  await admin
    .from("listings")
    .update({ status: "paused", updated_at: nowIso })
    .eq("seller_id", session.userId)
    .eq("status", "active");

  void logAuditEvent(req, {
    actorId: session.userId,
    eventType: "account.deletion_requested",
    targetType: "profile",
    targetId: session.userId,
    meta: { scheduledAt: scheduledIso, graceDays: GRACE_DAYS },
  });

  void notifyAdmins({
    title: "มีผู้ใช้ขอลบบัญชี (พักรอ 30 วัน)",
    body: `ผู้ใช้ ${session.displayName} ขอลบบัญชี กำหนดลบ/ทำให้ไม่ระบุตัวตนวันที่ ${scheduledIso.slice(0, 10)}`,
    linkPath: "/admin/users",
  });

  const res = NextResponse.json({
    ok: true,
    scheduledAt: scheduledIso,
  });
  clearSessionCookie(res);
  return res;
}

export async function DELETE(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session || !isUuidString(session.userId)) {
    return NextResponse.json(
      { error: "กรุณาเข้าสู่ระบบก่อนดำเนินการ" },
      { status: 401 }
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ระบบฐานข้อมูลยังไม่พร้อม" }, { status: 503 });
  }

  const { data: prof } = await admin
    .from("profiles")
    .select("deletion_requested_at, deleted_at, visibility_status, restriction_note")
    .eq("id", session.userId)
    .maybeSingle();

  if (!prof || prof.deleted_at) {
    return NextResponse.json(
      { error: "ไม่พบบัญชีที่สามารถกู้คืนได้" },
      { status: 404 }
    );
  }
  if (!prof.deletion_requested_at) {
    return NextResponse.json({ ok: true, restored: false });
  }

  // Never allow self-unbanning if an admin placed a separate moderation ban during the grace window
  const isAdminModerationBan =
    prof.visibility_status === "suspended" &&
    String(prof.restriction_note ?? "") !== SELF_DELETION_NOTE;

  // Only restore if no active complaint opened during the grace window
  const { count: openReportCount } = await admin
    .from("reports")
    .select("id", { count: "exact", head: true })
    .eq("target_seller_id", session.userId)
    .in("status", ["open", "pending", "reviewing"]);

  const restoreVisibility = isAdminModerationBan
    ? "suspended"
    : (openReportCount ?? 0) > 0
    ? "restricted"
    : "normal";

  const { error } = await admin
    .from("profiles")
    .update({
      deletion_requested_at: null,
      deletion_scheduled_at: null,
      visibility_status: restoreVisibility,
      restriction_note: isAdminModerationBan
        ? prof.restriction_note
        : restoreVisibility === "restricted"
        ? "มีข้อร้องเรียนอยู่ระหว่างตรวจสอบ"
        : null,
      restricted_at:
        isAdminModerationBan || restoreVisibility === "restricted"
          ? new Date().toISOString()
          : null,
    })
    .eq("id", session.userId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  void logAuditEvent(req, {
    actorId: session.userId,
    eventType: "account.deletion_cancelled",
    targetType: "profile",
    targetId: session.userId,
    meta: { restoreVisibility },
  });

  return NextResponse.json({ ok: true, restored: true });
}
