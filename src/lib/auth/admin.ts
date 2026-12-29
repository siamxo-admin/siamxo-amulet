import type { SessionUser } from "./session";

const DEFAULT_ADMIN_EMAILS = [
  "siamxo.admin@gmail.com",
  "b.soravit@gmail.com",
];

export function isAdminSession(session: SessionUser | null | undefined): boolean {
  if (!session) return false;

  const allowedEmails = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const emailSet = new Set([...DEFAULT_ADMIN_EMAILS, ...allowedEmails]);

  // Only trust email for admin privileges when verified by Google OAuth (prevents unverified signup spoofing)
  const hasVerifiedEmail =
    session.emailVerified === true || session.provider === "google";
  if (hasVerifiedEmail && session.email && emailSet.has(session.email.toLowerCase())) {
    return true;
  }

  const allowedLineIds = (process.env.ADMIN_LINE_USER_IDS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (session.lineUserId && allowedLineIds.includes(session.lineUserId)) {
    return true;
  }

  return false;
}

/**
 * Server-side check whether a DB `profiles` row belongs to a configured Admin account.
 * Used only on the server (e.g. resolving storefront perks) — never expose raw email/line ID publicly.
 */
export function isAdminProfileRecord(record: {
  googleEmail?: string | null;
  lineUserId?: string | null;
}): boolean {
  const allowedEmails = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const emailSet = new Set([...DEFAULT_ADMIN_EMAILS, ...allowedEmails]);

  if (record.googleEmail && emailSet.has(record.googleEmail.trim().toLowerCase())) {
    return true;
  }

  const allowedLineIds = (process.env.ADMIN_LINE_USER_IDS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (record.lineUserId && allowedLineIds.includes(record.lineUserId.trim())) {
    return true;
  }

  return false;
}
