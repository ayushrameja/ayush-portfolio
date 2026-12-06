import { useId } from "react";
import { PROFILE } from "@/content/profile";

/**
 * The site's logo (option 07a, "Datum · Tile"): the K mark, then "Kakkar" set in Sora.
 *
 * The ink takes the current text colour, so it works on light and dark; the slice stays slate (pass
 * `pod` a lighter fill class on a dark ground). It is sized by the text around it, so set a
 * font-size on the parent.
 * `mark` draws the K mark instead (see Mark below). This is the only place the logo is drawn (hero,
 * case and résumé headers and the dock use the mark; the footer signs off with the full wordmark).
 */
export default function Logo({
  className = "",
  pod = "fill-accent",
  mark = false,
}: {
  className?: string;
  pod?: string;
  /** just the K mark (the favicon's): for headers and the dock, where the name is already on the page */
  mark?: boolean;
}) {
  if (mark) return <Mark className={className} slice={pod} />;
  return (
    <span role="img" aria-label={PROFILE.name} className={`flex items-center gap-[0.45em] ${className}`}>
      <Mark className="!h-[1.5em]" slice={pod} />
      <span aria-hidden className="font-display text-[1.25em] font-semibold leading-none tracking-[-0.045em]">
        Kakkar
      </span>
    </span>
  );
}

/**
 * The mark, "Datum · Tile" (option 07a): a rounded square cut into a K by three gaps, the stem on the
 * left, two arms, and one slice set apart in slate, the way one segment of a pie chart carries the
 * point. Drawn in a 100-unit box: plain polygons, clipped to the tile. Same drawing as app/icon.svg.
 */
function Mark({ className, slice }: { className: string; slice: string }) {
  const clip = `k-${useId().replace(/:/g, "")}`;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="4 4 92 92"
      role="img"
      aria-label={PROFILE.name}
      fill="currentColor"
      className={`block h-[1.75em] w-auto ${className}`}
    >
      <clipPath id={clip}>
        <rect x="4" y="4" width="92" height="92" rx="22" />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <path d="M-10 -10L29.75 -10L29.75 110L-10 110Z" />
        <path d="M38.25 -10L38.25 41.81L179.07 -89.51Z" />
        <path d="M38.25 110L38.25 58.19L179.07 189.51Z" />
        <path d="M41.93 50L184.87 -83.29L184.87 183.29Z" className={slice} />
      </g>
    </svg>
  );
}
