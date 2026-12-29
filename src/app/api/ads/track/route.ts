import { NextRequest, NextResponse } from "next/server";
import { isUuidString } from "@/lib/listing-utils";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    bannerId?: string;
    metric?: "impression" | "click";
  };
  const bannerId = String(body.bannerId ?? "").trim();
  const metric = body.metric === "click" ? "click" : "impression";

  if (!isUuidString(bannerId)) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) return NextResponse.json({ ok: false });

  await admin.rpc("increment_banner_metric", {
    p_banner_id: bannerId,
    p_metric: metric,
  });

  return NextResponse.json({ ok: true });
}
