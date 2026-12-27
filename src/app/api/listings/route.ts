import { NextResponse } from "next/server";
import { fetchListingsWithFallback } from "@/lib/supabase/data";

export async function GET() {
  const result = await fetchListingsWithFallback();
  return NextResponse.json(result);
}
