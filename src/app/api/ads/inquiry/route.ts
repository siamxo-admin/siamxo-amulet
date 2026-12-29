import { NextRequest, NextResponse } from "next/server";
import { logAuditEvent } from "@/lib/audit";
import { notifyAdmins } from "@/lib/notifications";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

const VALID_PLACEMENTS = new Set([
  "home_mid",
  "catalog_bottom",
  "item_bottom",
  "knowledge_bottom",
  "scan_wait",
  "sell_wait",
  "contact_modal",
]);

export async function POST(req: NextRequest) {
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ระบบฐานข้อมูลยังไม่พร้อม" }, { status: 503 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    sponsorName?: string;
    contactName?: string;
    phone?: string;
    lineId?: string;
    email?: string;
    placement?: string;
    durationDays?: number;
    budgetThb?: number;
    details?: string;
    assetUrl?: string;
  };

  const sponsorName = String(body.sponsorName ?? "").trim().slice(0, 120);
  const contactName = String(body.contactName ?? "").trim().slice(0, 120);
  const phone = String(body.phone ?? "").trim().slice(0, 40);
  const lineId = String(body.lineId ?? "").trim().slice(0, 60);
  const email = String(body.email ?? "").trim().slice(0, 120);
  const placement = VALID_PLACEMENTS.has(String(body.placement))
    ? String(body.placement)
    : "home_mid";
  const durationDays = Math.min(365, Math.max(7, Number(body.durationDays ?? 30)));
  const budgetThb = Math.max(0, Number(body.budgetThb ?? 0));
  const details = String(body.details ?? "").trim().slice(0, 2000);
  const assetUrl = String(body.assetUrl ?? "").trim().slice(0, 500) || null;

  if (!sponsorName || !contactName) {
    return NextResponse.json(
      { error: "กรุณากรอกชื่อร้าน/แบรนด์ และชื่อผู้ติดต่อ" },
      { status: 400 }
    );
  }
  if (!phone && !lineId && !email) {
    return NextResponse.json(
      { error: "กรุณาระบุช่องทางติดต่ออย่างน้อย 1 ช่องทาง (เบอร์โทร / LINE / อีเมล)" },
      { status: 400 }
    );
  }

  const { data, error } = await admin
    .from("ad_inquiries")
    .insert({
      sponsor_name: sponsorName,
      contact_name: contactName,
      phone: phone || null,
      line_id: lineId || null,
      email: email || null,
      placement,
      duration_days: durationDays,
      budget_thb: budgetThb,
      details,
      asset_url: assetUrl,
      status: "pending",
    })
    .select("id")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  void logAuditEvent(req, {
    eventType: "ad.inquiry_submit",
    targetType: "ad_inquiry",
    targetId: String(data.id),
    meta: { sponsorName, placement, durationDays, budgetThb },
  });

  void notifyAdmins({
    title: "มีคำขอลงโฆษณาใหม่",
    body: `แบรนด์: ${sponsorName}\nตำแหน่ง: ${placement} (${durationDays} วัน)\nติดต่อ: ${phone || lineId || email}`,
    linkPath: "/admin/ads",
  });

  return NextResponse.json({ ok: true, id: data.id }, { status: 201 });
}
