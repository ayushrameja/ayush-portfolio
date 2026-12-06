"use client";

import { useEffect, useRef } from "react";
import { animate, useMotionValue, useReducedMotion, useScroll, useSpring } from "framer-motion";

/*
 * The hero's idea carried down the page: a band of scattered dots that the scroll resolves into
 * something legible.
 *
 *   trend : noise settles onto a rising line, with honest residuals, and the fit is drawn through it
 *   grid  : noise files into rows and columns, a table
 *   text  : noise gathers into words (the name, at the foot of the page). Like the name in the
 *           footer of arnold.templio.app, it plays once, on its own clock, when it comes into view,
 *           so it always finishes, even on a short page you can't scroll far down.
 *
 * The dots are invented, not data. One canvas, drawn only when the scroll moves and the band is in
 * range; with reduced motion it is drawn once, already resolved.
 */
export type Shape = "trend" | "grid" | "text";

const INK = "22,24,27";
const SIGNAL = "176,74,34";

/** Small seeded generator, so the scatter is the same on every visit. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Dots = {
  n: number;
  /** per dot: noise x, noise y, target x, target y, delay (0..DELAY), radius, 1 if marked */
  d: Float32Array;
  /** trend only: the fitted line, in px */
  line?: [number, number, number, number];
};
const F = 7;
const DELAY = 0.45;

