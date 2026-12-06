import fs from "node:fs";
import path from "node:path";
import { getImageProps } from "next/image";
import { HERO_FILES, HERO_LOOPS, SKY_H } from "./config";

/**
 * Looks at what is really in /public/assets/hero (at build time, or per request in dev) and hands
 * the hero a ready list: each still with its true pixel size and resized versions for small
 * screens, and the living-photo files only if they exist, so nothing ever asks for a missing file.
 */
export type Still = {
  src: string;
  srcSet: string;
  sizes: string;
  width: number;
  height: number;
};

export type HeroMedia = {
  sky: Still;
  scene: Still;
  hero: Still;
  heroMobile: Still;
  /** video + cut-out pairs; present only when both files of the pair exist */
  living?: { video: string; cutout: Still };
  livingMobile?: { video: string; cutout: Still };
  /** width / height of the wide and the tall photo */
  ratio: { landscape: number; portrait: number };
};

const PUBLIC = path.join(process.cwd(), "public");
const onDisk = (file: string) => path.join(PUBLIC, file);

/** `?v=` + the file's modified time, so a replaced render is never served from an old cache. */
function versioned(file: string): string | undefined {
  try {
    const stat = fs.statSync(onDisk(file));
    return `${file}?v=${Math.round(stat.mtimeMs).toString(36)}`;
  } catch {
    return undefined;
  }
}

/** Pixel size from a JPEG's frame header (walks the segments, so EXIF thumbnails are skipped). */
function jpegSize(file: string): { width: number; height: number } | undefined {
  try {
    const b = fs.readFileSync(onDisk(file));
    if (b[0] !== 0xff || b[1] !== 0xd8) return undefined;
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) return undefined;
      const marker = b[i + 1];
      if (marker === 0xff) {
        i += 1;
        continue;
      }
      const isFrame =
        marker >= 0xc0 &&
        marker <= 0xcf &&
        marker !== 0xc4 &&
        marker !== 0xc8 &&
        marker !== 0xcc;
      if (isFrame)
        return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
      i += 2 + b.readUInt16BE(i + 2);
    }
  } catch {
    /* fall through to the size in config.ts */
  }
  return undefined;
}

type Entry = { file: string; width: number; height: number };

function still(entry: Entry, sizes: string, size = jpegSize(entry.file), quality = 85): Still {
  const width = size?.width ?? entry.width;
  const height = size?.height ?? entry.height;
  const { props } = getImageProps({
    src: versioned(entry.file) ?? entry.file,
    alt: "",
    width,
    height,
    sizes,
    quality,
  });
  return { src: props.src, srcSet: props.srcSet ?? "", sizes, width, height };
}

/** `sizes` for a picture laid out like object-fit: cover over the whole screen. */
const coverSizes = (ratio: number) => `max(100vw, ${(ratio * 100).toFixed(1)}vh)`;

export function heroMedia(): HeroMedia {
  const wide = jpegSize(HERO_FILES.hero.file) ?? HERO_FILES.hero;
  const tall = jpegSize(HERO_FILES.heroMobile.file) ?? HERO_FILES.heroMobile;
  const sky = jpegSize(HERO_FILES.sky.file) ?? HERO_FILES.sky;
  const landscape = wide.width / wide.height;
  const portrait = tall.width / tall.height;

  const pair = (video: string, cutout: Entry, size: typeof wide, sizes: string) => {
    const src = versioned(video);
    if (!src || !fs.existsSync(onDisk(cutout.file))) return undefined;
    return { video: src, cutout: still(cutout, sizes, size) };
  };

  return {
    // the sky is soft and mostly passes behind the loading chart: a lighter file is enough
    sky: still(HERO_FILES.sky, coverSizes((SKY_H / 100) * (sky.width / sky.height)), sky, 60),
    scene: still(HERO_FILES.scene, coverSizes(landscape)),
    hero: still(HERO_FILES.hero, coverSizes(landscape), wide),
    heroMobile: still(HERO_FILES.heroMobile, coverSizes(portrait), tall),
    living: pair(HERO_LOOPS.loop, HERO_FILES.cutout, wide, coverSizes(landscape)),
    livingMobile: pair(HERO_LOOPS.loopMobile, HERO_FILES.cutoutMobile, tall, coverSizes(portrait)),
    ratio: { landscape, portrait },
  };
}
