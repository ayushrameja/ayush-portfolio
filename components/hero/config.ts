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
  heroMobile: { file: "/assets/hero/hero-mobile.jpg", width: 1536, height: 2720 },
  /** him only, transparent, same frame as hero.jpg / hero-mobile.jpg */
  cutout: { file: "/assets/hero/cutout.webp", width: 2720, height: 1536 },
  cutoutMobile: { file: "/assets/hero/cutout-mobile.webp", width: 1536, height: 2720 },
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
export const MIN_LOADING_MS = 2600;
export const MAX_LOADING_MS = 10_000; // never wait longer than this for slow images
export const LOCK_S = 0.5; // the beat after the clustering converges, before the camera moves
export const TILT_S = 2.4;
export const HOLD_S = 0.18; // the dot skyline holds on the real one for a moment
export const PLOT_S = 1.15; // the dots leave the skyline and gather into him
export const RESOLVE_S = 0.85; // the photograph comes up through the dots
export const NAME_DELAY_S = 0.25; // after the photograph starts to resolve
export const START_TILT_DEG = 40; // camera tilt shown while loading; reads 0° at the horizon

/** The loading scatter: how many dots, and how often k-means takes a step on them. */
export const FIELD = {
  points: { landscape: 3600, portrait: 1800 },
  clusters: { landscape: 4, portrait: 3 },
  stepMs: 170,
} as const;

/**
 * Where to look for the skyline, in % of the picture's height: the roofline is read from the photo
 * (scene.jpg wide, hero-mobile.jpg tall) between `top` and the waterline. Adjust with a new render.
 */
export const SKYLINE = {
  landscape: { top: 0, water: 51.5 },
  portrait: { top: 10, water: 44 },
} as const;

/** Toronto City Hall, rounded. Used for the coordinates readout and the sun curve. */
export const PLACE = {
  label: "Toronto, ON",
  lat: 43.65,
  lon: -79.38,
  coords: "43.65° N 79.38° W",
  timeZone: "America/Toronto",
} as const;

/**
 * The caption pinned to him, in % of the photo: the leader line starts at (x, y) on him, bends at
 * (ex, ey) and the label starts at lx. Adjust once a new photo is in.
 */
export const FIGURE = {
  landscape: { x: 73, y: 77.5, ex: 78.2, ey: 81, lx: 81.5 },
  /** phones: the label sits left of his face, the line runs back to his temple */
  portrait: { x: 35.5, y: 61, ex: 31, ey: 56.5, lx: 29.5 },
} as const;

/** A second annotation on wide screens: the CN Tower's pod, in % of hero.jpg, with its real position. */
export const TOWER = { x: 27, y: 15.2, label: "CN Tower", coords: "43.6426° N 79.3871° W" } as const;

/** Wide screens: the name sits on the water either side of him; its baseline, in % of hero.jpg. */
export const NAME_Y = 66.5;

export const SESSION_KEY = "ak-hero-seen";
