"use client";

import { useEffect, useRef, useState } from "react";
import { PALETTE, type Color } from "@/lib/figures";

const COLORS: Color[] = ["b", "y", "r", "g", "p", "o", "c"];

/** Barra fija abajo: un bloque por parte de la página, que se llena a medida que se la recorre. */
export function Progress({ label, parts }: { label: string; parts: { id: string; name: string }[] }) {
  const list = useRef<HTMLOListElement>(null);
  const [here, setHere] = useState(0);

  useEffect(() => {
    const sections = parts.map(({ id }) => document.getElementById(id)!);
    const fills = Array.from(list.current!.querySelectorAll<HTMLElement>("i"));
    let raf = 0;
    const update = () => {
      raf = 0;
      const scroll = window.scrollY, view = window.innerHeight;
      // Una parte empieza cuando llega a la mitad de la pantalla, y la última termina con la página.
      const starts = sections.map((el, i) => (i ? el.getBoundingClientRect().top + scroll - view / 2 : 0));
      starts.push(document.documentElement.scrollHeight - view - 1);
      let current = 0;
      fills.forEach((fill, i) => {
        if (scroll >= starts[i]) current = i;
        const done = (scroll - starts[i]) / Math.max(1, starts[i + 1] - starts[i]);
        fill.style.transform = `scaleX(${Math.max(0, Math.min(1, done))})`;
      });
      setHere(current);
    };
    const wake = () => { raf ||= requestAnimationFrame(update); };
    wake();
    const watch = new ResizeObserver(wake);
    watch.observe(document.body);
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);
    return () => {
      cancelAnimationFrame(raf);
      watch.disconnect();
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
    };
  }, [parts]);

  return (
    <nav className="progress" aria-label={label}>
      <ol ref={list}>
        {parts.map(({ id, name }, i) => (
          <li key={id}>
            <a href={`#${id}`} aria-current={i === here ? "location" : undefined}>
              <span className="bar"><i style={{ background: `rgb(${PALETTE[COLORS[i % COLORS.length]]})` }} /></span>
              <span className="name">{name}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
