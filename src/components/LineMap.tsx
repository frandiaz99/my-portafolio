"use client";

import { useEffect, useRef, useState } from "react";
import { eyeLine, isWide } from "@/lib/line";

export type Station = { id: string; name: string };

/** Mapa de la línea: marca la parada actual y permite saltar a cualquiera. */
export function LineMap({ label, stations }: { label: string; stations: Station[] }) {
  const [now, setNow] = useState(0);
  const track = useRef<HTMLOListElement>(null);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const line = eyeLine(), eye = window.scrollY + line;
      const boxes = stations.map(({ id }) => document.getElementById(id)!.getBoundingClientRect());
      // Igual que en la escena: la estación está al lado del cartel o, en el celular, en el espacio previo.
      const wide = isWide();
      const mids = boxes.map((r, i) => {
        if (wide) return (r.top + r.bottom) / 2 + window.scrollY;
        if (!i) return line;
        if (i === boxes.length - 1) return max + line;
        return (boxes[i - 1].bottom + r.top) / 2 + window.scrollY;
      });
      let at = stations.length - 1;
      if (window.scrollY < max - 2) {
        const next = mids.findIndex((y) => y > eye);
        if (next === 0) at = 0;
        else if (next > 0) at = next - 1 + (eye - mids[next - 1]) / (mids[next] - mids[next - 1]);
      }
      track.current?.style.setProperty("--at", String(at));
      setNow(Math.round(at));
    };
    const ask = () => { raf ||= requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
    };
  }, [stations]);

  return (
    <nav className="line" aria-label={label}>
      <ol ref={track} style={{ "--stops": stations.length } as React.CSSProperties}>
        {stations.map((s, i) => (
          <li key={s.id} data-done={i <= now || undefined}>
            <a href={`#${s.id}`} aria-current={i === now ? "location" : undefined}><span>{s.name}</span></a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
