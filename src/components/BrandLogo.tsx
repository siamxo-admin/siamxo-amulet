interface BrandLogoProps {
  size?: "sm" | "md";
  theme?: "light" | "dark";
  showDomain?: boolean;
}

export function BrandLogo({
  size = "md",
  theme = "light",
  showDomain = false,
}: BrandLogoProps) {
  const iconClass = size === "sm" ? "h-9 w-9" : "h-10 w-10";
  const textClass = size === "sm" ? "text-[22px]" : "text-[26px]";

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 100 100"
        className={`${iconClass} shrink-0 drop-shadow-sm`}
        aria-hidden="true"
      >
        <rect width="100" height="100" rx="20" fill="#D4472C" />
        <path
          fill="#FFFFFF"
          d="M12.2 31.5H21.6L28.5 43.3L35.4 31.5H44.8L33.2 50L45.1 68.5H35.6L28.5 56.5L21.4 68.5H11.9L23.8 50Z"
        />
        <path
          fill="#FFFFFF"
          fillRule="evenodd"
          d="M66.2 30.8C76.7 30.8 84.8 38.9 84.8 50C84.8 61.1 76.7 69.2 66.2 69.2C55.7 69.2 47.6 61.1 47.6 50C47.6 38.9 55.7 30.8 66.2 30.8ZM66.2 38.2C59.9 38.2 55.4 43.1 55.4 50C55.4 56.9 59.9 61.8 66.2 61.8C72.5 61.8 77 56.9 77 50C77 43.1 72.5 38.2 66.2 38.2Z"
        />
        <path
          d="M69.2 41.2A9.8 9.8 0 0 1 74.6 47.4"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <circle cx="85.8" cy="69.2" r="3.6" fill="#FFFFFF" />
      </svg>

      <span className="flex flex-col leading-none">
        <span
          className={`${textClass} font-extrabold tracking-[-0.03em] leading-none`}
          style={{ fontFamily: "var(--font-jakarta), ui-sans-serif, system-ui, sans-serif" }}
        >
          <span className={theme === "dark" ? "text-white" : "text-[#171715]"}>
            Siam
          </span>
          <span className="text-[#D4472C]">XO</span>
        </span>
        {showDomain ? (
          <span
            className={`mt-0.5 text-[10px] tracking-wide ${
              theme === "dark" ? "text-slate-400" : "text-slate-400"
            }`}
            style={{ fontFamily: "var(--font-jakarta), ui-sans-serif, system-ui, sans-serif" }}
          >
            siamxo.com
          </span>
        ) : null}
      </span>
    </span>
  );
}
