/** USAR LO QUE LLEVA (26-12-2026, Luis: «mejorar cómo los personajes interactúan con los objetos»). Con una escoba, una pala o un bate en la mano, el personaje señalaba o se encogía de hombros con ella: no
 *  había ningún gesto de usarla. `"pose": "use"` con su `prop` hace lo que se hace con cada cosa: barrer, pasar la aspiradora, quitar nieve, batear, dar un palo de golf, soplar hojas, regar, taladrar,
 *  fregar, cepillarse los dientes, teclear, jugar con el mando, cambiar de canal… Cada herramienta tiene su recorrido: por dónde va, hacia dónde apunta y qué mano la coge; los brazos llegan solos y el
 *  cuerpo acompaña. Función pura del tiempo. Los compases están repetidos en engine/foley.py (TOOLS), que pone el sonido en cada golpe. */
import * as THREE from "three";
import { headRoom, reach, shellOf } from "./Clear";
import { armShot, handTo } from "./Gestures";
import { holdBoth, rigOf } from "./Hold2";
import { pinHand } from "./Limbs";
import { dropGeo } from "./FxShapes";
import { noise } from "./Natural";

type V3 = [number, number, number]; type O = THREE.Object3D; type Arm = { sh?: O; el: O };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, sm = (u: number) => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); }, S = Math.sin;
/** Paradas del recorrido: [parte del compás, …valores], con entrada y salida suaves entre una y otra. */
const K = (u: number, ...rows: number[][]): number[] => { let i = 0; while (i < rows.length - 2 && u >= rows[i + 1][0]) i++; const [a, b] = [rows[i], rows[i + 1]], k = sm((u - a[0]) / Math.max(1e-6, b[0] - a[0])); return a.slice(1).map((q, j) => q + (b[j + 1] - q) * k); };
/** `T`: segundos de cada vuelta. `move` → [x, y, z, hacia dónde apunta el eje (x, y, z)]: el sitio de la mano o, si hay `tip`, el de la punta que trabaja; en alturas de hombro desde el suelo, con x a su
 *  derecha en pantalla y z hacia donde mira. `ax`: el eje del objeto (por defecto, su +y). `g`, `g2`: por dónde lo coge cada mano, en las medidas del objeto. `free`: dónde deja la otra mano.
 *  `body` → [doblado, girado, ladeado, rodillas]. */
