import { NextRequest, NextResponse } from "next/server";
import { attachSessionCookie, getCurrentSession } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบก่อน" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as { provider?: string };
  const target = body.provider === "line" ? "line" : body.provider === "google" ? "google" : null;
  if (!target) {
    return NextResponse.json({ error: "ช่องทางไม่ถูกต้อง" }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "เชื่อมต่อฐานข้อมูลไม่สำเร็จ" }, { status: 503 });
  }

  const { data: row, error: fetchErr } = await admin
    .from("profiles")
    .select("line_user_id, google_sub, google_email")
    .eq("id", session.userId)
    .maybeSingle();

  if (fetchErr || !row) {
    return NextResponse.json({ error: "ไม่พบข้อมูลบัญชีร้านค้า" }, { status: 404 });
  }

  const hasLine = Boolean(row.line_user_id);
  const hasGoogle = Boolean(row.google_sub);

  if (target === "line" && !hasGoogle) {
    return NextResponse.json(
      { error: "ไม่สามารถยกเลิกได้ ต้องมีช่องทางเข้าสู่ระบบอย่างน้อย 1 ช่องทาง" },
      { status: 400 }
    );
  }
  if (target === "google" && !hasLine) {
    return NextResponse.json(
      { error: "ไม่สามารถยกเลิกได้ ต้องมีช่องทางเข้าสู่ระบบอย่างน้อย 1 ช่องทาง" },
      { status: 400 }
    );
  }

  const updatePayload =
    target === "line"
      ? { line_user_id: null }
      : { google_sub: null, google_email: null };

  const { error: updateErr } = await admin
    .from("profiles")
    .update(updatePayload)
    .eq("id", session.userId);

  if (updateErr) {
    return NextResponse.json({ error: "ยกเลิกการเชื่อมต่อไม่สำเร็จ" }, { status: 500 });
  }

  const nextSession = { ...session };
  if (target === "line") {
    delete nextSession.lineUserId;
    if (nextSession.provider === "line") nextSession.provider = "google";
  } else {
    delete nextSession.googleSub;
    delete nextSession.email;
    delete nextSession.emailVerified;
    if (nextSession.provider === "google") nextSession.provider = "line";
  }

  const res = NextResponse.json({ ok: true });
  attachSessionCookie(res, nextSession);
  return res;
}
