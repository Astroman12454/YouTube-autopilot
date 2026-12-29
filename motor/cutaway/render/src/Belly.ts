/** TRIPA QUE SE HINCHA (25-12-2026, vídeo del picante: «You drink the fish tank. You drink the fire truck. There used to be a lake.»). Se bebía un lago
 *  y seguía igual de delgado. `"belly": [0.2, 0.9]` en la mascota: de cuánto a cuánto durante el plano (0 = la suya, 1 = barril, 2 = no se ve los pies),
 *  a tragos, con gelatina; `"belly": 1.4` se queda así. Es del mismo color que la ropa, así que se funde con ella en una sola silueta, y las manos
 *  libres descansan encima. Todo es función pura del tiempo. */
import * as THREE from "three";
import { handTo } from "./Gestures";
import { HANDS as LIMBS, pinHand } from "./Limbs";

export type BellySpec = number | [number, number] | [number, number, number];
type Rig = { m: THREE.Mesh; arms: { sh: THREE.Object3D; el: THREE.Object3D; sd: number }[] };
const RIGS = new WeakMap<THREE.Object3D, Rig | null>();
const GULP = 0.34;   // s entre trago y trago
/** Cuánta tripa hay a los `bt` segundos del plano: sube a tragos (cada uno se pasa un poco y vuelve) y baja de golpe, desinflándose. */
export function bellyAt(b: BellySpec | undefined, bt: number): number {
  if (b === undefined) return 0; if (typeof b === "number") return b; const [a, c] = b, T = b[2] ?? 1.2, u = Math.min(1, Math.max(0, (bt - 0.12) / T));
  if (c < a) return a + (c - a) * (1 - Math.pow(1 - u, 2.2));
  const n = Math.max(1, Math.round(T / GULP)), i = Math.min(n, Math.floor(u * n)), f = i >= n ? 1 : u * n - i, step = 1 - Math.exp(-f * 5) * Math.cos(f * 7); return a + ((c - a) * Math.min(n, i + (i >= n ? 0 : step))) / n;
}
/** Medidas de la bola (medidas del tronco): radio, alto del centro y cuánto sale. */
export const bellyBall = (k: number) => ({ r: 0.2 + 0.235 * k, y: 0.2 - 0.1 * Math.max(0, k - 1), z: 0.05 + 0.12 * k });
const BUSY = new Set(["drink", "eat", "think", "phone", "facepalm", "look", "salute"]);   // la derecha está ocupada en la cara
function rigOf(root: THREE.Object3D): Rig | null {
  if (RIGS.has(root)) return RIGS.get(root)!; let head: THREE.Object3D | null = null; root.traverse((o) => { if (!head && o.userData.head) head = o; }); const torso = (head as THREE.Object3D | null)?.parent; if (!torso) { RIGS.set(root, null); return null; }
  let big: THREE.Mesh | null = null, vol = 0; torso.children.forEach((o) => { const m = o as THREE.Mesh; if (!m.isMesh || Array.isArray(m.material)) return; m.geometry.computeBoundingBox(); const s = m.geometry.boundingBox!.getSize(new THREE.Vector3()).multiply(m.scale), v = s.x * s.y * s.z; if (v > vol) { vol = v; big = m; } });
  if (!big) { RIGS.set(root, null); return null; }
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 44, 30), (big as THREE.Mesh).material); m.castShadow = true; m.receiveShadow = true; m.visible = false; torso.add(m);
  // el bolsillo, estirado sobre la bola: sin él se leía una pelota pegada, no una tripa
  const own = (big as THREE.Mesh).material as THREE.MeshToonMaterial, pc = own.clone(); pc.color = own.color.clone().multiplyScalar(0.8); const pk = new THREE.Mesh(new THREE.SphereGeometry(1.012, 26, 10, Math.PI / 2 - 0.44, 0.88, 1.62, 0.5), pc); pk.receiveShadow = true; m.add(pk);
  const arms: Rig["arms"] = []; torso.children.forEach((sh) => { if (!sh.userData.armSide) return; let el: THREE.Object3D | null = null; sh.traverse((o) => { if (!el && o !== sh && o.children.some((c) => c.userData.handRig)) el = o; }); if (el) arms.push({ sh, el, sd: sh.userData.armSide as number }); });
  const rig = { m, arms }; RIGS.set(root, rig); return rig;
}
/** DORMIDO EN EL SILLÓN (28-12-2026): las manos, cruzadas encima de la tripa, suben y bajan con el ronquido. */
/** ENFADADO Y DORMIDO (28-12-2026, visto en el padre: le faltaba una mano). Al cruzar los brazos la mano de abajo se encoge porque queda tapada (Gestures.foldArms); si luego los brazos descansan en la barriga, vuelve a su tamaño. Va antes de `cartoonPass`. */
export function bothHands(root: THREE.Object3D) { root.traverse((o) => { const p = o.userData.pin as { to: string; big?: number } | undefined; if (o.userData.handRig && p && (p.big ?? 1) < 0.6) o.userData.pin = { ...p, to: "flat", big: 0.94 }; }); }
/** LA MANO PUESTA EN UN SITIO (29-12-2026: la pata pegada al plato caliente, el timbre, el botón): lleva la palma a `at` (coordenadas del sitio, en metros) por encima del gesto que tenga. `sd`: 1 la derecha de la pantalla, −1 la izquierda. */
export function pawPass(root: THREE.Object3D, at: number[], bt = 9) { const rig = rigOf(root), sd = at[3] ?? 1, A = rig?.arms.find((a) => a.sd === sd); if (!A?.sh?.parent) return; const k = Math.min(1, Math.max(0, bt) / 0.2), T = A.sh.parent; T.updateWorldMatrix(true, false); handTo(A, T.worldToLocal(new THREE.Vector3(at[0], at[1], at[2])), sd, k, new THREE.Vector3(1, -0.2, -0.5), 1, 1.6); A.el.traverse((h) => { if (h.userData.handRig && LIMBS.has(h)) pinHand(h, { to: "flat", palm: [0, -1, 0.05], big: 0.98 }); }); A.el.userData.held = k > 0.5;   /* y ahí se queda: ni los brazos por fuera del cuerpo ni la mesa (Clear.ts) la mueven */ }
export function restArms(root: THREE.Object3D, t: number, k = 0) { const rig = rigOf(root); if (!rig) return; const br = 0.016 * Math.sin(t * 1.9), b = k > 0.03 ? bellyBall(k) : { r: 0.24, y: 0.16, z: 0.06 }; rig.arms.forEach((A) => handTo(A, new THREE.Vector3(A.sd * 0.085, b.y + 0.02 + (A.sd > 0 ? 0.03 : 0) + br, b.z + b.r * 0.98 + (A.sd > 0 ? 0.045 : 0)), A.sd, 1, new THREE.Vector3(1, -0.35, -0.1))); }
export function bellyPass(root: THREE.Object3D, b: BellySpec | undefined, bt: number, t: number, pose = "stand") {
  if (b === undefined && !RIGS.has(root)) return; const rig = rigOf(root); if (!rig) return; const k = bellyAt(b, bt); rig.m.visible = k > 0.03; if (!rig.m.visible) return;
  const { r, y, z } = bellyBall(k), w = 0.028 * Math.sin(t * 7.1) + 0.012 * Math.sin(t * 11.7); rig.m.position.set(0, y + 0.3 * w * r, z); rig.m.scale.set(r * (1.04 + w), r * (0.98 - w), r * (1 + 0.6 * w));
  if (k < 0.5) return; const e = Math.min(1, (k - 0.5) / 0.3);
  rig.arms.forEach((A) => { if (A.sd > 0 && BUSY.has(pose)) return; const d = new THREE.Vector3(A.sd * 0.66, 0.4, 0.6).normalize(); handTo(A, new THREE.Vector3(d.x * r * 1.04, y + d.y * r + 0.02 * Math.sin(t * 7.1 + 0.4), z + d.z * r * 1.05), A.sd, e, new THREE.Vector3(1, -0.4, -0.1)); });
}