type Tool = { T: number; move: (u: number, bt: number) => number[]; ax?: V3; tip?: V3; g: V3; g2?: V3; free?: (u: number) => V3; body?: (u: number, bt: number) => number[]; both?: "type" | "play"; mouth?: boolean; drops?: V3 };
const HIP: V3 = [-0.3, 0.5, 0.06];
export const TOOLS: Record<string, Tool> = {
  broom: { T: 0.95, tip: [0, -0.325, 0], g: [0, 0.06, 0], g2: [0, 0.33, 0], move: (u) => { const w = S(u * TAU); return [0.08 + 0.32 * w, 0.03, 0.46 - 0.06 * w * w, -0.34 * w - 0.06, 1, -0.3]; }, body: (u) => { const w = S(u * TAU); return [0.2, 0.22 * w, -0.03 * w, 0.22]; } },
  vacuum: { T: 1.25, ax: [0.2955, 0.955, 0], tip: [-0.109, -0.46, 0], g: [0.1, 0.24, -0.02], free: () => HIP, move: (u) => { const w = S(u * TAU); return [0.24, 0, 0.5 + 0.17 * w, 0.06, 1, -0.4 - 0.14 * w]; }, body: (u) => { const w = S(u * TAU); return [0.13 + 0.1 * w, 0.12, 0, 0.1 + 0.06 * w]; } },
  snow_shovel: { T: 1.7, tip: [0, -0.27, 0], g: [0, -0.02, 0], g2: [0, 0.31, 0], move: (u) => K(u, [0, 0.14, 0.2, 0.66, -0.15, 0.95, -0.2], [0.16, 0.04, -0.02, 0.74, -0.08, 1, -0.2], [0.36, 0.04, -0.05, 0.74, -0.08, 1, -0.22], [0.44, 0.28, 0.2, 0.72, -0.3, 0.9, -0.3], [0.52, 0.56, 0.56, 0.7, -0.62, 0.62, -0.3], [0.6, 0.78, 0.98, 0.58, -0.9, -0.14, -0.2], [0.74, 0.76, 0.93, 0.6, -0.9, -0.1, -0.2], [0.88, 0.46, 0.6, 0.66, -0.6, 0.7, -0.3], [1, 0.14, 0.2, 0.66, -0.15, 0.95, -0.2]),
    body: (u) => K(u, [0, 0.22, 0.1, 0, 0.18], [0.28, 0.46, 0.1, 0, 0.5], [0.45, 0.2, 0.05, 0, 0.28], [0.6, -0.04, 0.5, -0.05, 0], [0.74, -0.04, 0.46, -0.05, 0], [1, 0.22, 0.1, 0, 0.18]) },
  spade: { T: 1.25, tip: [0, -0.31, 0], g: [0, -0.0, 0], g2: [0, 0.36, 0], move: (u) => K(u, [0, 0.14, 0.2, 0.6, 0.1, 1, -0.3], [0.17, 0.02, 0.0, 0.74, -0.02, 1, -0.1], [0.3, 0.02, -0.01, 0.76, -0.05, 0.98, -0.2], [0.42, 0.26, 0.12, 0.72, -0.25, 0.92, -0.3], [0.54, 0.56, 0.5, 0.72, -0.62, 0.62, -0.3], [0.62, 0.8, 0.98, 0.6, -0.9, -0.12, -0.2], [0.76, 0.78, 0.92, 0.62, -0.9, -0.08, -0.2], [0.88, 0.48, 0.5, 0.66, -0.6, 0.7, -0.3], [1, 0.14, 0.2, 0.6, 0.1, 1, -0.3]),   // la de jardín: la hinca, hace palanca y lanza la tierra a un lado, siempre por delante de la barriga (28-12-2026: por encima del hombro, el palo le cruzaba el pecho)
    body: (u) => K(u, [0, 0.16, 0.08, 0, 0.12], [0.17, 0.48, 0.08, 0, 0.46], [0.3, 0.5, 0.06, 0, 0.5], [0.45, 0.24, 0.02, 0, 0.26], [0.62, -0.04, 0.5, -0.05, 0.02], [0.76, -0.02, 0.46, -0.05, 0.02], [1, 0.16, 0.08, 0, 0.12]) },
  baseball_bat: { T: 2, g: [0, 0.06, 0], g2: [0, -0.02, 0], move: (u) => K(u, [0, 0.3, 0.9, 0.14, 0.25, 0.85, -0.45], [0.4, 0.34, 0.97, 0.02, 0.35, 0.7, -0.62], [0.47, 0.3, 0.84, 0.3, 0.95, 0.12, 0.2], [0.52, 0.06, 0.78, 0.48, 0.1, 0.05, 1], [0.58, -0.28, 0.84, 0.32, -0.97, 0.12, 0.15], [0.68, -0.34, 1, 0.1, -0.45, 0.6, -0.65], [0.84, -0.32, 0.98, 0.12, -0.42, 0.6, -0.65], [1, 0.3, 0.9, 0.14, 0.25, 0.85, -0.45]),
    body: (u) => K(u, [0, 0.05, 0.26, 0, 0.12], [0.4, 0.05, 0.5, 0.04, 0.2], [0.52, 0.1, -0.1, 0, 0.12], [0.6, 0.08, -0.55, 0, 0.05], [0.68, 0, -0.68, -0.04, 0.02], [0.84, 0, -0.62, -0.04, 0.02], [1, 0.05, 0.26, 0, 0.12]) },
  golf_club: { T: 2.4, g: [0, 0.02, 0], g2: [0, 0.08, 0], move: (u) => K(u, [0, 0.03, 0.6, 0.38, -0.05, 0.88, -0.46], [0.14, 0.07, 0.6, 0.38, -0.14, 0.88, -0.44], [0.3, 0.32, 0.8, 0.3, -0.98, 0.15, 0.05], [0.42, 0.38, 1.02, 0.1, 0.25, -0.6, 0.76], [0.52, 0.38, 1.02, 0.1, 0.25, -0.6, 0.76], [0.56, 0.3, 0.8, 0.3, -0.98, 0.15, 0.05], [0.6, 0.03, 0.6, 0.4, -0.02, 0.9, -0.42], [0.645, -0.28, 0.8, 0.3, 0.98, 0.15, 0.05], [0.71, -0.38, 1.03, 0.12, -0.25, -0.6, 0.76], [0.87, -0.38, 1.01, 0.12, -0.25, -0.6, 0.76], [1, 0.03, 0.6, 0.38, -0.05, 0.88, -0.46]),
    body: (u) => K(u, [0, 0.22, 0, 0, 0.12], [0.3, 0.18, 0.35, 0.02, 0.1], [0.42, 0.1, 0.58, 0.02, 0.08], [0.52, 0.1, 0.58, 0.02, 0.08], [0.6, 0.22, -0.05, 0, 0.12], [0.71, 0, -0.62, -0.03, 0], [0.87, 0, -0.58, -0.03, 0], [1, 0.22, 0, 0, 0.12]) },
  leaf_blower: { T: 3.2, ax: [1, 0, 0], g: [0, 0.055, 0], free: () => HIP, move: (u, bt) => { const a = 0.75 + 0.6 * S(u * TAU), q = 0.006 * S(bt * 95); return [0.34, 0.72 + q, 0.26, S(a), -0.2 + q, Math.cos(a)]; }, body: (u, bt) => [0.02, 0.28 * S(u * TAU), 0.006 * S(bt * 83), 0.1] },
  drill: { T: 1.2, ax: [1, 0, 0], g: [-0.01, -0.01, 0], free: () => [-0.02, 0.66, 0.42], move: (u, bt) => { const p = sm(u / 0.3) * (1 - sm((u - 0.75) / 0.2)), q = 0.005 * S(bt * 110) * p; return [0.26 + 0.07 * p, 0.88 + q, 0.34 + 0.03 * p, 0.9, 0.02 + q, 0.42]; }, body: (u) => { const p = sm(u / 0.3) * (1 - sm((u - 0.75) / 0.2)); return [0.08 + 0.04 * p, 0.3 + 0.12 * p, -0.03 * p, 0.1]; } },
  dumbbell: { T: 1.35, g: [0, 0, 0.02], free: () => HIP, move: (u) => { const q = 0.5 - 0.5 * Math.cos(u * TAU); return [0.38 - 0.06 * q, 0.44 + 0.56 * q, 0.2 + 0.1 * q + 0.16 * S(Math.PI * q), 0, 1, 0]; }, body: (u) => { const q = 0.5 - 0.5 * Math.cos(u * TAU); return [-0.05 * q, 0.05, 0.035 * q, 0.06]; } },
  watering_can: { T: 2.8, g: [-0.03, 0.125, 0], free: () => HIP, drops: [0.222, 0.14, 0], move: (u) => { const w = S(u * TAU); return [0.3 + 0.05 * w, 0.92 + 0.015 * w, 0.32, 0.6 + 0.05 * w, 0.8, 0]; }, body: (u) => [0.08, 0.14 + 0.06 * S(u * TAU), -0.05, 0.06] },
  sponge: { T: 0.72, g: [0, 0, 0], free: () => HIP, move: (u) => [0.24 + 0.13 * Math.cos(u * TAU), 0.98 + 0.1 * S(u * TAU), 0.56, 0, 1, 0], body: (u) => [0.06, -0.08, 0.03 * Math.cos(u * TAU), 0.05] },
  plunger: { T: 0.8, ax: [0, -1, 0], tip: [0.036, 0.33, 0.012], g: [0, 0.02, 0.012], g2: [-0.01, -0.1, 0.012], move: (u) => [0, 0.1 + 0.13 * (0.5 - 0.5 * Math.cos(u * TAU)), 0.56, 0, 1, -0.16], body: (u) => { const q = 0.5 - 0.5 * Math.cos(u * TAU); return [0.42 - 0.1 * q, 0, 0, 0.4 - 0.12 * q]; } },
  wrench: { T: 1.1, tip: [0, 0.15, 0.014], g: [0, -0.07, 0.014], free: () => [-0.1, 0.72, 0.44], move: (u) => { const r = 0.55 * S(u * TAU); return [0.06, 0.84, 0.48, -Math.cos(r), S(r), 0]; }, body: (u) => [0.12, 0.05 * S(u * TAU), 0, 0.08] },
  tv_remote: { T: 0.8, g: [0, -0.03, 0], move: (u) => { const k = Math.exp(-u * 7); return [0.32, 0.86 + 0.02 * k, 0.44 + 0.08 * k, 0.12, 0.62 - 0.2 * k, 0.78]; }, body: (u) => [0.03 * Math.exp(-u * 7), -0.06, 0, 0.03] },
  hand_fan: { T: 0.36, g: [0, -0.03, 0], move: (u) => { const w = S(u * TAU); return [0.3, 0.9, 0.36, -0.3 + 0.42 * w, 1, -0.1]; }, body: () => [-0.06, 0, 0.03, 0.03] },
  fishing_rod: { T: 2.4, g: [0, 0, 0], free: (u) => [0.06 + 0.05 * Math.cos(u * TAU * 4), 0.66 + 0.05 * S(u * TAU * 4), 0.42], move: (u) => { const k = K(u, [0, 0], [0.12, 1], [0.3, 0.55], [0.42, 1], [0.7, 0.15], [1, 0])[0]; return [0.28, 0.66 + 0.1 * k, 0.36 - 0.06 * k, -0.18 * k, 1, 0.3 - 0.5 * k]; }, body: (u) => { const k = K(u, [0, 0], [0.12, 1], [0.3, 0.55], [0.42, 1], [0.7, 0.15], [1, 0])[0]; return [0.1 - 0.24 * k, 0.06, 0, 0.12 + 0.12 * k]; } },
  umbrella: { T: 3, g: [0, -0.04, 0], move: (u) => [0.38, 0.72 + 0.01 * S(u * TAU), 0.24, -0.06 + 0.03 * S(u * TAU), 1, -0.03], body: () => [0.03, 0, 0, 0.03] },
  toothbrush: { T: 0.26, mouth: true, g: [0, -0.05, 0], free: () => HIP, move: (u) => [0.045 * S(u * TAU), 0, 0, -0.95, 0.16, 0.12], body: (_u, bt) => [0.02, 0.05 * noise(bt * 0.9, 4), 0.02 * S(bt * 9), 0.03] },
  laptop: { T: 0.5, both: "type", g: [0, 0, 0], move: () => [], body: () => [0.06, 0, 0, 0.04] },
  controller: { T: 1.6, both: "play", g: [0, 0, 0], move: () => [], body: (u, bt) => [0.1 + 0.03 * S(bt * 9), 0.16 * S(u * TAU), -0.1 * S(u * TAU), 0.14 + 0.05 * S(bt * 11)] },
};
/** Las que llegan al suelo o necesitan sitio: siempre de cuerpo entero. */
export const LOW_TOOLS = new Set(["broom", "vacuum", "snow_shovel", "spade", "plunger", "golf_club", "leaf_blower", "watering_can", "fishing_rod", "baseball_bat"]);
/** `use` con algo que ya tiene su propio gesto, o que no es una herramienta. */
const OWN: Record<string, string> = { hammer: "hammer", salt: "sprinkle", magnifier: "inspect", notepad: "write", three_sweater: "inspect" };
export const useAs = (pose: string, prop?: string): string => (pose !== "use" || (prop && TOOLS[prop]) ? pose : !prop ? "work" : OWN[prop] ?? (prop.startsWith("phone") || prop === "smartphone" ? "phone" : "talk"));
/** Cómo acompaña el cuerpo: [doblado, girado, ladeado, rodillas]. */
export const toolBody = (name: string | undefined, bt: number): number[] => { const q = name ? TOOLS[name] : undefined, b = Math.max(0, bt); return q?.body?.((b / q.T) % 1, b) ?? [0, 0, 0, 0]; };
const DROPS = new WeakMap<O, THREE.Mesh[]>();
/** Las gotas de la regadera: salen de la alcachofa y caen hasta el suelo, una detrás de otra. */
function drip(root: O, from: THREE.Vector3, floor: number, bt: number, on: boolean) {
  let D = DROPS.get(root); if (!D) { if (!on) return; const m = new THREE.MeshToonMaterial({ color: 0x8fd4fa }); D = [...Array(12)].map(() => { const d = new THREE.Mesh(dropGeo(), m); d.userData.air = true; d.castShadow = false; root.add(d); return d; }); DROPS.set(root, D); }
  const s = root.getWorldScale(V()).x; D.forEach((d, i) => { const f = (bt * 1.7 + i / 12) % 1, v = 0.75 * f, y = from.y - 0.12 * v - 3.2 * v * v; d.visible = on && bt * 1.7 + i / 12 >= 1 && y > floor + 0.02; if (!d.visible) return; const x = ((i * 7) % 5) / 5 - 0.4;
    d.position.copy(root.worldToLocal(V(from.x + (0.1 + 0.1 * x) * v, y, from.z + 0.12 * x * v))); d.scale.setScalar((0.075 + 0.02 * x) / s); });
}
export const dripOff = (root: O) => drip(root, V(), 0, 0, false);
/** EL PALO Y LOS BRAZOS, POR DELANTE DEL CUERPO (28-12-2026, Luis: «al cavar los brazos le atraviesan»). `clearArms` pasa antes de coger la herramienta y aquí las manos volvían a meterse. Se mira por dónde va el palo y por
 *  dónde van los antebrazos, y si algo cae dentro de la ropa sale la herramienta entera, con las dos manos en ella. */
