/**
 * The point field: a few thousand dots that are, in turn,
 *
 *   load    : a scatter plot. The dots start as uniform noise and settle into a synthetic sample as
 *             the images arrive, while a real k-means (Lloyd's algorithm) runs on whatever is on
 *             screen: centroids, cluster sizes and inertia are computed, not scripted.
 *   tilt    : a dot histogram. The dots fall with the camera and stack on the roofline read from
 *             the photo itself, so the skyline is a bar chart for a moment before it is a picture.
 *   plot    : a stipple of him, sampled from the cut-out. Then the photograph resolves through it.
 *
 * Plain canvas 2D, no React in here. The caller owns the clock and the frame loop.
 */

export type Rect = { x: number; y: number; w: number; h: number };

/** Everything in CSS pixels. `plot` is the scatter's box, `cover` the photo's box (object-fit: cover). */
export type Layout = { w: number; h: number; plot: Rect; cover: Rect; travel: number };

export type Stage = "load" | "tilt" | "plot" | "resolve";

export type FieldFrame = {
  stage: Stage;
  time: number; // seconds since the run began
  progress: number; // 0..1 loading
  lock: number; // 0..1 the beat after convergence
  tilt: number; // 0..1 linear
  cam: number; // 0..1 eased: where the camera is
  plot: number; // 0..1 linear
  fade: number; // 0..1 linear
};

const TAU = Math.PI * 2;
const INK = "#16181b";
const PLATE = "#eeedea";
/** One tone per cluster, all from the page's own family: ink, slate, mid grey, warm stone. */
const TONES: [number, number, number][] = [
  [22, 24, 27],
  [70, 96, 122],
  [104, 112, 120],
  [134, 126, 114],
];
const css = (c: [number, number, number]) => `rgb(${c[0]},${c[1]},${c[2]})`;
const TONE_CSS = TONES.map(css);

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => v * v * (3 - 2 * v);
const inOut = (v: number) => (v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function gauss(): number {
  const u = 1 - Math.random();
  const v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v);
}

/** Where the cluster centres roughly sit in the plot (they are jittered each run). */
const CENTRES = {
  landscape: [
    [0.17, 0.64],
    [0.4, 0.3],
    [0.63, 0.68],
    [0.85, 0.32],
  ],
  portrait: [
    [0.3, 0.2],
    [0.7, 0.5],
    [0.3, 0.8],
  ],
} as const;

/**
 * The roofline of the skyline, read from the photo: for each of `cols` columns, how far the
 * buildings rise above the waterline, as a fraction of the image height. `top` and `water` are the
 * band to search, in % of the image height. Returns null if the image cannot be read.
 */
export function readRoofline(
  img: HTMLImageElement,
  band: { top: number; water: number },
  cols = 256,
): Float32Array | null {
  if (!img.complete || !img.naturalWidth) return null;
  try {
    const rows = Math.max(8, Math.round((cols * img.naturalHeight) / img.naturalWidth));
    const c = document.createElement("canvas");
    c.width = cols;
    c.height = rows;
    const g = c.getContext("2d", { willReadFrequently: true });
    if (!g) return null;
    g.drawImage(img, 0, 0, cols, rows);
    const y0 = Math.round((band.top / 100) * rows);
    const y1 = Math.min(rows - 1, Math.round((band.water / 100) * rows));
    const d = g.getImageData(0, 0, cols, rows).data;
    const lum = (x: number, y: number) => {
      const i = (y * cols + x) * 4;
      return 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    };
    const out = new Float32Array(cols);
    for (let x = 0; x < cols; x++) {
      // the sky at the top of this column is the reference; a building is clearly darker than it
      let sky = 0;
      for (let y = y0; y < y0 + 4; y++) sky = Math.max(sky, lum(x, y));
      let roof = y1;
      for (let y = y0; y < y1; y++) {
        if (lum(x, y) < sky - 20 && lum(x, y + 1) < sky - 20) {
          roof = y;
          break;
        }
      }
      out[x] = (y1 - roof) / rows;
    }
    return out;
  } catch {
    return null; // a tainted canvas or an odd browser: the intro simply goes without the skyline
  }
}

