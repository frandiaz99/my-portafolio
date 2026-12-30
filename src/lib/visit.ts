// Cuánto dura una visita, hasta dónde llega y si juega. Anónimo: no guarda nombre, IP ni cookies.
import type { Lang } from "./content";
import { call, uuid } from "./api";

const IDLE = 60_000; // sin tocar nada por este tiempo, se supone que no hay nadie mirando
const FIRST = 3; // segundos hasta el primer aviso: antes de eso no cuenta como visita
const EVERY = 30; // segundos entre un aviso y otro
const KEY = "visita";

type Visit = { id: string; seconds: number; part: number; played: boolean };

let current: Visit | null = null;
export const markPlayed = () => {
  if (current) current.played = true;
};

/** La visita sigue siendo la misma si se recarga la página o se cambia de idioma en esta pestaña. */
function resume(): Visit {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    if (saved?.id) return saved;
  } catch {}
  return { id: uuid(), seconds: 0, part: 0, played: false };
}

/** Quien entra una vez con `?yo` deja de contar en ese navegador: para no medir las visitas propias. */
function skipped() {
  try {
    if (new URLSearchParams(location.search).has("yo")) localStorage.setItem("no-medir", "1");
    if (localStorage.getItem("no-medir")) return true;
  } catch {}
  const { globalPrivacyControl } = navigator as { globalPrivacyControl?: boolean };
  return !!globalPrivacyControl || navigator.webdriver || location.hostname === "localhost";
}

export function measureVisit(lang: Lang) {
  if (skipped()) return () => {};
  const visit = (current = resume());
  const parts = Array.from(document.querySelectorAll<HTMLElement>("[data-part]"));
  let active = Date.now(), sent = "";

  const send = () => {
    const reached = parts[visit.part]?.dataset.part;
    const now = `${visit.seconds} ${reached} ${visit.played}`;
    if (visit.seconds < FIRST || !reached || now === sent) return;
    sent = now;
    call("log_visit", { p_id: visit.id, p_lang: lang, p_seconds: visit.seconds, p_reached: reached, p_played: visit.played }, true).catch(() => {});
  };
  const touch = () => { active = Date.now(); };
  const tick = () => {
    if (document.hidden || Date.now() - active > IDLE) return;
    visit.seconds++;
    parts.forEach((el, i) => {
      if (i > visit.part && el.getBoundingClientRect().top < window.innerHeight / 2) visit.part = i;
    });
    try {
      sessionStorage.setItem(KEY, JSON.stringify(visit));
    } catch {}
    if (visit.seconds === FIRST || visit.seconds % EVERY === 0) send();
  };
  const leave = () => {
    if (document.hidden) send();
    else touch();
  };

  const timer = setInterval(tick, 1000);
  const signs = ["scroll", "pointerdown", "pointermove", "keydown"];
  signs.forEach((name) => window.addEventListener(name, touch, { passive: true }));
  document.addEventListener("visibilitychange", leave);
  window.addEventListener("pagehide", send);
  return () => {
    clearInterval(timer);
    signs.forEach((name) => window.removeEventListener(name, touch));
    document.removeEventListener("visibilitychange", leave);
    window.removeEventListener("pagehide", send);
  };
}
