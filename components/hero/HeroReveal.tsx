"use client";

/*
 * The hero: "noise to signal".
 *
 *   loading : a pale daylight sky used as a scatter plot. A few thousand dots start as noise and
 *             settle into a sample as the images load, while a real k-means runs on them: centroid
 *             reticles hunt and lock, the readout counts iterations and inertia. The loading
 *             progress is the denoising.
 *   tilt    : the camera tilts down and the dots fall with it, stacking on the roofline read from
 *             the photograph: for a moment the Toronto skyline is a dot histogram, then a picture.
 *   plot    : the dots let go of the skyline and gather into a stipple of him (sampled from the
 *             cut-out), the one data point this page is about.
 *   reveal  : the photograph resolves through the stipple and comes alive (the scene behind him is
 *             a short video loop; he is the still cut-out on top, so his face never changes). His
 *             name decodes out of data glyphs, big, over the still photo; then he steps in front
 *             of it, and the outline of the letters he hides lingers on him for a moment.
 *
 * Plays once per browser session, a click or tap skips it, and with reduced motion (or on a repeat
 * visit) there is no canvas and no tilt, only a short fade. One frame loop (framer-motion's) drives
 * all of it and stops when the intro is over. Paths, sizes, timings and anchors: ./config.ts.
 */

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  AnimatePresence,
  cancelFrame,
  cubicBezier,
  frame,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "framer-motion";
import Link from "next/link";
import { PROFILE, STATS } from "@/content/profile";
import type { HeroMedia, Still } from "./media";
import Logo from "@/components/Logo";
import Magnet from "@/components/Magnet";
import Decode from "./Decode";
import { Field, readFigure, readRoofline, type Layout, type Stage } from "./field";
import {
  FIELD,
  FRONT_S,
  HOLD_S,
  LOCK_S,
  MAX_LOADING_MS,
  MIN_LOADING_MS,
  NAME_DELAY_S,
  NAME_FULL_S,
  PLACE,
  PLOT_S,
  PORTRAIT_QUERY,
  RESOLVE_S,
  SEAM,
  SESSION_KEY,
  SKY_H,
  SKYLINE,
  START_TILT_DEG,
  TILT_S,
  TOWER,
  TRACE_FADE_S,
  TRACE_HOLD_S,
  TRAVEL,
} from "./config";

type Phase = "loading" | "tilt" | "plot" | "reveal";
/** full = the whole sequence; quick = reduced motion, a repeat visit, or skipped: a short fade. */
type Mode = "full" | "quick";

const CAMERA = cubicBezier(0.65, 0, 0.35, 1);
const OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];
const FOCUS =
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink";

/** Registration marks low in the sky, in % of the screen: something for the camera to move past once the chart has left. */
const MARKS: [number, number][] = [
  [26, 104],
  [74, 104],
  [50, 132],
  [26, 158],
  [74, 158],
];

const [FIRST_NAME, ...REST_NAME] = PROFILE.name.split(" ");
const LAST_NAME = REST_NAME.join(" ");

/**
 * Where the scatter and the photo sit, in CSS pixels. The photo's box is read from the page (the
 * finished photograph's own cover box), so the stylesheet alone decides how the picture is framed.
 */
function measure(section: HTMLElement, box: HTMLElement | null, portrait: boolean): Layout {
  const w = section.clientWidth;
  const h = section.clientHeight;
  const cover = box
    ? { x: box.offsetLeft, y: box.offsetTop, w: box.offsetWidth, h: box.offsetHeight }
    : { x: 0, y: 0, w, h };
  const pad = Math.min(48, Math.max(20, w * 0.032));
  const left = portrait ? pad + 20 : Math.max(pad + 22, w * 0.12);
  const right = portrait ? w - 62 : w - Math.max(120, w * 0.13);
  const plot = portrait
    ? { x: left, y: h * 0.155, w: right - left, h: h * 0.275 } // above the tilt reading
    : { x: left, y: h * 0.23, w: right - left, h: h * 0.45 };
  return { w, h, plot, cover, travel: (TRAVEL / 100) * h };
}

