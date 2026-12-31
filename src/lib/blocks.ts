// Dibuja el tablero y los bloques que caen de una figura a la siguiente según el scroll.
// Las figuras armadas son SVG de la página: acá solo se dibuja el viaje entre una y otra.
// En el camino puede haber una ronda (`data-ring`): los bloques rodean cada elemento de la lista, dan una vuelta y siguen.
import { COLS, ROWS, type Game } from "./game";
import { GAP, PALETTE, ROUND, figureCells, type Color, type FigureName, type RGB } from "./figures";

type Spot = { x: number; y: number; color: RGB; /** 0 en la base de la figura, 1 arriba */ rise: number };
type Zone = { left: number; right: number; top: number; bottom: number };
type Box = { x: number; y: number; w: number; h: number };
type Stop = {
  /** Scroll en el que los bloques salen hacia acá, en el que llegan y en el que se van. */
  from: number; to: number; leave: number;
  cell: number;
  spots: Spot[];
  /** Solo en una ronda: dónde está el bloque `i` cuando va por la parte `lap` de la vuelta, de 0 a 1. */
  orbit?: (i: number, lap: number) => { x: number; y: number };
};

export const HOME = 6; // hasta este scroll, en px, el tablero está armado y se juega
const FADE = 34; // px en los que un bloque se aclara al entrar en un texto
const PALE = 0.66; // cuánto se aclara hacia el blanco detrás del texto
const RING: Color[] = ["b", "y", "r", "g", "p", "o", "c"]; // colores de la ronda, de a cuatro bloques

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Números al azar pero siempre iguales, para que subir y bajar repita el mismo recorrido. */
function seeded(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

const around = (b: Box) => 2 * (b.w + b.h);

/** Punto del borde de una caja a `s` px de su esquina superior izquierda, en el sentido del reloj. */
function onEdge({ x, y, w, h }: Box, s: number) {
  s %= 2 * (w + h);
  if (s < w) return { x: x + s, y };
  if (s < w + h) return { x: x + w, y: y + s - w };
  if (s < 2 * w + h) return { x: x + 2 * w + h - s, y: y + h };
  return { x, y: y + 2 * (w + h) - s };
}

export function createBlocks(layer: HTMLCanvasElement, board: HTMLCanvasElement, game: Game, paused: () => boolean) {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const sky = layer.getContext("2d")!, desk = board.getContext("2d")!;
  const random = seeded(7);

  const marks = Array.from(document.querySelectorAll<SVGSVGElement | HTMLElement>("[data-figure], [data-ring]"), (el) => {
    if (!(el instanceof SVGSVGElement)) return { el };
    const cells = figureCells(el.dataset.figure as FigureName);
    for (let i = cells.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [cells[i], cells[j]] = [cells[j], cells[i]];
    }
    return { el, cells, last: Math.max(...cells.map((c) => c.y)) };
  });
  const count = Math.max(0, ...marks.map((m) => m.cells?.length ?? 0));
  const quirks = Array.from({ length: count }, () => ({ late: random(), drift: random() - 0.5, spin: random() < 0.5 ? 1 : -1 }));

  let ratio = 1, width = 0, height = 0;
  let home = { x: 0, y: 0, cell: 20 };
  let stops: Stop[] = [];
  let zones: Zone[] = [];

  const layout = () => {
    ratio = Math.min(2, window.devicePixelRatio || 1);
    width = layer.clientWidth;
    height = layer.clientHeight;
    layer.width = Math.round(width * ratio);
    layer.height = Math.round(height * ratio);
    board.width = Math.round(board.clientWidth * ratio);
    board.height = Math.round(board.clientHeight * ratio);

    const place = (el: Element): Box => {
      const r = el.getBoundingClientRect();
      return { x: r.left, y: r.top + window.scrollY, w: r.width, h: r.height };
    };
    const b = place(board);
    home = { x: b.x, y: b.y, cell: b.w / COLS };
    zones = Array.from(document.querySelectorAll("[data-text]"), (el) => {
      const r = place(el);
      return { left: r.x, right: r.x + r.w, top: r.y, bottom: r.y + r.h };
    });
    const view = window.innerHeight;
    const end = document.documentElement.scrollHeight - view;
    stops = [];
    for (const { el, cells, last } of marks) {
      const r = place(el), before = stops.at(-1);
      // Sale cuando la figura anterior está por irse y llega cuando esta ya se ve.
      const from = before ? before.leave : HOME;
      if (!cells) {
        const middle = r.y + r.h / 2;
        const to = Math.max(from + view * 0.35, middle - view * 0.68);
        const leave = Math.max(to + view * 0.3, middle - view * 0.24);
        stops.push({ from, to, leave, ...ring(Array.from(el.children, place), before?.cell ?? home.cell) });
        continue;
      }
      const cell = r.w / el.viewBox.baseVal.width;
      stops.push({
        from, cell,
        to: Math.min(end - 2, Math.max(from + view * 0.35, r.y - view * 0.46)),
        leave: r.y - view * 0.1,
        spots: cells.map((c) => ({
          x: r.x + (c.x + 0.5) * cell, y: r.y + (c.y + 0.5) * cell, color: PALETTE[c.color], rise: 1 - c.y / last,
        })),
      });
    }
  };

  /** Reparte los bloques sobre el borde de las cajas, parejos y más chicos que en las figuras. */
  const ring = (boxes: Box[], size: number): Pick<Stop, "cell" | "spots" | "orbit"> => {
    const total = boxes.reduce((sum, b) => sum + around(b), 0);
    let left = count;
    const seats = boxes.flatMap((box, k) => {
      const n = k === boxes.length - 1 ? left : Math.round((count * around(box)) / total);
      left -= n;
      return Array.from({ length: n }, (_, j) => ({ box, part: j / n, color: PALETTE[RING[Math.floor(j / 4) % RING.length]] }));
    });
    const orbit = (i: number, lap: number) => onEdge(seats[i].box, (seats[i].part + lap) * around(seats[i].box));
    return {
      cell: Math.min(size * 0.75, total / count),
      spots: seats.map(({ part, color }, i) => ({ ...orbit(i, 0), color, rise: part })),
      orbit,
    };
  };

  const square = (ctx: CanvasRenderingContext2D, x: number, y: number, cell: number, [r, g, b]: RGB, white = 0, angle = 0) => {
    const size = cell * (1 - GAP), mix = (n: number) => Math.round(n + (255 - n) * white);
    ctx.fillStyle = `rgb(${mix(r)},${mix(g)},${mix(b)})`;
    ctx.save();
    ctx.translate(x, y);
    if (angle) ctx.rotate(angle);
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(-size / 2, -size / 2, size, size, cell * ROUND);
    else ctx.rect(-size / 2, -size / 2, size, size);
    ctx.fill();
    ctx.restore();
  };

  /** Cuánto hay que aclarar un bloque para que se lea el texto que tiene delante. */
  const pale = (x: number, y: number) => {
    let most = 0;
    for (const z of zones) {
      const inside = Math.min(y - z.top, z.bottom - y, x - z.left, z.right - x);
      most = Math.max(most, clamp((inside + FADE) / FADE));
    }
    return most * PALE;
  };

  const drawBoard = (full: boolean, alpha: number, lift: number) => {
    const cell = home.cell;
    desk.setTransform(ratio, 0, 0, ratio, 0, 0);
    desk.clearRect(0, 0, board.clientWidth, board.clientHeight);
    desk.globalAlpha = alpha;
    // El fondo se dibuja acá, y no en el CSS, para que se vaya y deje ver los bloques al caer
    desk.fillStyle = "#f1f3f6";
    desk.fillRect(0, 0, board.clientWidth, board.clientHeight);
    desk.fillStyle = "#dde2e9";
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) desk.fillRect((x + 0.5) * cell - 1, (y + 0.5) * cell - 1, 2, 2);
    desk.globalAlpha = 1;
    if (full) for (const c of game.cells()) square(desk, (c.x + 0.5) * cell, (c.y + 0.5 + (c.loose ? lift : 0)) * cell, cell, PALETTE[c.color]);
  };

  const drawFall = (stop: number, progress: number, scroll: number) => {
    const to = stops[stop], cellFrom = stop ? stops[stop - 1].cell : home.cell;
    const from: Omit<Spot, "rise">[] = stop
      ? stops[stop - 1].spots
      : game.cells().map((c) => ({ x: home.x + (c.x + 0.5) * home.cell, y: home.y + (c.y + 0.5) * home.cell, color: PALETTE[c.color] }));
    if (!from.length) from.push({ x: home.x + home.cell * 5, y: home.y + home.cell * 13.5, color: PALETTE.k });
    quirks.forEach((q, i) => {
      // Si una figura tiene menos bloques que otra, algunos comparten lugar.
      const a = from[i % from.length], b = to.spots[i % to.spots.length];
      // Los de abajo llegan primero: la figura se apila como en el juego.
      const t = clamp((progress - b.rise * 0.42 - q.late * 0.12) / 0.46);
      const side = smooth(clamp(t / 0.6));
      const down = t < 0.9 ? Math.pow(t / 0.9, 1.7) : 1 - 0.012 * Math.sin(((t - 0.9) / 0.1) * Math.PI);
      const y = a.y + (b.y - a.y) * down;
      if (y < scroll - 60 || y > scroll + height + 60) return;
      const drift = q.drift * to.cell * 4 * Math.sin(Math.PI * clamp(t / 0.8));
      const x = Math.max(8, Math.min(width - 8, a.x + (b.x - a.x) * side + drift));
      const m = clamp((t - 0.45) / 0.4);
      const color = a.color.map((v, k) => v + (b.color[k] - v) * m) as RGB;
      // Quieto tiene su color pleno; se aclara solo mientras viaja.
      const white = pale(x, y) * clamp(Math.min(t, 1 - t) / 0.1);
      square(sky, x, y - scroll, cellFrom + (to.cell - cellFrom) * side, color, white, (side * q.spin * Math.PI) / 2);
    });
  };

  /** La vuelta alrededor de cada caja. Termina donde empezó, y de ahí salen hacia la figura que sigue. */
  const drawRing = ({ cell, spots, orbit }: Stop, lap: number, scroll: number) => {
    spots.forEach(({ color }, i) => {
      const { x, y } = orbit!(i, smooth(lap));
      square(sky, x, y - scroll, cell, color);
    });
  };

  let raf = 0, last = 0, eased = window.scrollY, rest = 0;
  const frame = (now: number) => {
    const gone = Math.max(0, now - last), dt = Math.min(60, gone);
    last = now;
    const scroll = window.scrollY;
    eased += (scroll - eased) * (still.matches ? 1 : 1 - Math.exp(-gone / 85));
    if (Math.abs(scroll - eased) < 0.4) eased = scroll;

    const atHome = still.matches || eased <= HOME;
    if (!atHome) rest = game.human ? 700 : 0; // al volver, un respiro antes de seguir la partida
    const playing = atHome && scroll <= HOME && !paused() && !game.over && (game.human || !still.matches); // sin partida, la pieza flota
    if (playing) {
      if (rest > 0) rest -= dt;
      else game.tick(dt);
    }

    let stop = 0, progress = 0;
    stops.forEach((s, i) => {
      if (eased < s.from) return;
      stop = i;
      progress = clamp((eased - s.from) / (s.to - s.from));
    });
    const here = stops[stop];
    // Una ronda no tiene SVG: se dibuja acá también cuando los bloques ya llegaron.
    const falling = !atHome && here && progress < 1 && (progress > 0 || stops[stop - 1]?.orbit);
    const circling = !atHome && here?.orbit && progress >= 1;

    const shown = still.matches ? 1 : clamp(1 - eased / 120);
    drawBoard(atHome || !stops.length, shown, game.human || still.matches ? 0 : 0.5 - 0.5 * Math.cos(now / 450));
    board.parentElement!.style.setProperty("--shown", String(shown)); // la invitación se va con el tablero
    sky.setTransform(ratio, 0, 0, ratio, 0, 0);
    sky.clearRect(0, 0, width, height);
    if (falling) drawFall(stop, progress, scroll);
    if (circling) drawRing(here, clamp((eased - here.to) / (here.leave - here.to)), scroll);
    marks.forEach(({ el, cells }, i) => {
      if (!cells) return;
      const whole = still.matches || (!atHome && ((i === stop && progress >= 1) || (i === stop - 1 && progress <= 0)));
      el.style.visibility = whole ? "visible" : "hidden";
    });

    raf = playing || eased !== scroll ? requestAnimationFrame(frame) : 0;
  };
  const wake = () => {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  const relayout = () => {
    layout();
    wake();
  };

  layout();
  wake();
  const watch = new ResizeObserver(relayout);
  watch.observe(document.body);
  watch.observe(board);
  watch.observe(layer);
  document.fonts.ready.then(relayout);
  window.addEventListener("scroll", wake, { passive: true });
  still.addEventListener("change", wake);
  return {
    wake,
    stop: () => {
      cancelAnimationFrame(raf);
      watch.disconnect();
      window.removeEventListener("scroll", wake);
      still.removeEventListener("change", wake);
      marks.forEach(({ el }) => (el.style.visibility = ""));
    },
  };
}
