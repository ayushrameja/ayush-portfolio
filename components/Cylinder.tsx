"use client";

import { useEffect } from "react";

/** How far round the drum the top and bottom edges of the window are, in degrees (phones: less). */
const MAX_DEG = 58;
const MAX_DEG_PHONE = 44;

/**
 * The page under the hero, scrolled as if it were printed on a drum: blocks near the middle of the
 * window face you, full height; towards the top and bottom they turn away, so they get thinner (the
 * cosine of how far round the drum they are), a touch narrower, and bunch up towards the middle (on a
 * drum, what is far round shows at R·sin θ, not at its distance along the surface): a cylinder
 * turning under the glass.
 *
 * It works block by block: anything under 40% of the window tilts as one piece; anything taller, or
 * holding a pinned (sticky) element, is split into its children instead, so the career timeline
 * stays pinned. It uses the CSS `scale` and `translate` properties, not `transform`, because the reveal animations
 * (framer-motion) own `transform` on many of these blocks. Positions come from layout (offsetTop),
 * never from the squashed boxes, so the effect can't feed back on itself. Nothing moves with
 * reduced motion.
 */
export default function Cylinder() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.querySelector<HTMLElement>(".day");
    if (!root) return;

    type Item = { el: HTMLElement; top: number; h: number; on: boolean };
    let items: Item[] = [];

    const pageTop = (el: HTMLElement) => {
      let y = 0;
      for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) y += n.offsetTop;
      return y;
    };
    const sticky = (el: Element) => getComputedStyle(el).position === "sticky";
    const holdsSticky = (el: Element) => Array.from(el.querySelectorAll("*")).some(sticky);

    const collect = () => {
      for (const it of items) it.el.style.scale = it.el.style.translate = "";
      const vh = window.innerHeight;
      const found: Item[] = [];
      const visit = (el: HTMLElement, depth: number) => {
        if (sticky(el)) return;
        const tooTall = el.offsetHeight > vh * 0.4; // smaller pieces read as a smoother drum
        if ((tooTall || holdsSticky(el)) && el.children.length && depth < 6) {
          for (const c of Array.from(el.children)) visit(c as HTMLElement, depth + 1);
          return;
        }
        if (!el.offsetHeight || holdsSticky(el)) return;
        found.push({ el, top: pageTop(el), h: el.offsetHeight, on: false });
      };
      for (const c of Array.from(root.children)) visit(c as HTMLElement, 0);
      items = found;
      update();
    };

    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      const max = window.innerWidth < 768 ? MAX_DEG_PHONE : MAX_DEG;
      const mid = window.scrollY + vh / 2;
      const rad = (max * Math.PI) / 180;
      const R = vh / 2 / rad; // the drum's radius: the window's half-height is `max` degrees of it
      for (const it of items) {
        // -1 at the top edge of the window, 0 in the middle, 1 at the bottom edge
        const d = (it.top + it.h / 2 - mid) / (vh / 2);
        if (Math.abs(d) > 1.5) {
          if (it.on) {
            it.el.style.scale = it.el.style.translate = "";
            it.on = false;
          }
          continue;
        }
        const k = Math.max(-1.2, Math.min(1.2, d));
        const turn = k * rad;
        const s = 1 - 0.07 * k * k;
        const along = (k * vh) / 2; // how far from the middle it would be on a flat page
        it.el.style.scale = `${s.toFixed(4)} ${(s * Math.cos(turn)).toFixed(4)}`;
        it.el.style.translate = `0 ${(R * Math.sin(turn) - along).toFixed(1)}px`;
        it.on = true;
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    let again = 0;
    const recollect = () => {
      window.clearTimeout(again);
      again = window.setTimeout(collect, 120);
    };
    const ro = new ResizeObserver(recollect);
    ro.observe(root);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", recollect);
    collect();

    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", recollect);
      window.clearTimeout(again);
      cancelAnimationFrame(raf);
      for (const it of items) it.el.style.scale = it.el.style.translate = "";
    };
  }, []);

  return null;
}
