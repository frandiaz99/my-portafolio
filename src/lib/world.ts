import * as THREE from "three";
import { makeCar } from "./car";
import { loadCity, type Kit, type Piece } from "./city";

// La cámara es ortográfica y 1 unidad = 1 px: el mundo queda pegado al scroll y la
// ruta se dibuja según dónde estén los carteles (.stop) en la página.
const TILT = THREE.MathUtils.degToRad(50);
const SIN = Math.sin(TILT);
const COS = Math.cos(TILT);
const HITS = 16;

type Sky = { ground: string; sun: string; sunI: number; fill: string; fillI: number; night: number };
const MORNING: Sky = { ground: "#a9bd63", sun: "#fff1cf", sunI: 2.5, fill: "#dcebff", fillI: 1.5, night: 0 };
const STORM: Sky = { ground: "#8a9f66", sun: "#c9d6e6", sunI: 1.1, fill: "#b9c6d6", fillI: 1.6, night: 0.25 };
const SUNSET: Sky = { ground: "#b3a95e", sun: "#ffb884", sunI: 2.1, fill: "#d9b6c8", fillI: 1.2, night: 0.35 };
const NIGHT: Sky = { ground: "#66805a", sun: "#b9ccf5", sunI: 0.9, fill: "#8d9fc4", fillI: 1.15, night: 1 };

