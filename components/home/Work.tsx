"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { CASES } from "@/content/cases";
import { CaseChart } from "@/components/Charts";
import { Reveal, Rise, Stage } from "@/components/motion";

const OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

/**
 * Stage two, signal. The four cases as wide rows: number, title, the one-line summary, a small chart
 * (sample data) and an obvious way in. The whole row is the link.
 */
export default function Work() {
  const reduce = useReducedMotion();
  return (
    <section id="work" data-stage="signal" aria-labelledby="work-title" className="px-[var(--pad)] pb-[12vh] pt-[10vh]">
      <div className="mx-auto max-w-7xl">
        <Stage n="02">Signal</Stage>
        <h2 id="work-title" className="title mt-7">
          <Rise text="Four problems," />
          <br />
          <Rise text="made legible" className="accent-serif text-accent" delay={0.15} />
        </h2>
        <Reveal as="p" className="mt-7 max-w-xl text-lg leading-relaxed text-ink-2">
          Selected work. The problems are real; each chart is a recreation with sample data. Open any row for the
          full case.
        </Reveal>

        <ol className="mt-14 border-t border-ink/25 md:mt-20">
          {CASES.map((c) => (
            <li key={c.slug} className="border-b border-ink/25">
              <Link
                href={`/cases/${c.slug}`}
                className="group relative grid gap-x-8 gap-y-6 py-9 outline-none md:grid-cols-[3.5rem_minmax(0,1fr)_minmax(0,15rem)] md:py-12 lg:grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,19rem)_8.5rem] lg:items-center"
              >
                {/* hover and focus: the rule under the row is drawn again in ink */}
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 -bottom-px h-[2px] origin-left scale-x-0 bg-ink transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none"
                />
                <span className="label tabular-nums text-ink-2 lg:self-start lg:pt-3">
                  {c.n}
                  <span className="md:hidden"> · {c.org} · {c.when}</span>
                </span>

                <span className="block transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:translate-x-2 group-focus-visible:translate-x-2 motion-reduce:transform-none">
                  <span className="label hidden text-ink-2 md:block">
                    {c.org} · {c.when}
                  </span>
                  <span className="block font-display text-[clamp(1.7rem,3.5vw,3.1rem)] font-semibold leading-[1.04] tracking-[-0.04em] text-balance md:mt-3">
                    {c.title}
                  </span>
                  <span className="mt-3 block max-w-xl text-[1.02rem] leading-relaxed text-ink-2">{c.line}</span>
                  <span className="label mt-4 block text-muted">{c.stack.join(" · ")}</span>
                </span>

                {/* the mini chart is wiped in from the left the first time the row is seen */}
                <span className="block md:col-start-3 md:row-start-1 md:self-center">
                  <motion.span
                    className="block"
                    initial={reduce ? false : { clipPath: "inset(0 100% 0 0)" }}
                    whileInView={{ clipPath: "inset(0 0% 0 0)" }}
                    viewport={{ once: true, margin: "0px 0px -12% 0px" }}
                    transition={{ duration: 1.2, ease: OUT, delay: 0.1 }}
                  >
                    <CaseChart kind={c.chart} compact />
                  </motion.span>
                  <span className="label mt-3 block text-muted">Illustrative · sample data</span>
                </span>

                <span className="flex items-center justify-between gap-4 md:col-span-2 md:col-start-2 lg:col-span-1 lg:col-start-4 lg:justify-end">
                  <span className="label text-ink">
                    Open case<span className="sr-only">: {c.title}</span>
                  </span>
                  <span
                    aria-hidden
                    className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-full border border-ink/50 text-lg transition-colors duration-500 group-hover:border-ink group-hover:bg-ink group-hover:text-paper group-focus-visible:border-ink group-focus-visible:bg-ink group-focus-visible:text-paper"
                  >
                    <span className="transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)] group-hover:translate-x-[260%] group-focus-visible:translate-x-[260%] motion-reduce:transform-none">→</span>
                    <span className="absolute -translate-x-[260%] transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)] group-hover:translate-x-0 group-focus-visible:translate-x-0 motion-reduce:hidden">→</span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
