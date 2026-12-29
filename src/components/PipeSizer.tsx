"use client";

import { useState } from "react";
import type { Content, Lang } from "@/lib/content";
import { sizePipe } from "@/lib/manning";

export function PipeSizer({ t, lang }: { t: Content["pipe"]; lang: Lang }) {
  const [q, setQ] = useState(0.8);
  const [slope, setSlope] = useState(2);
  const { diameter, velocity, depth } = sizePipe(q, slope);
  // La ruta escucha este evento para desagotar la calle.
  const change = (set: (n: number) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    set(+e.target.value);
    window.dispatchEvent(new Event("pipe-change"));
  };
  const num = (n: number, digits: number) =>
    n.toLocaleString(lang === "es" ? "es-AR" : "en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });

  // 2,3 m es el diámetro más grande que dan los controles.
  const r = (diameter / 2.3) * 145;
  const water = 150 + r - (depth / diameter) * 2 * r;

  return (
    <div className="sizer">
      <svg viewBox="0 0 300 300" aria-hidden="true">
        <defs>
          <clipPath id="bore"><circle cx="150" cy="150" r={r} /></clipPath>
        </defs>
        <circle cx="150" cy="150" r={r} fill="#fff" />
        <g clipPath="url(#bore)">
          <g style={{ transform: `translateY(${water}px)`, transition: "transform .35s" }}>
            <path className="wave" d="M-100 6q25-12 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0V320H-100Z" fill="#0b4fc4" />
          </g>
        </g>
        <circle cx="150" cy="150" r={r} fill="none" stroke="#15171a" strokeWidth="9" />
      </svg>
      <div className="controls">
        <p>{t.try}</p>
        <label htmlFor="flow">
          {t.flow} <output htmlFor="flow">{num(q, 1)} m³/s</output>
        </label>
        <input id="flow" type="range" min="0.1" max="4" step="0.1" value={q} onChange={change(setQ)} />
        <label htmlFor="slope">
          {t.slope} <output htmlFor="slope">{num(slope, 1)} ‰</output>
        </label>
        <input id="slope" type="range" min="0.5" max="20" step="0.5" value={slope} onChange={change(setSlope)} />
        <dl aria-live="polite">
          <div className="big"><dt>{t.diameter}</dt><dd>{num(diameter, 2)} m</dd></div>
          <div><dt>{t.speed}</dt><dd>{num(velocity, 2)} m/s</dd></div>
          <div><dt>{t.depth}</dt><dd>{num(depth, 2)} m</dd></div>
        </dl>
        <p className="fine">{t.formula}</p>
      </div>
    </div>
  );
}
