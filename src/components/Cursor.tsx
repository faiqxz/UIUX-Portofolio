import React, { useEffect, useRef } from "react";

/*
  The pointer: a small dot that sits exactly where the mouse is, and a ring that follows with some
  weight. Over anything marked with `data-cursor="Open"` the ring turns into a tag with that word,
  spelled out of Greek capitals. Only for a real mouse; touch and reduced motion keep the native pointer.
*/

const GREEK = "ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ";
const FOLLOW = 0.17;

export default function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const tag = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!fine.matches || still.matches) return;
    const html = document.documentElement;
    const d = dot.current!;
    const r = ring.current!;
    const t = tag.current!;
    let x = 0, y = 0, rx = 0, ry = 0;
    let raf = 0;
    let last = 0;
    let shown = false;
    let label = "";
    let typing = 0;

    const spell = (word: string) => {
      if (word === label) return; // still spelling it, or done
      window.clearInterval(typing);
      label = word;
      r.toggleAttribute("data-label", !!word);
      if (!word) return; // the old word fades with the tag
      r.style.setProperty("--n", String(word.length));
      let n = 0;
      const draw = () => {
        // two letters settle per step, the rest keep changing
        t.textContent = Array.from(word, (ch, i) => (i < n - 2 ? ch : GREEK[(Math.random() * 24) | 0])).join("");
        if (n - 2 >= word.length) window.clearInterval(typing);
        n++;
      };
      draw();
      typing = window.setInterval(draw, 42);
    };

    const read = (el: Element | null) => {
      const text = !!el?.closest("input, textarea");
      html.toggleAttribute("data-cursor-text", text);
      r.toggleAttribute("data-active", !!el?.closest("a, button"));
      const light = !!el?.closest(".panel--contact, .gate");
      d.toggleAttribute("data-light", light);
      r.toggleAttribute("data-light", light);
      spell(text ? "" : (el?.closest<HTMLElement>("[data-cursor]")?.dataset.cursor ?? ""));
    };

    const loop = (now: number) => {
      const k = 1 - Math.pow(1 - FOLLOW, Math.max(0, Math.min(4, (now - last) / 16.67)));
      last = now;
      rx += (x - rx) * k;
      ry += (y - ry) * k;
      r.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      if (Math.abs(x - rx) + Math.abs(y - ry) > 0.2) raf = requestAnimationFrame(loop);
      else raf = 0;
    };

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX;
      y = e.clientY;
      if (!shown) {
        shown = true;
        rx = x;
        ry = y;
        html.classList.add("has-cursor");
      }
      html.toggleAttribute("data-cursor-out", false);
      d.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      read(e.target as Element);
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };
    // the page can also move under a mouse that stands still
    const refresh = () => shown && read(document.elementFromPoint(x, y));
    const check = window.setInterval(refresh, 350);
    const down = () => r.toggleAttribute("data-down", true);
    const up = () => r.toggleAttribute("data-down", false);
    const out = () => html.toggleAttribute("data-cursor-out", true);

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    html.addEventListener("pointerleave", out);
    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(check);
      window.clearInterval(typing);
      html.classList.remove("has-cursor");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      html.removeEventListener("pointerleave", out);
    };
  }, []);

  return (
    <div className="cursor" aria-hidden="true">
      <div ref={ring} className="cursor__ring">
        <div>
          <span ref={tag} />
        </div>
      </div>
      <div ref={dot} className="cursor__dot">
        <i />
      </div>
    </div>
  );
}
