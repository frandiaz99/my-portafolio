// Récord de esta persona, guardado en su navegador.
const KEY = "desarme-record";

export function readRecord() {
  try {
    return Number(localStorage.getItem(KEY)) || 0;
  } catch {
    return 0; // navegación privada o almacenamiento bloqueado
  }
}

export function saveRecord(score: number) {
  try {
    localStorage.setItem(KEY, String(score));
  } catch {}
}
