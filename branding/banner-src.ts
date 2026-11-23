/*
  Draws the LinkedIn banner's two ASCII layers with the site's own engine, so the banner matches
  the hero exactly: the aurora launch scene (background) and the halftone headline.
  Bundled to banner.js (see the render notes in linkedin-banner.html). ?t=<seconds> picks the
  aurora frame.
*/
import { AsciiRenderer, Grid, clamp01, hexToRgb, noise2 } from "../src/ascii/engine.ts";
import { auroraLaunch } from "../src/ascii/scenes.ts";

const T = parseFloat(new URLSearchParams(location.search).get("t") ?? "24");
const DPR = window.devicePixelRatio || 1;

const loadImg = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

// Banner framing: the scene is drawn at hero proportions (a tall virtual canvas) and the banner
// shows a 396px band of it, so the aurora, mountains and rocket keep the hero's scale.
// URL params let you try other crops: ?h=<virtual height>&off=<band top>&m=<mountains>&wl=<waterline>
const Q = new URLSearchParams(location.search);
const num = (k: string, d: number) => (Q.has(k) ? parseFloat(Q.get(k)!) : d);
const VIRTUAL_H = num("h", 860);
const OFFSET = num("off", 250);
const TUNE = { waterline: num("wl", 0.72), rocket: num("r", 0.3), mountains: num("m", 0.72), padX: num("px", 0.8), aurora: num("a", 0.53) };
// a touch of liftoff: smoke rolling off the pad and the engine lit
const PROGRESS = num("p", 0.24);

function drawScene(canvas: HTMLCanvasElement, rocket: HTMLImageElement | undefined, t: number) {
  const host = canvas.parentElement!;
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

interface Line {
  text: string;
  colors: string[];
}

/** Static version of the site's AsciiText: Anton rasterised to coverage, one dithered dot per cell. */
function drawHeadline(wrap: HTMLElement, lines: Line[], lineHeight: number, cellRatio: number) {
  const canvas = wrap.querySelector("canvas")!;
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
  const ctx = off.getContext("2d", { willReadFrequently: true })!;
  ctx.font = `${(fontPx / cs) * SS}px "Anton", Impact, sans-serif`;
  ctx.fillStyle = "#fff";
  const lh = ((fontPx * lineHeight) / cs) * SS;
  const spans: [number, number][] = [];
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
  const rocket = await loadImg("../public/images/rocket-hero.webp").catch(() => undefined);
  const sceneCanvas = document.getElementById("scene") as HTMLCanvasElement;
  drawScene(sceneCanvas, rocket, T);
  // for picking a frame: __frame(t) redraws the aurora at another moment
  (window as unknown as { __frame: (t: number) => void }).__frame = t => drawScene(sceneCanvas, rocket, t);
  drawHeadline(
    document.getElementById("headline")!,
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
