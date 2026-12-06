"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { useLenis } from "lenis/react";
import { CASES } from "@/content/cases";
import { PROFILE } from "@/content/profile";
import { TapedPhoto } from "@/components/ui";
import {
  PALETTE,
  clusters,
  histogram,
  lanes,
  nameLayout,
  noise,
  plants,
  rng,
  stars,
  type Label,
  type Layout,
  type Rect,
} from "./layouts";

/**
 * Noise → Signal. One pinned canvas of a few thousand dots, each standing in for a log comment.
 * On load they swarm like static and settle into his name; as you scroll they re-sort into each case
 * study (clusters, lanes, trend lines, a histogram), then scatter into a calm field of stars.
 *
 * - Scroll position drives everything (no timers after the intro), read from the section's rect in
 *   one rAF loop that only runs while the section is on screen and something changed.
 * - Each scene holds still for a beat, then morphs, with every dot leaving on a small random delay.
 * - Captions are real DOM (readable, linkable); the dots are decoration (aria-hidden).
 * - Reduced motion: no intro swarm, and scenes cut instead of morphing.
 */
const SCENES = 6; // name, 4 cases, stars
const INTRO_MS = 2600;

const STEPS = [
  { n: "00", label: "Noise" },
  ...CASES.map((c) => ({ n: c.n, label: c.title.split(",")[0] })),
  { n: "05", label: "Signal" },
];

