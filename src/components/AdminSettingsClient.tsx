"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Save } from "lucide-react";

interface SiteSettingsState {
  announcementBar: {
    enabled: boolean;
    text: string;
    href: string;
    tone: "info" | "promo" | "warning";
  };
  launchPromo: {
    enabled: boolean;
    freeListingCap: number;
    endsLabelTh: string;
  };
  extraMonks: string[];
}

export function AdminSettingsClient() {
  const [settings, setSettings] = useState<SiteSettingsState | null>(null);
  const [monksText, setMonksText] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.settings) {
          setSettings(data.settings);
          setMonksText((data.settings.extraMonks ?? []).join("\n"));
        }
      })
      .catch(() => {});
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      const extraMonks = monksText
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          announcementBar: settings.announcementBar,
          launchPromo: settings.launchPromo,
          extraMonks,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "บันทึกไม่สำเร็จ");
        return;
      }
      setNotice("บันทึกการตั้งค่าระบบกลางเรียบร้อยแล้ว");
    } finally {
      setSaving(false);
    }
  }

  if (!settings) {
    return (
      <div className="card-float flex items-center justify-center py-12 gap-2 text-[#666662]">
        <Loader2 className="h-5 w-5 animate-spin" />
        <span>กำลังโหลดการตั้งค่า...</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-5">
      {notice ? (
        <div className="flex items-center gap-2 rounded-xl bg-sage-soft px-4 py-2.5 text-[13.5px] font-medium text-sage-dark">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      ) : null}
      {errorMsg ? (
        <div className="rounded-xl bg-red-50 px-4 py-2.5 text-[13.5px] font-medium text-red-700">
          {errorMsg}
        </div>
      ) : null}

      {/* Global Announcement Bar */}
      <section className="card-float p-5 sm:p-6 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[16px] font-bold text-ink">แถบประกาศข่าวสารด้านบนเว็บ</h2>
          <label className="inline-flex items-center gap-2 text-[13.5px] font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={settings.announcementBar.enabled}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  announcementBar: {
                    ...settings.announcementBar,
                    enabled: e.target.checked,
                  },
                })
              }
              className="h-4 w-4 accent-brand"
            />
            เปิดแสดงผล
          </label>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            type="text"
            value={settings.announcementBar.text}
            onChange={(e) =>
              setSettings({
                ...settings,
                announcementBar: { ...settings.announcementBar, text: e.target.value },
              })
            }
            placeholder="ข้อความประกาศ เช่น โปรเปิดตัว ลงฟรีสูงสุด 15 องค์!"
            className="sm:col-span-2 h-10 rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 text-[14px]"
          />
          <select
            value={settings.announcementBar.tone}
            onChange={(e) =>
              setSettings({
                ...settings,
                announcementBar: {
                  ...settings.announcementBar,
                  tone: e.target.value as "info" | "promo" | "warning",
                },
              })
            }
            className="h-10 rounded-xl border border-[#DCDCD6] bg-white px-3 text-[13.5px]"
          >
            <option value="info">โทนสีฟ้า (ข่าวทั่วไป)</option>
            <option value="promo">โทนสีส้มแบรนด์ (โปรโมชัน)</option>
            <option value="warning">โทนสีเหลือง (แจ้งเตือน)</option>
          </select>
        </div>
        <input
          type="text"
          value={settings.announcementBar.href}
          onChange={(e) =>
            setSettings({
              ...settings,
              announcementBar: { ...settings.announcementBar, href: e.target.value },
            })
          }
          placeholder="ลิงก์เมื่อกดแถบประกาศ (optional) เช่น /pricing"
          className="h-10 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 text-[13.5px]"
        />
      </section>

      {/* Launch Promo Toggle */}
      <section className="card-float p-5 sm:p-6 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[16px] font-bold text-ink">โปรเปิดตัว Free 15 องค์</h2>
          <label className="inline-flex items-center gap-2 text-[13.5px] font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={settings.launchPromo.enabled}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  launchPromo: { ...settings.launchPromo, enabled: e.target.checked },
                })
              }
              className="h-4 w-4 accent-brand"
            />
            เปิดใช้งานโปร
          </label>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[12.5px] font-semibold text-[#555550]">
              จำนวนองค์สูงสุดสำหรับแพ็กเกจ Free ช่วงโปร
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={settings.launchPromo.freeListingCap}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  launchPromo: {
                    ...settings.launchPromo,
                    freeListingCap: Number(e.target.value) || 15,
                  },
                })
              }
              className="h-10 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 text-[14px]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[12.5px] font-semibold text-[#555550]">
              ข้อความวันสิ้นสุดโปร
            </label>
            <input
              type="text"
              value={settings.launchPromo.endsLabelTh}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  launchPromo: {
                    ...settings.launchPromo,
                    endsLabelTh: e.target.value,
                  },
                })
              }
              className="h-10 w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 text-[14px]"
            />
          </div>
        </div>
      </section>

      {/* Extra Monks */}
      <section className="card-float p-5 sm:p-6 space-y-2.5">
        <h2 className="text-[16px] font-bold text-ink">
          รายชื่อพระเกจิเพิ่มเติม (1 ชื่อต่อ 1 บรรทัด)
        </h2>
        <textarea
          rows={5}
          value={monksText}
          onChange={(e) => setMonksText(e.target.value)}
          placeholder={"หลวงพ่อพัฒน์ วัดห้วยด้วน\nหลวงปู่ศิลา วัดพระธาตุหมื่นหิน"}
          className="w-full rounded-xl border border-[#DCDCD6] bg-[#F8F8F6] px-3 py-2 text-[14px]"
        />
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-7 text-[14.5px] font-bold text-white hover:bg-brand-dark cursor-pointer disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          บันทึกการตั้งค่าทั้งหมด
        </button>
      </div>
    </form>
  );
}
