import React, { useEffect, useRef, useState } from "react";
import { FONT, GlyphField, glitchAt, loadImage } from "./glyph.ts";

export const DISPLAY_FONT = '"GFS Didot", "Times New Roman", serif';

const INKS = {
  /** Blue ink on white. */
  ink: ["#8fa8d8", "#5f80c6", "#2f55ac", "#17409b", "#0c2560"],
  /** White on the deep blue panels. */
  light: ["#5674bd", "#8aa3da", "#b9c9ec", "#e2e9f9", "#ffffff"],
  /** Bronze on white, only for the laurel. */
  bronze: ["#d9c09a", "#c29a62", "#a87b3d", "#8a5e26", "#6b4617"]
};

/** The fringes of a glitch: sea light and bronze, kept inside the palette. */
const SPLIT: Record<keyof typeof INKS, [string, string]> = {
  ink: ["#1b9fe0", "#c98a3a"],
  light: ["#6fdcff", "#e8b877"],
  bronze: ["#17409b", "#e0a04a"]
};

type Paint = (g: CanvasRenderingContext2D, w: number, h: number) => void;

interface Props {
  /** A density map (white = ink), or with `photo` an ordinary picture whose shadows become ink. */
  src?: string;
  photo?: boolean;
  /** Or draw the density map yourself, in white on black. */
  paint?: Paint;
  inks?: keyof typeof INKS;
  size?: number;
  /** Letter size as a share of the box width instead, for a picture whose detail has to survive on a phone. */
  grain?: number;
  /** Size of the pieces a glitch breaks off, 1 being normal. */
  chop?: number;
  wash?: number;
  gamma?: number;
  black?: number;
  white?: number;
  fit?: "contain" | "cover";
  /** Where the picture sits in the box, 0..1. */
  align?: [number, number];
  /** Hold the carving until this turns true. */
  play?: boolean;
  /** Skip the carving and show the finished picture. */
  still?: boolean;
  onCount?: (letters: number) => void;
  className?: string;
}

let fontsReady: Promise<unknown> | null = null;
function fonts() {
  fontsReady ??= Promise.race([
    Promise.all([
      document.fonts.load(`500 16px ${FONT}`, "ABC abc 123"),
      document.fonts.load(`500 16px ${FONT}`, "ΑΒΓΔΕΖ αβγ"),
      document.fonts.load(`80px ${DISPLAY_FONT}`, "ΑΒΓΔΕΖ"),
      document.fonts.load(`80px ${DISPLAY_FONT}`, "Abc")
    ]),
    new Promise(r => setTimeout(r, 2500))
  ]).catch(() => undefined);
  return fontsReady;
}

/** A picture made of letters. It is carved out of a block of text when it first appears, answers the
    pointer, and glitches every few seconds. Purely decorative, so hidden from screen readers. */
export default function GlyphArt({ src, photo, paint, inks = "ink", size = 7, grain, chop, wash = 0.5, gamma = 0.9, black = 0.06, white = 0.8, fit = "contain", align = [0.5, 1], play = true, still, onCount, className = "" }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const field = useRef<GlyphField | null>(null);
  const startedAt = useRef<number | null>(null);
  const [built, setBuilt] = useState(0);
  const [ax, ay] = align;
  const count = useRef(onCount);
  count.current = onCount;

  // Build the letters, and again when the box really changes size.
  useEffect(() => {
    const el = box.current!;
    let dead = false;
    let lastW = 0;
    let lastH = 0;
    let timer = 0;
    const build = async () => {
      const [img] = await Promise.all([src ? loadImage(src) : null, fonts()]);
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (dead || !w || !h || (Math.abs(w - lastW) < 2 && Math.abs(h - lastH) < 2)) return;
      lastW = w;
      lastH = h;
      const f = new GlyphField(canvasRef.current!, { size: grain ? Math.max(window.devicePixelRatio >= 2 ? 3.6 : 4.2, Math.min(size, w * grain)) : size, chop, inks: INKS[inks], split: SPLIT[inks], wash, gamma, black, white });
      f.build(w, h, window.devicePixelRatio, (g, W, H) => {
        if (paint) return paint(g, w, h);
        if (!img) return;
        const k = (fit === "cover" ? Math.max : Math.min)(w / img.naturalWidth, h / img.naturalHeight);
        const iw = img.naturalWidth * k;
        const ih = img.naturalHeight * k;
        g.drawImage(img, (w - iw) * ax, (h - ih) * ay, iw, ih);
        if (photo) {
          g.globalCompositeOperation = "difference";
          g.fillStyle = "#fff";
          g.fillRect(0, 0, W, H);
        }
      });
      field.current = f;
      count.current?.(f.count);
      setBuilt(n => n + 1);
    };
    build();
    const ro = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = window.setTimeout(build, 140);
    });
    ro.observe(el);
    return () => {
      dead = true;
      clearTimeout(timer);
      ro.disconnect();
    };
  }, [src, photo, paint, inks, size, grain, chop, wash, gamma, black, white, fit, ax, ay]);

  // Animate, but only while it is on screen and something is moving.
  useEffect(() => {
    const f = field.current;
    const el = box.current!;
    if (!f || !play) return;
    if (still || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      f.frame({ age: Infinity, clock: -1, pointer: null });
      return;
    }
    const host = el.closest<HTMLElement>("[data-panel]") ?? el;
    let raf = 0;
    let last = 0;
    let visible = false;
    let settled = false;
    let pointer: { x: number; y: number } | null = null;
    const t0 = (startedAt.current ??= performance.now());
    // each picture glitches at its own moment
    const offset = el.offsetLeft * 7 + el.offsetTop * 3;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 45) return;
      last = now;
      const age = now - t0;
      const clock = age + offset;
      const glitching = glitchAt(clock) > 0;
      if (settled && !glitching && !pointer) return;
      const carving = f.frame({ age, clock, pointer });
      settled = !carving && !glitching && !pointer;
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting === visible) return;
      visible = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) raf = requestAnimationFrame(loop);
    });
    io.observe(el);
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = canvasRef.current!.getBoundingClientRect();
      pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const leave = () => (pointer = null);
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
    };
  }, [built, play, still]);

  return (
    <div ref={box} className={`glyph-art ${className}`} aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}

