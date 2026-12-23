import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { EXPERIENCE } from "../content.ts";
import Out from "./Out.tsx";

/** How long the mouse has to rest on a row before it opens, so that passing over the list opens nothing. */
const REST = 90;
/** How long after the mouse has left the list the open row waits before it closes. */
const LEAVE = 160;
/** A click this soon after a row opened by itself was meant to open it, so it doesn't close it again. */
const GRACE = 900;
/** Stiffness of the movement: higher is quicker. Settles in about half a second. */
const SPRING = 11.5;

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
  The jobs, each with its details folded away. With a mouse a row opens while the mouse is on it and
  closes when it leaves; a tap or the keyboard opens and closes rows one by one.

  Closing a row pulls everything below it up, which could slide the wrong row under the mouse. So
  with a mouse all rows open to the same height, and all of them move on the same spring: whatever
  the closing row gives up, the opening one takes at that very moment, also when the mouse changes
  its mind halfway. The row under the mouse therefore stays under the mouse.
*/
export default function Jobs() {
  const [open, setOpen] = useState<readonly number[]>([0]);
  const list = useRef<HTMLOListElement>(null);
  const move = useRef<((open: readonly number[]) => void) | null>(null);
  const wait = useRef({ row: -2, timer: 0 });
  const auto = useRef({ row: -1, at: 0 }); // the row the mouse opened
  const shut = useRef(-1); // the row a click closed under the mouse; it stays closed until the mouse has left it

  // the movement
  useIsoLayoutEffect(() => {
    const ol = list.current!;
    const folds = [...ol.querySelectorAll<HTMLElement>(".jobs__more")];
    const inner = folds.map(f => f.firstElementChild as HTMLElement);
    const mouse = window.matchMedia("(hover: hover)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let height = folds.map(() => 0);
    const at: number[] = folds.map((_, i) => (i === 0 ? 1 : 0));
    const speed = folds.map(() => 0);
    let goal: number[] = [...at];
    let raf = 0;
    let last = 0;
    let width = -1;

    const measure = () => {
      if (ol.clientWidth === width || !ol.clientWidth) return;
      width = ol.clientWidth;
      ol.style.setProperty("--fold", "0px");
      height = inner.map(x => x.offsetHeight);
      if (!mouse.matches) return;
      const top = Math.max(...height);
      ol.style.setProperty("--fold", `${top}px`);
      height = height.map(() => top);
    };

    const draw = () =>
      folds.forEach((f, i) => {
        const k = at[i];
        // at rest the stylesheet takes over, so an open row can grow with its text
        const rest = !raf;
        f.style.height = rest ? "" : `${k * height[i]}px`;
        inner[i].style.visibility = rest ? "" : k > 0.002 ? "visible" : "hidden";
        inner[i].style.opacity = rest ? "" : String(Math.max(0, Math.min(1, (k - 0.2) / 0.65)));
        inner[i].style.transform = rest ? "" : `translateY(${(k - 1) * 14}px)`;
      });

    const step = (now: number) => {
      const t = Math.min(0.04, Math.max(0, (now - last) / 1000));
      last = now;
      const fade = Math.exp(-SPRING * t);
      let busy = false;
      for (let i = 0; i < at.length; i++) {
        // a critically damped spring, solved exactly: soft start, soft landing, no bounce
        const off = at[i] - goal[i];
        const b = speed[i] + SPRING * off;
        at[i] = goal[i] + (off + b * t) * fade;
        speed[i] = (speed[i] - SPRING * b * t) * fade;
        if (Math.abs(at[i] - goal[i]) > 0.0015 || Math.abs(speed[i]) > 0.01) busy = true;
      }
      if (busy) raf = requestAnimationFrame(step);
      else {
        raf = 0;
        goal.forEach((g, i) => ((at[i] = g), (speed[i] = 0)));
      }
      draw();
    };

    move.current = next => {
      const to = folds.map((_, i) => (next.includes(i) ? 1 : 0));
      if (to.every((g, i) => g === goal[i])) return;
      goal = to;
      if (calm.matches) {
        goal.forEach((g, i) => ((at[i] = g), (speed[i] = 0)));
        return;
      }
      measure();
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(step);
        draw(); // hold the old picture until the first frame
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(ol);
    // the text wraps differently once the web font is in
    const again = () => {
      width = -1;
      measure();
    };
    document.fonts?.ready.then(again);
    document.fonts?.addEventListener("loadingdone", again);
    return () => {
      ro.disconnect();
      document.fonts?.removeEventListener("loadingdone", again);
      cancelAnimationFrame(raf);
      move.current = null;
    };
  }, []);
  useIsoLayoutEffect(() => move.current?.(open), [open]);

  // the mouse: only when it really moves, because scrolling and moving rows also slide the list under a mouse that stands still
  useEffect(() => {
    const later = (row: number, ms: number) => {
      if (wait.current.row === row) return;
      window.clearTimeout(wait.current.timer);
      wait.current = {
        row,
        timer: window.setTimeout(() => {
          if (row >= 0) auto.current = { row, at: performance.now() };
          setOpen(o => (row < 0 ? (o.length ? [] : o) : o.length === 1 && o[0] === row ? o : [row]));
        }, ms)
      };
    };
    let inside = false;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !(e.movementX || e.movementY)) return;
      const li = (e.target as Element).closest?.<HTMLElement>(".jobs > li");
      const row = li && list.current!.contains(li) ? [...list.current!.children].indexOf(li) : -1;
      if (row !== shut.current) shut.current = -1;
      if (row >= 0) {
        inside = true;
        if (row !== shut.current) later(row, REST);
      } else if (inside) {
        inside = false;
        later(-1, LEAVE);
      }
    };
    const onOut = () => {
      if (inside) later(-1, LEAVE);
      inside = false;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onOut);
    return () => {
      window.clearTimeout(wait.current.timer);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onOut);
    };
  }, []);

  const toggle = (i: number) => {
    const isOpen = open.includes(i);
    if (isOpen && auto.current.row === i && performance.now() - auto.current.at < GRACE) return;
    window.clearTimeout(wait.current.timer);
    wait.current.row = -2;
    shut.current = isOpen ? i : -1;
    setOpen(isOpen ? open.filter(x => x !== i) : [...open, i]);
  };

  return (
    <ol ref={list} className="jobs">
      {EXPERIENCE.map((x, i) => {
        const isOpen = open.includes(i);
        return (
          <li key={x.role} className="rise" style={{ "--i": i } as React.CSSProperties} data-open={isOpen || undefined}>
            <h3>
              <button type="button" aria-expanded={isOpen} onClick={() => toggle(i)}>
                <span className="jobs__role">{x.role}</span>
                <span className="jobs__org">{x.company}</span>
                <span className="jobs__when">{x.period.replace("-", "to")}</span>
              </button>
            </h3>
            <div className="jobs__more">
              <div>
                <p className="prose">{x.description}</p>
                <div>
                  <p className="jobs__result">{x.metrics}</p>
                  {x.link && (
                    <p>
                      <Out href={x.link}>{x.linkLabel ?? x.link.replace(/^https?:\/\/|\/$/g, "")}</Out>
                    </p>
                  )}
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
