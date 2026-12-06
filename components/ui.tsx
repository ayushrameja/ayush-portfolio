"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

const OUT = [0.16, 1, 0.3, 1] as const;

/** Fades and lifts in once, when it scrolls into view. */
export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -8% 0px" }}
      transition={{ duration: 0.8, ease: OUT, delay }}
    >
      {children}
    </motion.div>
  );
}

/** Section heading: "§ 02 — Case studies" over a big title. */
export function SectionHead({
  n,
  kicker,
  title,
  id,
  children,
}: {
  n: string;
  kicker: string;
  title: ReactNode;
  id: string;
  children?: ReactNode;
}) {
  return (
    <header className="max-w-3xl">
      <p className="label flex items-center gap-3 text-signal">
        <span>§ {n}</span>
        <span aria-hidden className="h-px w-10 bg-signal/60" />
        <span className="text-muted">{kicker}</span>
      </p>
      <h2
        id={id}
        className="mt-4 text-[clamp(2.4rem,6vw,4.6rem)] font-extrabold leading-[0.95] tracking-[-0.03em]"
      >
        {title}
      </h2>
      {children && (
        <div className="mt-5 max-w-xl text-lg text-ink-2">{children}</div>
      )}
    </header>
  );
}

/** A rubber stamp: ACTIVE, CLOSED, CERTIFIED. */
export function Stamp({
  children,
  tone = "signal",
  className = "",
}: {
  children: ReactNode;
  tone?: "signal" | "ink" | "sky";
  className?: string;
}) {
  const color =
    tone === "signal"
      ? "border-signal text-signal"
      : tone === "sky"
        ? "border-sky text-sky"
        : "border-ink/35 text-ink/45";
  return (
    <span
      className={`label inline-flex -rotate-3 items-center rounded-[3px] border-2 px-2 py-0.5 font-medium ${color} ${className}`}
    >
      {children}
    </span>
  );
}

/** A photo print taped into the logbook, with a handwritten caption underneath. */
export function TapedPhoto({
  src,
  alt,
  width,
  height,
  caption,
  tilt = -2,
  className = "",
  priority = false,
  objectPosition = "50% 20%",
  aspect = "4 / 5",
  sizes = "(max-width: 768px) 80vw, 420px",
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  caption?: ReactNode;
  tilt?: number;
  className?: string;
  priority?: boolean;
  objectPosition?: string;
  aspect?: string;
  sizes?: string;
}) {
  return (
    <figure
      className={`relative bg-white p-3 pb-4 shadow-[0_18px_40px_-18px_rgba(21,23,28,.45),0_2px_6px_rgba(21,23,28,.08)] ${className}`}
      style={{ transform: `rotate(${tilt}deg)` }}
    >
      {/* two strips of tape */}
      <span
        aria-hidden
        className="absolute -top-3 left-6 h-7 w-20 -rotate-6 bg-[#f3e3b0]/70 shadow-sm"
      />
      <span
        aria-hidden
        className="absolute -top-3 right-6 h-7 w-20 rotate-[8deg] bg-[#f3e3b0]/70 shadow-sm"
      />
      <div
        className="relative overflow-hidden bg-paper-2"
        style={{ aspectRatio: aspect }}
      >
        <Image
          src={src}
          alt={alt}
          width={width}
          height={height}
          priority={priority}
          sizes={sizes}
          className="h-full w-full object-cover"
          style={{ objectPosition }}
        />
      </div>
      {caption && (
        <figcaption className="mt-3 px-1 font-hand text-[1.45rem] leading-tight text-ink-2">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