/** The cut-out, small: its pixels become the stipple of him. */
export function readFigure(img: HTMLImageElement, cols = 200): ImageData | null {
  if (!img.complete || !img.naturalWidth) return null;
  try {
    const tall = img.naturalHeight > img.naturalWidth;
    const w = tall ? Math.round(cols * 0.6) : cols;
    const h = Math.max(8, Math.round((w * img.naturalHeight) / img.naturalWidth));
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d", { willReadFrequently: true });
    if (!g) return null;
    g.drawImage(img, 0, 0, w, h);
    return g.getImageData(0, 0, w, h);
  } catch {
    return null;
  }
}

export class Field {
  readonly n: number;
  readonly k: number;
  iter = 0;
  inertia = 0;
  converged = false;
  hasSkyline = false;
  hasFigure = false;

  // the scatter, in plot units (0..1 both ways)
  private nx: Float32Array; // where a dot starts: noise
  private ny: Float32Array;
  private tx: Float32Array; // where it belongs: the sample
  private ty: Float32Array;
  private dx: Float32Array; // where it is drawn right now
  private dy: Float32Array;
  private lag: Float32Array; // 0..1: when it starts to move, and by how much it trails
  private ph: Float32Array;
  private size: Float32Array;
  private sway: Float32Array;
  private assign: Uint8Array;

  // k-means
  private cx: Float32Array; // computed centroids
  private cy: Float32Array;
  private vx: Float32Array; // drawn centroids (eased)
  private vy: Float32Array;
  private count: Uint32Array;
  private sdx: Float32Array;
  private sdy: Float32Array;
  private trail: number[][];
  private history: number[] = [];
  private aspect = 1.6;

  // the skyline, in cover units
  private roof: Float32Array | null = null;
  private water = 0.5;
  private sx: Float32Array;
  private sy: Float32Array;
  private sOn: Uint8Array;
  private dot = 2;

  // him, in cover units
  private fig: ImageData | null = null;
  private fx: Float32Array;
  private fy: Float32Array;
  private fr: Float32Array;
  private fd: Float32Array; // delay
  private fcol: Uint8Array;
  private fcss: string[] = [];

  private font = "10px monospace";

  constructor(n: number, clusters: number, portrait: boolean) {
    const all = portrait ? CENTRES.portrait : CENTRES.landscape;
    const centres = all.slice(0, Math.max(1, Math.min(clusters, all.length, TONES.length)));
    const k = centres.length;
    this.n = n;
    this.k = k;
    const f = () => new Float32Array(n);
    this.nx = f();
    this.ny = f();
    this.tx = f();
    this.ty = f();
    this.dx = f();
    this.dy = f();
    this.lag = f();
    this.ph = f();
    this.size = f();
    this.sway = f();
    this.sx = f();
    this.sy = f();
    this.fx = f();
    this.fy = f();
    this.fr = f();
    this.fd = f();
    this.sOn = new Uint8Array(n);
    this.fcol = new Uint8Array(n * 3);
    this.assign = new Uint8Array(n).fill(Math.min(2, k - 1));
    this.cx = new Float32Array(k);
    this.cy = new Float32Array(k);
    this.vx = new Float32Array(k);
    this.vy = new Float32Array(k);
    this.count = new Uint32Array(k);
    this.sdx = new Float32Array(k);
    this.sdy = new Float32Array(k);
    this.trail = Array.from({ length: k }, () => []);

    const centre = centres.map(([x, y]) => [x + (Math.random() - 0.5) * 0.07, y + (Math.random() - 0.5) * 0.07]);
    const spread = centres.map(() =>
      portrait
        ? [0.1 + Math.random() * 0.04, 0.055 + Math.random() * 0.025]
        : [0.058 + Math.random() * 0.028, 0.085 + Math.random() * 0.045],
    );
    const weight = centres.map(() => 0.75 + Math.random() * 0.6);
    const total = weight.reduce((a, b) => a + b, 0);
    for (let i = 0; i < n; i++) {
      this.nx[i] = Math.random();
      this.ny[i] = Math.random();
      if (Math.random() < 0.16) {
        // background noise that stays noise
        this.tx[i] = 0.02 + Math.random() * 0.96;
        this.ty[i] = 0.02 + Math.random() * 0.96;
      } else {
        let pick = Math.random() * total;
        let c = 0;
        while (c < k - 1 && pick > weight[c]) pick -= weight[c++];
        this.tx[i] = Math.min(0.99, Math.max(0.01, centre[c][0] + gauss() * spread[c][0]));
        this.ty[i] = Math.min(0.99, Math.max(0.01, centre[c][1] + gauss() * spread[c][1]));
      }
      this.dx[i] = this.nx[i];
      this.dy[i] = this.ny[i];
      this.lag[i] = Math.random();
      this.ph[i] = Math.random() * TAU;
      this.size[i] = 1.15 + Math.random() * 0.8;
      this.sway[i] = Math.random() - 0.5;
      this.sx[i] = this.tx[i];
      this.sy[i] = 0.45;
    }
    for (let c = 0; c < k; c++) {
      // a deliberately poor first guess, so there is a path to draw
      this.cx[c] = this.vx[c] = Math.min(0.95, Math.max(0.05, centre[c][0] + (Math.random() - 0.5) * 0.36));
      this.cy[c] = this.vy[c] = Math.min(0.95, Math.max(0.05, centre[c][1] + (Math.random() - 0.5) * 0.36));
      this.trail[c].push(this.cx[c], this.cy[c]);
    }
  }

