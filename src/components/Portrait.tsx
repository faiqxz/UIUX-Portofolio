import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LINKS } from "../content.ts";

const ALT = "Portrait of Al Ikhsan Faiq";

/** The portrait in the about panel, always a plain photo. A click opens it large. */
export default function Portrait({ active }: { active: boolean }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => {
    setOpen(false);
    button.current?.focus({ preventScroll: true });
  }, []);
  // leaving the panel (the browser's back button, for one) takes the large view with it
  if (open && !active) setOpen(false);

  return (
    <>
      <button ref={button} type="button" className="portrait" aria-haspopup="dialog" aria-label="View the portrait larger" data-cursor="View" onClick={() => setOpen(true)}>
        <img src={LINKS.portrait} alt={ALT} width={800} height={800} loading="lazy" decoding="async" />
        <span className="only-touch" aria-hidden="true">
          View
        </span>
      </button>
      {open && createPortal(<Large from={button} onClose={close} />, document.body)}
    </>
  );
}

/** The large view grows out of the small photo. Escape, the button, or a click anywhere closes it. */
function Large({ from, onClose }: { from: React.RefObject<HTMLButtonElement | null>; onClose: () => void }) {
  const [out, setOut] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    button.current?.focus({ preventScroll: true });
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const a = from.current?.getBoundingClientRect();
    const b = stage.current!.getBoundingClientRect();
    if (!a?.width) return;
    stage.current!.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width})` }, { transform: "none" }], { duration: 700, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
  }, [from]);

  useEffect(() => {
    if (!out) return;
    const t = window.setTimeout(onClose, 200);
    return () => window.clearTimeout(t);
  }, [out, onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOut(true);
      } else if (e.key === "Tab") {
        // Close is the only control, so focus stays on it
        e.preventDefault();
        button.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);

  return (
    <div className="portrait-view" data-out={out || undefined} role="dialog" aria-modal="true" aria-label={ALT} data-cursor="Close" onClick={() => setOut(true)}>
      <div className="viewer__bar">
        <p className="portrait-view__name">Al Ikhsan Faiq</p>
        <button ref={button} type="button" className="btn">
          Close
        </button>
      </div>
      {/* the small photo is already loaded and stands in until the large one is */}
      <div ref={stage} className="portrait-view__stage" style={{ backgroundImage: `url(${LINKS.portrait})` }}>
        <img src={LINKS.portraitLarge} alt={ALT} width={1496} height={1496} decoding="async" />
      </div>
    </div>
  );
}
