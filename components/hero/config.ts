/**
 * Everything about the hero that is likely to change when the real renders arrive lives here:
 * file paths, expected sizes, framing, timings and the few fixed readouts.
 *
 * The files sit in /public/assets/hero. Sizes below are only fallbacks: the real pixel size of every
 * still is read from the file at build time (components/hero/media.ts), so a 2720-wide render works
 * as well as a 2688-wide one. The cut-outs must match their photo pixel for pixel.
 */
export const HERO_FILES = {
  /** sky above the scene, the top of the tilt (anchored to its bottom edge) */
  sky: { file: "/assets/hero/sky.jpg", width: 2720, height: 1536 },
  /** the empty scene (wide screens): what the camera lands on before he is plotted in */
  scene: { file: "/assets/hero/scene.jpg", width: 2720, height: 1536 },
  /** the scene with him in it, chest-up, centred */
  hero: { file: "/assets/hero/hero.jpg", width: 2720, height: 1536 },
  /** the same for phones */
  heroMobile: { file: "/assets/hero/hero-mobile.jpg", width: 1440, height: 3200 },
  /** him only, transparent, same frame as hero.jpg / hero-mobile.jpg */
  cutout: { file: "/assets/hero/cutout.webp", width: 2720, height: 1536 },
  cutoutMobile: { file: "/assets/hero/cutout-mobile.webp", width: 1440, height: 3200 },
} as const;

/** Living photo: the EMPTY scene moving, about 5 s, seamless. Optional: without them the still photo stays. */
export const HERO_LOOPS = {
  loop: "/assets/hero/scene-loop.mp4",
  loopMobile: "/assets/hero/scene-loop-mobile.mp4",
} as const;

/** Phones and other tall windows get the portrait photo. Keep in step with the media query in globals.css. */
export const PORTRAIT_QUERY = "(max-aspect-ratio: 4/5)";

/** Geometry of the tilt, in screen heights (×100). */
export const SKY_H = 170; // how much sky the camera travels through
export const SEAM = 16; // sky and scene overlap and blend over this much
export const TRAVEL = SKY_H - SEAM;

/** Timings, in seconds unless named otherwise. */
export const MIN_LOADING_MS = 1400;
export const MAX_LOADING_MS = 10_000; // never wait longer than this for slow images
export const LOCK_S = 0.2; // the beat after the clustering converges, before the camera moves
export const TILT_S = 1.6;
export const HOLD_S = 0.08; // the dot skyline holds on the real one for a moment
export const PLOT_S = 0.8; // the dots leave the skyline and gather into him
export const RESOLVE_S = 0.6; // the photograph comes up through the dots
export const NAME_DELAY_S = 0.15; // after the photograph starts to resolve
export const START_TILT_DEG = 40; // camera tilt shown while loading; reads 0° at the horizon

/** The loading scatter: how many dots, and how often k-means takes a step on them. */
export const FIELD = {
  points: { landscape: 3600, portrait: 1200 }, // phones: fewer, so the intro runs light
  clusters: { landscape: 4, portrait: 3 },
  stepMs: 110,
} as const;

/**
 * Where to look for the skyline, in % of the picture's height: the roofline is read from the photo
 * (scene.jpg wide, hero-mobile.jpg tall) between `top` and the waterline. Adjust with a new render.
 */
export const SKYLINE = {
  landscape: { top: 0, water: 51.5 },
  portrait: { top: 3, water: 21.6 },
} as const;

/** Toronto City Hall, rounded. Used for the coordinates readout and the sun curve. */
export const PLACE = {
  label: "Toronto, ON",
  lat: 43.65,
  lon: -79.38,
  coords: "43.65° N 79.38° W",
  timeZone: "America/Toronto",
} as const;

/** A second annotation on wide screens: the CN Tower's pod, in % of hero.jpg, with its real position. */
export const TOWER = { x: 27, y: 15.2, label: "CN Tower", coords: "43.6426° N 79.3871° W" } as const;

/**
 * His name, set big BEHIND him (between the moving scene and the cut-out). It decodes over the still
 * photo first, so the whole name reads; then he steps in front of it, and for a moment the outline
 * of the letters he hides is drawn over him before it fades. Where it sits and how big it is:
 * .hero-bigname in app/globals.css.
 */
export const NAME_FULL_S = 1.3; // from the start of the decode: how long the name reads whole
export const FRONT_S = 0.7; // he steps in front of it (the cut-out fades up over the still)
export const TRACE_HOLD_S = 1.0; // the outline over him holds, then fades
export const TRACE_FADE_S = 1.0;

export const SESSION_KEY = "ak-hero-seen";
