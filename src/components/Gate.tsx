import React, { useEffect, useRef, useState } from "react";
import GlyphArt from "../ascii/GlyphArt.tsx";
import { PROJECTS, STATUES } from "../content.ts";

/*
  The gate, played once per browser session: a short boot log and login while Medusa is carved out
  behind it (the Greeks put her face on doors to guard them), then a welcome that waits for the
  visitor. Enter, any key, a click or a tap shrinks the gate into the contact panel, which has the
  same blue, and the rest of the site is there.

  Whether it plays is decided by a tiny inline script in index.html (before first paint), which adds
  `booting` to <html>. It is skipped for reduced motion, for crawlers and link-preview bots, and
  after the first visit in a session. `?boot` forces it, `?noboot` turns it off.
*/

const KEY = "faiq:booted";
const OUT_MS = 1050;

const LOG = [
  `Mounted /projects, ${PROJECTS.length} found`,
  "Started Figma design service",
  "Started React 19 and TypeScript runtime",
  "Connected Gemini and Claude",
  "Reached target usability tests",
  "Reached target portfolio"
];
const STEP = 210;
const T_LOGIN = 260 + LOG.length * STEP + 160;
const USER = "guest";
const CHAR = 85;
const T_WELCOME = T_LOGIN + 320 + USER.length * CHAR + 520;

export function gateWillPlay() {
  return typeof document !== "undefined" && document.documentElement.classList.contains("booting");
}

export default function Gate({ onReveal, onDone }: { onReveal: () => void; onDone: () => void }) {
  const [t, setT] = useState(0);
  const [clip, setClip] = useState<string | null>(null);
  const start = useRef(0);
  const left = useRef(false);
  const enter = useRef<HTMLButtonElement>(null);

  // The browser's own bar takes the gate's colour while it is closed.
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    const before = meta?.getAttribute("content") ?? "#ffffff";
    meta?.setAttribute("content", "#12327f");
    return () => meta?.setAttribute("content", before);
  }, []);

  useEffect(() => {
    (window as unknown as { __bootStarted?: boolean }).__bootStarted = true;
    start.current = performance.now();
    const id = window.setInterval(() => {
      const el = Math.min(T_WELCOME, performance.now() - start.current);
      setT(el);
      if (el >= T_WELCOME) window.clearInterval(id);
    }, 40);
    return () => window.clearInterval(id);
  }, []);

  const leave = () => {
    if (left.current) return;
    left.current = true;
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {
      /* private mode: it will just play again next time */
    }
    document.documentElement.classList.remove("booting");
    const r = document.querySelector('[data-panel="contact"]')?.getBoundingClientRect();
    setClip(r && r.width > 8 ? `inset(${r.top}px ${window.innerWidth - r.right}px ${window.innerHeight - r.bottom}px ${r.left}px)` : "inset(0 0 100% 0)");
    window.setTimeout(onReveal, 260);
    window.setTimeout(onDone, OUT_MS);
  };

  const welcome = t >= T_WELCOME;
  const advance = () => {
    if (welcome) return leave();
    start.current = performance.now() - T_WELCOME;
    setT(T_WELCOME);
  };
  const latest = useRef(advance);
  latest.current = advance;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Tab" || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) latest.current();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);

  useEffect(() => {
    if (welcome) enter.current?.focus({ preventScroll: true });
  }, [welcome]);

  const typed = USER.slice(0, Math.max(0, Math.floor((t - T_LOGIN - 320) / CHAR)));

  return (
    <div className="gate" data-out={clip ? true : undefined} style={{ clipPath: clip ?? "inset(0px 0px 0px 0px)" }} data-cursor={welcome ? "Enter" : undefined} onClick={advance}>
      <GlyphArt src={STATUES.medusa} inks="light" gamma={1.1} black={0.04} white={0.95} size={7} align={[0.5, 0.5]} className="gate__medusa" />

      {welcome ? (
        <div className="gate__welcome">
          <p className="gate__hail">
            <span lang="grc">Χαῖρε,</span> <span>welcome.</span>
          </p>
          <p className="gate__to">This is the portfolio of Al Ikhsan Faiq, design engineer for UI/UX, frontend and AI.</p>
          <button
            ref={enter}
            type="button"
            className="btn btn--light"
            onClick={e => {
              e.stopPropagation();
              leave();
            }}
          >
            <span className="only-mouse">Press any key to enter</span>
            <span className="only-touch">Tap to enter</span>
          </button>
        </div>
      ) : (
        <>
          <button
            type="button"
            className="btn btn--light gate__skip"
            onClick={e => {
              e.stopPropagation();
              leave();
            }}
          >
            Skip
          </button>
          <div className="gate__log" aria-hidden="true">
            <p>faiq.os 26.12, Palembang</p>
            {LOG.map((line, i) => t > 260 + i * STEP && <p key={line}>[ OK ] {line}</p>)}
            {t > T_LOGIN && (
              <p>
                login: {typed}
                <i />
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
