/**
  Gives the mouse wheel some weight: the page eases after the wheel instead of jumping with it.
  One listener serves every scrolling area marked with `data-smooth`. Touch, the keyboard and the
  scrollbar stay native, and it does nothing for people who prefer reduced motion.
*/

/** Share of the remaining distance covered per 60 Hz frame. Lower is heavier. */
const WEIGHT = 0.078;

/** Something inside `area` that can still scroll in this direction on its own, e.g. a long screen in a phone. */
function inner(from: EventTarget | null, area: HTMLElement, dy: number) {
  for (let el = from as HTMLElement | null; el && el !== area; el = el.parentElement) {
    if (el.scrollHeight - el.clientHeight < 2) continue;
    if (!/auto|scroll/.test(getComputedStyle(el).overflowY)) continue;
    if (dy > 0 ? el.scrollTop < el.scrollHeight - el.clientHeight - 1 : el.scrollTop > 0) return true;
  }
  return false;
}

export function startSmoothScroll() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  let area: HTMLElement | null = null;
  let pos = 0;
  let target = 0;
  let raf = 0;
  let last = 0;

  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };

  const step = (now: number) => {
    if (!area) return stop();
    // someone else moved it (scrollbar, keyboard, a new project): let go
    if (Math.abs(area.scrollTop - pos) > 2) return stop();
    // a frame can carry a timestamp from just before the wheel event that asked for it
    const frames = Math.max(0, Math.min(4, (now - last) / 16.67));
    last = now;
    pos += (target - pos) * (1 - Math.pow(1 - WEIGHT, frames));
    if (Math.abs(target - pos) < 0.4) pos = target;
    area.scrollTop = pos;
    if (pos === target) return stop();
    raf = requestAnimationFrame(step);
  };

  const onWheel = (e: WheelEvent) => {
    // pinch zoom, and sideways swipes through a gallery
    if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const el = (e.target as HTMLElement).closest?.<HTMLElement>("[data-smooth]");
    if (!el || inner(e.target, el, e.deltaY)) return;
    e.preventDefault();
    const dy = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? el.clientHeight : 1);
    if (el !== area || !raf) {
      stop();
      area = el;
      pos = target = el.scrollTop;
      last = performance.now();
    }
    target = Math.max(0, Math.min(el.scrollHeight - el.clientHeight, target + dy));
    if (!raf && target !== pos) raf = requestAnimationFrame(step);
  };

  window.addEventListener("wheel", onWheel, { passive: false });
  return () => {
    stop();
    window.removeEventListener("wheel", onWheel);
  };
}
