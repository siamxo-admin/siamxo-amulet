"use client";

import { useEffect, useRef } from "react";

interface AdSlotProps {
  slotId?: string;
  label?: string;
  className?: string;
}

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export function AdSlot({
  slotId = process.env.NEXT_PUBLIC_ADSENSE_SCAN_SLOT,
  label = "ผู้สนับสนุน",
  className = "",
}: AdSlotProps) {
  const clientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;
  const pushedRef = useRef(false);

  useEffect(() => {
    if (!clientId || !slotId || pushedRef.current) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      pushedRef.current = true;
    } catch {
      // Ignore duplicate push or adblocker errors gracefully
    }
  }, [clientId, slotId]);

  // Live Google AdSense unit when approved & configured
  if (clientId && slotId) {
    return (
      <div className={`rounded-xl border border-[#E5E5E0] bg-white p-3 ${className}`}>
        <div className="mb-1.5 text-[11px] font-medium text-[#888882] tracking-wide">
          {label}
        </div>
        <ins
          className="adsbygoogle block"
          style={{ display: "block", minHeight: "100px" }}
          data-ad-client={clientId}
          data-ad-slot={slotId}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    );
  }

  // Clean sponsor / AdSense preview placeholder (before approval)
  return (
    <div
      className={`rounded-xl border border-dashed border-[#D8D8D2] bg-[#FAFAFA] px-5 py-4 text-center ${className}`}
    >
      <div className="text-[11px] font-medium text-[#888882] uppercase tracking-wider">
        พื้นที่โฆษณา / {label} (Ad Slot)
      </div>
      <p className="mt-1 text-[13.5px] font-medium text-[#4B4B47]">
        สำหรับร้านเลี่ยมกรอบทอง · บัตรรับรองพระแท้ · งานประกวดพระเครื่อง
      </p>
      <p className="mt-0.5 text-[12px] text-[#787872]">
        แสดง Google AdSense อัตโนมัติเมื่อใส่ <code>NEXT_PUBLIC_ADSENSE_CLIENT_ID</code> หรือ{" "}
        <a
          href="mailto:siamxo.admin@gmail.com?subject=สนใจลงโฆษณาบน%20SiamXO"
          className="underline hover:text-[#141413]"
        >
          ติดต่อลงสปอนเซอร์ตรง
        </a>
      </p>
    </div>
  );
}
