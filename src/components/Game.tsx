"use client";

import { useEffect, useRef, useState } from "react";
import { createBlocks, HOME } from "@/lib/blocks";
import type { Content } from "@/lib/content";
import { Game as Rules } from "@/lib/game";
import { readRecord, saveRecord, topScores } from "@/lib/scores";
import { markPlayed } from "@/lib/visit";
import { Ranking } from "./Ranking";

const SWIPE = 20; // px de costado que mueven la pieza un lugar

export function Game({ t }: { t: Content["game"] }) {
  const layer = useRef<HTMLCanvasElement>(null);
  const board = useRef<HTMLCanvasElement>(null);
  const game = useRef<Rules>(null);
  const wake = useRef(() => {});
  const touch = useRef<{ x: number; y: number; moved: boolean }>(null);
  const paused = useRef(false);
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState({ human: false, over: false, score: 0, lines: 0, time: 0 });
  const [record, setRecord] = useState(0);
  /** El mejor puntaje de todos; null mientras carga y "failed" si la base no responde. */
  const [best, setBest] = useState<number | null | "failed">(null);
  const loadBest = () => {
    topScores().then((top) => setBest(top[0]?.score ?? 0), () => setBest((b) => b ?? "failed"));
  };

  useEffect(() => {
    loadBest();
    const g = new Rules();
    game.current = g;
    let mine = readRecord();
    setRecord(mine);
    g.onChange = () => {
      setNow({ human: g.human, over: g.over, score: g.score, lines: g.lines, time: g.time });
      if (!g.human || g.score <= mine) return;
      mine = g.score;
      setRecord(mine);
      saveRecord(mine);
    };
    const blocks = createBlocks(layer.current!, board.current!, g, () => paused.current);
    wake.current = blocks.wake;
    return blocks.stop;
  }, []);

  /** Abre o cierra el ranking; mientras tapa el tablero, la pieza no flota. */
  const show = (on: boolean) => {
    paused.current = on;
    setOpen(on);
    wake.current();
  };
  const start = (human: boolean) => {
    show(false);
    loadBest(); // pudo cambiar con la partida que terminó
    game.current?.start(human);
    if (human) markPlayed();
    // El botón de jugar desaparece: sin esto se pierde el foco.
    if (human) board.current?.focus({ preventScroll: true });
    wake.current();
  };
  /** El primer toque empieza una partida nueva; los siguientes la manejan. */
  const play = (action: (g: Rules) => void) => {
    const g = game.current;
    if (!g || g.over || paused.current) return;
    if (window.scrollY > HOME) window.scrollTo({ top: 0, behavior: "smooth" });
    if (g.human) action(g);
    else {
      g.start(true);
      markPlayed();
    }
    wake.current();
  };

  // Se escucha en toda la página: durante una partida las flechas son del juego, esté donde esté el foco.
  const onKey = (e: KeyboardEvent) => {
    const g = game.current;
    if (!g || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    const onBoard = e.target === board.current;
    if (!g.human && !onBoard) return;
    if (window.scrollY > window.innerHeight / 2) return; // si se fue a leer más abajo, mueven la página
    const action = {
      ArrowLeft: () => g.move(-1),
      ArrowRight: () => g.move(1),
      ArrowUp: () => g.rotate(),
      ArrowDown: () => g.fall(),
      ...(onBoard && { Enter: () => {}, " ": () => {} }), // en un botón, estas dos lo aprietan
    }[e.key];
    if (!action) return;
    // Al terminar, una flecha que quedó apretada tampoco tiene que mover la página.
    if (!g.over || e.repeat) e.preventDefault();
    play(action);
  };
  const keys = useRef(onKey);
  useEffect(() => { keys.current = onKey; });
  useEffect(() => {
    const listen = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);

  const onPointerMove = (e: React.PointerEvent) => {
    const from = touch.current;
    if (!from) return;
    while (Math.abs(e.clientX - from.x) >= SWIPE) {
      const side = Math.sign(e.clientX - from.x);
      play((g) => g.move(side));
      from.x += side * SWIPE;
      from.moved = true;
    }
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const from = touch.current;
    touch.current = null;
    if (from && !from.moved && Math.abs(e.clientY - from.y) < 10) play((g) => g.rotate());
  };

  const ended = now.human && now.over;
  // Quien lo está superando lo ve subir. Sin conexión queda el de este navegador.
  const top = best === null ? "–" : best === "failed" ? record : Math.max(best, now.human ? now.score : 0);
  return (
    <div className="game">
      <canvas className="layer" ref={layer} aria-hidden="true" />
      <div className="board">
        <canvas
          ref={board}
          tabIndex={0}
          role="application"
          aria-label={t.help}
          onPointerDown={(e) => { touch.current = { x: e.clientX, y: e.clientY, moved: false }; }}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => { touch.current = null; }}
          onPointerLeave={() => { touch.current = null; }}
        />
        {ended && (
          <Ranking t={t} result={now} record={record} onPlay={() => start(true)} onClose={() => start(false)} />
        )}
        {!open && !now.human && (
          <div className="invite">
            <button type="button" className="button" onClick={() => start(true)}>{t.play}</button>
            <p>{t.how}</p>
          </div>
        )}
        {open && !now.human && (
          <Ranking t={t} result={null} record={record} onPlay={() => start(true)} onClose={() => show(false)} />
        )}
      </div>
      <div className="side">
        <p className="who">{now.human ? t.you : t.idle}</p>
        <dl>
          <div><dt>{t.score}</dt><dd>{now.score.toLocaleString(t.locale)}</dd></div>
          <div><dt>{best === "failed" ? t.record : t.best}</dt><dd>{top.toLocaleString(t.locale)}</dd></div>
        </dl>
        {now.human ? (
          <div className="pad">
            <button type="button" aria-label={t.left} disabled={ended} onClick={() => play((g) => g.move(-1))}>←</button>
            <button type="button" aria-label={t.right} disabled={ended} onClick={() => play((g) => g.move(1))}>→</button>
            <button type="button" aria-label={t.turn} disabled={ended} onClick={() => play((g) => g.rotate())}>↻</button>
            <button type="button" aria-label={t.drop} disabled={ended} onClick={() => play((g) => g.drop())}>↓</button>
            <button type="button" className="main" disabled={ended} onClick={() => game.current?.finish()}>{t.finish}</button>
          </div>
        ) : (
          <button type="button" className="word" aria-expanded={open} onClick={() => show(!open)}>{t.ranking}</button>
        )}
      </div>
    </div>
  );
}
