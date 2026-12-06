"use client";

import { motion, useReducedMotion } from "framer-motion";
import { PROFILE, STATS } from "@/content/profile";
import { TapedPhoto } from "@/components/ui";

/** Deterministic random (same on server and client), so the scatter never causes a hydration mismatch. */
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Decorative: the kind of fragments operators type into an execution log. Invented, not real data.
const FRAGMENTS = [
  "re-run",
  "batch held",
  "sensor offline",
  "OK",
  "retry",
  "calibration due",
  "deviation?",
  "seal replaced",
  "temp high",
  "waiting QA",
  "label mismatch",
  "filter clogged",
  "manual override",
  "no issue",
  "valve stuck",
  "delay 20m",
  "re-weigh",
  "signed",
  "pending review",
  "pump noise",
  "restart",
  "late sample",
  "line 3 paused",
  "pressure drift",
  "see note",
  "doc missing",
  "repeat step",
  "escalated",
  "closed",
  "verified",
];

const r = rng(7);
const NOISE = Array.from({ length: 42 }, (_, i) => ({
  text: FRAGMENTS[i % FRAGMENTS.length],
  x: r() * 100,
  y: r() * 100,
  rot: (r() - 0.5) * 14,
  hot: r() < 0.12, // a few light up in the signal colour: the patterns worth finding
  delay: r() * 0.8,
}));

const NAME = ["AYUSH", "KAKKAR"];
const r2 = rng(42);
let idx = 0;
const LETTERS = NAME.map((w) =>
  Array.from(w).map((ch) => ({
    ch,
    i: idx++,
    x: (r2() - 0.5) * 520,
    y: (r2() - 0.5) * 320,
    rot: (r2() - 0.5) * 60,
  })),
);

/**
 * Entry 000. Signal from noise: scattered log fragments drift on the page, and the letters of his
 * name fly in out of the scatter and settle into place, the way a pattern settles out of 73,000
 * comments. The photo is taped in beside the name, never over it.
 */
