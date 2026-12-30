// Récord de esta persona, en su navegador, y ranking de todos, en Supabase.
const API = "https://ibdlrcyidleaknxelrgt.supabase.co/rest/v1/rpc/";
// Clave pública: solo permite leer el top 10 y mandar un puntaje, que la base valida.
const KEY = "sb_publishable_4y9cnMap4kkh6gMnyCC0cQ_kJ7ysA8x";
const TIMEOUT = 8000;

export type Entry = { place: number; initials: string; score: number };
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

/** Deja hasta tres letras mayúsculas, sin acentos. */
export const cleanInitials = (text: string) =>
  text.toUpperCase().replace(/[ÁÀÂÄÃ]/g, "A").replace(/[ÉÈÊË]/g, "E").replace(/[ÍÌÎÏ]/g, "I")
    .replace(/[ÓÒÔÖÕ]/g, "O").replace(/[ÚÙÛÜ]/g, "U").replace(/[^A-ZÑ]/g, "").slice(0, 3);

async function call<T>(name: string, body: object): Promise<T> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT);
  try {
    const response = await fetch(API + name, {
      method: "POST",
      headers: { apikey: KEY, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: abort.signal,
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message);
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export const topScores = () => call<Entry[]>("top_scores", {});

/** Guarda la partida y devuelve el puesto que ocupan esas iniciales, o por qué no se pudo. */
export async function saveScore(initials: string, { score, lines, time }: Result): Promise<number | Problem> {
  write("desarme-iniciales", initials);
  try {
    return await call<number>("save_score", { p_initials: initials, p_score: score, p_lines: lines, p_ms: Math.round(time) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return message === "blocked" || message === "busy" ? message : "failed";
  }
}
