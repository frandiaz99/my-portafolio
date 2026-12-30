// Las figuras que arman los bloques: cada letra es un color de la paleta y el punto, un hueco.
export type Color = "r" | "y" | "b" | "g" | "p" | "c" | "o" | "k";
export type RGB = [number, number, number];

export const PALETTE: Record<Color, RGB> = {
  r: [239, 65, 54],
  y: [255, 198, 41],
  b: [36, 86, 230],
  g: [18, 160, 106],
  p: [123, 74, 226],
  c: [37, 179, 217],
  o: [255, 122, 33],
  k: [21, 23, 28],
};

/** Todas las figuras tienen este ancho, en bloques. */
export const FIGURE_COLS = 13;
/** Separación entre bloques y radio de las puntas, como fracción del bloque. */
export const GAP = 0.09;
export const ROUND = 0.14;

export const FIGURES = {
  paraguas: [
    "......k......",
    "....rryrr....",
    "..rryyyyyrr..",
    ".rrryyyyyrrr.",
    "rrrryyyyyrrrr",
    "r.rr.yyy.rr.r",
    "......k......",
    "......k......",
    "......k......",
    "......k......",
    "......k......",
    "......k..k...",
    ".......kk....",
  ],
  catedral: [
    "..k.......k..",
    "..o.......o..",
    ".ooo.....ooo.",
    ".ooo..o..ooo.",
    ".ooo.ooo.ooo.",
    ".ooooooooooo.",
    ".oyoooooooyo.",
    ".ooooyyyoooo.",
    ".ooooyyyoooo.",
    ".oyoooooooyo.",
    ".oooookooooo.",
    ".ooookkkoooo.",
    "oooookkkooooo",
  ],
  notebook: [
    ".kkkkkkkkkkk.",
    ".k.........k.",
    ".k.gggg....k.",
    ".k...ccccc.k.",
    ".k...yyy...k.",
    ".k...rrrr..k.",
    ".k.ggg.....k.",
    ".k.........k.",
    ".kkkkkkkkkkk.",
    "kkkkkkkkkkkkk",
    "kkkkkkkkkkkkk",
  ],
  robot: [
    "......y......",
    "......k......",
    "..ppppppppp..",
    "..ppppppppp..",
    "k.pp.ppp.pp.k",
    "k.pp.ppp.pp.k",
    "..ppppppppp..",
    "..pp.....pp..",
    "..ppppppppp..",
    ".....kkk.....",
    "...ppppppp...",
    "..k.ppppp.k..",
    "..k.ppppp.k..",
  ],
  telefono: [
    ".bbbbbbbbbbb.",
    "bbbbbbbbbbbbb",
    "bbb..bbb..bbb",
    "bb..bbbbb..bb",
    "....bbbbb....",
    "...bbbbbbb...",
    "..bbyyyyybb..",
    ".bbbyykyybbb.",
    ".bbbykkkybbb.",
    ".bbbyykyybbb.",
    ".bbbyyyyybbb.",
    "bbbbbbbbbbbbb",
    "bbbbbbbbbbbbb",
  ],
};

export type FigureName = keyof typeof FIGURES;
export type FigureCell = { x: number; y: number; color: Color };

export const figureCells = (name: FigureName): FigureCell[] =>
  FIGURES[name].flatMap((row, y) =>
    Array.from(row).flatMap((c, x) => (c === "." ? [] : [{ x, y, color: c as Color }])),
  );
