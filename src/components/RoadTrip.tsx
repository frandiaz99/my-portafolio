"use client";

import { useEffect, useRef } from "react";

// Posición de cada parada en la ruta, en unidades de escena (1 = 1 px a escala 1).
const AGENT = 1400;
const PIPE = 2800;
const CARDS = [4000, 4400, 4800];
const PATH = 6000;
const PARKING = 7200;

const SCENE_H = 128;
const ROAD_TOP = 88;
const CAR_W = 150;
const SKY = 90; // margen del canvas por encima de la escena
const HITS_TO_DENT = 14;

type Bit = { x: number; y: number; vx: number; vy: number; r: number; life: number; water: boolean };

/** Altura del techo del auto (desde el borde superior del dibujo) en cada x. */
function roof(x: number) {
  const profile = [[8, 42], [24, 37], [38, 33], [54, 16], [74, 10], [98, 15], [112, 32], [134, 38], [143, 50]];
  if (x < 8 || x > 143) return null;
  for (let i = 1; i < profile.length; i++) {
    const [x0, y0] = profile[i - 1];
    const [x1, y1] = profile[i];
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return null;
}

export function RoadTrip({ notCovered, signs }: { notCovered: string; signs: string[] }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current!;
    const q = <T extends Element>(s: string) => el.querySelector<T>(s)!;
    const scene = q<HTMLElement>(".scene");
    const car = q<HTMLElement>(".car");
    const body = q<SVGGElement>(".car-body");
    const wheels = el.querySelectorAll<SVGGElement>(".wheel");
    const worlds = el.querySelectorAll<HTMLElement>(".world");
    const dashes = q<HTMLElement>(".dashes");
    const canvas = q<HTMLCanvasElement>("canvas");
    const ctx = canvas.getContext("2d")!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const cards = document.querySelectorAll<HTMLElement>(".more li");

    let k = 1, width = 0, maxScroll = 1;
    let route: [number, number][] = [[0, 0], [1, 1]];
    let lands: { bottom: number; name: string }[] = [];
    let pos = -1, hits = 0, raf = 0, last = 0, sinceStone = 0, flooded = true;
    let bits: Bit[] = [];

    const measure = () => {
      k = window.innerWidth < 640 ? 0.72 : 1;
      width = document.documentElement.clientWidth / k;
      scene.style.width = `${width}px`;
      const vh = window.innerHeight;
      maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
      const span = (sel: string) => {
        const r = document.querySelector(sel)!.getBoundingClientRect();
        return { top: r.top + window.scrollY, bottom: r.bottom + window.scrollY };
      };
      const stops: [string, number, number][] = [
        [".agent", AGENT - 130, AGENT + 130],
        [".pipe", PIPE - 230, PIPE + 230],
        [".more", CARDS[0] - 100, CARDS[2] + 100],
        [".path", PATH - 130, PATH + 130],
      ];
      route = [[0, 0]];
      for (const [sel, from, to] of stops) {
        const s = span(sel);
        for (const [y, x] of [[s.top - vh * 0.25, from], [s.bottom - vh * 0.75, to]]) {
          if (y > route[route.length - 1][0] && y < maxScroll) route.push([y, x]);
        }
      }
      route.push([maxScroll, PARKING]);
      lands = [".hero", ".agent", ".pipe", ".more", ".path", "#contacto"].map((sel) => ({
        bottom: span(sel).bottom,
        name: sel.slice(1),
      }));
      const dpr = Math.min(window.devicePixelRatio || 1, 2) * k;
      canvas.width = width * dpr;
      canvas.height = (SCENE_H + SKY) * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, SKY * dpr);
      wake();
    };

    const target = () => {
      const y = Math.min(Math.max(window.scrollY, 0), maxScroll);
      for (let i = 1; i < route.length; i++) {
        const [y0, x0] = route[i - 1];
        const [y1, x1] = route[i];
        if (y <= y1) return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0);
      }
      return PARKING;
    };

    const dent = (level: number) => {
      if (car.dataset.dent === String(level)) return;
      car.dataset.dent = String(level);
      if (level === 3 && Math.abs(pos - AGENT) < 420) {
        car.dataset.says = "true";
        setTimeout(() => delete car.dataset.says, 5000);
      }
    };

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 20);
      last = now;
      const goal = target();
      const before = pos;
      if (pos < 0 || still.matches) pos = goal;
      else {
        const step = (goal - pos) * (1 - Math.exp(-dt * 5));
        pos += Math.max(-2600 * dt, Math.min(2600 * dt, step));
      }
      const speed = before < 0 || !dt ? 0 : (pos - before) / dt;

      // El auto cruza la pantalla mientras el mundo pasa por detrás.
      const room = width < 700 ? 0.42 : 0.6;
      const carX = width * (0.05 + (pos / PARKING) * room);
      const offset = carX - pos;
      worlds.forEach((w) => (w.style.transform = `translateX(${offset}px)`));
      dashes.style.transform = `translateX(${(((offset % 72) + 72) % 72) - 72}px)`;

      const wet = flooded && Math.abs(pos - PIPE) < 260;
      const bob = Math.sin(pos / 9) * Math.min(1.4, Math.abs(speed) / 300) + (wet ? Math.sin(now / 260) * 2 : 0);
      car.style.transform = `translateX(${carX}px)`;
      body.style.transform = `translateY(${bob}px) rotate(${Math.max(-3, Math.min(3, -speed / 500))}deg)`;
      wheels.forEach((w) => (w.style.transform = `rotate(${pos / 13}rad)`));

      const edge = window.scrollY + window.innerHeight - SCENE_H * k - 2;
      el.dataset.land = (lands.find((l) => edge < l.bottom) ?? lands[lands.length - 1]).name;
      cards.forEach((c, i) => c.toggleAttribute("data-near", Math.abs(pos - CARDS[i]) < 140));

      // Granizo en la parada de IA-seguros, hasta que el auto queda abollado.
      const hailing = !still.matches && hits < HITS_TO_DENT && Math.abs(pos - AGENT) < 420;
      if (hailing) {
        sinceStone += dt;
        while (sinceStone > 0.035) {
          sinceStone -= 0.035;
          bits.push({
            x: carX - 60 + Math.random() * 270, y: -SKY, vx: 0,
            vy: 260 + Math.random() * 160, r: 2.5 + Math.random() * 4, life: 1.6, water: false,
          });
        }
      }
      if (pos > AGENT + 420) hits = HITS_TO_DENT;
      if (still.matches && pos >= AGENT) hits = HITS_TO_DENT;
      if (Math.abs(pos - AGENT) > 420) delete car.dataset.says;
      dent(hits >= HITS_TO_DENT ? 3 : hits >= 8 ? 2 : hits >= 3 ? 1 : 0);

      if (wet && !still.matches && Math.abs(speed) > 60 && bits.length < 160) {
        const side = speed > 0 ? 126 : 26;
        for (let i = 0; i < 2; i++) {
          bits.push({
            x: carX + side, y: ROAD_TOP - 8, vx: Math.sign(speed) * (40 + Math.random() * 160),
            vy: -90 - Math.random() * 170, r: 1.5 + Math.random() * 3, life: 0.8, water: true,
          });
        }
      }

      ctx.clearRect(0, -SKY, width, SCENE_H + SKY);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "#15171a";
      bits = bits.filter((b) => {
        b.vy += 900 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.life -= dt;
        if (!b.water && b.vy > 0) {
          const top = roof(b.x - carX);
          const hitCar = top !== null && b.y + b.r > ROAD_TOP - 62 + top && b.y < ROAD_TOP - 10;
          if (hitCar) {
            b.y = ROAD_TOP - 62 + top - b.r;
            hits++;
          }
          if (hitCar || b.y + b.r > ROAD_TOP + 4) {
            b.vy *= -0.4;
            b.vx += (Math.random() - 0.5) * 160;
          }
        }
        ctx.globalAlpha = Math.max(0, Math.min(1, b.life * 2, (b.y + SKY) / 40));
        ctx.fillStyle = b.water ? "#8fc6ff" : "#fff";
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        if (!b.water) ctx.stroke();
        return b.life > 0 && b.y < SCENE_H + 10;
      });
      ctx.globalAlpha = 1;

      const busy = Math.abs(goal - pos) > 0.3 || bits.length || hailing || (wet && !still.matches);
      raf = busy ? requestAnimationFrame(frame) : 0;
    };

    const wake = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const drain = () => {
      flooded = false;
      el.dataset.drained = "true";
      wake();
    };

    const resize = new ResizeObserver(measure);
    resize.observe(document.body);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("pipe-change", drain);
    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("pipe-change", drain);
    };
  }, []);

  const post = (x: number, tone: string, label: string) => (
    <div className={`post ${tone}`} style={{ left: x + CAR_W + 25 }} key={label}><b>{label}</b></div>
  );
  const tree = (x: number, s = 1) => (
    <svg key={x} className="tree" viewBox="0 0 60 80" style={{ left: x, width: 52 * s }}>
      <path d="M27 44h6v36h-6Z" fill="#15171a" />
      <circle cx="30" cy="28" r="25" fill="#2f9e5b" stroke="#15171a" strokeWidth="3.5" />
    </svg>
  );

  return (
    <div className="trip" ref={root} aria-hidden="true" data-land="hero">
      <div className="scene">
        <div className="world">
          {[330, 640, 980, 2050, 2240, 3400, 3560, 5250, 5420, 6720, 6900].map((x, i) => tree(x, i % 2 ? 0.8 : 1))}
          {post(AGENT, "blue", signs[0])}
          {post(PIPE, "green", signs[1])}
          {post(CARDS[0], "red", signs[2])}
          {post(CARDS[1], "yellow", signs[3])}
          {post(CARDS[2], "blue", signs[4])}
          {/* Catedral de La Plata */}
          <svg className="cathedral" viewBox="0 0 120 88" style={{ left: PATH + 350 }} fill="#d9a38a" stroke="#15171a" strokeWidth="2.5" strokeLinejoin="round">
            <path d="M34 88V46l26-18 26 18v42Z" />
            <path d="M12 88V34L23 2l11 32v54ZM86 88V34L97 2l11 32v54Z" />
            <circle cx="60" cy="52" r="8" fill="#fff" />
            <path d="M53 88V74q7-10 14 0v14Z" fill="#15171a" />
          </svg>
          {post(PATH, "green", "La Plata")}
          <div className="post parking" style={{ left: PARKING + CAR_W + 15 }}><b>E</b></div>
        </div>
        <div className="road"><div className="dashes" /></div>
        <div className="car" data-dent="0">
          <span className="bubble">{notCovered}</span>
          <svg viewBox="0 0 150 78" width={CAR_W} height="78">
            <path className="beam" d="M140 44 L300 22 V78 L140 54Z" fill="#ffe48a" />
            <g className="car-body" stroke="#15171a" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
              <path className="shell ok" fill="#e5383b" d="M9 60Q5 43 22 38L38 34Q50 11 75 10Q101 9 113 32Q135 35 141 47Q145 54 141 61Z" />
              <path className="shell bad" fill="#e5383b" d="M9 60Q5 43 22 38L38 34Q47 17 60 13L68 19L79 12L88 18L96 14Q107 20 113 32L122 38L129 35Q137 39 141 47Q145 54 141 61Z" />
              <path fill="#cfe9ff" d="M46 34Q54 20 70 19V34Z" />
              <path fill="#cfe9ff" d="M77 19Q96 19 104 34H77Z" />
              <path fill="none" d="M74 36V58M80 42h7" />
              <circle cx="136" cy="48" r="5" fill="#fff6cf" />
              <path fill="#ffc820" d="M8 46h6v7H8Z" />
              <g className="dent d1" fill="none" strokeWidth="2.5"><path d="M52 44q6 6 12 0M24 46q4 5 9 1" /></g>
              <g className="dent d2" fill="none" strokeWidth="1.8"><path d="M89 27l-7-5M89 27l-6 5M89 27l8 5M89 27l3-7M89 27l8-1" /></g>
              <g className="dent d3" fill="none" strokeWidth="2.5"><path d="M94 45q7 7 14 1M112 40l6 4" /></g>
            </g>
            {[38, 114].map((x) => (
              <g key={x} transform={`translate(${x} 62)`}>
                <g className="wheel">
                  <circle r="13" fill="#15171a" stroke="#fff" strokeWidth="1.5" />
                  <circle r="6.5" fill="#fff" />
                  <path d="M-6 0H6M0-6V6" stroke="#15171a" strokeWidth="2" />
                </g>
              </g>
            ))}
          </svg>
        </div>
        <div className="world front"><div className="flood" style={{ left: PIPE - 190 }} /></div>
        <canvas />
      </div>
    </div>
  );
}
