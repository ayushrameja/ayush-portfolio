"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ReactLenis, useLenis, type LenisRef } from "lenis/react";
import { cancelFrame, frame, useReducedMotion } from "framer-motion";
import { usePathname } from "next/navigation";
import "lenis/dist/lenis.css";

/** Where each page was scrolled to when a link on it was clicked (this page load only). */
const saved = new Map<string, number>();

/**
 * On a route change: Back/Forward returns to where you were on that page; a normal link lands at
 * the top, or on its #hash, without easing there from wherever the last page was.
 */
function RouteScroll() {
  const lenis = useLenis();
  const pathname = usePathname();
  const fromHistory = useRef(false);

  useEffect(() => {
    window.history.scrollRestoration = "manual";
    const remember = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (a?.getAttribute("href")?.startsWith("/")) saved.set(window.location.pathname, window.scrollY);
    };
    const onPop = () => {
      fromHistory.current = true;
    };
    document.addEventListener("click", remember, true);
    window.addEventListener("popstate", onPop);
    return () => {
      document.removeEventListener("click", remember, true);
      window.removeEventListener("popstate", onPop);
    };
  }, []);

  useEffect(() => {
    if (!lenis) return;
    const back = fromHistory.current;
    fromHistory.current = false;
    const y = saved.get(pathname);
    const hash = window.location.hash;
    const jump = () => {
      lenis.resize();
      if (back && y !== undefined) return lenis.scrollTo(y, { immediate: true, force: true });
      const el = hash ? document.getElementById(hash.slice(1)) : null;
      lenis.scrollTo(el ?? 0, { immediate: true, force: true });
    };
    // twice: as soon as the page is in, and again after late layout (fonts, images)
    const a = window.setTimeout(jump, 30);
    const b = window.setTimeout(jump, 300);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, [lenis, pathname]);
  return null;
}

/**
 * Smooth scrolling for the whole site (Lenis), driven from framer-motion's frame loop so the page
 * runs one animation frame for both. Touch screens keep their native scroll; reduced motion gets a
 * plain, unsmoothed wheel.
 */
export default function SmoothScroll({ children }: { children: ReactNode }) {
  const ref = useRef<LenisRef>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const update = ({ timestamp }: { timestamp: number }) => ref.current?.lenis?.raf(timestamp);
    frame.update(update, true);
    return () => cancelFrame(update);
  }, []);

  return (
    <ReactLenis
      root
      ref={ref}
      options={{ autoRaf: false, lerp: reduce ? 1 : 0.1, smoothWheel: !reduce, anchors: true }}
    >
      <RouteScroll />
      {children}
    </ReactLenis>
  );
}
