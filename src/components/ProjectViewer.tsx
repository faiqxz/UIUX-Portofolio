import React, { useEffect, useRef, useState } from "react";
import { PROJECTS, type Metric, type Project } from "../content.ts";
import Phone from "./Phone.tsx";
import Showcase from "./Showcase.tsx";

const TICKS = 44;

/** Before and after as two rows of tally strokes on the same scale. */
function Tally({ m }: { m: Metric }) {
  const max = Math.max(m.before, m.after, 1);
  const row = (v: number) => "|".repeat(v > 0 ? Math.max(1, Math.round((v / max) * TICKS)) : 0);
  return (
    <div className="tally">
      <h4>{m.label}</h4>
      {(["before", "after"] as const).map(k => (
        <p key={k} className={`tally__${k}`}>
          <span>{k === "before" ? "Before" : "After"}</span>
          <span className="tally__strokes" aria-hidden="true">
            {row(m[k])}
          </span>
          <span>
            {m[k]}
            {m.unit}
          </span>
        </p>
      ))}
    </div>
  );
}

/** One project, full screen: all of its screens first, then the story behind them. */
export default function ProjectViewer({ slug, onClose, onStep }: { slug: string | null; onClose: () => void; onStep: (by: number) => void }) {
  // Keep the last project mounted while the closing animation runs.
  const [shown, setShown] = useState<string | null>(slug);
  const [zoom, setZoom] = useState<number | null>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLElement | null>(null);
  const open = slug !== null;

  // It opens out of the card that was clicked.
  if (slug && slug !== shown) setShown(slug);
  useEffect(() => {
    if (open) return;
    const t = window.setTimeout(() => setShown(null), 480);
    return () => window.clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    back.current = document.activeElement as HTMLElement | null;
    dialog.current?.focus({ preventScroll: true });
    return () => back.current?.focus?.({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    setZoom(null);
    scroller.current?.scrollTo(0, 0);
  }, [slug]);

  const p = PROJECTS.find(x => x.slug === (slug ?? shown));
  const count = p?.screens.length ?? 0;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (e.key === "Escape") {
        e.stopPropagation();
        if (zoom !== null) setZoom(null);
        else onClose();
      } else if (by && zoom !== null) setZoom((zoom + by + count) % count);
      else if (by) onStep(by);
      else if (e.key === "Tab" && dialog.current) {
        // keep Tab inside the dialog
        const items = ([...dialog.current.querySelectorAll('a[href], button:not([tabindex="-1"])')] as HTMLElement[]).filter(x => x.offsetParent);
        const first = items[0];
        const lastItem = items[items.length - 1];
        const at = document.activeElement;
        if (e.shiftKey && (at === first || at === dialog.current)) {
          e.preventDefault();
          lastItem?.focus();
        } else if (!e.shiftKey && at === lastItem) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, zoom, count, onClose, onStep]);

  if (!p) return null;
  const at = PROJECTS.indexOf(p);
  const next = PROJECTS[(at + 1) % PROJECTS.length];

  return (
    <div ref={dialog} className="viewer" data-out={!open || undefined} style={origin(p)} role="dialog" aria-modal="true" aria-label={`${p.title} case study`} tabIndex={-1}>
      <div className="viewer__bar">
        <div>
          <button type="button" className="btn btn--icon" onClick={() => onStep(-1)} aria-label="Previous project">
            <span aria-hidden="true">←</span>
          </button>
          <button type="button" className="btn btn--icon" onClick={() => onStep(1)} aria-label="Next project">
            <span aria-hidden="true">→</span>
          </button>
          <span className="viewer__count">
            {at + 1} of {PROJECTS.length}
          </span>
        </div>
        <button type="button" className="btn" onClick={onClose}>
          Close
        </button>
      </div>

      <div ref={scroller} className="viewer__scroll" data-smooth>
        <article key={p.slug} className="study">
          <header>
            <h2>{p.title}</h2>
            <p className="study__sub">{p.study.subtitle}</p>
            <dl>
              <div>
                <dt>Role</dt>
                <dd>{p.study.role}</dd>
              </div>
              <div>
                <dt>When</dt>
                <dd>{p.study.duration.replace(" - ", " to ")}</dd>
              </div>
              {p.link && (
                <div>
                  <dt>Link</dt>
                  <dd>
                    <a className="link" href={p.link.href} target="_blank" rel="noopener noreferrer">
                      {p.link.label}
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          </header>

          <Showcase p={p} held={zoom !== null} onZoom={setZoom} />

          <div className="study__text">
            <section>
              <h3>Problem</h3>
              <p>{p.study.problem}</p>
            </section>
            <section>
              <h3>Solution</h3>
              <p>{p.study.solution}</p>
            </section>
            <section className="study__process">
              <h3>Process</h3>
              <ol>
                {p.study.process.map(s => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </section>
            {p.study.metrics.length > 0 && (
              <section className="study__results">
                <h3>What testing changed</h3>
                <div>
                  {p.study.metrics.map(m => (
                    <React.Fragment key={m.label}>
                      <Tally m={m} />
                    </React.Fragment>
                  ))}
                </div>
              </section>
            )}
          </div>

          <button type="button" className="study__next" data-cursor="Next" onClick={() => onStep(1)}>
            <span>Next project</span>
            <strong>{next.title}</strong>
          </button>
        </article>
      </div>

      {zoom !== null && p.screens[zoom] && (
        <div className="zoom" data-cursor="Close" onClick={() => setZoom(null)}>
          <div className="zoom__stage">
            {p.layout === "phone" ? (
              <Phone screen={p.screens[zoom]} eager />
            ) : (
              <img src={p.screens[zoom].src} width={p.screens[zoom].w} height={p.screens[zoom].h} alt={p.screens[zoom].caption} />
            )}
          </div>
          <div className="zoom__bar" data-cursor="" onClick={e => e.stopPropagation()}>
            {count > 1 && (
              <button type="button" className="btn btn--icon" onClick={() => setZoom((zoom - 1 + count) % count)} aria-label="Previous screen">
                <span aria-hidden="true">←</span>
              </button>
            )}
            <p aria-live="polite">{p.screens[zoom].caption}</p>
            {count > 1 && (
              <button type="button" className="btn btn--icon" onClick={() => setZoom((zoom + 1) % count)} aria-label="Next screen">
                <span aria-hidden="true">→</span>
              </button>
            )}
            <button type="button" className="btn" onClick={() => setZoom(null)}>
              Back
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Edges of the project's card, as custom properties for the opening clip-path. */
let cached: { slug: string; style: React.CSSProperties } | null = null;
function origin(p: Project): React.CSSProperties {
  if (cached?.slug === p.slug) return cached.style;
  const r = typeof document === "undefined" ? null : document.querySelector(`[data-slug="${p.slug}"] .card__art`)?.getBoundingClientRect();
  const px = (v: number) => `${Math.max(0, Math.round(v))}px`;
  const style = r && r.width ? { "--t": px(r.top), "--l": px(r.left), "--r": px(window.innerWidth - r.right), "--b": px(window.innerHeight - r.bottom) } : { "--t": "50%", "--l": "50%", "--r": "50%", "--b": "50%" };
  cached = { slug: p.slug, style: style as React.CSSProperties };
  return cached.style;
}