  setFont(family: string) {
    this.font = `500 10px ${family}`;
  }

  /** Move every dot to where it is at this point of the loading: noise settling into the sample. */
  place(progress: number, time: number) {
    const S = 0.55;
    for (let i = 0; i < this.n; i++) {
      const q = smooth(clamp01(progress * (1 + S) - this.lag[i] * S));
      const wob = 0.011 * (1 - 0.8 * q);
      const w = 0.7 + this.lag[i] * 1.1;
      this.dx[i] = mix(this.nx[i], this.tx[i], q) + Math.sin(time * w + this.ph[i]) * wob;
      this.dy[i] = mix(this.ny[i], this.ty[i], q) + Math.cos(time * w * 0.87 + this.ph[i] * 1.7) * wob * this.aspect;
    }
  }

  /** One iteration of Lloyd's algorithm on the dots as drawn. Returns how far the centroids moved. */
  step(): number {
    const { n, k, aspect } = this;
    const sumX = new Float64Array(k);
    const sumY = new Float64Array(k);
    const sqX = new Float64Array(k);
    const sqY = new Float64Array(k);
    this.count.fill(0);
    let total = 0;
    for (let i = 0; i < n; i++) {
      const x = this.dx[i];
      const y = this.dy[i];
      let best = 0;
      let bestD = Infinity;
      for (let c = 0; c < k; c++) {
        const ax = (x - this.cx[c]) * aspect;
        const ay = y - this.cy[c];
        const dist = ax * ax + ay * ay;
        if (dist < bestD) {
          bestD = dist;
          best = c;
        }
      }
      this.assign[i] = best;
      this.count[best]++;
      sumX[best] += x;
      sumY[best] += y;
      sqX[best] += x * x;
      sqY[best] += y * y;
      total += bestD;
    }
    let moved = 0;
    for (let c = 0; c < k; c++) {
      const m = this.count[c];
      if (!m) continue;
      const mx = sumX[c] / m;
      const my = sumY[c] / m;
      moved = Math.max(moved, Math.hypot((mx - this.cx[c]) * aspect, my - this.cy[c]));
      this.cx[c] = mx;
      this.cy[c] = my;
      this.sdx[c] = Math.sqrt(Math.max(0, sqX[c] / m - mx * mx));
      this.sdy[c] = Math.sqrt(Math.max(0, sqY[c] / m - my * my));
      const t = this.trail[c];
      t.push(mx, my);
      if (t.length > 120) t.splice(0, 2);
    }
    this.iter++;
    this.inertia = total / n;
    this.history.push(this.inertia);
    if (this.history.length > 80) this.history.shift();
    return moved;
  }

  setRoofline(roof: Float32Array | null, waterPct: number) {
    this.roof = roof;
    this.water = waterPct / 100;
  }

  setFigure(fig: ImageData | null) {
    this.fig = fig;
  }

  /** (Re)builds the targets for a window size. Call after the layout or either reading changes. */
  layout(L: Layout) {
    this.aspect = L.plot.w / Math.max(1, L.plot.h);
    this.buildSkyline(L);
    this.buildFigure(L);
  }

  /** Dots sorted so that each cluster lands on its own stretch of the skyline, west to east. */
  private order(): number[] {
    const rank = Array.from({ length: this.k }, (_, c) => c).sort((a, b) => this.cx[a] - this.cx[b]);
    const pos = new Array<number>(this.k);
    rank.forEach((c, i) => (pos[c] = i));
    const key = (i: number) => pos[this.assign[i]] * 4 + this.dx[i];
    return Array.from({ length: this.n }, (_, i) => i).sort((a, b) => key(a) - key(b));
  }

