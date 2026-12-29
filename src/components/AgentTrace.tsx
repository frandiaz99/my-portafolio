"use client";

import { useEffect, useRef, useState } from "react";
import type { Step } from "@/lib/content";

export function AgentTrace({ steps, totals, caption, replay }: {
  steps: Step[];
  totals: string;
  caption: string;
  replay: string;
}) {
  const root = useRef<HTMLElement>(null);
  // Sin JavaScript o con movimiento reducido se ve la consulta completa.
  const [shown, setShown] = useState(steps.length);
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        seen.disconnect();
        setRun(1);
      },
      { threshold: 0.25 },
    );
    seen.observe(root.current!);
    return () => seen.disconnect();
  }, []);

  useEffect(() => {
    if (!run) return;
    setShown(1);
    const timer = setInterval(() => {
      setShown((n) => {
        if (n + 1 >= steps.length) clearInterval(timer);
        return Math.min(n + 1, steps.length);
      });
    }, 850);
    return () => clearInterval(timer);
  }, [run, steps.length]);

  return (
    <figure className="trace" ref={root}>
      <ol>
        {steps.map((s, i) => (
          <li key={i} className={`step ${s.kind}`} data-shown={i < shown}>
            <span className="who">{s.who}</span>
            <span className="what">{s.text}</span>
          </li>
        ))}
      </ol>
      <figcaption>
        <p>{totals}</p>
        <p>{caption}</p>
        <button type="button" onClick={() => setRun((n) => n + 1)}>{replay}</button>
      </figcaption>
    </figure>
  );
}
