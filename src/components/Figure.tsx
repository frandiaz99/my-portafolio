import { FIGURES, FIGURE_COLS, GAP, PALETTE, ROUND, figureCells, type FigureName } from "@/lib/figures";

/** Figura ya armada. Se ve sin JavaScript; con él, aparece cuando terminan de caer los bloques. */
export function Figure({ name }: { name: FigureName }) {
  const size = 1 - GAP;
  return (
    <svg className="figure" data-figure={name} viewBox={`0 0 ${FIGURE_COLS} ${FIGURES[name].length}`} aria-hidden="true">
      {figureCells(name).map(({ x, y, color }) => (
        <rect key={`${x}-${y}`} x={x + GAP / 2} y={y + GAP / 2} width={size} height={size} rx={ROUND} fill={`rgb(${PALETTE[color]})`} />
      ))}
    </svg>
  );
}
