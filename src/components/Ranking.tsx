"use client";

import { useEffect, useRef, useState } from "react";
import type { Content } from "@/lib/content";
import { cleanInitials, readInitials, saveScore, topScores, type Entry, type Problem, type Result } from "@/lib/scores";

type Props = {
  t: Content["game"];
  /** La partida que acaba de terminar, o null si solo se abrió el ranking. */
  result: Result | null;
  record: number;
  onPlay: () => void;
  onClose: () => void;
};

/** Panel sobre el tablero: al terminar pide las iniciales y después muestra los diez mejores y a quien jugó. */
export function Ranking({ t, result, record, onPlay, onClose }: Props) {
  const [initials, setInitials] = useState(readInitials);
  const [listing, setListing] = useState(!result);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [place, setPlace] = useState(0);
  const [top, setTop] = useState<Entry[] | "loading" | "failed">("loading");
  const input = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const number = (n: number) => n.toLocaleString(t.locale);

  useEffect(() => {
    // En celular no: abriría el teclado encima del tablero.
    if (window.matchMedia("(pointer: fine)").matches) (input.current ?? panel.current)?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!listing) return;
    let gone = false;
    topScores().then((list) => gone || setTop(list), () => gone || setTop("failed"));
    return () => { gone = true; };
  }, [listing]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!result || sending || initials.length < 3) return;
    setSending(true);
    setProblem(null);
    const saved = await saveScore(initials, result);
    setSending(false);
    if (typeof saved === "string") return setProblem(saved);
    setPlace(saved);
    setListing(true);
  };

  const mine = (n: number) => `${t.record}: ${number(n)}`;
  const buttons = (
    <div className="pair">
      <button type="button" className="button" onClick={onPlay}>{result ? t.again : t.play}</button>
      <button type="button" className="button plain" onClick={onClose}>{t.close}</button>
    </div>
  );

  if (listing) {
    return (
      <div className="panel" ref={panel} tabIndex={-1} role="group" aria-label={t.ranking}>
        <strong aria-live="polite">{place ? t.place.replace("{n}", number(place)) : t.ranking}</strong>
        {top === "loading" && <p>{t.loading}</p>}
        {top === "failed" && <p>{t.offline} {mine(record)}.</p>}
        {Array.isArray(top) && !top.length && <p>{t.empty}</p>}
        {Array.isArray(top) && top.length > 0 && (
          <ol>
            {top.map((e) => (
              <li key={e.place} className={e.mine ? "mine" : undefined}>
                <span>{e.place}</span><span>{e.initials}</span><span>{number(e.score)}</span>
              </li>
            ))}
          </ol>
        )}
        {Array.isArray(top) && top.length > 0 && <p>{(top[0].players === 1 ? t.player : t.players).replace("{n}", number(top[0].players))}</p>}
        {buttons}
      </div>
    );
  }

  const score = result?.score ?? 0;
  return (
    <div className="panel" ref={panel} tabIndex={-1} role="group" aria-label={t.ranking}>
      <strong role="status">{t.result.replace("{n}", number(score))}</strong>
      <p>{score > 0 && score >= record ? t.newRecord : mine(record)}</p>
      {score > 0 && (
        <form onSubmit={send}>
          <label htmlFor="initials">{t.initials}</label>
          <div className="pair">
            <input
              id="initials"
              ref={input}
              value={initials}
              onChange={(e) => { setInitials(cleanInitials(e.target.value)); setProblem(null); }}
              placeholder="ABC"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              enterKeyHint="done"
              aria-describedby="initials-problem"
            />
            <button type="submit" className="button" disabled={sending || initials.length < 3}>{sending ? t.sending : t.save}</button>
          </div>
          <p id="initials-problem" role="alert">{problem && t.problems[problem]}</p>
        </form>
      )}
      <button type="button" className="link" onClick={() => setListing(true)}>{t.seeRanking}</button>
      {buttons}
    </div>
  );
}
