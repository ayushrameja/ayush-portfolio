"use client";

/*
 * The hero: "a reading of the light".
 *
 *   loading : a pale daylight sky, treated like an instrument reading. Today's real sun curve for
 *             Toronto is plotted left to right as the images load; a tilt scale sits on the right.
 *   tilt    : the camera tilts down through the sky to the scene; the scale counts down to 0°.
 *   reveal  : a measuring line crosses the empty scene and he is plotted into it (wide screens; on
 *             phones the tilt itself brings him in). Then the photo comes alive: the scene behind
 *             him is a short video loop, he is the real still photo cut out on top, so his face
 *             never changes. Name, role and contact settle into a light frosted card.
 *
 * Plays once per browser session, a click or tap skips it, and with reduced motion (or on a repeat
 * visit) there is no tilt at all, only a short fade. File paths, sizes and timings: ./config.ts.
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "framer-motion";
import Link from "next/link";
import { PROFILE } from "@/content/profile";
import type { HeroMedia, Still } from "./media";
import SunChart, { SunSpark } from "./SunChart";
import { clock, degrees, sunDay } from "./sun";
import {
  FIGURE,
  MAX_LOADING_MS,
  MIN_LOADING_MS,
  NAME_DELAY_S,
  PLACE,
  PORTRAIT_QUERY,
  SEAM,
  SESSION_KEY,
  SKY_H,
  START_TILT_DEG,
  TILT_S,
  TRAVEL,
  WIPE_S,
} from "./config";

type Phase = "loading" | "tilt" | "reveal";
/** full = the whole sequence; quick = reduced motion, a repeat visit, or skipped: a short fade. */
type Mode = "full" | "quick";

const EASE: [number, number, number, number] = [0.65, 0, 0.35, 1];
const OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];
const FOCUS =
  "outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink";

const TORONTO_CLOCK = new Intl.DateTimeFormat("en-CA", {
  timeZone: PLACE.timeZone,
  hourCycle: "h23",
  hour: "2-digit",
  minute: "2-digit",
});

/** Registration marks on the sky, in % of the screen: they give the featureless sky something to move past. */
const MARKS: [number, number][] = [
  [26, 20],
  [74, 20],
  [50, 64],
  [26, 108],
  [74, 108],
  [50, 150],
];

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
 * The living photo: the moving empty scene with the still cut-out of him on top. It only fades in
 * once the video can play AND the cut-out has loaded, so he can never be missing for a frame. If
 * the video fails, the still photo underneath simply stays.
 */
function Living({ video, cutout, delay }: { video: string; cutout: Still; delay: number }) {
  const [canPlay, setCanPlay] = useState(false);
  const [cutoutIn, setCutoutIn] = useState(false);
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <motion.div
      aria-hidden
      className="absolute inset-0"
      initial={{ opacity: 0 }}
      animate={{ opacity: canPlay && cutoutIn ? 1 : 0 }}
      transition={{ duration: 0.9, delay }}
    >
      <video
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
      />
      <Photo still={cutout} onLoad={() => setCutoutIn(true)} />
    </motion.div>
  );
}

