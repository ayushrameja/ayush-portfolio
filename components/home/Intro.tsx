import { Fragment } from "react";
import { PROFILE, STATS } from "@/content/profile";
import { CountUp, Reveal, Stage } from "@/components/motion";

/** The words of the one-line description that get the italic serif, if they are still in it. */
const ACCENTS = ["messy operational data", "people act on"];

/** PROFILE.line, with the accent phrases set in the serif. The sentence itself is never rewritten. */
function line() {
  const parts = PROFILE.line.split(new RegExp(`(${ACCENTS.join("|")})`));
  return parts.map((part, i) =>
    ACCENTS.includes(part) ? (
      <em key={i} className="accent-serif text-[1.08em] text-accent">
        {part}
      </em>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

/**
 * Stage one, raw input. What he does in one sentence, where he is now, and the size of the raw
 * material he has worked through: four counts, set as large as the page allows.
 */
export default function Intro() {
  return (
    <section id="intro" data-stage="raw" aria-labelledby="intro-title" className="px-[var(--pad)] pb-[10vh] pt-[14vh] md:pt-[20vh]">
      <div className="mx-auto max-w-7xl">
        <Stage n="01">Raw input</Stage>
        <Reveal>
          <h2
            id="intro-title"
            className="mt-8 max-w-[22ch] font-display text-[clamp(1.85rem,4.6vw,4.1rem)] font-semibold leading-[1.08] tracking-[-0.035em] text-balance md:mt-10"
          >
            {line()}
          </h2>
        </Reveal>
        <Reveal as="p" delay={0.1} className="mt-8 flex items-center gap-3.5 text-[1.05rem] text-ink-2 md:mt-10 md:text-lg">
          <span aria-hidden className="live" />
          {PROFILE.now}
        </Reveal>

        <div className="mt-[12vh] md:mt-[16vh]">
          <p className="label flex items-baseline justify-between gap-4 border-b border-ink/25 pb-3 text-ink-2">
            <span>What went in</span>
            <span className="tabular-nums">n = {STATS.length}</span>
          </p>
          <dl className="grid grid-cols-2 lg:grid-cols-4">
            {STATS.map((s, i) => (
              <Reveal
                key={s.label}
                delay={i * 0.07}
                className={`flex flex-col-reverse justify-end gap-2 border-b border-ink/12 py-7 md:py-9 ${i % 2 ? "pl-5 max-lg:border-l max-lg:border-ink/12" : "pr-5"} ${i ? "lg:border-l lg:border-ink/12 lg:pl-7" : ""}`}
              >
                <dt className="label max-w-[18ch] text-ink-2">{s.label}</dt>
                <dd className="font-display text-[clamp(1.95rem,4.4vw,4rem)] font-semibold leading-none tracking-[-0.05em] tabular-nums">
                  <CountUp value={s.value} />
                </dd>
              </Reveal>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