function smooth(t: number) {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

type Stages = { name: Rect; scene: Rect; narrow: boolean };
function stagesFor(vw: number, vh: number): Stages {
  const narrow = vw < 768;
  const pad = narrow ? 20 : Math.max(32, Math.min(64, vw * 0.04));
  if (narrow)
    return {
      narrow,
      name: { x: pad, y: vh * 0.13, w: vw - pad * 2, h: Math.min(vh * 0.25, (vw - pad * 2) * 0.62) },
      scene: { x: pad, y: 76, w: vw - pad * 2, h: vh * 0.5 - 76 },
    };
  return {
    narrow,
    name: { x: pad, y: vh * 0.15, w: Math.min(vw * 0.6, 900), h: vh * 0.42 },
    scene: { x: vw * 0.42, y: vh * 0.16, w: vw * 0.58 - pad, h: vh * 0.68 },
  };
}

export default function Story() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lenis = useLenis();

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const captions = Array.from(section.querySelectorAll<HTMLElement>("[data-scene]"));
    const steps = Array.from(section.querySelectorAll<HTMLElement>("[data-step]"));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let vw = 0;
    let vh = 0;
    let n = 0;
    let layouts: Layout[] = [];
    let start: Layout | null = null; // the noise the intro starts from
    let delay = new Float32Array(0);
    let stages: Stages | null = null;
    let fonts = { sans: "sans-serif", mono: "monospace" };
    let introStart = 0;
    let introDone = reduce;
    let raf = 0;
    let visible = true;
    let lastP = -1;
    let lastActive = -1;
    let dot = 2;
    let ready = false;

    const build = async () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      vw = window.innerWidth;
      vh = window.innerHeight;
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
      canvas.style.width = `${vw}px`;
      canvas.style.height = `${vh}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stages = stagesFor(vw, vh);
      n = stages.narrow ? 2600 : 5200;
      dot = stages.narrow ? 1.9 : 2.3;
      const css = getComputedStyle(document.body);
      fonts = {
        sans: css.fontFamily,
        mono: getComputedStyle(document.documentElement).getPropertyValue("--font-plex-mono").trim() || "monospace",
      };
      await document.fonts.ready;
      await document.fonts.load(`900 100px ${fonts.sans}`).catch(() => undefined);
      const lines = ["AYUSH", "KAKKAR"];
      layouts = [
        nameLayout(n, stages.name, vw, vh, fonts.sans, lines),
        clusters(n, stages.scene, vw, vh),
        lanes(n, stages.scene, vw, vh, stages.narrow),
        plants(n, stages.scene, vw, vh, stages.narrow),
        histogram(n, stages.scene, vw, vh),
        stars(n, vw, vh),
      ];
      start = noise(n, vw, vh);
      const r = rng(5);
      delay = Float32Array.from({ length: n }, () => r());
      ready = true;
      lastP = -1;
      if (!introStart) introStart = performance.now();
      kick();
    };

    const progress = () => {
      const rect = section.getBoundingClientRect();
      const travel = rect.height - vh;
      return Math.min(1, Math.max(0, -rect.top / travel)) * (SCENES - 1);
    };

    const drawLabels = (labels: Label[], alpha: number) => {
      if (alpha <= 0.01) return;
      ctx.globalAlpha = alpha;
      for (const l of labels) {
        ctx.font = `${l.weight ?? 500} ${l.size ?? 13}px ${l.mono ? fonts.mono : fonts.sans}`;
        ctx.textAlign = l.align ?? "left";
        ctx.fillStyle = PALETTE[l.color ?? 0];
        ctx.fillText(l.text, l.x, l.y);
      }
      ctx.globalAlpha = 1;
    };

    const frame = (now: number) => {
      raf = 0;
      if (!ready || !start) return;
      const P = progress();
      // nothing moved since the last frame: sleep until the next scroll/resize
      if (P === lastP && introDone) return;
      const q = introDone ? 1 : Math.min(1, (now - introStart) / INTRO_MS);
      if (q >= 1) introDone = true;
      lastP = P;

      const s0 = Math.min(SCENES - 1, Math.floor(P));
      const s1 = Math.min(SCENES - 1, s0 + 1);
      const f = P - s0;
      // hold the scene for a beat at each end, morph in the middle
      const t = reduce ? (f < 0.5 ? 0 : 1) : smooth((f - 0.18) / 0.64);
      const A = layouts[s0];
      const B = layouts[s1];

      ctx.clearRect(0, 0, vw, vh);
      const half = dot / 2;
      // draw grouped by colour (one fillStyle per group), alpha per dot
      for (let c = 0; c < PALETTE.length; c++) {
        ctx.fillStyle = PALETTE[c];
        for (let i = 0; i < n; i++) {
          const ti = reduce ? t : smooth(t * 1.6 - delay[i] * 0.6);
          const col = ti < 0.5 ? A.c[i] : B.c[i];
          // the intro: scene 0 itself is still forming out of the noise
          let ax = A.x[i];
          let ay = A.y[i];
          let aa = A.a[i];
          let ac = col;
          if (s0 === 0 && q < 1) {
            const qi = smooth(q * 1.5 - delay[i] * 0.5);
            ax = start.x[i] + (ax - start.x[i]) * qi;
            ay = start.y[i] + (ay - start.y[i]) * qi;
            aa = start.a[i] + (aa - start.a[i]) * qi;
            if (qi < 0.5 && ti < 0.5) ac = start.c[i];
          }
          if (ac !== c) continue;
          const x = ax + (B.x[i] - ax) * ti;
          const y = ay + (B.y[i] - ay) * ti;
          const a = aa + (B.a[i] - aa) * ti;
          if (a < 0.02) continue;
          ctx.globalAlpha = a;
          ctx.fillRect(x - half, y - half, dot, dot);
        }
      }
      ctx.globalAlpha = 1;

      // labels for the scene(s) on screen
      for (let s = 1; s < SCENES - 1; s++) drawLabels(layouts[s].labels, 1 - Math.abs(P - s) * 2.4);

      // captions: each fades in around its scene
      captions.forEach((el, s) => {
        const d = P - s;
        const w = s === 0 ? Math.max(0, 1 - Math.max(0, d) * 2.6) * (reduce ? 1 : smooth((q - 0.45) / 0.4)) : Math.max(0, 1 - Math.abs(d) * 2.6);
        el.style.opacity = w.toFixed(3);
        el.style.transform = `translateY(${(reduce ? 0 : -d * 28).toFixed(1)}px)`;
        el.style.visibility = w < 0.02 ? "hidden" : "visible";
        el.style.pointerEvents = w > 0.6 ? "auto" : "none";
      });
      const active = Math.round(P);
      if (active !== lastActive) {
        lastActive = active;
        steps.forEach((b, s) => {
          b.dataset.active = String(s === active);
          if (s === active) b.setAttribute("aria-current", "step");
          else b.removeAttribute("aria-current");
        });
      }

      if (!introDone || visible) kick();
    };

    function kick() {
      if (!raf) raf = requestAnimationFrame(frame);
    }

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) kick();
    });
    io.observe(section);

    let t: number | undefined;
    const onResize = () => {
      window.clearTimeout(t);
      t = window.setTimeout(() => {
        // phones fire resize when the URL bar slides; only rebuild on real size changes
        if (Math.abs(window.innerWidth - vw) > 2 || Math.abs(window.innerHeight - vh) > 120) void build();
      }, 160);
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", kick, { passive: true });
    void build();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", kick);
      window.clearTimeout(t);
    };
  }, []);

  /** jump to a scene (the rail) */
  const goTo = (s: number) => {
    const el = sectionRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const y = top + (s / (SCENES - 1)) * (el.offsetHeight - window.innerHeight);
    if (lenis) lenis.scrollTo(y, { duration: 1.4 });
    else window.scrollTo({ top: y });
  };

  return (
    <section ref={sectionRef} id="story" aria-labelledby="hero-name" className="relative" style={{ height: `${100 + (SCENES - 1) * 130}vh` }}>
      <div className="sticky top-0 h-dvh overflow-clip">
        <canvas ref={canvasRef} aria-hidden className="absolute inset-0" />

        {/* 00 · hero */}
        <div data-scene="0" className="pointer-events-none absolute inset-0" style={{ opacity: 0 }}>
          <h1 id="hero-name" className="sr-only">
            {PROFILE.name}, {PROFILE.role}
          </h1>
          <div className="absolute inset-x-5 top-[41%] md:left-[max(32px,min(64px,4vw))] md:right-auto md:top-[60%] md:max-w-[min(56vw,820px)]">
            <p className="flex flex-wrap items-baseline gap-x-3 text-2xl font-bold tracking-tight md:text-3xl">
              <span className="relative isolate">
                {PROFILE.role}
                <span aria-hidden className="absolute inset-x-[-4px] bottom-0.5 -z-10 h-3 -rotate-1 bg-signal/25" />
              </span>
              <span className="label text-muted">
                {PROFILE.credential} · {PROFILE.location}
              </span>
            </p>
            <p className="mt-3 max-w-xl text-lg leading-relaxed text-ink-2">
              {PROFILE.line} <span className="text-ink">{PROFILE.now}</span>
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href="#contact" className="group inline-flex items-center gap-2.5 rounded-md bg-signal px-5 py-3 font-semibold text-white shadow-[0_10px_24px_-12px_rgba(232,73,44,.9)] transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-signal-dark">
                Get in touch
                <span aria-hidden className="size-1.5 rounded-full bg-white transition-transform group-hover:scale-150" />
              </a>
              <a href="#cases" className="inline-flex items-center rounded-md border-2 border-ink bg-paper/70 px-5 py-2.5 font-semibold transition-colors hover:bg-ink hover:text-paper">
                Skip to the case files
              </a>
            </div>
          </div>
          {/* the photo, taped in beside the name (wide screens) */}
          <div className="absolute right-[max(32px,4vw)] top-[15%] hidden w-[min(26vw,340px)] md:block">
            <TapedPhoto
              src="/photos/graduation.jpg"
              alt="Ayush Kakkar smiling in a navy blazer at his University of Windsor graduation"
              width={840}
              height={1440}
              priority
              tilt={2.5}
              objectPosition="50% 12%"
              sizes="340px"
              caption={
                <>
                  MEng, done <span className="text-signal">✓</span>
                  <span className="ml-2 text-base text-muted">Univ. of Windsor</span>
                </>
              }
            />
          </div>
          <p className="label absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap text-muted">
            <span aria-hidden className="inline-block size-1.5 animate-bounce rounded-full bg-signal" />
            Scroll: watch the noise sort itself out
          </p>
        </div>

        {/* 01–04 · the cases */}
        {CASES.map((c) => (
          <Caption key={c.slug}>
            <p className="label flex flex-wrap items-center gap-x-3 gap-y-1 text-muted">
              <span className="text-signal">Case {c.n}</span>
              <span aria-hidden className="h-px w-6 bg-rule" />
              <span>
                {c.org} · {c.when}
              </span>
            </p>
            <h2 className="mt-3 text-[clamp(1.9rem,3.6vw,3.3rem)] font-black leading-[0.98] tracking-[-0.035em]">{c.title}</h2>
            <p className="mt-3 text-[1.05rem] leading-relaxed text-ink-2 md:text-lg">{c.line}</p>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
              <Link
                href={`/cases/${c.slug}`}
                className="group inline-flex items-center gap-2 rounded-md bg-ink px-4 py-2.5 font-semibold text-paper transition-colors hover:bg-signal"
              >
                Open the case
                <span aria-hidden className="transition-transform group-hover:translate-x-1">
                  →
                </span>
              </Link>
              <span className="label text-muted">Illustrative · sample data</span>
            </div>
          </Caption>
        ))}

        {/* 05 · signal */}
        <div data-scene="5" className="pointer-events-none absolute inset-0 grid place-items-center px-5 text-center" style={{ opacity: 0 }}>
          <div className="max-w-2xl">
            <p className="label text-signal">05 · Signal</p>
            <h2 className="mt-4 text-[clamp(2.6rem,7vw,5.6rem)] font-black leading-[0.92] tracking-[-0.045em]">
              Noise in.
              <br />
              <span className="text-signal">Decisions out.</span>
            </h2>
            <p className="mx-auto mt-5 max-w-md text-lg text-ink-2">
              Four problems, each solved by finding the pattern in the noise. The log, the full write-ups and the spec sheet are below.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <a href="#log" className="inline-flex items-center rounded-md border-2 border-ink bg-paper/80 px-5 py-2.5 font-semibold transition-colors hover:bg-ink hover:text-paper">
                Read the log
              </a>
              <a href="#contact" className="inline-flex items-center rounded-md bg-signal px-5 py-3 font-semibold text-white transition-colors hover:bg-signal-dark">
                Get in touch
              </a>
            </div>
          </div>
        </div>

        {/* progress rail: where you are in the story, click to jump (wide screens) */}
        <nav aria-label="Story scenes" className="absolute right-[max(16px,1.6vw)] top-1/2 hidden -translate-y-1/2 flex-col gap-1 lg:flex">
          {STEPS.map((st, s) => (
            <button
              key={st.n + s}
              data-step
              type="button"
              onClick={() => goTo(s)}
              data-active="false"
              className="group/step flex cursor-pointer items-center justify-end gap-2.5 py-1 text-right data-[active=true]:text-signal"
            >
              <span className="label max-w-0 overflow-hidden whitespace-nowrap text-ink-2 opacity-0 transition-all duration-300 group-hover/step:max-w-[14rem] group-hover/step:opacity-100 group-data-[active=true]/step:max-w-[14rem] group-data-[active=true]/step:text-signal group-data-[active=true]/step:opacity-100">
                {st.label}
              </span>
              <span aria-hidden className="h-[3px] w-4 rounded-full bg-ink/25 transition-all duration-300 group-hover/step:bg-ink/60 group-data-[active=true]/step:w-8 group-data-[active=true]/step:bg-signal" />
              <span className="sr-only">{`Scene ${st.n}`}</span>
            </button>
          ))}
        </nav>
      </div>
    </section>
  );
}

/** A case caption: left column on wide screens, under the dots on phones. */
function Caption({ children }: { children: ReactNode }) {
  return (
    <div
      data-scene
      className="pointer-events-none absolute inset-x-5 bottom-[max(24px,4dvh)] top-auto md:bottom-auto md:left-[max(32px,4vw)] md:right-auto md:top-1/2 md:w-[min(34vw,460px)] md:-translate-y-1/2"
      style={{ opacity: 0 }}
    >
      <div className="rounded-lg bg-paper/80 p-1 backdrop-blur-[2px] md:bg-transparent md:p-0 md:backdrop-blur-none">{children}</div>
    </div>
  );
}
