import { NextResponse } from "next/server";
import { isAdminSession } from "@/lib/auth/admin";
import {
  getCurrentSession,
  isGoogleLoginConfigured,
  isLineLoginConfigured,
} from "@/lib/auth/session";

export async function GET() {
  const user = await getCurrentSession();
  return NextResponse.json({
    user,
    isAdmin: isAdminSession(user),
    lineConfigured: isLineLoginConfigured(),
    googleConfigured: isGoogleLoginConfigured(),
  });
}
