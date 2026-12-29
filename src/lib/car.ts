import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Auto chico y redondeado, modelado en código. Unidades en metros, con el frente hacia +z.

type Shape = (p: THREE.Vector3) => void;

/** Caja redondeada con vértices parejos, para poder abollarla. */
function blob(half: [number, number, number], at: [number, number, number], roundness: number, shape?: Shape, seg = 26) {
  let geo: THREE.BufferGeometry = new THREE.BoxGeometry(2, 2, 2, seg, seg, seg);
  geo.deleteAttribute("uv");
  geo.deleteAttribute("normal");
  geo = mergeVertices(geo);
  const pos = geo.attributes.position;
  const p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    const e = roundness;
    p.multiplyScalar((Math.abs(p.x) ** e + Math.abs(p.y) ** e + Math.abs(p.z) ** e) ** (-1 / e));
    shape?.(p);
    pos.setXYZ(i, p.x * half[0] + at[0], p.y * half[1] + at[1], p.z * half[2] + at[2]);
  }
  geo.computeVertexNormals();
  return geo;
}

const smooth = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b);

export function makeCar() {
  const car = new THREE.Group();
  const shell = new THREE.Group(); // lo que se inclina con la suspensión
  car.add(shell);

  const paint = new THREE.MeshStandardMaterial({ color: "#d8232a", roughness: 0.32, metalness: 0.1 });
  const glass = new THREE.MeshStandardMaterial({ color: "#1d2b36", roughness: 0.12, metalness: 0.3 });
  const chrome = new THREE.MeshStandardMaterial({ color: "#e9edf0", roughness: 0.25, metalness: 0.4 });
  const rubber = new THREE.MeshStandardMaterial({ color: "#17181b", roughness: 0.9 });
  const lamp = new THREE.MeshStandardMaterial({ color: "#fffbe6", emissive: "#ffe9a0", emissiveIntensity: 0.15 });
  const tail = new THREE.MeshStandardMaterial({ color: "#8e0f14", emissive: "#ff2020", emissiveIntensity: 0.1 });

  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D = shell) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // Carrocería: trompa y cola más bajas, y un poco más angosta en las puntas.
  const body = add(
    blob([0.72, 0.34, 1.68], [0, 0.62, 0], 3.6, (p) => {
      if (p.y > 0) p.y *= 1 - 0.32 * smooth(0.45, 1, p.z) - 0.22 * smooth(0.6, 1, -p.z);
      p.x *= 1 - 0.14 * smooth(0.4, 1, Math.abs(p.z));
    }),
    paint,
  );
  const taper: Shape = (p) => {
    const t = (p.y + 1) / 2;
    p.x *= 1 - 0.2 * t;
    p.z *= 1 - 0.27 * t;
  };
  add(blob([0.64, 0.4, 1.0], [0, 1.0, -0.2], 5, taper), glass);
  const roof = add(blob([0.545, 0.075, 0.76], [0, 1.4, -0.2], 3.4), paint);

  const bar = (a: [number, number, number], b: [number, number, number], r: number, mat: THREE.Material) => {
    const from = new THREE.Vector3(...a);
    const to = new THREE.Vector3(...b);
    const mesh = add(new THREE.CapsuleGeometry(r, from.distanceTo(to), 4, 8), mat);
    mesh.position.copy(from).add(to).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize());
    return mesh;
  };
  for (const s of [-1, 1]) {
    bar([0.6 * s, 0.86, 0.72], [0.49 * s, 1.38, 0.47], 0.05, paint);
    bar([0.6 * s, 0.86, -1.1], [0.49 * s, 1.38, -0.86], 0.07, paint);
    bar([0.64 * s, 0.86, -0.12], [0.52 * s, 1.38, -0.16], 0.04, paint);
    // Guardabarros, espejos, manijas y luces.
    for (const z of [1.02, -1.02]) add(blob([0.17, 0.3, 0.5], [0.62 * s, 0.56, z], 2.4, undefined, 10), paint);
    add(blob([0.07, 0.06, 0.05], [0.8 * s, 0.98, 0.5], 2.5, undefined, 6), chrome);
    add(blob([0.02, 0.02, 0.1], [0.73 * s, 0.78, -0.02], 3, undefined, 4), chrome);
    const light = add(new THREE.SphereGeometry(0.135, 20, 14), lamp);
    light.position.set(0.47 * s, 0.68, 1.5);
    light.scale.z = 0.7;
    const rim = add(new THREE.TorusGeometry(0.135, 0.025, 8, 24), chrome);
    rim.position.set(0.47 * s, 0.68, 1.53);
    add(blob([0.07, 0.1, 0.05], [0.5 * s, 0.66, -1.58], 3, undefined, 6), tail);
  }
  bar([-0.5, 0.4, 1.66], [0.5, 0.4, 1.66], 0.055, chrome);
  bar([-0.5, 0.4, -1.68], [0.5, 0.4, -1.68], 0.055, chrome);
  bar([0, 0.88, 0.98], [0, 0.76, 1.46], 0.018, chrome);
  add(blob([0.2, 0.06, 0.02], [0, 0.55, 1.69], 6, undefined, 4), chrome);

  const wheels: { turn: THREE.Group; spin: THREE.Group; front: boolean }[] = [];
  for (const z of [1.02, -1.02]) {
    for (const s of [-1, 1]) {
      const turn = new THREE.Group();
      const spin = new THREE.Group();
      turn.position.set(0.68 * s, 0.3, z);
      turn.add(spin);
      const tyre = add(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 26), rubber, spin);
      tyre.rotation.z = Math.PI / 2;
      const hub = add(new THREE.CylinderGeometry(0.17, 0.17, 0.22, 18), chrome, spin);
      hub.rotation.z = Math.PI / 2;
      add(new THREE.BoxGeometry(0.235, 0.06, 0.24), rubber, spin);
      car.add(turn);
      wheels.push({ turn, spin, front: z > 0 });
    }
  }

  const skins = [
    { geo: body.geometry, floor: 0.7 },
    { geo: roof.geometry, floor: 1.41 }, // sin hundirse por debajo del vidrio
  ];
  /** Hunde la chapa alrededor de un punto (coordenadas del auto). */
  const dent = (x: number, z: number, depth: number, radius: number) => {
    for (const { geo, floor } of skins) {
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const d = Math.hypot(pos.getX(i) - x, pos.getZ(i) - z) / radius;
        if (d < 1 && pos.getY(i) > floor) pos.setY(i, Math.max(floor, pos.getY(i) - depth * (1 - d * d) ** 2));
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    }
  };

  /** Altura de la chapa en un punto, para que rebote el granizo. */
  const topAt = (x: number, z: number) => {
    if (Math.abs(x) < 0.56 && z > -0.95 && z < 0.55) return 1.46;
    if (Math.abs(x) < 0.72 && Math.abs(z) < 1.65) return 0.92;
    return 0;
  };

  const setNight = (n: number) => {
    lamp.emissiveIntensity = 0.15 + n * 1.6;
    tail.emissiveIntensity = 0.1 + n * 1.2;
  };

  return { car, shell, wheels, dent, topAt, setNight };
}
