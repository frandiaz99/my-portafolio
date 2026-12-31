// Reglas del juego de bloques y del bot. Acá no se dibuja nada.
import type { Color } from "./figures";

export const COLS = 10;
export const ROWS = 14;
const POINTS = [10, 100, 300, 500, 800]; // por pieza, según las líneas que completa

type Pair = [number, number];
type Piece = { color: Color; cells: Pair[]; box: number };
export type Cell = { x: number; y: number; color: Color };

const PIECES: Piece[] = [
  { color: "c", box: 4, cells: [[0, 1], [1, 1], [2, 1], [3, 1]] },
  { color: "y", box: 2, cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
  { color: "p", box: 3, cells: [[1, 0], [0, 1], [1, 1], [2, 1]] },
  { color: "g", box: 3, cells: [[1, 0], [2, 0], [0, 1], [1, 1]] },
  { color: "r", box: 3, cells: [[0, 0], [1, 0], [1, 1], [2, 1]] },
  { color: "b", box: 3, cells: [[0, 0], [0, 1], [1, 1], [2, 1]] },
  { color: "o", box: 3, cells: [[2, 0], [0, 1], [1, 1], [2, 1]] },
];

// El bot arranca con una partida empezada, para que al entrar ya haya bloques.
const OPENING = ["pp......rr", "pppg..brro", "ggyyccbbbo", ".gyyccccoo"];

const turn = (cells: Pair[], box: number) => cells.map(([x, y]): Pair => [box - 1 - y, x]);
const emptyRow = () => new Array<Color | null>(COLS).fill(null);

export class Game {
  /** true mientras juega una persona; si no, juega el bot. */
  human = false;
  over = false;
  score = 0;
  lines = 0;
  /** Tiempo jugado, en ms. */
  time = 0;
  onChange: () => void = () => {};

  private board: (Color | null)[][] = [];
  private piece!: Piece & { x: number; y: number };
  private bag: Piece[] = [];
  private plan = { turns: 0, x: 0 };
  private wait = 0;

  constructor() {
    this.start(false);
  }

  start(human: boolean) {
    this.human = human;
    this.over = false;
    this.score = this.lines = this.time = this.wait = 0;
    this.board = Array.from({ length: ROWS }, emptyRow);
    if (!human) {
      OPENING.forEach((row, j) => {
        this.board[ROWS - OPENING.length + j] = Array.from(row, (c) => (c === "." ? null : (c as Color)));
      });
    }
    this.spawn();
    this.onChange();
  }

  /** Avanza el juego; devuelve true si algo cambió de lugar. */
  tick(dt: number) {
    if (this.over) return false;
    this.time += dt;
    this.wait += dt;
    const pace = this.human ? Math.max(170, 540 - this.lines * 12) : 95;
    if (this.wait < pace) return false;
    this.wait = 0;
    if (this.human || !this.follow()) this.fall();
    return true;
  }

  /** Termina la partida antes de que se llene el tablero. */
  finish() {
    this.over = true;
    this.onChange();
  }

  move(dx: number) {
    if (!this.over && this.fits(this.piece.cells, this.piece.x + dx, this.piece.y)) this.piece.x += dx;
  }

  rotate() {
    if (this.over) return;
    const cells = turn(this.piece.cells, this.piece.box);
    // Si no entra, prueba corriéndola un poco: así también gira contra las paredes.
    const kick = [0, -1, 1, -2, 2].find((d) => this.fits(cells, this.piece.x + d, this.piece.y));
    if (kick === undefined) return;
    this.piece.cells = cells;
    this.piece.x += kick;
  }

  fall() {
    if (this.over) return;
    if (this.fits(this.piece.cells, this.piece.x, this.piece.y + 1)) this.piece.y++;
    else this.lock();
  }

  /** Baja la pieza hasta el fondo de una vez. */
  drop() {
    if (this.over) return;
    while (this.fits(this.piece.cells, this.piece.x, this.piece.y + 1)) this.piece.y++;
    this.wait = 0;
    this.lock();
  }

  cells(): Cell[] {
    const out: Cell[] = [];
    this.board.forEach((row, y) => row.forEach((color, x) => color && out.push({ x, y, color })));
    if (!this.over) {
      for (const [x, y] of this.piece.cells) out.push({ x: x + this.piece.x, y: y + this.piece.y, color: this.piece.color });
    }
    return out;
  }

  private fits(cells: Pair[], x: number, y: number) {
    return cells.every(([cx, cy]) => {
      const col = cx + x, row = cy + y;
      return col >= 0 && col < COLS && row < ROWS && !this.board[row]?.[col];
    });
  }

  private spawn() {
    if (!this.bag.length) {
      this.bag = PIECES.slice();
      for (let i = this.bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]];
      }
    }
    this.piece = { ...this.bag.pop()!, x: 3, y: 0 };
    if (!this.fits(this.piece.cells, this.piece.x, this.piece.y)) {
      this.over = true;
      return;
    }
    if (!this.human) this.plan = this.think();
  }

  private lock() {
    for (const [x, y] of this.piece.cells) this.board[y + this.piece.y][x + this.piece.x] = this.piece.color;
    const kept = this.board.filter((row) => !row.every(Boolean));
    const done = ROWS - kept.length;
    this.board = [...Array.from({ length: done }, emptyRow), ...kept];
    this.lines += done;
    this.score += POINTS[done];
    this.spawn();
    if (this.over && !this.human) this.start(false);
    else this.onChange();
  }

  /** El bot da un paso hacia el lugar elegido; false si ya puede dejarla caer. */
  private follow() {
    if (this.plan.turns > 0) {
      this.plan.turns--;
      this.rotate();
      return true;
    }
    const before = this.piece.x;
    if (before !== this.plan.x) this.move(Math.sign(this.plan.x - before));
    return this.piece.x !== before;
  }

  /** Prueba todos los lugares posibles y elige el que deja el tablero más bajo, parejo y sin huecos. */
  private think() {
    let best = { turns: 0, x: this.piece.x }, top = -Infinity;
    let cells = this.piece.cells;
    for (let turns = 0; turns < 4; turns++) {
      for (let x = -2; x < COLS; x++) {
        if (!this.fits(cells, x, 0)) continue;
        let y = 0;
        while (this.fits(cells, x, y + 1)) y++;
        const filled = this.board.map((row) => row.map(Boolean));
        for (const [cx, cy] of cells) filled[cy + y][cx + x] = true;
        const lines = filled.filter((row) => row.every(Boolean)).length;
        let height = 0, holes = 0, bumps = 0, last = -1;
        for (let col = 0; col < COLS; col++) {
          const first = filled.findIndex((row) => row[col]);
          const h = first < 0 ? 0 : ROWS - first;
          if (first >= 0) for (let row = first; row < ROWS; row++) if (!filled[row][col]) holes++;
          height += h;
          if (last >= 0) bumps += Math.abs(h - last);
          last = h;
        }
        const value = 1.9 * lines - 0.51 * height - 0.9 * holes - 0.18 * bumps;
        if (value > top) {
          top = value;
          best = { turns, x };
        }
      }
      cells = turn(cells, this.piece.box);
    }
    return best;
  }
}
