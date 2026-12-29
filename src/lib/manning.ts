// Port de racional/core/hidraulica.py (vialidad_grafo): caño circular con el
// diámetro como incógnita, llevado al diámetro comercial siguiente.
// phi es el ángulo central (radianes) de la parte seca del caño.

const PHI_QMAX = 1.00507815;

const area = (phi: number) => Math.PI / 4 - (phi - Math.sin(phi)) / 8;
const flow = (d: number, phi: number, s: number, n: number) =>
  ((area(phi) ** (5 / 3) / n) * Math.sqrt(s) * d ** (8 / 3)) / (Math.PI - phi / 2) ** (2 / 3);

/** q en m³/s, pendiente en por mil. */
export function sizePipe(q: number, slopePerMil: number, n = 0.013, step = 0.1) {
  const s = slopePerMil / 1000;
  const exact = (q / flow(1, PHI_QMAX, s, n)) ** (3 / 8);
  const diameter = Math.ceil(exact / step - 1e-9) * step;

  // El caudal baja cuando phi crece de PHI_QMAX a 2π: alcanza con bisecar.
  let lo = PHI_QMAX;
  let hi = 2 * Math.PI;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (flow(diameter, mid, s, n) > q) lo = mid;
    else hi = mid;
  }
  return {
    diameter,
    velocity: q / (area(lo) * diameter ** 2),
    depth: 0.5 * (1 + Math.cos(lo / 2)) * diameter,
  };
}
