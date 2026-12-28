/**
 * Zero-dependency Thailand PromptPay EMVCo QR Payload Generator (BOT Standard).
 * Generates a scannable payload with exact THB amount pre-filled for any Thai banking app.
 */

function tlv(id: string, value: string): string {
  const len = String(value.length).padStart(2, "0");
  return `${id}${len}${value}`;
}

function crc16CcittFalse(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function sanitizePromptPayTarget(raw: string): { subTag: string; formatted: string } | null {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;

  // Thai mobile number (10 digits starting with 0, e.g. 0812345678 -> 0066812345678)
  if (digits.length === 10 && digits.startsWith("0")) {
    return { subTag: "01", formatted: `0066${digits.slice(1)}` };
  }
  // Already E.164 mobile without leading 00 (e.g. 66812345678 -> 0066812345678)
  if (digits.length === 11 && digits.startsWith("66")) {
    return { subTag: "01", formatted: `00${digits}` };
  }
  // Thai National ID / Tax ID (13 digits)
  if (digits.length === 13) {
    return { subTag: "02", formatted: digits };
  }
  // e-Wallet ID (15 digits)
  if (digits.length === 15) {
    return { subTag: "03", formatted: digits };
  }
  return null;
}

export function buildPromptPayPayload(
  promptPayId: string,
  amountThb?: number
): string | null {
  const target = sanitizePromptPayTarget(promptPayId);
  if (!target) return null;

  const hasAmount =
    typeof amountThb === "number" && Number.isFinite(amountThb) && amountThb > 0;

  // Merchant Account Information (Tag 29) — PromptPay AID A000000677010111
  const merchantInfo =
    tlv("00", "A000000677010111") + tlv(target.subTag, target.formatted);

  const parts = [
    tlv("00", "01"), // Payload Format Indicator
    tlv("01", hasAmount ? "12" : "11"), // 12 = Dynamic (fixed amount), 11 = Static
    tlv("29", merchantInfo),
    tlv("53", "764"), // Currency: THB (ISO 4217)
  ];

  if (hasAmount) {
    parts.push(tlv("54", amountThb.toFixed(2)));
  }

  parts.push(tlv("58", "TH")); // Country Code

  const bodyWithCrcPrefix = `${parts.join("")}6304`;
  const crc = crc16CcittFalse(bodyWithCrcPrefix);
  return `${bodyWithCrcPrefix}${crc}`;
}

export function formatPromptPayDisplay(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  if (digits.length === 13) {
    return `${digits.slice(0, 1)}-${digits.slice(1, 5)}-${digits.slice(5, 10)}-${digits.slice(10, 12)}-${digits.slice(12)}`;
  }
  return raw.trim();
}
