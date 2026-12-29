/**
 * Automatic Thai bank transfer slip verification helper (SlipOK / EasySlip).
 *
 * Set EITHER:
 * - SlipOK:  SLIPOK_BRANCH_ID + SLIPOK_API_KEY
 * - EasySlip: EASYSLIP_API_KEY
 *
 * When neither provider is configured, returns `{ configured: false, verified: false }`
 * so payment flows gracefully stay in manual Admin slip-review mode.
 */

export interface SlipVerifyResult {
  configured: boolean;
  provider?: "slipok" | "easyslip";
  verified: boolean;
  amountThb?: number;
  transRef?: string;
  senderName?: string;
  senderAccount?: string;
  receiverName?: string;
  reason?: string;
}

export function isSlipAutoVerifyConfigured(): boolean {
  const slipOk = Boolean(
    (process.env.SLIPOK_BRANCH_ID || "").trim() &&
      (process.env.SLIPOK_API_KEY || "").trim()
  );
  const easySlip = Boolean((process.env.EASYSLIP_API_KEY || "").trim());
  return slipOk || easySlip;
}

export async function verifyBankSlipAuto(params: {
  file: Blob;
  fileName?: string;
  expectedAmountThb?: number;
  skipAmountCheck?: boolean;
}): Promise<SlipVerifyResult> {
  const skipAmount =
    Boolean(params.skipAmountCheck) || params.expectedAmountThb == null;
  const expected = skipAmount ? 0 : Number(params.expectedAmountThb);

  // Provider 1: SlipOK
  const branchId = (process.env.SLIPOK_BRANCH_ID || "").trim();
  const slipOkKey = (process.env.SLIPOK_API_KEY || "").trim();
  if (branchId && slipOkKey) {
    try {
      const fd = new FormData();
      fd.append("files", params.file, params.fileName || "slip.jpg");
      fd.append("log", "true");
      if (!skipAmount && expected > 0) {
        fd.append("amount", String(expected));
      }

      const res = await fetch(
        `https://api.slipok.com/api/line/apikey/${encodeURIComponent(branchId)}`,
        {
          method: "POST",
          headers: { "x-authorization": slipOkKey },
          body: fd,
        }
      );
      const json = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        message?: string;
        data?: {
          success?: boolean;
          amount?: number;
          transRef?: string;
          sender?: { displayName?: string; account?: { value?: string } };
          receiver?: { displayName?: string };
        };
      };

      const d = json.data;
      const amount = Number(d?.amount ?? 0);
      const transRef = d?.transRef ? String(d.transRef) : undefined;
      const amountMatches = skipAmount || Math.abs(amount - expected) <= 0.01;

      if (res.ok && json.success && d?.success !== false && amountMatches && transRef) {
        return {
          configured: true,
          provider: "slipok",
          verified: true,
          amountThb: amount || undefined,
          transRef,
          senderName: d?.sender?.displayName,
          senderAccount: d?.sender?.account?.value,
          receiverName: d?.receiver?.displayName,
        };
      }

      return {
        configured: true,
        provider: "slipok",
        verified: false,
        amountThb: amount || undefined,
        transRef,
        reason: json.message || (amountMatches ? "ตรวจสอบสลิปอัตโนมัติไม่ผ่าน" : `ยอดเงินไม่ตรง (พบ ${amount} บาท)`),
      };
    } catch (err) {
      return {
        configured: true,
        provider: "slipok",
        verified: false,
        reason: err instanceof Error ? err.message : "เชื่อมต่อ SlipOK ไม่สำเร็จ",
      };
    }
  }

  // Provider 2: EasySlip
  const easySlipKey = (process.env.EASYSLIP_API_KEY || "").trim();
  if (easySlipKey) {
    try {
      const fd = new FormData();
      fd.append("file", params.file, params.fileName || "slip.jpg");

      const res = await fetch("https://developer.easyslip.com/api/v1/verify", {
        method: "POST",
        headers: { Authorization: `Bearer ${easySlipKey}` },
        body: fd,
      });
      const json = (await res.json().catch(() => ({}))) as {
        status?: number;
        message?: string;
        data?: {
          transRef?: string;
          amount?: { amount?: number };
          sender?: {
            account?: {
              name?: { th?: string; en?: string };
              bank?: { account?: string };
            };
          };
          receiver?: { account?: { name?: { th?: string; en?: string } } };
        };
      };

      const d = json.data;
      const amount = Number(d?.amount?.amount ?? 0);
      const transRef = d?.transRef ? String(d.transRef) : undefined;
      const amountMatches = skipAmount || Math.abs(amount - expected) <= 0.01;

      if (res.ok && json.status === 200 && amountMatches && transRef) {
        return {
          configured: true,
          provider: "easyslip",
          verified: true,
          amountThb: amount || undefined,
          transRef,
          senderName: d?.sender?.account?.name?.th || d?.sender?.account?.name?.en,
          senderAccount: d?.sender?.account?.bank?.account,
          receiverName:
            d?.receiver?.account?.name?.th || d?.receiver?.account?.name?.en,
        };
      }

      return {
        configured: true,
        provider: "easyslip",
        verified: false,
        amountThb: amount || undefined,
        transRef,
        reason: json.message || (amountMatches ? "ตรวจสอบสลิปอัตโนมัติไม่ผ่าน" : `ยอดเงินไม่ตรง (พบ ${amount} บาท)`),
      };
    } catch (err) {
      return {
        configured: true,
        provider: "easyslip",
        verified: false,
        reason: err instanceof Error ? err.message : "เชื่อมต่อ EasySlip ไม่สำเร็จ",
      };
    }
  }

  return { configured: false, verified: false };
}
