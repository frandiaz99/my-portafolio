"use client";

import { useEffect, useRef } from "react";

/** Fondo 3D de toda la página. El contenido se lee igual si no carga o no hay WebGL. */
export function Road({ notCovered }: { notCovered: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const bubble = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let gone = false;
    let stop: (() => void) | undefined;
    Promise.all([import("@/lib/world"), document.fonts.ready])
      .then(([{ createWorld }]) => {
        if (gone) return;
        stop = createWorld(canvas.current!, bubble.current!);
        canvas.current!.dataset.ready = "true";
      })
      .catch((e) => console.warn("No se pudo iniciar la escena 3D", e));
    return () => {
      gone = true;
      stop?.();
    };
  }, []);

  return (
    <div className="road" aria-hidden="true">
      <canvas ref={canvas} />
      <span className="bubble" ref={bubble}><b>{notCovered}</b></span>
    </div>
  );
}
