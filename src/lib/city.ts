import * as THREE from "three";

// Lee city.bin, que arma scripts/pack-models.mjs con los modelos de models/.
export type Piece = { geo: THREE.BufferGeometry; size: [number, number, number] };
export type Kit = { houses: Piece[]; blocks: Piece[]; cars: Piece[]; tractor: Piece };
type Entry = { name: string; at: number; verts: number; body: number; lit: number; size: [number, number, number] };

export async function loadCity(): Promise<Kit> {
  const res = await fetch(new URL("./city.bin", import.meta.url));
  if (!res.ok) throw new Error(`city.bin: ${res.status}`);
  const data = await res.arrayBuffer();
  const length = new DataView(data).getUint32(0, true);
  const index: Entry[] = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, length)));
  const align = (n: number) => Math.ceil(n / 4) * 4;
  const color = new THREE.Color();
  const pieces = new Map(index.map((e) => {
    let at = 4 + length + e.at;
    const pos = Float32Array.from(new Int16Array(data, at, e.verts * 3), (x) => x / 1000);
    at += align(e.verts * 6);
    const rgb = new Uint8Array(data, at, e.verts * 3);
    const col = new Float32Array(e.verts * 3);
    for (let i = 0; i < col.length; i += 3) {
      color.setRGB(rgb[i] / 255, rgb[i + 1] / 255, rgb[i + 2] / 255, THREE.SRGBColorSpace).toArray(col, i);
    }
    at += align(e.verts * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    geo.setIndex(new THREE.BufferAttribute(new Uint16Array(data, at, e.body + e.lit), 1));
    geo.addGroup(0, e.body, 0);
    if (e.lit) geo.addGroup(e.body, e.lit, 1); // ventanas que se encienden de noche
    return [e.name, { geo, size: e.size }] as const;
  }));
  const kind = (k: string) => Array.from(pieces).filter(([name]) => name.startsWith(k)).map(([, p]) => p);
  const tractor = pieces.get("vehiculos/tractor")!;
  return { houses: kind("casas/"), blocks: kind("edificios/"), cars: kind("vehiculos/").filter((p) => p !== tractor), tractor };
}
