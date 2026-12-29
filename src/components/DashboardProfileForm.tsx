"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  Check,
  CheckCircle2,
  Crown,
  ImagePlus,
  Loader2,
  Lock,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  Trash2,
  Truck,
} from "lucide-react";
import { ProvinceCombobox } from "@/components/ProvinceCombobox";
import { optimizeProfileMedia } from "@/lib/image-optimize";
import { ProfileMediaCropModal } from "@/components/ProfileMediaCropModal";
import { ProfileImageLightbox } from "@/components/ProfileImageLightbox";
import type { SellerProfilePayload } from "@/app/api/profile/route";
import type { PlanLimits } from "@/lib/plans";

const PRESET_GUARANTEES = [
  "รับประกันแท้ตลอดชีพ",
  "รับประกันแท้ 30 วัน",
  "พิจารณาตามรูป",
];

const CONTACT_STORAGE_KEY = "siamxo-seller-contact-v1";

interface DashboardProfileFormProps {
  initialProfile: SellerProfilePayload;
  planLimits: PlanLimits;
  returnTo?: string | null;
}

export function DashboardProfileForm({
  initialProfile,
  planLimits,
  returnTo = null,
}: DashboardProfileFormProps) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(initialProfile.displayName);
  const [bio, setBio] = useState(initialProfile.bio || "");
  const [phonePublic, setPhonePublic] = useState(initialProfile.phonePublic);
  const [lineIdPublic, setLineIdPublic] = useState(initialProfile.lineIdPublic);
  const [province, setProvince] = useState(initialProfile.province || "กรุงเทพมหานคร");
  const [googleMapsUrl, setGoogleMapsUrl] = useState(initialProfile.googleMapsUrl || "");
  const [senderName, setSenderName] = useState(initialProfile.senderName);
  const [senderAddress, setSenderAddress] = useState(initialProfile.senderAddress);

  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialProfile.avatarUrl);
  const [coverUrl, setCoverUrl] = useState<string | null>(initialProfile.coverUrl);
  const [uploadingMedia, setUploadingMedia] = useState<"avatar" | "cover" | null>(null);
  const [cropDraft, setCropDraft] = useState<{ kind: "avatar" | "cover"; file: File } | null>(
    null
  );
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);

  const isPreset = PRESET_GUARANTEES.includes(initialProfile.defaultGuarantee);
  const [guaranteeSelect, setGuaranteeSelect] = useState(
    isPreset ? initialProfile.defaultGuarantee : "อื่นๆ"
  );
  const [guaranteeCustom, setGuaranteeCustom] = useState(
    isPreset ? "" : initialProfile.defaultGuarantee
  );

  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Hydrate any locally saved sender/guarantee values if DB migration wasn't run yet
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CONTACT_STORAGE_KEY);
      if (!raw) return;
      const local = JSON.parse(raw) as {
        phone?: string;
        lineId?: string;
        province?: string;
        senderName?: string;
        senderAddress?: string;
        defaultGuarantee?: string;
      };
      if (!phonePublic && local.phone) setPhonePublic(local.phone);
      if (!lineIdPublic && local.lineId) setLineIdPublic(local.lineId);
      if (!senderAddress && local.senderAddress) setSenderAddress(local.senderAddress);
      if (!senderName && local.senderName) setSenderName(local.senderName);
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openCropModal(kind: "avatar" | "cover", file: File | null) {
    if (!file) return;
    setMediaNotice(null);
    setMediaError(null);
    setCropDraft({ kind, file });
  }

  async function handleUploadMedia(
    kind: "avatar" | "cover",
    file: File | null,
    alreadyCropped = false
  ) {
    if (!file) return;
    setCropDraft(null);
    setUploadingMedia(kind);
    setMediaNotice(null);
    setMediaError(null);
    try {
      const optimized = alreadyCropped ? file : await optimizeProfileMedia(file, kind);
      const fd = new FormData();
      fd.append("kind", kind);
      fd.append("file", optimized);

      const res = await fetch("/api/profile/media", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setMediaError(data.error || "อัปโหลดรูปไม่สำเร็จ");
        return;
      }

      if (kind === "avatar") {
        setAvatarUrl(data.url);
        setMediaNotice("อัปเดตรูปโปรไฟล์ร้านเรียบร้อยแล้ว — ใช้รูปนี้เป็นหลักไม่ว่าจะเข้าด้วย LINE หรือ Google");
      } else {
        setCoverUrl(data.url);
        setMediaNotice("อัปเดตรูปปกหน้าร้านเรียบร้อยแล้ว");
      }
      router.refresh();
    } catch {
      setMediaError("อัปโหลดรูปไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setUploadingMedia(null);
    }
  }

  async function handleRemoveMedia(kind: "avatar" | "cover") {
    setUploadingMedia(kind);
    setMediaNotice(null);
    setMediaError(null);
    try {
      const res = await fetch("/api/profile/media", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMediaError(data.error || "ลบรูปไม่สำเร็จ");
        return;
      }
      if (kind === "avatar") {
        setAvatarUrl(null);
        setMediaNotice("ลบรูปโปรไฟล์แล้ว");
      } else {
        setCoverUrl(null);
        setMediaNotice("ลบรูปปกหน้าร้านแล้ว");
      }
      router.refresh();
    } catch {
      setMediaError("เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่");
    } finally {
      setUploadingMedia(null);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setJustSaved(false);
    setSavedMsg(null);
    setErrorMsg(null);
    const startTime = Date.now();

    const resolvedGuarantee =
      guaranteeSelect === "อื่นๆ"
        ? guaranteeCustom.trim() || "พิจารณาตามรูป"
        : guaranteeSelect;

    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          bio,
          phonePublic,
          lineIdPublic,
          province,
          googleMapsUrl: planLimits.canUseGoogleMaps ? googleMapsUrl : "",
          senderName,
          senderAddress,
          defaultGuarantee: resolvedGuarantee,
        }),
      });
      const data = await res.json();

      // Smooth minimum duration (~700ms) so the user visibly feels the save action
      const elapsed = Date.now() - startTime;
      if (elapsed < 700) {
        await new Promise((r) => setTimeout(r, 700 - elapsed));
      }

      if (!res.ok) {
        setErrorMsg(data.error || "บันทึกข้อมูลไม่สำเร็จ");
        return;
      }

      // Sync to localStorage so /sell pre-fills instantaneously too
      try {
        window.localStorage.setItem(
          CONTACT_STORAGE_KEY,
          JSON.stringify({
            phone: phonePublic,
            lineId: lineIdPublic,
            province,
            senderName,
            senderAddress,
            defaultGuarantee: resolvedGuarantee,
          })
        );
      } catch {
        // ignore
      }

      setJustSaved(true);
      if (returnTo && phonePublic.trim()) {
        setSavedMsg("บันทึกช่องทางติดต่อแล้ว กำลังพาคุณกลับไปลงประกาศ...");
        router.refresh();
        setTimeout(() => router.push(returnTo), 600);
        return;
      }
      setSavedMsg(
        "บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว — ระบบจะช่วยกรอกให้อัตโนมัติทุกครั้งที่ลงประกาศ"
      );
      router.refresh();
      setTimeout(() => setJustSaved(false), 3500);
    } catch {
      setErrorMsg("เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3.5 sm:space-y-5">
      {/* Storefront Appearance: Avatar + Cover Banner */}
      <section className="card-float overflow-hidden">
        {/* Live Cover Preview */}
        <div className="relative z-0 h-36 sm:h-48 w-full bg-gradient-to-r from-[#DCE6EC] via-[#EAECE8] to-[#F3EBE5]">
          {coverUrl ? (
            <ProfileImageLightbox
              src={coverUrl}
              alt="รูปปกหน้าร้าน"
              caption={`รูปปกร้าน · ${displayName}`}
              kind="cover"
              imgClassName="h-full w-full object-cover"
              hintPosition="bottom-right"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center px-4 text-center">
              <span className="text-[12.5px] sm:text-[13px] font-medium text-[#666662]">
                รูปปกหน้าร้าน (แนะนำแนวนอน 3:1 · เช่น 1440×480)
              </span>
            </div>
          )}

          {/* Cover Actions */}
          <div className="absolute right-2.5 top-2.5 sm:right-3 sm:top-3 flex items-center gap-1.5 sm:gap-2">
            {planLimits.coverIsEarlyAccess ? (
              <span className="hidden sm:inline-block rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
                สิทธิ์เปิดให้ลองใช้ช่วงเปิดตัว
              </span>
            ) : null}

            {planLimits.canUploadCover ? (
              <>
                <label className="inline-flex h-8 sm:h-9 items-center gap-1.5 rounded-full bg-white/95 px-3 sm:px-3.5 text-[12px] sm:text-[12.5px] font-semibold text-ink shadow-md hover:bg-white active:scale-95 transition cursor-pointer">
                  {uploadingMedia === "cover" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-cerulean" />
                  ) : (
                    <ImagePlus className="h-3.5 w-3.5 text-cerulean" />
                  )}
                  <span>{coverUrl ? "เปลี่ยนรูปปก" : "อัปโหลดรูปปก"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    disabled={uploadingMedia !== null}
                    onChange={(e) => {
                      const f = e.target.files?.[0] ?? null;
                      e.target.value = "";
                      openCropModal("cover", f);
                    }}
                  />
                </label>
                {coverUrl ? (
                  <button
                    type="button"
                    disabled={uploadingMedia !== null}
                    onClick={() => void handleRemoveMedia("cover")}
                    aria-label="ลบรูปปก"
                    className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-white/95 text-[#555550] shadow-md hover:bg-red-50 hover:text-red-600 active:scale-95 transition cursor-pointer disabled:opacity-60"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </>
            ) : (
              <span className="rounded-full bg-ink/80 px-3 py-1 text-[11.5px] font-semibold text-white">
                Pro Shop เท่านั้น
              </span>
            )}
          </div>
        </div>

        {/* Avatar Overlay Bar */}
        <div className="relative z-10 px-4 pt-3 pb-4 sm:px-7 sm:pt-4 sm:pb-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
            <div className="flex items-end sm:items-start gap-3 sm:gap-4 min-w-0">
              <div className="relative z-10 -mt-14 sm:-mt-16 h-24 w-24 sm:h-24 sm:w-24 shrink-0 overflow-hidden rounded-2xl bg-brand ring-4 ring-white shadow-md flex items-center justify-center text-3xl font-bold text-white">
                {avatarUrl ? (
                  <ProfileImageLightbox
                    src={avatarUrl}
                    alt={displayName}
                    caption={`รูปโปรไฟล์ · ${displayName}`}
                    kind="avatar"
                    imgClassName="h-full w-full object-cover object-top"
                  />
                ) : (
                  displayName.slice(0, 1)
                )}
              </div>
              <div className="min-w-0 pb-0.5 sm:pb-0">
                <div className="text-[16px] sm:text-[17px] font-bold text-ink truncate">
                  {displayName}
                </div>
                <p className="hidden sm:block text-[12.5px] text-[#666662]">
                  รูปโปรไฟล์ที่อัปโหลดเองจะถูกยึดเป็นหลักทุกช่องทาง (LINE และ Google)
                </p>
                <p className="sm:hidden text-[11.5px] text-[#666662] leading-snug">
                  รูปหลักใช้ร่วมกับ LINE &amp; Google
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <label className="inline-flex h-10 sm:h-9 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-full bg-[#F5F5F3] px-4 text-[13px] font-semibold text-ink hover:bg-cerulean-soft hover:text-cerulean active:scale-[0.99] transition cursor-pointer">
                {uploadingMedia === "avatar" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Camera className="h-3.5 w-3.5" />
                )}
                <span>เปลี่ยนรูปโปรไฟล์</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  disabled={uploadingMedia !== null}
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    e.target.value = "";
                    openCropModal("avatar", f);
                  }}
                />
              </label>
              {avatarUrl ? (
                <button
                  type="button"
                  disabled={uploadingMedia !== null}
                  onClick={() => void handleRemoveMedia("avatar")}
                  className="inline-flex h-10 sm:h-9 shrink-0 items-center justify-center gap-1 rounded-full bg-white px-4 sm:px-3 text-[13px] sm:text-[12.5px] font-medium text-[#666662] ring-1 ring-black/[0.08] hover:bg-red-50 hover:text-red-600 active:scale-[0.99] transition cursor-pointer disabled:opacity-60"
                >
                  ลบรูป
                </button>
              ) : null}
            </div>
          </div>

          {mediaNotice ? (
            <div className="mt-3.5 sm:mt-4 flex items-start sm:items-center gap-2 rounded-xl bg-sage-soft px-3.5 py-2.5 text-[12.5px] sm:text-[13px] font-medium text-sage-dark leading-snug">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 sm:mt-0" />
              <span>{mediaNotice}</span>
            </div>
          ) : null}
          {mediaError ? (
            <div className="mt-3.5 sm:mt-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-[12.5px] sm:text-[13px] font-medium text-red-700 leading-snug">
              {mediaError}
            </div>
          ) : null}
        </div>
      </section>

      {/* Main Profile & Seller Defaults Form */}
      <form onSubmit={handleSave} className="card-float p-4 sm:p-7 space-y-5 sm:space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-black/[0.06] pb-3.5 sm:pb-4">
          <div>
            <h2 className="text-[16.5px] sm:text-[18px] font-bold text-ink">
              ข้อมูลผู้ขายและการตั้งค่าเริ่มต้น
            </h2>
            <p className="mt-0.5 text-[12.5px] sm:text-[13.5px] text-[#555550] leading-snug">
              กรอกครั้งเดียว ระบบจะดึงไปเติมให้อัตโนมัติเวลาลงประกาศและใช้สร้างใบจ่าหน้าซองพัสดุ
            </p>
          </div>
        </div>

        {/* Section 1: Public Contact & Storefront Bio */}
        <div className="space-y-3.5">
          <div className="flex items-start gap-2 text-[14px] font-bold text-ink leading-snug">
            <Phone className="h-4 w-4 text-cerulean shrink-0 mt-0.5" />
            <span>
              1. ข้อมูลร้านค้าและช่องทางติดต่อ{" "}
              <span className="block sm:inline text-[12px] sm:text-[14px] font-normal sm:font-bold text-[#666662] sm:text-ink">
                (แสดงให้ผู้สนใจซื้อติดต่อคุณโดยตรง)
              </span>
            </span>
          </div>
          <div className="grid gap-3.5 sm:gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">
                ชื่อร้าน / ชื่อที่แสดง *
              </label>
              <input
                required
                minLength={2}
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="เช่น ร้านพระสวย"
                className="h-11 sm:h-10 w-full rounded-xl bg-[#F5F5F3] px-3.5 text-[16px] sm:text-[14px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
              />
              <p className="mt-1 text-[11.5px] text-[#787872]">ต้องไม่ซ้ำกับร้านอื่น</p>
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">
                เบอร์โทรศัพท์
              </label>
              <input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phonePublic}
                onChange={(e) => setPhonePublic(e.target.value)}
                placeholder="08xxxxxxxx"
                className="h-11 sm:h-10 w-full rounded-xl bg-[#F5F5F3] px-3.5 text-[16px] sm:text-[14px] text-ink tabular-nums focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">
                LINE ID (สำหรับให้ลูกค้าแอด)
              </label>
              <input
                type="text"
                autoCapitalize="none"
                autoCorrect="off"
                value={lineIdPublic}
                onChange={(e) => setLineIdPublic(e.target.value)}
                placeholder="เช่น @shopname"
                className="h-11 sm:h-10 w-full rounded-xl bg-[#F5F5F3] px-3.5 text-[16px] sm:text-[14px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 flex items-center gap-1 text-[13px] font-semibold text-[#3B3B37]">
                <MapPin className="h-3.5 w-3.5 text-[#787872]" />
                จังหวัด
              </label>
              <ProvinceCombobox value={province} onChange={setProvince} />
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label className="text-[13px] font-semibold text-[#3B3B37]">
                แนะนำร้าน / Bio ร้าน (แสดงบนหน้าร้านของคุณ)
              </label>
              <span className="text-[11.5px] text-[#787872] tabular-nums shrink-0">
                {bio.length}/300
              </span>
            </div>
            <textarea
              rows={3}
              maxLength={300}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder={"เช่น รับประกันพระแท้ตามมาตรฐานสากล\nจัดส่งไวแพ็กกันกระแทกอย่างดี นัดรับได้ในพื้นที่"}
              className="w-full rounded-xl bg-[#F5F5F3] px-3.5 py-2.5 text-[16px] sm:text-[14px] text-ink leading-relaxed focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
            />
          </div>

          {/* Google Maps Storefront Pin (Pro / Premium / Admin) */}
          <div className="space-y-1.5 pt-1">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2">
              <label className="flex items-start sm:items-center gap-1.5 text-[13px] font-semibold text-[#3B3B37] leading-snug">
                <MapPin className="h-3.5 w-3.5 text-brand shrink-0 mt-0.5 sm:mt-0" />
                <span>ลิงก์ตำแหน่งร้านบน Google Maps (แสดงแผนที่บนหน้าร้าน)</span>
              </label>
              {!planLimits.canUseGoogleMaps ? (
                <Link
                  href="/pricing"
                  className="inline-flex w-fit shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 hover:bg-amber-200 transition"
                >
                  <Lock className="h-3 w-3" />
                  สำหรับ Pro / Premium →
                </Link>
              ) : (
                <span className="inline-flex w-fit shrink-0 items-center gap-1 rounded-full bg-cerulean-soft px-2.5 py-0.5 text-[11px] font-semibold text-cerulean">
                  <Crown className="h-3 w-3" />
                  เปิดใช้งานแล้ว
                </span>
              )}
            </div>
            <input
              type="url"
              inputMode="url"
              autoCapitalize="none"
              autoCorrect="off"
              disabled={!planLimits.canUseGoogleMaps}
              value={googleMapsUrl}
              onChange={(e) => setGoogleMapsUrl(e.target.value)}
              placeholder={
                planLimits.canUseGoogleMaps
                  ? "วางลิงก์จาก Google Maps เช่น https://maps.app.goo.gl/..."
                  : "อัปเกรดเป็น Pro หรือ Premium เพื่อแสดงแผนที่หน้าร้าน"
              }
              className="h-11 sm:h-10 w-full rounded-xl bg-[#F5F5F3] px-3.5 text-[16px] sm:text-[13.5px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed"
            />
            {planLimits.canUseGoogleMaps ? (
              <p className="text-[11.5px] text-[#787872] leading-snug">
                เปิด Google Maps → กด &ldquo;แชร์&rdquo; → คัดลอกลิงก์มาวาง ระบบจะแสดงกรอบแผนที่และปุ่มเปิดนำทางให้ลูกค้าคลิกได้ทันทีครับ
              </p>
            ) : null}
          </div>
        </div>

        {/* Section 2: Shipping Sender Info (Private — for Thermal / Packing Label) */}
        <div className="space-y-3.5 border-t border-black/[0.06] pt-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2">
            <div className="flex items-start gap-2 text-[14px] font-bold text-ink leading-snug">
              <Truck className="h-4 w-4 text-sage-dark shrink-0 mt-0.5" />
              <span>
                2. ชื่อ–ที่อยู่ผู้ส่ง{" "}
                <span className="block sm:inline text-[12px] sm:text-[14px] font-normal sm:font-bold text-[#666662] sm:text-ink">
                  (สำหรับสร้างใบจ่าหน้าซองพัสดุ)
                </span>
              </span>
            </div>
            <span className="w-fit shrink-0 rounded-full bg-[#F3F3F0] px-2.5 py-0.5 text-[11px] sm:text-[11.5px] font-medium text-[#555550]">
              เก็บเป็นความลับ ไม่แสดงหน้าเว็บ
            </span>
          </div>
          <div className="grid gap-3.5 sm:gap-4 sm:grid-cols-[280px_minmax(0,1fr)]">
            <div>
              <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">
                ชื่อผู้ส่ง (หน้าซอง)
              </label>
              <input
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="ชื่อ–นามสกุล หรือชื่อร้าน"
                className="h-11 sm:h-10 w-full rounded-xl bg-[#F5F5F3] px-3.5 text-[16px] sm:text-[14px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">
                ที่อยู่ผู้ส่ง + รหัสไปรษณีย์
              </label>
              <textarea
                rows={2}
                value={senderAddress}
                onChange={(e) => setSenderAddress(e.target.value)}
                placeholder="บ้านเลขที่ ถนน ตำบล/แขวง อำเภอ/เขต จังหวัด รหัสไปรษณีย์"
                className="w-full rounded-xl bg-[#F5F5F3] px-3.5 py-2.5 text-[16px] sm:text-[14px] text-ink leading-relaxed focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Default Guarantee Rule */}
        <div className="space-y-3.5 border-t border-black/[0.06] pt-5">
          <div className="flex items-start gap-2 text-[14px] font-bold text-ink leading-snug">
            <ShieldCheck className="h-4 w-4 text-brand shrink-0 mt-0.5" />
            <span>
              3. กฎการรับประกันเริ่มต้น{" "}
              <span className="block sm:inline text-[12px] sm:text-[14px] font-normal sm:font-bold text-[#666662] sm:text-ink">
                (ช่วยกรอกให้อัตโนมัติตอนลงขาย)
              </span>
            </span>
          </div>
          <div className="grid gap-3.5 sm:gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">
                รูปแบบการรับประกันประจำร้าน
              </label>
              <select
                value={guaranteeSelect}
                onChange={(e) => setGuaranteeSelect(e.target.value)}
                className="h-11 sm:h-10 w-full rounded-xl bg-[#F5F5F3] px-3 text-[16px] sm:text-[14px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
              >
                {PRESET_GUARANTEES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
                <option value="อื่นๆ">อื่นๆ (กำหนดข้อความเอง)</option>
              </select>
            </div>
            {guaranteeSelect === "อื่นๆ" ? (
              <div>
                <label className="mb-1 block text-[13px] font-semibold text-[#3B3B37]">
                  ระบุเงื่อนไขการรับประกันของคุณ *
                </label>
                <input
                  required
                  type="text"
                  value={guaranteeCustom}
                  onChange={(e) => setGuaranteeCustom(e.target.value)}
                  placeholder="เช่น รับประกันแท้ 15 วัน คืนเงินเต็มจำนวน (พระต้องสภาพเดิม)"
                  className="h-11 sm:h-10 w-full rounded-xl bg-cerulean-soft/60 px-3.5 text-[16px] sm:text-[14px] text-ink focus:bg-white focus:ring-2 focus:ring-cerulean/25 focus:outline-none"
                />
              </div>
            ) : null}
          </div>
        </div>

        {savedMsg ? (
          <div className="flex items-start sm:items-center gap-2 rounded-xl bg-sage-soft px-3.5 py-2.5 sm:px-4 sm:py-3 text-[13px] sm:text-[13.5px] font-medium text-sage-dark leading-snug">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 sm:mt-0" />
            <span>{savedMsg}</span>
          </div>
        ) : null}

        {errorMsg ? (
          <div className="rounded-xl bg-red-50 px-3.5 py-2.5 sm:px-4 sm:py-3 text-[13px] sm:text-[13.5px] font-medium text-red-700 leading-snug">
            {errorMsg}
          </div>
        ) : null}

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={saving}
            className={`inline-flex h-12 sm:h-11 w-full sm:w-auto sm:min-w-[190px] items-center justify-center gap-2 rounded-full px-6 text-[14.5px] font-semibold text-white shadow-sm active:scale-[0.99] transition cursor-pointer disabled:opacity-75 ${
              justSaved ? "bg-sage-dark" : "bg-cerulean hover:bg-cerulean-dark"
            }`}
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                กำลังบันทึก...
              </>
            ) : justSaved ? (
              <>
                <Check className="h-4 w-4" />
                บันทึกเรียบร้อยแล้ว
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                บันทึกข้อมูลส่วนตัว
              </>
            )}
          </button>
        </div>

        {/* Unmistakable floating Toast feedback — stays above MobileBottomNav */}
        {justSaved ? (
          <div
            role="status"
            className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] inset-x-4 sm:inset-x-auto sm:bottom-6 sm:right-6 z-50 flex items-center justify-center sm:justify-start gap-2.5 rounded-2xl bg-ink px-5 py-3.5 text-[14px] font-semibold text-white shadow-xl"
          >
            <CheckCircle2 className="h-5 w-5 text-sage shrink-0" />
            <span>บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว</span>
          </div>
        ) : null}
      </form>
      {cropDraft ? (
        <ProfileMediaCropModal
          kind={cropDraft.kind}
          file={cropDraft.file}
          onCancel={() => setCropDraft(null)}
          onConfirm={(croppedFile) =>
            handleUploadMedia(cropDraft.kind, croppedFile, true)
          }
        />
      ) : null}
    </div>
  );
}
