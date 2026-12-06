/**
 * Where every dot sits in each scene of the story. One set of dots, many layouts: the story morphs
 * between them as you scroll. All of this is SAMPLE DATA, shaped like each problem, not his real data.
 *
 * Coordinates are CSS pixels in the viewport. Each layout also carries canvas labels.
 */

export type Rect = { x: number; y: number; w: number; h: number };
export type Label = {
  x: number;
  y: number;
  text: string;
  align?: CanvasTextAlign;
  color?: number; // palette index
  size?: number;
  mono?: boolean;
  weight?: number;
};
export type Layout = {
  x: Float32Array;
  y: Float32Array;
  c: Uint8Array; // palette index
  a: Float32Array; // alpha
  labels: Label[];
};

/** palette: ink, muted, signal, sky, ramp (open → in progress → closed), band */
export const PALETTE = ["#15171c", "#b9b3a6", "#e8492c", "#2f6fb0", "#f4b9a6", "#ec7b5c", "#c2361c", "#6b6d74"];
export const INK = 0;
export const MUTED = 1;
export const SIGNAL = 2;
export const SKY = 3;
export const RAMP = [4, 5, 6];
export const GREY = 7;

export function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function empty(n: number): Layout {
  return { x: new Float32Array(n), y: new Float32Array(n), c: new Uint8Array(n), a: new Float32Array(n), labels: [] };
}

/** a fixed shuffle, so dot i lands somewhere different (but stable) in each scene */
function order(n: number, seed: number) {
  const r = rng(seed);
  const o = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [o[i], o[j]] = [o[j], o[i]];
  }
  return o;
}

/** spare dots drift as faint dust around the whole screen */
function dust(L: Layout, idx: number[], vw: number, vh: number, seed: number, alpha = 0.1) {
  const r = rng(seed);
  for (const i of idx) {
    L.x[i] = r() * vw;
    L.y[i] = r() * vh;
    L.c[i] = INK;
    L.a[i] = alpha * (0.4 + r() * 0.6);
  }
}

/* ---------- scene: noise (the intro's starting point) ---------- */
export function noise(n: number, vw: number, vh: number): Layout {
  const L = empty(n);
  const r = rng(11);
  for (let i = 0; i < n; i++) {
    L.x[i] = r() * vw;
    L.y[i] = r() * vh;
    L.c[i] = r() < 0.05 ? SIGNAL : INK;
    L.a[i] = 0.18 + r() * 0.3;
  }
  return L;
}

/* ---------- scene: his name, drawn in dots ---------- */
export function nameLayout(n: number, stage: Rect, vw: number, vh: number, font: string, lines: string[]): Layout {
  const L = empty(n);
  const cv = document.createElement("canvas");
  const w = Math.max(1, Math.round(stage.w));
  const h = Math.max(1, Math.round(stage.h));
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext("2d", { willReadFrequently: true })!;
  ctx.font = `900 100px ${font}`;
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
  const size = Math.min((w * 100) / widest, h / (lines.length * 0.86));
  ctx.font = `900 ${size}px ${font}`;
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#000";
  const lead = size * 0.86;
  const top = (h - lead * lines.length) / 2;
  lines.forEach((l, i) => ctx.fillText(l, 0, top + lead * (i + 1) - size * 0.12));
  const data = ctx.getImageData(0, 0, w, h).data;

  // how far apart to sample so the letters use ~88% of the dots
  let ink = 0;
  for (let i = 3; i < data.length; i += 16) if (data[i] > 128) ink++;
  const area = ink * 4;
  const step = Math.max(2.2, Math.sqrt(area / (n * 0.88)));
  const pts: [number, number][] = [];
  for (let y = step / 2; y < h; y += step)
    for (let x = step / 2; x < w; x += step) if (data[(Math.floor(y) * w + Math.floor(x)) * 4 + 3] > 128) pts.push([x, y]);

  const o = order(n, 21);
  const used = Math.min(pts.length, n);
  for (let k = 0; k < used; k++) {
    const i = o[k];
    L.x[i] = stage.x + pts[k][0];
    L.y[i] = stage.y + pts[k][1];
    L.c[i] = INK;
    L.a[i] = 1;
  }
  dust(L, o.slice(used), vw, vh, 22, 0.14);
  return L;
}

