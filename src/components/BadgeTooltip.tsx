import type { ReactNode } from "react";

interface BadgeTooltipProps {
  tipTitle?: string;
  tip: string;
  children: ReactNode;
  align?: "left" | "center" | "right";
}

/**
 * Pure-CSS hover/focus-within tooltip that pops downward cleanly without clipping
 * under sticky headers or card edges.
 */
export function BadgeTooltip({
  tipTitle,
  tip,
  children,
  align = "left",
}: BadgeTooltipProps) {
  const posClass =
    align === "right"
      ? "right-0"
      : align === "center"
      ? "left-1/2 -translate-x-1/2"
      : "left-0";
  const arrowClass =
    align === "right"
      ? "right-4"
      : align === "center"
      ? "left-1/2 -translate-x-1/2"
      : "left-4";

  return (
    <span className="group/tip relative inline-flex items-center">
      {children}
      <span
        role="tooltip"
        className={`pointer-events-none invisible opacity-0 group-hover/tip:visible group-hover/tip:opacity-100 group-focus-within/tip:visible group-focus-within/tip:opacity-100 transition-opacity duration-150 absolute top-full ${posClass} z-40 mt-2 w-64 max-w-[80vw] rounded-xl bg-[#171715] px-3.5 py-2.5 text-left text-[12px] font-normal leading-relaxed text-white shadow-xl ring-1 ring-white/10 whitespace-normal`}
      >
        <span
          className={`absolute -top-1.5 ${arrowClass} h-3 w-3 rotate-45 bg-[#171715] ring-l ring-t ring-white/10`}
        />
        {tipTitle ? (
          <span className="block font-bold text-[#FFD27D] mb-0.5">{tipTitle}</span>
        ) : null}
        <span className="block text-white/90">{tip}</span>
      </span>
    </span>
  );
}