/** Tilt scale: one tick per degree from above the start down past the horizon. */
const TICKS = Array.from({ length: START_TILT_DEG + 13 }, (_, i) => START_TILT_DEG + 6 - i);
const tickTop = (deg: number) => 50 + TRAVEL * (1 - deg / START_TILT_DEG);

// ── small subscriptions (no state set inside effects) ────────────────────────────────────────────
const subscribeMinute = (cb: () => void) => {
  const t = window.setInterval(cb, 10_000);
  return () => window.clearInterval(t);
};
const currentMinute = () => Math.floor(Date.now() / 60_000);
const noMinute = () => 0;

const subscribePortrait = (cb: () => void) => {
  const mq = window.matchMedia(PORTRAIT_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const isPortrait = () => window.matchMedia(PORTRAIT_QUERY).matches;
const notPortrait = () => false;

/** Toronto's time for the corner readout, from the minute the clock store hands back. */
const TORONTO_TIME = new Intl.DateTimeFormat("en-CA", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: PLACE.timeZone,
});

function seenThisSession(): boolean {
  try {
    return window.sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    return false;
  }
}
function rememberSeen() {
  try {
    window.sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    /* private mode: it simply plays again next time */
  }
}

/** One still, already resized for the screen by the image optimiser (see media.ts). */
function Photo({
  still,
  tall,
  alt = "",
  eager,
  className = "",
  imgRef,
  onLoad,
}: {
  still: Still;
  /** the picture for portrait windows, if it differs */
  tall?: Still;
  alt?: string;
  eager?: boolean;
  className?: string;
  imgRef?: (el: HTMLImageElement | null) => void;
  onLoad?: () => void;
}) {
  return (
    <picture>
      {tall && <source media={PORTRAIT_QUERY} srcSet={tall.srcSet} sizes={tall.sizes} />}
      <img
        ref={imgRef}
        src={still.src}
        srcSet={still.srcSet}
        sizes={still.sizes}
        alt={alt}
        decoding="async"
        loading="eager"
        fetchPriority={eager ? "high" : "auto"}
        draggable={false}
        onLoad={onLoad}
        className={`absolute inset-0 h-full w-full object-cover ${className}`}
      />
    </picture>
  );
}

/**
 * His name, big. `trace` is the same name as a thin outline only (drawn over him, see Living).
 * Every letter of the solid one keeps its final width while it decodes, so the two always line up.
 */
function BigName({
  rows,
  trace = false,
  delay = 0,
  duration = 0.95,
  still = false,
}: {
  rows: string[];
  trace?: boolean;
  delay?: number;
  duration?: number;
  still?: boolean;
}) {
  return (
    <div aria-hidden className={`hero-bigname font-display ${trace ? "hero-bigname-trace" : ""}`}>
      {rows.map((row, i) => (
        <span key={row} className="block">
          {trace ? row : <Decode text={row} still={still} delay={delay + i * 0.3} duration={duration} />}
        </span>
      ))}
    </div>
  );
}

/**
 * The living photo, in layers: the moving empty scene, then his name (`behind`), then the still
 * cut-out of him, then (`trace`) the outline of the letters he hides, masked to his shape.
 *
 * Until `front`, only the still photo and the name show, so the name reads whole. Then the cut-out
 * fades up over the still (the same pixels, so all that changes is that he is now in front of his
 * name), and only once he is fully there does the moving scene join underneath, so he can never be
 * missing for a frame. If the video fails (or with reduced motion) the still scene simply stays.
 * The cut-out is loaded from the start: the intro samples it for the stipple.
 */
function Living({
  video,
  cutout,
  play,
  still,
  front,
  at,
  behind,
  trace,
  cutoutRef,
}: {
  video: string;
  cutout: Still;
  play: boolean;
  still: boolean;
  front: boolean;
  /** seconds after `front` before he steps forward */
  at: number;
  behind?: ReactNode;
  trace?: ReactNode;
  cutoutRef: (el: HTMLImageElement | null) => void;
}) {
  const [canPlay, setCanPlay] = useState(false);
  const [cutoutIn, setCutoutIn] = useState(false);
  const [failed, setFailed] = useState(false);
  const moving = play && !still && !failed;
  const show = front && cutoutIn;
  const off = { duration: 0.01 };
  const traceT = FRONT_S + TRACE_HOLD_S + TRACE_FADE_S;
  return (
    <>
      {moving && (
        <motion.video
          aria-hidden
          src={video}
          muted
          loop
          playsInline
          autoPlay
          preload="auto"
          disablePictureInPicture
          onCanPlay={() => setCanPlay(true)}
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover"
          initial={{ opacity: 0 }}
          animate={{ opacity: show && canPlay ? 1 : 0 }}
          transition={show ? { duration: 0.9, delay: at + FRONT_S } : off}
        />
      )}
      {behind}
      <motion.div
        aria-hidden
        className="absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: show ? 1 : 0 }}
        transition={show ? { duration: still ? 0.5 : FRONT_S, ease: "easeOut", delay: at } : off}
      >
        <Photo still={cutout} imgRef={cutoutRef} onLoad={() => setCutoutIn(true)} />
      </motion.div>
      {trace && show && (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            WebkitMaskImage: `url(${cutout.src})`,
            maskImage: `url(${cutout.src})`,
            WebkitMaskSize: "100% 100%",
            maskSize: "100% 100%",
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 1, 0] }}
          transition={{
            duration: traceT,
            times: [0, FRONT_S / traceT, (FRONT_S + TRACE_HOLD_S) / traceT, 1],
            ease: "easeInOut",
            delay: at,
          }}
        >
          {trace}
        </motion.div>
      )}
    </>
  );
}