/* ---------- case 01: comments → root-cause clusters ---------- */
const CAUSES: [string, number][] = [
  ["Equipment", 31],
  ["Material", 22],
  ["Procedure", 18],
  ["Documentation", 14],
  ["Environment", 9],
  ["Other", 6],
];
export function clusters(n: number, stage: Rect, vw: number, vh: number): Layout {
  const L = empty(n);
  const o = order(n, 31);
  const cols = stage.w > stage.h * 1.15 ? 3 : 2;
  const rows = Math.ceil(CAUSES.length / cols);
  const cw = stage.w / cols;
  const ch = stage.h / rows;
  const R = Math.min(cw, ch - 30) * 0.44;
  const usable = Math.round(n * 0.92);
  let k = 0;
  CAUSES.forEach(([label, share], ci) => {
    const count = ci === CAUSES.length - 1 ? usable - k : Math.round((usable * share) / 100);
    const cx = stage.x + cw * ((ci % cols) + 0.5);
    const cy = stage.y + ch * (Math.floor(ci / cols) + 0.5) - 12;
    const r = R * Math.sqrt(share / CAUSES[0][1]);
    for (let j = 0; j < count && k < n; j++, k++) {
      const i = o[k];
      const rr = r * Math.sqrt((j + 0.5) / count);
      const th = j * 2.39996;
      L.x[i] = cx + rr * Math.cos(th);
      L.y[i] = cy + rr * Math.sin(th);
      L.c[i] = ci === 0 ? SIGNAL : INK;
      L.a[i] = ci === 0 ? 1 : 0.78;
    }
    L.labels.push({ x: cx, y: cy + R + 20, text: `${label} · ${share}%`, align: "center", color: ci === 0 ? SIGNAL : INK, size: 13, weight: 600 });
  });
  dust(L, o.slice(k), vw, vh, 32);
  return L;
}

/* ---------- case 02: action items → status lanes per source ---------- */
const SOURCES: [string, number[]][] = [
  ["Equipment", [420, 610, 1890]],
  ["Process", [380, 520, 1460]],
  ["Material", [260, 340, 1120]],
  ["Documentation", [190, 260, 840]],
  ["Supplier", [110, 150, 520]],
];
export function lanes(n: number, stage: Rect, vw: number, vh: number, narrow: boolean): Layout {
  const L = empty(n);
  const o = order(n, 41);
  const labelW = narrow ? 96 : 124;
  const legendH = 34;
  const totals = SOURCES.map(([, c]) => c[0] + c[1] + c[2]);
  const all = totals.reduce((a, b) => a + b, 0);
  const max = Math.max(...totals);
  const rowH = (stage.h - legendH) / SOURCES.length;
  const bh = Math.min(40, rowH * 0.62);
  const usable = Math.round(n * 0.94);
  let k = 0;
  SOURCES.forEach(([label, counts], si) => {
    const nRow = si === SOURCES.length - 1 ? usable - k : Math.round((usable * totals[si]) / all);
    const bw = ((stage.w - labelW) * totals[si]) / max;
    const x0 = stage.x + labelW;
    const y0 = stage.y + legendH + rowH * si + (rowH - bh) / 2;
    // a grid of dots filling the bar, column by column, so each status is one solid block
    const cell = Math.sqrt((bw * bh) / Math.max(1, nRow));
    const perCol = Math.max(1, Math.floor(bh / cell));
    const cutA = (nRow * counts[0]) / totals[si];
    const cutB = (nRow * (counts[0] + counts[1])) / totals[si];
    const cs = bw / Math.ceil(nRow / perCol);
    for (let j = 0; j < nRow && k < n; j++, k++) {
      const i = o[k];
      const col = Math.floor(j / perCol);
      const row = j % perCol;
      L.x[i] = x0 + col * cs + cs / 2;
      L.y[i] = y0 + (row + 0.5) * (bh / perCol);
      L.c[i] = j < cutA ? RAMP[0] : j < cutB ? RAMP[1] : RAMP[2];
      L.a[i] = 1;
    }
    L.labels.push({ x: x0 - 14, y: y0 + bh / 2 + 4, text: label, align: "right", color: INK, size: 13, weight: 600 });
  });
  ["Open", "In progress", "Closed"].forEach((t, s) =>
    L.labels.push({ x: stage.x + labelW + s * (narrow ? 78 : 104), y: stage.y + 12, text: `■ ${t}`, color: RAMP[s], size: 12, weight: 600 }),
  );
  dust(L, o.slice(k), vw, vh, 42);
  return L;
}

