import { createSupabaseAdminClient } from "@/lib/supabase/server";

/**
 * Best-effort notification dispatcher (zero extra npm dependencies, never throws).
 *
 * Supported Admin channels (auto-skipped when env vars are unset):
 * - Telegram: TELEGRAM_BOT_TOKEN + TELEGRAM_ADMIN_CHAT_ID
 * - LINE Messaging API: LINE_MESSAGING_ACCESS_TOKEN + ADMIN_LINE_USER_IDS
 * - Email (Resend): RESEND_API_KEY + ADMIN_NOTIFY_EMAIL (optional NOTIFY_FROM_EMAIL)
 *
 * Supported Seller channels:
 * - LINE Messaging API push (when profile.line_user_id exists)
 * - Email (Resend, when profile.google_email exists)
 */

async function pushLineMessage(to: string, text: string): Promise<boolean> {
  const token = (process.env.LINE_MESSAGING_ACCESS_TOKEN || "").trim();
  if (!token || !to) return false;
  try {
    const res = await fetch("https://api.line.me/v2/bot/message/push", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        to,
        messages: [{ type: "text", text: text.slice(0, 4500) }],
      }),
    });
    return res.ok;
  } catch (err) {
    console.error("pushLineMessage error:", err);
    return false;
  }
}

async function sendTelegramMessage(text: string): Promise<boolean> {
  const token = (process.env.TELEGRAM_BOT_TOKEN || "").trim();
  const chatId = (process.env.TELEGRAM_ADMIN_CHAT_ID || "").trim();
  if (!token || !chatId) return false;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: text.slice(0, 3900),
        disable_web_page_preview: true,
      }),
    });
    return res.ok;
  } catch (err) {
    console.error("sendTelegramMessage error:", err);
    return false;
  }
}

async function sendResendEmail(
  to: string,
  subject: string,
  text: string
): Promise<boolean> {
  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  if (!apiKey || !to) return false;
  const from = (
    process.env.NOTIFY_FROM_EMAIL || "SiamXO <notifications@siamxo.com>"
  ).trim();
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: subject.slice(0, 180),
        text: text.slice(0, 8000),
      }),
    });
    return res.ok;
  } catch (err) {
    console.error("sendResendEmail error:", err);
    return false;
  }
}

export async function notifyAdmins(payload: {
  title: string;
  body: string;
  linkPath?: string;
}): Promise<void> {
  try {
    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://siamxo.com").replace(
      /\/$/,
      ""
    );
    const fullLink = payload.linkPath ? `${siteUrl}${payload.linkPath}` : "";
    const message = [
      `[SiamXO Admin] ${payload.title}`,
      payload.body,
      fullLink ? `ตรวจสอบได้ที่: ${fullLink}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const tasks: Promise<unknown>[] = [];

    // 1. Telegram Bot
    tasks.push(sendTelegramMessage(message));

    // 2. LINE Messaging API to configured admin LINE user IDs
    const adminLineIds = (process.env.ADMIN_LINE_USER_IDS || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    for (const lineUid of adminLineIds) {
      tasks.push(pushLineMessage(lineUid, message));
    }

    // 3. Email via Resend
    const adminEmail = (process.env.ADMIN_NOTIFY_EMAIL || "").trim();
    if (adminEmail) {
      tasks.push(sendResendEmail(adminEmail, `[SiamXO] ${payload.title}`, message));
    }

    await Promise.allSettled(tasks);
  } catch (err) {
    console.error("notifyAdmins error:", err);
  }
}

export async function notifySeller(
  sellerId: string,
  payload: {
    title: string;
    body: string;
    linkPath?: string;
  }
): Promise<void> {
  try {
    const admin = createSupabaseAdminClient();
    if (!admin || !sellerId) return;

    const { data: profile } = await admin
      .from("profiles")
      .select("line_user_id, google_email, display_name")
      .eq("id", sellerId)
      .maybeSingle();

    if (!profile) return;

    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://siamxo.com").replace(
      /\/$/,
      ""
    );
    const fullLink = payload.linkPath ? `${siteUrl}${payload.linkPath}` : "";
    const message = [
      `[SiamXO] ${payload.title}`,
      payload.body,
      fullLink ? `รายละเอียด: ${fullLink}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const tasks: Promise<unknown>[] = [];

    if (profile.line_user_id) {
      tasks.push(pushLineMessage(String(profile.line_user_id), message));
    }
    if (profile.google_email) {
      tasks.push(
        sendResendEmail(
          String(profile.google_email),
          `[SiamXO] ${payload.title}`,
          message
        )
      );
    }

    await Promise.allSettled(tasks);
  } catch (err) {
    console.error("notifySeller error:", err);
  }
}