  private buildSkyline(L: Layout) {
    const roof = this.roof;
    this.hasSkyline = false;
    if (!roof) return;
    const { cover } = L;
    const cols = roof.length;
    const left = Math.max(0, cover.x);
    const right = Math.min(L.w, cover.x + cover.w);
    let area = 0;
    for (let x = left; x < right; x += 4) {
      const u = (x - cover.x) / cover.w;
      area += roof[Math.min(cols - 1, Math.floor(u * cols))] * cover.h * 4;
    }
    if (area < 400) return;
    // grid pitch chosen so the histogram uses nearly every dot
    const s = Math.min(12, Math.max(4.5, Math.sqrt(area / (this.n * 0.94))));
    this.dot = Math.min(2.5, Math.max(1.1, s * 0.3));
    const waterY = cover.y + this.water * cover.h;
    const cells: number[] = [];
    for (let x = left + s / 2; x < right; x += s) {
      const u = (x - cover.x) / cover.w;
      const rise = roof[Math.min(cols - 1, Math.floor(u * cols))] * cover.h;
      const stack = Math.round(rise / s);
      for (let j = 0; j < stack; j++) cells.push(u, (waterY - s * (j + 0.5) - cover.y) / cover.h);
    }
    let count = cells.length / 2;
    if (!count) return;
    // more cells than dots: keep a random subset, still in west-to-east order
    let keep: number[] = Array.from({ length: count }, (_, i) => i);
    if (count > this.n) {
      for (let i = count - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [keep[i], keep[j]] = [keep[j], keep[i]];
      }
      keep = keep.slice(0, this.n).sort((a, b) => a - b);
      count = this.n;
    }
    const order = this.order();
    for (let o = 0; o < this.n; o++) {
      const i = order[o];
      // spread the dots evenly over the cells; the few left over ride along and fade
      const slot = Math.floor((o / this.n) * count);
      const cell = keep[slot];
      const first = Math.floor(((o - 1) / this.n) * count) !== slot || o === 0;
      this.sx[i] = cells[cell * 2];
      this.sy[i] = cells[cell * 2 + 1];
      this.sOn[i] = first ? 1 : 0;
    }
    this.hasSkyline = true;
  }

  private buildFigure(L: Layout) {
    const fig = this.fig;
    this.hasFigure = false;
    if (!fig) return;
    const { width: w, height: h, data } = fig;
    // weight = how opaque and how dark a pixel is, so hair, beard and blazer carry the drawing
    const cum = new Float64Array(w * h);
    let total = 0;
    for (let p = 0; p < w * h; p++) {
      const a = data[p * 4 + 3] / 255;
      const l = (0.299 * data[p * 4] + 0.587 * data[p * 4 + 1] + 0.114 * data[p * 4 + 2]) / 255;
      total += a < 0.5 ? 0 : 0.34 + 0.66 * (1 - l);
      cum[p] = total;
    }
    if (total < 50) return;
    const picks = new Array<number>(this.n);
    for (let i = 0; i < this.n; i++) {
      const r = Math.random() * total;
      let lo = 0;
      let hi = w * h - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (cum[mid] < r) lo = mid + 1;
        else hi = mid;
      }
      picks[i] = lo;
    }
    // west-to-east on both sides, so the streams do not cross more than they must
    picks.sort((a, b) => (a % w) - (b % w));
    const from = Array.from({ length: this.n }, (_, i) => i).sort((a, b) => this.sx[a] - this.sx[b]);
    let cxm = 0;
    let cym = 0;
    for (let o = 0; o < this.n; o++) {
      const i = from[o];
      const p = picks[o];
      this.fx[i] = ((p % w) + Math.random()) / w;
      this.fy[i] = (Math.floor(p / w) + Math.random()) / h;
      const r = data[p * 4];
      const g = data[p * 4 + 1];
      const b = data[p * 4 + 2];
      this.fcol[i * 3] = r;
      this.fcol[i * 3 + 1] = g;
      this.fcol[i * 3 + 2] = b;
      const dark = 1 - (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      this.fr[i] = 1.25 + dark * 1.35;
      this.fcss[i] = `rgb(${r},${g},${b})`;
      cxm += this.fx[i];
      cym += this.fy[i];
    }
    cxm /= this.n;
    cym /= this.n;
    // he gathers from the middle outwards
    const ratio = L.cover.w / Math.max(1, L.cover.h);
    let far = 0.0001;
    for (let i = 0; i < this.n; i++) {
      this.fd[i] = Math.hypot((this.fx[i] - cxm) * ratio, this.fy[i] - cym);
      far = Math.max(far, this.fd[i]);
    }
    for (let i = 0; i < this.n; i++) this.fd[i] = (this.fd[i] / far) * 0.34 + this.lag[i] * 0.1;
    this.hasFigure = true;
  }

