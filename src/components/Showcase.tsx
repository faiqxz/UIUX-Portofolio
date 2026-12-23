import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Project } from "../content.ts";
import Phone from "./Phone.tsx";

/*
  The screens of a project as a shop window: they glide past slowly and without end, also under a
  resting mouse. A click enlarges a screen and holds the strip until that is closed again. A drag or a
  swipe moves the strip by hand, and it glides on right after.

  The strip holds several copies of the same set and always stays inside the second one, so it can jump
  back by exactly one set without a visible seam. It is a real scroll area: touch, trackpads and focus
  scroll it natively, and with reduced motion it is only that.
*/

const SPEED = 52; // px per second
const REST = 700; // ms after a swipe before it moves on
const READ = 8000; // ms it waits for someone who arrives by keyboard
const HEAVY = 0.55; // seconds it takes to pick up speed or come to a stop

/** Width of one set of screens, including the gap after it. */
function setWidth(track: HTMLElement, n: number) {
  const first = track.children[0] as HTMLElement;
  const last = track.children[n - 1] as HTMLElement;
  return last.offsetLeft + last.offsetWidth - first.offsetLeft + parseFloat(getComputedStyle(track).columnGap || "0");
}

export default function Showcase({ p, held, onZoom }: { p: Project; held: boolean; onZoom: (i: number) => void }) {
  const n = p.screens.length;
  const view = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const [copies, setCopies] = useState(1);
  const [paused, setPaused] = useState(false);
  const stopped = useRef(false);
  const dragged = useRef(false);
  const resume = useRef(() => {});
  stopped.current = held || paused;
  const loops = copies > 1;

  useLayoutEffect(() => {
    if (n < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const count = () => setCopies(2 + Math.ceil(view.current!.clientWidth / setWidth(track.current!, n)));
    count();
    const ro = new ResizeObserver(count);
    ro.observe(view.current!);
    return () => ro.disconnect();
  }, [n]);

  useLayoutEffect(() => {
    if (!loops) return;
    const el = view.current!;
    const strip = track.current!;
    let set = setWidth(strip, n);
    let pos = set; // where the strip is, in fractions of a pixel
    let seen = 0; // what the browser made of it
    let v = 0;
    let hold = performance.now() + 1500; // let the screens arrive first
    let last = 0;
    let raf = 0;
    let touching = false;
    let drag: { x: number; far: number; v: number; at: number } | null = null;

    const put = () => {
      while (pos >= 2 * set) pos -= set;
      while (pos < set) pos += set;
      el.scrollLeft = Math.floor(pos);
      seen = el.scrollLeft;
      strip.style.transform = `translate3d(${seen - pos}px, 0, 0)`; // the part scrollLeft rounds away
    };
    const wait = (ms: number) => {
      hold = performance.now() + ms;
    };
    resume.current = () => wait(0);

    const step = (now: number) => {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      if (Math.abs(el.scrollLeft - seen) > 1) {
        // scrolled by touch, a trackpad or the keyboard
        pos = seen = el.scrollLeft;
        v = 0;
        wait(REST);
        const end = el.scrollWidth - el.clientWidth;
        if (!touching && (pos < 8 || pos > end - 8)) put();
      }
      if (!drag) {
        const runs = !stopped.current && !touching && now > hold;
        v += ((runs ? SPEED : 0) - v) * (1 - Math.exp(-dt / HEAVY));
        if (!runs && Math.abs(v) < 0.5) v = 0;
        if (v) {
          pos += v * dt;
          put();
        }
      }
      raf = requestAnimationFrame(step);
    };

    const move = (e: PointerEvent) => {
      if (!drag || e.pointerType !== "mouse") return;
      const dx = e.clientX - drag.x;
      const now = performance.now();
      drag.x = e.clientX;
      drag.far += Math.abs(dx);
      drag.v = drag.v * 0.6 + (-dx / Math.max(8, now - drag.at)) * 1000 * 0.4;
      drag.at = now;
      if (drag.far > 5) {
        dragged.current = true;
        pos -= dx;
        put();
      }
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      drag = { x: e.clientX, far: 0, v: 0, at: performance.now() };
      v = 0;
    };
    const up = () => {
      if (!drag) return;
      v = drag.far > 5 && performance.now() - drag.at < 80 ? Math.max(-1200, Math.min(1200, drag.v)) : 0;
      drag = null;
      window.setTimeout(() => (dragged.current = false)); // after the click this release may cause
    };
    const touch = () => {
      touching = true;
      v = 0;
    };
    const lift = (e: TouchEvent) => {
      touching = e.touches.length > 0;
      wait(REST);
    };
    const focus = (e: FocusEvent) => {
      if ((e.target as HTMLElement).matches(":focus-visible")) wait(READ);
    };
    const noGhost = (e: Event) => e.preventDefault();

    const size = new ResizeObserver(() => {
      const share = pos / set;
      set = setWidth(strip, n);
      pos = share * set;
      put();
    });
    const sight = new IntersectionObserver(([at]) => {
      cancelAnimationFrame(raf);
      last = performance.now();
      if (at.isIntersecting) raf = requestAnimationFrame(step);
    });

    put();
    size.observe(el);
    sight.observe(el);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    el.addEventListener("pointerdown", down);
    el.addEventListener("touchstart", touch, { passive: true });
    el.addEventListener("touchend", lift);
    el.addEventListener("touchcancel", lift);
    el.addEventListener("focusin", focus);
    el.addEventListener("dragstart", noGhost);
    return () => {
      cancelAnimationFrame(raf);
      size.disconnect();
      sight.disconnect();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("touchstart", touch);
      el.removeEventListener("touchend", lift);
      el.removeEventListener("touchcancel", lift);
      el.removeEventListener("focusin", focus);
      el.removeEventListener("dragstart", noGhost);
      strip.style.transform = "";
    };
  }, [loops, n]);

  const enlarge = (i: number) => {
    if (dragged.current) return;
    // the copies are hidden from assistive technology, so focus belongs to the original
    view.current?.querySelectorAll<HTMLElement>("li:not([aria-hidden]) button")[i]?.focus({ preventScroll: true });
    onZoom(i);
  };

  return (
    <div className={`gallery gallery--${p.layout}`} data-loop={loops || undefined}>
      <div ref={view} className="gallery__view" data-cursor={loops ? "Drag" : undefined}>
        <ul ref={track} className="gallery__track">
          {Array.from({ length: copies }, (_, k) =>
            p.screens.map((s, i) => {
              const copy = k !== (loops ? 1 : 0);
              return (
                <li key={`${k}-${s.src}`} aria-hidden={copy || undefined} data-lead={i === 0 || undefined} style={{ "--i": i } as React.CSSProperties}>
                  <button type="button" tabIndex={copy ? -1 : undefined} onClick={() => enlarge(i)} data-cursor="Enlarge" aria-label={`Enlarge: ${s.caption}`}>
                    {p.layout === "phone" ? <Phone screen={s} eager /> : <img src={s.src} width={s.w} height={s.h} alt={s.caption} decoding="async" />}
                  </button>
                  <span className="gallery__caption">{s.caption}</span>
                </li>
              );
            })
          )}
        </ul>
      </div>
      {loops && (
        <button
          type="button"
          className="gallery__toggle"
          aria-label={paused ? "Play the slideshow" : "Pause the slideshow"}
          onClick={() => {
            setPaused(!paused);
            resume.current();
          }}
        >
          {paused ? "Play" : "Pause"}
        </button>
      )}
    </div>
  );
}