/** A photo that starts as letters and is then uncovered. With a mouse, hovering brings the letters back. */
export function GlyphPhoto({ src, alt, active, delay = 500, size = 6, width, height, className = "" }: { src: string; alt: string; active: boolean; delay?: number; size?: number; width: number; height: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [cut, setCut] = useState(false);
  const [seen, setSeen] = useState(false);
  const [shown, setShown] = useState(false);
  // cutting the letters takes a few frames, so it is done once the panel has opened and before the photo scrolls into view
  useEffect(() => {
    if (!active || cut) return;
    const t = setTimeout(() => setCut(true), 1000 + ref.current!.offsetLeft / 4);
    return () => clearTimeout(t);
  }, [active, cut]);
  useEffect(() => {
    if (!active || seen) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.35 });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, [active, seen]);
  useEffect(() => {
    if (!seen) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => setShown(true), reduce ? 0 : delay);
    return () => clearTimeout(t);
  }, [seen, delay]);
  return (
    <div ref={ref} className={`glyph-photo ${className}`} data-shown={shown || undefined} style={{ aspectRatio: `${width} / ${height}` }}>
      <img src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async" />
      {(cut || seen) && <GlyphArt src={src} photo fit="cover" align={[0.5, 0.5]} size={size} wash={0.6} gamma={1} black={0.12} white={0.95} still />}
    </div>
  );
}

/* ── density maps drawn in code ── */

const cache = new Map<string, Paint>();
/** One huge capital, cut like an inscription: one side of every stroke catches the light. */
export function letter(ch: string): Paint {
  let p = cache.get(ch);
  if (!p) {
    p = (g, w, h) => {
      const s = Math.min(h * 1.24, w * 1.3);
      g.font = `${s}px ${DISPLAY_FONT}`;
      g.textBaseline = "alphabetic";
      const m = g.measureText(ch);
      const x = w - m.actualBoundingBoxRight - 4;
      const y = h - 6;
      const top = y - m.actualBoundingBoxAscent;
      const fill = g.createLinearGradient(x, top, x + m.width * 0.5, y);
      fill.addColorStop(0, "#5a5a5a");
      fill.addColorStop(1, "#d8d8d8");
      g.fillStyle = fill;
      g.fillText(ch, x, y);
      g.globalCompositeOperation = "source-atop";
      g.lineWidth = s * 0.012;
      g.strokeStyle = "#fff";
      g.strokeText(ch, x, y);
      g.globalCompositeOperation = "source-over";
    };
    cache.set(ch, p);
  }
  return p;
}

/** A laurel wreath, open at the top. */
export const laurel: Paint = (g, w, h) => {
  const R = Math.min(w, h) * 0.38;
  const cx = w / 2;
  const cy = h / 2 + R * 0.06;
  g.lineCap = "round";
  for (const side of [-1, 1]) {
    g.strokeStyle = "#999";
    g.lineWidth = R * 0.035;
    g.beginPath();
    for (let i = 0; i <= 40; i++) {
      const a = Math.PI / 2 + side * (0.06 + (i / 40) * 2.45);
      g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
    }
    g.stroke();
    const N = 11;
    for (let i = 0; i < N; i++) {
      const t = (i + 0.4) / N;
      const a = Math.PI / 2 + side * (0.12 + t * 2.4);
      const len = R * (0.36 - t * 0.1);
      const x = cx + Math.cos(a) * R;
      const y = cy + Math.sin(a) * R;
      const dir = a + (side * Math.PI) / 2; // along the branch, towards the tip
      for (const out of [-1, 1]) {
        const d = dir + side * out * -0.62;
        g.save();
        g.translate(x, y);
        g.rotate(d);
        const grad = g.createLinearGradient(0, -len * 0.2, 0, len * 0.2);
        grad.addColorStop(0, "#fff");
        grad.addColorStop(0.5, "#8c8c8c");
        grad.addColorStop(1, "#3c3c3c");
        g.fillStyle = grad;
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(len * 0.5, -len * 0.34, len, 0);
        g.quadraticCurveTo(len * 0.5, len * 0.34, 0, 0);
        g.fill();
        g.restore();
      }
    }
  }
};
