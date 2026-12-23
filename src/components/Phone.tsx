import React from "react";
import type { Screen } from "../content.ts";

/** Taller than a phone: the page scrolls inside the frame. */
export const isLong = (s: Screen) => s.h / s.w > 2.3;

/**
  A project screen inside an iPhone, drawn in CSS so the screen itself stays pixel-sharp at any size
  (see "iPhone" in index.css; every measure there is a share of the phone's width).
*/
export default function Phone({ screen: s, eager, decorative, className = "", style, children }: { screen: Screen; eager?: boolean; decorative?: boolean; className?: string; style?: React.CSSProperties; children?: React.ReactNode }) {
  return (
    <span className={`phone ${className}`} style={style}>
      <span className="phone__frame">
        <span className="phone__screen" data-long={isLong(s) || undefined}>
          {children ?? <img src={s.src} width={s.w} height={s.h} alt={decorative ? "" : s.caption} loading={eager ? "eager" : "lazy"} decoding="async" />}
        </span>
        <span className="phone__island" aria-hidden="true" />
      </span>
    </span>
  );
}
