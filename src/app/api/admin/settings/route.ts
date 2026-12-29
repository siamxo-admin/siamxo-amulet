import { NextRequest, NextResponse } from "next/server";
import { authorizeAdminOrApiKey } from "@/lib/auth/admin-api";
import { logAuditEvent } from "@/lib/audit";
import { getSiteSettings } from "@/lib/supabase/site-settings";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const auth = await authorizeAdminOrApiKey(req);
  if (!auth.authorized) {
    return NextResponse.json(
      { error: "เฉพาะผู้ดูแลระบบหรือ API Key ที่ได้รับอนุญาตเท่านั้น" },
      { status: 403 }
    );
  }
  const settings = await getSiteSettings();
  return NextResponse.json({ settings });
}

export async function PATCH(req: NextRequest) {
  const auth = await authorizeAdminOrApiKey(req);
  if (!auth.authorized) {
    return NextResponse.json(
      { error: "เฉพาะผู้ดูแลระบบหรือ API Key ที่ได้รับอนุญาตเท่านั้น" },
      { status: 403 }
    );
  }
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    announcementBar?: {
      enabled?: boolean;
      text?: string;
      href?: string;
      tone?: "info" | "promo" | "warning";
    };
    launchPromo?: {
      enabled?: boolean;
      freeListingCap?: number;
      endsLabelTh?: string;
    };
    extraMonks?: string[];
  };

  const nowIso = new Date().toISOString();
  const upserts: { key: string; value: unknown; updated_at: string }[] = [];

  if (body.announcementBar) {
    upserts.push({
      key: "announcement_bar",
      value: {
        enabled: Boolean(body.announcementBar.enabled),
        text: String(body.announcementBar.text ?? "").trim().slice(0, 240),
        href: String(body.announcementBar.href ?? "").trim().slice(0, 240),
        tone:
          body.announcementBar.tone === "promo" ||
          body.announcementBar.tone === "warning"
            ? body.announcementBar.tone
            : "info",
      },
      updated_at: nowIso,
    });
  }

  if (body.launchPromo) {
    upserts.push({
      key: "launch_promo",
      value: {
        enabled: Boolean(body.launchPromo.enabled),
        freeListingCap: Math.min(
          100,
          Math.max(1, Number(body.launchPromo.freeListingCap ?? 15))
        ),
        endsLabelTh: String(body.launchPromo.endsLabelTh ?? "30 มิ.ย. 2570").slice(0, 60),
      },
      updated_at: nowIso,
    });
  }

  if (Array.isArray(body.extraMonks)) {
    const cleaned = Array.from(
      new Set(body.extraMonks.map((m) => String(m).trim().slice(0, 80)).filter(Boolean))
    ).slice(0, 200);
    upserts.push({
      key: "extra_monks",
      value: cleaned,
      updated_at: nowIso,
    });
  }

  if (upserts.length === 0) {
    return NextResponse.json({ error: "ไม่มีค่าที่ต้องบันทึก" }, { status: 400 });
  }

  const { error } = await admin
    .from("site_settings")
    .upsert(upserts, { onConflict: "key" });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  void logAuditEvent(req, {
    actorId: auth.actorId,
    eventType: "admin.settings_update",
    targetType: "site_settings",
    targetId: upserts.map((u) => u.key).join(","),
    meta: { via: auth.via },
  });

  const next = await getSiteSettings();
  return NextResponse.json({ ok: true, settings: next });
}
