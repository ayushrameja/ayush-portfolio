"use client";

import type { PointerEvent, ReactNode } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";

const SPRING = { stiffness: 220, damping: 18, mass: 0.5 };

/**
 * A primary button that leans toward the cursor, its label a little further than its body. Mouse
 * only: touch, keyboard and reduced motion get the same button, standing still.
 */
export default function Magnet({
  href,
  children,
  variant = "ink",
  external = false,
  className = "",
}: {
  href: string;
  children: ReactNode;
  variant?: "ink" | "line";
  external?: boolean;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const lmx = useMotionValue(0);
  const lmy = useMotionValue(0);
  const x = useSpring(mx, SPRING);
  const y = useSpring(my, SPRING);
  const lx = useSpring(lmx, SPRING);
  const ly = useSpring(lmy, SPRING);

  const move = (e: PointerEvent<HTMLElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    mx.set(dx * 0.22);
    my.set(dy * 0.3);
    lmx.set(dx * 0.1);
    lmy.set(dy * 0.14);
  };
  const leave = () => {
    for (const v of [mx, my, lmx, lmy]) v.set(0);
  };

  return (
    <motion.span className={`inline-block ${className}`} style={{ x, y }} onPointerMove={move} onPointerLeave={leave}>
      <a
        href={href}
        {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
        className={`btn w-full ${variant === "ink" ? "btn-ink" : "btn-line"}`}
      >
        <motion.span className="inline-flex items-center gap-2.5" style={{ x: lx, y: ly }}>
          {children}
        </motion.span>
      </a>
    </motion.span>
  );
}
