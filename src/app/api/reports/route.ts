import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { MOCK_SCAM_REPORTS } from "@/data/mock-trust";

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim();
  const normalized = q.toLowerCase().replace(/[\s-]/g, "");
  if (!normalized) {
    return NextResponse.json({ source: "empty", results: [] });
  }

  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    const filtered = MOCK_SCAM_REPORTS.filter(
      (r) =>
        r.targetValue.toLowerCase().replace(/[\s-]/g, "").includes(normalized) ||
        (r.sellerAlias ?? "").toLowerCase().includes(normalized)
    );
    return NextResponse.json({ source: "mock", results: filtered });
  }

  const { data, error } = await supabase
    .from("reports")
    .select("id, target_type, target_value, seller_alias, reason, details, status, evidence_count, created_at")
    .ilike("target_value", `%${normalized}%`)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) {
    return NextResponse.json({ source: "mock", results: [], note: error.message });
  }

  return NextResponse.json({
    source: "supabase",
    results: (data ?? []).map((r) => ({
      id: r.id,
      targetType: r.target_type ?? "phone",
      targetValue: r.target_value ?? "",
      sellerAlias: r.seller_alias ?? "",
      reason: r.details || r.reason,
      reportedAt: String(r.created_at).slice(0, 10),
      status: r.status === "resolved" ? "verified_blacklist" : "under_review",
      evidenceCount: r.evidence_count ?? 1,
    })),
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const targetType = String(body.targetType ?? "phone");
  const targetValue = String(body.targetValue ?? "").trim().replace(/[\s-]/g, "");
  const reason = String(body.reason ?? "scam");
  const details = String(body.details ?? "").trim();

  if (!targetValue || !details) {
    return NextResponse.json(
      { error: "กรุณากรอกข้อมูลที่ต้องการแจ้งและรายละเอียดให้ครบ" },
      { status: 400 }
    );
  }

  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return NextResponse.json({ mode: "demo", ok: true });
  }

  const { data, error } = await supabase
    .from("reports")
    .insert({
      target_type: ["phone", "line_id", "bank_account"].includes(targetType)
        ? targetType
        : "phone",
      target_value: targetValue,
      reason: ["stolen_photo", "suspected_fake", "scam", "wrong_category", "spam"].includes(reason)
        ? reason
        : "scam",
      details,
      status: "open",
    })
    .select("id")
    .single();

  if (error) {
    return NextResponse.json(
      { error: `บันทึกรายงานไม่สำเร็จ: ${error.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json({ mode: "live", ok: true, id: data.id });
}
