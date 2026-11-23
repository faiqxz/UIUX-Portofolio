(() => {
  // src/ascii/engine.ts
  var hexToRgb = (h) => {
    const n = parseInt(h.replace("#", ""), 16);
    return [n >> 16 & 255, n >> 8 & 255, n & 255];
  };
  var PALETTE = [
    // night blues and slates (0-11)
    "#070b16",
    "#0c1426",
    "#111d36",
    "#182848",
    "#22355c",
    "#2f4570",
    "#405887",
    "#566e9e",
    "#7489b5",
    "#9aabcf",
    "#c3cfe6",
    "#e9eefb",
    // aurora greens (12-18)
    "#0d332c",
    "#104c3b",
    "#156c48",
    "#1e9157",
    "#35bf6c",
    "#74eb9b",
    "#c2fbd6",
    // teals (19-22)
    "#0d5653",
    "#147d76",
    "#27ab9c",
    "#79e3d3",
    // violets (23-28)
    "#251a4c",
    "#3c2670",
    "#5f3896",
    "#8a52c0",
    "#b985e0",
    "#ddc2f5",
    // rose and reds (29-33)
    "#46131c",
    "#7a1f34",
    "#b8325b",
    "#ff5c9a",
    "#ffa6c8",
    // warm light (34-38)
    "#7a3a12",
    "#c8611c",
    "#ffa743",
    "#ffd27a",
    "#fff3cf",
    // snow and smoke (39-41)
    "#b9c2d6",
    "#dde3ef",
    "#f7f9ff"
  ];
  var GLYPHS = [" ", "\xB7", "\u2022", "\u25CF", "+", "*", "|", "/", "\\", "_", "-", "=", "#", "^", "o", ".", "'", "<", ">", "[", "]", "\u25B2", "\u2588", "\u2591", "\u2592", "~", ":", "\u2726"];
  var G = Object.fromEntries(GLYPHS.map((g, i) => [g, i]));
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.47);
  var lutCache = /* @__PURE__ */ new Map();
  function paletteLut(palette) {
    const key = palette.join();
    const hit = lutCache.get(key);
    if (hit) return hit;
    const pal = palette.map(hexToRgb);
    const lut = new Uint8Array(32768);
    for (let r = 0; r < 32; r++) {
      for (let g = 0; g < 32; g++) {
        for (let b = 0; b < 32; b++) {
          const R = r * 8 + 4, Gc = g * 8 + 4, B = b * 8 + 4;
          let best = 0;
          let bestD = Infinity;
          for (let i = 0; i < pal.length; i++) {
            const dr = R - pal[i][0], dg = Gc - pal[i][1], db = B - pal[i][2];
            const rm = (R + pal[i][0]) / 2;
            const d = (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db;
            if (d < bestD) {
              bestD = d;
              best = i;
            }
          }
          lut[r << 10 | g << 5 | b] = best;
        }
      }
    }
    lutCache.set(key, lut);
    return lut;
  }
  var Grid = class {
    constructor(cols, rows) {
      this.cols = cols;
      this.rows = rows;
      this.n = cols * rows;
      this.r = new Float32Array(this.n);
      this.g = new Float32Array(this.n);
      this.b = new Float32Array(this.n);
      this.v = new Float32Array(this.n);
      this.gl = new Int8Array(this.n).fill(-1);
    }
    clear() {
      this.v.fill(0);
      this.gl.fill(-1);
    }
    set(i, r, g, b, v) {
      this.r[i] = r;
      this.g[i] = g;
      this.b[i] = b;
      this.v[i] = v;
      this.gl[i] = -1;
    }
    glyph(i, glyph, r, g, b) {
      this.r[i] = r;
      this.g[i] = g;
      this.b[i] = b;
      this.v[i] = 1;
      this.gl[i] = glyph;
    }
  };
  var AsciiRenderer = class {
    constructor(canvas, opts) {
      this.s = 1;
      // device pixels per cell
      this.dpr = 1;
      this.cols = 0;
      this.rows = 0;
      this.atlas = null;
      this.prev = new Int32Array(0);
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: true });
      this.palette = opts.palette ?? PALETTE;
      this.lut = paletteLut(this.palette);
      this.cell = opts.cell;
      this.dots = opts.dots ?? [0.13, 0.25, 0.4];
      this.font = opts.font ?? '"JetBrains Mono", ui-monospace, monospace';
    }
    /** Size the canvas to cover cssW × cssH and return the grid dimensions. */
    resize(cssW, cssH, dpr) {
      this.dpr = Math.min(dpr || 1, 2);
      this.s = Math.max(2, Math.round(this.cell * this.dpr));
      const cssCell = this.s / this.dpr;
      this.cols = Math.max(1, Math.ceil(cssW / cssCell));
      this.rows = Math.max(1, Math.ceil(cssH / cssCell));
      this.canvas.width = this.cols * this.s;
      this.canvas.height = this.rows * this.s;
      this.canvas.style.width = `${this.cols * this.s / this.dpr}px`;
      this.canvas.style.height = `${this.rows * this.s / this.dpr}px`;
      this.buildAtlas();
      this.prev = new Int32Array(this.cols * this.rows).fill(-1);
      return { cols: this.cols, rows: this.rows };
    }
    buildAtlas() {
      const s = this.s;
      const atlas = document.createElement("canvas");
      atlas.width = GLYPHS.length * s;
      atlas.height = this.palette.length * s;
      const a = atlas.getContext("2d");
      a.textAlign = "center";
      a.textBaseline = "middle";
      a.font = `${Math.round(s * 0.92)}px ${this.font}`;
      this.palette.forEach((hex, ci) => {
        a.fillStyle = hex;
        GLYPHS.forEach((ch, gi) => {
          const x = gi * s;
          const y = ci * s;
          if (gi === 0) return;
          if (gi <= 3) {
            a.beginPath();
            a.arc(x + s / 2, y + s / 2, Math.max(0.6, s * this.dots[gi - 1]), 0, Math.PI * 2);
            a.fill();
          } else if (ch === "\u2588") {
            a.fillRect(x, y, s, s);
          } else {
            a.fillText(ch, x + s / 2, y + s / 2 + s * 0.04);
          }
        });
      });
      this.atlas = atlas;
    }
    /** Redraw everything on the next render (after the canvas was cleared externally). */
    invalidate() {
      this.prev.fill(-1);
    }
    render(grid, levelBias = 0) {
      const { ctx, s, lut, atlas, prev } = this;
      if (!atlas) return;
      const cols = Math.min(grid.cols, this.cols);
      const rows = Math.min(grid.rows, this.rows);
      const P = this.palette.length;
      for (let y = 0; y < rows; y++) {
        const by = (y & 3) * 4;
        for (let x = 0; x < cols; x++) {
          const i = y * grid.cols + x;
          let gi = grid.gl[i];
          if (gi < 0) {
            const v = grid.v[i] + levelBias;
            gi = v <= 0 ? 0 : Math.floor(v * 3.999 + 0.5 + BAYER[by + (x & 3)]);
            if (gi < 0) gi = 0;
            else if (gi > 3) gi = 3;
          }
          let key = 0;
          let ci = 0;
          if (gi > 0) {
            const r = grid.r[i], g = grid.g[i], b = grid.b[i];
            ci = lut[(r >= 1 ? 31 : r <= 0 ? 0 : r * 32 | 0) << 10 | (g >= 1 ? 31 : g <= 0 ? 0 : g * 32 | 0) << 5 | (b >= 1 ? 31 : b <= 0 ? 0 : b * 32 | 0)];
            key = gi * P + ci + 1;
          }
          const pi = y * this.cols + x;
          if (prev[pi] === key) continue;
          prev[pi] = key;
          ctx.clearRect(x * s, y * s, s, s);
          if (key) ctx.drawImage(atlas, gi * s, ci * s, s, s, x * s, y * s, s, s);
        }
      }
    }
  };
  function hash2(x, y) {
    let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
    h = Math.imul(h ^ h >>> 13, 1274126177);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  }
  function noise2(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = x - xi, fy = y - yi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, oct = 4) {
    let s = 0, a = 0.5, f = 1, n = 0;
    for (let i = 0; i < oct; i++) {
      s += a * noise2(x * f, y * f);
      n += a;
      a *= 0.5;
      f *= 2.03;
    }
    return s / n;
  }
  var clamp01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
  var smooth = (a, b, v) => {
    const t = clamp01((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  var mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  var rgb = (h) => {
    const [r, g, b] = hexToRgb(h);
    return [r / 255, g / 255, b / 255];
  };
  function sampleImage(img, w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const x = c.getContext("2d", { willReadFrequently: true });
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = "high";
    x.drawImage(img, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data;
    const n = w * h;
    const sp = { w, h, r: new Float32Array(n), g: new Float32Array(n), b: new Float32Array(n), a: new Float32Array(n) };
    for (let i = 0; i < n; i++) {
      const a = d[i * 4 + 3] / 255;
      sp.a[i] = a;
      sp.r[i] = a > 0 ? d[i * 4] / 255 : 0;
      sp.g[i] = a > 0 ? d[i * 4 + 1] / 255 : 0;
      sp.b[i] = a > 0 ? d[i * 4 + 2] / 255 : 0;
    }
    return sp;
  }

  // src/ascii/scenes.ts
  var C = {
    void: rgb("#070b16"),
    night: rgb("#0c1426"),
    navy: rgb("#111d36"),
    dusk: rgb("#182848"),
    slate: rgb("#2f4570"),
    slate2: rgb("#405887"),
    steel: rgb("#566e9e"),
    mist: rgb("#9aabcf"),
    snow: rgb("#dde3ef"),
    white: rgb("#f7f9ff"),
    g1: rgb("#156c48"),
    g2: rgb("#35bf6c"),
    g3: rgb("#74eb9b"),
    g4: rgb("#c2fbd6"),
    teal: rgb("#27ab9c"),
    teal2: rgb("#79e3d3"),
    v1: rgb("#3c2670"),
    v2: rgb("#5f3896"),
    v3: rgb("#8a52c0"),
    v4: rgb("#b985e0"),
    rose: rgb("#ff5c9a"),
    rose2: rgb("#ffa6c8"),
    wine: rgb("#7a1f34"),
    ember: rgb("#c8611c"),
    amber: rgb("#ffa743"),
    gold: rgb("#ffd27a"),
    cream: rgb("#fff3cf")
  };
  var lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
  function syntheticRocket(w, h) {
    const n = w * h;
    const sp = { w, h, r: new Float32Array(n), g: new Float32Array(n), b: new Float32Array(n), a: new Float32Array(n) };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const u = (x + 0.5) / w - 0.5;
        const v = (y + 0.5) / h;
        const half = v < 0.3 ? 0.32 * Math.sqrt(v / 0.3) : v < 0.85 ? 0.32 : 0.32 - (v - 0.85) * 0.8;
        const fin = v > 0.62 && v < 0.96 && Math.abs(u) < 0.5 && Math.abs(u) > 0.25;
        const i = y * w + x;
        if (Math.abs(u) < half || fin) {
          const col = v < 0.28 || fin ? C.rose : Math.abs(v - 0.45) < 0.05 && Math.abs(u) < 0.12 ? C.teal2 : C.white;
          sp.r[i] = col[0];
          sp.g[i] = col[1];
          sp.b[i] = col[2];
          sp.a[i] = 1;
        }
      }
    }
    return sp;
  }
  function rocketSprite(img, h) {
    const w = Math.max(3, Math.round(h * (434 / 1100)));
    return img ? sampleImage(img, w, h) : syntheticRocket(w, h);
  }
  function drawSprite(grid, sp, cx, bottom, shade = 1) {
    const x0 = Math.round(cx - sp.w / 2);
    const y0 = Math.round(bottom - sp.h);
    for (let sy = 0; sy < sp.h; sy++) {
      const y = y0 + sy;
      if (y < 0 || y >= grid.rows) continue;
      for (let sx = 0; sx < sp.w; sx++) {
        const x = x0 + sx;
        if (x < 0 || x >= grid.cols) continue;
        const k = sy * sp.w + sx;
        const a = sp.a[k];
        if (a < 0.35) continue;
        const r = sp.r[k], g = sp.g[k], b = sp.b[k];
        grid.set(y * grid.cols + x, r * shade, g * shade, b * shade, clamp01((0.4 + 0.65 * lum(r, g, b)) * a * shade));
      }
    }
  }
  function drawFlame(grid, cx, top, width, length, t) {
    for (let dy = 0; dy < length; dy++) {
      const y = Math.round(top + dy);
      if (y < 0 || y >= grid.rows) continue;
      const k = dy / length;
      const half = width * (1 - k * 0.85) * 0.5;
      for (let x = Math.floor(cx - half - 1); x <= Math.ceil(cx + half + 1); x++) {
        if (x < 0 || x >= grid.cols) continue;
        const e = Math.abs(x + 0.5 - cx) / (half + 0.5);
        if (e > 1) continue;
        const flick = noise2(x * 0.7, (y - t * 30) * 0.5);
        const heat = (1 - k) * (1 - e * 0.7) * (0.65 + 0.5 * flick);
        if (heat < 0.18) continue;
        const col = heat > 0.75 ? C.cream : heat > 0.55 ? C.gold : heat > 0.38 ? C.amber : C.rose;
        grid.set(y * grid.cols + x, col[0], col[1], col[2], clamp01(heat + 0.25));
      }
    }
  }
  function drawSmoke(grid, cx, from, ground, spread, amount, t, tint = C.snow) {
    if (amount <= 0.01) return;
    const yTop = Math.max(0, Math.floor(from));
    const yBot = Math.min(grid.rows - 1, Math.ceil(ground));
    for (let y = yTop; y <= yBot; y++) {
      const d = y - from;
      const nearGround = smooth(ground - 8, ground, y);
      const half = 1.5 + d * 0.22 + nearGround * spread;
      for (let x = Math.floor(cx - half); x <= Math.ceil(cx + half); x++) {
        if (x < 0 || x >= grid.cols) continue;
        const e = Math.abs(x - cx) / half;
        if (e > 1) continue;
        const n = fbm(x * 0.16 + t * 0.15, y * 0.2 + t * 0.6, 3);
        const dens = (n * 1.4 - 0.25) * (1 - e * e) * amount;
        if (dens < 0.12) continue;
        const i = y * grid.cols + x;
        const col = mixc(C.mist, tint, clamp01(n * 1.3 - 0.2));
        grid.set(i, col[0], col[1], col[2], clamp01(dens + 0.2));
      }
    }
  }
  var auroraLaunch = ({ cols: W, rows: H, images, narrow, tune = {} }) => {
    const WL = Math.round(H * (tune.waterline ?? (narrow ? 0.84 : 0.72)));
    const mh = tune.mountains ?? (narrow ? 0.55 : 1);
    const padX = Math.round(W * (tune.padX ?? (narrow ? 0.7 : 0.78)));
    const auroraY = tune.aurora ?? 0.3;
    const rocket = rocketSprite(images.rocket, Math.max(10, Math.round(H * (tune.rocket ?? (narrow ? 0.17 : 0.3)))));
    const padHalf = Math.round(rocket.w * 1.6 + 6);
    const land = new Grid(W, H);
    const isLand = new Uint8Array(W * H);
    const farTop = new Float32Array(W);
    const nearTop = new Float32Array(W);
    for (let x = 0; x < W; x++) {
      farTop[x] = WL - (H * 0.12 + Math.pow(fbm(x * 0.03, 1.3, 4), 1.3) * H * 0.42) * mh;
      const flat = smooth(padHalf + 6, padHalf - 2, Math.abs(x - padX));
      const peak = (H * 0.03 + Math.pow(fbm(x * 0.045 + 9, 4.1, 4), 1.7) * H * 0.38) * mh;
      nearTop[x] = WL - (peak * (1 - flat) + 1.5 * flat);
    }
    for (let x = 0; x < W; x++) {
      const slopeF = farTop[Math.min(W - 1, x + 1)] - farTop[Math.max(0, x - 1)];
      const slopeN = nearTop[Math.min(W - 1, x + 1)] - nearTop[Math.max(0, x - 1)];
      for (let y = 0; y < WL; y++) {
        const i = y * W + x;
        if (y >= nearTop[x]) {
          const depth = y - nearTop[x];
          const snowLine = 1.5 + noise2(x * 0.3, 5) * 2.5;
          const high = nearTop[x] < WL - H * 0.16;
          const lit = slopeN > 0 ? 0.12 : 0;
          if (high && depth < snowLine) land.set(i, C.mist[0], C.mist[1], C.mist[2], 0.55 + lit);
          else {
            const c = mixc(C.navy, C.dusk, noise2(x * 0.2, y * 0.2));
            land.set(i, c[0], c[1], c[2], 0.42 + lit + noise2(x * 0.5, y * 0.5) * 0.12);
          }
          isLand[i] = 2;
        } else if (y >= farTop[x]) {
          const depth = y - farTop[x];
          const snowLine = 2 + noise2(x * 0.25, 1) * 4;
          const lit = slopeF > 0 ? 0.14 : 0;
          if (depth < snowLine && farTop[x] < WL - H * 0.3) land.set(i, C.snow[0], C.snow[1], C.snow[2], 0.62 + lit);
          else {
            const c = mixc(C.slate, C.slate2, noise2(x * 0.15, y * 0.15) + lit);
            land.set(i, c[0], c[1], c[2], 0.3 + lit + noise2(x * 0.4, y * 0.4) * 0.12);
          }
          isLand[i] = 1;
        }
      }
    }
    const towerX = padX - Math.round(rocket.w / 2) - 3;
    const towerTop = WL - 1 - Math.round(rocket.h * 1.05);
    for (let y = towerTop; y < WL; y++) {
      for (const [dx, ch] of [
        [0, "|"],
        [1, y % 2 ? "\\" : "/"],
        [2, "|"]
      ]) {
        const x = towerX - 1 + dx;
        if (x < 0 || x >= W || y < 0) continue;
        land.glyph(y * W + x, G[ch], C.steel[0], C.steel[1], C.steel[2]);
        isLand[y * W + x] = 3;
      }
    }
    for (const arm of [0.3, 0.62]) {
      const y = WL - 1 - Math.round(rocket.h * arm);
      for (let x = towerX + 2; x < padX - rocket.w / 2 + 1; x++) {
        if (x >= 0 && x < W && y >= 0) {
          land.glyph(y * W + x, G["="], C.steel[0], C.steel[1], C.steel[2]);
          isLand[y * W + x] = 3;
        }
      }
    }
    for (let x = padX - padHalf; x <= padX + padHalf; x++) {
      if (x < 0 || x >= W) continue;
      land.glyph((WL - 1) * W + x, G["="], C.mist[0], C.mist[1], C.mist[2]);
      isLand[(WL - 1) * W + x] = 3;
    }
    const lamps = [
      [towerX, towerTop - 1],
      [padX - padHalf, WL - 2],
      [padX + padHalf, WL - 2]
    ];
    const stars = [];
    for (let y = 0; y < WL - 2; y++) for (let x = 0; x < W; x++) if (hash2(x, y) < 0.011) stars.push(y * W + x);
    const edge = new Float32Array(W);
    const height = new Float32Array(W);
    const amp = new Float32Array(W);
    const edge2 = new Float32Array(W);
    const amp2 = new Float32Array(W);
    return {
      draw(grid, t, { progress }) {
        const lift = Math.pow(smooth(0.04, 0.95, progress), 1.7);
        const alt = lift * (WL + rocket.h + 4);
        const rocketBottom = WL - 1 - alt;
        for (let x = 0; x < W; x++) {
          edge[x] = H * auroraY + (fbm(x * 0.012 + t * 0.03, t * 0.02, 3) - 0.5) * H * 0.34;
          height[x] = H * (0.1 + 0.22 * noise2(x * 0.05 + t * 0.12, 2.2));
          amp[x] = smooth(0.32, 0.68, fbm(x * 0.018 - t * 0.05, 7.7, 3));
          edge2[x] = H * (auroraY - 0.14) + (fbm(x * 0.02 - t * 0.025, 3.3, 3) - 0.5) * H * 0.2;
          amp2[x] = smooth(0.45, 0.75, fbm(x * 0.025 + t * 0.04, 11.1, 3)) * 0.7;
        }
        for (let y = 0; y < WL; y++) {
          const sky = mixc(C.void, C.navy, y / WL);
          const skyV = 0.07 + 0.09 * (y / WL);
          for (let x = 0; x < W; x++) {
            const i = y * W + x;
            if (isLand[i]) {
              grid.r[i] = land.r[i];
              grid.g[i] = land.g[i];
              grid.b[i] = land.b[i];
              grid.v[i] = land.v[i];
              grid.gl[i] = land.gl[i];
              continue;
            }
            let r = sky[0], g = sky[1], b = sky[2], v = skyV;
            const d = edge[x] - y;
            let A = 0;
            let k = 0;
            if (d >= 0 && d < height[x]) {
              k = d / height[x];
              const ray = 0.5 + 0.5 * noise2(x * 0.32 + t * 0.5, y * 0.05 - t * 0.2);
              A = Math.pow(1 - k, 1.4) * ray;
            } else if (d < 0) A = Math.exp(-(d * d) / 3) * 0.7;
            A *= amp[x];
            const d2 = edge2[x] - y;
            let A2 = 0;
            if (d2 >= 0 && d2 < H * 0.12) A2 = Math.pow(1 - d2 / (H * 0.12), 1.6) * (0.5 + 0.5 * noise2(x * 0.4 - t * 0.4, 1.7));
            else if (d2 < 0) A2 = Math.exp(-(d2 * d2) / 2.5) * 0.5;
            A2 *= amp2[x];
            if (A > 0.04 || A2 > 0.04) {
              let col;
              if (A >= A2) col = k < 0.18 ? mixc(C.g3, C.g4, clamp01(A - 0.5)) : k < 0.55 ? mixc(C.g2, C.teal, (k - 0.18) / 0.37) : mixc(C.teal, C.v3, (k - 0.55) / 0.45);
              else col = mixc(C.v3, C.v4, A2);
              const a = Math.max(A, A2);
              const m = clamp01(a * 1.3);
              r = r + (col[0] - r) * m;
              g = g + (col[1] - g) * m;
              b = b + (col[2] - b) * m;
              v = Math.max(v, a * 0.95);
            }
            grid.r[i] = r;
            grid.g[i] = g;
            grid.b[i] = b;
            grid.v[i] = v;
            grid.gl[i] = -1;
          }
        }
        for (const i of stars) {
          if (grid.v[i] > 0.3) continue;
          const tw = 0.5 + 0.5 * Math.sin(t * 1.7 + i % 97);
          if (tw < 0.25) continue;
          const big = hash2(i, 7) > 0.88 && tw > 0.8;
          grid.glyph(i, big ? G["+"] : G["\xB7"], C.mist[0] * tw + 0.2, C.mist[1] * tw + 0.2, C.mist[2] * tw + 0.25);
        }
        lamps.forEach(([lx, ly], k) => {
          if (lx < 0 || lx >= W || ly < 0 || ly >= H) return;
          const on = Math.sin(t * 3 + k * 2) > -0.3;
          grid.glyph(ly * W + lx, G["\u2022"], on ? C.gold[0] : C.ember[0], on ? C.gold[1] : C.ember[1], on ? C.gold[2] : C.ember[2]);
        });
        if (lift > 2e-3) {
          drawSmoke(grid, padX, rocketBottom + rocket.h * 0.05, WL - 1, padHalf * 1.2, smooth(0, 0.25, lift) * (1 - smooth(0.7, 1, lift) * 0.6), t);
          drawFlame(grid, padX, rocketBottom - 0.5, rocket.w * 0.5, rocket.h * (0.32 + 0.06 * Math.sin(t * 22)), t);
        }
        drawSprite(grid, rocket, padX, rocketBottom);
        for (let y = WL; y < H; y++) {
          const dy = y - WL;
          const srcY = WL - 1 - Math.round(dy * 1.15);
          const wob = 0.6 + dy * 0.09;
          for (let x = 0; x < W; x++) {
            const i = y * W + x;
            if (srcY < 0) {
              grid.set(i, C.night[0], C.night[1], C.night[2], 0.05);
              continue;
            }
            const sx = Math.min(W - 1, Math.max(0, x + Math.round(Math.sin(dy * 0.9 + t * 1.6 + x * 0.04) * wob)));
            const s = srcY * W + sx;
            const broken = noise2(x * 0.22, dy * 1.3 + t * 0.8) < 0.32 ? 0.35 : 1;
            const fade = 0.62 - dy / (H - WL) * 0.2;
            grid.set(i, grid.r[s] * 0.7 + 0.02, grid.g[s] * 0.72 + 0.03, grid.b[s] * 0.78 + 0.06, Math.max(0.05, grid.v[s] * fade * broken));
          }
        }
      }
    };
  };

  // branding/banner-src.ts
  var T = parseFloat(new URLSearchParams(location.search).get("t") ?? "24");
  var DPR = window.devicePixelRatio || 1;
  var loadImg = (src) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
  var Q = new URLSearchParams(location.search);
  var num = (k, d) => Q.has(k) ? parseFloat(Q.get(k)) : d;
  var VIRTUAL_H = num("h", 860);
  var OFFSET = num("off", 250);
  var TUNE = { waterline: num("wl", 0.72), rocket: num("r", 0.3), mountains: num("m", 0.72), padX: num("px", 0.8), aurora: num("a", 0.53) };
  var PROGRESS = num("p", 0.24);
  function drawScene(canvas, rocket, t) {
    const host = canvas.parentElement;
    host.style.top = `${-OFFSET}px`;
    host.style.height = `${VIRTUAL_H}px`;
    host.style.bottom = "auto";
    const r = new AsciiRenderer(canvas, { cell: 7 });
    const { cols, rows } = r.resize(host.clientWidth, VIRTUAL_H, DPR);
    const grid = new Grid(cols, rows);
    const scene = auroraLaunch({ cols, rows, images: rocket ? { rocket } : {}, narrow: false, tune: TUNE });
    scene.draw(grid, t, { progress: PROGRESS, pointer: null });
    r.render(grid);
  }
  function drawHeadline(wrap, lines, lineHeight, cellRatio) {
    const canvas = wrap.querySelector("canvas");
    const w = wrap.clientWidth;
    const h = wrap.clientHeight;
    const fontPx = parseFloat(getComputedStyle(wrap).fontSize);
    const r = new AsciiRenderer(canvas, { cell: fontPx / cellRatio, dots: [0.16, 0.3, 0.46] });
    const { cols, rows } = r.resize(w, h, DPR);
    const cs = r.s / r.dpr;
    const grid = new Grid(cols, rows);
    const SS = 4;
    const off = document.createElement("canvas");
    off.width = cols * SS;
    off.height = rows * SS;
    const ctx = off.getContext("2d", { willReadFrequently: true });
    ctx.font = `${fontPx / cs * SS}px "Anton", Impact, sans-serif`;
    ctx.fillStyle = "#fff";
    const lh = fontPx * lineHeight / cs * SS;
    const spans = [];
    lines.forEach((ln, li) => {
      const text = ln.text.toUpperCase();
      const width = Math.min(off.width, ctx.measureText(text).width);
      ctx.fillText(text, 0, li * lh + lh * 0.86);
      spans.push([0, width / SS]);
    });
    const data = ctx.getImageData(0, 0, off.width, off.height).data;
    const rowsPerLine = lh / SS;
    for (let y = 0; y < rows; y++) {
      const li = Math.min(lines.length - 1, Math.floor(y / rowsPerLine));
      const stops = lines[li].colors.map(hexToRgb);
      const [a, b] = spans[li];
      for (let x = 0; x < cols; x++) {
        let s = 0;
        for (let yy = 0; yy < SS; yy++) for (let xx = 0; xx < SS; xx++) s += data[((y * SS + yy) * off.width + x * SS + xx) * 4 + 3];
        const c = s / (SS * SS * 255);
        if (c < 0.2) continue;
        const u = clamp01((x - a) / Math.max(1, b - a)) * (stops.length - 1);
        const k = Math.min(stops.length - 2, Math.floor(u));
        const f = stops.length > 1 ? u - k : 0;
        const s0 = stops[Math.max(0, k)], s1 = stops[Math.min(stops.length - 1, k + 1)];
        const v = clamp01(c * 1.15) * (0.8 + 0.2 * noise2(x * 0.35, y * 0.35));
        grid.set(y * cols + x, (s0[0] + (s1[0] - s0[0]) * f) / 255, (s0[1] + (s1[1] - s0[1]) * f) / 255, (s0[2] + (s1[2] - s0[2]) * f) / 255, v);
      }
    }
    r.render(grid);
  }
  async function main() {
    await document.fonts.load('96px "Anton"');
    await document.fonts.load('700 16px "JetBrains Mono"');
    await document.fonts.ready;
    const rocket = await loadImg("../public/images/rocket-hero.webp").catch(() => void 0);
    const sceneCanvas = document.getElementById("scene");
    drawScene(sceneCanvas, rocket, T);
    window.__frame = (t) => drawScene(sceneCanvas, rocket, t);
    drawHeadline(
      document.getElementById("headline"),
      [
        { text: "Design that", colors: ["#9aabcf", "#e9eefb"] },
        { text: "takes off.", colors: ["#74eb9b", "#79e3d3", "#b985e0"] }
      ],
      0.92,
      19
    );
    document.body.dataset.ready = "1";
  }
  main();
})();
