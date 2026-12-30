// Llamadas a las funciones de la base, en Supabase.
const API = "https://ibdlrcyidleaknxelrgt.supabase.co/rest/v1/rpc/";
// Clave pública: solo permite ver el ranking, mandar un puntaje y avisar de una visita anónima.
const KEY = "sb_publishable_4y9cnMap4kkh6gMnyCC0cQ_kJ7ysA8x";
const TIMEOUT = 8000;

/** `last` es para lo que se manda al irse: el pedido sigue aunque se cierre la página. */
export async function call<T>(name: string, body: object, last = false): Promise<T> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT);
  try {
    const response = await fetch(API + name, {
      method: "POST",
      headers: { apikey: KEY, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: abort.signal,
      keepalive: last,
    });
    const text = await response.text();
    const data = text ? JSON.parse(text) : null;
    if (!response.ok) throw new Error(data?.message);
    return data;
  } finally {
    clearTimeout(timer);
  }
}

/** Un identificador al azar. `crypto.randomUUID` no está en navegadores viejos. */
export function uuid() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64;
  b[8] = (b[8] & 63) | 128;
  const hex = Array.from(b, (n) => n.toString(16).padStart(2, "0")).join("");
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-");
}
