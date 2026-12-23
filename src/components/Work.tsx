import React, { useEffect, useState } from "react";
import { PROJECTS, type Project, type Screen } from "../content.ts";
import Phone from "./Phone.tsx";

const shot = (slug: string, n: number) => PROJECTS.find(p => p.slug === slug)!.screens[n];

/** Three columns, each with a few screens it rolls through. */
const REEL: Screen[][] = [
  [shot("lms-ummi", 1), shot("travelin", 0), shot("fitmart", 1), shot("yappy", 1)],
  [shot("yappy", 0), shot("neurofit", 1), shot("unsri-go", 0), shot("travelin", 1)],
  [shot("neurofit", 0), shot("fitmart", 0), shot("lms-ummi", 2), shot("neurofit", 3)]
];

/** Phones standing side by side like columns. Every few seconds one of them moves on to the next screen. */
export function Colonnade({ playing }: { playing: boolean }) {
  const [tick, setTick] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (!playing || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => !document.hidden && setTick(n => n + 1), 2400);
    return () => window.clearInterval(t);
  }, [playing, paused]);
  useEffect(() => {
    const el = document.querySelector('[data-panel="work"]');
    if (!el) return;
    const on = () => setPaused(true);
    const off = () => setPaused(false);
    el.addEventListener("pointerenter", on);
    el.addEventListener("pointerleave", off);
    return () => {
      el.removeEventListener("pointerenter", on);
      el.removeEventListener("pointerleave", off);
    };
  }, []);
  const n = REEL.length;
  return (
    <div className="colonnade" aria-hidden="true">
      {REEL.map((list, k) => {
        // one column moves per tick, in the order middle, right, left
        const at = Math.floor((tick + n - 1 - [2, 0, 1][k]) / n) % list.length;
        return (
          <div key={k} className="colonnade__col" style={{ "--k": k } as React.CSSProperties}>
            <Phone screen={list[0]}>
              {list.map((s, i) => (
                <img key={s.src} src={s.src} width={s.w} height={s.h} alt="" loading={i ? "lazy" : "eager"} decoding="async" data-pos={i === at ? "on" : i === (at + list.length - 1) % list.length ? "gone" : "next"} />
              ))}
            </Phone>
          </div>
        );
      })}
    </div>
  );
}

function CardArt({ p }: { p: Project }) {
  if (p.layout === "wide") {
    const s = p.screens[0];
    return <img className="card__wide" src={s.src} width={s.w} height={s.h} alt={s.caption} loading="lazy" decoding="async" />;
  }
  if (p.layout === "mixed") {
    return (
      <div className="card__mixed">
        {p.screens.slice(0, 2).map(s => (
          <img key={s.src} src={s.src} width={s.w} height={s.h} alt={s.caption} loading="lazy" decoding="async" />
        ))}
      </div>
    );
  }
  return (
    <div className="card__phones">
      {(p.cover ?? [0, 1, 2]).map((i, k) => (
        <React.Fragment key={i}>
          <Phone screen={p.screens[i]} style={{ "--k": k } as React.CSSProperties} />
        </React.Fragment>
      ))}
    </div>
  );
}

export default function WorkGrid({ onOpen }: { onOpen: (slug: string) => void }) {
  return (
    <>
      <p className="prose rise">Seven of these case studies were tested with real users in Maze before I called them done. Open one to see every screen and what changed after testing.</p>
      <ul className="cards">
        {PROJECTS.map((p, i) => (
          <li key={p.slug} className={`card rise ${i === 0 ? "card--first" : ""}`} data-slug={p.slug} data-layout={p.layout} style={{ "--i": Math.min(i, 4) } as React.CSSProperties}>
            <a
              href={`#work/${p.slug}`}
              data-cursor="View"
              onClick={e => {
                if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                e.preventDefault();
                onOpen(p.slug);
              }}
            >
              <span className="card__art">
                <CardArt p={p} />
              </span>
              <span className="card__text">
                <span className="card__title">{p.title}</span>
                <span className="card__kind">{p.kind}</span>
                <span className="card__summary">{p.summary}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}
