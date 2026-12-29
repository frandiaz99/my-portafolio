import * as THREE from "three";
import { makeCar } from "./car";
import { eyeLine, isWide } from "./line";
import { makeTrain } from "./train";
import { loadCity, type Kit, type Piece } from "./city";

// La cámara es ortográfica y 1 unidad = 1 px: el mundo queda pegado al scroll, y la vía y
// las estaciones se ubican según dónde estén los carteles (.stop) en la página.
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

  const train = makeTrain();
  scene.add(train.group);
  // El auto de la póliza 1002, que espera en el paso a nivel de IA-seguros.
  const model = makeCar();
  scene.add(model.car);
  const barriers = [-1, 1].map((side) => {
    const g = new THREE.Group(), arm = new THREE.Group();
    const white = new THREE.MeshLambertMaterial({ color: "#f7f7f2" }), red = new THREE.MeshLambertMaterial({ color: "#d8232a" });
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.9, 0.2).translate(0, 0.45, 0), white);
    for (let i = 0; i < 6; i++) arm.add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.36).translate(0, 0, 0.18 + i * 0.36), i % 2 ? white : red));
    arm.position.y = 0.8;
    g.add(post, arm);
    g.traverse((o) => { o.castShadow = true; });
    scene.add(g);
    return { g, arm, side };
  });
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
  // Humo de la chimenea
  const PUFFS = 48;
  const smoke = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), new THREE.MeshLambertMaterial({ color: "#ffffff", transparent: true, opacity: 0.82 }), PUFFS);
  smoke.frustumCulled = false;
  scene.add(smoke);
  let puffs: { p: THREE.Vector3; v: THREE.Vector3; life: number; r: number }[] = [];
  let steam = 0;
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

  let vw = 0, vh = 0, docH = 0, S = 60, trackW = 160;
  let bends: [number, number][] = [];
  let skies: [number, Sky][] = [];
  let hailAt = [0, 0], floodAt = [0, 0], crossY = 0, trackEnd = 0;
  let stops: { name: string; y: number; side: number }[] = [];
  // Distancia recorrida sobre la vía a cada altura de la página, para que los vagones sigan las curvas.
  let miles: number[] = [], milesFrom = 0;
  const STEP = 4;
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

  const mileAt = (y: number) => {
    const i = THREE.MathUtils.clamp((y - milesFrom) / STEP, 0, miles.length - 2), n = Math.floor(i);
    return miles[n] + (miles[n + 1] - miles[n]) * (i - n);
  };
  const yAt = (mile: number) => {
    let lo = 0, hi = miles.length - 1;
    while (hi - lo > 1) {
      const half = (lo + hi) >> 1;
      if (miles[half] <= mile) lo = half; else hi = half;
    }
    return milesFrom + (lo + (mile - miles[lo]) / (miles[hi] - miles[lo])) * STEP;
  };

  /** Andén: como ribbon, pero con espesor. */
  const platform = (from: number, to: number, inner: number, outer: number, h: number) => {
    const verts: number[] = [], index: number[] = [], n = Math.max(2, Math.ceil((to - from) / 12));
    for (let i = 0; i <= n; i++) {
      const y = from + ((to - from) * i) / n, m = slope(y), len = Math.hypot(1, m);
      for (const [off, up] of [[inner, 0], [inner, h], [outer, h], [outer, 0]]) verts.push(roadX(y) + off / len, up, Z(y) - (off * m) / len);
      if (i < n) for (let c = 0; c < 3; c++) {
        const q = i * 4 + c;
        index.push(q, q + 4, q + 1, q + 1, q + 4, q + 5);
      }
    }
    for (const q of [0, n * 4]) index.push(q, q + 1, q + 2, q, q + 2, q + 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
    geo.setIndex(index);
    return geo.toNonIndexed();
  };

  const lambert = (color: string) => new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide });

  const build = () => {
    vw = document.documentElement.clientWidth;
    vh = window.innerHeight;
    bubbleHalf = (bubble.firstElementChild as HTMLElement).offsetWidth / 2 + 10;
    docH = document.documentElement.scrollHeight;
    S = vw < 700 ? 38 : Math.min(66, vw / 21);
    trackW = S * 2.6;
    const wide = isWide();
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

    const bar = document.querySelector<HTMLElement>(".line")?.offsetHeight ?? 0;
    const reachY = (train.length / 2) * S * SIN; // medio tren, en px de página
    const terminal = docH - bar - reachY - S * 1.2;
    trackEnd = terminal + reachY + S * 0.65;

    // La vía va por el lado libre de cada cartel y cruza en los espacios entre ellos.
    bends = [];
    signs.forEach((s, i) => {
      if (wide) {
        const x = s.left > vw - s.right ? s.left / 2 : (s.right + vw) / 2;
        const tall = s.bottom - s.top, inset = tall < 600 ? tall / 6 : 150;
        bends.push([i ? s.top + inset : -vh * 2, x], [s.bottom - inset, x]);
      } else {
        // En el celular los carteles ocupan el ancho: la vía pasa por debajo.
        const next = signs[i + 1];
        const x = vw * (i % 2 ? 0.68 : 0.32);
        if (!i) bends.push([-vh * 2, x]);
        bends.push([next ? (s.bottom + next.top) / 2 : terminal - S * 4, x]);
      }
    });
    milesFrom = -vh * 2;
    miles = [0];
    for (let y = milesFrom; y < docH + vh; y += STEP) miles.push(miles[miles.length - 1] + (STEP / SIN) * Math.hypot(1, slope(y + STEP / 2)));

    const agent = box(document.querySelector("#agente")!);
    const trace = mid(".trace");
    const sizer = mid(".sizer");
    const pipeTop = box(document.querySelector("#racional")!).top;
    floodAt = wide ? [sizer - 230, sizer + 230] : [pipeTop - 250, pipeTop - 40];

    // Una parada por cartel: al lado en pantallas anchas, en el espacio previo en el celular.
    const names = Array.from(document.querySelectorAll<HTMLElement>(".stop"), (el) => el.dataset.station ?? "");
    stops = [];
    signs.forEach((s, i) => {
      const end = i === signs.length - 1;
      if (!wide && !i) return;
      const y = end ? terminal : !wide ? (signs[i - 1].bottom + s.top) / 2 : i === 1 ? trace - S * 4.4 : i === 2 ? sizer - S * 1.3 : Math.min((s.top + s.bottom) / 2, s.top + vh * 0.45);
      const right = roadX(y) < vw / 2;
      stops.push({ name: names[i], y, side: (wide || i !== 1) === right ? 1 : -1 });
    });
    const seguros = stops[wide ? 1 : 0].y;
    crossY = wide ? seguros + reachY + S * 1.1 : agent.top - S * 1.9;
    hailAt = [seguros - S * 2, wide ? seguros + vh * 0.65 : agent.top + S * 3];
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
    const catX = wide ? (roadX(catY) + S * 3 + vw) / 2 : catRight ? vw - S * 1.9 : S * 1.9;
    // Zonas que el paisaje deja libres: andenes y paso a nivel.
    const deck = S * (wide ? 6.4 : 4.2) * SIN; // largo del andén en la página
    const keep = stops.map(({ y, side }) => {
      const a = roadX(y), b = a + side * S * 3.7;
      return { x0: Math.min(a, b), x1: Math.max(a, b), y0: y - deck / 2 - S * 1.6, y1: y + deck / 2 + S * 0.4 };
    });
    keep.push({ x0: -99, x1: vw + 99, y0: crossY - S * 1.8, y1: crossY + S });
    const free = (x: number, y: number, w: number, d: number, h: number) =>
      !keep.some((k) => x + w > k.x0 && x - w < k.x1 && y + d > k.y0 && y - d - h * COS < k.y1);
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

    const half = trackW / 2;
    put(ribbon(from, trackEnd, -half, half, 1), lambert("#a39a8b"));
    put(ribbon(from, trackEnd, -half * 0.8, half * 0.8, 1.5), lambert("#8d8478"));
    for (const s of [-1, 1]) {
      put(ribbon(from, trackEnd, s * S * 0.55 - S * 0.06, s * S * 0.55 + S * 0.06, S * 0.1), lambert("#5d5750"));
      put(ribbon(from, trackEnd, s * S * 0.55 - S * 0.035, s * S * 0.55 + S * 0.035, S * 0.14), lambert("#dfe4e8"));
    }

    // Paisaje: lejos de la vía y fuera de los carteles
    const clear = (x: number, y: number, r: number) => {
      // También mira hacia arriba: las copas tapan lo que tienen detrás.
      for (const yy of [y + r * 0.5, y, y - S, y - S * 2]) {
        if (Math.abs(x - roadX(yy)) / Math.hypot(1, slope(yy)) < half + r * 0.8 + S * 0.3) return false;
      }
      if (Math.abs(x - catX) < S * 2.4 && y > catY - S * 4.5) return false;
      if (!free(x, y, r, r * 0.5, r * 2) || y > cityAt - r || taken.some((t) => Math.hypot(x - t.x, (y - t.y) / SIN) < t.r + r)) return false;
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
    // Durmientes
    const ties: { x: number; y: number; a: number }[] = [];
    for (let mile = mileAt(from), end = mileAt(trackEnd); mile < end; mile += S * 0.46) {
      const y = yAt(mile);
      ties.push({ x: roadX(y), y, a: Math.atan(slope(y)) });
    }
    const wood = new THREE.InstancedMesh(new THREE.BoxGeometry(1.75, 0.08, 0.21).translate(0, 0.045, 0), lambert("#6d4f39"), ties.length);
    ties.forEach((p, i) => {
      dummy.position.set(p.x, 0, Z(p.y));
      dummy.rotation.y = p.a;
      dummy.scale.setScalar(S);
      dummy.updateMatrix();
      wood.setMatrixAt(i, dummy.matrix);
    });
    wood.receiveShadow = true;
    wood.frustumCulled = false;
    land.add(wood);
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
    /** ¿Entra sin pisar la vía ni taparla con su altura? */
    const offRoad = (x: number, y: number, w: number, d: number, h: number) => {
      if (!free(x, y, w, d, h)) return false;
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

      // Pueblo: casas a los dos lados, mirando a la vía
      for (let step = 0; townAt + step * S * 0.55 < cityAt - S * 1.2; step++) {
        const y = townAt + step * S * 0.55, s = step % 2 ? 1 : -1, m = slope(y), len = Math.hypot(1, m);
        const off = s * (half + S * 2.05), r = S * 1.3;
        const x = roadX(y) + off / len, yy = y - ((off * m) / len) * SIN;
        const piece = pick(houses);
        if (!offRoad(x, yy, S * 1.1, r, piece.size[1] * 1.75 * S)) continue;
        if (signs.some((b) => x > b.left - r && x < b.right + r && yy > b.top - 20 && yy < b.bottom + r * 2.2)) continue;
        if (taken.some((t) => Math.hypot(x - t.x, (yy - t.y) / SIN) < t.r + r)) continue;
        taken.push({ x, y: yy, r });
        place(piece, { x, y: yy, k: 1.75, a: Math.atan(m) - (s * Math.PI) / 2, tint: pick(WALLS) });
      }
      spots(800, S * 1.4, townAt).forEach((p) => {
        taken.push({ x: p.x, y: p.y, r: S * 1.4 });
        place(tractor, { ...p, k: 0.95 });
      });

      // Ciudad: manzanas en cuadrícula que la vía corta en diagonal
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
      const firstX = x0 - Math.ceil((x0 + cell) / cell) * cell;
      for (let cx = firstX; cx < vw + cell; cx += cell) {
        for (let cz = z0 + S * 0.9 + side / 2; cz < z1; cz += cell) {
          flat(side, side, cx, cz, 0.75, paving);
          flat(side * 0.86, side * 0.86, cx, cz, 0.85, lawn);
          for (const row of [-1, 1]) {
            const z = cz + row * S * 1.35, y = z * SIN, a = row > 0 ? 0 : Math.PI;
            const build1 = (piece: Piece, x: number, room: number) => {
              const k = Math.min(2.2, room / 2 / piece.size[0], 1.3 / piece.size[2]);
              const w = piece.size[0] * k * S, d = piece.size[2] * k * S, h = piece.size[1] * k * S;
              if (!offRoad(x, y, w, d, h) || inPlaza(x, y, d)) return false;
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
          // Paso a nivel donde la calle cruza la vía
          const yc = (cz + side / 2 + S * 0.9) * SIN;
          if (cx === firstX && yc < trackEnd - S && Math.abs(slope(yc)) < 0.35 && free(roadX(yc), yc, S * 0.5, S, 0)) flat(half * 2 * Math.hypot(1, slope(yc)), S * 1.5, roadX(yc), Z(yc), S * 0.1, lambert("#55585e"));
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
      let n = 0;
      for (let y = townAt; y < trackEnd; y += S * 2.6) {
        const m = slope(y), len = Math.hypot(1, m), off = (n++ % 2 ? 1 : -1) * (half + S * 0.35);
        const lamp = { x: roadX(y) + off / len, y: y - ((off * m) / len) * SIN, k: 1, a: 0 };
        if (free(lamp.x, lamp.y, S * 0.1, 0, S)) lamps.push(lamp);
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

    // Postes de telégrafo
    const wires: ReturnType<typeof spots> = [];
    for (let y = from; y < townAt; y += S * 5) {
      const m = slope(y), len = Math.hypot(1, m), off = -(half + S * 0.55);
      const x = roadX(y) + off / len, yy = y - ((off * m) / len) * SIN;
      if (free(x, yy, S * 0.4, 0, S * 2)) wires.push({ x, y: yy, k: 1, a: Math.atan(m) });
    }
    scatter(new THREE.CylinderGeometry(0.06, 0.08, 2.5, 7).translate(0, 1.25, 0), "#7a5b43", wires);
    scatter(new THREE.BoxGeometry(1, 0.09, 0.09).translate(0, 2.2, 0), "#7a5b43", wires);

    // Alambrado a los costados de la vía
    const posts: ReturnType<typeof spots> = [];
    for (let y = from; y < townAt; y += S * 1.5) {
      const m = slope(y), len = Math.hypot(1, m);
      for (const s of [-1, 1]) {
        const off = s * (half + S * 0.75);
        const p = { x: roadX(y) + off / len, y: y - ((off * m) / len) * SIN, k: 1, a: 0 };
        if (free(p.x, p.y, 0, 0, 0)) posts.push(p);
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

    // Estaciones: andén, techo, cartel con el nombre y gente esperando
    const stone = lambert("#d8cdb9"), edge = lambert("#ffc820"), roofing = lambert("#a8412f"), beam3 = lambert("#f3e6c8"), postMat = lambert("#1d3c5e");
    stone.flatShading = true;
    const crowd: { x: number; y: number; k: number; c: string }[] = [];
    stops.forEach(({ name, y, side }) => {
      const top = y - deck / 2, end = y + deck / 2, h = S * 0.36;
      const at = (yy: number, off: number): [number, number] => {
        const m = slope(yy), len = Math.hypot(1, m);
        return [roadX(yy) + (side * off * S) / len, Z(yy) - (side * off * S * m) / len];
      };
      put(platform(top, end, side * S * 1.08, side * S * 2.5, h), stone, true);
      put(ribbon(top, end, side * S * 1.12, side * S * 1.24, h + 1), edge);
      const roof = new THREE.Group();
      const piece = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, up: number, z: number) => {
        const b = new THREE.Mesh(geo, mat);
        b.position.set(x, up, z);
        b.castShadow = b.receiveShadow = true;
        roof.add(b);
        return b;
      };
      const long = wide ? 2.5 : 1.7;
      for (const z of [-long / 2 + 0.2, long / 2 - 0.2]) piece(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 8), postMat, 0, 0.75, z);
      piece(new THREE.BoxGeometry(1.24, 0.1, long), beam3, 0, 1.5, 0);
      for (const x of [-1, 1]) piece(new THREE.BoxGeometry(0.68, 0.07, long + 0.12), roofing, x * 0.31, 1.68, 0).rotation.z = -x * 0.38;
      piece(new THREE.BoxGeometry(0.3, 0.16, 1), beam3, 0, 0.2, 0);
      const mid = y + deck * 0.14, [rx, rz] = at(mid, 1.85);
      roof.position.set(rx, h, rz);
      roof.rotation.y = Math.atan(slope(mid));
      roof.scale.setScalar(S);
      land.add(roof);

      // Cartel: mira siempre de frente para que se lea
      const face = document.createElement("canvas");
      face.width = 512; face.height = 128;
      const c = face.getContext("2d")!;
      c.fillStyle = "#14304f"; c.fillRect(0, 0, 512, 128);
      c.strokeStyle = "#fff"; c.lineWidth = 8; c.strokeRect(12, 12, 488, 104);
      let size = 70;
      const font = getComputedStyle(document.body).fontFamily;
      do c.font = `800 ${size--}px ${font}`; while (c.measureText(name).width > 440);
      c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(name, 256, 70);
      const tex = new THREE.CanvasTexture(face);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      const w = wide ? 2.7 : 2;
      const board = new THREE.Group();
      const plate = new THREE.Mesh(new THREE.BoxGeometry(w, w / 4, 0.08), [postMat, postMat, postMat, postMat, new THREE.MeshBasicMaterial({ map: tex }), postMat]);
      plate.position.set(0, 1.35, 0);
      plate.rotation.x = -0.45;
      plate.castShadow = true;
      board.add(plate);
      for (const x of [-w * 0.38, w * 0.38]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 8), postMat);
        leg.position.set(x, 0.65, -0.08);
        board.add(leg);
      }
      const [bx, bz] = at(top + S * 0.35, 1.05 + w / 2);
      board.position.set(bx, h, bz);
      board.scale.setScalar(S);
      land.add(board);

      for (let i = 0; i < 6; i++) {
        const py = top + deck * (0.2 + rnd() * 0.75), [px, pz] = at(py, 1.35 + (i % 2) * 0.95 * rnd());
        crowd.push({ x: px, y: pz * SIN, k: 0.85 + rnd() * 0.25, c: pick(["#2f6fb0", "#e08a2e", "#3f9a68", "#f2f0ea", "#7a4f9e", "#e0c23c"]) });
      }
    });
    const crowdMesh = (geo: THREE.BufferGeometry, color: (c: string) => string) => {
      const mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial(), crowd.length), tone = new THREE.Color();
      crowd.forEach((p, i) => {
        mesh.setMatrixAt(i, dummy.matrix.makeScale(S * p.k, S * p.k, S * p.k).setPosition(p.x, S * 0.36, Z(p.y)));
        mesh.setColorAt(i, tone.set(color(p.c)));
      });
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      land.add(mesh);
    };
    crowdMesh(new THREE.CapsuleGeometry(0.13, 0.36, 4, 10).translate(0, 0.33, 0), (c) => c);
    crowdMesh(new THREE.SphereGeometry(0.125, 12, 10).translate(0, 0.78, 0), () => "#d9a27c");

    // Final de vía
    const stop = new THREE.Group();
    const buffer = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.34, 0.2), lambert("#d8232a"));
    buffer.position.y = 0.75;
    for (const x of [-0.55, 0.55]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.8, 0.5), lambert("#f7f7f2"));
      leg.position.set(x, 0.4, 0.15);
      stop.add(leg);
    }
    stop.add(buffer);
    stop.traverse((o) => { o.castShadow = true; });
    stop.position.set(roadX(trackEnd), 0, Z(trackEnd));
    stop.scale.setScalar(S);
    land.add(stop);

    // Paso a nivel de IA-seguros
    const crossX = roadX(crossY), carK = S * (wide ? 0.72 : 0.85), away = wide ? -1 : 1;
    const lane = put(new THREE.PlaneGeometry(vw + 200, S * 2).rotateX(-Math.PI / 2), lambert("#55585e"));
    lane.position.set(vw / 2, 0.8, Z(crossY));
    const planks = put(new THREE.PlaneGeometry(trackW, S * 2).rotateX(-Math.PI / 2), lambert("#6a6d73"));
    planks.position.set(crossX, S * 0.1, Z(crossY));
    model.car.position.set(crossX + away * (half + S * 0.45 + carK * 1.7), 2, Z(crossY));
    model.car.rotation.y = (-away * Math.PI) / 2;
    model.car.scale.setScalar(carK);
    weather.position.copy(model.car.position);
    weather.scale.setScalar(carK);
    barriers.forEach(({ g, side }) => {
      g.position.set(crossX + side * (half + S * 0.15), 0, Z(crossY) - S * 1.15);
      g.scale.setScalar(S);
    });

    water.geometry.dispose();
    water.geometry = ribbon(floodAt[0], floodAt[1], -half - S * 0.4, half + S * 0.4, 0, (t, side) => {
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
    train.group.scale.setScalar(1);
    train.wagons.forEach((w) => w.group.scale.setScalar(S));
    wake();
  };

  /** Altura de la página donde tiene que estar el medio del tren para este scroll. */
  const goalAt = (scroll: number) => {
    const max = Math.max(1, docH - vh), last = stops[stops.length - 1].y;
    const f = THREE.MathUtils.lerp(Math.min(stops[0].y / vh, 0.9), eyeLine() / vh, Math.min(1, scroll / vh / (isWide() ? 1 : 0.7)));
    const end = Math.max(0, 1 - (max - scroll) / vh);
    const y = scroll + vh * THREE.MathUtils.lerp(f, (last - max) / vh, end);
    // Cerca de una parada el tren se queda quieto; después recupera la distancia.
    let n = 0;
    stops.forEach((s, i) => { if (Math.abs(y - s.y) < Math.abs(y - stops[n].y)) n = i; });
    const here = stops[n].y, d = y - here, next = stops[n + Math.sign(d)];
    const out = Math.min(vh * 0.42, next ? Math.abs(next.y - here) * 0.48 : vh);
    const hold = out * 0.55, far = Math.abs(d);
    if (far >= out) return y;
    return here + Math.sign(d) * Math.max(0, (far - hold) / (out - hold)) * out;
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
    if (Number.isNaN(pos)) pos = still.matches || scroll > 10 ? goal : -S * 8; // entra desde arriba
    const before = pos;
    if (still.matches) pos = goal;
    else {
      const max = Math.max(vh * 0.9, Math.abs(goal - pos) * 2.5) * dt;
      pos += THREE.MathUtils.clamp((goal - pos) * (1 - Math.exp(-dt * 3.2)), -max, max);
    }
    const speed = dt ? (pos - before) / dt / S : 0;

    // Tren sobre la vía
    const mile = mileAt(pos);
    travelled += (mile - mileAt(before)) / S;
    train.roll(travelled);
    train.wagons.forEach(({ group, length, at }) => {
      const y0 = yAt(mile + (at + length * 0.32) * S), y1 = yAt(mile + (at - length * 0.32) * S);
      const dx = roadX(y0) - roadX(y1), dz = Z(y0) - Z(y1);
      group.position.set((roadX(y0) + roadX(y1)) / 2, S * 0.14, (Z(y0) + Z(y1)) / 2);
      group.rotation.y = Math.atan2(dx, dz);
    });
    const engine = train.wagons[0].group;
    const headY = yAt(mile + (train.length / 2) * S);
    const inFlood = !drained && headY > floodAt[0] && pos < floodAt[1] + S * 4;

    // Humo, solo en marcha
    steam += still.matches ? 0 : Math.min(Math.abs(speed), 14) * dt * 1.5;
    while (steam > 1) {
      steam -= 1;
      if (puffs.length < PUFFS) puffs.push({ p: train.chimney.clone().multiplyScalar(S).applyEuler(engine.rotation).add(engine.position), v: new THREE.Vector3((Math.random() - 0.3) * 0.5, 1.5, (Math.random() - 0.5) * 0.4).multiplyScalar(S), life: 1, r: 0.2 + Math.random() * 0.12 });
    }
    const cloudAt = new THREE.Matrix4();
    puffs = puffs.filter((p) => (p.life -= dt / 1.5) > 0);
    puffs.forEach((p, n) => {
      p.p.addScaledVector(p.v, dt);
      const r = S * p.r * (1 + (1 - p.life) * 1.8) * Math.min(1, p.life * 3);
      smoke.setMatrixAt(n, cloudAt.makeScale(r, r, r).setPosition(p.p));
    });
    smoke.count = puffs.length;
    smoke.instanceMatrix.needsUpdate = true;

    // Barreras: bajan cuando el tren se acerca
    const near = headY > crossY - vh * 0.75 && pos - S * 5 < crossY;
    const lift = barriers[0].arm.rotation.x + ((near ? 0 : -1.35) - barriers[0].arm.rotation.x) * (still.matches ? 1 : 1 - Math.exp(-dt * 4));
    barriers.forEach((b) => (b.arm.rotation.x = lift));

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
    train.setNight(night);
    const lights = Math.max(0, (night - 0.25) / 0.75); // la tormenta no alcanza a encenderlas
    windowMat.emissiveIntensity = lights * 0.95;
    lampMat.emissiveIntensity = lights;
    glowMat.opacity = lights * 0.55;
    const dir = new THREE.Vector3(Math.sin(engine.rotation.y), 0, Math.cos(engine.rotation.y));
    beam.intensity = night * 5;
    beam.position.copy(engine.position).addScaledVector(dir, S * 1.6).setY(S * 1.4);
    beam.target.position.copy(beam.position).addScaledVector(dir, S * 5).setY(0);

    // Granizo en IA-seguros: la nube se queda sobre el auto hasta abollarlo
    const inStorm = pos > hailAt[0] && pos < hailAt[1] && crossY < scroll + vh * 0.86;
    if (hits < HITS && (pos > hailAt[1] || (still.matches && inStorm))) {
      while (hits < HITS) hit((Math.random() - 0.5) * 0.9, Math.random() * 2.4 - 1.1);
    }
    if (!inStorm) delete bubble.dataset.on;
    const hailing = inStorm && hits < HITS && !still.matches;
    const size = cloud.scale.x + ((hailing ? 1 : 0.001) - cloud.scale.x) * (1 - Math.exp(-dt * 5));
    cloud.scale.setScalar(size);
    cloud.visible = size > 0.02;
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
          p: engine.position.clone().addScaledVector(dir, S * 1.5).add(new THREE.Vector3(s * S * 0.8, 0, 0)).sub(weather.position).divideScalar(weather.scale.x), v: new THREE.Vector3(s * (1 + Math.random() * 2), 2 + Math.random() * 2, Math.random() * 1.5),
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
    bubble.style.transform = `translate(${THREE.MathUtils.clamp(model.car.position.x, bubbleHalf, vw - bubbleHalf)}px, ${crossY - scroll - S * 1.45}px)`;
    renderer.render(scene, camera);

    const busy = Math.abs(goal - pos) > 0.3 || bits.length || puffs.length || Math.abs(lift - (near ? 0 : -1.35)) > 0.01 || hailing || cloud.visible || (drained && level > 0);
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
