"use client";

import { useEffect } from "react";

/** How far round the drum the top and bottom edges of the window are, in degrees. */
const MAX_DEG = 58;
/** Narrower than this is a phone: the lean only, no drum. */
const PHONE = 768;
/** The skew: degrees per pixel scrolled in a frame, and the most it ever leans. */
const SKEW_PER_PX = 0.09;
const SKEW_MAX = 3.2;

/**
 * The page under the hero, scrolled as if it were printed on a drum: blocks near the middle of the
 * window face you, full height; towards the top and bottom they turn away, so they get thinner (the
 * cosine of how far round the drum they are), a touch narrower, and bunch up towards the middle (on a
 * drum, what is far round shows at R·sin θ, not at its distance along the surface). On top of that
 * the whole page leans into the scroll (a skew that follows the scroll speed and settles back to
 * straight when you stop). Phones get the lean only: on a narrow screen the drum squashed the
 * text more than it helped.
 *
 * It works block by block: anything under 40% of the window turns as one piece; anything taller, or
 * holding a pinned (sticky) element, is split into its children instead, so the career timeline
 * stays pinned. Blocks use the CSS `scale` and `translate` properties, not `transform`, because the
 * reveal animations (framer-motion) own `transform` on many of them; the skew goes on the page
 * itself (.day), which framer does not animate. Positions come from layout (offsetTop), never from
 * the moved boxes, so the effect can't feed back on itself.
 *
 * Kept cheap for phones: only blocks near the window are touched each frame, and only those get
 * their own layer (will-change); the frame loop runs only while scrolling or settling; and the
 * window height is read only on a real resize, so the phone's address bar sliding in and out
 * doesn't make the page jump. Nothing moves with reduced motion. Firefox-based browsers get a
 * GPU-friendly version (see below).
 */
export default function Cylinder() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Firefox and its forks (Zen, LibreWolf…) re-render text from scratch whenever a 2D skew or
    // scale on it changes, so the lean and the squash redrew the page every scroll frame (dozens of
    // hitches per scroll). A real 3D tilt is drawn once and turned on the GPU, so there the drum
    // tilts each block back in perspective instead of squashing it, and the page doesn't lean.
    const gecko = /firefox/i.test(navigator.userAgent);
    const root = document.querySelector<HTMLElement>(".day");
    if (!root) return;

    type Item = { el: HTMLElement; top: number; h: number; on: boolean };
    let items: Item[] = [];
    // the window, as last measured on a real resize (not the address bar coming and going)
    let vw = window.innerWidth;
    let vh = window.innerHeight;

    const pageTop = (el: HTMLElement) => {
      let y = 0;
      for (
        let n: HTMLElement | null = el;
        n;
        n = n.offsetParent as HTMLElement | null
      )
        y += n.offsetTop;
      return y;
    };
    const reset = (el: HTMLElement) => {
      el.style.scale =
        el.style.translate =
        el.style.willChange =
        el.style.rotate =
          "";
    };

    let skew = 0;
    let lastY = window.scrollY;
    let still = 0; // frames since the scroll last moved
    let raf = 0;

    const frame = () => {
      raf = 0;
      const y = window.scrollY;
      const dy = y - lastY;
      lastY = y;
      still = dy === 0 ? still + 1 : 0;

      // the lean: follows the speed, eases back to straight
      const want = gecko
        ? 0
        : Math.max(-SKEW_MAX, Math.min(SKEW_MAX, dy * SKEW_PER_PX));
      skew += (want - skew) * 0.16;
      if (Math.abs(skew) < 0.005) skew = 0;
      root.style.transform = skew ? `skewY(${skew.toFixed(3)}deg)` : "";

      const rad = (MAX_DEG * Math.PI) / 180;
      const shrink = 0.07;
      const R = vh / 2 / rad; // the drum's radius: the window's half-height is `max` degrees of it
      const mid = y + vh / 2;
      for (const it of items) {
        // -1 at the top edge of the window, 0 in the middle, 1 at the bottom edge
        const d = (it.top + it.h / 2 - mid) / (vh / 2);
        if (Math.abs(d) > 1.5) {
          if (it.on) {
            reset(it.el);
            it.on = false;
          }
          continue;
        }
        const k = Math.max(-1.2, Math.min(1.2, d));
        const turn = k * rad;
        const s = 1 - shrink * k * k;
        const along = (k * vh) / 2; // how far from the middle it would be on a flat page
        if (!it.on) {
          it.el.style.willChange = gecko
            ? "rotate, translate"
            : "scale, translate";
          if (gecko && it.el.parentElement)
            it.el.parentElement.style.perspective = "1400px";
          it.on = true;
        }
        if (gecko)
          it.el.style.rotate = `x ${((-turn * 180) / Math.PI).toFixed(2)}deg`;
        else
          it.el.style.scale = `${s.toFixed(4)} ${(s * Math.cos(turn)).toFixed(4)}`;
        it.el.style.translate = `0 ${(R * Math.sin(turn) - along).toFixed(1)}px`;
      }
      // keep going while the page moves or the lean is still settling
      if (still < 3 || skew !== 0) raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const collect = () => {
      for (const it of items) reset(it.el);
      items = [];
      if (vw < PHONE) return kick(); // phones: no drum, the lean still runs
      // the pinned elements, found once (the timeline is Tailwind's `sticky`)
      const pinned = Array.from(root.querySelectorAll<HTMLElement>(".sticky"));
      const isPinned = (el: Element) => pinned.includes(el as HTMLElement);
      const holdsPinned = (el: Element) =>
        pinned.some((p) => p !== el && el.contains(p));
      const found: Item[] = [];
      const visit = (el: HTMLElement, depth: number) => {
        if (isPinned(el)) return;
        const h = el.offsetHeight;
        const split = h > vh * 0.4 || holdsPinned(el); // smaller pieces read as a smoother drum
        if (split && el.children.length && depth < 6) {
          for (const c of Array.from(el.children))
            visit(c as HTMLElement, depth + 1);
          return;
        }
        if (!h || holdsPinned(el)) return;
        found.push({ el, top: pageTop(el), h, on: false });
      };
      for (const c of Array.from(root.children)) visit(c as HTMLElement, 0);
      items = found;
      kick();
    };

    let again = 0;
    const recollect = () => {
      window.clearTimeout(again);
      again = window.setTimeout(collect, 150);
    };
    // a real resize (the width, or a big height change such as turning the phone) re-measures; the
    // address bar sliding in and out (height only, by less than a fifth) is ignored
    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (w === vw && Math.abs(h - vh) < vh * 0.2) return;
      vw = w;
      vh = h;
      recollect();
    };
    const ro = new ResizeObserver(recollect); // the page's own height changing (images, fonts)
    let dead = false;
    const start = () => {
      if (dead) return;
      root.style.willChange = "transform"; // the lean moves the page as one layer, no repaint
      collect();
      ro.observe(root);
    };
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", onResize);
    // the first measure waits for a quiet moment, out of the way of the hero's intro
    const first = window.setTimeout(() => {
      if ("requestIdleCallback" in window)
        window.requestIdleCallback(start, { timeout: 1500 });
      else start();
    }, 300);

    return () => {
      dead = true;
      ro.disconnect();
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", onResize);
      window.clearTimeout(again);
      window.clearTimeout(first);
      cancelAnimationFrame(raf);
      for (const it of items) reset(it.el);
      root.style.transform = root.style.willChange = "";
    };
  }, []);

  return null;
}
