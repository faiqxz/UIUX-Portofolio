/*
  Glyph engine: draws a picture as text, one letter per cell, in one ink.

  The input is a density map (0 = bare stone, 1 = full ink). Every cell is sampled as a 2×3 block of
  sub-cells and gets the character whose own ink is distributed most like it, so edges come out as
  strokes that follow them (/, |, Λ, Γ …) and not just as darker or lighter letters. Each cell also gets one of
  a few ink strengths, which gives the picture its half-tones.

  Letters are pre-rendered into an atlas and only cells that changed are redrawn.
*/

/** Latin, Greek and punctuation, all present in JetBrains Mono. */
export const CHARS = " .·':,;-_~\"^/\\|()<>+=*!ιτγλνυοσςρκχπηαδθφψωξζcrsvxzLJΓΛΤΥΙΠΝΗΜΑΔΟΘΞΣΦΨΩΚΧΕΒΡΖ#%&@80";
/** What a cell shows while it is being carved, touched or glitching. */
const LETTERS = "ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ";
const LETTER_IDX = Array.from(LETTERS, ch => CHARS.indexOf(ch));
/** Characters used for flat areas, where the shape doesn't matter and an even texture of letters looks best. */
const TEXTURE = ".·:;ιτγνυοσςρκχπηαδθφψωξζcsvxzJLΓΛΤΥΙΠΝΗΜΑΔΟΘΣΦΨΩΚΧΕΒΡΖ&%#";

export const FONT = '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';
const SX = 2;
const SY = 3;
const SUB = SX * SY;
const LEVELS = 9;

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

