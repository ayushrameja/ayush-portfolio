"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { ENTRIES, type Entry } from "@/content/profile";
import { Rise, Stage } from "@/components/motion";
import { countWord } from "@/components/words";

// oldest first: the page reads forward in time, the way a trend is plotted
const ROLES = [...ENTRIES].reverse();
const N = ROLES.length;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2024-04" → months since year 0 */
const ym = (s: string) => Number(s.slice(0, 4)) * 12 + Number(s.slice(5, 7)) - 1;
/** "2024-04" → "Apr 2024" */
const pretty = (s: string) => (/^\d{4}-\d{2}$/.test(s) ? `${MONTHS[Number(s.slice(5, 7)) - 1]} ${s.slice(0, 4)}` : s);
const two = (n: number) => String(n).padStart(2, "0");

/**
 * Stage three, trend. The career as a time axis: every entry is a span on it at its real dates, and
 * a playhead travels along the axis as the entries scroll past. On wide screens the title, the
 * counter and the axis stay pinned beside the entries; on phones they ride in a slim bar on top.
 *
 * `now` ("YYYY-MM") is where the axis ends; it comes from the server so both renders agree.
 */
export default function Career({ now }: { now: string }) {
  const list = useRef<HTMLOListElement>(null);
  const reduce = useReducedMotion();
  // an entry is "current" while it crosses a line a little above the middle of the screen
  const { scrollYProgress: p } = useScroll({ target: list, offset: ["start 45%", "end 45%"] });

  // where each entry starts, as a fraction of the list's height (they are not equally long)
  const [stops, setStops] = useState<number[]>(() => ROLES.map((_, i) => i / N).concat(1));
  useEffect(() => {
    const ol = list.current;
    if (!ol) return;
    const measure = () => {
      const h = ol.offsetHeight;
      const items = Array.from(ol.children) as HTMLElement[];
      if (!h || items.length !== N) return;
      const next = items.map((li, i) => (i ? li.offsetTop / h : 0)).concat(1);
      setStops((prev) => (prev.every((v, i) => Math.abs(v - next[i]) < 0.002) ? prev : next));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(ol);
    return () => ro.disconnect();
  }, []);

  const [active, setActive] = useState(0);
  useMotionValueEvent(p, "change", (v) => {
    let i = 0;
    while (i < N - 1 && v >= stops[i + 1]) i++;
    setActive(i);
  });

  // the axis: first start date → now. The playhead is at an entry's start when the entry arrives.
  const t0 = ym(ROLES[0].from);
  const t1 = Math.max(ym(now), ym(ROLES[N - 1].from) + 1);
  const pct = (s: string) => ((ym(/^\d{4}-\d{2}$/.test(s) ? s : now) - t0) / (t1 - t0)) * 100;
  const head = useTransform(p, stops, [...ROLES.map((r) => pct(r.from)), 100]);
  const headLeft = useTransform(head, (v) => `${v}%`);

  const role = ROLES[active];
  const counter = (
    <>
      Entry <span className="text-ink">{two(active + 1)}</span> / {two(N)}
      <span className="mx-2 text-ink/40">·</span>
      <span className="text-ink">{role.org}</span>
    </>
  );

  return (
    <section id="career" data-stage="trend" aria-labelledby="career-title" className="relative pt-[10vh] lg:pt-0">
      {/* Phones: the title scrolls by; the counter and the axis stay on top while the entries pass */}
      <div className="px-[var(--pad)] lg:hidden">
        <Stage n="03">Trend</Stage>
        <p aria-hidden className="title mt-7">
          <Rise text={`${countWord(N)} entries,`} />
          <br />
          <Rise text="one trend" className="accent-serif text-accent" delay={0.15} />
        </p>
      </div>
      <div className="sticky top-0 z-20 mt-8 lg:hidden">
        <div className="bg-[#e8ecef] px-[var(--pad)] pb-1 pt-[max(12px,env(safe-area-inset-top))]">
          <p className="label tabular-nums text-ink-2" aria-hidden>
            {counter}
          </p>
          <Axis compact active={active} pct={pct} head={headLeft} still={!!reduce} now={now} t0={t0} t1={t1} />
        </div>
        <div aria-hidden className="h-6 bg-gradient-to-b from-[#e8ecef] to-[#e8ecef]/0" />
      </div>

      <div className="mx-auto grid max-w-7xl px-[var(--pad)] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
        {/* Wide screens: pinned for as long as the entries scroll */}
        <div className="sticky top-0 hidden h-dvh flex-col justify-center py-[8vh] lg:flex">
          <Stage n="03">Trend</Stage>
          <h2 id="career-title" className="title mt-7 !text-[clamp(2.8rem,5.4vw,5.4rem)]">
            <Rise text={`${countWord(N)} entries,`} />
            <br />
            <Rise text="one trend" className="accent-serif text-accent" delay={0.15} />
          </h2>
          <p className="label mt-[7vh] tabular-nums text-ink-2" aria-live="polite">
            {counter}
          </p>
          <Axis active={active} pct={pct} head={headLeft} still={!!reduce} now={now} t0={t0} t1={t1} />
          <p aria-hidden className={`label mt-8 flex items-center gap-3 text-ink-2 transition-opacity duration-500 ${active === N - 1 ? "opacity-0" : ""}`}>
            <span className="flex flex-col gap-[3px]">
              <span className="size-[3px] rounded-full bg-ink/40" />
              <span className="size-[3px] rounded-full bg-ink/65" />
              <span className="size-[3px] rounded-full bg-ink" />
            </span>
            Keep scrolling: the playhead follows
          </p>
        </div>

        <ol ref={list} className="relative pb-[16vh] pt-6 lg:pb-[38vh] lg:pt-[26vh]">
          {ROLES.map((r, i) => (
            <li key={r.n} className={`pb-16 transition-opacity duration-500 last:pb-0 lg:pb-[14vh] ${i === active ? "" : "lg:opacity-45"}`}>
              <EntryBlock r={r} />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function EntryBlock({ r }: { r: Entry }) {
  return (
    <article>
      <p className="label flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums text-ink-2">
        <span className="text-ink">{r.n}</span>
        <span>
          {pretty(r.from)} → {pretty(r.to)}
        </span>
        <span>{r.location}</span>
        {r.status === "active" && (
          <span className="flex items-center gap-2 text-signal">
            <span aria-hidden className="live" />
            Active
          </span>
        )}
      </p>
      <h3 className="mt-4 font-display text-[clamp(2rem,4.2vw,3.5rem)] font-semibold leading-[1.02] tracking-[-0.045em]">{r.org}</h3>
      <p className="accent-serif mt-1.5 text-[clamp(1.3rem,2vw,1.7rem)] leading-tight text-accent">{r.title}</p>
      <ul className="mt-6 max-w-[40rem] space-y-3.5 text-[1.02rem] leading-relaxed text-ink-2">
        {r.points.map((pt) => (
          <li key={pt} className="flex gap-4">
            <span aria-hidden className="pt mt-[0.62em] text-ink/60" />
            <span>{pt}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}

/** The time axis. Spans sit at their real dates; the playhead is driven by the scroll. */
function Axis({
  active,
  pct,
  head,
  still,
  compact = false,
  now,
  t0,
  t1,
}: {
  active: number;
  pct: (s: string) => number;
  head: MotionValue<string>;
  still: boolean;
  compact?: boolean;
  now: string;
  t0: number;
  t1: number;
}) {
  // a tick at every January inside the axis
  const years: number[] = [];
  for (let y = Math.ceil(t0 / 12); y * 12 < t1 - 3; y++) years.push(y);
  const row = compact ? 0 : 30;
  const h = compact ? 18 : N * row + 12;

  return (
    <div aria-hidden className={compact ? "mt-2" : "mt-7"}>
      <div className="relative" style={{ height: h }}>
        {/* the base line of the axis (phones: the spans sit on it) */}
        <span className="absolute inset-x-0 h-px bg-ink/20" style={{ top: compact ? 9 : h }} />
        {ROLES.map((r, i) => {
          const left = pct(r.from);
          const width = Math.max(1.2, pct(r.to) - left);
          const state = i === active ? "bg-ink" : i < active ? "bg-ink/55" : "bg-ink/20";
          const flip = left > 55; // labels near the right edge read leftwards
          return (
            <span key={r.n} className="absolute" style={{ left: `${left}%`, width: `${width}%`, top: compact ? 9 : i * row + 22 }}>
              {!compact && (
                <span
                  className={`label absolute bottom-[7px] whitespace-nowrap transition-colors duration-500 ${flip && width < 30 ? "right-0" : "left-0"} ${i === active ? "text-ink" : "text-ink/45"}`}
                >
                  {r.org}
                </span>
              )}
              <span
                className={`absolute inset-x-0 -translate-y-1/2 rounded-full transition-[background-color,height] duration-500 ${state} ${i === active ? "h-[5px]" : "h-[3px]"} ${r.status === "active" ? "rounded-r-none" : ""}`}
              />
            </span>
          );
        })}
        {/* the playhead */}
        <motion.span className="absolute inset-y-0 w-px bg-signal" style={{ left: still ? `${pct(ROLES[active].from)}%` : head, top: compact ? 0 : -4, bottom: compact ? 0 : -6 }}>
          <span className="absolute -left-[3px] top-0 size-[7px] rounded-full bg-signal" />
        </motion.span>
      </div>
      {!compact && (
        <div className="label relative mt-3 h-4 tabular-nums text-ink-2">
          {years.map((y) => (
            <span key={y} className="absolute -translate-x-1/2" style={{ left: `${((y * 12 - t0) / (t1 - t0)) * 100}%` }}>
              {y}
            </span>
          ))}
          <span className="absolute right-0 text-ink">Now</span>
        </div>
      )}
      <span className="sr-only">{now}</span>
    </div>
  );
}
