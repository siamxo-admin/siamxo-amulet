import { NextRequest, NextResponse } from "next/server";
import { attachSessionCookie, getCurrentSession } from "@/lib/auth/session";
import { isDisplayNameTaken } from "@/lib/auth/unique-name";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export interface SellerProfilePayload {
  displayName: string;
  phonePublic: string;
  lineIdPublic: string;
  province: string;
  senderName: string;
  senderAddress: string;
  defaultGuarantee: string;
}

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ profile: null }, { status: 200 });
  }

  const fallback: SellerProfilePayload = {
    displayName: session.displayName,
    phonePublic: "",
    lineIdPublic: "",
    province: "กรุงเทพมหานคร",
    senderName: session.displayName,
    senderAddress: "",
    defaultGuarantee: "รับประกันแท้ 30 วัน",
  };

  const admin = createSupabaseAdminClient();
  if (!admin || session.userId.startsWith("line:") || session.userId.startsWith("google:")) {
    return NextResponse.json({ profile: fallback });
  }

  // Try full query including seller_settings columns; fallback cleanly if 003 SQL not run yet
  const fullRes = await admin
    .from("profiles")
    .select(
      "display_name, phone_public, line_id_public, province, sender_name, sender_address, default_guarantee"
    )
    .eq("id", session.userId)
    .maybeSingle();

  if (!fullRes.error && fullRes.data) {
    const d = fullRes.data;
    return NextResponse.json({
      profile: {
        displayName: d.display_name || session.displayName,
        phonePublic: d.phone_public || "",
        lineIdPublic: d.line_id_public || "",
        province: d.province || "กรุงเทพมหานคร",
        senderName: d.sender_name || d.display_name || session.displayName,
        senderAddress: d.sender_address || "",
        defaultGuarantee: d.default_guarantee || "รับประกันแท้ 30 วัน",
      } satisfies SellerProfilePayload,
    });
  }

  const baseRes = await admin
    .from("profiles")
    .select("display_name, phone_public, line_id_public, province")
    .eq("id", session.userId)
    .maybeSingle();

  if (!baseRes.error && baseRes.data) {
    const d = baseRes.data;
    return NextResponse.json({
      profile: {
        ...fallback,
        displayName: d.display_name || session.displayName,
        phonePublic: d.phone_public || "",
        lineIdPublic: d.line_id_public || "",
        province: d.province || "กรุงเทพมหานคร",
      },
      needsMigration: true,
    });
  }

  return NextResponse.json({ profile: fallback });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบก่อน" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as Partial<SellerProfilePayload>;
  const displayName = String(body.displayName ?? session.displayName).trim().slice(0, 80);
  const phonePublic = String(body.phonePublic ?? "").trim().slice(0, 30);
  const lineIdPublic = String(body.lineIdPublic ?? "").trim().slice(0, 60);
  const province = String(body.province ?? "กรุงเทพมหานคร").trim().slice(0, 60);
  const senderName = String(body.senderName ?? "").trim().slice(0, 100);
  const senderAddress = String(body.senderAddress ?? "").trim().slice(0, 400);
  const defaultGuarantee = String(body.defaultGuarantee ?? "รับประกันแท้ 30 วัน")
    .trim()
    .slice(0, 120);

  if (!displayName || displayName.length < 2) {
    return NextResponse.json(
      { error: "กรุณาระบุชื่อร้านหรือชื่อที่แสดงอย่างน้อย 2 ตัวอักษร" },
      { status: 400 }
    );
  }

  const admin = createSupabaseAdminClient();
  let needsMigration = false;

  if (admin && !session.userId.startsWith("line:") && !session.userId.startsWith("google:")) {
    // Enforce unique store/display name (case-insensitive)
    const taken = await isDisplayNameTaken(admin, displayName, session.userId);
    if (taken) {
      return NextResponse.json(
        { error: "ชื่อร้านนี้มีผู้ใช้งานแล้ว กรุณาใช้ชื่ออื่น" },
        { status: 409 }
      );
    }

    const fullUpdate = await admin
      .from("profiles")
      .update({
        display_name: displayName,
        phone_public: phonePublic || null,
        line_id_public: lineIdPublic || null,
        province: province || null,
        sender_name: senderName || null,
        sender_address: senderAddress || null,
        default_guarantee: defaultGuarantee || null,
      })
      .eq("id", session.userId);

    if (fullUpdate.error) {
      if (fullUpdate.error.code === "23505") {
        return NextResponse.json(
          { error: "ชื่อร้านนี้มีผู้ใช้งานแล้ว กรุณาใช้ชื่ออื่น" },
          { status: 409 }
        );
      }
      // If 003 migration columns don't exist yet, still save core contact fields cleanly!
      if (fullUpdate.error.message.includes("column")) {
        needsMigration = true;
        const baseUpdate = await admin
          .from("profiles")
          .update({
            display_name: displayName,
            phone_public: phonePublic || null,
            line_id_public: lineIdPublic || null,
            province: province || null,
          })
          .eq("id", session.userId);
        if (baseUpdate.error) {
          if (baseUpdate.error.code === "23505") {
            return NextResponse.json(
              { error: "ชื่อร้านนี้มีผู้ใช้งานแล้ว กรุณาใช้ชื่ออื่น" },
              { status: 409 }
            );
          }
          return NextResponse.json(
            { error: `บันทึกข้อมูลไม่สำเร็จ: ${baseUpdate.error.message}` },
            { status: 500 }
          );
        }
      } else {
        return NextResponse.json(
          { error: `บันทึกข้อมูลไม่สำเร็จ: ${fullUpdate.error.message}` },
          { status: 500 }
        );
      }
    }
  }

  const profile: SellerProfilePayload = {
    displayName,
    phonePublic,
    lineIdPublic,
    province,
    senderName,
    senderAddress,
    defaultGuarantee,
  };

  const res = NextResponse.json({ ok: true, profile, needsMigration });
  if (displayName !== session.displayName) {
    attachSessionCookie(res, { ...session, displayName });
  }
  return res;
}
