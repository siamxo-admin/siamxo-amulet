import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { isUuidString } from "@/lib/listing-utils";
import { fetchListingsWithFallback } from "@/lib/supabase/data";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

async function resolveListingRow(
  admin: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  idOrCode: string
): Promise<{ id: string; publicCode: string } | null> {
  const isNumeric = /^\d+$/.test(idOrCode);
  if (!isNumeric && !isUuidString(idOrCode)) return null;

  const { data } = isNumeric
    ? await admin
        .from("listings")
        .select("id, public_code")
        .eq("public_code", Number(idOrCode))
        .maybeSingle()
    : await admin
        .from("listings")
        .select("id, public_code")
        .eq("id", idOrCode)
        .maybeSingle();

  if (!data) return null;
  return { id: String(data.id), publicCode: String(data.public_code ?? data.id) };
}

export async function GET(req: NextRequest) {
  const session = await getCurrentSession();
  const admin = createSupabaseAdminClient();
  const idsParam = req.nextUrl.searchParams.get("ids") ?? "";
  const extraIds = idsParam
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 100);
  const idsOnly = req.nextUrl.searchParams.get("mode") === "ids";

  const dbFavoriteIds = new Set<string>();
  const authenticated = Boolean(
    session &&
      !session.userId.startsWith("line:") &&
      !session.userId.startsWith("google:")
  );

  if (authenticated && session && admin) {
    const { data, error } = await admin
      .from("favorites")
      .select("listing:listings(id, public_code)")
      .eq("user_id", session.userId)
      .order("created_at", { ascending: false })
      .limit(200);

    if (!error && Array.isArray(data)) {
      for (const row of data) {
        const l = (row as { listing?: { id?: string; public_code?: number | string } | null })
          .listing;
        if (!l?.id) continue;
        dbFavoriteIds.add(String(l.public_code ?? l.id));
      }
    }
  }

  if (idsOnly) {
    return NextResponse.json({
      authenticated,
      ids: Array.from(dbFavoriteIds),
    });
  }

  const wantedIds = new Set<string>([...dbFavoriteIds, ...extraIds]);
  if (wantedIds.size === 0) {
    return NextResponse.json({
      authenticated,
      ids: [],
      listings: [],
      sellers: [],
    });
  }

  const pool = await fetchListingsWithFallback();
  const listings = pool.listings.filter((l) => wantedIds.has(l.id));
  const sellerIds = new Set(listings.map((l) => l.sellerId));
  const sellers = pool.sellers.filter((s) => sellerIds.has(s.id));

  return NextResponse.json({
    authenticated,
    ids: Array.from(dbFavoriteIds),
    listings,
    sellers,
  });
}

export async function POST(req: NextRequest) {
  const session = await getCurrentSession();
  if (
    !session ||
    session.userId.startsWith("line:") ||
    session.userId.startsWith("google:")
  ) {
    return NextResponse.json(
      { error: "ยังไม่ได้เข้าสู่ระบบ", localOnly: true },
      { status: 401 }
    );
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "ระบบฐานข้อมูลยังไม่พร้อม", localOnly: true },
      { status: 503 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as {
    listingId?: string;
    action?: "add" | "remove" | "toggle";
  };
  const listingId = String(body.listingId ?? "").trim();
  if (!listingId) {
    return NextResponse.json({ error: "Missing listingId" }, { status: 400 });
  }

  const target = await resolveListingRow(admin, listingId);
  if (!target) {
    return NextResponse.json({ error: "ไม่พบประกาศนี้" }, { status: 404 });
  }

  const action = body.action ?? "toggle";
  let saved = false;

  if (action === "add") {
    const { error } = await admin
      .from("favorites")
      .upsert(
        { user_id: session.userId, listing_id: target.id },
        { onConflict: "user_id,listing_id" }
      );
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    saved = true;
  } else if (action === "remove") {
    await admin
      .from("favorites")
      .delete()
      .eq("user_id", session.userId)
      .eq("listing_id", target.id);
    saved = false;
  } else {
    const { data: existing } = await admin
      .from("favorites")
      .select("listing_id")
      .eq("user_id", session.userId)
      .eq("listing_id", target.id)
      .maybeSingle();

    if (existing) {
      await admin
        .from("favorites")
        .delete()
        .eq("user_id", session.userId)
        .eq("listing_id", target.id);
      saved = false;
    } else {
      const { error } = await admin
        .from("favorites")
        .insert({ user_id: session.userId, listing_id: target.id });
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      saved = true;
    }
  }

  return NextResponse.json({ ok: true, saved, id: target.publicCode });
}