  // ── drawing ────────────────────────────────────────────────────────────────────────────────

  draw(g: CanvasRenderingContext2D, L: Layout, f: FieldFrame, dt: number) {
    g.clearRect(0, 0, L.w, L.h);
    const ease = 1 - Math.exp(-dt * 7);
    for (let c = 0; c < this.k; c++) {
      this.vx[c] += (this.cx[c] - this.vx[c]) * ease;
      this.vy[c] += (this.cy[c] - this.vy[c]) * ease;
    }
    if (f.stage === "load") {
      this.scatter(g, L, 0.5 + 0.36 * smooth(f.progress));
      this.chrome(g, L, 1, f);
    } else if (f.stage === "tilt") {
      const camY = f.cam * L.travel;
      const a = 1 - clamp01(f.tilt / 0.42);
      if (a > 0) {
        g.save();
        g.translate(0, -camY);
        this.chrome(g, L, a, f);
        g.restore();
      }
      this.fall(g, L, f.tilt, camY);
    } else if (f.stage === "plot") {
      this.gather(g, L, f.plot);
    } else {
      this.settle(g, L, 1 - smooth(clamp01(f.fade)));
    }
    g.globalAlpha = 1;
  }

  private scatter(g: CanvasRenderingContext2D, L: Layout, alpha: number) {
    const P = L.plot;
    g.globalAlpha = alpha;
    for (let c = 0; c < this.k; c++) {
      g.fillStyle = TONE_CSS[c];
      g.beginPath();
      for (let i = 0; i < this.n; i++) {
        if (this.assign[i] !== c) continue;
        const x = P.x + this.dx[i] * P.w;
        const y = P.y + this.dy[i] * P.h;
        g.moveTo(x + this.size[i], y);
        g.arc(x, y, this.size[i], 0, TAU);
      }
      g.fill();
    }
  }

