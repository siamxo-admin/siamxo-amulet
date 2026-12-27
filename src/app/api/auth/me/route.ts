import { NextResponse } from "next/server";
import { getCurrentSession, isLineLoginConfigured } from "@/lib/auth/session";

export async function GET() {
  const user = await getCurrentSession();
  return NextResponse.json({
    user,
    lineConfigured: isLineLoginConfigured(),
  });
}
