import type { ListingMedia } from "@/types/collectible";

const MATTE_TONES: Record<
  ListingMedia["tone"],
  { bg: string; frame: string; text: string; sub: string }
> = {
  gold: { bg: "#EFE7D6", frame: "#CBB891", text: "#4F3F21", sub: "#7A6641" },
  bronze: { bg: "#E9DFD4", frame: "#BFA992", text: "#4B3522", sub: "#765B43" },
  clay: { bg: "#ECE6DE", frame: "#C6B8A6", text: "#4A3C31", sub: "#746558" },
  silver: { bg: "#E8ECEF", frame: "#C0C8CE", text: "#2F3942", sub: "#5D6973" },
  dark: { bg: "#2B2B29", frame: "#555550", text: "#F2F0EA", sub: "#B8B2A3" },
  jade: { bg: "#E2EAE6", frame: "#AEC0B7", text: "#263F34", sub: "#526D60" },
};

interface AmuletVisualProps {
  media: ListingMedia;
  aspectClass?: string;
  compact?: boolean;
  hideText?: boolean;
  fit?: "cover" | "contain";
}

export function AmuletVisual({
  media,
  aspectClass = "aspect-square",
  compact = false,
  hideText = false,
  fit = "cover",
}: AmuletVisualProps) {
  const tone = MATTE_TONES[media.tone] ?? MATTE_TONES.clay;

  if (media.url) {
    return (
      <div className={`relative w-full overflow-hidden bg-[#F7F6F2] ${aspectClass}`}>
        <img
          src={media.url}
          alt={media.stampText || media.label}
          loading={compact ? "lazy" : "eager"}
          className={`h-full w-full ${
            fit === "contain" ? "object-contain" : "object-cover"
          } transition duration-300 group-hover:scale-[1.02]`}
        />
        {!compact ? (
          <span className="absolute bottom-3 left-3 rounded-lg bg-black/60 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-xs">
            {media.label}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <div
      className={`relative w-full overflow-hidden flex items-center justify-center select-none ${aspectClass}`}
      style={{ backgroundColor: tone.bg }}
    >
      {/* Subtle museum specimen arch frame */}
      <div
        className={`relative flex flex-col items-center justify-center text-center border rounded-t-[999px] rounded-b-lg ${
          compact ? "w-[62%] h-[78%] px-2 py-2.5" : "w-[58%] h-[78%] px-4 py-6"
        }`}
        style={{ borderColor: tone.frame }}
      >
        <svg
          viewBox="0 0 64 64"
          className={
            hideText
              ? "w-6 h-6 opacity-75"
              : compact
              ? "w-7 h-7 mb-2 opacity-70"
              : "w-12 h-12 mb-3 opacity-75"
          }
          fill="none"
          aria-hidden="true"
        >
          <circle cx="32" cy="24" r="9.5" stroke={tone.sub} strokeWidth="1.8" />
          <path
            d="M17 48 C17 38, 24 34, 32 34 C40 34, 47 38, 47 48"
            stroke={tone.sub}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <line x1="14" y1="49" x2="50" y2="49" stroke={tone.frame} strokeWidth="1.6" />
        </svg>

        {!hideText ? (
          <>
            <span
              className={`font-semibold tracking-tight leading-snug ${
                compact ? "text-[12px] line-clamp-2" : "text-base"
              }`}
              style={{ color: tone.text }}
            >
              {media.stampText}
            </span>

            {media.subText ? (
              <span
                className={`mt-0.5 ${compact ? "text-[10px]" : "text-xs"}`}
                style={{ color: tone.sub }}
              >
                {media.subText}
              </span>
            ) : null}
          </>
        ) : null}
      </div>

      {!compact ? (
        <span className="absolute bottom-3 left-3 rounded bg-black/55 px-2 py-0.5 text-[11px] font-medium text-white">
          {media.label}
        </span>
      ) : null}
    </div>
  );
}
