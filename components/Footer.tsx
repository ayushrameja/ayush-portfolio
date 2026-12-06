"use client";

import Link from "next/link";
import { useReducedMotion } from "framer-motion";
import { useLenis } from "lenis/react";
import { PROFILE } from "@/content/profile";
import DotMorph from "./DotMorph";
import Logo from "./Logo";

const LINK = "draw w-fit text-ink-2 transition-colors hover:text-ink";
const SECTIONS = [
  { href: "/#intro", label: "Raw input" },
  { href: "/#work", label: "Work" },
  { href: "/#career", label: "Career" },
  { href: "/#toolkit", label: "Toolkit" },
  { href: "/#contact", label: "Contact" },
];

/**
 * The foot of the page, under a clear sky. A bookend to the hero: there the dots became his
 * portrait; here the last of the noise gathers into his name as the page runs out.
 */
export default function Footer({ year }: { year: number }) {
  const lenis = useLenis();
  const reduce = useReducedMotion();
  const toTop = () =>
    lenis ? lenis.scrollTo(0, { duration: reduce ? 0 : 1.8 }) : window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });

  return (
    <footer className="px-[var(--pad)] pb-[max(20px,env(safe-area-inset-bottom))] pt-14 text-[0.95rem]">
      <div className="mx-auto max-w-7xl border-t border-ink/30 pt-10">
        <div className="grid grid-cols-2 gap-x-8 gap-y-10 md:grid-cols-[1.4fr_1fr_1fr_1.4fr]">
          <div className="col-span-2 md:col-span-1">
            <Link href="/" aria-label={`${PROFILE.name}, home`} className="inline-block text-[1.45rem]">
              <Logo />
            </Link>
            <p className="label mt-3 text-ink-2">
              {PROFILE.role} · {PROFILE.location}
            </p>
          </div>
          <nav aria-label="Footer" className="flex flex-col gap-2.5">
            <p className="label mb-2 text-ink-2">Pipeline</p>
            {SECTIONS.map((s, i) => (
              <Link key={s.href} href={s.href} className={LINK}>
                <span className="mr-2.5 font-mono text-[11px] tabular-nums text-ink-2">0{i + 1}</span>
                {s.label}
              </Link>
            ))}
          </nav>
          <div className="flex flex-col gap-2.5">
            <p className="label mb-2 text-ink-2">Elsewhere</p>
            <a href={`mailto:${PROFILE.email}`} className={LINK}>
              Email
            </a>
            <a href={PROFILE.linkedin} target="_blank" rel="noreferrer" className={LINK}>
              LinkedIn ↗
            </a>
          </div>
          <div className="col-span-2 flex flex-col gap-2.5 text-ink-2 md:col-span-1">
            <p className="label mb-2">Colophon</p>
            <p>Images made with AI.</p>
            <p>Charts use sample data.</p>
          </div>
        </div>

        {/* Fig. 04: the name, out of the noise */}
        <DotMorph shape="text" text={PROFILE.name} className="mt-14 h-[62vw] sm:h-[17.5vw]" />

        <div className="label mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 text-ink-2">
          <span>
            © {year} {PROFILE.name}
          </span>
          <span aria-hidden className="hidden md:inline">
            Fig. 04 · n = 1
          </span>
          <button type="button" onClick={toTop} className="group flex cursor-pointer items-center gap-2.5 uppercase tracking-[inherit] text-ink">
            <span aria-hidden className="size-1.5 rounded-full bg-ink transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)] group-hover:-translate-y-1.5 motion-reduce:transform-none" />
            <span className="draw">Back to the top</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
