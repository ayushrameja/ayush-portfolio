"use client";

import { Fragment, useEffect, useRef, type ReactNode } from "react";
import { animate, motion, useInView, useReducedMotion } from "framer-motion";

const OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

/**
 * A line of a title that rises word by word out of its own baseline when it scrolls into view.
 * Screen readers get the plain text.
 */
export function Rise({ text, className = "", delay = 0 }: { text: string; className?: string; delay?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const reduce = useReducedMotion();
  const words = text.split(" ");
  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words.map((w, i) => (
          <Fragment key={i}>
            {/* the padding keeps descenders and the italic's overhang inside the mask */}
            <span className="-mx-[0.08em] -mb-[0.18em] inline-block overflow-hidden px-[0.08em] pb-[0.18em] align-bottom">
              <motion.span
                className="inline-block"
                initial={reduce ? false : { y: "115%" }}
                animate={inView || reduce ? { y: "0%" } : undefined}
                transition={{ duration: 1, ease: OUT, delay: delay + i * 0.07 }}
              >
                {w}
              </motion.span>
            </span>
            {i < words.length - 1 && " "}
          </Fragment>
        ))}
      </span>
    </span>
  );
}

/** Fade up once when scrolled into view. */
export function Reveal({
  children,
  className,
  delay = 0,
  as = "div",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  as?: "div" | "p" | "li" | "ul";
}) {
  const reduce = useReducedMotion();
  const M = motion[as];
  return (
    <M
      className={className}
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -8% 0px" }}
      transition={{ duration: 0.9, ease: OUT, delay }}
    >
      {children}
    </M>
  );
}

/**
 * A figure like "73,000+" that counts up the last stretch to its value when it comes into view.
 * The markup always holds the real value, so it reads right without scripts or motion.
 */
export function CountUp({ value, className }: { value: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const reduce = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    const m = /^([\d,]+)(.*)$/.exec(value);
    if (!el || !m || reduce || !inView) return;
    const end = Number(m[1].replace(/,/g, ""));
    const controls = animate(end * 0.55, end, {
      duration: 1.6,
      ease: OUT,
      onUpdate: (v) => {
        el.textContent = Math.round(v).toLocaleString("en-US") + m[2];
      },
      onComplete: () => {
        el.textContent = value;
      },
    });
    return () => controls.stop();
  }, [inView, reduce, value]);
  return (
    <span ref={ref} className={className}>
      {value}
    </span>
  );
}

/** "02 ── Signal": the stage of the pipeline a section stands for. */
export function Stage({ n, children }: { n: string; children: ReactNode }) {
  return (
    <p className="label flex items-center gap-3 text-ink-2">
      <span className="tabular-nums text-ink">{n}</span>
      <span aria-hidden className="flex items-center gap-[5px]">
        <span className="size-[3px] rounded-full bg-ink/35" />
        <span className="size-[3px] rounded-full bg-ink/55" />
        <span className="size-[3px] rounded-full bg-ink/80" />
        <span className="h-px w-8 bg-ink/80" />
      </span>
      <span>{children}</span>
    </p>
  );
}
