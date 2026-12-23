(() => {
  // src/ascii/glyph.ts
  var CHARS = ` .\xB7':,;-_~"^/\\|()<>+=*!\u03B9\u03C4\u03B3\u03BB\u03BD\u03C5\u03BF\u03C3\u03C2\u03C1\u03BA\u03C7\u03C0\u03B7\u03B1\u03B4\u03B8\u03C6\u03C8\u03C9\u03BE\u03B6crsvxzLJ\u0393\u039B\u03A4\u03A5\u0399\u03A0\u039D\u0397\u039C\u0391\u0394\u039F\u0398\u039E\u03A3\u03A6\u03A8\u03A9\u039A\u03A7\u0395\u0392\u03A1\u0396#%&@80`;
  var LETTERS = "\u0391\u0392\u0393\u0394\u0395\u0396\u0397\u0398\u0399\u039A\u039B\u039C\u039D\u039E\u039F\u03A0\u03A1\u03A3\u03A4\u03A5\u03A6\u03A7\u03A8\u03A9";
  var LETTER_IDX = Array.from(LETTERS, (ch) => CHARS.indexOf(ch));
  var TEXTURE = ".\xB7:;\u03B9\u03C4\u03B3\u03BD\u03C5\u03BF\u03C3\u03C2\u03C1\u03BA\u03C7\u03C0\u03B7\u03B1\u03B4\u03B8\u03C6\u03C8\u03C9\u03BE\u03B6csvxzJL\u0393\u039B\u03A4\u03A5\u0399\u03A0\u039D\u0397\u039C\u0391\u0394\u039F\u0398\u03A3\u03A6\u03A8\u03A9\u039A\u03A7\u0395\u0392\u03A1\u0396&%#";
  var FONT = '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';
  var SX = 2;
  var SY = 3;
  var SUB = SX * SY;
  var LEVELS = 9;
  var clamp01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
  function hash2(x, y) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
    h = Math.imul(h ^ h >>> 13, 1274126177);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  }
  var shapeCache = /* @__PURE__ */ new Map();
  function glyphShapes(weight, ratio) {
    const key = `${weight}|${ratio.toFixed(3)}`;
    const hit = shapeCache.get(key);
    if (hit) return hit;
    const h = 48;
    const w = Math.round(h * ratio);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d", { willReadFrequently: true });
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
          const x0 = Math.floor(sx * w / SX), x1 = Math.floor((sx + 1) * w / SX);
          const y0 = Math.floor(sy * h / SY), y1 = Math.floor((sy + 1) * h / SY);
          let s = 0;
          for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) s += d[(y * w + x) * 4 + 3];
          const v = s / (255 * (x1 - x0) * (y1 - y0));
          out[i * SUB + sy * SX + sx] = v;
          if (v > max) max = v;
        }
      }
    }
    for (let i = 0; i < out.length; i++) out[i] /= max || 1;
    const ramp = Array.from(new Set(TEXTURE), (ch) => {
      const c2 = CHARS.indexOf(ch);
      let v = 0;
      for (let k = 0; k < SUB; k++) v += out[c2 * SUB + k] / SUB;
      return { c: c2, v };
    }).sort((a, b) => a.v - b.v);
    const res = { parts: out, ramp };
    shapeCache.set(key, res);
    return res;
  }
  var GlyphField = class {
    constructor(canvas, o) {
      this.canvas = canvas;
      this.o = o;
      this.cols = 0;
      this.rows = 0;
      this.cellW = 0;
      this.cellH = 0;
      /** How many letters the finished picture uses. */
      this.count = 0;
      this.dpr = 1;
      this.w = 1;
      this.h = 1;
      this.atlas = null;
      this.glyph = new Uint8Array(0);
      this.level = new Uint8Array(0);
      this.born = new Float32Array(0);
      this.seed = new Float32Array(0);
      this.prev = new Int32Array(0);
      this.ctx = canvas.getContext("2d");
    }
    /** Lay the grid over a cssW × cssH box and read the picture into it. `paint` draws the density map (white = ink). */
    build(cssW, cssH, dpr, paint) {
      const ratio = this.o.ratio ?? 0.6;
      const weight = this.o.weight ?? 500;
      this.dpr = Math.min(2, dpr || 1);
      this.h = Math.max(3, Math.round(this.o.size * this.dpr));
      this.w = Math.max(2, Math.round(this.o.size * ratio * this.dpr));
      this.cellW = this.w / this.dpr;
      this.cellH = this.h / this.dpr;
      const cols = this.cols = Math.max(1, Math.ceil(cssW / this.cellW));
      const rows = this.rows = Math.max(1, Math.ceil(cssH / this.cellH));
      const { canvas } = this;
      canvas.width = cols * this.w;
      canvas.height = rows * this.h;
      canvas.style.width = `${cols * this.cellW}px`;
      canvas.style.height = `${rows * this.cellH}px`;
      const s = document.createElement("canvas");
      s.width = cols * SX;
      s.height = rows * SY;
      const g = s.getContext("2d", { willReadFrequently: true });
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
          const sd = this.seed[i] = hash2(x + 17, y + 5);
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
          this.born[i] = 1500 * (y / rows) + 520 * sd;
          if (avg < 0.035) continue;
          let best = 0;
          if (hi - lo < 0.26) {
            const want = avg * top;
            let k = 0;
            while (k < ramp.length - 1 && ramp[k].v < want) k++;
            k += Math.round((hash2(x * 3 + 1, y * 7 + 2) - 0.5) * 7);
            best = ramp[Math.max(0, Math.min(ramp.length - 1, k))].c;
          } else {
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
          this.level[i] = Math.min(L - 1, Math.floor(avg * (L - 1) + 0.25 + sd * 0.5));
          this.count++;
        }
      }
      const atlas = document.createElement("canvas");
      atlas.width = CHARS.length * this.w;
      atlas.height = L * this.h;
      const a = atlas.getContext("2d");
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
      this.atlas = atlas;
    }
    /** Draw one frame. Returns true while something is still moving on its own (the carving). */
    frame({ age, clock, pointer }) {
      const { ctx, atlas, cols, rows, w, h, glyph, level, born, seed, prev } = this;
      if (!atlas) return false;
      const L = LEVELS;
      const tick = Math.floor((clock < 0 ? 0 : clock) / 110);
      const carving = age < 2300;
      const PASS = 5200;
      const ph = clock >= 0 && !carving ? clock % 11e3 / PASS : 2;
      const head = ph <= 1 ? ph * 1.24 - 0.12 : -9;
      const px = pointer ? pointer.x / this.cellW : -1e4;
      const py = pointer ? pointer.y / this.cellH : -1e4;
      const asp = this.cellH / this.cellW;
      const R = 46 / this.cellW;
      for (let y = 0; y < rows; y++) {
        const dyy = (y - py) * asp;
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x;
          let gi = glyph[i];
          let li = level[i];
          if (carving && age < born[i] + 260) {
            const left = born[i] + 260 - age;
            if (left > 260) {
              gi = seed[i] > 0.42 ? LETTER_IDX[seed[i] * 977 % 24 | 0] : 0;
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
            } else if (head > -1) {
              const p = x / cols * 0.55 + y / rows * 0.45;
              const k = Math.abs(p - head) / 0.055;
              if (k < 1 && seed[i] > k * 0.9) gi = LETTER_IDX[(seed[i] * 977 + tick * (1 + seed[i] * 2)) % 24 | 0];
            }
          }
          const key = gi ? gi * L + li + 1 : 0;
          if (prev[i] === key) continue;
          prev[i] = key;
          ctx.clearRect(x * w, y * h, w, h);
          if (gi) ctx.drawImage(atlas, gi * w, li * h, w, h, x * w, y * h, w, h);
        }
      }
      return carving;
    }
  };
  var loaded = /* @__PURE__ */ new Map();
  function loadImage(src) {
    let p = loaded.get(src);
    if (!p) {
      p = new Promise((resolve, reject) => {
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

  // scripts/og-src.ts
  (async () => {
    await Promise.all([document.fonts.load(`500 16px ${FONT}`, "ABC"), document.fonts.load(`500 16px ${FONT}`, "\u0391\u0392\u0393")]);
    await document.fonts.ready;
    const img = await loadImage("../public/images/statues/athena.webp");
    const canvas = document.querySelector("canvas");
    const w = 520;
    const h = w * img.naturalHeight / img.naturalWidth;
    const f = new GlyphField(canvas, { size: 7, inks: ["#8fa8d8", "#5f80c6", "#2f55ac", "#17409b", "#0c2560"], wash: 0.55, gamma: 0.9, black: 0.06, white: 0.8 });
    f.build(w, h, 2, (g) => g.drawImage(img, 0, 0, w, h));
    f.frame({ age: Infinity, clock: -1, pointer: null });
    document.body.dataset.ready = "1";
  })();
})();