/* ---------- case 03: five plants, twelve months ---------- */
function wave(seed: number, base: number, swing: number) {
  return Array.from({ length: 12 }, (_, i) => base + Math.sin(i * 0.9 + seed) * swing + Math.cos(i * 2.1 + seed * 3) * swing * 0.5);
}
const PLANTS = [
  { name: "Plant A", v: wave(1, 82, 3), band: [77, 87] },
  { name: "Plant B", v: wave(2, 79, 4), band: [73, 85] },
  { name: "Plant C", v: wave(3, 71, 11), band: [56, 86] },
  { name: "Plant D", v: wave(4, 84, 2.5), band: [80, 88] },
  { name: "Plant E", v: wave(5, 76, 5), band: [69, 83] },
];
const FOCUS = 2;
export function plants(n: number, stage: Rect, vw: number, vh: number, narrow: boolean): Layout {
  const L = empty(n);
  const o = order(n, 51);
  const r = rng(52);
  const labelW = narrow ? 70 : 96;
  const rowH = stage.h / PLANTS.length;
  const x0 = stage.x + labelW;
  const x1 = stage.x + stage.w;
  const per = Math.floor((n * 0.94) / PLANTS.length);
  let k = 0;
  PLANTS.forEach((p, pi) => {
    const top = stage.y + rowH * pi + rowH * 0.1;
    const hh = rowH * 0.8;
    const sy = (v: number) => top + hh - ((v - 50) / 45) * hh; // values 50–95 fill the row
    const at = (t: number) => {
      const f = t * 11;
      const a = Math.floor(f);
      const b = Math.min(11, a + 1);
      return p.v[a] + (p.v[b] - p.v[a]) * (f - a);
    };
    const focus = pi === FOCUS;
    for (let j = 0; j < per && k < n; j++, k++) {
      const i = o[k];
      const t = r();
      L.x[i] = x0 + t * (x1 - x0);
      if (j < per * 0.62) {
        // the line itself
        L.y[i] = sy(at(t)) + (r() - 0.5) * 2.2;
        L.c[i] = focus ? SIGNAL : INK;
        L.a[i] = 1;
      } else {
        // the typical range, as a faint band
        L.y[i] = sy(p.band[0]) + r() * (sy(p.band[1]) - sy(p.band[0]));
        L.c[i] = focus ? SIGNAL : MUTED;
        L.a[i] = focus ? 0.28 : 0.45;
      }
    }
    L.labels.push({ x: stage.x, y: top + hh / 2 + 4, text: p.name, color: focus ? SIGNAL : INK, size: 13, weight: 600 });
  });
  L.labels.push({ x: x1, y: stage.y + stage.h + 18, text: "12 months →", align: "right", color: GREY, size: 12, mono: true });
  dust(L, o.slice(k), vw, vh, 53);
  return L;
}

/* ---------- case 04: response times, before vs after ---------- */
const BEFORE = [3, 6, 9, 12, 14, 15, 13, 12, 9, 7];
const AFTER = [14, 26, 22, 15, 9, 6, 4, 2, 1, 1];
export function histogram(n: number, stage: Rect, vw: number, vh: number): Layout {
  const L = empty(n);
  const o = order(n, 61);
  const half = Math.floor((n * 0.94) / 2);
  const band = stage.w / BEFORE.length;
  const sub = band * 0.42; // width of one sub-column
  const base = stage.y + stage.h - 26;
  const maxCount = (Math.max(...AFTER, ...BEFORE) * half) / 100;
  const cell = Math.sqrt((sub * (stage.h - 50)) / maxCount);
  const perRow = Math.max(1, Math.floor(sub / cell));
  let k = 0;
  const column = (pct: number[], b: number, offset: number, color: number, alpha: number) => {
    const count = Math.round((pct[b] * half) / 100);
    for (let j = 0; j < count && k < n; j++, k++) {
      const i = o[k];
      L.x[i] = stage.x + b * band + offset + (j % perRow) * (sub / perRow) + sub / perRow / 2;
      L.y[i] = base - Math.floor(j / perRow) * cell - cell / 2;
      L.c[i] = color;
      L.a[i] = alpha;
    }
  };
  for (let b = 0; b < BEFORE.length; b++) {
    column(BEFORE, b, band * 0.06, MUTED, 0.9);
    column(AFTER, b, band * 0.52, SKY, 1);
  }
  L.labels.push({ x: stage.x, y: base + 22, text: "← faster", color: GREY, size: 12, mono: true });
  L.labels.push({ x: stage.x + stage.w, y: base + 22, text: "slower →", align: "right", color: GREY, size: 12, mono: true });
  L.labels.push({ x: stage.x, y: stage.y + 4, text: "■ Before", color: MUTED, size: 12, weight: 600 });
  L.labels.push({ x: stage.x + 80, y: stage.y + 4, text: "■ After", color: SKY, size: 12, weight: 600 });
  dust(L, o.slice(k), vw, vh, 62);
  return L;
}

/* ---------- outro: a calm field of stars ---------- */
export function stars(n: number, vw: number, vh: number): Layout {
  const L = empty(n);
  const r = rng(71);
  for (let i = 0; i < n; i++) {
    L.x[i] = r() * vw;
    L.y[i] = r() * vh;
    const lit = r() < 0.04;
    L.c[i] = lit ? SIGNAL : INK;
    L.a[i] = lit ? 0.85 : 0.06 + r() * 0.22;
  }
  return L;
}