export default function Hero() {
  const reduce = useReducedMotion();

  return (
    <section aria-labelledby="hero-name" className="relative overflow-clip">
      {/* the noise */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 select-none max-md:opacity-60"
      >
        {NOISE.map((f, i) => (
          <motion.span
            key={i}
            className={`absolute whitespace-nowrap font-mono text-[11px] ${f.hot ? "text-signal" : "text-ink"} ${i % 3 ? "max-md:hidden" : ""}`}
            style={{ left: `${f.x}%`, top: `${f.y}%`, rotate: f.rot }}
            initial={reduce ? { opacity: f.hot ? 0.55 : 0.12 } : { opacity: 0 }}
            animate={{
              opacity: reduce
                ? f.hot
                  ? 0.55
                  : 0.12
                : [0, f.hot ? 0.9 : 0.4, f.hot ? 0.55 : 0.12],
            }}
            transition={{ duration: 2.2, delay: f.delay, times: [0, 0.35, 1] }}
          >
            {f.text}
          </motion.span>
        ))}
      </div>

      <div className="relative mx-auto grid max-w-6xl gap-12 px-5 pb-16 pt-12 md:grid-cols-[1.35fr_1fr] md:items-center md:px-8 md:pb-24 md:pt-20">
        <div>
          <p className="label flex flex-wrap items-center gap-x-3 gap-y-1 text-muted">
            <span className="text-signal">Entry 000</span>
            <span aria-hidden className="h-px w-8 bg-rule" />
            <span>Introduction</span>
            <span aria-hidden>·</span>
            <span>{PROFILE.location}</span>
          </p>

          <h1
            id="hero-name"
            className="mt-5 text-[clamp(4rem,12.5vw,9.5rem)] font-black uppercase leading-[0.82] tracking-[-0.045em]"
          >
            <span className="sr-only">
              {PROFILE.name}, {PROFILE.role}
            </span>
            <span aria-hidden className="block">
              {LETTERS.map((word, w) => (
                <span key={w} className="block whitespace-nowrap">
                  {word.map((l) => {
                    const i = l.i;
                    return (
                      <motion.span
                        key={i}
                        className="inline-block"
                        initial={
                          reduce
                            ? false
                            : {
                                x: l.x,
                                y: l.y,
                                rotate: l.rot,
                                opacity: 0,
                                filter: "blur(10px)",
                              }
                        }
                        animate={{
                          x: 0,
                          y: 0,
                          rotate: 0,
                          opacity: 1,
                          filter: "blur(0px)",
                        }}
                        transition={{
                          type: "spring",
                          stiffness: 90,
                          damping: 16,
                          mass: 0.9,
                          delay: 0.5 + i * 0.06,
                        }}
                      >
                        {l.ch}
                      </motion.span>
                    );
                  })}
                </span>
              ))}
            </span>
          </h1>

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 1.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <p className="mt-6 flex flex-wrap items-baseline gap-x-3 text-2xl font-bold tracking-tight md:text-3xl">
              <span className="relative isolate">
                {PROFILE.role}
                {/* a highlighter stroke */}
                <span
                  aria-hidden
                  className="absolute inset-x-[-4px] bottom-0.5 -z-10 h-3 -rotate-1 bg-signal/25"
                />
              </span>
              <span className="label text-muted">
                {PROFILE.credential} · Electrical & Computer Eng.
              </span>
            </p>
            <p className="mt-4 max-w-xl text-lg leading-relaxed text-ink-2">
              {PROFILE.line} <span className="text-ink">{PROFILE.now}</span>
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href="#contact"
                className="group inline-flex items-center gap-2.5 rounded-md bg-signal px-5 py-3 font-semibold text-white shadow-[0_10px_24px_-12px_rgba(232,73,44,.9)] transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-signal-dark"
              >
                Get in touch
                <span
                  aria-hidden
                  className="size-1.5 rounded-full bg-white transition-transform group-hover:scale-150"
                />
              </a>
              <a
                href="#cases"
                className="inline-flex items-center rounded-md border-2 border-ink px-5 py-2.5 font-semibold transition-colors hover:bg-ink hover:text-paper"
              >
                Read the case studies
              </a>
            </div>
          </motion.div>
        </div>

        <motion.div
          className="mx-auto w-[min(78vw,380px)] md:mx-0 md:justify-self-end"
          initial={reduce ? false : { opacity: 0, y: 40, rotate: 6 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          transition={{
            type: "spring",
            stiffness: 70,
            damping: 15,
            delay: 1.1,
          }}
        >
          <TapedPhoto
            src="/photos/graduation.jpg"
            alt="Ayush Kakkar smiling in a navy blazer at his University of Windsor graduation"
            width={840}
            height={1440}
            priority
            tilt={2.5}
            objectPosition="50% 12%"
            caption={
              <>
                MEng, done <span className="text-signal">✓</span>
                <span className="ml-2 text-base text-muted">
                  Univ. of Windsor
                </span>
              </>
            }
          />
        </motion.div>
      </div>

      {/* readings: the numbers that matter, on the first screen */}
      <div className="relative border-y border-rule bg-paper/80">
        <dl className="mx-auto grid max-w-6xl grid-cols-2 px-5 md:grid-cols-4 md:px-8">
          {STATS.map((s, i) => (
            <motion.div
              key={s.label}
              className={`flex flex-col-reverse justify-end gap-1 py-5 ${i % 2 ? "pl-5" : "pr-5"} ${i > 1 ? "border-t border-rule md:border-t-0" : ""} md:px-6 md:first:pl-0 ${i ? "md:border-l md:border-rule" : ""} ${i % 2 ? "border-l border-rule" : ""}`}
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 1.7 + i * 0.08 }}
            >
              <dt className="label text-muted">{s.label}</dt>
              <dd className="text-[clamp(1.9rem,3.6vw,2.8rem)] font-extrabold tabular-nums leading-none tracking-tight">
                {s.value}
              </dd>
            </motion.div>
          ))}
        </dl>
      </div>
    </section>
  );
}
