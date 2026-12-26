"use client";

import { useEffect, useState } from "react";
import { Check, Type, X } from "lucide-react";

interface FontOption {
  id: string;
  label: string;
  desc: string;
  previewFont: string;
}

const FONT_OPTIONS: FontOption[] = [
  {
    id: "trirong",
    label: "Trirong (ทั้งหมด)",
    desc: "มีเชิง ขลัง หรู แกลเลอรี",
    previewFont: "var(--font-trirong)",
  },
  {
    id: "trirong-noto",
    label: "Trirong + Noto (ลูกผสม)",
    desc: "หัวข้อขลัง + เนื้อหา/ราคาอ่านไว",
    previewFont: "var(--font-trirong)",
  },
  {
    id: "noto",
    label: "Noto Sans Thai",
    desc: "คลีน มาตรฐานตลาดยุคใหม่",
    previewFont: "var(--font-noto-thai)",
  },
  {
    id: "ibm",
    label: "IBM Plex Sans Thai",
    desc: "คม เฉียบ ฟีล Tech/Fintech",
    previewFont: "var(--font-ibm-plex-thai)",
  },
  {
    id: "anuphan",
    label: "Anuphan",
    desc: "ทันสมัย โปร่ง มินิมอล",
    previewFont: "var(--font-anuphan)",
  },
  {
    id: "prompt",
    label: "Prompt",
    desc: "เรขาคณิต เด่น ทันสมัย",
    previewFont: "var(--font-prompt)",
  },
];

const STORAGE_KEY = "siamxo-temp-font";

export function TempFontSwitcher() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("trirong");

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && FONT_OPTIONS.some((o) => o.id === saved)) {
      setActive(saved);
      document.documentElement.dataset.fontPreset = saved;
    } else {
      document.documentElement.dataset.fontPreset = "trirong";
    }
  }, []);

  function selectPreset(id: string) {
    setActive(id);
    document.documentElement.dataset.fontPreset = id;
    window.localStorage.setItem(STORAGE_KEY, id);
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2">
      {open ? (
        <div
          className="w-72 rounded-2xl border border-slate-200 bg-white/95 p-3.5 shadow-xl shadow-slate-900/15 backdrop-blur-md"
          style={{ fontFamily: "var(--font-noto-thai), ui-sans-serif, system-ui, sans-serif" }}
        >
          <div className="mb-2.5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-[#0F172A]">
                เลือกฟอนต์ชั่วคราว (Preview)
              </p>
              <p className="text-[10px] text-slate-500">
                เปลี่ยนทันทีทั้งเว็บ • เสร็จแล้วลบปุ่มนี้ได้
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="ปิดหน้าต่างเลือกฟอนต์"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-1.5">
            {FONT_OPTIONS.map((option) => {
              const isSelected = option.id === active;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => selectPreset(option.id)}
                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition cursor-pointer ${
                    isSelected
                      ? "border-[#D4472C] bg-[#D4472C]/5 text-[#0F172A]"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 text-slate-700"
                  }`}
                >
                  <div className="min-w-0">
                    <div
                      className="text-sm font-semibold leading-tight"
                      style={{ fontFamily: `${option.previewFont}, sans-serif` }}
                    >
                      {option.label}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {option.desc}
                    </div>
                  </div>
                  {isSelected ? (
                    <span className="ml-2 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#D4472C] text-white">
                      <Check className="h-3 w-3" />
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-[#0F172A] px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-slate-900/25 hover:bg-slate-800 transition cursor-pointer"
        style={{ fontFamily: "var(--font-noto-thai), ui-sans-serif, system-ui, sans-serif" }}
      >
        <Type className="h-4 w-4 text-[#FF7D59]" />
        <span>Aa เลือกฟอนต์</span>
      </button>
    </div>
  );
}