  /** Axes, the inertia trace and the centroid reticles: everything that makes the sky a chart. */
  private chrome(g: CanvasRenderingContext2D, L: Layout, a: number, f: FieldFrame) {
    const P = L.plot;
    const x0 = Math.round(P.x) - 14.5;
    const y1 = Math.round(P.y + P.h) + 14.5;
    g.lineWidth = 1;
    g.strokeStyle = INK;
    g.fillStyle = INK;
    g.font = this.font;
    if ("letterSpacing" in g) (g as unknown as { letterSpacing: string }).letterSpacing = "1.4px";
    g.textBaseline = "middle";

    // axes with ticks
    g.globalAlpha = 0.5 * a;
    g.beginPath();
    g.moveTo(x0, P.y - 6);
    g.lineTo(x0, y1);
    g.lineTo(P.x + P.w + 6, y1);
    for (let t = 0; t <= 10; t++) {
      const len = t % 5 === 0 ? 7 : 4;
      const tx = Math.round(P.x + (P.w * t) / 10) + 0.5;
      const ty = Math.round(P.y + (P.h * t) / 10) + 0.5;
      g.moveTo(tx, y1);
      g.lineTo(tx, y1 + len);
      g.moveTo(x0, ty);
      g.lineTo(x0 - len, ty);
    }
    g.stroke();
    g.globalAlpha = 0.62 * a;
    g.textAlign = "right";
    g.fillText("X1", P.x + P.w + 4, y1 + 18);
    g.textAlign = "left";
    g.fillText("X2", x0 + 8, P.y - 4);

    // inertia per iteration, top right: the loader's own little chart
    const hist = this.history;
    if (hist.length > 1) {
      const bw = Math.min(132, P.w * 0.3);
      const bh = 30;
      const bx = P.x + P.w - bw;
      const by = P.y - 22;
      let max = 0;
      let min = Infinity;
      for (const v of hist) {
        max = Math.max(max, v);
        min = Math.min(min, v);
      }
      const span = max - min || 1;
      g.globalAlpha = 0.62 * a;
      g.textAlign = "right";
      g.fillText("INERTIA / ITER", bx + bw, by - 12);
      g.globalAlpha = 0.3 * a;
      g.beginPath();
      g.moveTo(bx, by + bh + 0.5);
      g.lineTo(bx + bw, by + bh + 0.5);
      g.stroke();
      g.globalAlpha = 0.9 * a;
      g.lineWidth = 1.25;
      g.beginPath();
      let lx = bx;
      let ly = by;
      for (let i = 0; i < hist.length; i++) {
        lx = bx + (bw * i) / (hist.length - 1);
        ly = by + bh - ((hist[i] - min) / span) * (bh - 3) - 1;
        if (i) g.lineTo(lx, ly);
        else g.moveTo(lx, ly);
      }
      g.stroke();
      g.lineWidth = 1;
      g.beginPath();
      g.arc(lx, ly, 2.4, 0, TAU);
      g.fill();
    }

    // centroids
    const lock = smooth(clamp01(f.lock));
    for (let c = 0; c < this.k; c++) {
      const x = P.x + this.vx[c] * P.w;
      const y = P.y + this.vy[c] * P.h;
      const tone = TONE_CSS[c === 3 ? 2 : c];

      // the path it took, iteration by iteration
      const t = this.trail[c];
      g.strokeStyle = tone;
      g.globalAlpha = 0.4 * a;
      g.beginPath();
      for (let i = 0; i < t.length; i += 2) {
        const px = P.x + t[i] * P.w;
        const py = P.y + t[i + 1] * P.h;
        if (i) g.lineTo(px, py);
        else g.moveTo(px, py);
      }
      g.lineTo(x, y);
      g.stroke();
      g.fillStyle = tone;
      g.fillRect(P.x + t[0] * P.w - 1.5, P.y + t[1] * P.h - 1.5, 3, 3);

      // one and a half standard deviations: it tightens as the noise drains away
      if (this.iter > 0) {
        g.globalAlpha = 0.34 * a;
        g.setLineDash([2, 5]);
        g.beginPath();
        g.ellipse(x, y, Math.max(6, this.sdx[c] * P.w * 1.5), Math.max(6, this.sdy[c] * P.h * 1.5), 0, 0, TAU);
        g.stroke();
        g.setLineDash([]);
      }

      // the reticle
      g.strokeStyle = INK;
      g.fillStyle = INK;
      g.globalAlpha = 0.92 * a;
      const r = mix(11, 7, lock);
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      for (let q = 0; q < 4; q++) {
        const ux = Math.cos((q * TAU) / 4);
        const uy = Math.sin((q * TAU) / 4);
        g.moveTo(x + ux * (r + 3), y + uy * (r + 3));
        g.lineTo(x + ux * (r + 10), y + uy * (r + 10));
      }
      g.stroke();
      g.beginPath();
      g.arc(x, y, 1.6, 0, TAU);
      g.fill();
      if (lock > 0) {
        // brackets close around it when it stops moving
        const b = mix(26, 16, lock);
        g.globalAlpha = 0.92 * a * lock;
        g.lineWidth = 1.5;
        g.beginPath();
        for (const [sx, sy] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          g.moveTo(x + sx * b, y + sy * (b - 6));
          g.lineTo(x + sx * b, y + sy * b);
          g.lineTo(x + sx * (b - 6), y + sy * b);
        }
        g.stroke();
        g.lineWidth = 1;
      }
      const right = x + 150 < L.w;
      const lx = x + (right ? 26 : -26);
      const name = `C${c + 1}${lock > 0.5 ? " · LOCK" : ""}`;
      const size = `N ${String(this.count[c]).padStart(4, "0")}`;
      // a pale plate, so the label reads over its own dots
      const tw = Math.max(g.measureText(name).width, g.measureText(size).width) + 10;
      g.globalAlpha = 0.7 * a;
      g.fillStyle = PLATE;
      g.fillRect(right ? lx - 5 : lx - tw + 5, y - 14, tw, 29);
      g.fillStyle = INK;
      g.textAlign = right ? "left" : "right";
      g.globalAlpha = 0.95 * a;
      g.fillText(name, lx, y - 6);
      g.globalAlpha = 0.66 * a;
      g.fillText(size, lx, y + 7);
    }
    g.textAlign = "left";
  }

