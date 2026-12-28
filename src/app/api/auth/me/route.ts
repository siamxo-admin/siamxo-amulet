import { NextResponse } from "next/server";
import {
  getCurrentSession,
  isGoogleLoginConfigured,
  isLineLoginConfigured,
} from "@/lib/auth/session";

export async function GET() {
  const user = await getCurrentSession();
  return NextResponse.json({
    user,
    lineConfigured: isLineLoginConfigured(),
    googleConfigured: isGoogleLoginConfigured(),
  });
}
