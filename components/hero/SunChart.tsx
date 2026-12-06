"use client";

import { useId } from "react";
import { motion, useTransform, type MotionValue } from "framer-motion";
import { PLACE } from "./config";
import { clock, degrees, type SunDay } from "./sun";

const W = 480;
const H = 132;
const PAD = 14;

/**
 * Fig. 00: today's real sun-altitude curve for Toronto, drawn left to right as the page loads, with
 * a dot where the sun is right now. Lines are SVG (stretched to the box, strokes stay hairline);
 * labels are HTML on top so they keep their size on every screen.
 */
export default function SunChart({
  day,
  progress,
}: {
  day: SunDay | null;
  progress: MotionValue<number>;
}) {
  const id = useId();
  const drawn = useTransform(progress, (v) => v * W);
  const nowAt = day ? day.nowHour / 24 : 0;
  const nowOpacity = useTransform(progress, [Math.max(0, nowAt - 0.03), nowAt + 0.001], [0, 1]);
  const labelOpacity = useTransform(progress, [0, 0.12], [0, 1]);

  // An empty box of the same size before the clock is known (server render), so nothing moves later.
  if (!day) return <div className="hero-chart" />;

  const span = day.max - day.min || 1;
  const x = (hour: number) => (hour / 24) * W;
  const y = (alt: number) => PAD + ((day.max - alt) / span) * (H - PAD * 2);
  const y0 = y(0);
  const path = day.points
    .map(([h, a], i) => `${i ? "L" : "M"}${x(h).toFixed(1)} ${y(a).toFixed(1)}`)
    .join("");
  const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(2)}%`;
  const nowLabelRight = day.nowHour > 15;
  const up = day.nowAlt >= 0;

  return (
    <div className="hero-chart" aria-hidden>
      <motion.p className="hero-mono absolute -top-7 left-0 whitespace-nowrap text-ink/70" style={{ opacity: labelOpacity }}>
        <span className="text-accent">Fig. 00</span> · Sun altitude · {PLACE.label.split(",")[0]}
        <span className="max-[520px]:hidden"> · today</span>
      </motion.p>

      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible" fill="none">
        <defs>
          <clipPath id={`${id}-draw`}>
            <motion.rect x="0" y="-10" height={H + 20} style={{ width: drawn }} />
          </clipPath>
          <clipPath id={`${id}-day`}>
            <rect x="0" y="-10" width={W} height={y0 + 10} />
          </clipPath>
          <clipPath id={`${id}-night`}>
            <rect x="0" y={y0} width={W} height={H - y0 + 10} />
          </clipPath>
        </defs>
        {/* the horizon */}
        <line x1="0" x2={W} y1={y0} y2={y0} stroke="currentColor" strokeOpacity=".4" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <g clipPath={`url(#${id}-draw)`}>
          <g clipPath={`url(#${id}-night)`}>
            <path d={path} stroke="currentColor" strokeOpacity=".45" strokeWidth="1" strokeDasharray="2 4" vectorEffect="non-scaling-stroke" />
          </g>
          <g clipPath={`url(#${id}-day)`}>
            <path d={path} stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </g>
          {[day.sunrise, day.sunset].map((hour, i) =>
            hour === undefined ? null : (
              <line key={i} x1={x(hour)} x2={x(hour)} y1={y0 - 5} y2={y0 + 5} stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            ),
          )}
        </g>
      </svg>

      <motion.div className="hero-mono absolute inset-0 text-ink/60" style={{ opacity: labelOpacity }}>
        <span className="absolute right-0 -translate-y-[calc(100%+5px)]" style={{ top: pct(y0, H) }}>
          Horizon 0°
        </span>
        {day.sunrise !== undefined && (
          <span className="absolute -translate-x-1/2 translate-y-2.5 tabular-nums" style={{ left: pct(x(day.sunrise), W), top: pct(y0, H) }}>
            {clock(day.sunrise)}
          </span>
        )}
        {day.sunset !== undefined && (
          <span className="absolute -translate-x-1/2 translate-y-2.5 tabular-nums" style={{ left: pct(x(day.sunset), W), top: pct(y0, H) }}>
            {clock(day.sunset)}
          </span>
        )}
      </motion.div>

      {/* now */}
      <motion.div className="absolute" style={{ left: pct(x(day.nowHour), W), top: pct(y(day.nowAlt), H), opacity: nowOpacity }}>
        <span className="hero-now-dot" />
        <span
          className={`hero-mono absolute whitespace-nowrap tabular-nums text-ink ${nowLabelRight ? "right-3" : "left-3"} ${up ? "bottom-2" : "top-2"}`}
        >
          Now {degrees(day.nowAlt)}
        </span>
      </motion.div>
    </div>
  );
}

/** The same curve, tiny, for the corner of the finished hero. */
export function SunSpark({ day }: { day: SunDay }) {
  const w = 72;
  const h = 24;
  const span = day.max - day.min || 1;
  const x = (hour: number) => (hour / 24) * w;
  const y = (alt: number) => 2 + ((day.max - alt) / span) * (h - 4);
  const path = day.points
    .filter((_, i) => i % 3 === 0)
    .map(([hr, a], i) => `${i ? "L" : "M"}${x(hr).toFixed(1)} ${y(a).toFixed(1)}`)
    .join("");
  return (
    <svg aria-hidden width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible" fill="none">
      <line x1="0" x2={w} y1={y(0)} y2={y(0)} stroke="currentColor" strokeOpacity=".35" />
      <path d={path} stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
      <circle cx={x(day.nowHour)} cy={y(day.nowAlt)} r="2.4" fill="currentColor" />
    </svg>
  );
}