  /** Tilt: the dots drop through the sky with the camera and stack on the roofline. */
  private fall(g: CanvasRenderingContext2D, L: Layout, tilt: number, camY: number) {
    const { plot: P, cover: C } = L;
    const on = this.hasSkyline;
    for (let pass = 0; pass <= this.k; pass++) {
      // one pass per cluster tone, then the leftovers, fading
      const spare = pass === this.k;
      g.fillStyle = spare ? TONE_CSS[2] : TONE_CSS[pass];
      g.globalAlpha = spare || !on ? 0.86 * (1 - smooth(clamp01(tilt / 0.7))) : 0.86;
      if (g.globalAlpha <= 0.004) continue;
      g.beginPath();
      for (let i = 0; i < this.n; i++) {
        const lit = on && this.sOn[i] === 1;
        if (spare ? lit : !lit || this.assign[i] !== pass) continue;
        const m = inOut(clamp01((tilt - 0.05 - this.lag[i] * 0.3) / 0.62));
        const x0 = P.x + this.dx[i] * P.w;
        const y0 = P.y + this.dy[i] * P.h;
        const x1 = C.x + this.sx[i] * C.w;
        const y1 = C.y + this.sy[i] * C.h + L.travel;
        const x = mix(x0, x1, m) + Math.sin(m * Math.PI) * this.sway[i] * L.w * 0.09;
        const y = mix(y0, y1, m) - camY;
        if (y < -8 || y > L.h + 8) continue;
        const r = mix(this.size[i], this.dot, m);
        g.moveTo(x + r, y);
        g.arc(x, y, r, 0, TAU);
      }
      g.fill();
    }
  }

  /** Plot: the histogram lets go of the skyline and gathers into him, taking the photo's colours. */
  private gather(g: CanvasRenderingContext2D, L: Layout, t: number) {
    const C = L.cover;
    for (let i = 0; i < this.n; i++) {
      const m = inOut(clamp01((t - this.fd[i]) / 0.56));
      const lit = this.hasSkyline && this.sOn[i] === 1;
      const alpha = lit ? 0.88 : 0.88 * m;
      if (alpha < 0.01) continue;
      const x0 = C.x + this.sx[i] * C.w;
      const y0 = C.y + this.sy[i] * C.h;
      const x1 = C.x + this.fx[i] * C.w;
      const y1 = C.y + this.fy[i] * C.h;
      const bow = Math.sin(m * Math.PI) * this.sway[i];
      const x = mix(x0, x1, m) + bow * (y1 - y0) * 0.35;
      const y = mix(y0, y1, m) - bow * (x1 - x0) * 0.35;
      const tone = TONES[this.assign[i]];
      const c = smooth(m);
      g.globalAlpha = alpha;
      g.fillStyle =
        m >= 1
          ? this.fcss[i]
          : `rgb(${mix(tone[0], this.fcol[i * 3], c) | 0},${mix(tone[1], this.fcol[i * 3 + 1], c) | 0},${mix(tone[2], this.fcol[i * 3 + 2], c) | 0})`;
      const r = mix(this.dot, this.fr[i], m);
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fill();
    }
  }

  /** Resolve: the dots hold their place and thin out while the photograph comes up through them. */
  private settle(g: CanvasRenderingContext2D, L: Layout, alpha: number) {
    if (alpha <= 0.004) return;
    const C = L.cover;
    if (this.hasFigure) {
      g.globalAlpha = 0.88 * alpha;
      for (let i = 0; i < this.n; i++) {
        g.fillStyle = this.fcss[i];
        g.beginPath();
        g.arc(C.x + this.fx[i] * C.w, C.y + this.fy[i] * C.h, this.fr[i] * (0.6 + 0.4 * alpha), 0, TAU);
        g.fill();
      }
    } else if (this.hasSkyline) {
      g.globalAlpha = 0.86 * alpha;
      for (let c = 0; c < this.k; c++) {
        g.fillStyle = TONE_CSS[c];
        g.beginPath();
        for (let i = 0; i < this.n; i++) {
          if (this.sOn[i] !== 1 || this.assign[i] !== c) continue;
          const x = C.x + this.sx[i] * C.w;
          const y = C.y + this.sy[i] * C.h;
          g.moveTo(x + this.dot, y);
          g.arc(x, y, this.dot, 0, TAU);
        }
        g.fill();
      }
    }
  }
}
