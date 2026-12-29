import { NextRequest, NextResponse } from "next/server";
import { fetchServiceShops } from "@/lib/supabase/services";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const shops = await fetchServiceShops({
    province: sp.get("province") || undefined,
    category: sp.get("category") || undefined,
    tag: sp.get("tag") || undefined,
    q: sp.get("q") || undefined,
  });
  return NextResponse.json({ shops });
}
