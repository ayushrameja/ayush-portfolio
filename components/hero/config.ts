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
export const TILT_S = 2.4;
export const WIPE_S = 1.5; // the measuring line that plots him into the scene (wide screens)
export const NAME_DELAY_S = 0.6; // after the reveal starts
export const START_TILT_DEG = 40; // camera tilt shown while loading; reads 0° at the horizon

/** Toronto City Hall, rounded. Used for the coordinates readout and the sun curve. */
export const PLACE = {
  label: "Toronto, ON",
  lat: 43.65,
  lon: -79.38,
  coords: "43.65° N 79.38° W",
  timeZone: "America/Toronto",
} as const;

/**
 * The caption pinned to him on wide screens, in % of hero.jpg: where the leader line starts (on his
 * shoulder) and how far up and right the label sits. Adjust once the real photo is in.
 */
export const FIGURE = { x: 73, y: 77.5, dx: 6, dy: -17 } as const;

export const SESSION_KEY = "ak-hero-seen";
