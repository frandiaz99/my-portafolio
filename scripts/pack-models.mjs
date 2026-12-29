// Junta los modelos de models/ en src/lib/city.bin (npm run models).
// Los colores de la paleta pasan a los vértices, así no hace falta cargar texturas.
// Formato: largo del índice (uint32), índice JSON, y por modelo: posiciones int16 (milésimas),
// colores uint8 y triángulos uint16, con las ventanas que se iluminan de noche al final.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { PNG } from "pngjs";

const TILE = [196, 104, 74]; // techos de teja en lugar del verde original
const root = new URL("../models/", import.meta.url);
const png = (path) => PNG.sync.read(readFileSync(new URL(path, root)));
const sample = (img, u, v) => {
  const x = Math.min(img.width - 1, Math.max(0, Math.floor(u * img.width)));
  const y = Math.min(img.height - 1, Math.max(0, Math.floor(v * img.height)));
  return [...img.data.subarray((y * img.width + x) * 4, (y * img.width + x) * 4 + 3)];
};

function readGlb(path) {
  const file = readFileSync(new URL(path, root));
  const size = file.readUInt32LE(12);
  const json = JSON.parse(file.toString("utf8", 20, 20 + size));
  const bin = file.subarray(28 + size);
  const accessor = (i) => {
    const a = json.accessors[i], view = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type];
    const [bytes, read] = { 5123: [2, "readUInt16LE"], 5125: [4, "readUInt32LE"], 5126: [4, "readFloatLE"] }[a.componentType];
    const start = (view.byteOffset ?? 0) + (a.byteOffset ?? 0), stride = view.byteStride ?? bytes * width;
    return Array.from({ length: a.count }, (_, n) => Array.from({ length: width }, (_, c) => bin[read](start + n * stride + c * bytes)));
  };
  const tris = [];
  const visit = (i, [ox, oy, oz]) => {
    const node = json.nodes[i];
    if (node.matrix || (node.rotation && Math.abs(node.rotation[3]) < 0.999)) throw new Error(`${path}: nodo rotado`);
    const [tx, ty, tz] = node.translation ?? [0, 0, 0], [sx, sy, sz] = node.scale ?? [1, 1, 1];
    if (node.children && (sx !== 1 || sy !== 1 || sz !== 1)) throw new Error(`${path}: nodo escalado con hijos`);
    const at = [ox + tx, oy + ty, oz + tz];
    if (node.mesh !== undefined) for (const p of json.meshes[node.mesh].primitives) {
      const pos = accessor(p.attributes.POSITION), uv = accessor(p.attributes.TEXCOORD_0);
      const order = accessor(p.indices).flat();
      for (let n = 0; n < order.length; n += 3) {
        tris.push(order.slice(n, n + 3).map((v) => ({ p: [pos[v][0] * sx + at[0], pos[v][1] * sy + at[1], pos[v][2] * sz + at[2]], uv: uv[v] })));
      }
    }
    node.children?.forEach((c) => visit(c, at));
  };
  json.scenes[json.scene ?? 0].nodes.forEach((n) => visit(n, [0, 0, 0]));
  return tris;
}

const index = [], chunks = [];
let offset = 0;
const push = (typed) => {
  const raw = Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength);
  const pad = Buffer.alloc((4 - (raw.length % 4)) % 4);
  chunks.push(raw, pad);
  offset += raw.length + pad.length;
};
for (const kind of ["casas", "edificios", "vehiculos"]) {
  const palette = png(`${kind}/colormap.png`);
  const roofs = kind === "casas" ? png(`${kind}/techos.png`) : null;
  for (const file of readdirSync(new URL(`${kind}/`, root)).filter((f) => f.endsWith(".glb")).sort()) {
    const verts = new Map(), pos = [], col = [], body = [], lit = [];
    const floor = [];
    for (const tri of readGlb(`${kind}/${file}`)) {
      const colors = tri.map(({ uv: [u, v] }) => {
        const c = sample(palette, u, v);
        // El pack trae otra paleta que solo cambia paredes y techos: lo verde que cambia es techo.
        const roof = roofs && c[1] > c[0] + 30 && sample(roofs, u, v).some((x, n) => Math.abs(x - c[n]) > 40);
        return roof ? TILE.map((x) => Math.round((x * c[1]) / 200)).map((x) => Math.min(255, x)) : c;
      });
      // Las azoteas casi negras del pack se aclaran para que la ciudad no quede oscura.
      if (kind === "edificios") for (const c of colors) if (Math.max(...c) < 135) [172, 160, 146].forEach((x, n) => { c[n] = Math.round(c[n] * 0.45 + x * 0.55); });
      const [r, , b] = colors[0];
      const glass = kind !== "vehiculos" && b > 150 && b > r + 45;
      // Se enciende cerca de la mitad, por grupos, para que no queden todas iguales.
      const cell = [0, 1, 2].map((c) => Math.round((Math.min(...tri.map((t) => t.p[c])) + Math.max(...tri.map((t) => t.p[c]))) * 20));
      const on = glass && Math.abs(cell[0] * 7 + cell[1] * 13 + cell[2] * 5) % 5 < 3;
      for (let n = 0; n < 3; n++) {
        const q = tri[n].p.map((x) => Math.round(x * 1000));
        floor.push(q[1]);
        const key = [...q, ...colors[n]].join();
        if (!verts.has(key)) {
          verts.set(key, pos.length / 3);
          pos.push(...q);
          col.push(...colors[n]);
        }
        (on ? lit : body).push(verts.get(key));
      }
    }
    // Todos apoyados en el piso y centrados.
    const low = floor.reduce((a, x) => Math.min(a, x), Infinity);
    for (let n = 1; n < pos.length; n += 3) pos[n] -= low;
    const size = [0, 1, 2].map((c) => {
      let max = 0;
      for (let n = c; n < pos.length; n += 3) max = Math.max(max, Math.abs(pos[n]));
      return max / 1000;
    });
    index.push({ name: `${kind}/${file.replace(".glb", "")}`, at: offset, verts: pos.length / 3, body: body.length, lit: lit.length, size });
    push(Int16Array.from(pos));
    push(Uint8Array.from(col));
    push(Uint16Array.from([...body, ...lit]));
    console.log(index.at(-1).name, pos.length / 3, "vértices,", (body.length + lit.length) / 3, "triángulos,", lit.length / 3, "de luz, medidas", size.join(" × "));
  }
}
const head = Buffer.from(JSON.stringify(index));
const padded = Buffer.concat([head, Buffer.alloc((4 - (head.length % 4)) % 4, " ")]);
const length = Buffer.alloc(4);
length.writeUInt32LE(padded.length);
const out = Buffer.concat([length, padded, ...chunks]);
writeFileSync(new URL("../src/lib/city.bin", import.meta.url), out);
console.log(`city.bin: ${Math.round(out.length / 1024)} KB, ${Math.round(gzipSync(out).length / 1024)} KB comprimido`);
