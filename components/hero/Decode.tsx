"use client";

import { useLayoutEffect, useRef } from "react";
import { cancelFrame, frame } from "framer-motion";

const GLYPHS = "0123456789#%<>=+/*";

/**
 * Text that resolves out of data glyphs, letter by letter. Every letter keeps its final width from
 * the start (the real letter is there, hidden; the glyph spins on top of it), so nothing around it
 * moves. Decorative: pair it with the real text for screen readers. With `still`, it is plain text.
 *
 * It rides on framer-motion's frame loop, the same one the rest of the hero uses.
 */
export default function Decode({
  text,
  delay,
  duration,
  still,
}: {
  text: string;
  delay: number;
  duration: number;
  still: boolean;
}) {
  const root = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el || still) return;
    const slots = Array.from(el.querySelectorAll<HTMLElement>("[data-slot]"));
    const codes = slots.map((s) => s.querySelector<HTMLElement>("[data-code]"));
    const state = slots.map(() => "");
    const set = (i: number, s: string) => {
      if (state[i] === s) return;
      state[i] = s;
      slots[i].dataset.s = s;
      const code = codes[i];
      if (s === "2" && code) code.textContent = ""; // leave only the real letter behind
    };
    slots.forEach((_, i) => set(i, "0"));
    const spin = 4; // each letter spins for this many letter-steps
    const per = duration / (slots.length + spin);
    let t = -delay;
    let last = -1;
    const tick = ({ delta }: { delta: number }) => {
      t += Math.min(delta, 50) / 1000;
      const swap = t - last > 0.055;
      if (swap) last = t;
      let open = false;
      for (let i = 0; i < slots.length; i++) {
        const from = i * per;
        const s = t < from ? "0" : t < from + per * spin ? "1" : "2";
        set(i, s);
        if (s !== "2") open = true;
        const code = codes[i];
        if (s === "1" && swap && code) code.textContent = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      }
      if (!open) cancelFrame(tick);
    };
    frame.update(tick, true);
    return () => {
      cancelFrame(tick);
      slots.forEach((s) => delete s.dataset.s);
      codes.forEach((c) => c && (c.textContent = ""));
    };
  }, [text, delay, duration, still]);

  return (
    <span ref={root} className="hero-decode">
      {Array.from(text).map((ch, i) =>
        ch === " " ? (
          <span key={i}> </span>
        ) : (
          <span key={i} data-slot className="hero-glyph">
            <span className="hero-glyph-final">{ch}</span>
            <span data-code className="hero-glyph-code" />
          </span>
        ),
      )}
    </span>
  );
}
