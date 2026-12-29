import crypto from "node:crypto";
import type { NextRequest } from "next/server";
import { isAdminSession } from "@/lib/auth/admin";
import { getCurrentSession } from "@/lib/auth/session";

export type AdminAuthResult =
  | { authorized: false }
  | { authorized: true; via: "session"; actorId: string }
  | { authorized: true; via: "api_key"; actorId: null };

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Authorizes an Admin API request either via:
 *  1) Human Admin session cookie, OR
 *  2) Server-to-server `Authorization: Bearer <ADMIN_API_KEY>` (or `x-admin-api-key`)
 *     for future AI Agents / n8n / automation workflows.
 *
 * When `ADMIN_API_KEY` is unset, Bearer auth is strictly disabled.
 */
export async function authorizeAdminOrApiKey(
  req: NextRequest
): Promise<AdminAuthResult> {
  const configuredKey = (process.env.ADMIN_API_KEY || "").trim();
  if (configuredKey.length >= 16) {
    const authHeader = (req.headers.get("authorization") || "").trim();
    const bearer = authHeader.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : "";
    const altKey = (req.headers.get("x-admin-api-key") || "").trim();
    const provided = bearer || altKey;

    if (provided && safeCompare(provided, configuredKey)) {
      return { authorized: true, via: "api_key", actorId: null };
    }
  }

  const session = await getCurrentSession();
  if (session && isAdminSession(session)) {
    return { authorized: true, via: "session", actorId: session.userId };
  }

  return { authorized: false };
}
