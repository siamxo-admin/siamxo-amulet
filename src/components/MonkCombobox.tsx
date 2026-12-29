"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, X } from "lucide-react";

const SUGGESTED_MONKS = [
  "หลวงปู่ทวด",
  "หลวงพ่อคูณ",
  "หลวงพ่อเงิน",
  "หลวงปู่โต๊ะ",
  "หลวงพ่อกวย",
  "หลวงปู่หมุน",
  "หลวงพ่อรวย",
  "หลวงปู่ศิลา",
  "หลวงปู่ทิม (วัดละหารไร่)",
  "หลวงพ่อเดิม",
  "หลวงพ่อปาน (วัดบางนมโค)",
  "หลวงพ่อโสธร",
  "หลวงปู่ศุข (วัดปากคลองมะขามเฒ่า)",
  "หลวงพ่อเปิ่น",
  "หลวงพ่อแดง (วัดเขาบันไดอิฐ)",
  "หลวงพ่อสุด (วัดกาหลง)",
  "หลวงปู่เอี่ยม",
  "หลวงพ่อพัฒน์",
  "หลวงปู่อิ่ม",
  "หลวงปู่หลิว",
  "หลวงปู่ฝั้น",
  "หลวงปู่หงษ์",
  "พ่อท่านคล้าย",
  "ครูบาศรีวิชัย",
  "เจ้าคุณนรฯ",
  "สมเด็จโต (วัดระฆัง)",
  "พระพิฆเนศ",
  "ท้าวเวสสุวรรณ",
  "พญาครุฑ",
];

interface MonkComboboxProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function MonkCombobox({
  value,
  onChange,
  placeholder = "เลือกหรือพิมพ์ชื่อพระเกจิ / สายตรง...",
  className = "",
}: MonkComboboxProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const filtered = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return SUGGESTED_MONKS;
    return SUGGESTED_MONKS.filter((m) => m.toLowerCase().includes(q));
  }, [value]);

  function handleSelect(next: string) {
    onChange(next);
    setOpen(false);
  }

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="relative flex items-center">
        <input
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          value={value}
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setOpen(false);
            } else if (e.key === "Enter" && open && filtered.length === 1) {
              e.preventDefault();
              handleSelect(filtered[0]);
            }
          }}
          className="h-11 md:h-10 w-full rounded-xl bg-[#F5F5F3] pl-3.5 pr-16 text-[16px] md:text-[14px] text-ink placeholder:text-[#888882] focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
        />
        <div className="absolute right-1.5 flex items-center">
          {value ? (
            <button
              type="button"
              tabIndex={-1}
              aria-label="ล้างชื่อพระเกจิ"
              onClick={() => {
                onChange("");
                setOpen(true);
              }}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#888882] hover:bg-black/[0.06] hover:text-ink cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
          <button
            type="button"
            tabIndex={-1}
            aria-label="เปิดรายการพระเกจิ"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#666662] hover:bg-black/[0.06] cursor-pointer"
          >
            <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
          </button>
        </div>
      </div>

      {open ? (
        <ul
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-1.5 max-h-60 overflow-y-auto rounded-xl bg-white p-1 shadow-[0_12px_32px_rgba(23,23,21,0.12)] ring-1 ring-black/[0.06]"
        >
          {filtered.length > 0 ? (
            filtered.map((m) => (
              <li key={m} role="option" aria-selected={value === m}>
                <button
                  type="button"
                  onClick={() => handleSelect(m)}
                  className={`w-full rounded-lg px-3 py-2 text-left text-[13.5px] transition cursor-pointer ${
                    value === m
                      ? "bg-cerulean-soft font-semibold text-cerulean"
                      : "text-ink hover:bg-[#F5F5F3]"
                  }`}
                >
                  {m}
                </button>
              </li>
            ))
          ) : (
            <li className="px-3 py-2.5 text-[12.5px] text-[#666662]">
              ใช้ชื่อที่พิมพ์เอง: <strong className="text-ink">&ldquo;{value.trim()}&rdquo;</strong>
            </li>
          )}
        </ul>
      ) : null}
    </div>
  );
}
