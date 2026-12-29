import { NextRequest, NextResponse } from "next/server";
import { isAdminSession } from "@/lib/auth/admin";
import { getCurrentSession } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

function csvCell(v: unknown): string {
  const s = typeof v === "string" ? v : v === null || v === undefined ? "" : JSON.stringify(v);
  return `"${s.replaceAll('"', '""').replace(/\r?\n/g, " ")}"`;
}

export async function GET(req: NextRequest) {
  const session = await getCurrentSession();
  if (!session || !isAdminSession(session)) {
    return NextResponse.json({ error: "เฉพาะผู้ดูแลระบบเท่านั้น" }, { status: 403 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  }

  const sp = req.nextUrl.searchParams;
  const qRaw = (sp.get("q") ?? "").trim();
  const qSafe = qRaw.replace(/[,()*]/g, " ").trim().slice(0, 80);
  const eventType = (sp.get("eventType") ?? "").trim().slice(0, 80);
  const ip = (sp.get("ip") ?? "").trim().slice(0, 80);
  const from = (sp.get("from") ?? "").trim();
  const to = (sp.get("to") ?? "").trim();
  const format = sp.get("format") ?? "json";
  const limit = Math.min(format === "csv" ? 2000 : 200, Math.max(10, Number(sp.get("limit") ?? 100)));

  let query = admin
    .from("audit_logs")
    .select(
      "id, actor_id, event_type, target_type, target_id, ip_address, user_agent, meta, created_at"
    )
    .order("created_at", { ascending: false })
    .limit(limit);

  if (eventType) {
    query = query.ilike("event_type", `%${eventType}%`);
  }
  if (ip) {
    query = query.ilike("ip_address", `%${ip}%`);
  }
  if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) {
    query = query.gte("created_at", `${from}T00:00:00+07:00`);
  }
  if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) {
    query = query.lte("created_at", `${to}T23:59:59+07:00`);
  }
  if (qSafe) {
    query = query.or(
      `event_type.ilike.%${qSafe}%,target_id.ilike.%${qSafe}%,target_type.ilike.%${qSafe}%,ip_address.ilike.%${qSafe}%`
    );
  }

  const { data: rows, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const actorIds = Array.from(
    new Set((rows ?? []).map((r) => r.actor_id).filter((v): v is string => Boolean(v)))
  );
  const actorMap = new Map<string, string>();
  if (actorIds.length > 0) {
    const { data: profiles } = await admin
      .from("profiles")
      .select("id, display_name")
      .in("id", actorIds);
    for (const p of profiles ?? []) {
      actorMap.set(String(p.id), String(p.display_name ?? ""));
    }
  }

  const logs = (rows ?? []).map((r) => ({
    id: Number(r.id),
    actorId: r.actor_id ? String(r.actor_id) : null,
    actorName: r.actor_id ? actorMap.get(String(r.actor_id)) || null : null,
    eventType: String(r.event_type ?? ""),
    targetType: r.target_type ? String(r.target_type) : null,
    targetId: r.target_id ? String(r.target_id) : null,
    ipAddress: r.ip_address ? String(r.ip_address) : null,
    userAgent: r.user_agent ? String(r.user_agent) : null,
    meta: r.meta ?? {},
    createdAt: String(r.created_at),
  }));

  if (format === "csv") {
    const headers = [
      "id",
      "created_at",
      "event_type",
      "actor_id",
      "actor_name",
      "target_type",
      "target_id",
      "ip_address",
      "user_agent",
      "meta_json",
    ];
    const lines = [
      headers.join(","),
      ...logs.map((l) =>
        [
          l.id,
          l.createdAt,
          l.eventType,
          l.actorId,
          l.actorName,
          l.targetType,
          l.targetId,
          l.ipAddress,
          l.userAgent,
          l.meta,
        ]
          .map(csvCell)
          .join(",")
      ),
    ];
    const csv = "\uFEFF" + lines.join("\n");
    const stamp = new Date().toISOString().slice(0, 10);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="siamxo-audit-logs-${stamp}.csv"`,
      },
    });
  }

  return NextResponse.json({ logs });
}