function outside(W: THREE.Vector3, ends: THREE.Vector3[], grips: THREE.Vector3[], arms: Arm[], root: O, torso: O, on: number) {
  const sh = shellOf(root, torso, arms as never), p = V(), push = V(), nm = new THREE.Matrix3(), skull = headRoom(root), D = V(); torso.updateWorldMatrix(true, false); nm.setFromMatrix4(torso.matrixWorld);
  for (let n = 0; n < 6; n++) { let worst = 0; const see = (q: THREE.Vector3, rad: number) => { const R = reach(sh, q.x, q.y, q.z); if (R < 0.03) return; const z = Math.max(q.z, 0.12), l = Math.hypot(q.x, z), d = R + rad - (q.z < 0 ? -1 : 1) * Math.hypot(q.x, q.z); if (d > worst) { worst = d; push.set(q.x / l, 0, z / l); } }, face = (q: THREE.Vector3, rad: number) => { const d = skull?.(q, rad, D) ?? 0; if (d > worst) { worst = d; push.set(0.4 * D.x, 0, Math.max(0.6, D.z)).normalize(); } };   // …y por delante de la cara: el mango del pico y de la pala acababa dentro de la barba
    for (let e = 0; e < 2; e++) for (let i = 0; i <= 6; i++) { see(torso.worldToLocal(p.lerpVectors(ends[e], ends[e + 1], i / 6).add(W)), 0.075); face(p, 0.06); }
    arms.forEach((A, i) => { handTo(A as never, torso.worldToLocal(W.clone().add(grips[i])), i ? -1 : 1, on, V(1, -0.2, 0.3)); const a = armShot(A as never); [0.35, 0.6, 0.85].forEach((f) => see(p.lerpVectors(a.elbow, a.hand, f), 0.062)); });
    if (worst < 0.006) break; W.add(push.multiplyScalar(Math.min(0.12, worst + 0.004)).applyMatrix3(nm)); }
  // y que las manos lleguen: si el mango queda más lejos que el brazo, la herramienta vuelve hasta la mano (nunca suelta en el aire)
  for (let n = 0; n < 5; n++) { let far = 0; push.set(0, 0, 0); arms.forEach((A, i) => { const want = torso.worldToLocal(W.clone().add(grips[i])); handTo(A as never, want, i ? -1 : 1, on, V(1, -0.2, 0.3)); const d = armShot(A as never).hand.clone().sub(want); far = Math.max(far, d.length()); push.addScaledVector(d, d.length()); }); root.userData.toolGap = far; if (far < 0.05 || on < 1) break; W.add(push.multiplyScalar(0.9 / Math.max(far, 0.01)).applyMatrix3(nm)); }
}
/** Coloca la herramienta en su recorrido y lleva las manos a ella. `H`: altura del hombro en reposo (m). */
export function useTool(o: O, arms: [Arm, Arm], head: O, root: O, t: number, bt: number, H: number): void {
  const q = TOOLS[String(o.userData.propName)], [LA, RA] = arms, torso = RA.sh?.parent; if (!q || !torso || !LA.sh || !RA.sh) return; const b = Math.max(0, bt), u = (b / q.T) % 1, on = sm(b / 0.22);
  if (q.both) {   // cogido con las dos manos: tecleando, o jugando con el mando
    holdBoth(o, [LA, RA] as never, head, q.both === "play" ? [0.2, 0, 0] : [0, 0, 0], t, 0, q.both === "play" ? 0.26 * S(u * TAU) + 0.03 * S(b * 23) : 0);
    if (q.both === "type") {   // la derecha teclea a saltitos y la otra lo sujeta por debajo
      const c = o.getWorldPosition(V()), w = o.getWorldQuaternion(new THREE.Quaternion()), s = o.getWorldScale(V()).x, tap = Math.max(0, S(b * TAU * 3.6)); handTo(RA, torso.worldToLocal(c.clone().add(V(0.05 + 0.05 * S(b * 5.3), 0.05 + 0.04 * tap, 0.05).multiplyScalar(s).applyQuaternion(w))), 1, on, V(0.9, -0.5, -0.3));
      const h = rigOf(RA); if (h) pinHand(h, { to: "claw", palm: [0, -1, 0] }); o.parent!.updateWorldMatrix(true, false); o.position.copy(o.parent!.worldToLocal(c)); o.quaternion.copy(o.parent!.getWorldQuaternion(new THREE.Quaternion()).invert()).multiply(w); }
    return;
  }
  torso.updateWorldMatrix(true, false); const f = V(0, 0, 1).transformDirection(torso.parent!.matrixWorld).setY(0).normalize(), rt = V(f.z, 0, -f.x), P0 = root.getWorldPosition(V()), s = o.getWorldScale(V()).x, m = q.move(u, b);
  const spot = (p: V3) => P0.clone().addScaledVector(rt, p[0] * H).addScaledVector(f, p[2] * H).setY(P0.y + p[1] * H), turned = (x: number, y: number, z: number) => V().addScaledVector(rt, x).addScaledVector(f, z).setY(y).normalize();
  let at: THREE.Vector3, D: THREE.Vector3; if (q.mouth) { head.updateWorldMatrix(true, false); at = head.localToWorld(V(0.03 + m[0], 0.1, 0.39)); D = V(m[3], m[4], m[5]).transformDirection(head.matrixWorld); } else { at = spot([m[0], m[1], m[2]]); D = turned(m[3], m[4], m[5]); }
  // el eje del objeto, hacia donde apunta; su cara, hacia donde mira él
  const ax = V(...(q.ax ?? [0, 1, 0])).normalize(), lz = V(0, 0, 1).addScaledVector(ax, -ax.z).normalize(), up = q.ax && Math.abs(ax.x) > 0.9 ? V(0, 1, 0) : null, wz = up ? V().crossVectors(D, up).normalize() : f.clone().addScaledVector(D, -f.dot(D)); if (wz.lengthSq() < 1e-4) wz.set(0, 1, 0).addScaledVector(D, -D.y); wz.normalize();
  const M = (x: THREE.Vector3, z: THREE.Vector3) => new THREE.Matrix4().makeBasis(x, V().crossVectors(z, x), z), Q = new THREE.Quaternion().setFromRotationMatrix(M(D, wz).multiply(M(ax, lz).transpose())), loc = (p: V3) => V(...p).multiplyScalar(s).applyQuaternion(Q);
  const tip: V3 = q.mouth ? [0, 0.17, 0.02] : q.tip ?? q.g, W = at.clone().sub(loc(tip));
  if (q.g2) outside(W, [tip, q.g, q.g2].map(loc), [loc(q.g), loc(q.g2)], [RA, LA], root, torso, on); const hand = W.clone().add(loc(q.g));
  { const pole = q.g2 ? V(1, -0.2, 0.3) : V(0.9, -0.7, -0.25); handTo(RA, torso.worldToLocal(hand.clone()), 1, on, pole); if (q.g2) handTo(LA, torso.worldToLocal(W.clone().add(loc(q.g2))), -1, on, pole); else if (q.free) handTo(LA, torso.worldToLocal(spot(q.free(u))), -1, on, V(1, 0.1, -0.4)); }
  for (const A of q.g2 ? [RA, LA] : [RA]) { const h = rigOf(A); if (h && on > 0.5) pinHand(h, { to: "fist", palm: [f.x * 0.4, -0.2, f.z * 0.4] }); }
  o.parent!.updateWorldMatrix(true, false); o.position.copy(o.parent!.worldToLocal(W.clone())); o.quaternion.copy(o.parent!.getWorldQuaternion(new THREE.Quaternion()).invert()).multiply(Q);
  if (q.g2) root.userData.joined = o;   // cogida con las dos manos: si una se aparta del cuerpo, van las dos y la herramienta (Clear.ts)
  if (q.drops) drip(root, W.clone().add(loc(q.drops)), P0.y, b, true);
}
