import type { ListingMedia } from "@/types/collectible";
import { TONE_STYLES } from "@/lib/format";

interface AmuletVisualProps {
  media: ListingMedia;
  aspectClass?: string;
  compact?: boolean;
}

export function AmuletVisual({
  media,
  aspectClass = "aspect-[4/4]",
  compact = false,
}: AmuletVisualProps) {
  const tone = TONE_STYLES[media.tone] ?? TONE_STYLES.bronze;

  return (
    <div
      className={`relative w-full overflow-hidden flex items-center justify-center select-none ${aspectClass}`}
      style={{ background: tone.bg }}
    >
      {/* Subtle radial glow */}
      <div
        className="absolute inset-0 opacity-30"
        style={{
          background:
            "radial-gradient(circle at 50% 35%, rgba(255,255,255,0.45) 0%, rgba(0,0,0,0) 65%)",
        }}
      />

      {/* Minimal arched amulet frame (ซุ้มพระทรงร่วมสมัย) */}
      <div
        className={`relative flex flex-col items-center justify-center text-center border rounded-t-[999px] rounded-b-2xl backdrop-blur-[1px] ${
          compact ? "w-[68%] h-[78%] px-2 py-3" : "w-[64%] h-[78%] px-4 py-6"
        }`}
        style={{
          borderColor: tone.ring,
          backgroundColor: "rgba(0,0,0,0.18)",
          boxShadow: "inset 0 0 24px rgba(0,0,0,0.22)",
        }}
      >
        {/* Minimal lotus/halo SVG emblem */}
        <svg
          viewBox="0 0 64 64"
          className={compact ? "w-8 h-8 mb-1.5 opacity-85" : "w-14 h-14 mb-3 opacity-90"}
          fill="none"
          aria-hidden="true"
        >
          <circle cx="32" cy="24" r="10" stroke={tone.sub} strokeWidth="2.2" />
          <path
            d="M16 49 C16 38, 23 34, 32 34 C41 34, 48 38, 48 49"
            stroke={tone.sub}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M12 50 H52"
            stroke={tone.ring}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="32" cy="11" r="2" fill={tone.sub} />
        </svg>

        <span
          className={`font-semibold tracking-tight leading-snug ${
            compact ? "text-xs line-clamp-2" : "text-base sm:text-lg"
          }`}
          style={{ color: tone.text }}
        >
          {media.stampText}
        </span>

        {media.subText ? (
          <span
            className={`mt-1 opacity-90 ${compact ? "text-[10px]" : "text-xs"}`}
            style={{ color: tone.sub }}
          >
            {media.subText}
          </span>
        ) : null}
      </div>

      {/* Subtle corner badge indicating side/angle */}
      <span className="absolute bottom-2 left-2 rounded-full bg-black/45 px-2 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur-sm">
        {media.label}
      </span>
    </div>
  );
}
