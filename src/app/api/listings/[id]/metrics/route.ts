import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { isUuidString } from "@/lib/listing-utils";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

const MAX_COOKIE_IDS = 40;

function readIdCookie(req: NextRequest, name: string): string[] {
  const raw = req.cookies.get(name)?.value ?? "";
  if (!raw) return [];
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, MAX_COOKIE_IDS);
}

function appendIdCookie(existing: string[], id: string): string {
  const filtered = existing.filter((x) => x !== id);
  filtered.unshift(id);
  return filtered.slice(0, MAX_COOKIE_IDS).join(",");
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = (await req.json().catch(() => ({}))) as {
    type?: "view" | "contact_click";
  };
  const metricType = body.type;
  if (metricType !== "view" && metricType !== "contact_click") {
    return NextResponse.json({ error: "Invalid metric type" }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ ok: false, skipped: "no-db" });
  }

  const isNumeric = /^\d+$/.test(id);
  if (!isNumeric && !isUuidString(id)) {
    return NextResponse.json({ error: "Invalid listing id" }, { status: 400 });
  }

  const { data: row } = isNumeric
    ? await admin
        .from("listings")
        .select("id, public_code, seller_id, view_count, contact_click_count")
        .eq("public_code", Number(id))
        .maybeSingle()
    : await admin
        .from("listings")
        .select("id, public_code, seller_id, view_count, contact_click_count")
        .eq("id", id)
        .maybeSingle();

  if (!row) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }

  const session = await getCurrentSession();
  // Don't inflate seller's own view or contact click metrics
  if (session && session.userId === row.seller_id) {
    return NextResponse.json({ ok: true, skipped: "owner" });
  }

  const cookieKey = String(row.public_code ?? row.id);
  const cookieName = metricType === "view" ? "sxo_v" : "sxo_c";
  const seen = readIdCookie(req, cookieName);
  if (seen.includes(cookieKey)) {
    return NextResponse.json({
      ok: true,
      skipped: "duplicate-session",
      count:
        metricType === "view"
          ? Number(row.view_count ?? 0)
          : Number(row.contact_click_count ?? 0),
    });
  }

  const rpcName =
    metricType === "view"
      ? "increment_listing_view"
      : "increment_listing_contact_click";
  let nextCount = 0;

  const { data: rpcVal, error: rpcErr } = await admin.rpc(rpcName, {
    p_listing_id: row.id,
  });

  if (!rpcErr && typeof rpcVal === "number") {
    nextCount = rpcVal;
  } else {
    const col = metricType === "view" ? "view_count" : "contact_click_count";
    const currentVal =
      metricType === "view"
        ? Number(row.view_count ?? 0)
        : Number(row.contact_click_count ?? 0);
    nextCount = currentVal + 1;
    await admin
      .from("listings")
      .update({ [col]: nextCount })
      .eq("id", row.id);
  }

  const res = NextResponse.json({ ok: true, count: nextCount });
  res.cookies.set(cookieName, appendIdCookie(seen, cookieKey), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    // Session cookie for view dedup; 12h cap for contact click dedup
    maxAge: 12 * 60 * 60,
  });
  return res;
}
