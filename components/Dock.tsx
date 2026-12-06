"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Logo from "@/components/Logo";

/** The sections of the home page, in order; the dock marks the one you are reading. */
const ITEMS = [
  { id: "intro", label: "About" },
  { id: "work", label: "Work" },
  { id: "career", label: "Career" },
  { id: "toolkit", label: "Toolkit" },
  { id: "contact", label: "Contact" },
] as const;

const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-paper/70";

/**
 * A dark tile bar at the bottom of the window (after the one on awwwards.com): the K in its own black
 * tile, a bordered tile per section with the one you are reading lit up, and a light tile for the
 * résumé. Where you are on the page, and a way to any section.
 * On the home page it waits until the hero has scrolled away; on a case page or the résumé it is
 * there from the start, with a single "Go back" in place of the section links.
 */
export default function Dock() {
  const pathname = usePathname();
  const router = useRouter();
  const home = pathname === "/";
  const reduce = useReducedMotion();
  const [past, setPast] = useState(false);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    if (!home) return;
    const onScroll = () => setPast(window.scrollY > window.innerHeight * 0.6);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    // whichever section crosses the middle of the window is the current one
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    ITEMS.forEach((i) => {
      const el = document.getElementById(i.id);
      if (el) io.observe(el);
    });
    return () => {
      window.removeEventListener("scroll", onScroll);
      io.disconnect();
    };
  }, [home]);

  const shown = !home || past;
  const current = home ? active : null;

  return (
    <AnimatePresence>
      {/* the page softens into a blur at the bottom edge, with a little shade, so the dock stands out */}
      {shown && (
        <motion.div
          key="edge"
          aria-hidden
          className="edge-blur"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
        >
          {Array.from({ length: 7 }, (_, i) => (
            <i key={i} />
          ))}
        </motion.div>
      )}
      {shown && (
        <motion.nav
          key="dock"
          aria-label="Sections"
          className="pointer-events-none fixed inset-x-0 bottom-[max(14px,env(safe-area-inset-bottom))] z-50 flex justify-center px-3"
          initial={{ y: reduce ? 0 : 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: reduce ? 0 : 80, opacity: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 28 }}
        >
          <div className="dock pointer-events-auto flex items-center gap-1.5 p-1.5">
            <Link
              href="/"
              aria-label="Ayush Kakkar, home"
              className={`dock-k hidden sm:flex ${FOCUS}`}
            >
              <Logo mark pod="fill-[#9db4cb]" />
            </Link>
            {!home ? (
              // off the home page the sections are a page away: one way back instead of five links
              <Link
                href={pathname.startsWith("/cases/") ? "/#work" : "/"}
                onClick={(e) => {
                  // came from this site? go back, so the home page keeps where you were
                  if (
                    document.referrer.startsWith(location.origin) &&
                    history.length > 1
                  ) {
                    e.preventDefault();
                    router.back();
                  }
                }}
                className={`dock-item flex gap-2 ${FOCUS}`}
              >
                <span aria-hidden>←</span>
                <span className="relative">Go back</span>
              </Link>
            ) : (
              <div className="flex items-center gap-1.5">
                {ITEMS.map((item) => {
                  const on = current === item.id;
                  // phones have room for four sections and the résumé: About goes (the hero is the about)
                  const cls = `dock-item ${on ? "is-on" : ""} ${item.id === "intro" ? "hidden sm:flex" : "flex"} ${FOCUS}`;
                  const inner = (
                    <>
                      {on && (
                        <motion.span
                          layoutId="dock-pill"
                          className="dock-lit"
                          transition={{
                            type: "spring",
                            stiffness: 380,
                            damping: 32,
                          }}
                        />
                      )}
                      <span className="relative">{item.label}</span>
                    </>
                  );
                  return (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      className={cls}
                      aria-current={on ? "true" : undefined}
                    >
                      {inner}
                    </a>
                  );
                })}
              </div>
            )}
            {pathname !== "/resume" && (
              <Link href="/resume" className={`dock-cta flex ${FOCUS}`}>
                Résumé
              </Link>
            )}
          </div>
        </motion.nav>
      )}
    </AnimatePresence>
  );
}
