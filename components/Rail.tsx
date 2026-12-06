"use client";

import { useEffect, useState } from "react";

const STAGES = [
  { id: "intro", label: "Raw input" },
  { id: "work", label: "Signal" },
  { id: "career", label: "Trend" },
  { id: "toolkit", label: "Features" },
  { id: "contact", label: "Output" },
];

/**
 * The pipeline, as a rail on the right edge of wide screens: one point per stage, the current one
 * named. It appears once the hero has scrolled away, and each point jumps to its section.
 */
export default function Rail() {
  const [active, setActive] = useState(-1);
  useEffect(() => {
    const els = STAGES.map((s) => document.getElementById(s.id)).filter((el): el is HTMLElement => !!el);
    // whichever section crosses the middle of the screen is the current one; the hero is none
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const i = STAGES.findIndex((s) => s.id === e.target.id);
          if (e.isIntersecting) setActive(i);
          else setActive((cur) => (cur === i && i === 0 && e.boundingClientRect.top > 0 ? -1 : cur));
        }
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const shown = active >= 0;
  return (
    <nav
      aria-label="Sections"
      className={`fixed right-[10px] top-1/2 z-40 hidden -translate-y-1/2 transition-opacity duration-500 xl:block ${shown ? "opacity-100" : "pointer-events-none opacity-0"}`}
    >
      <ol className="flex flex-col items-end">
        {STAGES.map((s, i) => (
          <li key={s.id}>
            <a
              href={`#${s.id}`}
              tabIndex={shown ? 0 : -1}
              aria-current={i === active ? "true" : undefined}
              className="group flex h-7 items-center justify-end gap-2.5"
            >
              <span
                className="label text-ink opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
              >
                {s.label}
              </span>
              <span
                aria-hidden
                className={`block rounded-full transition-all duration-500 ${i === active ? "h-4 w-[3px] bg-ink" : i < active ? "size-[5px] bg-ink/60" : "size-[5px] bg-ink/25 group-hover:bg-ink/60"}`}
              />
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
