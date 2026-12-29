import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";
import { isAdminSession } from "@/lib/auth/admin";
import { getCurrentSession } from "@/lib/auth/session";
import { extractRequestMeta } from "@/lib/audit";
import {
  GUEST_DAILY_AI_SCAN_LIMIT,
  getPlanLimits,
  resolveEffectivePlanTier,
  type PlanTier,
} from "@/lib/plans";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

export interface AiScanQuotaInfo {
  tier: "guest" | PlanTier;
  labelTh: string;
  usageDate: string;
  used: number;
  limit: number | null;
  remaining: number | null;
  isFairUse: boolean;
  requireLogin: boolean;
}

const memoryUsage = new Map<string, number>();

export function getBangkokDateKey(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function hashIp(ip: string): string {
  const salt = process.env.SESSION_SECRET || "siamxo-scan-ip-salt";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

async function resolveScanSubject(req?: NextRequest | null): Promise<{
  subjectKey: string;
  tier: "guest" | PlanTier;
  labelTh: string;
  limit: number | null;
  isFairUse: boolean;
  requireLogin: boolean;
}> {
  const session = await getCurrentSession();

  if (session && !session.userId.startsWith("line:") && !session.userId.startsWith("google:")) {
    const adminFlag = isAdminSession(session);
    let tier: PlanTier = adminFlag ? "admin" : "free";

    if (!adminFlag) {
      const admin = createSupabaseAdminClient();
      if (admin) {
        const { data } = await admin
          .from("profiles")
          .select("plan_tier, plan_expires_at")
          .eq("id", session.userId)
          .maybeSingle();
        tier = resolveEffectivePlanTier(
          data?.plan_tier,
          data?.plan_expires_at ? String(data.plan_expires_at) : null,
          false
        );
      }
    }

    const limits = getPlanLimits(tier, adminFlag);
    return {
      subjectKey: `user:${session.userId}`,
      tier: limits.tier,
      labelTh: limits.labelTh,
      limit: limits.dailyAiScanLimit,
      isFairUse: limits.tier === "premium" || limits.tier === "premium_plus",
      requireLogin: false,
    };
  }

  const { ipAddress } = extractRequestMeta(req);
  const ipKey = hashIp(ipAddress || "unknown-ip");
  return {
    subjectKey: `ip:${ipKey}`,
    tier: "guest",
    labelTh: "ผู้เยี่ยมชม",
    limit: GUEST_DAILY_AI_SCAN_LIMIT,
    isFairUse: false,
    requireLogin: true,
  };
}

export async function getAiScanQuotaStatus(
  req?: NextRequest | null
): Promise<AiScanQuotaInfo> {
  const subject = await resolveScanSubject(req);
  const usageDate = getBangkokDateKey();
  const memKey = `${subject.subjectKey}:${usageDate}`;
  let used = memoryUsage.get(memKey) ?? 0;

  const admin = createSupabaseAdminClient();
  if (admin) {
    const { data, error } = await admin
      .from("ai_scan_usage")
      .select("scan_count")
      .eq("subject_key", subject.subjectKey)
      .eq("usage_date", usageDate)
      .maybeSingle();
    if (!error && data) {
      used = Number(data.scan_count ?? 0);
    }
  }

  const remaining =
    subject.limit === null ? null : Math.max(0, subject.limit - used);

  return {
    tier: subject.tier,
    labelTh: subject.labelTh,
    usageDate,
    used,
    limit: subject.limit,
    remaining,
    isFairUse: subject.isFairUse,
    requireLogin: subject.requireLogin,
  };
}

export async function getUserAiScanUsedToday(userId: string): Promise<number> {
  const usageDate = getBangkokDateKey();
  const subjectKey = `user:${userId}`;
  const admin = createSupabaseAdminClient();
  if (admin) {
    const { data, error } = await admin
      .from("ai_scan_usage")
      .select("scan_count")
      .eq("subject_key", subjectKey)
      .eq("usage_date", usageDate)
      .maybeSingle();
    if (!error && data) {
      return Number(data.scan_count ?? 0);
    }
  }
  return memoryUsage.get(`${subjectKey}:${usageDate}`) ?? 0;
}

export async function consumeAiScanQuota(req: NextRequest): Promise<{
  allowed: boolean;
  quota: AiScanQuotaInfo;
  errorMessage?: string;
}> {
  const subject = await resolveScanSubject(req);
  const usageDate = getBangkokDateKey();
  const memKey = `${subject.subjectKey}:${usageDate}`;

  let allowed = true;
  let used = 0;
  let remaining: number | null = subject.limit;
  let usedDb = false;

  const admin = createSupabaseAdminClient();
  if (admin) {
    const { data, error } = await admin.rpc("consume_ai_scan_quota", {
      p_subject_key: subject.subjectKey,
      p_usage_date: usageDate,
      p_daily_limit: subject.limit,
    });

    if (!error && Array.isArray(data) && data.length > 0) {
      usedDb = true;
      const row = data[0] as {
        allowed: boolean;
        used_count: number;
        remaining: number | null;
      };
      allowed = Boolean(row.allowed);
      used = Number(row.used_count ?? 0);
      remaining = row.remaining === null ? null : Number(row.remaining);
    }
  }

  if (!usedDb) {
    const prev = memoryUsage.get(memKey) ?? 0;
    if (subject.limit !== null && prev >= subject.limit) {
      allowed = false;
      used = prev;
      remaining = 0;
    } else {
      used = prev + 1;
      memoryUsage.set(memKey, used);
      remaining = subject.limit === null ? null : Math.max(0, subject.limit - used);
      // Simple cleanup to keep Map bounded
      if (memoryUsage.size > 5000) {
        const firstKey = memoryUsage.keys().next().value;
        if (firstKey) memoryUsage.delete(firstKey);
      }
    }
  }

  const quota: AiScanQuotaInfo = {
    tier: subject.tier,
    labelTh: subject.labelTh,
    usageDate,
    used,
    limit: subject.limit,
    remaining,
    isFairUse: subject.isFairUse,
    requireLogin: subject.requireLogin,
  };

  if (!allowed) {
    const errorMessage =
      subject.tier === "guest"
        ? `คุณใช้งานสแกนพระครบโควตาผู้เยี่ยมชม ${subject.limit} ครั้ง/วันแล้ว — เข้าสู่ระบบฟรีเพื่อรับสิทธิ์เพิ่มเป็น 5 ครั้ง/วัน`
        : subject.tier === "free"
        ? `คุณใช้งานสแกนพระครบโควตาแพ็กเกจ Free (${subject.limit} ครั้ง/วัน) แล้ว — อัปเกรด Pro เพื่อเพิ่มเป็น 30 ครั้ง/วัน หรือกลับมาใหม่พรุ่งนี้`
        : subject.tier === "pro"
        ? `คุณใช้งานสแกนพระครบโควตาแพ็กเกจ Pro (${subject.limit} ครั้ง/วัน) แล้ว — อัปเกรด Premium เพื่อรับสิทธิ์ Fair Use 100 ครั้ง/วัน`
        : `คุณใช้งานสแกนพระครบเกณฑ์ Fair Use (${subject.limit} ครั้ง/วัน) แล้ว — กรุณารอรีเซ็ตวันถัดไปเวลา 00:00 น.`;
    return { allowed: false, quota, errorMessage };
  }

  return { allowed: true, quota };
}
