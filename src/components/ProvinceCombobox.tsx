"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, X } from "lucide-react";
import { THAILAND_PROVINCES } from "@/data/thailand-provinces";

interface ProvinceComboboxProps {
  value: string;
  onChange: (value: string) => void;
  provinces?: string[];
  placeholder?: string;
  allowEmpty?: boolean;
  emptyLabel?: string;
  className?: string;
}

export function ProvinceCombobox({
  value,
  onChange,
  provinces = THAILAND_PROVINCES,
  placeholder = "พิมพ์ค้นหาจังหวัด...",
  allowEmpty = false,
  emptyLabel = "ทุกจังหวัด",
  className = "",
}: ProvinceComboboxProps) {
  const [open, setOpen] = useState(false);
  const [inputText, setInputText] = useState(value);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setInputText(value);
  }, [value]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        // Restore committed value if user typed a partial string without picking
        setInputText(value);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [value]);

  const filtered = useMemo(() => {
    const q = inputText.trim().toLowerCase();
    if (!q || (open && q === value.toLowerCase())) return provinces;
    return provinces.filter((p) => p.toLowerCase().includes(q));
  }, [inputText, provinces, open, value]);

  function handleSelect(next: string) {
    onChange(next);
    setInputText(next);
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
          value={inputText}
          placeholder={allowEmpty ? emptyLabel : placeholder}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setInputText(e.target.value);
            setOpen(true);
            if (allowEmpty && e.target.value.trim() === "") {
              onChange("");
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setOpen(false);
              setInputText(value);
            } else if (e.key === "Enter" && open) {
              if (filtered.length > 0) {
                e.preventDefault();
                handleSelect(filtered[0]);
              }
            }
          }}
          className="h-11 md:h-10 w-full rounded-xl bg-[#F5F5F3] pl-3.5 pr-16 text-[16px] md:text-[14px] text-ink placeholder:text-[#888882] focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
        />
        <div className="absolute right-1.5 flex items-center">
          {inputText ? (
            <button
              type="button"
              tabIndex={-1}
              aria-label="ล้างจังหวัด"
              onClick={() => {
                setInputText("");
                if (allowEmpty) onChange("");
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
            aria-label="เปิดรายการจังหวัด"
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
          {allowEmpty ? (
            <li role="option" aria-selected={value === ""}>
              <button
                type="button"
                onClick={() => handleSelect("")}
                className={`w-full rounded-lg px-3 py-2 text-left text-[13.5px] transition cursor-pointer ${
                  value === ""
                    ? "bg-cerulean-soft font-semibold text-cerulean"
                    : "text-[#555550] hover:bg-[#F5F5F3]"
                }`}
              >
                {emptyLabel}
              </button>
            </li>
          ) : null}
          {filtered.length > 0 ? (
            filtered.map((p) => (
              <li key={p} role="option" aria-selected={value === p}>
                <button
                  type="button"
                  onClick={() => handleSelect(p)}
                  className={`w-full rounded-lg px-3 py-2 text-left text-[13.5px] transition cursor-pointer ${
                    value === p
                      ? "bg-cerulean-soft font-semibold text-cerulean"
                      : "text-ink hover:bg-[#F5F5F3]"
                  }`}
                >
                  {p}
                </button>
              </li>
            ))
          ) : (
            <li className="px-3 py-3 text-center text-[13px] text-[#888882]">
              ไม่พบจังหวัดที่ตรงกับ &ldquo;{inputText}&rdquo;
            </li>
          )}
        </ul>
      ) : null}
    </div>
  );
}
