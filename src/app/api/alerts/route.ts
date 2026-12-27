import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const entitySlug = String(body.entitySlug ?? "phra-somdej").trim();
  const queryHint = String(body.queryHint ?? "").trim();
  const contactChannel = String(body.contactChannel ?? "").trim();

  if (!contactChannel) {
    return NextResponse.json(
      { error: "กรุณากรอก LINE ID หรืออีเมลสำหรับรับแจ้งเตือน" },
      { status: 400 }
    );
  }

  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ mode: "demo", ok: true });
  }

  const { data, error } = await supabase
    .from("stock_alerts")
    .insert({
      vertical_slug: process.env.NEXT_PUBLIC_ACTIVE_VERTICAL || "amulet",
      entity_slug: entitySlug,
      query_hint: queryHint || null,
      contact_channel: contactChannel,
    })
    .select("id")
    .single();

  if (error) {
    return NextResponse.json(
      { error: `บันทึกคำขอแจ้งเตือนไม่สำเร็จ: ${error.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json({ mode: "live", ok: true, id: data.id });
}