export function hash2(x: number, y: number): number {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

interface Shapes {
  /** Ink coverage of every character in each of the 2×3 parts of a cell, scaled so the darkest part is 1. */
  parts: Float32Array;
  /** TEXTURE characters from lightest to darkest, with their mean coverage. */
  ramp: { c: number; v: number }[];
}
const shapeCache = new Map<string, Shapes>();
function glyphShapes(weight: number, ratio: number): Shapes {
  const key = `${weight}|${ratio.toFixed(3)}`;
  const hit = shapeCache.get(key);
  if (hit) return hit;
  const h = 48;
  const w = Math.round(h * ratio);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.font = `${weight} ${h * 0.98}px ${FONT}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  const out = new Float32Array(CHARS.length * SUB);
  let max = 0;
  for (let i = 0; i < CHARS.length; i++) {
    g.clearRect(0, 0, w, h);
    g.fillText(CHARS[i], w / 2, h * 0.53);
    const d = g.getImageData(0, 0, w, h).data;
    for (let sy = 0; sy < SY; sy++) {
      for (let sx = 0; sx < SX; sx++) {
        const x0 = Math.floor((sx * w) / SX), x1 = Math.floor(((sx + 1) * w) / SX);
        const y0 = Math.floor((sy * h) / SY), y1 = Math.floor(((sy + 1) * h) / SY);
        let s = 0;
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) s += d[(y * w + x) * 4 + 3];
        const v = s / (255 * (x1 - x0) * (y1 - y0));
        out[i * SUB + sy * SX + sx] = v;
        if (v > max) max = v;
      }
    }
  }
  for (let i = 0; i < out.length; i++) out[i] /= max || 1;
  const ramp = Array.from(new Set(TEXTURE), ch => {
    const c = CHARS.indexOf(ch);
    let v = 0;
    for (let k = 0; k < SUB; k++) v += out[c * SUB + k] / SUB;
    return { c, v };
  }).sort((a, b) => a.v - b.v);
  const res = { parts: out, ramp };
  shapeCache.set(key, res);
  return res;
}

export interface FieldOptions {
  /** Font size in CSS px; a cell is ratio × size wide and size tall. */
  size: number;
  ratio?: number;
  weight?: number;
  /** Ink colours from faint to full, spread over LEVELS strengths. */
  inks: string[];
  /** Glitch colours: the two fringes of the colour split. */
  split?: [string, string];
  /** Size of the pieces a glitch breaks off: 1 is normal, less means smaller pieces and a few more of them. */
  chop?: number;
  /** How strongly a cell is also washed with its ink, behind the letter (0..1). Carries the half-tones. */
  wash?: number;
  /** Densities below / above these become bare / full ink. */
  black?: number;
  white?: number;
  /** Curve applied to the density before choosing letters (<1 darkens, >1 lightens). */
  gamma?: number;
}

export interface FrameInput {
  /** ms since the picture first came into view, or Infinity for the finished picture. */
  age: number;
  /** ms clock for the glitches; negative turns them off. */
  clock: number;
  pointer: { x: number; y: number } | null;
}

/* ── the glitch: a short burst every few seconds, and a small twitch in between ── */

const CYCLE = 4400;
const STEP = 75;

/** How hard the picture glitches at this moment, 0 (not at all) to 1. */
export function glitchAt(clock: number) {
  if (clock < 0) return 0;
  const n = Math.floor(clock / CYCLE);
  const t = clock - n * CYCLE;
  const burst = 250 + hash2(n, 11) * 900;
  // a burst stutters: now and then the clean picture shows through for a step
  if (t >= burst && t < burst + 450 + hash2(n, 23) * 450) return hash2(Math.floor(clock / STEP), 5) < 0.84 ? 1 : 0;
  const twitch = 2700 + hash2(n, 37) * 1100;
  return t >= twitch && t < twitch + 160 ? 0.35 : 0;
}

interface Block {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  /** 0 scrambled letters, 1 cut out of solid ink, 2 missing */
  kind: number;
}

/** What is torn, and how far, during one step. Blocks start on the picture itself, never in the empty space around it. */
function tear(step: number, force: number, cols: number, rows: number, glyph: Uint8Array, chop: number) {
  const r = (k: number) => hash2(step * 13 + k, step + k * 7);
  const shift = new Int16Array(rows);
  const more = force / Math.sqrt(chop);
  const slices = Math.round((3 + r(1) * 5) * more);
  for (let k = 0; k < slices; k++) {
    const y0 = Math.floor(r(10 + k) * rows);
    const tall = 1 + Math.floor(r(30 + k) ** 2 * rows * 0.09 * chop);
    const far = Math.round((1 + r(50 + k) ** 1.6 * cols * 0.13 * chop) * (r(70 + k) < 0.5 ? -1 : 1) * (0.4 + 0.6 * force));
    shift.fill(far, y0, Math.min(rows, y0 + tall));
  }
  const blocks: Block[] = [];
  const count = Math.round((1 + r(2) * 4) * more);
  const busy = new Uint8Array(rows); // rows with a block in them
  for (let k = 0; k < count; k++) {
    let x0 = 0;
    let y0 = 0;
    let found = false;
    for (let t = 0; t < 8 && !found; t++) {
      x0 = Math.floor(r(90 + k + t * 200) * cols * 0.85);
      y0 = Math.floor(r(110 + k + t * 200) * rows);
      found = glyph[y0 * cols + x0] > 0 && glyph[y0 * cols + Math.min(cols - 1, x0 + 2)] > 0;
    }
    if (!found) continue;
    blocks.push({ x0, y0, x1: x0 + 3 + Math.floor(r(130 + k) * cols * 0.22 * chop), y1: y0 + 1 + Math.floor(r(150 + k) ** 2 * rows * 0.045 * chop), kind: Math.floor(r(170 + k) * 3) });
    const b = blocks[blocks.length - 1];
    busy.fill(1, b.y0, Math.min(rows, b.y1));
  }
  // for some of the steps the colours come apart too: over the whole picture, or only in a few bands when the pieces are small
  const split = new Uint8Array(rows);
  if (r(3) < 0.5 * force) {
    if (chop === 1) split.fill(1 + Math.round(r(4)));
    else
      for (let k = 0; k < 4; k++) {
        const y0 = Math.floor(r(190 + k) * rows);
        split.fill(1, y0, Math.min(rows, y0 + 2 + Math.floor(r(210 + k) * rows * 0.16 * chop)));
      }
  }
  return { shift, blocks, busy, split };
}

export class GlyphField {
  cols = 0;
  rows = 0;
  cellW = 0;
  cellH = 0;
  /** How many letters the finished picture uses. */
  count = 0;
  private dpr = 1;
  private w = 1;
  private h = 1;
  private atlas: HTMLCanvasElement | null = null;
  private glyph = new Uint8Array(0);
  private level = new Uint8Array(0);
  private born = new Float32Array(0);
  private seed = new Float32Array(0);
  private prev = new Int32Array(0);
  private ctx: CanvasRenderingContext2D;

  constructor(
    private canvas: HTMLCanvasElement,
    private o: FieldOptions
  ) {
    this.ctx = canvas.getContext("2d")!;
  }

  /** Lay the grid over a cssW × cssH box and read the picture into it. `paint` draws the density map (white = ink). */
  build(cssW: number, cssH: number, dpr: number, paint: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
    const ratio = this.o.ratio ?? 0.6;
    const weight = this.o.weight ?? 500;
    this.dpr = Math.min(2, dpr || 1);
    this.h = Math.max(3, Math.round(this.o.size * this.dpr));
    this.w = Math.max(2, Math.round(this.o.size * ratio * this.dpr));
    this.cellW = this.w / this.dpr;
    this.cellH = this.h / this.dpr;
    const cols = (this.cols = Math.max(1, Math.ceil(cssW / this.cellW)));
    const rows = (this.rows = Math.max(1, Math.ceil(cssH / this.cellH)));
    const { canvas } = this;
    canvas.width = cols * this.w;
    canvas.height = rows * this.h;
    canvas.style.width = `${cols * this.cellW}px`;
    canvas.style.height = `${rows * this.cellH}px`;

    // density, SX × SY samples per cell
    const s = document.createElement("canvas");
    s.width = cols * SX;
    s.height = rows * SY;
    const g = s.getContext("2d", { willReadFrequently: true })!;
    g.fillStyle = "#000";
    g.fillRect(0, 0, s.width, s.height);
    g.imageSmoothingQuality = "high";
    g.setTransform(s.width / (cols * this.cellW), 0, 0, s.height / (rows * this.cellH), 0, 0);
    paint(g, cols * this.cellW, rows * this.cellH);
    const px = g.getImageData(0, 0, s.width, s.height).data;

    const { parts, ramp } = glyphShapes(weight, this.w / this.h);
    const top = ramp[ramp.length - 1].v;
    const n = cols * rows;
    const L = LEVELS;
    const gamma = this.o.gamma ?? 1;
    const lo0 = this.o.black ?? 0;
    const span = (this.o.white ?? 1) - lo0;
    this.glyph = new Uint8Array(n);
    this.level = new Uint8Array(n);
    this.born = new Float32Array(n);
    this.seed = new Float32Array(n);
    this.prev = new Int32Array(n).fill(-1);
    this.count = 0;
    const v = new Float32Array(SUB);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        const sd = (this.seed[i] = hash2(x + 17, y + 5));
        let avg = 0;
        let lo = 1;
        let hi = 0;
        for (let sy = 0; sy < SY; sy++) {
          for (let sx = 0; sx < SX; sx++) {
            const p = ((y * SY + sy) * cols * SX + x * SX + sx) * 4;
            const d = Math.pow(clamp01(((0.299 * px[p] + 0.587 * px[p + 1] + 0.114 * px[p + 2]) / 255 - lo0) / span), gamma);
            v[sy * SX + sx] = d;
            avg += d;
            if (d < lo) lo = d;
            if (d > hi) hi = d;
          }
        }
        avg /= SUB;
        // top to bottom, a little ragged, like a block being worked from the crown down
        this.born[i] = 1500 * (y / rows) + 520 * sd;
        if (avg < 0.035) continue;
        let best = 0;
        if (hi - lo < 0.26) {
          // flat: a random letter of about the right weight
          const want = avg * top;
          let k = 0;
          while (k < ramp.length - 1 && ramp[k].v < want) k++;
          k += Math.round((hash2(x * 3 + 1, y * 7 + 2) - 0.5) * 7);
          best = ramp[Math.max(0, Math.min(ramp.length - 1, k))].c;
        } else {
          // an edge runs through the cell: the character shaped most like it
          let bestD = Infinity;
          for (let c = 1; c < CHARS.length; c++) {
            let e = 0;
            for (let q = 0; q < SUB; q++) {
              const z = v[q] * 0.7 - parts[c * SUB + q];
              e += z * z;
            }
            if (e < bestD) {
              bestD = e;
              best = c;
            }
          }
        }
        this.glyph[i] = best;
        // ink strength, slightly dithered
        this.level[i] = Math.min(L - 1, Math.floor(avg * (L - 1) + 0.25 + sd * 0.5));
        this.count++;
      }
    }

    // atlas: one row per ink strength, the wash behind the letter included
    const atlas = document.createElement("canvas");
    atlas.width = CHARS.length * this.w;
    atlas.height = (L + 3) * this.h; // and three more rows for the glitch
    const a = atlas.getContext("2d")!;
    a.font = `${weight} ${this.h * 0.98}px ${FONT}`;
    a.textAlign = "center";
    a.textBaseline = "middle";
    const { inks } = this.o;
    const wash = this.o.wash ?? 0;
    for (let l = 0; l < L; l++) {
      const f = l / (L - 1);
      a.fillStyle = inks[Math.round(f * (inks.length - 1))];
      if (wash) {
        a.globalAlpha = wash * f;
        a.fillRect(0, l * this.h, atlas.width, this.h);
        a.globalAlpha = 1;
      }
      for (let c = 1; c < CHARS.length; c++) a.fillText(CHARS[c], (c + 0.5) * this.w, (l + 0.53) * this.h);
    }
    const strong = inks[inks.length - 1];
    const [near, far] = this.o.split ?? [strong, strong];
    for (const [l, colour] of [[L, near], [L + 1, far]] as [number, string][]) {
      a.fillStyle = colour;
      a.globalAlpha = 0.28;
      a.fillRect(0, l * this.h, atlas.width, this.h);
      a.globalAlpha = 1;
      for (let c = 1; c < CHARS.length; c++) a.fillText(CHARS[c], (c + 0.5) * this.w, (l + 0.53) * this.h);
    }
    a.fillStyle = inks[Math.min(3, inks.length - 1)];
    a.fillRect(0, (L + 2) * this.h, atlas.width, this.h);
    a.globalCompositeOperation = "destination-out";
    for (let c = 1; c < CHARS.length; c++) a.fillText(CHARS[c], (c + 0.5) * this.w, (L + 2.53) * this.h);
    this.atlas = atlas;
  }

  /** Draw one frame. Returns true while something is still moving on its own (the carving). */
  frame({ age, clock, pointer }: FrameInput): boolean {
    const { ctx, atlas, cols, rows, w, h, glyph, level, born, seed, prev } = this;
    if (!atlas) return false;
    const L = LEVELS;
    const tick = Math.floor((clock < 0 ? 0 : clock) / 110);
    const carving = age < 2300;
    const force = carving ? 0 : glitchAt(clock);
    const step = Math.floor(clock / STEP);
    const torn = force ? tear(step, force, cols, rows, glyph, this.o.chop ?? 1) : null;
    const px = pointer ? pointer.x / this.cellW : -1e4;
    const py = pointer ? pointer.y / this.cellH : -1e4;
    const asp = this.cellH / this.cellW;
    const R = 46 / this.cellW;
    for (let y = 0; y < rows; y++) {
      const dyy = (y - py) * asp;
      const line = y * cols;
      const off = torn ? torn.shift[y] : 0;
      const apart = off ? 1 + (Math.abs(off) >> 2) : torn ? torn.split[y] : 0;
      const hit = torn ? torn.busy[y] : 0;
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        let gi = glyph[i];
        let li = level[i];
        if (apart) {
          const sx = x - off;
          gi = sx >= 0 && sx < cols ? glyph[line + sx] : 0;
          li = gi ? level[line + sx] : 0;
          if (!gi) {
            // the two colours show where the picture has moved away from itself
            const l = sx - apart;
            const r = sx + apart;
            if (l >= 0 && l < cols && glyph[line + l]) {
              gi = glyph[line + l];
              li = L;
            } else if (r >= 0 && r < cols && glyph[line + r]) {
              gi = glyph[line + r];
              li = L + 1;
            }
          }
        }
        if (hit) {
          for (const b of torn!.blocks) {
            if (x < b.x0 || x >= b.x1 || y < b.y0 || y >= b.y1) continue;
            if (b.kind === 2) gi = 0;
            else if (gi || b.kind === 1) {
              gi = LETTER_IDX[(hash2(x + step, y + step * 3) * 24) | 0];
              li = b.kind === 1 ? L + 2 : Math.max(li, L - 3);
            }
          }
        }
        if (carving && age < born[i] + 260) {
          const left = born[i] + 260 - age;
          if (left > 260) {
            // uncut stone: a light, even wall of letters
            gi = seed[i] > 0.42 ? LETTER_IDX[(seed[i] * 977) % 24 | 0] : 0;
            li = 0;
          } else if (gi || seed[i] > 0.7) {
            gi = LETTER_IDX[(seed[i] * 977 + tick * 7) % 24 | 0];
            li = gi && glyph[i] ? Math.min(L - 1, level[i] + 1) : 1;
          }
        } else if (gi) {
          const dx = x - px;
          const d2 = dx * dx + dyy * dyy;
          if (d2 < R * R && Math.sqrt(d2) / R < 0.55 + seed[i] * 0.45) {
            gi = LETTER_IDX[(seed[i] * 977 + tick * (1 + seed[i] * 3)) % 24 | 0];
          }
        }
        const key = gi ? gi * (L + 3) + li + 1 : 0;
        if (prev[i] === key) continue;
        prev[i] = key;
        ctx.clearRect(x * w, y * h, w, h);
        if (gi) ctx.drawImage(atlas, gi * w, li * h, w, h, x * w, y * h, w, h);
      }
    }
    return carving;
  }
}

/** Load an image once per address. */
const loaded = new Map<string, Promise<HTMLImageElement>>();
export function loadImage(src: string) {
  let p = loaded.get(src);
  if (!p) {
    p = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
    loaded.set(src, p);
  }
  return p;
}