export default function HeroReveal({ media }: { media: HeroMedia }) {
  const reduce = useReducedMotion() ?? false;
  const [phase, setPhase] = useState<Phase>("loading");
  const [mode, setMode] = useState<Mode>("full");
  const [run] = useState(0); // keys the reveal's pieces
  const [charting, setCharting] = useState(false); // the scatter is running (not on a quick entry)

  const portrait = useSyncExternalStore(subscribePortrait, isPortrait, notPortrait);
  const minute = useSyncExternalStore(subscribeMinute, currentMinute, noMinute);
  const onClient = minute !== 0;

  const progress = useMotionValue(0); // 0..1, loading
  const tilt = useMotionValue(0); // 0 = looking up at the sky, 1 = on the scene
  const status = useMotionValue("Loading");
  const iterText = useMotionValue("000");
  const inertiaText = useMotionValue("0.0000");

  const columnY = useTransform(tilt, (v) => `${(-v * TRAVEL).toFixed(3)}cqh`);
  const tiltText = useTransform(
    tilt,
    (v) => `+${String(Math.round(START_TILT_DEG * (1 - v))).padStart(2, "0")}°`,
  );

  const reduceRef = useRef(reduce);
  useEffect(() => {
    reduceRef.current = reduce;
  }, [reduce]);

  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const coverRef = useRef<HTMLDivElement>(null);
  const halt = useRef<(() => void) | null>(null);
  const imgs = useRef<{
    sky?: HTMLImageElement | null;
    scene?: HTMLImageElement | null;
    hero?: HTMLImageElement | null;
    cutout?: HTMLImageElement | null;
  }>({});
  const ratio = media.ratio;
  const hasLiving = Boolean(media.living && media.livingMobile);

  /*
   * The whole intro, on one clock. `clock` only advances while frames are drawn, so a hidden tab
   * pauses it. The shown progress is the slower of "time passed" and "images actually loaded".
   */
  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;
    const quick = reduceRef.current || (run === 0 && seenThisSession());
    const g = quick ? null : canvas.getContext("2d");
    const started = performance.now();
    progress.set(0);
    tilt.set(0);
    status.set(quick ? "Loading" : "Clustering noise 000%");
    iterText.set("000");
    inertiaText.set("0.0000");

    let stage: Stage = "load";
    let over = false;
    let clockS = 0; // seconds of frames drawn
    let t0 = 0; // when the current stage began
    let lastStep = 0;
    let lockAt = -1;
    let announced = false;
    let told = false;
    let wasPortrait = isPortrait(); // asked directly: on the first run the hydrated value is not in yet
    let L = measure(section, coverRef.current, wasPortrait);
    let got = { roof: false, figure: false };

    const field = g
      ? new Field(
          FIELD.points[wasPortrait ? "portrait" : "landscape"],
          FIELD.clusters[wasPortrait ? "portrait" : "landscape"],
          wasPortrait,
        )
      : null;
    field?.setFont(getComputedStyle(canvas).fontFamily);
    field?.layout(L);

    const resize = () => {
      const now = isPortrait();
      L = measure(section, coverRef.current, now);
      if (!g || !field) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(L.w * dpr);
      canvas.height = Math.round(L.h * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (now !== wasPortrait) {
        // the other photo is on screen now: read the skyline and the figure again
        wasPortrait = now;
        got = { roof: false, figure: false };
        field.setRoofline(null, 0);
        field.setFigure(null);
      }
      field.layout(L);
    };
    resize();
    const watcher = new ResizeObserver(resize);
    watcher.observe(section);

    /** Reads the skyline and his outline from the pictures, as soon as each has arrived. */
    const read = () => {
      if (!field || (got.roof && got.figure)) return;
      const key = wasPortrait ? "portrait" : "landscape";
      let fresh = false;
      const scene = imgs.current.scene;
      if (!got.roof && scene?.complete) {
        const roof = readRoofline(scene, SKYLINE[key]);
        if (roof) {
          field.setRoofline(roof, SKYLINE[key].water);
          got.roof = fresh = true;
        }
      }
      const cutout = imgs.current.cutout;
      if (!got.figure && cutout?.complete) {
        const figure = readFigure(cutout);
        if (figure) {
          field.setFigure(figure);
          got.figure = fresh = true;
        }
      }
      if (fresh) field.layout(L);
    };

    const stop = () => {
      over = true;
      cancelFrame(tick);
      g?.clearRect(0, 0, L.w, L.h);
    };

    function tick({ delta }: { delta: number }) {
      if (over || document.hidden) return;
      const dt = Math.min(delta, 100) / 1000;
      clockS += dt;
      const elapsed = performance.now() - started;

      if (stage === "load") {
        const { sky, scene, hero, cutout } = imgs.current;
        const wanted = quick ? [hero] : hasLiving ? [sky, scene, hero, cutout] : [sky, scene, hero];
        const loaded = wanted.filter((el) => !el || el.complete).length / wanted.length;
        const t = quick ? 1 : Math.min(1, (clockS * 1000) / MIN_LOADING_MS);
        const eased = t * t * (3 - 2 * t);
        const ready = loaded === 1 || elapsed > MAX_LOADING_MS;
        const shown = lockAt >= 0 ? 1 : ready ? eased : Math.min(eased, 0.08 + loaded * 0.84);
        progress.set(shown);

        if (!told) {
          told = true;
          setCharting(Boolean(field));
        }
        if (!field) {
          if (shown >= 1) {
            over = true;
            cancelFrame(tick);
            setMode("quick");
            setPhase("reveal");
          }
          return;
        }

        read();
        field.place(shown, clockS);
        const due = (clockS - lastStep) * 1000 >= (lockAt >= 0 ? 60 : FIELD.stepMs);
        if (due && !field.converged) {
          lastStep = clockS;
          const moved = field.step();
          if (lockAt >= 0 && moved < 0.0015) field.converged = true;
          iterText.set(String(field.iter).padStart(3, "0"));
          inertiaText.set(field.inertia.toFixed(4));
        }
        if (shown >= 1 && lockAt < 0) lockAt = clockS;
        if (lockAt < 0) {
          status.set(`Clustering noise ${String(Math.round(shown * 100)).padStart(3, "0")}%`);
        } else {
          // the dots have stopped moving: let k-means finish, then hold on the locked reticles
          if (field.converged && !announced) {
            announced = true;
            status.set(`Converged in ${field.iter} iterations`);
          }
          if (clockS - lockAt >= LOCK_S && (field.converged || clockS - lockAt > LOCK_S * 3)) {
            read();
            field.layout(L); // the clusters are final now: assign each one its stretch of skyline
            stage = "tilt";
            t0 = clockS;
            status.set("Projecting onto the skyline");
            setPhase("tilt");
          }
        }
        const lock = lockAt < 0 || !field.converged ? 0 : (clockS - lockAt) / (LOCK_S * 0.6);
        field.draw(g!, L, { stage, time: clockS, progress: shown, lock, tilt: 0, cam: 0, plot: 0, fade: 0 }, dt);
        return;
      }

      if (!field || !g) return;
      const base = { time: clockS, progress: 1, lock: 1, tilt: 1, cam: 1, plot: 0, fade: 0 };

      if (stage === "tilt") {
        const t = Math.min(1, (clockS - t0) / TILT_S);
        const cam = CAMERA(t);
        tilt.set(cam);
        field.draw(g, L, { ...base, stage, tilt: t, cam }, dt);
        if (t >= 1) {
          t0 = clockS;
          if (field.hasFigure) {
            stage = "plot";
            status.set("Plotting n = 1");
            setPhase("plot");
          } else {
            stage = "resolve";
            setPhase("reveal");
          }
        }
        return;
      }

      if (stage === "plot") {
        const t = Math.min(1, Math.max(0, clockS - t0 - HOLD_S) / PLOT_S);
        field.draw(g, L, { ...base, stage, plot: t }, dt);
        if (t >= 1) {
          stage = "resolve";
          t0 = clockS;
          setPhase("reveal");
        }
        return;
      }

      const t = Math.min(1, (clockS - t0) / RESOLVE_S);
      field.draw(g, L, { ...base, stage, plot: 1, fade: t }, dt);
      if (t >= 1) stop();
    }

    frame.update(tick, true);
    halt.current = stop;
    return () => {
      stop();
      watcher.disconnect();
      halt.current = null;
    };
  }, [run, hasLiving, progress, tilt, status, iterText, inertiaText]);

  useEffect(() => {
    if (phase === "reveal") rememberSeen();
  }, [phase]);

  const skip = useCallback(() => {
    halt.current?.();
    setMode("quick");
    setPhase("reveal");
  }, []);

  const revealed = phase === "reveal";
  const quick = mode === "quick";
  const nameDelay = quick ? 0.12 : NAME_DELAY_S;
  const living = portrait ? media.livingMobile : media.living;
  const points = FIELD.points[portrait ? "portrait" : "landscape"].toLocaleString("en-CA");
  const clusters = FIELD.clusters[portrait ? "portrait" : "landscape"];
  const fade = (delay: number, y = 12) => ({
    initial: { opacity: 0, y: reduce ? 0 : y },
    animate: { opacity: 1, y: 0 },
    transition: { duration: quick ? 0.5 : 0.9, ease: OUT, delay: quick ? Math.min(delay, 0.35) : delay },
  });
  // His name behind him: one line on wide screens, first and last name stacked on phones
  const nameRows = portrait ? [FIRST_NAME, LAST_NAME] : [PROFILE.name];
  const name = (
    <BigName rows={nameRows} still={reduce} delay={quick ? 0.1 : nameDelay} duration={quick ? 0.5 : 0.95} />
  );
  // when he steps in front of it: once it has read whole for a moment
  const frontAt = quick ? 0.9 : nameDelay + NAME_FULL_S;

  const vars = {
    "--ratio-l": ratio.landscape.toFixed(5),
    "--ratio-p": ratio.portrait.toFixed(5),
  } as CSSProperties;

  const actions = (
    <motion.div className="hero-actions mt-5 flex flex-wrap items-center gap-2.5" {...fade(nameDelay + 0.9)}>
      <Magnet href={`mailto:${PROFILE.email}`}>
        Get in touch <span aria-hidden>→</span>
      </Magnet>
      <Magnet href="#work" variant="line">
        See my work
      </Magnet>
    </motion.div>
  );
  // Where he works, right under his title: two typefaces in this block, the serif title and the sans
  const at = (
    <motion.p className="hero-at" {...fade(nameDelay + 0.7)}>
      <span aria-hidden className="hero-live" />
      <span>
        at <b>{PROFILE.company}</b> · {PROFILE.companyNote}
      </span>
    </motion.p>
  );
  // What he does and how to reach him, in paper on the dark vignette (wide screens and phones alike)
  const copy = (
    <>
      <h1 className="sr-only">{PROFILE.name}</h1>
      <motion.p className="hero-role" {...fade(nameDelay, 0)}>
        {PROFILE.role}
      </motion.p>
      {at}
      <motion.p className="hero-line text-paper/85" {...fade(nameDelay + 0.75)}>
        {PROFILE.heroLine}
      </motion.p>
      {actions}
    </>
  );

  return (
    <section
      ref={sectionRef}
      className="hero relative h-svh w-full overflow-hidden text-ink"
      style={vars}
      aria-label={`${PROFILE.name}, ${PROFILE.role}`}
      onClick={revealed ? undefined : skip}
    >
      {/* Camera column: the tall sky on top, the scene below; slides up for the tilt */}
      <motion.div
        aria-hidden
        className="absolute inset-x-0 top-0 will-change-transform"
        style={{ y: columnY, height: `${TRAVEL + 100}cqh` }}
      >
        <div className="absolute inset-x-0 top-0 overflow-hidden" style={{ height: `${SKY_H}cqh` }}>
          <div key={`sky-${run}`} className="hero-sky-drift absolute inset-0">
            <Photo
              still={media.sky}
              eager
              className="object-bottom"
              imgRef={(el) => {
                imgs.current.sky = el;
              }}
            />
          </div>
          {MARKS.map(([x, y]) => (
            <span key={`${x}-${y}`} className="hero-mark" style={{ left: `${x}cqw`, top: `${y}cqh` }} />
          ))}
        </div>

        {/* The empty scene, overlapping the sky and fading in over the seam */}
        <div
          className="absolute inset-x-0 h-[100cqh] overflow-hidden"
          style={{
            top: `${TRAVEL}cqh`,
            WebkitMaskImage: `linear-gradient(to bottom, transparent 0, black ${SEAM}cqh)`,
            maskImage: `linear-gradient(to bottom, transparent 0, black ${SEAM}cqh)`,
          }}
        >
          <div className="hero-cover">
            <Photo
              still={media.scene}
              tall={media.heroMobile}
              imgRef={(el) => {
                imgs.current.scene = el;
              }}
            />
            {/* Phones have no empty-scene still: lake mist hides him below the waterline until he is plotted */}
            <div className="hero-fog" style={{ top: `${SKYLINE.portrait.water - 1.4}%` }} />
          </div>
        </div>

        {/* Tilt scale on the right edge: it travels with the picture, 0° is the horizon */}
        <div className="hero-mono absolute inset-y-0 right-0 text-ink/55">
          {TICKS.map((deg) => (
            <span
              key={deg}
              className="absolute right-0 flex -translate-y-1/2 items-center gap-2"
              style={{ top: `${tickTop(deg)}cqh` }}
            >
              {deg % 10 === 0 && <span className="tabular-nums">{deg}°</span>}
              <span className={`h-px bg-current ${deg % 10 === 0 ? "w-5" : deg % 5 === 0 ? "w-3.5 opacity-70" : "w-2 opacity-50"}`} />
            </span>
          ))}
        </div>
      </motion.div>

      {/* The finished photograph: a full-frame layer above the column; it resolves through the stipple */}
      <motion.div
        className="absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: revealed ? 1 : 0 }}
        transition={{ duration: revealed ? (quick ? 0.7 : RESOLVE_S) : 0.01, ease: "easeOut" }}
      >
        <div ref={coverRef} className="hero-cover">
          <Photo
            still={media.hero}
            tall={media.heroMobile}
            alt={`${PROFILE.name}, ${PROFILE.role}, outdoors in soft daylight`}
            imgRef={(el) => {
              imgs.current.hero = el;
            }}
          />
          {onClient && living ? (
            <Living
              key={portrait ? "p" : "l"}
              video={living.video}
              cutout={living.cutout}
              play={phase !== "loading" || run > 0}
              still={reduce}
              front={revealed}
              at={frontAt}
              behind={revealed && name}
              trace={revealed && !reduce && <BigName rows={nameRows} trace />}
              cutoutRef={(el) => {
                imgs.current.cutout = el;
              }}
            />
          ) : (
            revealed && name
          )}
        </div>
      </motion.div>

      {/* The point field: scatter, dot skyline, stipple */}
      <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 z-[5] h-full w-full font-mono" />

      {/* The CN Tower, captioned the way a data point gets labelled (wide screens only) */}
      {revealed && !portrait && (
        <div aria-hidden className="hero-notes pointer-events-none absolute inset-0 z-20">
          <div className="hero-cover">
            <motion.div key={`tower-${run}`} className="hero-tower" style={{ left: `${TOWER.x}%`, top: `${TOWER.y}%` }} {...fade(nameDelay + 1.4, 0)}>
              <span className="hero-reticle" />
              <span className="hero-tower-line" />
              <p className="hero-mono hero-tower-label leading-[1.7] text-ink">
                <span className="text-accent">Ref. 01</span> · {TOWER.label}
              </p>
            </motion.div>
          </div>
        </div>
      )}

      {/* A veil of mist under the header so its ink always reads, whatever the picture is */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[20%] bg-gradient-to-b from-paper/60 to-transparent" />

      {/* Top: the name (plain markup: there from the first frame, even before the scripts run) */}
      <header className="absolute inset-x-0 top-0 z-30 flex items-start justify-between px-[var(--pad)] pt-[clamp(16px,2.4vw,30px)]">
        <Link href="/" aria-label={`${PROFILE.name}, home`} className={`text-[clamp(1.3rem,1.7vw,1.55rem)] text-ink ${FOCUS}`}>
          <Logo mark />
        </Link>
        {/* where he is, and the time there now */}
        <p className="hero-mono hero-clock flex items-center gap-2.5 pt-1 text-ink">
          <span aria-hidden className="hero-live" />
          {PLACE.label}
          {onClient && (
            <>
              <span aria-hidden className="text-ink/40">·</span>
              <time className="tabular-nums">{TORONTO_TIME.format(minute * 60_000)}</time>
            </>
          )}
        </p>
      </header>

      {/* The live tilt reading, beside the scale */}
      <AnimatePresence>
        {(phase === "loading" || phase === "tilt") && (
          <motion.div
            key={`pointer-${run}`}
            aria-hidden
            className="hero-mono absolute right-[4.25rem] top-1/2 z-20 flex -translate-y-1/2 items-center gap-2 text-ink"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.3 } }}
            transition={{ duration: 0.9, delay: 0.3 }}
          >
            <span className="text-accent">Tilt</span>
            <motion.span className="tabular-nums">{tiltText}</motion.span>
            <span className="h-px w-4 bg-ink" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* The instrument readout, bottom-left: what the sky is doing, in numbers */}
      <AnimatePresence>
        {!revealed && (
          <motion.div
            key={`readout-${run}`}
            className="hero-mono hero-readout absolute bottom-[clamp(22px,5cqh,48px)] left-[var(--pad)] z-20 leading-[1.9] text-ink"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.35 } }}
            transition={{ duration: 0.9, delay: 0.2 }}
          >
            <p role="status" className="sr-only">
              Loading
            </p>
            {charting && (
              <>
                <p aria-hidden>
                  <span className="text-accent">Fig. 00</span> · Noise → signal
                </p>
                <p aria-hidden className="text-ink/65">
                  Synthetic · n = {points} · k = {clusters}
                </p>
                <p aria-hidden className="tabular-nums text-ink/65">
                  k-means iter <motion.span className="text-ink">{iterText}</motion.span> · inertia{" "}
                  <motion.span className="text-ink">{inertiaText}</motion.span>
                </p>
              </>
            )}
            <p aria-hidden className="tabular-nums">
              <motion.span>{status}</motion.span>
            </p>
            <span aria-hidden className="hero-bar">
              <motion.span style={{ scaleX: progress }} />
            </span>
            <button type="button" onClick={skip} className={`hero-mono mt-1 block cursor-pointer text-ink/55 transition-colors hover:text-ink ${FOCUS}`}>
              Skip <span aria-hidden>→</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reveal, wide screens: the name is behind him (in the photo, above); a dark vignette rises
          out of his jacket along the bottom, with numbers on the left, a scroll cue in the middle and
          what he does, with the way in, on the right */}
      <AnimatePresence>
        {revealed && !portrait && (
          <motion.div
            key={`shade-${run}`}
            aria-hidden
            className="hero-shade pointer-events-none absolute inset-x-0 bottom-0 z-[15]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1.1, delay: Math.max(0, nameDelay - 0.2), ease: "easeOut" }}
            exit={{ opacity: 0, transition: { duration: 0.3 } }}
          />
        )}
        {revealed && !portrait && (
          <motion.div key={`foot-${run}`} className="hero-foot hero-on-dark z-20" exit={{ opacity: 0, transition: { duration: 0.3 } }}>
            {/* bottom left: two of the numbers behind the work */}
            <dl className="hero-stats">
              {[STATS[0], STATS[3]].map((s, i) => (
                <motion.div key={s.label} className="hero-stat" {...fade(nameDelay + 0.5 + i * 0.1)}>
                  <dt className="hero-mono text-paper/70">{s.label}</dt>
                  <dd className="font-display tabular-nums">{s.value}</dd>
                </motion.div>
              ))}
            </dl>
            {/* the middle: a small trend line that says "there is more below" */}
            <motion.a href="#intro" className={`hero-scroll ${FOCUS}`} aria-label="Scroll to the next section" {...fade(nameDelay + 1.2, 0)}>
              <svg aria-hidden viewBox="0 0 104 30" className="h-[30px] w-[104px] overflow-visible">
                <polyline points="2,26 22,18 36,22 54,12 68,16 86,6 102,3" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="1.5 4" strokeLinecap="round" />
                {[
                  [2, 26],
                  [22, 18],
                  [36, 22],
                  [54, 12],
                  [68, 16],
                  [86, 6],
                ].map(([x, y], i) => (
                  <circle key={x} cx={x} cy={y} r="2" fill="currentColor" style={{ animationDelay: `${i * 0.18}s` }} />
                ))}
                <circle cx="102" cy="3" r="3.2" className="fill-[#9fb4c9]" />
              </svg>
              <span className="hero-mono">Scroll</span>
            </motion.a>
            {/* bottom right: what he does, and the way in */}
            <div className="hero-side">
              <h1 className="sr-only">{PROFILE.name}</h1>
              <motion.p className="hero-role" {...fade(nameDelay + 0.6)}>
                {PROFILE.role}
              </motion.p>
              {at}
              <motion.p className="hero-line text-paper/85" {...fade(nameDelay + 0.8)}>
                {PROFILE.heroLine}
              </motion.p>
              {actions}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reveal, phones: a sheet under him */}
      <AnimatePresence>
        {revealed && portrait && (
          <motion.div
            key={`sheet-${run}`}
            className="hero-card-slot absolute z-20"
            initial={{ opacity: 0, y: reduce ? 0 : 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: Math.max(0, nameDelay - 0.2), ease: [0.22, 1, 0.36, 1] }}
            exit={{ opacity: 0, transition: { duration: 0.3 } }}
          >
            <div className="hero-card hero-on-dark">{copy}</div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fine paper grain */}
      <div aria-hidden className="hero-grain pointer-events-none absolute inset-0 z-40" />
    </section>
  );
}
