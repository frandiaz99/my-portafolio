// Récord de esta persona, en su navegador, y ranking de todos, en Supabase.
import { call, uuid } from "./api";

/** `mine` marca la fila de quien mira y `players` es cuántos jugaron en total. */
export type Entry = { place: number; initials: string; score: number; mine: boolean; players: number };
export type Result = { score: number; lines: number; time: number };
/** Por qué no se guardó: iniciales no permitidas, demasiados envíos juntos u otra falla. */
export type Problem = "blocked" | "busy" | "failed";

function read(key: string) {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return ""; // navegación privada o almacenamiento bloqueado
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}

export const readRecord = () => Number(read("desarme-record")) || 0;
export const saveRecord = (score: number) => write("desarme-record", String(score));
export const readInitials = () => cleanInitials(read("desarme-iniciales"));

/** Distingue a quienes usan las mismas iniciales: un número al azar que queda en este navegador. */
let player = "";
function me() {
  player ||= read("desarme-jugador");
  if (!/^[0-9a-f-]{36}$/.test(player)) write("desarme-jugador", (player = uuid()));
  return player;
}

/** Deja hasta tres letras mayúsculas, sin acentos. */
export const cleanInitials = (text: string) =>
  text.toUpperCase().replace(/[ÁÀÂÄÃ]/g, "A").replace(/[ÉÈÊË]/g, "E").replace(/[ÍÌÎÏ]/g, "I")
    .replace(/[ÓÒÔÖÕ]/g, "O").replace(/[ÚÙÛÜ]/g, "U").replace(/[^A-ZÑ]/g, "").slice(0, 3);

export const topScores = () => call<Entry[]>("top_scores", { p_player: me(), p_initials: readInitials() });

/** Guarda la partida y devuelve el puesto de esa persona, o por qué no se pudo. */
export async function saveScore(initials: string, { score, lines, time }: Result): Promise<number | Problem> {
  write("desarme-iniciales", initials);
  try {
    return await call<number>("save_score", { p_initials: initials, p_score: score, p_lines: lines, p_ms: Math.round(time), p_player: me() });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return message === "blocked" || message === "busy" ? message : "failed";
  }
}
