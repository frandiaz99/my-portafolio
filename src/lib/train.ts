import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Tren a vapor modelado en código. Cada vehículo está centrado en su origen, con el frente
// hacia +z y las ruedas apoyadas en y = 0.

export type Wagon = { group: THREE.Group; length: number; at: number };
const GAP = 0.2;
type V3 = [number, number, number];

export function makeTrain() {
  const std = (color: string, roughness = 0.5, metalness = 0.05) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const red = std("#c9252b", 0.4);
  const cream = std("#f3e6c8", 0.6);
  const iron = std("#2a3037", 0.45, 0.25);
  const dark = std("#17191c", 0.8);
  const brass = std("#e0ac3f", 0.3, 0.45);
  const steel = std("#b9c0c6", 0.35, 0.4);
  const glass = new THREE.MeshStandardMaterial({ color: "#27414f", roughness: 0.2, emissive: "#ffc766", emissiveIntensity: 0 });
  const lamp = new THREE.MeshStandardMaterial({ color: "#fffbe6", emissive: "#ffe9a0", emissiveIntensity: 0.2 });
  const tail = new THREE.MeshStandardMaterial({ color: "#8e0f14", emissive: "#ff2020", emissiveIntensity: 0.1 });

  /** Junta las piezas del mismo material en una sola malla. */
  const kit = () => {
    const parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, at: V3 = [0, 0, 0], turn: V3 = [0, 0, 0]) => {
      let g = geo.index ? geo.toNonIndexed() : geo;
      g.deleteAttribute("uv");
      g = g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...turn)).setPosition(...at));
      parts.set(mat, [...(parts.get(mat) ?? []), g]);
    };
    const box = (w: number, h: number, d: number, mat: THREE.Material, at: V3, r = 0.04, turn?: V3) => add(new RoundedBoxGeometry(w, h, d, 3, r), mat, at, turn);
    const tube = (r0: number, r1: number, h: number, mat: THREE.Material, at: V3, turn?: V3, n = 28) => add(new THREE.CylinderGeometry(r0, r1, h, n), mat, at, turn);
    const done = () => {
      const group = new THREE.Group();
      parts.forEach((list, mat) => {
        const mesh = new THREE.Mesh(mergeGeometries(list), mat);
        mesh.castShadow = mesh.receiveShadow = true;
        group.add(mesh);
      });
      return group;
    };
    return { add, box, tube, done };
  };
  const ALONG: V3 = [Math.PI / 2, 0, 0];
  const ACROSS: V3 = [0, 0, Math.PI / 2];

  // Locomotora
  const wheels: THREE.Group[] = [];
  const loco = () => {
    const k = kit();
    k.box(1.02, 0.16, 3.1, dark, [0, 0.56, 0]);
    k.box(1.42, 0.07, 2.25, red, [0, 0.8, 0.42], 0.03);
    k.tube(0.5, 0.5, 1.75, iron, [0, 1.24, 0.3], ALONG);
    k.tube(0.54, 0.54, 0.46, dark, [0, 1.24, 1.38], ALONG);
    k.tube(0.45, 0.45, 0.05, red, [0, 1.24, 1.63], ALONG);
    k.tube(0.1, 0.1, 0.1, brass, [0, 1.24, 1.67], ALONG);
    for (const z of [-0.3, 0.28, 0.86]) k.tube(0.515, 0.515, 0.055, brass, [0, 1.24, z], ALONG);
    k.tube(0.2, 0.15, 0.5, dark, [0, 1.95, 1.36]);
    k.tube(0.25, 0.22, 0.09, brass, [0, 2.22, 1.36]);
    k.add(new THREE.SphereGeometry(0.24, 20, 14), brass, [0, 1.76, 0.58]);
    k.add(new THREE.SphereGeometry(0.17, 18, 12), red, [0, 1.74, 0.0]);
    k.box(0.3, 0.3, 0.2, iron, [0, 1.86, 1.68], 0.05);
    k.tube(0.13, 0.13, 0.06, lamp, [0, 1.86, 1.8], ALONG);
    // Cabina
    k.box(1.36, 0.62, 0.98, red, [0, 1.12, -1.02]);
    for (const x of [-0.62, 0.62]) for (const z of [-1.44, -0.6]) k.box(0.1, 0.6, 0.1, red, [x, 1.65, z]);
    k.box(1.2, 0.5, 0.05, glass, [0, 1.64, -0.6], 0.02);
    k.box(1.36, 0.06, 0.98, cream, [0, 1.42, -1.02], 0.02);
    k.box(1.62, 0.14, 1.3, cream, [0, 2.0, -1.02], 0.07);
    k.box(0.6, 0.08, 0.5, red, [0, 2.08, -1.02], 0.03);
    // Frente: paragolpes y miriñaque
    k.box(1.4, 0.2, 0.12, red, [0, 0.6, 1.62]);
    for (const x of [-0.45, 0.45]) k.tube(0.12, 0.12, 0.12, steel, [x, 0.6, 1.74], ALONG, 18);
    k.box(1.1, 0.07, 0.42, red, [0, 0.33, 1.72], 0.02, [0.75, 0, 0]);
    for (const x of [-0.62, 0.62]) k.tube(0.2, 0.2, 0.56, iron, [x, 0.56, 1.2], ALONG, 20);
    const group = k.done();
    for (const z of [-0.55, 0.12, 0.79]) {
      const w = kit();
      for (const x of [-0.6, 0.6]) {
        w.tube(0.34, 0.34, 0.1, red, [x, 0, 0], ACROSS);
        w.tube(0.25, 0.25, 0.115, dark, [x, 0, 0], ACROSS);
        w.box(0.13, 0.08, 0.5, red, [x, 0, 0], 0.02);
        w.box(0.13, 0.5, 0.08, red, [x, 0, 0], 0.02);
      }
      const axle = w.done();
      axle.position.set(0, 0.34, z);
      group.add(axle);
      wheels.push(axle);
    }
    return group;
  };
  const rods = new THREE.Group();
  for (const x of [-0.7, 0.7]) {
    const rod = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 1.5), steel);
    rod.position.x = x;
    rods.add(rod);
  }

  const bogie = (k: ReturnType<typeof kit>, z: number) => {
    k.box(1.0, 0.2, 0.75, dark, [0, 0.32, z]);
    for (const x of [-0.52, 0.52]) for (const d of [-0.24, 0.24]) k.tube(0.19, 0.19, 0.08, iron, [x, 0.19, z + d], ACROSS, 18);
  };

  const tender = () => {
    const k = kit();
    bogie(k, 0);
    k.box(1.3, 0.7, 1.2, red, [0, 0.82, 0]);
    k.box(1.34, 0.07, 1.24, cream, [0, 1.17, 0], 0.03);
    const lumps = [[0, 0, 0.3], [0.3, 0.25, 0.24], [-0.3, 0.2, 0.26], [0.25, -0.28, 0.25], [-0.26, -0.26, 0.24], [0.02, 0.36, 0.2], [0, -0.36, 0.2]];
    for (const [x, z, r] of lumps) k.add(new THREE.IcosahedronGeometry(r, 0), dark, [x, 1.2, z]);
    return k.done();
  };

  const coach = (last: boolean) => {
    const k = kit(), L = 3.15;
    bogie(k, 1.0);
    bogie(k, -1.0);
    k.box(1.36, 0.1, L, dark, [0, 0.5, 0]);
    k.box(1.4, 0.62, L - 0.3, red, [0, 0.85, 0]);
    k.box(1.42, 0.07, L - 0.28, cream, [0, 1.14, 0], 0.02);
    k.box(1.36, 0.5, L - 0.34, red, [0, 1.4, 0]);
    for (let i = 0; i < 6; i++) k.box(1.4, 0.34, 0.3, glass, [0, 1.4, (i - 2.5) * 0.45], 0.03);
    k.box(0.42, 0.72, L - 0.26, cream, [0, 1.2, 0], 0.02);
    k.box(0.34, 0.3, L - 0.22, glass, [0, 1.38, 0], 0.02);
    // Techo con linternón, que es lo que más se ve desde arriba
    k.box(1.56, 0.16, L, cream, [0, 1.72, 0], 0.08);
    k.box(0.72, 0.2, L - 0.45, red, [0, 1.84, 0], 0.05);
    k.box(0.84, 0.07, L - 0.35, cream, [0, 1.96, 0], 0.03);
    for (const z of [-0.85, 0, 0.85]) k.tube(0.09, 0.11, 0.12, steel, [0, 2.03, z], undefined, 14);
    k.box(0.3, 0.12, 0.3, dark, [0, 0.55, L / 2 + 0.06]);
    if (last) for (const x of [-0.5, 0.5]) k.tube(0.09, 0.09, 0.08, tail, [x, 1.6, -L / 2 + 0.1], ALONG, 14);
    return k.done();
  };

  const group = new THREE.Group();
  const wagons: Wagon[] = [];
  let front = 0;
  const couple = (g: THREE.Group, length: number) => {
    group.add(g);
    wagons.push({ group: g, length, at: front - length / 2 });
    front -= length + GAP;
  };
  const engine = loco();
  engine.add(rods);
  couple(engine, 3.4);
  couple(tender(), 1.3);
  couple(coach(false), 3.15);
  couple(coach(true), 3.15);
  const length = -front - GAP;
  wagons.forEach((w) => (w.at += length / 2)); // el origen es el medio del tren

  const roll = (distance: number) => {
    const a = distance / 0.34;
    wheels.forEach((w) => (w.rotation.x = a));
    rods.position.set(0, 0.34 - Math.sin(a) * 0.17, 0.12 + Math.cos(a) * 0.17);
  };
  roll(0);
  const setNight = (n: number) => {
    glass.emissiveIntensity = Math.max(0, n - 0.2) * 1.1;
    lamp.emissiveIntensity = 0.2 + n * 1.6;
    tail.emissiveIntensity = 0.1 + n * 1.2;
  };
  return { group, wagons, length, roll, setNight, chimney: new THREE.Vector3(0, 2.35, 1.36) };
}