function build(shape: Shape, w: number, h: number, text: string, font: string): Dots {
  const r = rng(shape === "trend" ? 7 : shape === "grid" ? 23 : 41);
  const gauss = () => (r() + r() + r() + r() - 2) / 2; // roughly normal, -1..1
  const targets: number[] = []; // x, y, radius, marked
  let line: Dots["line"];

  if (shape === "trend") {
    const n = Math.round(Math.min(520, Math.max(150, w * 0.36)));
    const x0 = w * 0.04;
    const x1 = w * 0.96;
    const y0 = h * 0.8;
    const y1 = h * 0.2;
    line = [x0, y0, x1, y1];
    for (let i = 0; i < n; i++) {
      const t = r();
      const off = gauss() * h * 0.16;
      // a few points sit well off the line: the ones worth a second look
      const out = Math.abs(off) > h * 0.105;
      targets.push(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + off, 1.7 + r() * 1.3, out ? 1 : 0);
    }
  } else if (shape === "grid") {
    const gap = w < 640 ? 15 : 19;
    const cols = Math.floor((w - 2) / gap);
    const rows = Math.max(3, Math.floor((h - 8) / gap));
    const ox = (w - (cols - 1) * gap) / 2;
    const oy = (h - (rows - 1) * gap) / 2;
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++)
        targets.push(ox + i * gap, oy + j * gap, 2.1, r() < 0.035 ? 1 : 0);
  } else {
    const lines = w < 640 ? text.split(" ") : [text];
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    const g = c.getContext("2d", { willReadFrequently: true });
    if (g) {
      // fit the words to the box: as wide as it allows, as tall as the lines allow
      g.font = `600 100px ${font}`;
      const widest = Math.max(...lines.map((l) => g.measureText(l).width));
      const lead = lines.length > 1 ? 1 : 0.86; // stacked lines need room for the descender
      const size = Math.min((w * 0.985 * 100) / widest, h / (lines.length * lead));
      g.font = `600 ${size}px ${font}`;
      g.textBaseline = "alphabetic";
      g.textAlign = "center";
      if ("letterSpacing" in g) (g as unknown as { letterSpacing: string }).letterSpacing = `${-0.04 * size}px`;
      const lh = size * lead;
      const top = (h - lh * lines.length) / 2;
      lines.forEach((l, i) => g.fillText(l, w / 2, top + lh * i + size * 0.8));
      const px = g.getImageData(0, 0, c.width, c.height).data;
      const step = Math.max(3, Math.round(size / (w < 640 ? 26 : 30)));
      for (let y = step / 2; y < c.height; y += step)
        for (let x = step / 2; x < c.width; x += step)
          if (px[(Math.floor(y) * c.width + Math.floor(x)) * 4 + 3] > 120)
            targets.push(x, y, step * 0.36, 0);
    }
  }

  const n = targets.length / 4;
  const d = new Float32Array(n * F);
  for (let i = 0; i < n; i++) {
    const tx = targets[i * 4];
    const ty = targets[i * 4 + 1];
    // noise: anywhere in the band, though the words keep their dots from crossing the whole page
    const nx = shape === "text" ? tx + gauss() * w * 0.22 : r() * w;
    const ny = r() * h;
    // the grid fills in reading order, the words left to right, the trend all at once
    const order = shape === "grid" ? ty / h : shape === "text" ? tx / w : r();
    d.set([nx, ny, tx, ty, DELAY * (0.75 * order + 0.25 * r()), targets[i * 4 + 2], targets[i * 4 + 3]], i * F);
  }
  return { n, d, line };
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export default function DotMorph({
  shape,
  text = "",
  className = "",
}: {
  shape: Shape;
  text?: string;
  /** sets the height of the band */
  className?: string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();
  // the words finish as the page ends; the others as the band reaches the middle of the screen
  const { scrollYProgress } = useScroll({
    target: wrap,
    offset: shape === "text" ? ["start end", "end 96%"] : ["start 95%", "center 50%"],
  });
  const scrubbed = useSpring(scrollYProgress, { stiffness: 80, damping: 22, mass: 0.6 });
  const played = useMotionValue(0);
  const p = shape === "text" ? played : scrubbed;

  // the words: once most of the band is on screen, gather them over a couple of seconds
  useEffect(() => {
    if (shape !== "text") return;
    const box = wrap.current;
    if (!box) return;
    let run: ReturnType<typeof animate> | undefined;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        io.disconnect();
        run = animate(played, 1, { duration: reduce ? 0 : 2.2, ease: "linear" });
      },
      { threshold: 0.4 },
    );
    io.observe(box);
    return () => {
      io.disconnect();
      run?.stop();
    };
  }, [shape, played, reduce]);

  useEffect(() => {
    const box = wrap.current;
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!box || !c || !ctx) return;
    let dots: Dots | null = null;
    let w = 0;
    let h = 0;

    const draw = (raw: number) => {
      if (!dots) return;
      const t = reduce ? 1 : Math.min(1, Math.max(0, raw));
      ctx.clearRect(0, 0, w, h);
      const { n, d } = dots;
      // two passes, so the fill colour is set twice instead of once per dot
      for (const marked of [0, 1]) {
        const rgb = marked ? SIGNAL : INK;
        for (let i = 0; i < n; i++) {
          const o = i * F;
          if (d[o + 6] !== marked) continue;
          const e = ease(Math.min(1, Math.max(0, (t - d[o + 4]) / (1 - DELAY))));
          const x = d[o] + (d[o + 2] - d[o]) * e;
          const y = d[o + 1] + (d[o + 3] - d[o + 1]) * e;
          const rad = d[o + 5] * (0.75 + 0.25 * e);
          // marked dots are plain ink until they land: the signal only shows once there is order
          ctx.fillStyle = `rgba(${marked && e > 0.6 ? rgb : INK},${(0.3 + 0.62 * e).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, rad, 0, 6.2832);
          ctx.fill();
        }
      }
      if (dots.line) {
        const k = ease(Math.min(1, Math.max(0, (t - 0.62) / 0.38)));
        if (k > 0) {
          const [x0, y0, x1, y1] = dots.line;
          ctx.strokeStyle = `rgba(${INK},0.85)`;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k);
          ctx.stroke();
        }
      }
    };

    const size = () => {
      const bw = box.clientWidth;
      const bh = box.clientHeight;
      if (!bw || !bh || (bw === w && bh === h && dots)) return;
      w = bw;
      h = bh;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dots = build(shape, w, h, text, getComputedStyle(c).fontFamily);
      draw(p.get());
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(box);
    // the words are sampled from the display face, so sample again once it has loaded
    if (shape === "text")
      void document.fonts?.ready.then(() => {
        dots = null;
        size();
      });
    const off = p.on("change", draw);
    return () => {
      ro.disconnect();
      off();
    };
  }, [shape, text, reduce, p]);

  return (
    <div ref={wrap} aria-hidden className={`relative w-full ${className}`}>
      <canvas ref={canvas} className="absolute inset-0 size-full font-display" />
    </div>
  );
}
