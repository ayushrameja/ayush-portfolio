import type { SunDay } from "./sun";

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
