"use client";

import { useEffect, useRef, useState } from "react";

type Stone = { x: number; y: number; vx: number; vy: number; r: number; age: number };

const GRAVITY = 1500;
const LIFE = 5;

/** El nombre en grande, con granizo que rebota en la forma real de las letras. */
export function HailName({ lines, claim, note, pauseLabel, playLabel, children }: {
  lines: string[];
  claim: string;
  note: string;
  pauseLabel: string;
  playLabel: string;
  children: React.ReactNode;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [falling, setFalling] = useState(false);

  useEffect(() => {
    setFalling(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    const box = stage.current!;
    const cv = canvas.current!;
    const h1 = heading.current!;
    const ctx = cv.getContext("2d")!;
    if (!falling) {
      ctx.clearRect(0, 0, cv.width, cv.height);
      return;
    }

    let w = 0, h = 0, floor = 0;
    let mask = new Uint8ClampedArray(0);
    let stones: Stone[] = [];
    const pointer = { x: -999, y: -999 };

    const spawn = (first = false): Stone => ({
      x: Math.random() * w,
      y: first ? -Math.random() * h * 1.4 : -20 - Math.random() * 120,
      vx: (Math.random() - 0.5) * 90,
      vy: 260 + Math.random() * 240,
      r: (3 + Math.random() ** 2 * 8) * (w < 600 ? 0.65 : 1),
      age: 0,
    });

    // Dibuja las letras en un canvas aparte y guarda qué píxeles ocupan.
    const measure = () => {
      const origin = box.getBoundingClientRect();
      w = Math.round(origin.width);
      h = Math.round(origin.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = w * dpr;
      cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      const o = off.getContext("2d", { willReadFrequently: true })!;
      const style = getComputedStyle(h1);
      o.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      h1.querySelectorAll<HTMLElement>("[data-line]").forEach((line) => {
        const text = line.firstChild as Text;
        const baseline = line.querySelector("i")!.getBoundingClientRect().bottom - origin.top;
        const range = document.createRange();
        for (let i = 0; i < text.length; i++) {
          range.setStart(text, i);
          range.setEnd(text, i + 1);
          o.fillText(text.data[i], range.getBoundingClientRect().left - origin.left, baseline);
        }
        floor = baseline;
      });
      const rgba = o.getImageData(0, 0, w, h).data;
      mask = new Uint8ClampedArray(w * h);
      for (let i = 0; i < mask.length; i++) mask[i] = rgba[i * 4 + 3];
      stones = Array.from({ length: Math.min(90, Math.round(w / 13)) }, () => spawn(true));
    };

    const solid = (x: number, y: number) => {
      const ix = x | 0, iy = y | 0;
      return ix >= 0 && iy >= 0 && ix < w && iy < h && mask[iy * w + ix] > 100;
    };

    const step = (s: Stone, dt: number) => {
      s.vy += GRAVITY * dt;
      const dx = s.x - pointer.x, dy = s.y - pointer.y;
      const near = Math.hypot(dx, dy);
      if (near < 90 && near > 0) {
        s.vx += (dx / near) * 5200 * dt;
        s.vy += (dy / near) * 5200 * dt;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;

      // La normal sale de los puntos del borde de la piedra que tocan letra.
      let nx = 0, ny = 0;
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        const cx = Math.cos(a), cy = Math.sin(a);
        if (solid(s.x + cx * s.r, s.y + cy * s.r)) { nx -= cx; ny -= cy; }
      }
      const len = Math.hypot(nx, ny);
      if (len > 0.01) {
        nx /= len; ny /= len;
        for (let i = 0; i < 6 && solid(s.x - nx * s.r, s.y - ny * s.r); i++) { s.x += nx; s.y += ny; }
        const along = s.vx * nx + s.vy * ny;
        if (along < 0) {
          s.vx -= 1.5 * along * nx;
          s.vy -= 1.5 * along * ny;
          s.vx += (Math.random() - 0.5) * 60;
        }
      }
      if (s.y > 0) s.age += dt;
    };

    let raf = 0, last = 0;
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#15171a";
      ctx.fillStyle = "#fff";
      stones.forEach((s, i) => {
        for (let k = 0; k < 3; k++) step(s, dt / 3);
        if (s.age > LIFE || s.y > floor + 60 || s.x < -40 || s.x > w + 40) stones[i] = s = spawn();
        const fade = Math.min(1, (LIFE - s.age) * 2, 1 - (s.y - floor) / 60);
        ctx.globalAlpha = Math.max(0, fade);
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };

    const start = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    const move = (e: PointerEvent) => {
      const r = box.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
    };
    const leave = () => { pointer.x = pointer.y = -999; };

    let alive = true;
    const resize = new ResizeObserver(measure);
    const visible = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()));
    document.fonts.ready.then(() => {
      if (!alive) return;
      measure();
      resize.observe(box);
      visible.observe(box);
    });
    box.addEventListener("pointermove", move);
    box.addEventListener("pointerleave", leave);
    return () => {
      alive = false;
      stop();
      resize.disconnect();
      visible.disconnect();
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerleave", leave);
    };
  }, [falling]);

  return (
    <>
      <div className="hail" ref={stage}>
        <canvas ref={canvas} aria-hidden="true" />
        <h1 ref={heading} aria-label={lines.join(" ")}>
          {lines.map((line) => (
            <span key={line} data-line aria-hidden="true">{line}<i /></span>
          ))}
        </h1>
      </div>
      <div className="intro">
        <div>
          <p className="claim">{claim}</p>
          <p className="hail-note">
            <a href="#agente">{note}</a>
            <button type="button" onClick={() => setFalling(!falling)}>
              {falling ? pauseLabel : playLabel}
            </button>
          </p>
        </div>
        {children}
      </div>
    </>
  );
}