/** Azar repetible: el paisaje es el mismo en cada visita. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

export function createWorld(canvas: HTMLCanvasElement, bubble: HTMLElement) {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color();
  const camera = new THREE.OrthographicCamera();
  const fill = new THREE.HemisphereLight("#fff", "#6d7a45", 1);
  const sun = new THREE.DirectionalLight("#fff", 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0008;
  scene.add(fill, sun, sun.target);

  const groundMat = new THREE.MeshLambertMaterial();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), groundMat);
  ground.receiveShadow = true;
  scene.add(ground);

  const model = makeCar();
  scene.add(model.car);
  const beam = new THREE.SpotLight("#ffe7a3", 0, 0, 0.42, 0.7, 0);
  scene.add(beam, beam.target);

  // Nube de tormenta, granizo y salpicaduras (en metros, alrededor del auto).
  const weather = new THREE.Group();
  scene.add(weather);
  const cloud = new THREE.Group();
  const cloudMat = new THREE.MeshLambertMaterial({ color: "#7d8a99" });
  for (const [x, y, z, r] of [[0, 0, 0, 1], [1.05, -0.15, 0.1, 0.75], [-1.05, -0.12, 0, 0.8], [0.5, 0.4, -0.3, 0.75], [-0.5, 0.35, -0.2, 0.7], [1.75, -0.3, 0, 0.45], [-1.75, -0.3, 0, 0.5]]) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), cloudMat);
    puff.position.set(x, y, z);
    cloud.add(puff);
  }
  cloud.position.y = 4.6;
  cloud.scale.setScalar(0.001);
  weather.add(cloud);
  const MAX = 90;
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshLambertMaterial(), MAX);
  drops.frustumCulled = false;
  weather.add(drops);
  type Drop = { p: THREE.Vector3; v: THREE.Vector3; r: number; life: number; water: boolean };
  let bits: Drop[] = [];
  const ice = new THREE.Color("#ffffff");
  const splash = new THREE.Color("#9fd0ff");

  // Modelos de la ciudad: llegan después y entonces se rearma el paisaje.
  let kit: Kit | undefined;
  const cityMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const windowMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: "#ffc766", emissiveIntensity: 0 });
  const lampMat = new THREE.MeshLambertMaterial({ color: "#f4f1e4", emissive: "#ffd98a", emissiveIntensity: 0 });
  const halo = document.createElement("canvas");
  halo.width = halo.height = 64;
  const hc = halo.getContext("2d")!;
  const fade = hc.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, "#fff");
  fade.addColorStop(1, "#fff0");
  hc.fillStyle = fade;
  hc.fillRect(0, 0, 64, 64);
  const glowMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(halo), color: "#ffd27a", transparent: true, opacity: 0, depthWrite: false });

  let land = new THREE.Group();
  scene.add(land);
  const water = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.MeshStandardMaterial({ color: "#3f8fd0", roughness: 0.12, transparent: true, opacity: 0.78 }),
  );
  water.receiveShadow = true;
  scene.add(water);

  let vw = 0, vh = 0, docH = 0, S = 60, roadW = 180;
  let bends: [number, number][] = [];
  let skies: [number, Sky][] = [];
  let hailAt = [0, 0], floodAt = [0, 0], parkAt = 0;
  let pos = NaN, travelled = 0, hits = 0, level = 1, drained = false;
  let raf = 0, last = 0, since = 0, bubbleHalf = 130;

  const Z = (docY: number) => docY / SIN;
  const roadX = (y: number) => {
    if (y <= bends[0][0]) return bends[0][1];
    for (let i = 1; i < bends.length; i++) {
      const [y0, x0] = bends[i - 1];
      const [y1, x1] = bends[i];
      if (y <= y1) return x0 + (x1 - x0) * THREE.MathUtils.smootherstep(y, y0, y1);
    }
    return bends[bends.length - 1][1];
  };
  const slope = (y: number) => ((roadX(y + 2) - roadX(y - 2)) / 4) * SIN;

  /** Cinta que sigue la ruta entre dos alturas de la página. */
  const ribbon = (from: number, to: number, inner: number, outer: number, h: number, shape = (_t: number, _side: number) => 1) => {
    const n = Math.max(2, Math.ceil((to - from) / 10));
    const verts: number[] = [];
    const index: number[] = [];
    for (let i = 0; i <= n; i++) {
      const y = from + ((to - from) * i) / n;
      const m = slope(y);
      const len = Math.hypot(1, m);
      for (const edge of [inner, outer]) {
        const off = edge * shape(i / n, edge);
        verts.push(roadX(y) + off / len, h, Z(y) - (off * m) / len);
      }
      if (i < n) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
    geo.setIndex(index);
    geo.computeVertexNormals();
    return geo;
  };

  const lambert = (color: string) => new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide });

  const build = () => {
    vw = document.documentElement.clientWidth;
    vh = window.innerHeight;
    bubbleHalf = (bubble.firstElementChild as HTMLElement).offsetWidth / 2 + 10;
    docH = document.documentElement.scrollHeight;
    S = vw < 700 ? 38 : Math.min(66, vw / 21);
    roadW = S * 3;
    const wide = vw >= 960;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, wide ? 2 : 1.75));
    renderer.setSize(vw, vh, false);

    const box = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top + window.scrollY, bottom: r.bottom + window.scrollY };
    };
    const signs = Array.from(document.querySelectorAll(".stop"), box);
    const mid = (sel: string) => {
      const b = box(document.querySelector(sel)!);
      return (b.top + b.bottom) / 2;
    };

    // La ruta va por el lado libre de cada cartel y cruza en los espacios entre ellos.
    bends = [];
    signs.forEach((s, i) => {
      if (wide) {
        const x = s.left > vw - s.right ? s.left / 2 : (s.right + vw) / 2;
        const inset = Math.min(170, (s.bottom - s.top) / 2.4);
        bends.push([i ? s.top + inset : -vh, x], [s.bottom - inset, x]);
      } else {
        // En el celular los carteles ocupan el ancho: la ruta pasa por debajo.
        const next = signs[i + 1];
        const x = vw * (i % 2 ? 0.68 : 0.32);
        if (!i) bends.push([-vh, x]);
        bends.push([next ? (s.bottom + next.top) / 2 : docH, x]);
      }
    });

    const agent = box(document.querySelector("#agente")!);
    const trace = mid(".trace");
    hailAt = wide ? [agent.top + 60, trace + 330] : [agent.top - 330, agent.top + 60];
    const sizer = mid(".sizer");
    const pipeTop = box(document.querySelector("#racional")!).top;
    floodAt = wide ? [sizer - 230, sizer + 230] : [pipeTop - 250, pipeTop - 40];
    parkAt = docH - vh * 0.2;
    skies = [
      [0, MORNING], [agent.top - vh * 0.4, MORNING], [agent.top + 200, STORM], [agent.bottom - 200, STORM],
      [pipeTop + 100, MORNING], [mid(".more .stop:last-child"), MORNING],
      [box(document.querySelector("#recorrido")!).top + 100, SUNSET], [box(document.querySelector("#contacto")!).top, NIGHT],
    ];

    scene.remove(land);
    land.traverse((o) => {
      if (o instanceof THREE.Mesh) o.geometry.dispose();
    });
    land = new THREE.Group();
    scene.add(land);
    const put = (geo: THREE.BufferGeometry, mat: THREE.Material, cast = false) => {
      const m = new THREE.Mesh(geo, mat);
      m.receiveShadow = true;
      m.castShadow = cast;
      land.add(m);
      return m;
    };

    // El campo termina en un pueblo y el pueblo en la ciudad, con la catedral al final.
    const townAt = box(document.querySelectorAll(".more .stop")[1]).top;
    const cityAt = box(document.querySelector("#recorrido")!).top - (wide ? 200 : 130);
    const catY = docH - S * 1.4;
    const catRight = vw - roadX(catY) > roadX(catY);
    const catX = wide ? (roadX(catY) + roadW / 2 + vw) / 2 : catRight ? vw - S * 1.9 : S * 1.9;
    const parkSide = roadX(parkAt) > vw / 2 ? -1 : 1;
    const parkX = roadX(parkAt) + parkSide * (roadW / 2 + S * 0.75);
    const taken: { x: number; y: number; r: number }[] = [];
    const rnd = seeded(77);
    const from = -vh, to = docH + vh;

    // Lotes sembrados
    for (let y = from; y < townAt; y += 330) {
      const w = 260 + rnd() * 500, h = 260 + rnd() * 260;
      const lot = put(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), lambert(["#93ad50", "#b9c46a", "#c6bb62", "#86a04d"][Math.floor(rnd() * 4)]));
      lot.position.set(rnd() * vw, 0.5, Z(y + rnd() * 100));
      lot.rotation.y = (rnd() - 0.5) * 0.35;
    }

    const half = roadW / 2;
    put(ribbon(from, cityAt + S * 3, -half - S * 0.35, half + S * 0.35, 0.55), lambert("#c9b78a"));
    if (kit) put(ribbon(cityAt + S * 2.2, to, -half - S * 0.6, half + S * 0.6, 1.2), lambert("#cdc8b8"));
    put(ribbon(from, to, -half, half, 2), lambert("#3d4046"));
    for (const s of [-1, 1]) put(ribbon(from, to, s * (half - S * 0.16) - S * 0.04, s * (half - S * 0.16) + S * 0.04, 3), lambert("#f4f4ee"));
    const dash = S * 0.95;
    const yellow = lambert("#ffc820");
    for (let y = from; y < to; y += dash * 2) put(ribbon(y, y + dash, -S * 0.05, S * 0.05, 3), yellow);

    // Paisaje: lejos de la ruta y fuera de los carteles
    const clear = (x: number, y: number, r: number) => {
      // También mira hacia arriba: las copas tapan lo que tienen detrás.
      for (const yy of [y + r * 0.5, y, y - S, y - S * 2]) {
        if (Math.abs(x - roadX(yy)) / Math.hypot(1, slope(yy)) < half + r * 0.8 + S * 0.3) return false;
      }
      if (Math.abs(x - catX) < S * 2.4 && y > catY - S * 4.5) return false;
      if (y > cityAt - r || taken.some((t) => Math.hypot(x - t.x, (y - t.y) / SIN) < t.r + r)) return false;
      return !signs.some((s) => x > s.left - r && x < s.right + r && y > s.top - 10 && y < s.bottom + r * 2);
    };
    const spots = (every: number, r: number, until = to) => {
      const out: { x: number; y: number; k: number; a: number }[] = [];
      for (let y = from; y < until; y += every) {
        const x = rnd() * (vw + 80) - 40, yy = y + rnd() * every, k = 0.75 + rnd() * 0.6, a = rnd() * 6.28;
        if (clear(x, yy, r)) out.push({ x, y: yy, k, a });
      }
      return out;
    };
    const dummy = new THREE.Object3D();
    const scatter = (geo: THREE.BufferGeometry, color: string, list: ReturnType<typeof spots>) => {
      const mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color, flatShading: true }), list.length);
      list.forEach((p, i) => {
        dummy.position.set(p.x, 0, Z(p.y));
        dummy.rotation.y = p.a;
        dummy.scale.setScalar(S * p.k);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      land.add(mesh);
    };
    type Place = { x: number; y: number; a: number; k: number; tint?: string };
    const placed = new Map<Piece, Place[]>();
    const place = (piece: Piece, p: Place) => {
      placed.set(piece, [...(placed.get(piece) ?? []), p]);
    };
    const pick = <T,>(list: T[]) => list[Math.floor(rnd() * list.length)];
    /** ¿Entra sin pisar la ruta ni taparla con su altura? */
    const offRoad = (x: number, y: number, w: number, d: number, h: number) => {
      for (let yy = y - d * SIN - h * COS; yy <= y + d * SIN; yy += 12) {
        if (Math.abs(x - roadX(yy)) / Math.hypot(1, slope(yy)) < half + w + S * 0.25) return false;
      }
      return true;
    };
    const WALLS = ["#ffffff", "#fff0d2", "#ffe0c4", "#e6eff5", "#fbe7b0", "#f5d6cc"];
    const trees: ReturnType<typeof spots> = [];
    const lamps: ReturnType<typeof spots> = [];
    if (kit) {
      const { houses, blocks, cars, tractor } = kit;

      // Pueblo: casas a los dos lados, mirando a la ruta
      let n = 0;
      for (let step = 0; townAt + step * S * 0.55 < cityAt - S * 1.2; step++) {
        const y = townAt + step * S * 0.55, s = step % 2 ? 1 : -1, m = slope(y), len = Math.hypot(1, m);
        const parked = n % 4 === 3;
        const off = s * (half + S * (parked ? 1.15 : 2.05));
        const x = roadX(y) + off / len, yy = y - ((off * m) / len) * SIN;
        const piece = pick(parked ? cars : houses);
        const k = parked ? 0.8 : 1.75, r = S * (parked ? 0.8 : 1.3);
        if (!offRoad(x, yy, parked ? S * 0.65 : S * 1.1, r, piece.size[1] * k * S)) continue;
        if (signs.some((b) => x > b.left - r && x < b.right + r && yy > b.top - 20 && yy < b.bottom + r * 2.2)) continue;
        if (taken.some((t) => Math.hypot(x - t.x, (yy - t.y) / SIN) < t.r + r)) continue;
        taken.push({ x, y: yy, r });
        n++;
        place(piece, { x, y: yy, k, a: Math.atan(m) + (parked ? (s > 0 ? Math.PI : 0) : (-s * Math.PI) / 2), tint: parked ? undefined : pick(WALLS) });
      }
      spots(800, S * 1.4, townAt).forEach((p) => {
        taken.push({ x: p.x, y: p.y, r: S * 1.4 });
        place(tractor, { ...p, k: 0.95 });
      });

      // Ciudad: manzanas en cuadrícula que la avenida corta en diagonal
      const cell = S * 7.2, side = S * 5.4, z0 = Z(cityAt), z1 = Z(to);
      const streets = put(new THREE.PlaneGeometry(vw + 400, z1 - z0).rotateX(-Math.PI / 2), lambert("#55585e"));
      streets.position.set(vw / 2, 0.6, (z0 + z1) / 2);
      const paving = lambert("#cdc8b8"), lawn = lambert("#8cab58");
      const plaza = { x: catX, half: wide ? S * 4.6 : S * 2.3, top: catY - S * 4.2 };
      const inPlaza = (x: number, y: number, r: number) => Math.abs(x - plaza.x) < plaza.half + r && y > plaza.top - r;
      const flat = (w: number, d: number, x: number, z: number, h: number, mat: THREE.Material, turn = 0) => {
        put(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).rotateY(turn), mat).position.set(x, h, z);
      };
      const x0 = roadX(cityAt) + S * 4.35;
      for (let cx = x0 - Math.ceil((x0 + cell) / cell) * cell; cx < vw + cell; cx += cell) {
        for (let cz = z0 + S * 0.9 + side / 2; cz < z1; cz += cell) {
          flat(side, side, cx, cz, 0.75, paving);
          flat(side * 0.86, side * 0.86, cx, cz, 0.85, lawn);
          for (const row of [-1, 1]) {
            const z = cz + row * S * 1.35, y = z * SIN, a = row > 0 ? 0 : Math.PI;
            const build1 = (piece: Piece, x: number, room: number) => {
              const k = Math.min(2.2, room / 2 / piece.size[0], 1.3 / piece.size[2]);
              const w = piece.size[0] * k * S, d = piece.size[2] * k * S, h = piece.size[1] * k * S;
              if (!offRoad(x, y, w, d, h) || inPlaza(x, y, d)) return false;
              if (Math.abs(x - parkX) < w + S * 0.8 && y > parkAt - S * 2 && y - h * COS < parkAt + S * 2) return false; // deja ver la "E"
              // Lo que queda entero detrás de un cartel no se dibuja.
              if (!signs.some((b) => x - w > b.left && x + w < b.right && y - d - h * COS > b.top && y + d < b.bottom)) place(piece, { x, y, k, a, tint: pick(WALLS) });
              return true;
            };
            const big = blocks.filter((p) => p.size[0] > 0.7), small = blocks.filter((p) => p.size[0] <= 0.7);
            if (rnd() < 0.35 && build1(pick(big), cx, 4.9)) continue;
            for (const col of [-1, 1]) {
              const x = cx + col * S * 1.35;
              if (!build1(pick(rnd() < 0.3 ? houses : small), x, 2.5) && offRoad(x, y, S * 0.8, S * 0.8, S * 2.4) && !inPlaza(x, y, S)) {
                trees.push({ x, y, k: 0.9 + rnd() * 0.3, a: rnd() * 6 });
              }
            }
          }
          // Autos estacionados en las calles que cruzan
          for (const [x, z, a] of [[cx + side / 2 + S * 0.9, cz + (rnd() - 0.5) * S * 3, 0], [cx + (rnd() - 0.5) * S * 3, cz + side / 2 + S * 0.9, Math.PI / 2]]) {
            const y = z * SIN;
            if (rnd() < 0.7 && offRoad(x, y, a ? S * 1.2 : S * 0.6, S, S) && !inPlaza(x, y, S)) place(pick(cars), { x, y, k: 0.8, a: a + (rnd() < 0.5 ? Math.PI : 0) });
          }
        }
      }
      // Plaza con senderos en diagonal, como las de La Plata
      const pTop = Z(plaza.top), pMid = (pTop + z1) / 2;
      flat(plaza.half * 2 + S * 0.7, z1 - pTop + S * 0.7, plaza.x, pMid, 0.9, paving);
      flat(plaza.half * 2, z1 - pTop, plaza.x, pMid, 0.95, lawn);
      const cross = Z(catY) - S * 0.6;
      const path = lambert("#ddd2b6");
      flat(S * 3.4, S * 4.4, plaza.x, cross, 0.97, path);
      for (const turn of [-1, 1]) flat(S * 0.55, plaza.half * 2, plaza.x, cross, 0.96, path, (turn * Math.PI) / 4);

      // Faroles
      n = 0;
      for (let y = townAt; y < to; y += S * 2.6) {
        const m = slope(y), len = Math.hypot(1, m), off = (n++ % 2 ? 1 : -1) * (half + S * 0.42);
        const lamp = { x: roadX(y) + off / len, y: y - ((off * m) / len) * SIN, k: 1, a: 0 };
        if (Math.abs(lamp.y - parkAt) > S * 1.8) lamps.push(lamp); // sin tapar el cartel de estacionar
      }
      placed.forEach((list, piece) => {
        const mesh = new THREE.InstancedMesh(piece.geo, [cityMat, windowMat], list.length);
        const tint = new THREE.Color();
        list.forEach((p, i) => {
          dummy.position.set(p.x, 1.5, Z(p.y));
          dummy.rotation.y = p.a;
          dummy.scale.setScalar(S * p.k);
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
          mesh.setColorAt(i, tint.set(p.tint ?? "#ffffff"));
        });
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        land.add(mesh);
      });
      scatter(new THREE.CylinderGeometry(0.04, 0.06, 2, 6).translate(0, 1, 0), "#7d858c", lamps);
      const instanced = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
        const mesh = new THREE.InstancedMesh(geo, mat, lamps.length);
        lamps.forEach((p, i) => mesh.setMatrixAt(i, dummy.matrix.makeScale(S, S, S).setPosition(p.x, 0, Z(p.y))));
        mesh.frustumCulled = false;
        land.add(mesh);
      };
      instanced(new THREE.SphereGeometry(0.15, 10, 8).translate(0, 2.05, 0), lampMat);
      instanced(new THREE.PlaneGeometry(3.4, 3.4).rotateX(-Math.PI / 2).translate(0, 0.07, 0), glowMat);
    }

    const round = [...spots(wide ? 55 : 45, S * 0.9), ...trees];
    scatter(new THREE.CylinderGeometry(0.1, 0.14, 1, 6).translate(0, 0.5, 0), "#6b4a33", round);
    scatter(new THREE.IcosahedronGeometry(0.85, 1).translate(0, 1.6, 0), "#4f8a3f", round);
    const poplars = spots(120, S * 0.6);
    scatter(new THREE.CylinderGeometry(0.08, 0.1, 0.6, 6).translate(0, 0.3, 0), "#6b4a33", poplars);
    scatter(new THREE.SphereGeometry(0.5, 7, 7).scale(1, 3, 1).translate(0, 1.9, 0), "#3b7346", poplars);
    scatter(new THREE.CylinderGeometry(0.5, 0.5, 0.75, 16).rotateZ(Math.PI / 2).translate(0, 0.5, 0), "#e0c368", spots(300, S * 0.8, townAt));
    scatter(new THREE.IcosahedronGeometry(0.28, 0).translate(0, 0.12, 0), "#7d9a45", spots(28, S * 0.2));

    // Vacas
    const cowBody = lambert("#f3efe6"), cowDark = lambert("#2b2523");
    spots(420, S, townAt).forEach((p) => {
      const cow = new THREE.Group();
      const part = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
        b.position.set(x, y, z);
        b.castShadow = true;
        cow.add(b);
      };
      part(0.5, 0.5, 1.05, 0, 0.72, 0, cowBody);
      part(0.52, 0.32, 0.4, 0, 0.83, -0.15, cowDark);
      part(0.3, 0.32, 0.42, 0, 0.85, 0.7, cowDark);
      for (const x of [-0.17, 0.17]) for (const z of [-0.4, 0.4]) part(0.12, 0.5, 0.12, x, 0.25, z, cowBody);
      cow.position.set(p.x, 0, Z(p.y));
      cow.rotation.y = p.a;
      cow.scale.setScalar(S * 0.95);
      land.add(cow);
    });

    // Alambrado a los costados de la ruta
    const posts: ReturnType<typeof spots> = [];
    for (let y = from; y < townAt; y += S * 1.5) {
      const m = slope(y), len = Math.hypot(1, m);
      for (const s of [-1, 1]) {
        const off = s * (half + S * 0.75);
        posts.push({ x: roadX(y) + off / len, y: y - ((off * m) / len) * SIN, k: 1, a: 0 });
      }
    }
    scatter(new THREE.BoxGeometry(0.09, 0.62, 0.09).translate(0, 0.31, 0), "#f0ece0", posts);

    // Catedral de La Plata, camino al contacto
    const cat = new THREE.Group();
    const brick = new THREE.MeshLambertMaterial({ color: "#cf9a7e", flatShading: true });
    const slab = (geo: THREE.BufferGeometry, x: number, y: number, z: number, m: THREE.Material = brick) => {
      const b = new THREE.Mesh(geo, m);
      b.position.set(x, y, z);
      b.castShadow = true;
      cat.add(b);
    };
    slab(new THREE.BoxGeometry(1.5, 1.7, 3), 0, 0.85, -1.2);
    slab(new THREE.CylinderGeometry(0.02, 1.06, 0.8, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 2), 0, 2.1, -1.2, lambert("#7f8f95"));
    for (const x of [-1.05, 1.05]) {
      slab(new THREE.BoxGeometry(0.75, 2.9, 0.75), x, 1.45, 0.1);
      slab(new THREE.ConeGeometry(0.52, 2, 4).rotateY(Math.PI / 4), x, 3.9, 0.1, lambert("#e4b89e"));
    }
    slab(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 20).rotateX(Math.PI / 2), 0, 1.25, 0.32, lampMat);
    slab(new THREE.BoxGeometry(0.42, 0.75, 0.06), 0, 0.37, 0.32, lambert("#4a2f26"));
    cat.position.set(catX, 0, Z(catY));
    cat.scale.setScalar(S * 0.95);
    land.add(cat);

    // Estacionamiento
    const face = document.createElement("canvas");
    face.width = face.height = 128;
    const c = face.getContext("2d")!;
    c.fillStyle = "#fff"; c.fillRect(0, 0, 128, 128);
    c.fillStyle = "#0b4fc4"; c.beginPath(); c.arc(64, 64, 56, 0, 7); c.fill();
    c.fillStyle = "#fff"; c.font = "900 84px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("E", 64, 69);
    const tex = new THREE.CanvasTexture(face);
    tex.colorSpace = THREE.SRGBColorSpace;
    const park = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2, 8).translate(0, 1, 0), lambert("#aab1b8"));
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.62, 32), new THREE.MeshBasicMaterial({ map: tex }));
    disc.position.set(0, 2.3, 0.08);
    disc.rotation.x = -0.35;
    pole.castShadow = disc.castShadow = true;
    park.add(pole, disc);
    park.position.set(parkX, 0, Z(parkAt + S * 0.6));
    park.scale.setScalar(S);
    land.add(park);

    water.geometry.dispose();
    water.geometry = ribbon(floodAt[0], floodAt[1], -half - S * 0.5, half + S * 0.5, 0, (t, side) => {
      // Charco: puntas redondeadas y borde irregular
      const round = Math.sqrt(Math.max(0, 1 - Math.abs(2 * t - 1) ** 3));
      return round * (1 + 0.07 * Math.sin(t * 17 + side) + 0.05 * Math.sin(t * 31 - side));
    });

    // Cámara, sol y sombras cubren justo lo que se ve.
    camera.left = -vw / 2; camera.right = vw / 2; camera.top = vh / 2; camera.bottom = -vh / 2;
    camera.near = 1; camera.far = 6000;
    camera.updateProjectionMatrix();
    const reach = Math.max(vw / 2, vh / SIN / 2) * 1.25 + S * 4;
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 6000 });
    sun.shadow.camera.updateProjectionMatrix();
    ground.scale.set(vw * 1.2, 1, (vh / SIN) * 1.6);
    model.car.scale.setScalar(S);
    weather.scale.setScalar(S);
    wake();
  };

  /** Altura de la página donde tiene que estar el auto para este scroll. */
  const goalAt = (scroll: number) => {
    const max = Math.max(1, docH - vh);
    const start = vw >= 960 ? 0.46 : 0.87;
    const f = THREE.MathUtils.lerp(start, 0.55, Math.min(1, scroll / vh));
    const end = Math.max(0, 1 - (max - scroll) / vh);
    return scroll + vh * THREE.MathUtils.lerp(f, 0.8, end);
  };

  const a = new THREE.Color(), b = new THREE.Color();
  const mix = (t: number, x: string, y: string, out: THREE.Color) => out.copy(a.set(x)).lerp(b.set(y), t);

  const hit = (x: number, z: number) => {
    hits++;
    model.dent(x, z, 0.07 + Math.random() * 0.06, 0.2 + Math.random() * 0.12);
    if (hits === HITS) bubble.dataset.on = "true";
  };

  const frame = (now: number) => {
    const dt = Math.min((now - last) / 1000, 1 / 20);
    last = now;
    const scroll = Math.min(Math.max(window.scrollY, 0), docH - vh);
    const goal = goalAt(scroll);
    if (Number.isNaN(pos)) pos = still.matches || scroll > 10 ? goal : -S * 4; // entra desde arriba
    const before = pos;
    if (still.matches) pos = goal;
    else {
      const max = Math.max(vh * 1.1, Math.abs(goal - pos) * 3) * dt;
      pos += THREE.MathUtils.clamp((goal - pos) * (1 - Math.exp(-dt * 5)), -max, max);
    }
    const speed = dt ? (pos - before) / dt / S : 0;

    // Auto sobre la ruta
    const m = slope(pos);
    const x = roadX(pos);
    travelled += ((pos - before) / SIN / S) * Math.hypot(1, m);
    const bend = Math.atan(slope(pos + S)) - Math.atan(m);
    const inFlood = !drained && pos > floodAt[0] - S && pos < floodAt[1] + S;
    model.car.position.set(x, 2, Z(pos));
    model.car.rotation.y = Math.atan(m);
    model.shell.rotation.z = THREE.MathUtils.clamp(-bend * speed * 0.03, -0.07, 0.07);
    model.shell.rotation.x = THREE.MathUtils.clamp(speed * 0.002, -0.04, 0.04);
    model.shell.position.y = still.matches ? 0 : Math.sin(travelled * 2.2) * Math.min(0.02, Math.abs(speed) * 0.004);
    model.wheels.forEach((w) => {
      w.spin.rotation.x = travelled / 0.3;
      if (w.front) w.turn.rotation.y = THREE.MathUtils.clamp(bend * 1.6, -0.55, 0.55);
    });

    // Hora del día
    let i = 1;
    while (i < skies.length - 1 && pos > skies[i][0]) i++;
    const [y0, s0] = skies[i - 1];
    const [y1, s1] = skies[i];
    const t = THREE.MathUtils.smoothstep(pos, y0, Math.max(y1, y0 + 1));
    mix(t, s0.ground, s1.ground, groundMat.color);
    mix(t, s0.sun, s1.sun, sun.color);
    mix(t, s0.fill, s1.fill, fill.color);
    sun.intensity = THREE.MathUtils.lerp(s0.sunI, s1.sunI, t);
    fill.intensity = THREE.MathUtils.lerp(s0.fillI, s1.fillI, t);
    const night = THREE.MathUtils.lerp(s0.night, s1.night, t);
    model.setNight(night);
    const lights = Math.max(0, (night - 0.25) / 0.75); // la tormenta no alcanza a encenderlas
    windowMat.emissiveIntensity = lights * 0.95;
    lampMat.emissiveIntensity = lights;
    glowMat.opacity = lights * 0.55;
    const dir = new THREE.Vector3(Math.sin(Math.atan(m)), 0, Math.cos(Math.atan(m)));
    beam.intensity = night * 5;
    beam.position.copy(model.car.position).addScaledVector(dir, S * 1.4).setY(S * 1.1);
    beam.target.position.copy(beam.position).addScaledVector(dir, S * 4).setY(0);

    // Granizo en IA-seguros: la nube sigue al auto hasta dejarlo abollado
    const inStorm = pos > hailAt[0] && pos < hailAt[1];
    if (hits < HITS && (pos > hailAt[1] || (still.matches && inStorm))) {
      while (hits < HITS) hit((Math.random() - 0.5) * 0.9, Math.random() * 2.4 - 1.1);
    }
    if (!inStorm) delete bubble.dataset.on;
    const hailing = inStorm && hits < HITS && !still.matches;
    const size = cloud.scale.x + ((hailing ? 1 : 0.001) - cloud.scale.x) * (1 - Math.exp(-dt * 5));
    cloud.scale.setScalar(size);
    cloud.visible = size > 0.02;
    weather.position.set(x, 2, Z(pos));
    if (hailing && size > 0.6) {
      since += dt;
      while (since > 0.045 && bits.length < MAX) {
        since -= 0.045;
        bits.push({
          p: new THREE.Vector3((Math.random() - 0.5) * 3, 4, (Math.random() - 0.5) * 3.4),
          v: new THREE.Vector3(0, -3, 0), r: 0.05 + Math.random() * 0.06, life: 1.7, water: false,
        });
      }
    }
    if (inFlood && !still.matches && Math.abs(speed) > 0.8 && bits.length < MAX - 4) {
      for (const s of [-1, 1]) {
        bits.push({
          p: new THREE.Vector3(s * 0.8, 0.3, 0.9), v: new THREE.Vector3(s * (1 + Math.random() * 2), 2 + Math.random() * 2, Math.random() * 1.5),
          r: 0.05 + Math.random() * 0.07, life: 0.8, water: true,
        });
      }
    }
    const yaw = model.car.rotation.y, cos = Math.cos(yaw), sin = Math.sin(yaw);
    const mat = new THREE.Matrix4();
    bits = bits.filter((d) => {
      d.v.y -= 12 * dt;
      d.p.addScaledVector(d.v, dt);
      d.life -= dt;
      if (!d.water && d.v.y < 0) {
        const lx = d.p.x * cos - d.p.z * sin, lz = d.p.x * sin + d.p.z * cos;
        const top = model.topAt(lx, lz);
        if (d.p.y < top + d.r && d.p.y > top - 0.5) {
          if (top > 0 && hits < HITS && d.v.y < -4) hit(lx * 0.85, lz * 0.85); // los rebotes no abollan
          d.p.y = top + d.r;
          d.v.set((Math.random() - 0.5) * 2.5, -d.v.y * 0.35, (Math.random() - 0.5) * 2.5);
        }
      }
      return d.life > 0 && d.p.y > -0.2;
    });
    drops.count = bits.length;
    bits.forEach((d, n) => {
      const r = d.r * Math.min(1, d.life * 4);
      drops.setMatrixAt(n, mat.makeScale(r, r, r).setPosition(d.p));
      drops.setColorAt(n, d.water ? splash : ice);
    });
    drops.instanceMatrix.needsUpdate = true;
    if (drops.instanceColor) drops.instanceColor.needsUpdate = true;

    // Agua en la calle, hasta que se usa el calculador
    if (drained) level = still.matches ? 0 : Math.max(0, level - dt / 1.6);
    water.visible = level > 0;
    water.position.y = 3 + S * 0.22 * level;
    water.material.opacity = 0.78 * Math.min(1, level * 2);

    // Cámara pegada al scroll
    const zc = Z(scroll + vh / 2);
    camera.position.set(vw / 2, 3000 * SIN, zc + 3000 * COS);
    camera.lookAt(vw / 2, 0, zc);
    ground.position.set(vw / 2, 0, zc);
    sun.target.position.set(vw / 2, 0, zc);
    sun.position.set(vw / 2 - 1300, 2300, zc + 900);
    (scene.background as THREE.Color).copy(groundMat.color);
    bubble.style.transform = `translate(${THREE.MathUtils.clamp(x, bubbleHalf, vw - bubbleHalf)}px, ${pos - scroll - S * 1.9}px)`;
    renderer.render(scene, camera);

    const busy = Math.abs(goal - pos) > 0.3 || bits.length || hailing || cloud.visible || (drained && level > 0);
    raf = busy ? requestAnimationFrame(frame) : 0;
  };

  const wake = () => {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  const drain = () => {
    drained = true;
    wake();
  };

  let timer = 0;
  let known = "";
  const relayout = () => {
    const size = `${document.documentElement.clientWidth}x${window.innerHeight}x${document.documentElement.scrollHeight}`;
    if (size === known) return;
    known = size;
    clearTimeout(timer);
    timer = window.setTimeout(build, 120);
  };
  known = `${document.documentElement.clientWidth}x${window.innerHeight}x${document.documentElement.scrollHeight}`;
  build();
  let gone = false;
  loadCity().then((k) => {
    if (gone) return;
    kit = k;
    build();
  }).catch((e) => console.warn("No se pudieron cargar los modelos de la ciudad", e));
  const resize = new ResizeObserver(relayout);
  resize.observe(document.body);
  window.addEventListener("resize", relayout);
  window.addEventListener("scroll", wake, { passive: true });
  window.addEventListener("pipe-change", drain);
  return () => {
    gone = true;
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    resize.disconnect();
    window.removeEventListener("resize", relayout);
    window.removeEventListener("scroll", wake);
    window.removeEventListener("pipe-change", drain);
    renderer.dispose();
  };
}