export default function HeroReveal({ media }: { media: HeroMedia }) {
  const reduce = useReducedMotion() ?? false;
  const [phase, setPhase] = useState<Phase>("loading");
  const [mode, setMode] = useState<Mode>("full");
  const [run, setRun] = useState(0); // bump to replay

  const portrait = useSyncExternalStore(subscribePortrait, isPortrait, notPortrait);
  const minute = useSyncExternalStore(subscribeMinute, currentMinute, noMinute);
  const day = useMemo(() => (minute ? sunDay(minute * 60_000, PLACE) : null), [minute]);
  const time = minute ? TORONTO_CLOCK.format(minute * 60_000) : "";

  const progress = useMotionValue(0); // 0..1, loading
  const tilt = useMotionValue(0); // 0 = looking up at the sky, 1 = on the scene
  const wipe = useMotionValue(0); // 0..1, the measuring line

  const percent = useTransform(progress, (v) => String(Math.round(v * 100)).padStart(3, "0"));
  const columnY = useTransform(tilt, (v) => `${(-v * TRAVEL).toFixed(3)}cqh`);
  const tiltText = useTransform(
    tilt,
    (v) => `+${String(Math.round(START_TILT_DEG * (1 - v))).padStart(2, "0")}°`,
  );
  // A soft-edged wipe: the photo with him in it is uncovered from the left, behind the line.
  const wipeMask = useTransform(wipe, (v) =>
    v >= 1
      ? "none"
      : `linear-gradient(to right, #000 ${(v * 108 - 8).toFixed(2)}%, transparent ${(v * 108).toFixed(2)}%)`,
  );
  const lineLeft = useTransform(wipe, (v) => `${(v * 100).toFixed(2)}%`);
  const lineOpacity = useTransform(wipe, [0, 0.05, 0.9, 1], [0, 1, 1, 0]);

  const reduceRef = useRef(reduce);
  const portraitRef = useRef(portrait);
  useEffect(() => {
    reduceRef.current = reduce;
    portraitRef.current = portrait;
  }, [reduce, portrait]);

  const imgs = useRef<{ sky?: HTMLImageElement | null; scene?: HTMLImageElement | null; hero?: HTMLImageElement | null }>({});

  // Loading: the shown progress is the slower of "time passed" and "images actually loaded".
  useEffect(() => {
    let cancelled = false;
    let raf = 0;
    const quick = reduceRef.current || (run === 0 && seenThisSession());
    const start = performance.now();
    progress.set(0);
    tilt.set(0);
    wipe.set(0);
    const step = (now: number) => {
      if (cancelled) return;
      const { sky, scene, hero } = imgs.current;
      const wanted = quick ? [hero] : [sky, scene, hero];
      const loaded = wanted.filter((el) => !el || el.complete).length / wanted.length;
      const elapsed = now - start;
      const t = quick ? 1 : Math.min(1, elapsed / MIN_LOADING_MS);
      const eased = t * t * (3 - 2 * t);
      const ready = loaded === 1 || elapsed > MAX_LOADING_MS;
      const shown = ready ? eased : Math.min(eased, 0.08 + loaded * 0.84);
      progress.set(shown);
      if (shown >= 1) {
        setMode(quick ? "quick" : "full");
        setPhase(quick ? "reveal" : "tilt");
        return;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [run, progress, tilt, wipe]);

  useEffect(() => {
    if (phase !== "tilt") return;
    const a = animate(tilt, 1, {
      duration: TILT_S,
      ease: EASE,
      onComplete: () => setPhase("reveal"),
    });
    return () => a.stop();
  }, [phase, tilt]);

  useEffect(() => {
    if (phase !== "reveal") return;
    rememberSeen();
    if (mode === "quick" || portraitRef.current) {
      wipe.set(1);
      return;
    }
    const a = animate(wipe, 1, { duration: WIPE_S, ease: [0.6, 0, 0.2, 1] });
    return () => a.stop();
  }, [phase, mode, wipe]);

  const skip = useCallback(() => {
    setMode("quick");
    setPhase("reveal");
  }, []);
  const replay = useCallback(() => {
    setMode("full");
    setPhase("loading");
    setRun((r) => r + 1);
  }, []);

  const revealed = phase === "reveal";
  const quick = mode === "quick";
  const wiped = !portrait && !quick; // the measuring-line reveal; otherwise a plain fade
  const settle = wiped ? WIPE_S : 0.5; // when the picture is fully there
  const nameDelay = quick ? 0.15 : NAME_DELAY_S;
  const living = portrait ? media.livingMobile : media.living;
  const fade = (delay: number, y = 12) => ({
    initial: { opacity: 0, y: reduce ? 0 : y },
    animate: { opacity: 1, y: 0 },
    transition: { duration: quick ? 0.5 : 0.9, ease: OUT, delay: quick ? Math.min(delay, 0.3) : delay },
  });

  const vars = {
    "--ratio-l": media.ratio.landscape.toFixed(5),
    "--ratio-p": media.ratio.portrait.toFixed(5),
  } as CSSProperties;

  return (
    <section
      className="hero relative h-dvh w-full overflow-hidden text-ink"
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
          <div className="hero-chart-slot">
            <SunChart day={day} progress={progress} />
          </div>
        </div>

        {/* The scene, overlapping the sky and fading in over the seam */}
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

      {/*
        The finished photograph: a full-frame layer above the column. Wide screens: uncovered by the
        measuring line. Phones, reduced motion, repeat visits: it simply fades in.
      */}
      <motion.div
        key={`hero-${run}`}
        className="absolute inset-0"
        style={{ WebkitMaskImage: wipeMask, maskImage: wipeMask }}
        initial={{ opacity: 0 }}
        animate={{ opacity: revealed ? 1 : 0 }}
        transition={{ duration: revealed && !wiped ? 0.7 : 0.01 }}
      >
        <div className="hero-cover">
          <Photo
            still={media.hero}
            tall={media.heroMobile}
            alt={`${PROFILE.name}, ${PROFILE.role}, outdoors in soft daylight`}
            imgRef={(el) => {
              imgs.current.hero = el;
            }}
          />
          {revealed && !reduce && living && (
            <Living
              key={`living-${run}-${portrait ? "p" : "l"}`}
              video={living.video}
              cutout={living.cutout}
              delay={settle}
            />
          )}
          {/* A caption pinned to him, the way a data point gets annotated (wide screens only) */}
          {!portrait && revealed && (
            <div aria-hidden className="absolute inset-0">
              <motion.svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="absolute inset-0 h-full w-full"
                fill="none"
                initial={{ clipPath: `inset(0 ${quick ? 0 : 100 - FIGURE.x}% 0 0)`, opacity: 0 }}
                animate={{ clipPath: "inset(0 0% 0 0)", opacity: 1 }}
                transition={{ duration: quick ? 0.4 : 0.9, ease: OUT, delay: quick ? 0.3 : settle + 0.2 }}
              >
                <path
                  d={`M${FIGURE.x} ${FIGURE.y} L${FIGURE.x + FIGURE.dx * 0.6} ${FIGURE.y + FIGURE.dy} H${FIGURE.x + FIGURE.dx}`}
                  stroke="#16181b"
                  strokeOpacity=".7"
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                />
              </motion.svg>
              <motion.span
                className="absolute size-[7px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-ink/80 bg-paper"
                style={{ left: `${FIGURE.x}%`, top: `${FIGURE.y}%` }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.4, delay: quick ? 0.3 : settle + 0.1 }}
              />
              <motion.p
                className="hero-mono hero-chip absolute -translate-y-1/2 whitespace-nowrap leading-[1.7] text-ink"
                style={{ left: `${FIGURE.x + FIGURE.dx + 0.6}%`, top: `${FIGURE.y + FIGURE.dy}%` }}
                {...fade(settle + 0.7, 0)}
              >
                <span className="text-accent">Fig. 01</span>
                <br />
                {PROFILE.name}, n = 1
              </motion.p>
            </div>
          )}
        </div>
      </motion.div>

      {/* The measuring line */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 z-10 w-px bg-ink/55"
        style={{ left: lineLeft, opacity: lineOpacity }}
      >
        <span className="absolute left-0 top-[18%] h-px w-2 bg-ink/55" />
        <span className="absolute bottom-[18%] left-0 h-px w-2 bg-ink/55" />
      </motion.div>

      {/* A veil of mist under the header so its ink always reads, whatever the picture is */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[20%] bg-gradient-to-b from-paper/60 to-transparent" />

      {/* Top: the name (plain markup: there from the first frame, even before the scripts run) and Toronto time */}
      <header className="absolute inset-x-0 top-0 z-30 flex items-start justify-between px-[var(--pad)] pt-[clamp(16px,2.4vw,30px)]">
        <Link href="/" aria-label={`${PROFILE.name}, home`} className={`font-display text-[clamp(1.3rem,1.7vw,1.55rem)] leading-none tracking-[-0.01em] text-ink ${FOCUS}`}>
          {PROFILE.name}
        </Link>
        <div className="hero-mono flex items-center gap-5 pt-1 text-ink/75">
          <AnimatePresence>
            {revealed && (
              <motion.button
                key="replay"
                type="button"
                onClick={replay}
                title="Play the opening again"
                className={`hero-mono cursor-pointer text-ink/60 transition-colors hover:text-ink ${FOCUS}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.3 } }}
                transition={{ duration: 0.6, delay: quick ? 0.6 : settle + 1.2 }}
              >
                <span aria-hidden>↻ </span>Replay
              </motion.button>
            )}
          </AnimatePresence>
          <span>
            Toronto{" "}
            <span className="tabular-nums">{time}</span>
          </span>
        </div>
      </header>

      {/* The live tilt reading, beside the scale */}
      <AnimatePresence>
        {/* like the readout below, it leaves on phones as the tilt starts, before his face rises past it */}
        {(phase === "loading" || (phase === "tilt" && !portrait)) && (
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

      {/* Loading / tilt readout, bottom-left: the spot the name card will take */}
      <AnimatePresence>
        {/* on phones it leaves as the tilt starts, so it never crosses his face as he rises into frame */}
        {(phase === "loading" || (phase === "tilt" && !portrait)) && (
          <motion.div
            key={`readout-${run}`}
            className="hero-mono absolute bottom-[clamp(22px,5cqh,48px)] left-[var(--pad)] z-20 leading-[1.9] text-ink"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.35 } }}
            transition={{ duration: 0.9, delay: 0.2 }}
          >
            <p role="status" className="sr-only">
              Loading
            </p>
            <p aria-hidden className="text-ink/65">
              {PLACE.label} · {PLACE.coords}
            </p>
            <p aria-hidden className="tabular-nums">
              {phase === "loading" ? (
                <>
                  Reading the light <motion.span>{percent}</motion.span>%
                </>
              ) : (
                <>Tilting to the horizon</>
              )}
            </p>
            <button type="button" onClick={skip} className={`hero-mono mt-1 cursor-pointer text-ink/55 transition-colors hover:text-ink ${FOCUS}`}>
              Skip <span aria-hidden>→</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reveal: name, role and contact, bottom-left, clear of his face */}
      <AnimatePresence>
        {revealed && (
          <motion.div
            key={`name-${run}`}
            className="hero-card-slot absolute z-20"
            initial={{ opacity: 0, y: reduce ? 0 : 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: Math.max(0, nameDelay - 0.2), ease: [0.22, 1, 0.36, 1] }}
            exit={{ opacity: 0, transition: { duration: 0.3 } }}
          >
            <div className="hero-card">
              <motion.p className="hero-card-place hero-mono flex items-center gap-2.5 text-ink-2" {...fade(nameDelay)}>
                <span aria-hidden className="size-1.5 rounded-full bg-accent" />
                {PLACE.label} · {PLACE.coords}
              </motion.p>

              <h1 className="hero-name mt-3.5 font-display">
                <span className="sr-only">{PROFILE.name}</span>
                <span aria-hidden className="block whitespace-nowrap">
                  {Array.from(PROFILE.name).map((ch, i) => (
                    <motion.span
                      key={i}
                      className="inline-block"
                      initial={{ opacity: 0, y: reduce ? 0 : "0.28em", filter: reduce ? "blur(0px)" : "blur(8px)" }}
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      transition={{ duration: 0.8, ease: OUT, delay: nameDelay + 0.1 + i * (quick ? 0.012 : 0.04) }}
                    >
                      {ch === " " ? " " : ch}
                    </motion.span>
                  ))}
                </span>
              </h1>

              <motion.p className="mt-2 text-[1.02rem] font-medium tracking-[-0.005em] text-ink" {...fade(nameDelay + 0.55)}>
                {PROFILE.role}
              </motion.p>
              <motion.p className="hero-line mt-2 text-ink-2" {...fade(nameDelay + 0.7)}>
                {PROFILE.line}
              </motion.p>
              <motion.p className="hero-now mt-2.5 text-ink-2" {...fade(nameDelay + 0.8)}>
                {PROFILE.now}
              </motion.p>

              <motion.div className="mt-5 flex flex-wrap items-center gap-2.5" {...fade(nameDelay + 0.95)}>
                <a href={`mailto:${PROFILE.email}`} className={`hero-btn hero-btn-ink ${FOCUS}`}>
                  Email
                  <span aria-hidden className="hero-btn-arrow">→</span>
                </a>
                <a href={PROFILE.linkedin} target="_blank" rel="noreferrer" className={`hero-btn hero-btn-line ${FOCUS}`}>
                  LinkedIn <span aria-hidden>↗</span>
                </a>
                <span className="hero-mono hero-credit-inline ml-auto text-muted">Images made with AI</span>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom-right: the sun curve again, small and live, and the image credit (wide screens) */}
      <AnimatePresence>
        {revealed && !portrait && (
          <motion.div
            key={`corner-${run}`}
            className="hero-mono hero-chip absolute bottom-[clamp(22px,5cqh,48px)] right-[var(--pad)] z-20 flex items-end gap-4 text-right leading-[1.8] text-ink"
            {...fade(nameDelay + 1.4)}
            exit={{ opacity: 0, transition: { duration: 0.3 } }}
          >
            {day && (
              <span className="pb-1 text-ink-2">
                <SunSpark day={day} />
              </span>
            )}
            <span>
              {day && (
                <span className="block tabular-nums">
                  Sun {degrees(day.nowAlt)}
                  {day.sunset !== undefined && <span className="text-ink-2"> · sets {clock(day.sunset)}</span>}
                </span>
              )}
              <span className="block text-ink-2">Images made with AI</span>
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fine paper grain */}
      <div aria-hidden className="hero-grain pointer-events-none absolute inset-0 z-40" />
    </section>
  );
}
