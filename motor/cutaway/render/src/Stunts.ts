/** LO QUE HACE EL CUERPO ENTERO EN UN PLANO A MANO (28-12-2026, la zanja contra la ex; Luis: «mejora las acciones»). Hasta aquí ella «nadaba», «remaba» y «trepaba» con un gesto de estar de pie. `"do"` en un
 *  actor o en un paso de su `seq`: "swim" (a crol, con `rx` 1,2), "wall" (trepa: mano y pie contrarios), "row" (tira de los remos de `row_boat`), "haul" (tira de la cuerda de `moat_home`, mano sobre mano), "ride"
 *  (a caballo de algo, con vaivén). Va después del gesto y manda sobre él. */
import * as THREE from "three";
import { BEAT } from "./Beat";
import type { BodyParts } from "./Body";
import { handTo } from "./Gestures";
import { pinHand } from "./Limbs";

type O = THREE.Object3D; type Arm = { sh?: O; el: O };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), S = Math.sin, C = Math.cos, TAU = Math.PI * 2;
export const STUNTS = new Set(["swim", "wall", "row", "haul", "ride"]);
/** Cosas a las que se agarra, por nombre: la pieza las deja aquí al montarse. */
export const GRIPS = new WeakMap<O, Record<string, O[]>>();
export const grip = (scene: O, name: string, list: O[]) => { const m = GRIPS.get(scene) ?? {}; m[name] = list; GRIPS.set(scene, m); };
const leg = (L: { hip: O; knee: O }, hip: number, knee: number, out = 0, sd = 1) => { L.hip.rotation.set(-hip, 0, out * sd); L.knee.rotation.set(knee, 0, 0); };
const fist = (A: Arm, palm: [number, number, number], to: "fist" | "open") => { const h = A.el.children.find((o) => o.userData.handRig); if (h) pinHand(h, { to, palm } as never); };
export function stunt(kind: string, root: O, q: BodyParts | undefined, scene: O, v: number): void {
  const arms = root.userData.arms as Arm[] | undefined; if (!q || !arms?.[0]?.sh || !arms[1]?.sh) return; const [LA, RA] = arms, torso = LA.sh!.parent!, both: [Arm, number][] = [[LA, -1], [RA, 1]], t = BEAT.bt;
  if (kind === "swim") { const u = t * TAU / 0.95; q.torso.rotation.set(0.06, 0.34 * S(u), 0); q.head.rotation.set(-0.95, -0.3 * S(u), 0.1 * C(u)); both.forEach(([A, sd]) => { const f = u + (sd > 0 ? 0 : Math.PI), y = C(f), z = S(f); handTo(A as never, V(sd * (0.34 + 0.24 * Math.max(0, -z)), 0.5 + 0.7 * y, z < 0 ? 0.62 * z : 0.5 * z), sd, 1, V(1, 0, -1)); fist(A, [0, -0.2, 1], "open"); }); leg(q.L, 0.34 * S(u * 2.2), 0.22 + 0.2 * C(u * 2.2)); leg(q.R, -0.34 * S(u * 2.2), 0.22 - 0.2 * C(u * 2.2)); return; }
  if (kind === "wall") { const u = t * TAU / 0.9, w = S(u); q.torso.rotation.set(0.1, 0.12 * w, 0.09 * w); q.head.rotation.set(-0.34, 0.1 * w, 0); both.forEach(([A, sd]) => { const a = sd * w; handTo(A as never, V(sd * 0.3, 0.86 + 0.24 * a, 0.36), sd, 1, V(1, -0.4, -0.4)); A.el.userData.held = true; fist(A, [0, 0.1, 1], "open"); }); leg(q.L, 0.85 + 0.5 * w, 1.35 + 0.5 * w, 0.24, -1); leg(q.R, 0.85 - 0.5 * w, 1.35 - 0.5 * w, 0.24, 1); return; }
  const held = GRIPS.get(scene)?.[kind];
  if (kind === "row") { const u = t * 4.4; q.torso.rotation.x += 0.02 - 0.26 * C(u); q.head.rotation.x += 0.16 * C(u); torso.updateWorldMatrix(true, false); both.forEach(([A, sd], i) => { const h = held?.[i], to = h ? torso.worldToLocal(h.getWorldPosition(V())) : V(sd * 0.2, 0.22, 0.44); if (h) { const other = held![1 - i], alt = torso.worldToLocal(other.getWorldPosition(V())); if (sd * to.x < sd * alt.x) to.copy(alt); } to.z = Math.max(to.z, 0.3); handTo(A as never, to, sd, 1, V(1, -0.5, -0.4)); A.el.userData.held = !!h; fist(A, [0, -1, 0.2], "fist"); }); return; }
  if (kind === "haul") { const hard = 0.5 - 0.5 * C(t * 1.55 * TAU); q.torso.rotation.set(-0.12 - 0.2 * hard, 0, 0); q.head.rotation.set(0.05 - 0.2 * (1 - hard), 0, 0); leg(q.L, 0.34 + 0.1 * hard, 0.55 + 0.2 * hard, 0.1, -1); leg(q.R, -0.12, 0.34 + 0.2 * hard, 0.12, 1); torso.updateWorldMatrix(true, false); const r = held?.[0]?.getWorldPosition(V()), at = r ? torso.worldToLocal(r) : V(0, 0, 0.48); at.z = Math.max(0.4, at.z); at.x = Math.max(-0.2, Math.min(0.2, at.x)); both.forEach(([A, sd], i) => { const f = (t * 0.775 + (i ? 0.5 : 0)) % 1 /* cada mano, su vuelta entera: se cortaba a la mitad y las dos saltaban de sitio en cada tirón (31-12-2026) */, up = f < 0.62 ? 1 - f / 0.62 : (f - 0.62) / 0.38, e = up * up * (3 - 2 * up); handTo(A as never, V(at.x, 0.3 + 0.62 * e, at.z + (f > 0.62 ? 0.09 * S((f - 0.62) * (Math.PI / 0.38)) : 0)), sd, 1, V(1, -0.6, -0.2)); A.el.userData.held = !!r; fist(A, [-sd, 0, 0.2], "fist"); }); return; }
  if (kind === "ride") { const w = S(t * 3.4); q.torso.rotation.z += 0.06 * w; q.torso.rotation.x += 0.05 * C(t * 3.4); }
  void v;
}
