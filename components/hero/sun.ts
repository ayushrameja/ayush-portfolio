/**
 * Where the sun is over a place, for the small chart on the loading sky. Low-precision formulae from
 * the Astronomical Almanac (good to a few hundredths of a degree), so the curve is the real one for
 * today, not a drawing.
 */
const RAD = Math.PI / 180;
const norm = (deg: number) => ((deg % 360) + 360) % 360;

/** Altitude of the sun's centre above the horizon, in degrees, at a moment (ms since epoch). */
export function sunAltitude(ms: number, lat: number, lon: number): number {
  const n = ms / 86_400_000 + 2440587.5 - 2451545.0; // days since J2000.0
  const L = norm(280.46 + 0.9856474 * n);
  const g = norm(357.528 + 0.9856003 * n) * RAD;
  const lambda = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const eps = (23.439 - 0.0000004 * n) * RAD;
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda));
  const dec = Math.asin(Math.sin(eps) * Math.sin(lambda));
  const gmst = norm((18.697374558 + 24.06570982441908 * n) * 15); // degrees
  const H = (gmst + lon) * RAD - ra;
  const phi = lat * RAD;
  return (
    Math.asin(
      Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H),
    ) / RAD
  );
}

export type SunDay = {
  /** [local hour 0..24, altitude in degrees], every 10 minutes */
  points: [number, number][];
  nowHour: number;
  nowAlt: number;
  /** local hours; undefined on days without a sunrise or sunset */
  sunrise?: number;
  sunset?: number;
  min: number;
  max: number;
};

const STEP = 1 / 6;
const RISE_ALT = -0.833; // refraction + the sun's radius: the usual definition of sunrise

/** Today's curve for a place, in that place's own clock. */
export function sunDay(
  now: number,
  place: { lat: number; lon: number; timeZone: string },
): SunDay {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: place.timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(new Date(now));
  const get = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value ?? 0);
  const [y, mo, d, h, mi] = ["year", "month", "day", "hour", "minute"].map(get);
  const minute = Math.floor(now / 60_000) * 60_000;
  const offset = Date.UTC(y, mo - 1, d, h, mi) - minute; // local clock minus UTC
  const midnight = Date.UTC(y, mo - 1, d) - offset;

  const points: [number, number][] = [];
  let sunrise: number | undefined;
  let sunset: number | undefined;
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i <= 24 / STEP; i++) {
    const hour = i * STEP;
    const alt = sunAltitude(midnight + hour * 3_600_000, place.lat, place.lon);
    const prev = points[points.length - 1];
    if (prev) {
      const cross = (prev[1] - RISE_ALT) * (alt - RISE_ALT) < 0;
      if (cross) {
        const at = prev[0] + (STEP * (RISE_ALT - prev[1])) / (alt - prev[1]);
        if (alt > prev[1]) sunrise ??= at;
        else sunset ??= at;
      }
    }
    points.push([hour, alt]);
    min = Math.min(min, alt);
    max = Math.max(max, alt);
  }
  return {
    points,
    nowHour: h + mi / 60,
    nowAlt: sunAltitude(now, place.lat, place.lon),
    sunrise,
    sunset,
    min,
    max,
  };
}

/** 7.6 -> "07:36" */
export function clock(hour: number): string {
  const total = Math.round(hour * 60);
  const hh = String(Math.floor(total / 60) % 24).padStart(2, "0");
  return `${hh}:${String(total % 60).padStart(2, "0")}`;
}

/** 12.34 -> "+12.3°", -4 -> "−4.0°" */
export function degrees(value: number, digits = 1): string {
  const sign = value < 0 ? "−" : "+";
  return `${sign}${Math.abs(value).toFixed(digits)}°`;
}
