import { createHmac } from "node:crypto";
import type { NextRequest } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export const PRIVATE_KYC_BUCKET = "siamxo-kyc";

export function extractRequestMeta(req?: NextRequest | null): {
  ipAddress: string | null;
  userAgent: string | null;
} {
  if (!req) return { ipAddress: null, userAgent: null };
  const forwarded = req.headers.get("x-forwarded-for");
  const realIp = req.headers.get("x-real-ip");
  const ipAddress = forwarded
    ? forwarded.split(",")[0].trim().slice(0, 80)
    : realIp
      ? realIp.trim().slice(0, 80)
      : null;
  const userAgent = req.headers.get("user-agent")?.slice(0, 300) ?? null;
  return { ipAddress, userAgent };
}

/**
 * Validates a 13-digit Thai National ID using the official Mod-11 check digit.
 */
export function validateThaiIdCard(raw: string): { valid: boolean; digits: string } {
  const digits = raw.replace(/\D/g, "");
  if (digits.length !== 13) return { valid: false, digits };
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += Number(digits[i]) * (13 - i);
  }
  const check = (11 - (sum % 11)) % 10;
  return { valid: check === Number(digits[12]), digits };
}

/**
 * Computes a keyed HMAC-SHA256 hash of a 13-digit Thai ID card so we never store plaintext IDs.
 * Allows duplicate-KYC detection and exact subpoena matching if requested by authorities.
 */
export function hashThaiIdCard(digits: string): string {
  const pepper =
    process.env.KYC_HASH_PEPPER ||
    process.env.SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "siamxo-kyc-pepper-change-in-production";
  return createHmac("sha256", pepper).update(digits).digest("hex");
}

/**
 * Best-effort traffic/audit log writer (supports Thai Computer Crime Act >= 90-day traceability).
 * Never throws or blocks user flows on logging failure.
 */
export async function logAuditEvent(
  req: NextRequest | null,
  event: {
    actorId?: string | null;
    eventType: string;
    targetType?: string | null;
    targetId?: string | null;
    meta?: Record<string, unknown>;
  }
): Promise<void> {
  try {
    const admin = createSupabaseAdminClient();
    if (!admin) return;
    const { ipAddress, userAgent } = extractRequestMeta(req);
    const safeActor =
      event.actorId &&
      !event.actorId.startsWith("line:") &&
      !event.actorId.startsWith("google:")
        ? event.actorId
        : null;

    await admin.from("audit_logs").insert({
      actor_id: safeActor,
      event_type: event.eventType,
      target_type: event.targetType ?? null,
      target_id: event.targetId ?? null,
      ip_address: ipAddress,
      user_agent: userAgent,
      meta: event.meta ?? {},
    });
  } catch (err) {
    console.error("logAuditEvent error:", err);
  }
}
