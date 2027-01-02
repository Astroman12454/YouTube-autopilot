/** GESTOS QUE SE LEEN (24-12-2026, revisión del motor entero: hoja con los 49 gestos en movimiento). Fallos vistos: la mano de «facepalm» iba al
 *  cuello, reía y gritaba con la boca cerrada, gritar enfadado era lo mismo que asustarse, el que caía quedaba hecho una bola flotando,
 *  sentado y arrodillado eran maniquíes, y la visera tapaba los ojos en todo lo que se inclina hacia delante.
 *   - `handTo` lleva la mano a un punto exacto (frente, visera, barriga, rodilla) doblando hombro y codo; si no llega, el brazo se estira un
 *     poco, como en los dibujos.
 *   - `WHOLE`: gestos de cuerpo entero con piernas propias. `HANDS`: manos que se colocan al final, cuando el cuerpo ya se ha movido.
 *   - `mouthFor`: la boca del gesto (reír, gritar, bostezar…) aunque no hable.
 *  Todo es función pura del tiempo. */
import { nearestKnob, BENCH, HAMMER_HEAD } from "./Contact";
import { voiceMeasured } from "./ClaySpeech";
import { PLOP_AT, spill, spillMouth, spillPhase } from "./Spills";
import * as THREE from "three";
import { HAND_RIG } from "./ClayArms";
import { hash, noise, onVoice } from "./Natural";
import type { BodyParts } from "./Body";
import { girth, HANDS as LIMB_HANDS, pinHand, type Grip } from "./Limbs";
import { has } from "./upgrades";

export type Arm = { sh?: THREE.Object3D; el: THREE.Object3D };
export type GP = { /** qué baile (Reels.DANCES) */ dance?: string; /** qué clase de caída es (Spills.ts), lo que dura el plano y si ya se está levantando */ spill?: string; bd?: number; rise?: number; /** cierra la puerta en vez de abrirla */ shut?: boolean; /** los dos tiran a la vez */ tug?: boolean; /** ya ha soltado lo que daba: segundos desde entonces */ gave?: number; /** manotazo a lo que hay en la mesita de ese lado */ swat?: number; /** chuta algo que está en el suelo (Contact.ts) */ low?: boolean; pose: string; bt: number; fx?: number; from?: string; mood?: string; prop?: string; turn?: number; heading?: number; dur?: number; nib?: boolean; pair?: number; gap?: number; wrap?: number; dz?: number; dy?: number; knock?: number; pole?: boolean; don?: boolean; holds?: boolean; cues?: unknown[] };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const sm = (u: number) => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const bell = (x: number, a: number, b: number) => (x <= a || x >= b ? 0 : Math.sin(((x - a) / (b - a)) * Math.PI));

// ------------------------------------------------------------------ brazo que llega a un punto
type Base = { L1: number; L2: number; up: { m: THREE.Object3D; y: number; s: number }[]; lo: { m: THREE.Object3D; y: number; s: number }[]; tips: { m: THREE.Object3D; y: number }[]; s: number; /** antebrazo estirado aparte (brazos cruzados) */ f: number };
const BASES = new WeakMap<THREE.Object3D, Base>();
function baseOf(A: Arm): Base {
  const hit = BASES.get(A.el); if (hit) return hit;
  const hand = A.el.children.find((c) => c.userData.handRig) ?? [...A.el.children].filter((c) => (c as THREE.Mesh).isMesh && Math.abs(c.position.y + 0.3) < 0.06).pop(), rig = hand ? HAND_RIG.get(hand as THREE.Mesh) : undefined;
  const L1 = -A.el.position.y, L2 = hand ? -hand.position.y : 0.3, tips = [hand, rig?.index, rig?.thumb].filter((o): o is THREE.Object3D => !!o).map((m) => ({ m, y: m.position.y }));
  const seg = (o: THREE.Object3D, min: number) => o.children.filter((c) => (c as THREE.Mesh).isMesh && !c.userData.limb && !tips.some((t) => t.m === c) && c.position.y > min && c.position.y < 0.1).map((m) => ({ m, y: m.position.y, s: m.scale.y }));
  const b = { L1, L2, up: seg(A.sh!, -L1 - 0.05), lo: seg(A.el, -L2 - 0.02), tips, s: 1, f: 1 }; BASES.set(A.el, b); return b;
}
/** Brazo de goma: alarga hombro-codo y codo-mano a la vez (1 = como se construyó). */
export function stretchArm(A: Arm | undefined, s: number, f = 1) {
  if (!A?.sh) return; const b = baseOf(A); if (b.s === s && b.f === f) return; b.s = s; b.f = f;
  A.el.position.y = -b.L1 * s; for (const q of [...b.up, ...b.lo]) { q.m.position.y = q.y * s; q.m.scale.y = q.s * s; } for (const q of b.tips) q.m.position.y = q.y - b.L2 * (s * f - 1);
}
/** Largo de brazo y antebrazo tal como se construyeron. */
export const armLengths = (A: Arm): [number, number] => { const b = baseOf(A); return [b.L1, b.L2]; };
const DOWN = V(0, -1, 0), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
export const ARM_STRETCH = 1.24;
/** Lleva la mano de `A` a `to` (medidas del tronco). `sd` = −1 izquierda, 1 derecha; `k` = cuánto (0 el gesto que tenía, 1 llega); `pole` = hacia dónde apunta el codo. */
export function handTo(A: Arm | undefined, to: THREE.Vector3, sd: number, k = 1, pole = V(0.9, -0.6, -0.1), min = 1, max = ARM_STRETCH) {   // `min`: brazo algo más largo aunque llegue, para que el codo pueda salir hacia fuera
  if (!A?.sh || k <= 0) return; const b = baseOf(A), S = A.sh.position, d0 = to.clone().sub(S), dist = d0.length() || 1e-3, reach = b.L1 + b.L2;
  const s = Math.min(max, Math.max(min, dist / (reach * 0.985))), a = b.L1 * s, c = b.L2 * s, d = Math.min((a + c) * 0.999, Math.max(Math.abs(a - c) + 1e-3, dist)), dir = d0.multiplyScalar(1 / dist);
  const P = V(pole.x * sd, pole.y, pole.z); P.addScaledVector(dir, -P.dot(dir)); if (P.lengthSq() < 1e-6) P.set(0, 0, 1); P.normalize();
  const x = (a * a - c * c + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x)), elbow = dir.clone().multiplyScalar(x).addScaledVector(P, h), fore = dir.clone().multiplyScalar(d).sub(elbow).normalize();
  Q1.setFromUnitVectors(DOWN, elbow.normalize()); Q2.setFromUnitVectors(DOWN, fore); const e = Q1.clone().invert().multiply(Q2);
  if (k >= 1) { A.sh.quaternion.copy(Q1); A.el.quaternion.copy(e); } else { A.sh.quaternion.slerp(Q1, k); A.el.quaternion.slerp(e, k); }
  stretchArm(A, 1 + (s - 1) * k);
}
/** CAMBIO DE GESTO DEL BRAZO: la MANO va de un sitio al otro por un arco (hacia fuera y hacia delante) y el brazo la sigue. Interpolar los
 *  ángulos daba latigazos cuando el hombro tenía que girar casi media vuelta (de abrazarse a los brazos en alto: 0,95 m en un fotograma). */
export type ArmShot = { sh: THREE.Quaternion; el: THREE.Quaternion; hand: THREE.Vector3; elbow: THREE.Vector3; s: number; f: number };
export function armShot(A: Arm): ArmShot {
  const b = baseOf(A), sh = A.sh!, elbow = V(0, A.el.position.y, 0).applyQuaternion(sh.quaternion).add(sh.position), hand = V(0, -b.L2 * b.s * b.f, 0).applyQuaternion(A.el.quaternion).applyQuaternion(sh.quaternion).add(elbow);
  return { sh: sh.quaternion.clone(), el: A.el.quaternion.clone(), hand, elbow, s: b.s, f: b.f };
}
export const HAND_S = 0.24, HAND_FAR = 0.16;   // s que tarda la mano: más cuanto más lejos va
export function blendArm(A: Arm, sd: number, from: ArmShot, bt: number) {
  if (!A.sh) return; const to = armShot(A), far = to.hand.distanceTo(from.hand), T = HAND_S + HAND_FAR * Math.min(1, far / 1.1), x = Math.min(1, (bt + 1 / 60) / T); if (x >= 1) return;
  const w = sm(x), p = from.hand.clone().lerp(to.hand, w), arc = 0.2 * far * Math.sin(Math.PI * w); p.x += sd * 0.55 * arc; p.z += 0.8 * arc;
  const pole = from.elbow.clone().lerp(to.elbow, w).sub(A.sh.position); pole.x *= sd; handTo(A, p, sd, 1, pole);
  const a = 1 - sm(x / 0.35), b = sm((x - 0.6) / 0.4), { s, f } = BASES.get(A.el)!;   // al salir y al llegar, el giro propio de cada gesto (importa para lo que lleva en la mano)
  if (a > 0) { A.sh.quaternion.slerp(from.sh, a); A.el.quaternion.slerp(from.el, a); stretchArm(A, mix(s, from.s, a), mix(f, from.f, a)); }
  if (b > 0) { A.sh.quaternion.slerp(to.sh, b); A.el.quaternion.slerp(to.el, b); stretchArm(A, mix(s, to.s, b), mix(f, to.f, b)); }
}
/** Lleva la mano hasta `to` girando el brazo entero desde el hombro, sin tocar el codo ni la muñeca: lo que lleva en la mano no se vuelca. Solo para arrimar unos centímetros. */
export function nudgeHand(A: Arm, to: THREE.Vector3) {
  if (!A.sh) return; const S = A.sh.position, h = armShot(A).hand.sub(S), g = to.clone().sub(S), l0 = h.length(), l1 = g.length(); if (l0 < 1e-3 || l1 < 1e-3 || h.distanceTo(g) < 1e-5) return;
  A.sh.quaternion.premultiply(Q1.setFromUnitVectors(h.divideScalar(l0), g.divideScalar(l1))); const b = baseOf(A); stretchArm(A, Math.min(1.45, Math.max(0.85, (b.s * l1) / l0)), b.f);
}
/** ALREDEDOR DEL CUERPO (27-12-2026): si la línea recta entre los dos sitios de la mano pasa por dentro del tronco, la mano va por fuera, girando en torno a él por su lado. */
/** Cuánto pasa por dentro (0–1) la línea recta de `a` a `b`. Quien rodea tarda algo más: el camino es más largo. */
export function through(a: THREE.Vector3, b: THREE.Vector3): number {
  const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz, u = l2 > 1e-6 ? Math.min(1, Math.max(0, -(a.x * dx + a.z * dz) / l2)) : 0, near = Math.hypot(a.x + dx * u, (a.z + dz * u) * 1.15), y = a.y + (b.y - a.y) * u, k = sm((0.38 - near) / 0.2) * sm((0.78 - y) / 0.24) * sm((Math.sqrt(l2) - 0.12) / 0.16); return k;
}
function roundBody(p: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, w: number, sd: number, arc: number) {
  const k = through(a, b); if (k <= 0) return;
  const ang = (v: THREE.Vector3) => { const q = Math.atan2(v.x * sd, v.z); return q < -2.3 ? q + 2 * Math.PI : q; }, ra = Math.hypot(a.x, a.z), rb = Math.hypot(b.x, b.z), c = Math.min(1, Math.max(0, w)), t = mix(ang(a), ang(b), w), r = Math.max(mix(ra, rb, c), mix(ra, 0.34, sm(c / 0.3)) * (c < 0.5 ? 1 : 0), mix(rb, 0.34, sm((1 - c) / 0.3)) * (c >= 0.5 ? 1 : 0)) + 0.35 * arc;
  p.x = mix(p.x, sd * r * Math.sin(t), k); p.z = mix(p.z, r * Math.cos(t), k);
}
/** El mismo viaje con la curva de fuera (Keys.swing, 27-12-2026): `w` = cuánto ha llegado la mano (antes de salir es negativo y al llegar se pasa de 1), `e` = cuánto lleva el codo, que tira de ella, y `fix` = cuánto manda ya
 *  la pose exacta cuando el hombro da media vuelta. `a`, `b` = de dónde sale y adónde va la mano ahora mismo (si es la cara, donde esté la cara). El giro de la muñeca va repartido por el camino. `round` (0–1): de un sitio de la cara a otro, por fuera y no por delante de los ojos. */
export function swingArm(A: Arm, sd: number, from: ArmShot, to: ArmShot, a: THREE.Vector3, b: THREE.Vector3, w: number, e: number, fix: number, round = 0) {
  if (!A.sh) return; const far = a.distanceTo(b), bow = Math.sin(Math.PI * Math.min(1, Math.max(0, w))), arc = 0.2 * far * bow + 0.3 * round * bow * Math.min(1, far / 0.3), p = a.clone().lerp(b, w), c = Math.min(1, Math.max(0, e)), s = mix(from.s, to.s, c), f = mix(from.f, to.f, c); p.x += sd * mix(0.55, 0.95, round) * arc; p.z += mix(0.8, 0.25, round) * arc; roundBody(p, a, b, w, sd, arc);   // de la espalda o la cadera al pecho, rodeando el cuerpo
 
  if (from.sh.angleTo(to.sh) < 1.8) { A.sh.quaternion.slerpQuaternions(from.sh, to.sh, c); A.el.quaternion.slerpQuaternions(from.el, to.el, c); stretchArm(A, s, f); }
  else { const pole = from.elbow.clone().lerp(to.elbow, c).sub(A.sh.position); pole.x *= sd; handTo(A, p, sd, 1, pole, Math.min(1.24, Math.max(1, s)), Math.max(ARM_STRETCH, s));
    const k0 = 1 - sm(w / 0.3); if (k0 > 0) { A.sh.quaternion.slerp(from.sh, k0); A.el.quaternion.slerp(from.el, k0); stretchArm(A, mix(baseOf(A).s, from.s, k0), mix(baseOf(A).f, from.f, k0)); }
    if (fix > 0) { A.sh.quaternion.slerp(to.sh, fix); A.el.quaternion.slerp(to.el, fix); stretchArm(A, mix(baseOf(A).s, to.s, fix), mix(baseOf(A).f, to.f, fix)); } }
  nudgeHand(A, p); const q = armShot(A), miss = q.hand.distanceTo(p); if (miss < 0.015) return;   // demasiado cerca del hombro para llegar girando el brazo entero: dobla el codo. Se quedaba a 7 cm y al fotograma siguiente pegaba el salto (27-12-2026)
  const k = sm((miss - 0.015) / 0.05), pole = q.elbow.clone().sub(A.sh.position); pole.x *= sd; handTo(A, p, sd, 1, pole, 1, Math.max(ARM_STRETCH, s)); const g = armShot(A);
  A.sh.quaternion.slerpQuaternions(q.sh, g.sh, k); A.el.quaternion.slerpQuaternions(q.el, g.el, k); stretchArm(A, mix(q.s, g.s, k), mix(q.f, g.f, k));
}
/** Dónde está la mano ahora mismo, en el mundo. */
export const handWorld = (A: Arm) => { const b = baseOf(A); A.el.updateWorldMatrix(true, false); return A.el.localToWorld(V(0, -b.L2 * b.s * b.f, 0)); };
/** BRAZOS CRUZADOS de verdad (24-12-2026): a su largo, las manos solo se juntaban en el pecho, como rezando. En los dibujos el antebrazo se estira lo que haga
 *  falta: uno pasa por encima del otro y cada mano llega al brazo contrario. `deep`: cuánto sobresale el pecho. */
export function crossArms(LA: Arm | undefined, RA: Arm | undefined, e: number, deep = 0.29) {
  if (has("clean_frame")) return foldArms(LA, RA, e, deep);
  ([[LA, -1, 0.05, 0], [RA, 1, -0.07, 0.07]] as [Arm | undefined, number, number, number][]).forEach(([A, sd, up, out]) => { if (!A?.sh) return; const b = baseOf(A), S = A.sh.position, w = Math.abs(S.x);
    const arm = V(sd * (w + 0.05), S.y - 0.27, 0.1).sub(S).normalize(), elbow = arm.clone().multiplyScalar(b.L1).add(S), fore = V(-sd * w * 0.52, S.y - 0.2 + up, deep + out).sub(elbow), far = fore.length(); fore.divideScalar(far);
    Q1.setFromUnitVectors(DOWN, arm); Q2.setFromUnitVectors(DOWN, fore); const el = Q1.clone().invert().multiply(Q2); A.sh.quaternion.slerp(Q1, e); A.el.quaternion.slerp(el, e); stretchArm(A, 1, 1 + (far / b.L2 - 1) * e); });
}
/** …y como los dibuja una serie (26-12-2026): con los dos puños asomando delante del pecho parecía que se ponía en guardia. El brazo de arriba cruza entero y su mano se posa en el bíceps del otro, con los
 *  dedos hacia fuera; el de abajo se mete por debajo y su mano no se ve. */
function foldArms(LA: Arm | undefined, RA: Arm | undefined, e: number, deep: number) {
  ([[LA, -1, false], [RA, 1, true]] as [Arm | undefined, number, boolean][]).forEach(([A, sd, over]) => { if (!A?.sh) return; const b = baseOf(A), S = A.sh.position, w = Math.abs(S.x), h = A.el.children.find((c) => LIMB_HANDS.has(c));
    const arm = V(sd * (w + 0.06), S.y - 0.27, 0.13).sub(S).normalize(), elbow = arm.clone().multiplyScalar(b.L1).add(S), fore = V(-sd * w * (over ? 0.5 : 0.7), S.y - (over ? 0.232 : 0.262), deep + (over ? 0.06 : -0.075)).sub(elbow), far = fore.length(); fore.divideScalar(far);
    Q1.setFromUnitVectors(DOWN, arm); Q2.setFromUnitVectors(DOWN, fore); const el = Q1.clone().invert().multiply(Q2); A.sh.quaternion.slerp(Q1, e); A.el.quaternion.slerp(el, e); stretchArm(A, 1, 1 + (far / b.L2 - 1) * e);
    if (h && e > 0.35) { const T = A.sh.parent!; T.updateWorldMatrix(true, false); const d = V(-sd * 0.3, 0, -1).transformDirection(T.matrixWorld); pinHand(h, { to: over ? "flat" : "fist", palm: [d.x, d.y, d.z], big: over ? 0.94 : 0.3 }); } });
}
/** SE ABRAZA A SÍ MISMO (28-12-2026): cada mano en el brazo contrario, por fuera, con los dedos alrededor; el antebrazo da de sí lo que haga falta. Las manos salían por los costados con las palmas hacia arriba, como dos
 *  aletas, y un brazo atravesaba al otro. `r`: lo que sube una y baja la otra (se frota); `open`: aún con los brazos abiertos (1) o ya cerrados (0). */
export function hugSelf(q: BodyParts, k: number, r = 0, open = 0) {
  ([[q.LA, -1], [q.RA, 1]] as const).forEach(([A, sd]) => { if (!A?.sh) return; const b = baseOf(A), S = A.sh.position, w = Math.abs(S.x), arm = V(sd * (w + 0.05), S.y - 0.22, 0.17).sub(S).normalize(), elbow = arm.clone().multiplyScalar(b.L1).add(S), to = V(-sd * (w - 0.1), S.y - 0.13 + sd * 0.03 + sd * r, 0.27), out = V(sd * 0.72, 0.62, 0.3);
    if (open > 0) { to.lerp(out, open); to.z += 0.22 * Math.sin(Math.PI * open); handTo(A, to, sd, k, V(0.8, -0.8, 0.5), 1, 1.24); if (open > 0.6) return; } else { const fore = to.clone().sub(elbow), far = fore.length(); fore.divideScalar(far); Q1.setFromUnitVectors(DOWN, arm); Q2.setFromUnitVectors(DOWN, fore); const el = Q1.clone().invert().multiply(Q2); A.sh.quaternion.slerp(Q1, k); A.el.quaternion.slerp(el, k); stretchArm(A, 1, 1 + (far / b.L2 - 1) * k); }
    palmTo(q, A, "flat", V(sd * 0.6, 0, -1), 1, 0.95 * (1 - open)); });
}
/** Lo grande que se lleva con las dos manos: cuánto queda por encima y por delante del punto medio de las manos en la postura de llevarlo (medidas del tronco). */
export function carryOffset(LA: Arm, RA: Arm, inLeft: boolean, p0: THREE.Vector3) {
  const pt = (A: Arm, s: number, v: THREE.Vector3) => { const b = baseOf(A), sh = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.5, 0, s * 0.06)), el = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.2, 0, -s * 0.42)); return v.clone().applyQuaternion(el).add(V(0, -b.L1, 0)).applyQuaternion(sh).add(A.sh!.position); };
  const l = pt(LA, -1, V(0, -baseOf(LA).L2, 0)), r = pt(RA, 1, V(0, -baseOf(RA).L2, 0)); return pt(inLeft ? LA : RA, inLeft ? -1 : 1, p0).sub(l.add(r).multiplyScalar(0.5));
}
/** Punto de la cabeza (medidas de la cabeza: boca 0,12; ojos 0,3; visera 0,42; cara en z 0,38) en medidas del tronco. */
export const at = (q: BodyParts, x: number, y: number, z: number) => { q.head.updateMatrix(); return V(x, y, z).applyMatrix4(q.head.matrix); };
/** Fija la forma de una mano y hacia dónde mira su palma (`to`, medidas del tronco). */
export function palmTo(q: BodyParts, A: Arm | undefined, to: Grip, dir: THREE.Vector3, big = 1, flex = 0, turn = 0) { const h = A?.el.children.find((c) => LIMB_HANDS.has(c)); if (!h) return; q.torso.updateWorldMatrix(true, false); const d = dir.transformDirection(q.torso.matrixWorld); pinHand(h, { to, palm: [d.x, d.y, d.z], big, ...(flex ? { flex } : {}), ...(turn ? { turn } : {}) }); }
/** EL ÍNDICE DE PIE, CON LA YEMA EN `tip` (medidas del tronco) y la palma hacia el público, venga de donde venga el antebrazo: la muñeca se ladea lo justo y la mano se pone donde haga falta para que el dedo caiga ahí (31-12-2026). */
export function oneAt(q: BodyParts, A: Arm | undefined, sd: number, tip: THREE.Vector3, k: number, pole: THREE.Vector3, shape = true) {
  const h = A?.el.children.find((c) => LIMB_HANDS.has(c)); if (!A?.sh || !h) return; const S = h.scale.x, up = V(0, 1, 0).applyQuaternion(q.head.quaternion), f = new THREE.Vector3(), palm = V(0, 0, 1), to = tip.clone(), q0 = A.sh.quaternion.clone(), q1 = A.el.quaternion.clone();
  for (let i = 0; i < 4; i++) { handTo(A, to, sd, 1, pole, 1, 1.3); f.copy(DOWN).applyQuaternion(A.el.quaternion).applyQuaternion(A.sh.quaternion); palm.crossVectors(f, up); if (palm.lengthSq() < 1e-4) palm.set(0, 0, 1); palm.normalize(); if (palm.z < 0) palm.negate();
    to.copy(tip).addScaledVector(up, -0.196 * S).addScaledVector(new THREE.Vector3().crossVectors(up, palm), 0.0452 * S * sd).addScaledVector(f, 0.036 * S); }
  A.sh.quaternion.copy(q0); A.el.quaternion.copy(q1); handTo(A, to, sd, k, pole, 1, 1.3); if (shape) palmTo(q, A, "one", palm, 1, 0, -k * Math.acos(Math.max(-1, Math.min(1, f.dot(up)))));
}
/** Lo mismo, con la dirección ya en el mundo (gestos a dos). */
function palmW(A: Arm | undefined, to: Grip, d: THREE.Vector3, stay = false) { const h = A?.el.children.find((c) => LIMB_HANDS.has(c)); if (h) pinHand(h, { to, palm: [d.x, d.y, d.z], ...(stay ? { stay } : {}) }); }
/** LA MANO APOYADA EN EL MUSLO: encima de la tela, nunca dentro, con la muñeca doblada para que la palma asiente (27-12-2026: de cerca se le hundían los dedos en el pantalón). `u`: de la cadera (0) a la rodilla (1);
 *  `out`: hacia el costado del muslo (rad); `turn`: los dedos hacia dentro (rad); `up`: lo que se levanta (tamborilear); `lift`: a dónde se va cuando sale a hablar, y cuánto (0–1). */
export function onLap(q: BodyParts, A: Arm | undefined, sd: number, o: { u?: number; out?: number; turn?: number; up?: number; g?: Grip; pole?: THREE.Vector3; lift?: [THREE.Vector3, number] } = {}) {
  if (!A?.sh) return; const L = sd < 0 ? q.L : q.R, u = o.u ?? 0.82, g = o.g ?? "flat", tilt = o.out ?? 0.12, turn = o.turn ?? 0.12, k = Math.max(0, Math.min(1, o.lift?.[1] ?? 0)); q.torso.updateMatrix();
  const td = V(0, -1, 0).applyQuaternion(L.hip.quaternion), up = V(0, 1, 0).addScaledVector(td, -td.y).normalize(), out = up.clone().cross(td).multiplyScalar(sd), n = up.multiplyScalar(Math.cos(tilt)).addScaledVector(out, Math.sin(tilt)), inv = q.torso.matrix.clone().invert();
  const to = L.hip.position.clone().addScaledVector(td, -L.knee.position.y * u).addScaledVector(n, (girth(L.hip, u) ?? 0.11) + (g === "fist" ? 0.056 : 0.036) + (o.up ?? 0)).applyMatrix4(inv), pole = o.pole ?? V(0.35, 0, -1); if (k > 0) { to.lerp(o.lift![0], k); pole.lerp(V(1, -0.5, -0.1), k); }
  handTo(A, to, sd, 1, pole); if (k > 0.3) return grip(A, "open"); const f = td.multiplyScalar(Math.cos(turn)).addScaledVector(out, -Math.sin(turn)).transformDirection(inv), pd = n.negate().transformDirection(inv), s = armShot(A), fd = s.hand.clone().sub(s.elbow).normalize(), pp = pd.clone().addScaledVector(fd, -pd.dot(fd)).normalize();
  palmTo(q, A, g, pd, 1, (1 - k / 0.3) * Math.max(-1.3, Math.min(1.3, Math.atan2(f.dot(pp), f.dot(fd)))));
}
/** Por dónde sale una mano que se ha metido en un muslo (medidas del tronco), o nada: al ir de una postura a otra la mano cruzaba la pierna. `gap`: lo que tiene que quedar entre la palma y la tela. */
export function offLap(q: BodyParts, hand: THREE.Vector3, gap = 0.028): THREE.Vector3 | null {
  q.torso.updateMatrix(); const inv = q.torso.matrix.clone().invert(); let out: THREE.Vector3 | null = null;
  for (const L of [q.L, q.R]) { const p = out ?? hand, a = L.hip.position.clone().applyMatrix4(inv), d = V(0, L.knee.position.y, 0).applyQuaternion(L.hip.quaternion).add(L.hip.position).applyMatrix4(inv).sub(a), len = d.length(); d.divideScalar(len); const u = p.clone().sub(a).dot(d) / len; if (u < 0.12 || u > 1.05) continue;
    const c = a.addScaledVector(d, u * len), n = p.clone().sub(c), r = (girth(L.hip, Math.min(1, u)) ?? 0.11) + gap; if (n.length() >= r) continue; if (n.y < 0.02) n.y = 0.02 + 0.5 * Math.abs(n.y); out = c.addScaledVector(n.normalize(), r); }
  return out;
}
export const HUG_STRETCH = 1.5;   // para rodear al otro el brazo da de sí
/** Las dos palmas, una frente a otra (rogar, aplaudir). */
const palms = (q: BodyParts) => { palmTo(q, q.LA, "flat", V(1, 0, 0.12)); palmTo(q, q.RA, "flat", V(-1, 0, 0.12)); };
const set = (A: Arm | undefined, x: number, z: number, e: number, ez = 0) => { if (A?.sh) { A.sh.rotation.set(x, 0, z); A.el.rotation.set(e, 0, ez); } };
/** Brazo que lleva algo mientras el otro hace el gesto. */
const carry = (A: Arm | undefined, sd: number) => set(A, -0.35, sd * 0.12, -0.95);

/** Dónde pasa la farola, en medidas del personaje: a la altura de la cara y un palmo por delante. */
export const POLE_GRIP: [number, number] = [1.5, 0.52];
export type H = { p: GP; q: BodyParts; t: number; bt: number; e: number; mood: string; who: number; open: number; /** sentado: la figura del cambio y la cara en su sitio, entre poner el cuerpo y poner las manos (Body.perform) */ settle?: () => void };
/** Entrada del gesto: 0→1 en 0,28 s, pasándose un poco (los gestos nuevos arrancan ya empezados en el corte: bt > 0). */
export const enter = (bt: number) => { const u = Math.max(0, bt) / 0.28; return u >= 1.5 ? 1 : 1 - Math.exp(-u * 4.4) * Math.cos(u * 4.6); };

// ------------------------------------------------------------------ manos que se colocan al final
export const CLAP_W = 8.5, HOP_W = 6.2, SNEAK_W = 3.2;   // rad/s de las palmadas, de los botes de «cheer» y de los pasos de puntillas: foley.py pone ahí cada sonido
export const HANDS: Record<string, (h: H) => void> = {
  open_door: ({ q, bt, p }) => {   // LA MANO, EN EL POMO (27-12-2026, F-09): alarga el brazo que se ve, lo agarra, y va con la hoja echando el cuerpo atrás hasta que ya no llega
    const root = q.body.parent ?? q.body; if (p.holds || !has("cel_look") || !q.LA?.sh || !q.RA?.sh) return; root.updateWorldMatrix(true, true); const K = nearestKnob(root); if (!K) return;
    const w = (A: Arm) => A.sh!.getWorldPosition(V(0, 0, 0)), l = w(q.LA), r = w(q.RA), left = Math.abs(l.z - r.z) > 0.08 ? l.z > r.z : l.distanceTo(K) < r.distanceTo(K), A = left ? q.LA : q.RA, B = left ? q.RA : q.LA, sd = left ? -1 : 1;
    const on = sm(bt / 0.3), far = (left ? l : r).distanceTo(K), hold = (1 - sm((far - 0.8) / 0.16)) * (p.shut ? 1 - sm((bt - 1.35) / 0.35) : 1), pull = p.shut ? 0 : hold * sm((bt - 0.42) / 0.4), lean = p.shut ? sm((bt - 0.35) / 0.35) * (1 - sm((bt - 1.0) / 0.4)) : 0; q.torso.rotation.x += 0.12 * on * (1 - pull) - 0.14 * pull + 0.12 * lean; q.torso.updateWorldMatrix(true, false);
    const S = A.sh!.getWorldPosition(V(0, 0, 0)), to = K.clone().addScaledVector(S.sub(K).normalize(), 0.055), rest = V(0.36 * sd, 0.02, 0.2); handTo(A, rest.clone().lerp(q.torso.worldToLocal(to), on * hold), sd, 1, V(0.7, -1, -0.1), 1, 1.4); grip(A, on * hold > 0.6 ? "fist" : "soft");
    handTo(B, V(-0.38 * sd, 0.0, 0.08), -sd, 1, V(0.8, -0.4, -0.3)); grip(B, "soft"); },
  loaded: ({ q, t, e }) => { const k = Math.min(1, e), w = 0.012 * Math.sin(t * 7); handTo(q.LA, V(-0.41, -0.06 + w, 0.1), -1, k, V(-1, 0.1, -0.4)); handTo(q.RA, V(0.41, -0.06 - w, 0.1), 1, k, V(1, 0.1, -0.4)); palmTo(q, q.LA, "fist", V(1, 0, 0)); palmTo(q, q.RA, "fist", V(-1, 0, 0)); q.torso.rotation.z += 0.02 * Math.sin(t * 2.3) * k; },   // CARGADO DE BOLSAS (27-12-2026): los dos brazos rectos por el peso
  cross_arms: ({ p, q, e }) => { if (p.prop || !has("cel_look")) return; crossArms(q.LA, q.RA, Math.min(1, e)); },
  facepalm: ({ p, q, bt, e }) => {   // se tapa los ojos y se arrastra la mano por la cara, resoplando
    const c = Math.max(0, bt - 0.7) % 2.9, drag = sm((c - 0.35) / 0.9) * (1 - sm((c - 2.3) / 0.4)), y = mix(0.34, 0.15, drag), sd = p.prop ? -1 : 1, A = sd > 0 ? q.RA : q.LA;
    if (p.prop) carry(q.RA, 1); handTo(A, at(q, 0.09 * sd, y, 0.42), sd, Math.min(1, e), V(0.35, -1, 0.3)); },   // codo abajo: con el codo fuera el antebrazo cruzaba la cara
  salute: ({ p, q, bt, e }) => {   // canto de la mano en la visera, codo fuera y palma hacia abajo; cada 2,4 s la baja de golpe y repite
    const c = bt % 2.4, off = bell(c, 1.75, 2.3), sd = p.prop ? -1 : 1, A = sd > 0 ? q.RA : q.LA; if (p.prop) carry(q.RA, 1);
    handTo(A, at(q, (0.3 + 0.33 * off) * sd, 0.41 - 0.02 * off, 0.26 + 0.27 * off), sd, Math.min(1, e), V(1, -0.12, -0.05), has("cel_look") ? ARM_STRETCH : 1); palmTo(q, A, "flat", V(-sd, -0.2, 0.55), 1, 0.75 * (1 - off) * Math.min(1, e)); },
  thumbs_up: ({ p, q, bt, e }) => {   // PULGAR ARRIBA de verdad (25-12-2026): con el antebrazo en alto el pulgar miraba al suelo. Puño hacia el público, a la altura del hombro, y cada poco lo empuja
    if (!has("cel_look")) return; const sd = p.prop ? -1 : 1, A = sd > 0 ? q.RA : q.LA, c = bt > 0.55 ? (bt - 0.55) % 1.3 : 9, push = bell(c, 0, 0.3); if (p.prop) carry(q.RA, 1);
    handTo(A, V((0.41 + 0.02 * push) * sd, 0.5 + 0.05 * push, 0.4 + 0.1 * push), sd, Math.min(1, e), V(0.9, -0.9, -0.2)); if (bt > 0.05) palmTo(q, A, "thumb", V(-sd, 0.05, 0.1), 1.22 + 0.12 * push); },
  look: ({ p, q, e }) => { const sd = p.prop ? -1 : 1, A = sd > 0 ? q.RA : q.LA, cel = has("cel_look"); if (p.prop) carry(q.RA, 1);   // la mano de visera: tumbada sobre los ojos, con la palma hacia abajo y el codo fuera
    if (cel) { handTo(A, at(q, 0.29 * sd, 0.435, 0.29), sd, Math.min(1, e), V(1, -0.1, 0.02), ARM_STRETCH); palmTo(q, A, "flat", V(-sd, -0.15, 0.1), 1, 1.25 * Math.min(1, e)); } else handTo(A, at(q, 0.17 * sd, 0.42, 0.38), sd, Math.min(1, e), V(1, -0.05, 0)); },
  cover: ({ q, bt, e }) => {   // se tapa los ojos… y mira por un lado
    const c = bt % 2.7, peek = sm((c - 1.0) / 0.18) * (1 - sm((c - 1.9) / 0.18));
    handTo(q.LA, at(q, -0.13, 0.29, 0.42), -1, Math.min(1, e), V(0.35, -1, 0.25)); handTo(q.RA, at(q, 0.13 + 0.17 * peek, 0.29 - 0.12 * peek, 0.42 - 0.05 * peek), 1, Math.min(1, e), V(0.35, -1, 0.25)); q.head.rotation.z += 0.1 * peek; },
  think: ({ p, q, bt, e }) => { if (p.prop) return;   // índice en la barbilla y la otra mano sujetando el codo
    if (has("clean_frame")) { const tap = Math.max(0, Math.sin(bt * 4.2)); handTo(q.RA, at(q, 0.15, -0.035 + 0.006 * tap, 0.4), 1, Math.min(1, e), V(0.6, -1, 0.5) /* el codo por delante: pegado al pecho, el cuello de la camisa y los cordones asomaban a través de la manga */, 1, 1.3); if (bt > 0.05) palmTo(q, q.RA, "hook", V(-0.42, 1, -0.1), 1, (1.02 - 0.16 * tap) * Math.min(1, e));   // el índice, doblado, en la barbilla, dando golpecitos (31-12-2026: apuntaba de lado por debajo de la barba, y el pulgar hacia arriba; no se entendía qué hacía)
      handTo(q.LA, V(0.16, 0.2, 0.28), -1, Math.min(1, e), V(0.9, -0.5, 0.1)); return; }
    handTo(q.RA, at(q, 0.07, 0.04 + 0.025 * Math.abs(Math.sin(bt * 4.2)), 0.38), 1, Math.min(1, e), V(0.6, -0.9, 0.3)); handTo(q.LA, V(0.14, 0.24, 0.27), -1, Math.min(1, e), V(0.9, -0.5, 0.1)); },
  cheek: ({ q, bt, e }) => { const w = 0.012 * Math.sin(bt * 13), k = Math.min(1, e); handTo(q.RA, V(0.06 + w, 1.0 + 0.02 * Math.sin(bt * 6), 0.56), 1, k, V(0.8, -0.8, 0.1), 1.42); if (bt > 0.05) palmTo(q, q.RA, "grip", V(-0.4, -0.1, 0.9), 1); handTo(q.LA, V(-0.2, 0.2, 0.3), -1, k, V(-0.9, -0.6, 0.1)); q.torso.rotation.x += 0.04 * k; },   // PELLIZCO EN LA MEJILLA del que tiene delante (28-12-2026)
  hold_up: ({ q, bt, e }) => { const k = Math.min(1, e); handTo(q.RA, V(0.66, 0.84 + 0.015 * Math.sin(bt * 3), 0.24).applyAxisAngle(V(0, 1, 0), -(q.body.rotation.y + q.torso.rotation.y)), 1, k, V(0.5, -1, 0.05), 1, 1.3);   /* al lado de la cara, esté como esté girado el cuerpo: por delante, el control de caras tapadas la bajaba al pecho */ handTo(q.LA, V(-0.3, 0.02, 0.1), -1, k, V(-1, 0.1, -0.3)); },   // ENSEÑA EN ALTO lo que lleva, con la otra mano en la cadera (28-12-2026)
  cough: ({ q, bt, e }) => { const c = Math.max(0, bt - 0.1) % 1.05, h = Math.max(0, Math.sin(Math.min(1, c / 0.2) * Math.PI)) + 0.8 * Math.max(0, Math.sin(Math.min(1, Math.max(0, c - 0.28) / 0.2) * Math.PI)), k = Math.min(1, e); q.torso.rotation.x += 0.2 * h * k; q.head.rotation.x += 0.16 * h * k; handTo(q.RA, at(q, 0.06, 0.17, 0.47), 1, k, V(0.8, -0.8, 0.2), 1, 1.35); if (bt > 0.05) palmTo(q, q.RA, "fist", V(-1, 0.1, 0.1), 1); handTo(q.LA, V(0.02, 0.44, 0.31), -1, k, V(-0.9, -0.6, 0.1)); if (bt > 0.05) palmTo(q, q.LA, "flat", V(0.2, 0, -1)); },   // TOS: el puño en la boca y dos sacudidas cada segundo (28-12-2026)
  shush: ({ p, q, bt, e }) => { const sd = p.prop ? -1 : 1, A = sd > 0 ? q.RA : q.LA, k = Math.min(1, e); if (p.prop) carry(q.RA, 1); q.head.rotation.x += 0.05 * k;
    /* encima de los labios y hasta la nariz, con la palma hacia el público: el índice en la orilla del puño y los otros dedos recogidos a un lado. Por debajo de la barbilla, o con el dorso por delante y el dedo saliendo del centro, se leía como un insulto (31-12-2026) */
    if (has("clean_frame")) { oneAt(q, A, sd, at(q, 0.012 * sd, 0.252 + 0.008 * Math.sin(bt * 5), 0.42), k, V(0.55, -1, 0.2), bt > 0.05); return; }
    handTo(A, at(q, 0.03 * sd, -0.015 + 0.008 * Math.sin(bt * 5), 0.4), sd, k, V(0.55, -1, 0.2), 1, 1.3); if (bt > 0.05) palmTo(q, A, "one", V(-0.15 * sd, 1, 0), 1, 1.12 * k); },   // «shh»: el índice en los labios (28-12-2026), de pie delante de la boca: señalaba de lado por debajo de la barba
  plead: ({ p, q, bt, e }) => { if (p.prop) return; const y = 0.5 + 0.05 * Math.sin(bt * 11) * sm(bt / 0.5), cel = has("cel_look"), x = cel ? 0.1 : 0.045;   // manos juntas, rogando
    handTo(q.LA, V(-x, y + (cel ? 0.05 : 0), 0.4), -1, Math.min(1, e), cel ? V(0.45, -1, 0) : V(1, -0.7, 0)); handTo(q.RA, V(x, y + (cel ? 0.05 : 0), 0.4), 1, Math.min(1, e), cel ? V(0.45, -1, 0) : V(1, -0.7, 0)); if (cel) palms(q); },
  clap: ({ p, q, bt, e }) => { if (p.prop) return; const cel = has("cel_look"), d = (cel ? 0.085 : 0.05) + 0.24 * Math.abs(Math.cos(bt * CLAP_W)), y = 0.46 + 0.05 * Math.sin(bt * 2.1);   // las palmas se juntan de verdad
    handTo(q.LA, V(-d, y, 0.42), -1, Math.min(1, e), cel ? V(0.6, -1, 0) : V(1, -0.7, 0)); handTo(q.RA, V(d, y, 0.42), 1, Math.min(1, e), cel ? V(0.6, -1, 0) : V(1, -0.7, 0)); if (cel) palms(q); },
  shiver: ({ p, q, t, e }) => { if (p.prop) return; const r = 0.03 * Math.sin(t * 9);   // se abraza y se frota los brazos
    if (has("clean_frame")) return hugSelf(q, Math.min(1, e), r); handTo(q.LA, V(0.25, 0.33 + r, 0.24), -1, Math.min(1, e), V(0.8, -0.8, 0.5)); handTo(q.RA, V(-0.25, 0.42 - r, 0.25), 1, Math.min(1, e), V(0.8, -0.8, 0.5)); },
  scream: ({ p, q, t, bt, e, mood }) => { const k = Math.min(1, e);
    if (mood === "angry") {   // ABRONCA: puño en alto que amenaza y el otro atrás; no las manos en la cara, que es susto
      const j = Math.max(0, Math.sin(bt * 9)); set(q.LA, 0.45 * k, -0.42 * k, -0.95 * k); if (p.prop) set(q.RA, 0.3 * k, 0.4 * k, -0.9 * k); else handTo(q.RA, V(0.62, 1.02 - 0.22 * j, 0.2 + 0.24 * j), 1, k, V(1, -0.5, -0.3)); }
    else { const w = 0.012 * Math.sin(t * 47); if (!p.prop) handTo(q.RA, at(q, 0.34, 0.13 + w, 0.24), 1, k); handTo(q.LA, at(q, -0.34, 0.13 - w, 0.24), -1, k); } },
  laugh: ({ p, q, bt, e }) => { const f = fold(bt), k = Math.min(1, e), slap = f * Math.abs(Math.sin(bt * 10));   // una mano en la barriga, la otra golpea el muslo cuando se dobla
    handTo(q.LA, V(-0.06, 0.2, 0.27), -1, k, V(1, -0.2, 0.1)); if (!p.prop) handTo(q.RA, V(mix(0.12, 0.3, f), mix(0.24, 0.02, f) + 0.14 * slap, mix(0.27, 0.27, f)), 1, k, V(1, -0.2, 0.1)); },
  kiss: ({ p, q, bt, e }) => { if (p.pair !== undefined || p.prop) return; const c = bt % 1.9, out = sm((c - 0.55) / 0.3) * (1 - sm((c - 1.5) / 0.3));   // tira un beso al público
    const m = at(q, 0.05, 0.1, 0.44); handTo(q.RA, m.lerp(V(0.46, 0.62, 0.55), out), 1, Math.min(1, e), V(1, -0.7, 0)); handTo(q.LA, V(0.02, 0.36, 0.26), -1, Math.min(1, e)); },
  hug: ({ p, q, t, bt, e }) => { if (p.prop) return; const o = 1 - sm((bt - 0.42) / 0.3), r = 0.025 * Math.sin(t * 5);   // a solas: abre los brazos y se abraza a sí mismo
    if (has("clean_frame")) { if (o >= 1) { handTo(q.LA, V(-0.72, 0.62, 0.3), -1, Math.min(1, e), V(0.8, -0.8, 0.5)); handTo(q.RA, V(0.72, 0.62, 0.3), 1, Math.min(1, e), V(0.8, -0.8, 0.5)); return; } return hugSelf(q, Math.min(1, e), 0.4 * r, o); }
    handTo(q.LA, V(0.24, 0.36 + r, 0.25).lerp(V(-0.72, 0.62, 0.3), o), -1, Math.min(1, e), V(0.8, -0.8, 0.5)); handTo(q.RA, V(-0.24, 0.44 - r, 0.26).lerp(V(0.72, 0.62, 0.3), o), 1, Math.min(1, e), V(0.8, -0.8, 0.5)); },
  hang: ({ p, q, e }) => { if (!p.pole) return;   // agarrado a la farola con las dos manos, una encima de otra, por delante de la cara
    q.body.updateMatrix(); q.torso.updateMatrix(); const M = q.body.matrix.clone().multiply(q.torso.matrix).invert();
    ([[q.LA, -1, -0.1], [q.RA, 1, 0.1]] as const).forEach(([A, sd, x]) => handTo(A, V(x, POLE_GRIP[0], POLE_GRIP[1] - 0.05).applyMatrix4(M), sd, Math.min(1, e), V(0.9, -0.5, 0.1))); },
  grab: ({ p, q, t, bt, e }) => {   // COGER SIN QUE SE VEA QUÉ (25-12-2026, «YOU STEAL», «YOU TAKE»: levantaba un poco la mano y se quedaba quieto): dedos que se acercan, zarpazo, y al pecho mirando a los lados
    if (p.prop || p.pair !== undefined || !has("cel_look")) return; const k = Math.min(1, e), c = bt % 2.9, out = sm(c / 0.3) * (1 - sm((c - 0.62) / 0.12)), hug = sm((c - 0.62) / 0.14) * (1 - sm((c - 2.6) / 0.26)), w = 0.035 * Math.sin(t * 24) * out, look = Math.sign(Math.sin((c - 0.8) * 4.1)) * sm((c - 0.85) / 0.12) * (1 - sm((c - 2.4) / 0.2));
    q.torso.rotation.x += (0.27 * out - 0.02 * hug) * k; q.head.rotation.x -= 0.14 * out * k; q.head.rotation.y += 0.42 * look; q.torso.position.y -= 0.02 * hug;
    const go = (sd: number, reach: THREE.Vector3, keep: THREE.Vector3) => { const A = sd < 0 ? q.LA : q.RA; handTo(A, V(0.27 * sd, 0.3, 0.32).lerp(reach, out).lerp(keep, hug), sd, k, V(0.9, -0.7, -0.1)); grip(A, hug > 0.5 ? "grip" : "claw"); };
    go(1, V(0.17, 0.62 + w, 0.8), V(-0.1, 0.4, 0.29)); go(-1, V(-0.2, 0.52 - w, 0.68), V(0.1, 0.3, 0.31)); },
  punch: ({ p, q, bt, e }) => {   // BOXEA CON EL AIRE (25-12-2026): a solas los puños no salían del pecho. Izquierda, derecha, izquierda y gancho, con todo el cuerpo detrás
    if (p.swat && has("cel_look")) {   // MANOTAZO (27-12-2026, F-06): coge impulso al otro lado, barre con el brazo de la mesita y le da justo cuando se rompe (Cartoon.SMASH_AT); luego lo deja abierto y lo baja
      const s = p.swat, R = s > 0, A = R ? q.RA : q.LA, B = R ? q.LA : q.RA, w = sm(bt / 0.13) * (1 - sm((bt - 0.15) / 0.1)), h = sm((bt - 0.15) / 0.1), out = 1 - sm((bt - 0.8) / 0.4);
      q.torso.rotation.y += s * (-0.35 * w + 0.4 * h * out); q.torso.rotation.z += -s * 0.16 * h * out; q.torso.rotation.x += 0.08 * h * out; q.head.rotation.y += s * (0.35 * h * out);
      handTo(A, V(-0.12 * s, 0.62, 0.42).lerp(V(0.92 * s, 0.56, 0.1), h).lerp(V(0.36 * s, 0.1, 0.22), 1 - out), R ? 1 : -1, 1, V(0.6, 0.2, -0.6), 1, 1.35); handTo(B, V(-0.3 * s, 0.34, 0.3), R ? -1 : 1, 1, V(0.8, -0.8, -0.2)); grip(B, "fist"); return; }
    if (p.prop || p.pair !== undefined || !has("cel_look")) return; const k = Math.min(1, e), { x, i } = jab(bt), n = ((i % 4) + 4) % 4, hook = n === 3, R = n === 1 || hook, s = R ? 1 : -1, bob = Math.abs(Math.sin(bt * 7.2));
    q.torso.rotation.y += (R ? -0.42 : 0.3) * x; q.torso.rotation.x += (hook ? -0.12 : 0.17) * x; q.torso.position.y += 0.02 * bob; q.head.rotation.y += (R ? 0.52 : -0.12) * x + 0.12 * k;   // el hombro del puño va por delante y la cara, siempre a la vista
    const g = (sd: number) => V(0.17 * sd, 0.6 + 0.02 * bob, 0.36), hit = hook ? V(0.12, mix(0.24, 1.14, x), 0.56) : V(0.02 * s, 0.74, 0.92); handTo(q.LA, R ? g(-1) : g(-1).lerp(hit, x), -1, k, V(0.8, -0.8, -0.2), 1, 1.4); handTo(q.RA, R ? g(1).lerp(hit, x) : g(1), 1, k, V(0.8, -0.8, -0.2), 1, 1.4); grip(q.LA, "fist"); grip(q.RA, "fist"); },
  phone: ({ p, q, t, bt, e, mood, who }) => {   // AL TELÉFONO (25-12-2026): el brazo libre colgaba quieto todo el plano. Habla con la mano, se la pone en la cadera o se tapa el otro oído, y va cambiando
    if (!has("cel_look") || p.pair !== undefined || q.inLeft) return; const k = Math.min(1, e), S = 1.9, i = Math.floor(bt / S), u = bt - i * S, m = sm(u / 0.3), g = Math.sin(t * 5.4), n = noise(t * 1.3, who + 3);
    const WAYS = mood === "angry" || mood === "evil" ? ["jab", "hip", "jab"] : mood === "scared" || mood === "shock" || mood === "sad" || mood === "cry" ? ["cheek", "talk", "ear"] : mood === "confused" || mood === "disgust" ? ["ear", "talk", "ear"] : ["talk", "hip", "talk", "ear"], way = (j: number) => WAYS[(((j + who) % WAYS.length) + WAYS.length) % WAYS.length];
    const where = (w: string): [THREE.Vector3, THREE.Vector3, Grip] => w === "hip" ? [V(-0.4, 0.08, 0.08), V(1, 0.12, -0.28), "fist"] : w === "ear" ? [at(q, -0.37, 0.16, 0.12), V(1, -0.15, -0.1), "one"] : w === "cheek" ? [at(q, -0.27, 0.08 + 0.01 * g, 0.32), V(0.7, -1, 0.1), "open"]
      : w === "jab" ? [V(-0.52, 0.52 + 0.1 * Math.max(0, g), 0.46 + 0.08 * Math.max(0, g)), V(0.9, -0.8, -0.2), "point"] : [V(-(0.46 + 0.1 * n), 0.4 + 0.1 * g, 0.38 + 0.05 * n), V(0.9, -0.8, -0.2), "open"];
    const [a0, a1, a2] = where(way(i)), z = where(way(i - 1)); handTo(q.LA, i > 0 ? z[0].lerp(a0, m) : a0, -1, k, i > 0 ? z[1].lerp(a1, m) : a1, 1.14); grip(q.LA, m > 0.5 || i === 0 ? a2 : z[2]); },
  write: ({ q, e }) => { handTo(q.LA, V(-0.1, 0.26, 0.4), -1, Math.min(1, e) * 0.6, V(1, -0.6, 0)); },
  // --- 25-12-2026 (vídeos del día de Navidad): lo que hacían de pie con los brazos caídos
  inspect: ({ q, bt, e }) => {   // MIRAR POR DEBAJO: levanta lo que lleva por encima de los ojos, le da la vuelta (uprightProps, flipK) y lo mira desde abajo
    const sd = q.inLeft ? -1 : 1, A = q.inLeft ? q.LA : q.RA, B = q.inLeft ? q.RA : q.LA, k = Math.min(1, e), w = 0.02 * Math.sin(bt * 3.1); q.head.rotation.x -= 0.2 * k; q.head.rotation.z -= 0.07 * sd * k;
    handTo(A, V(0.56 * sd, 1.14 + w, 0.4), sd, k, V(1, -0.6, -0.1)); handTo(B, V(-0.2 * sd, 0.5 + w, 0.42), -sd, k, V(1, -0.6, -0.1)); },
  ears: ({ p, q, t, e }) => { const k = Math.min(1, e), w = 0.012 * Math.sin(t * 31), top = !!(q as { raccoon?: boolean }).raccoon;   // SE TAPA LOS OÍDOS («it's loud»): las palmas en las orejas, encogido
    q.head.rotation.x += 0.12 * k; q.head.rotation.z += 0.05 * Math.sin(t * 7) * k; const y = top ? 0.42 : 0.27; for (const sd of [-1, 1]) { const A = sd < 0 ? q.LA : q.RA; if (sd > 0 && p.prop) { carry(A, 1); continue; } handTo(A, at(q, 0.33 * sd, y - sd * w, 0.05), sd, k, V(1, -0.3, -0.15), 1, 1.35); palmTo(q, A, "flat", V(-sd, 0, 0)); }   // las dos palmas en las orejas: se quedaban en el aire, delante de la barba (28-12-2026)
    },
  listen: ({ p, q, t, e }) => { const k = Math.min(1, e), sd = p.prop ? -1 : 1, A = sd > 0 ? q.RA : q.LA, B = sd > 0 ? q.LA : q.RA, top = !!(q as { raccoon?: boolean }).raccoon;   // AFINAR EL OÍDO (2-1-2027): la mano en pantalla detrás de una oreja, la cabeza ladeada hacia ese lado y quieto, atento
    if (p.prop) carry(q.RA, 1); q.head.rotation.z -= 0.13 * sd * k; q.head.rotation.y -= 0.1 * sd * k; q.torso.rotation.z -= 0.05 * sd * k; handTo(A, at(q, 0.4 * sd, (top ? 0.42 : 0.25) + 0.006 * Math.sin(t * 2.1), 0.12), sd, k, V(1, -0.5, -0.1), 1, 1.35); palmTo(q, A, "flat", V(-0.25 * sd, 0.25, 1), 1); if (!p.prop) handTo(B, V(-0.3 * sd, 0.05, 0.1), -sd, k, V(-sd, 0.1, -0.3)); },
  work: ({ p, q, bt, e }) => {   // MANOS A LA OBRA: las dos manos se turnan sobre la mesa (envolver, amasar, montar, teclear)
    const k = Math.min(1, e), a = bt * WORK_W, one = (A: BodyParts["LA"], sd: number, f: number) => handTo(A, V(sd * (0.15 + 0.1 * Math.cos(a * 0.5 + f)), 0.2 + 0.11 * Math.max(0, Math.sin(a + f)), 0.45 + 0.05 * Math.sin(a * 0.5 + f)), sd, k, V(1, -0.5, -0.15));
    one(q.LA, -1, 0); if (!p.prop) one(q.RA, 1, Math.PI); q.head.rotation.x += 0.07 * k; },
  hammer: ({ q, bt, e }) => {   // MARTILLAZOS: lo levanta despacio y lo deja caer con todo el cuerpo; la otra mano sujeta el clavo. 27-12-2026 (F-12): el antebrazo baja del todo, que es lo que tumba el martillo; antes golpeaba el aire con la cabeza hacia arriba
    const k = Math.min(1, e), A = q.inLeft ? q.LA : q.RA, B = q.inLeft ? q.RA : q.LA, sd = q.inLeft ? -1 : 1, up = hammerUp(bt); q.torso.rotation.x += (0.2 - 0.26 * up) * k; q.head.rotation.x += (0.1 + 0.06 * up) * k;
    handTo(A, V(sd * mix(0.24, 0.42, up), mix(0.16, 1.0, up), mix(0.52, 0.16, up)), sd, k, V(1, 0.1, -0.7)); handTo(B, V(-sd * 0.06, 0.02, 0.5), -sd, k, V(1, -0.3, -0.2)); },
  sprinkle: ({ q, bt, e }) => {   // ECHAR SAL: el salero boca abajo a la altura del pecho, a sacudidas, con la otra mano debajo
    const sd = q.inLeft ? -1 : 1, A = q.inLeft ? q.LA : q.RA, B = q.inLeft ? q.RA : q.LA, k = Math.min(1, e), w = 0.05 * Math.sin(bt * SALT_W); handTo(A, V(0.27 * sd, 0.72 + w, 0.5), sd, k, V(1, -0.6, -0.1)); handTo(B, V(0.02 * sd, 0.22, 0.46), -sd, k, V(1, -0.6, 0)); },
  cradle: ({ p, q, bt, e }) => {   // MECER (26-12-2026, «you hold it like a newborn»): el cuerpo se balancea de un pie a otro, la cabeza ladeada y la mirada en lo que lleva en brazos
    const k = Math.min(1, e), w = Math.sin(bt * ROCK_W); q.body.rotation.z += 0.045 * w * k; q.torso.rotation.z += 0.075 * w * k; q.torso.rotation.y += 0.13 * w * k; q.torso.position.y += 0.012 * Math.abs(w) * k; q.head.rotation.x += 0.13 * k; q.head.rotation.z += (0.13 - 0.06 * w) * k;
    if (!p.prop && has("clean_frame") && q.RA?.sh && q.LA?.sh) { const y = q.RA.sh.position.y; handTo(q.LA, V(0.06, y - 0.3 + 0.008 * w, 0.27), -1, k, V(1, -0.4, 0)); handTo(q.RA, V(-0.05, y - 0.2 + 0.008 * w, 0.3), 1, k, V(1, -0.4, 0)); palmTo(q, q.LA, "flat", V(-0.15, 0.1, -1), 1); palmTo(q, q.RA, "flat", V(0.15, 0.1, -1), 1); } },   // sin nada que mecer, las dos manos en el corazón (30-12-2026: se quedaba con los brazos caídos); lo que tenga delante lo coge Clutch.ts
  zip: ({ q, t, e }) => {   // PELEARSE CON LA CREMALLERA: una mano sujeta el bajo de la chaqueta y la otra va con el tirador, que no sube ni baja (1-1-2027)
    const k = Math.min(1, e), y = zipAt(t); q.head.rotation.x += 0.24 * k; handTo(q.RA, V(0.09, y - 0.03, 0.47), 1, k, V(1, -0.1, 0.1)); handTo(q.LA, V(-0.17, 0.2, 0.44), -1, k, V(1, -0.2, 0)); },
  finger_pull: ({ q, bt, e }) => {   // TIRAR CON UN DEDO: engancha el tirador y lo trae hacia sí sin esfuerzo, con la otra mano en la cadera
    const k = Math.min(1, e), u = sm((bt - PULL_AT) / PULL_S); handTo(q.RA, V(mix(0.78, 0.5, u), mix(0.5, 0.44, u), mix(0.24, 0.52, u)), 1, k, V(0.6, -0.9, -0.1)); handTo(q.LA, V(-0.27, 0.06, 0.1), -1, k, V(1, 0.1, -0.3)); },
};
/** A qué altura del tronco (m) está el tirador de la cremallera atascada: empieza abajo, sube a tirones, se escurre y vuelta a empezar. Lo usan la chaqueta (Outfits.zipJacket) y su mano. */
export const zipAt = (t: number) => { const c = (t % 1.5) / 1.5, n = Math.floor(c * 4), f = c * 4 - n; return 0.25 + (n < 3 ? 0.09 * n + 0.09 * sm(f / 0.35) : 0.27 * (1 - sm(f / 0.3))); };
export const ROCK_W = 2.6;   // rad/s del balanceo de mecer
export const SALT_W = 19, WORK_W = 10.5, HAMMER_HZ = 2.1, PULL_AT = 0.35, PULL_S = 0.55;
/** 1 = martillo arriba, 0 = en la mesa. Cae en HAMMER_HIT (foley.py pone ahí el golpe). */
export const HAMMER_HIT = 0.72;
/** martillazos dados y segundos desde el último */
/** El martillazo, con el cuerpo YA colocado: la mano se corrige hasta que la CABEZA del martillo da en el clavo, se incline como se incline el tronco. Arriba no toca nada. */
export function hammerAt(q: BodyParts, bt: number) {
  const A = q.inLeft ? q.LA : q.RA, sd = q.inLeft ? -1 : 1, low = 1 - hammerUp(bt); if (!A || low <= 0) return;
  Object.assign(OFF, { sd: 1, gap: 9, dz: 0, dy: 0 }); const hand = armShot(A).hand.clone(), x = BENCH.x * sd + hammerNail(bt).x, nail = near(q, x, BENCH.y, BENCH.z), to = near(q, x - 0.24 * sd, 0.75, 0.17);
  for (let i = 0; i < 18; i++) { handTo(A, to, sd, 1, V(1, 0.1, -0.7)); A.el.updateWorldMatrix(true, false); to.add(nail.clone().sub(q.torso.worldToLocal(A.el.localToWorld(V(...HAMMER_HEAD)))).multiplyScalar(0.35)); }   // poco a poco: el mango es más largo que el antebrazo y cada centímetro de mano son dos de martillo
  handTo(A, hand.lerp(to, low), sd, 1, V(1, 0.1, -0.7));
}
export const hammerHits = (bt: number) => { const c = Math.max(0, bt) * HAMMER_HZ - HAMMER_HIT, n = Math.floor(c) + 1; return { n: Math.max(0, n), s: n > 0 ? (c - Math.floor(c)) / HAMMER_HZ : -1 }; };
/** El clavo que toca: tres golpes cada uno, y el siguiente sale al lado con el martillo ya arriba. `m`, los golpes que lleva; `x`, su sitio en la tabla. */
export const hammerNail = (bt: number) => { const i = Math.floor(Math.max(0, bt * HAMMER_HZ - 0.5) / 3); return { i, m: Math.min(3, Math.max(0, hammerHits(bt).n - 3 * i)), x: nailX(i) }; };
export const nailX = (i: number) => [0, -0.1, 0.1][((i % 3) + 3) % 3];
export const hammerUp = (bt: number) => { const c = (Math.max(0, bt) * HAMMER_HZ) % 1; return c < 0.6 ? sm(c / 0.6) : c < HAMMER_HIT ? 1 - Math.pow((c - 0.6) / (HAMMER_HIT - 0.6), 2) : 0; };
/** LO QUE LLEVA EN UNA MANO, CERCA Y A LA VISTA (24-12-2026, hoja con los 41 objetos): de pie, el café o el móvil colgaban junto a la rodilla y
 *  en los planos medios no se veían; hablando, el brazo del objeto se estiraba hacia un lado, y el micro y el megáfono no se acercaban a la
 *  boca. Ahora lo lleva con el codo doblado delante de la barriga, la otra mano gesticula, y al micro se le habla. Lo que cuelga (bolsas,
 *  regadera, caña, luces) sigue colgando. */
const HANG_LOW = new Set(["bag", "suitcase", "trash_bag", "watering_can", "fishing_rod", "catch_net", "pbank", "flag", "sign", "bat", "ruler", "clipboard", "selfie", "banana", "briefcase", "bucket", "golf_club", "fire_extinguisher"]);
export const SPEAK_PROPS = new Set(["mic", "megaphone"]), SPEAK_POSES = new Set(["talk", "stand", "shrug", "point", "scream", "laugh", "look"]);
const HELD_FLAT = new Set(["smartphone", "phone", "phone_light", "phone_dead", "phone_chat", "phone_call", "phone_alarm", "phone_map", "phone_photo", "phone_video", "phone_search", "phone_shop", "phone_broke", "phone_paid", "phone_love", "card", "license", "scanner", "paddle", "diploma"]);   // siguen a la mano: algo más bajos, para que se les vea la cara
export function holdOne({ p, q, t, e, open }: H, ps: string) {
  if (!p.prop || q.inLeft === undefined || q.big || HANG_LOW.has(p.prop)) return; const say = SPEAK_PROPS.has(p.prop) && SPEAK_POSES.has(ps); if (!say && ps !== "talk" && ps !== "stand") return;
  const sd = q.inLeft ? -1 : 1, A = q.inLeft ? q.LA : q.RA, free = q.inLeft ? q.RA : q.LA, k = Math.min(1, e), s = (p.fx ?? 0.5) * 9;
  if (say) handTo(A, at(q, 0.12 * sd, -0.2, 0.46), sd, k, V(0.7, -1, 0.1));
  else if (p.prop === "paddle") handTo(A, V(sd * (0.58 + 0.012 * Math.sin(t * 2.6)), 0.5 + 0.03 * Math.sin(t * 2.6 + 0.6) + 0.02 * open, 0.3), sd, k, V(0.75, -1, 0.1));   // la pala, en alto y a la vista: colgando del brazo se quedaba por debajo del plano (25-12-2026)
  else if (p.prop === "hand_fan") handTo(A, V(sd * 0.43, 0.56 + 0.02 * noise(t * 0.9, 3 + s), 0.3), sd, k, V(0.8, -1, -0.1));   // el abanico, a un lado de la cara (26-12-2026)
  else if (p.prop === "foam_finger") handTo(A, V(sd * (0.4 + 0.1 * Math.sin(t * 5.4)), 1.22, 0.1), sd, k, V(1, 0, -0.2));
  else if (/^phone_(?!light)/.test(p.prop)) handTo(A, V(sd * 0.31, 0.31 + 0.018 * noise(t * 0.9, 3 + s) + 0.02 * open, 0.44), sd, k, V(0.7, -1, -0.4));   // la pantalla que cuenta algo, a la altura del pecho y a la vista (26-12-2026)
  else handTo(A, V(sd * 0.34, (HELD_FLAT.has(p.prop) ? 0.17 : 0.27) + 0.018 * noise(t * 0.9, 3 + s) + 0.03 * open, HELD_FLAT.has(p.prop) ? 0.36 : 0.4), sd, k, V(0.7, -1, -0.4));
  if (ps === "talk" && !p.cues?.length) { const a = t * 1.5 + s; handTo(free, V(-sd * (0.36 + 0.12 * noise(a, 41)), 0.26 + 0.2 * noise(a * 1.2, 7) + 0.1 * open, 0.36 + 0.07 * noise(a, 19)), -sd, 0.9 * k, V(0.9, -0.6, -0.1)); }
}
/** PONERSE EL SOMBRERO (24-12-2026, vídeo de Papá Noel: «YOU PUT ON THE HAT» y salía ya puesto). Con las dos manos en el ala lo baja desde encima de la cabeza, se lo
 *  encaja de golpe a los DON_S y luego hace el gesto que tocaba. `donLift` = a qué altura va (unidades de la cabeza): lo usan las manos y el sombrero (Cartoon.hatPass). */
export const DON_S = 0.46;
export const donLift = (bt: number) => { const u = Math.max(0, Math.min(1, (bt - 0.12) / (DON_S - 0.12))); return 0.27 * (1 - u * u * (3 - 2 * u)); };
export function donHat({ q, bt, p }: H) {
  if (!p.don || bt > DON_S + 0.5) return; const k = 1 - sm((bt - DON_S - 0.14) / 0.3), y = 0.44 + donLift(bt), hit = bt > DON_S ? Math.exp(-(bt - DON_S) * 9) : 0; q.head.rotation.x += 0.13 * hit; q.torso.position.y -= 0.02 * hit;
  handTo(q.LA, at(q, -0.36, y, 0.14), -1, k, V(1, 0.1, -0.2)); handTo(q.RA, at(q, 0.36, y, 0.14), 1, k, V(1, 0.1, -0.2));
}
// ------------------------------------------------------------------ gestos A DOS
/** ENTRE DOS, HACIA EL OTRO (24-12-2026, vídeo real del pavo: «IT HUGS YOU» y el mapache abrazaba el aire del lado contrario; hoja de parejas:
 *  con el protagonista a la IZQUIERDA, que es su sitio, abrazar, pegar, dar y tirar iban todos hacia el otro lado). Con alguien al lado
 *  (`pair` = de qué lado está, `gap` = a cuántos metros, `wrap` = lo que abulta), el cuerpo se gira hacia él y las manos van a donde está de
 *  verdad: la espalda, la mejilla, el brazo o la palma. `yaw` = giro; `body` = tronco y piernas, antes de plantar los pies; `hands` = al final.
 *  Medidas en metros del mundo desde sus pies: x hacia la derecha de la pantalla, z hacia la cámara. */
const OFF = { sd: 1, gap: 1, dz: 0, dy: 0 };   // a quien se toca puede estar más atrás o más abajo (tumbado en un sofá): el desvío crece hacia él y las manos que se quedan en el propio cuerpo no se mueven
const near = (q: BodyParts, x: number, y: number, z: number) => { const root = q.body.parent ?? q.body, u = Math.max(0, Math.min(1, (x * OFF.sd) / Math.max(0.2, OFF.gap))); q.torso.updateWorldMatrix(true, false); const w = root.getWorldPosition(V(0, 0, 0)); w.x += x; w.y += y + OFF.dy * u; w.z += z + OFF.dz * u; return q.torso.worldToLocal(w); };
type DH = H & { sd: number; gap: number; wrap: number; k: number; cam: Arm | undefined; back: Arm | undefined; cs: number; bs: number; /** a qué altura tiene el hombro el otro: su barbilla está un palmo más arriba, y las manos que lo cogen van por debajo (28-12-2026: a mamá la sacudía por la boca) */ top: number };
type Duo = { yaw: number; body?: (h: DH) => number | void; hands: (h: DH) => void };   // `body` devuelve cuánto se echa la cadera hacia un lado (los pies siguen plantados)
const duoOf = (h: H): DH => { const sd = Math.sign(h.p.pair ?? 1) || 1, L = sd > 0; Object.assign(OFF, { sd, gap: h.p.gap ?? 0.95, dz: h.p.dz ?? 0, dy: h.p.dy ?? 0 }); return { ...h, sd, gap: h.p.gap ?? 0.95, wrap: h.p.wrap ?? 0.27, k: Math.min(1, h.e), cam: L ? h.q.LA : h.q.RA, back: L ? h.q.RA : h.q.LA, cs: L ? -1 : 1, bs: L ? 1 : -1, top: (h.p as { sh?: number }).sh || 1 }; };   // cam = brazo del lado de la cámara
export const DUO: Record<string, Duo> = {
  /** ABRAZO: un brazo por delante y otro por la espalda del otro, la cabeza en su hombro, y cada poco aprieta. */
  hug: { yaw: 0.78, body: ({ q, sd, k, bt }) => { const sq = Math.max(0, Math.sin(bt * 3.1)); q.torso.rotation.x += (0.06 + 0.05 * sq) * k; q.head.rotation.z -= sd * 0.17 * k; if (has("clean_frame")) q.head.rotation.y -= sd * 0.62 * k; },   // mejilla con mejilla y las dos caras al público: la nariz y la visera de uno iban por dentro de la cara del otro
    hands: ({ q, sd, gap, wrap, k, cam, back, cs, bs, bt, top }) => { const sq = 0.05 * Math.max(0, Math.sin(bt * 3.1));
      // el brazo de atrás, POR DETRÁS (1-1-2027): apuntaba dentro de la espalda del otro y, al apartarlo de su cuerpo, salía por delante (dos brazos de sonámbulo) o por encima de su cabeza
      if (has("clean_frame")) { const up = sd < 0 ? 0.08 : -0.03; q.torso.userData.rear = bs; handTo(back, near(q, sd * (gap + 0.08), top - 0.1, -(0.2 + 0.5 * wrap)), bs, k, V(0.8, -0.6, -0.5), 1, HUG_STRETCH); handTo(cam, near(q, sd * (gap + 0.13 - sq), top - 0.15 + up, 0.74 * wrap + 0.05), cs, k, V(0.6, -1, 0.5), 1, HUG_STRETCH); palmW(cam, "flat", V(-sd * 0.5, 0, -0.85)); return; }
      if (has("cel_look")) {   // RODEANDO al otro (25-12-2026): a la altura de la cara y sin llegar, las manos le tapaban la barbilla. Ahora van a la cintura y a la espalda, con el brazo de goma, y uno pasa por encima del otro
        const up = sd < 0 ? 0.09 : -0.02, z = 0.74 * wrap + 0.05; handTo(back, near(q, sd * (gap + 0.04), 1.0, -wrap * 0.7), bs, k, V(0.8, -0.5, 0.3), 1, HUG_STRETCH); handTo(cam, near(q, sd * (gap + 0.15 - sq), 0.83 + up, z), cs, k, V(0.6, -1, 0.5), 1, HUG_STRETCH); palmW(cam, "flat", V(-sd * 0.5, 0, -0.85)); return; }
      handTo(back, near(q, sd * (gap + 0.05), 1.12, -wrap * 0.8), bs, k, V(0.8, -0.5, 0.3)); handTo(cam, near(q, sd * (gap + 0.12 - sq), 0.98, wrap + 0.05), cs, k, V(0.6, -1, 0.5)); } },
  /** BESO en la mejilla: manos en los hombros del otro, se estira y sube un pie por detrás. */
  kiss: { yaw: 0.6, body: ({ q, k, bt }) => { const u = sm((bt - 0.18) / 0.3) * (1 - sm((bt - 1.5) / 0.4)); q.torso.rotation.x += 0.13 * u * k; q.head.rotation.x -= 0.08 * u; },
    hands: ({ q, sd, gap, k, cam, back, cs, bs, bt, top }) => { const cl = has("clean_frame"); handTo(back, near(q, sd * (gap - (cl ? 0.2 : 0.12)), cl ? top - 0.03 : 1.13, -0.08), bs, k, V(0.8, -0.6, 0.2)); handTo(cam, near(q, sd * (gap - (has("cel_look") ? 0.1 : 0.17)), cl ? top - 0.14 : has("cel_look") ? 0.93 : 1.08, 0.22), cs, k, V(0.6, -1, 0.4)); if (has("cel_look")) palmW(cam, "flat", V(sd * 0.35, 0, -0.9));   // en el brazo del otro, no en su barbilla
      const pop = sm((bt - 0.32) / 0.2) * (1 - sm((bt - 1.5) / 0.3)), leg = sd > 0 ? q.L : q.R; leg.knee.rotation.x += 1.25 * pop; leg.hip.rotation.x += 0.16 * pop; } },
  /** PUÑETAZO: guardia alta y golpes que llegan a la cara del otro, uno con cada mano y con todo el cuerpo detrás. */
  punch: { yaw: 0.85, body: ({ q, sd, k, bt }) => { const { x, i } = jab(bt); q.torso.rotation.y += sd * (i % 2 ? -0.3 : 0.62) * x; q.torso.rotation.x += (0.1 + 0.14 * x) * k; return sd * (i % 2 ? 0.1 : 0.17) * x; },   // el hombro del puño va por delante
    hands: ({ q, sd, gap, k, cam, back, cs, bs, bt, top }) => { const { x, i } = jab(bt), g1 = near(q, sd * 0.3, 1.1, 0.25), g2 = near(q, sd * 0.27, 1.17, 0.0), hit = (z: number) => near(q, sd * (gap - 0.14), has("clean_frame") ? top + 0.24 : 1.22, z);
      handTo(cam, i % 2 ? g1 : g1.lerp(hit(0.14), x), cs, k, V(0.8, -0.7, -0.2)); handTo(back, i % 2 ? g2.lerp(hit(0.03), x) : g2, bs, k, V(0.8, -0.7, -0.2)); } },
  /** DAR: se lo ofrece con el brazo estirado hacia el otro y espera, insistiendo un poco. */
  give: { yaw: 0.62, body: ({ q, k, bt }) => { q.torso.rotation.x += (0.1 + 0.03 * Math.sin(bt * 4.2)) * k; },
    hands: ({ p, q, sd, gap, k, cam, back, cs, bs, bt }) => { const d = Math.min(0.62, gap * 0.58) + 0.03 * Math.sin(bt * 4.2), y = 0.95 + 0.02 * Math.sin(bt * 4.2 + 1); if (q.big) { const x = Math.min(0.5, gap * 0.5) + 0.02 * Math.sin(bt * 4.2); handTo(cam, near(q, sd * (x - 0.07), y - 0.13, 0.37), cs, k, V(0.9, -0.8, 0)); handTo(back, near(q, sd * (x + 0.05), y - 0.13, 0.1), bs, k, V(0.9, -0.8, 0)); const root = q.body.parent; if (root) root.userData.bigDuo = true; return; }
      const mine = p.prop && q.inLeft !== undefined ? (q.inLeft ? -1 : 1) : cs, A = mine < 0 ? q.LA : q.RA, B = mine < 0 ? q.RA : q.LA; const back0 = p.gave === undefined ? 0 : sm((p.gave - 0.12) / 0.3);   // entregado: retira la mano; se le quedaba estirada encima de los billetes del otro (F-08)
      handTo(A, near(q, sd * d, y, 0.24).lerp(near(q, sd * 0.2, 0.8, 0.27), back0), mine, k, V(0.7, -1, 0)); handTo(B, near(q, sd * 0.14, 0.9, 0.27), -mine, k * 0.9, V(1, -0.6, 0)); } },
  /** QUITAR: echa mano a lo que tiene el otro y tira hacia sí, una y otra vez. */
  grab: { yaw: 0.72, body: ({ q, sd, k, bt }) => { const w = tug(bt); q.torso.rotation.x += (0.2 - 0.36 * w) * k; return -sd * 0.08 * w; },
    hands: ({ q, sd, gap, k, cam, back, cs, bs, bt }) => { const d = mix(gap - 0.24, gap * 0.52, tug(bt)); if (q.big && q.body.parent) q.body.parent.userData.bigDuo = true;   // lo grande, entre las dos manos
       handTo(cam, near(q, sd * d, 0.94, 0.3), cs, k, V(0.8, -0.8, 0)); handTo(back, near(q, sd * d, 0.98, 0.1), bs, k, V(0.8, -0.8, 0)); } },
  /** TIRAR DEL OTRO: agarrado a su brazo con las dos manos, echado hacia atrás y a tirones. */
  pull: { yaw: 0.8, body: ({ q, sd, k, bt }) => { const w = tug(bt); q.torso.rotation.x = -(0.2 + 0.13 * w) * k; q.head.rotation.x += 0.17 * k; return -sd * (0.05 + 0.07 * w) * k; },
    hands: ({ p, q, sd, gap, k, cam, back, cs, bs }) => { if (p.tug) { const m = sd * gap * 0.5; handTo(cam, near(q, m + sd * 0.09, 0.93, 0.24), cs, k, V(0.6, -1, 0), 1, 1.6); handTo(back, near(q, m + sd * 0.02, 0.88, 0.14), bs, k, V(0.6, -1, 0), 1, 1.6); return; }   // tiran los dos: agarrados en medio; cada uno tiraba del aire (F-08)
      handTo(cam, near(q, sd * (gap - 0.2), 0.9, 0.24), cs, k, V(0.6, -1, 0)); handTo(back, near(q, sd * (gap - 0.28), 0.84, 0.12), bs, k, V(0.6, -1, 0)); } },
  /** SACUDIR: agarrado a los hombros del otro con las dos manos, adelante y atrás deprisa; si el otro está tumbado, echado encima de él. */
  shake: { yaw: 0.85, body: ({ p, q, sd, k, bt }) => { const w = Math.sin(bt * SHAKE_W); q.torso.rotation.x += (0.16 + 0.09 * w + 0.5 * Math.max(0, -(p.dy ?? 0))) * k; q.head.rotation.x -= 0.1 * k; return sd * 0.05 * w * k; },
    hands: ({ q, sd, gap, k, cam, back, cs, bs, bt, top }) => { const d = gap - 0.17 + 0.07 * Math.sin(bt * SHAKE_W); if (has("clean_frame")) { handTo(cam, near(q, sd * (d + 0.1), top - 0.13, 0.26), cs, k, V(0.7, -1, 0)); handTo(back, near(q, sd * (d - 0.05), top - 0.05, 0.0), bs, k, V(0.7, -1, 0)); return; }   // de los hombros, por debajo de la barbilla
      handTo(cam, near(q, sd * d, 1.07, 0.2), cs, k, V(0.7, -1, 0)); handTo(back, near(q, sd * (d + 0.02), 1.1, -0.03), bs, k, V(0.7, -1, 0)); } },
  /** EMPUJÓN: toma impulso y le planta las dos manos en el pecho. */
  shove: { yaw: 0.85, body: ({ q, sd, bt, wrap }) => { const x = wrap === 0 ? strain(bt) : push(bt); q.torso.rotation.x += -0.12 * (1 - x) + (wrap === 0 ? 0.4 : 0.26) * x; if (wrap === 0) q.head.rotation.x -= 0.16 * x; return sd * 0.13 * x; },
    hands: ({ q, sd, gap, wrap, k, cam, back, cs, bs, bt, top }) => { const d = wrap === 0 ? mix(0.4, gap + 0.02, strain(bt)) : mix(0.22, gap - 0.2, push(bt)); if (wrap !== 0) k *= 1 - sm((bt - 0.72) / 0.36);   // ya le ha empujado: baja los brazos; se quedaba dos segundos con ellos estirados (F-17)
      const y = wrap === 0 || !has("clean_frame") ? 1.03 : top - 0.12; handTo(cam, near(q, sd * d, y, 0.2), cs, k, V(1, -0.5, -0.2)); handTo(back, near(q, sd * d, y + 0.02, 0.0), bs, k, V(1, -0.5, -0.2)); } },
  /** CHOCA ESOS CINCO: la mano atrás, palmada arriba en medio de los dos, y puño de celebración. */
  high_five: { yaw: 0.55, body: ({ q, bt }) => { const c = five(bt); q.torso.rotation.x += -0.1 * c.wind + 0.06 * c.hit; q.body.position.y += 0.02 * c.hit; q.head.rotation.x -= 0.08 * c.hit; },
    hands: ({ p, q, sd, gap, cam, back, cs, bs, bt }) => { const c = five(bt), A = p.prop && q.inLeft === (back === q.LA) ? cam : back, a = A === back ? bs : cs, B = A === back ? cam : back, b = A === back ? cs : bs;
      const up = near(q, sd * mix(0.2, gap * 0.5, c.hit), mix(1.34, 1.44, c.hit), mix(0.1, 0.2, c.hit)), pump = near(q, sd * 0.33, 0.98 + 0.13 * Math.max(0, Math.sin(bt * 11)), 0.3); handTo(A, up.lerp(pump, c.end), a, 1, V(1, -0.6, 0)); if (!p.prop) handTo(B, near(q, -sd * mix(0.12, 0.3, c.end), 0.86 + 0.13 * c.end * Math.max(0, Math.sin(bt * 11)), 0.26), b, 0.85, V(1, -0.5, 0)); } },
  /** APRETÓN DE MANOS: las dos manos en medio, arriba y abajo. */
  handshake: { yaw: 0.6, body: ({ q, k }) => { q.torso.rotation.x += 0.08 * k; },
    hands: ({ p, q, sd, gap, k, cam, cs, back, bs, t, bt }) => { const y = 0.93 + 0.055 * Math.sin(t * 10) * (0.35 + 0.65 * Math.exp(-Math.max(0, bt - 1.1) * 1.6));
      if (!has("clean_frame")) { handTo(back, near(q, sd * gap * 0.5, y, 0.2), bs, k, V(0.6, -1, 0)); if (!p.prop) handTo(cam, near(q, sd * (gap * 0.5 - 0.07), y - 0.07, 0.27), cs, k * sm((bt - 0.7) / 0.35), V(0.6, -1, 0.2)); return; }
      // PALMA CON PALMA (1-1-2027: eran dos puños con los nudillos pegados, y con la otra mano encima, cuatro). Los dos dan la derecha: la del de la izquierda va por delante y enseña el dorso; la del otro, por detrás, con la palma hacia ella y el pulgar por encima
      const A = sd > 0 ? cam : back, z = sd > 0 ? 0.27 : 0.2; handTo(A, near(q, sd * (gap * 0.5 + 0.05), y, z), sd > 0 ? cs : bs, k, V(0.6, -1, 0.1), 1, 1.35); if (k > 0.5) palmW(A, "grip", V(0, 0.12, sd > 0 ? -1 : 1), true); } },
  /** CUCHICHEAR: se inclina a la oreja del otro con la mano de pantalla en la boca. */
  whisper: { yaw: 0.5, body: ({ q, sd, k, t }) => { const near1 = has("clean_frame") ? 0.09 : 0.13; q.torso.rotation.z -= sd * near1 * k; q.torso.rotation.x += 0.05 * k; q.head.rotation.z -= sd * near1 * k; q.head.rotation.y += sd * 0.1 * k; q.head.rotation.x += 0.02 * Math.sin(t * 9); },
    hands: ({ p, q, sd, k, cam, cs, back, bs }) => { const cl = has("clean_frame"); handTo(cam, cl ? at(q, -sd * 0.215, 0.09, 0.4) : at(q, sd * 0.2, 0.24, 0.45), cs, k, V(0.5, -1, 0.2)); if (cl) { palmW(cam, "flat", V(sd * 0.9, 0, 0.1), true); if (!p.prop) handTo(back, near(q, sd * 0.1, 0.8, 0.32), bs, 0.8 * k, V(1, -0.5, 0)); return; }   /* 28-12-2026: de pantalla AL LADO de la boca, por fuera: encima, le tapaba la nariz y parecía que olía mal */   /* de pantalla junto a SU boca: más allá, al preso le tapaba los ojos a Earl (26-12-2026) */ if (has("cel_look")) palmW(cam, "flat", V(sd * 0.75, 0, -0.6));   /* junto a la boca (26-12-2026: quedaba en el pecho del otro) */ if (!p.prop) handTo(back, near(q, sd * 0.1, 0.86, 0.32), bs, 0.8 * k, V(1, -0.5, 0)); } },
  /** PALMADITA en la espalda o en el hombro: consuela o da la enhorabuena. */
  pat: { yaw: 0.55, body: ({ q, sd, k }) => { q.head.rotation.z -= sd * 0.08 * k; },
    hands: ({ p, q, sd, gap, wrap, k, cam, back, cs, bs, bt }) => { const d = Math.abs(Math.sin(bt * 7.5)); void wrap; const { top, sh } = p as { top?: number; sh?: number };   // `sh`: a qué altura tiene el hombro el otro (26-12-2026: a Gary le ponía la mano en la boca)
      handTo(back, top ? near(q, sd * (gap - 0.04), top + 0.15 + 0.07 * d, -0.06) : sh ? near(q, sd * (gap - (has("clean_frame") ? 0.25 : 0.19)), sh + (has("clean_frame") ? -0.02 : 0.05) + 0.05 * d, has("clean_frame") ? 0.1 : 0.03) /* 27-12-2026: con estas cabezas, encima del hombro está el moflete: a su padre le tapaba la cara mientras lloraba. En el hombro por fuera, por debajo de la barbilla */ : near(q, sd * (gap - 0.2), 1.13 + 0.1 * d, 0.1), bs, k, V(0.8, -0.6, 0)); if (sh && has("cel_look")) palmW(back, "flat", V(sd * 0.25, -1, 0.1)); if (!p.prop) handTo(cam, near(q, -sd * 0.1, 0.84, 0.34), cs, 0.85 * k, V(1, -0.3, -0.2)); } },
};
/** SUJETAR LA PUERTA (25-12-2026, «you're holding the door for a guy»: la puerta estaba abierta sola y él, a su lado, señalando). Con `holds` la
 *  mano derecha está siempre agarrada al tirador, haga lo que haga el resto: lo que se hacía con esa mano pasa a la otra. HOLD = dónde queda el
 *  tirador de la puerta (m, desde sus pies; el sitio lo coloca con `near` y `nz`). */
export const HOLD: [number, number, number] = [0.555, 0.98, 0.075], TO_LEFT = new Set(["wave", "point", "give", "grab", "phone", "thumbs_up", "punch", "salute", "drink", "eat", "scream", "finger_pull"]);
export function holdDoor(H: { q: BodyParts; bt: number }, ps: string) {
  const { q } = H; if (!q.RA?.sh || !q.LA?.sh) return;
  if (TO_LEFT.has(ps)) ([[q.RA.sh, q.LA.sh], [q.RA.el, q.LA.el]] as const).forEach(([r, l]) => l.quaternion.set(r.quaternion.x, -r.quaternion.y, -r.quaternion.z, r.quaternion.w));
  Object.assign(OFF, { sd: 1, gap: 9, dz: 0, dy: 0 }); handTo(q.RA, near(q, HOLD[0], HOLD[1], HOLD[2]), 1, 1, V(0.7, -1, -0.2)); q.RA.el.userData.held = true;
}
/** Golpes de `punch`: x = cuánto ha salido el puño (sale en 0,07 s y vuelve despacio), i = número de golpe. Lo usa también el golpe de sonido y quien lo recibe. */
export const SHAKE_W = 15;
/** Lo que se mueve el que recibe el gesto (rad, + = hacia el lado del que se lo hace): con `shake` va y viene, el puñetazo y el empujón lo echan atrás. */
export const rocked = (pose: string, bt: number) => { const on = sm(bt / 0.15); if (pose === "shake") return 0.13 * on * Math.sin(bt * SHAKE_W - 0.7); if (pose === "pull" || pose === "grab") return 0.1 * tug(bt); if (pose === "punch") { const j = jabHit(bt); return j < 0 ? 0 : -0.2 * Math.exp(-j * 6) * Math.cos(j * 11); }
  if (pose === "shove") { const u = bt - SHOVE_AT; return u < 0 ? 0 : -0.22 * Math.exp(-u * 3) * Math.cos(u * 8); } if (pose === "hug") return 0.045 * on * (1 + 0.6 * Math.max(0, Math.sin(bt * 3.1))); if (pose === "pat") return -0.02 * Math.abs(Math.sin(bt * 7.5)); return 0; };
export const JAB_HZ = 2.3;
export const jab = (bt: number) => { const c = Math.max(0, bt - 0.12) * JAB_HZ, i = Math.floor(c), u = c - i; return { x: bt < 0.12 ? 0 : u < 0.16 ? sm(u / 0.16) : u < 0.34 ? 1 : 1 - sm((u - 0.34) / 0.5), i }; };
export const tug = (bt: number) => { const u = (Math.max(0, bt) % 0.95) / 0.95; return sm((u - 0.3) / 0.18) * (1 - sm((u - 0.72) / 0.26)); };
export const JAB_T0 = 0.12 + 0.16 / JAB_HZ;   // s: cuándo llega el primer puñetazo
/** Segundos desde el último puñetazo que ha llegado (o desde el último de cada `every`); −1 si aún no ha llegado ninguno. */
export const jabHit = (bt: number, every = 1) => { const n = Math.floor((bt - JAB_T0) * JAB_HZ); return n < 0 ? -1 : bt - JAB_T0 - (n - (n % every)) / JAB_HZ; };
export const SHOVE_AT = 0.26;
/** Empujar una COSA (la puerta de la cafetería, 25-12-2026): no es un golpe y ya, sigue empujando a tirones con todo el cuerpo. */
const strain = (bt: number) => sm((bt + 0.1) / 0.2) * (0.9 + 0.1 * Math.sin(bt * 8.5));
const push = (bt: number) => sm((bt - 0.14) / (SHOVE_AT - 0.14)) * (1 - 0.85 * sm((bt - 0.72) / 0.4));
export const FIVE_AT = 0.42;   // s: cuándo suena la palmada
const five = (bt: number) => ({ wind: sm(bt / 0.2) * (1 - sm((bt - 0.28) / 0.12)), hit: sm((bt - 0.28) / (FIVE_AT - 0.28)) * (1 - sm((bt - 0.8) / 0.25)), end: sm((bt - 0.85) / 0.3) });
/** Gestos de contacto que, si no hay nadie al lado, se hacen de otra manera. */
const fold = (bt: number) => { const u = (Math.max(0, bt) % 2.3) / 2.3; return sm((u - 0.42) / 0.12) * (1 - sm((u - 0.86) / 0.12)); };

/** El pinchazo de la espalda: `x` = segundos desde que da (negativo = aún enderezándose), `bend` = cuánto está doblado. Da en la palabra fuerte de la voz y vuelve cada dos segundos largos. */
export const SORE_S = 2.2, SORE_AT = 0.5;
export function sorePain(bt: number) { const x = onVoice(Math.max(0, bt), SORE_S, SORE_AT)[0] - SORE_AT; return { x, bend: x < 0 ? mix(0.5, 0.22, sm((x + SORE_AT) / (SORE_AT - 0.03))) : 0.5 - 0.28 * Math.exp(-x * 26) + 0.17 * Math.exp(-x * 4.5) * Math.sin(x * 21) }; }

// ------------------------------------------------------------------ cuerpo entero
export const legs = (q: BodyParts, l: [number, number, number], r: [number, number, number]) => { q.L.hip.rotation.set(l[0], 0, l[1]); q.L.knee.rotation.set(l[2], 0, 0); q.R.hip.rotation.set(r[0], 0, r[1]); q.R.knee.rotation.set(r[2], 0, 0); };
/** ¿Lleva falda? */
export const skirted = (q: BodyParts): boolean => (q.torso.userData.skirted ??= q.torso.children.some((c) => c.userData.skirt || c.userData.gown)) as boolean;
/** Sentado con una pierna encima de la otra: el tobillo en la rodilla y, con falda, rodilla sobre rodilla (27-12-2026). `sw`: el pie que se mueve. */
export function overLeg(q: BodyParts, sw = 0, out = 0.12) { if (has("clean_frame") && skirted(q)) { legs(q, [-1.5, 0.04, 1.5], [-1.9, -0.31, 1.2 + sw]); q.R.hip.rotation.y = 0; return; } legs(q, [-1.5, out, 1.5], [-1.77, 0.32, 0.95 + sw]); q.R.hip.rotation.y = -0.72; }
const grip = (A: Arm | undefined, g: Grip) => { const h = A?.el.children.find((c) => LIMB_HANDS.has(c)); if (h) pinHand(h, { to: g }); };
/** Tumbado en el suelo: `across` = atravesado en pantalla; `side` = de qué lado quedan los pies (0 = lo decide el gesto); `yaw` = cuánto se acerca la cabeza a la cámara; `dx` = para que quede centrado. Lo pone Toon3D. */
export const LIE = { across: false, side: 0, yaw: 0.26, dx: 0.9, asleep: false, /** metido en la cama: a qué altura le queda la cadera */ bed: 0, /** en un plano puesto a mano (Lying.ts): hacia dónde está el público respecto a él, cuánto se adelanta hacia la cámara y cuánto se corre hacia los pies */ turn: 0, z: 0, off: 0, /** sin sentido, tenga la cara que tenga (se le va el alma) */ ko: false, /** le tiran de los pies (Lying.hauled) */ haul: false };
/** METIDO EN LA CAMA (25-12-2026): tapado, con la cabeza en el almohadón y la cara al público (Pieces8.bedTuck pone la colcha por encima). Dormido, la cabeza cae a un lado y ronca; con miedo se sube la
 *  sábana hasta la barbilla; enfadado, brazos cruzados; aburrido, tamborilea en la colcha con los ojos en el techo; contento, las manos detrás de la cabeza. */
export function inBed({ p, q, t, bt, mood, who }: H, act = ""): boolean {
  const was = p.from !== undefined && LYING.has(p.from), settle = was ? 0 : 0.05 * bell(bt, 0, 0.2) - 0.035 * bell(bt, 0.2, 0.42), way = lieWay(p.pose, mood, LIE.asleep), br = Math.sin(t * (way === "sleep" ? 1.7 : 2.4)), n = noise(t * 0.6, who + 3);
  q.body.rotation.set(0, 0, 0); q.body.position.set(0, LIE.bed - (q.L.hip.position.y || 0.7) + settle, 0); legs(q, [-1.36, -0.05, 0.05], [-1.36, 0.05, 0.05]); q.torso.rotation.set(-1.0 + 0.012 * br, 0, 0); q.torso.scale.z = 1 + 0.025 * br;
  const face = (x: number, y = 0, z = 0) => q.head.rotation.set(0.78 + x, y, z), both = (f: (A: Arm | undefined, sd: number) => void) => { f(q.LA, -1); f(q.RA, 1); };
  if (act === "phone") { face(-0.05 + 0.03 * Math.max(0, Math.sin(t * 5.6)), 0.12 * n, 0.05); handTo(q.RA, at(q, 0.37, 0.06, 0.16), 1, 1, V(1, -0.6, 0.2)); grip(q.RA, "grip"); }
  else if (way === "sleep" || way === "ko") { face(0.02 + 0.03 * br, 0.1, -0.27 + 0.02 * br); handTo(q.RA, V(0.1, 0.42, 0.36), 1, 1, V(1, -0.3, 0.2)); handTo(q.LA, V(-0.42, 0.24, 0.34), -1, 1, V(1, -0.2, 0.2)); grip(q.RA, "soft"); grip(q.LA, "soft"); }
  else if (way === "ball") { const r = 0.012 * Math.sin(t * 46); face(-0.02, 0.3 * Math.sign(noise(t * 0.9, who + 8)), r * 2); both((A, sd) => { handTo(A, V(sd * 0.21 + r, 0.62, 0.36), sd, 1, V(1, -0.6, 0.1)); grip(A, "grip"); }); }
  else if (way === "fit" && mood === "angry") { face(-0.02, 0.12 * Math.sin(bt * 4.6) * (noise(t * 0.5, who) > 0 ? 1 : 0), 0); handTo(q.LA, V(0.19, 0.53, 0.43), -1, 1, V(0.9, -0.6, 0.4)); handTo(q.RA, V(-0.19, 0.59, 0.46), 1, 1, V(0.9, -0.6, 0.4)); grip(q.LA, "grip"); grip(q.RA, "grip"); }
  else if (way === "fit" || way === "curl") { const w = 0.02 * Math.sin(t * 9); face(0.03, 0, 0.08 * n); both((A, sd) => { handTo(A, at(q, sd * 0.15, 0.27 + w, 0.42), sd, 1, V(0.7, -1, 0.2)); grip(A, "fist"); }); }
  else if (way === "wake") { const c = t * 7; face(-0.06, 0.4 * Math.sin(t * 1.6), 0.06); handTo(q.RA, at(q, 0.31 + 0.02 * Math.cos(c), 0.43 + 0.02 * Math.sin(c), 0.2), 1, 1, V(1, 0.2, 0)); grip(q.RA, "claw"); handTo(q.LA, V(-0.4, 0.3, 0.36), -1, 1, V(1, -0.2, 0.2)); }
  else if (mood === "happy" || mood === "love" || mood === "smug") { face(-0.04, 0.08 * n, 0.05 * Math.sin(t * 1.8)); both((A, sd) => handTo(A, V(sd * 0.35, 0.95, 0.12), sd, 1, V(1, 0.05, 0.5), 1.1)); }
  else { const d = (f: number) => 0.045 * Math.max(0, Math.sin(t * 10 + f)); face(-0.12, 0.16 * n, 0); handTo(q.LA, V(-0.25, 0.3, 0.42 + d(0)), -1, 1, V(1, -0.2, 0.1)); handTo(q.RA, V(0.25, 0.3, 0.42 + d(2.6)), 1, 1, V(1, -0.2, 0.1)); grip(q.LA, "flat"); grip(q.RA, "flat"); }   // no pega ojo
  return true;
}
export const LYING = new Set(["lie", "sleep", "dead", "faint"]);
/** De qué manera se tumba, por su ánimo. */
export const lieWay = (pose: string, mood: string, asleep = false) => (asleep || pose === "sleep" ? "sleep" : LIE.ko || pose === "faint" || pose === "dead" || mood === "dead" || mood === "shock" || mood === "stoned" || mood === "disgust" ? "ko"
  : mood === "cry" || mood === "angry" ? "fit" : mood === "sad" ? "curl" : mood === "scared" ? "ball" : mood === "confused" ? "wake" : "lounge");
/** Mano al suelo debajo del hombro (salida de velocista, a gatas): `fwd` = cuánto por delante, en metros del mundo. */
function handToFloor(q: BodyParts, A: Arm | undefined, sd: number, fwd: number, k = 1, lift = 0.05) {
  if (!A?.sh) return; const root = q.body.parent ?? q.body; root.updateWorldMatrix(true, true); const w = A.sh.getWorldPosition(V(0, 0, 0)), f = V(0, 0, 1).transformDirection(q.body.matrixWorld); f.y = 0; f.normalize();
  w.addScaledVector(f, fwd); w.y = lift; q.torso.worldToLocal(w); handTo(A, w, sd, k, V(0.5, 0, -1));
}
/** El que se duerme sentado: cada cuánto y cuándo se le resbala la cabeza. */
export const NOD_S = 3.5, NOD_AT = 2.15;
/** Cada uno, a su compás: tres en una fila de sillas se despertaban a la vez (27-12-2026). */
export const nodClock = (bt: number, who: number) => (has("clean_frame") ? (bt * (0.86 + 0.3 * ((who * 0.371) % 1))) % NOD_S : bt % NOD_S);
export const KNEEL_DROP = 0.345, SIT_DROP_G = 0.3;
/** De qué manera se sienta esta vez (25-12-2026: contento se sentaba siempre igual, con las manos en las rodillas): va cambiando cada vez que se sienta en el vídeo. */
const sitWay = (p: GP) => { const q = p as GP & { nth?: number; vs?: number }; return ((q.nth ?? 0) + (q.vs ?? 0)) % 4; };
export const FALL_AT = 0.38;   // s: cuándo da con la espalda en el suelo (el golpe de sonido va ahí)
export const WHOLE: Record<string, (h: H, flat?: (knee: THREE.Object3D, ang: number, S: number) => void) => boolean> = {
  /** RESBALÓN: los pies se van, vuela tumbándose de lado (atravesado en pantalla, con la cara al público), rebota dos veces y patalea. */
  fall: (h) => {
    if (has("clean_frame")) return spill(h);   // cada caída, la suya (Spills.ts, 28-12-2026)
    const { p, q, t, bt } = h;
    const sd = p.heading !== undefined && Math.abs(Math.sin(p.heading)) > 0.3 ? Math.sign(Math.sin(p.heading)) : p.pair !== undefined ? (has("cel_look") ? Math.sign(p.pair) || 1 : -p.pair) : (p.fx ?? 0.5) > 0.5 ? 1 : -1;   // la cabeza cae hacia −sd: atrás si corría; con otro al lado, hacia fuera (hacia él, la cabeza le tapaba la cara en el aire: 25-12-2026)
    const u = Math.min(1, bt / FALL_AT), a = bt - FALL_AT, k = u * u * (1.6 - 0.6 * u), rot = 1.5 * k;
    const b1 = a > 0 && a < 0.26 ? Math.sin((a / 0.26) * Math.PI) : 0, b2 = a >= 0.26 && a < 0.42 ? Math.sin(((a - 0.26) / 0.16) * Math.PI) : 0;
    q.body.rotation.x = 0; q.body.rotation.y *= 1 - k; q.body.rotation.z = sd * (rot + 0.1 * b1); q.body.position.x = (p.pair !== undefined && has("cel_look") ? sd * 1.42 : sd * 1.02 - (p.pair ?? 0) * 0.35) * k; if (p.pair !== undefined && has("cel_look")) q.body.position.z = 0.66 * k;   /* con otro al lado los pies se le van por delante de él y el cuerpo entero queda en el cuadro (25-12-2026) */ q.body.position.y = 0.34 * Math.sin(u * Math.PI) * (1 - 0.35 * u) + 0.265 * k + 0.13 * b1 + 0.04 * b2;
    const kick = a > 0.1 ? Math.exp(-Math.max(0, a - 0.5) * 0.9) : 0, w = Math.sin(t * 15), air = bell(u, 0, 1);
    legs(q, [-0.75 * air - 0.5 * k - 0.55 * kick * w, 0.12 * k, 0.5 * air + 0.55 * k + 0.4 * kick * Math.max(0, w)], [-1.15 * air - 0.25 * k + 0.55 * kick * w, -0.05 * k, 0.35 * air + 0.35 * k + 0.4 * kick * Math.max(0, -w)]);
    const fl = 0.35 * kick * Math.sin(t * 13), up = bell(bt, 0, 0.5), rest = sm((bt - 0.95) / 0.3), top = mix(1.5, 0.32, rest);   // el brazo de arriba se agita y acaba cayendo a plomo
    const hi = sd > 0 ? q.RA : q.LA, lo = sd > 0 ? q.LA : q.RA; set(hi, -0.35 * air - 0.35 * rest, sd * (top + 0.8 * up - fl), -0.3 * rest, sd * (0.35 + 0.3 * fl) * (1 - rest)); set(lo, -0.35 * air, -sd * (1.5 + 0.8 * up + fl * 0.4), 0, -sd * 0.35);
    q.torso.rotation.set(0.1 * b1, 0, sd * -0.1 * k); q.head.rotation.set(-0.12 * air, 0, sd * (-0.22 * k + 0.25 * b1 + 0.07 * rest * Math.sin(t * 2.4))); return true; },
  /** TUMBADO EN EL SUELO (25-12-2026, tira de tres segundos): caía con la cabeza fuera del cuadro y se quedaba como un tablón, con un brazo tieso en el aire. Atravesado en pantalla y con la cara al
   *  público, cada ánimo a su manera: recostado con la cabeza en la mano, roque con una pierna que le da un tic, rabieta a puñetazos en el suelo, hecho un ovillo temblando, o despertándose. */
  lie: (h) => {
    if (LIE.bed) return inBed(h);
    if (!LIE.across) return false;   // en volandas, boca arriba (Toon3D.bigPose)
    const { p, q, t, bt, mood, who } = h;
    const sd = LIE.side || (p.pair !== undefined ? Math.sign(p.pair) || 1 : (p.fx ?? 0.5) > 0.62 ? -1 : 1), // 28-12-2026: si la escena empieza con él tumbado («sigues en la cama», «te despiertas en Hawái»), YA está tumbado, no se cae al entrar el plano; y si se tumba a mitad, se tira: cae de una pieza, con su postura ya hecha, bota y se queda
      clean = has("clean_frame"), was = p.from !== undefined && LYING.has(p.from) || clean && (p.from === "fall" || (p as { fromBt?: number }).fromBt === undefined), plop = clean && !was, way = lieWay(p.pose, mood, LIE.asleep);   // la cabeza queda hacia −sd
    const u = was || plop ? 1 : Math.min(1, bt / 0.36), k = u * u * (3 - 2 * u), a = bt - (plop ? PLOP_AT : 0.36), hop = was ? 0 : plop && a < 0 ? 1.5 * (1 - (bt / PLOP_AT) ** 2) : a <= 0 ? 0 : 0.09 * bell(a, 0, 0.2) + 0.03 * bell(a, 0.2, 0.34), rest = was || plop ? 1 : sm((bt - 0.42) / 0.4), slow = 0.5 + 0.5 * Math.sin(t * 2.1 + who);
    const hi = sd > 0 ? q.RA : q.LA, lo = sd > 0 ? q.LA : q.RA, hs = sd > 0 ? 1 : -1, ls = -hs, HL = sd > 0 ? q.R : q.L, LL = sd > 0 ? q.L : q.R, air = 1 - k;
    /** pierna: `up` = cuánto sube el muslo (rad, en el plano de la pantalla), `bend` = cuánto se dobla la rodilla hacia el suelo, `x` = hacia la cámara */
    const leg = (l: typeof HL, up: number, bend: number, x = -0.08) => { l.hip.rotation.set(x * k, 0, sd * (up - 0.26) * k); l.knee.rotation.set(0.12 * k + 0.5 * air * u, 0, -sd * bend * k); };
    const T = LIE.turn, cT = Math.cos(T), sT = Math.sin(T), X0 = sd * LIE.dx * k, Z0 = LIE.z * k, hand = !!(T || LIE.z || LIE.off); q.body.rotation.set(0, sd * LIE.yaw * k + T, sd * 1.48 * k); q.body.position.set(X0 * cT + Z0 * sT, 0.31 * k + hop + 0.12 * Math.sin(u * Math.PI) * (was || plop ? 0 : 1), Z0 * cT - X0 * sT); if (q.body.parent) Object.assign(q.body.parent.userData, { plop: plop ? sd * (LIE.dx - 0.9) : undefined, plopZ: LIE.z, ...(hand ? { spillYaw: T } : {}) }); Object.assign(OFF, { sd: 1, gap: 9, dz: 0, dy: 0 });
    /** hacia dónde está el público, en el mundo */
    const face0 = () => { const e = (q.body.parent ?? q.body).matrixWorld.elements; return Math.atan2(e[8], e[10]) + T; };
    const spine = (tz: number, hz: number, hx = 0, hy = 0) => { q.torso.rotation.set(0.02 * slow, 0, -sd * tz * rest); q.head.rotation.set(hx * rest, hy * rest, -sd * hz * rest); };
    /** hacia el suelo, en medidas del tronco y con el signo que espera handTo */
    const down = (s: number, z = 0.25) => { q.torso.updateWorldMatrix(true, false); const d = V(0, -1, z); if (hand) { const a = face0(); d.set(z * Math.sin(a), -1, z * Math.cos(a)); } d.transformDirection(q.torso.matrixWorld.clone().invert()); return V(d.x * s, d.y, d.z); };
    const spot = (x: number, y: number, z: number) => { if (!hand) return near(q, sd * x, y, z); const r = q.body.parent ?? q.body, a = face0(), w = r.getWorldPosition(V(0, 0, 0)), f = r.getWorldScale(V(1, 1, 1)).x, X = sd * (x + LIE.off) * f, Z = (z + LIE.z) * f; q.torso.updateWorldMatrix(true, false); w.x += X * Math.cos(a) + Z * Math.sin(a); w.y += y * f; w.z += Z * Math.cos(a) - X * Math.sin(a); return q.torso.worldToLocal(w); }, H1 = (to: THREE.Vector3, pole: THREE.Vector3, f = 1) => handTo(hi, to, hs, rest * f, pole), H2 = (to: THREE.Vector3, pole: THREE.Vector3, f = 1) => handTo(lo, to, ls, rest * f, pole);
    if (way === "lounge") {   // recostado: el codo en el suelo, la cabeza en la mano y una rodilla en alto con el pie que lleva el compás
      const glad = mood === "happy" || mood === "love" || mood === "smug", tap = Math.max(0, Math.sin(t * (glad ? 6.2 : 3.6))), nod = 0.05 * Math.sin(t * (glad ? 3.1 : 1.4));
      const rest0 = has("clean_frame"); spine(0.56 + 0.02 * slow, (rest0 ? 0.24 : 0.5) + nod, 0, 0.1 * noise(t * 0.5, who)); leg(LL, 0, 0.05); leg(HL, 1.02 + 0.03 * tap, 1.95 + 0.14 * tap);
      q.body.position.y -= 0.05 * rest; handTo(lo, at(q, ls * (rest0 ? 0.33 : 0.36), rest0 ? 0.13 : 0.05, rest0 ? 0.04 : 0.12), ls, rest, down(ls, 0.1), 1.3, 1.45); if (rest > 0.4) { if (rest0) { const e = q.head.matrixWorld.elements; palmW(lo, "flat", V(-ls * e[0], -ls * e[1], -ls * e[2]).normalize(), true); } else grip(lo, "flat"); }   // el codo llega al suelo, y la cabeza descansa en la palma (1-1-2027: la mano se quedaba al lado, como si saludara)
      if (mood === "bored" || mood === "neutral") { const d = 0.05 * Math.max(0, Math.sin(t * 9)); H1(spot(-0.12, 0.06 + d, 0.5), V(0.9, 0.1, 0.4)); grip(hi, "flat"); }   // los dedos repiquetean en el suelo
      else H1(V(hs * 0.36, 0.03 + 0.03 * tap, 0.16), V(1, 0.3, -0.3));
    } else if (way === "ko") {   // roque: brazo caído delante, el otro estirado bajo la cabeza, y una pierna que de vez en cuando da un tic
      const tic = bell(bt % 1.9, 1.2, 1.36) + 0.6 * bell(bt % 1.9, 1.38, 1.5); spine(0.05, 0.14 + 0.02 * slow, -0.22, 0.06); leg(LL, 0.02, 0.12); leg(HL, 0.14 + 0.5 * tic, 0.4 - 0.3 * tic, -0.3);
      H1(spot(-0.5, 0.05 + 0.03 * tic, 0.52), V(0.8, 0.4, 0.5)); H2(spot(-1.32, 0.06, 0.3), V(0.5, 0.2, 1)); grip(hi, "soft"); grip(lo, "soft");
    } else if (way === "fit") {   // rabieta: patalea, da puñetazos en el suelo y niega con la cabeza
      const w = t * 10.5, l = Math.max(0, Math.sin(w)), r = Math.max(0, -Math.sin(w)), c = (Math.max(0, bt) * 2.5) % 1, hit = c < 0.45 ? 1 - sm(c / 0.45) : c < 0.6 ? Math.pow((c - 0.45) / 0.15, 2) : 1; q.body.position.y += (0.02 * Math.abs(Math.sin(w)) + 0.02 * bell(c, 0.58, 0.8)) * rest;
      spine(0.16 + 0.05 * hit, 0.26 + 0.05 * Math.sin(w), -0.06, 0.3 * Math.sin(t * 8.2)); leg(LL, 0.05 + 0.34 * l, 0.2 + 0.55 * l, -0.15 - 0.35 * l); leg(HL, 0.3 + 0.85 * r, 0.35 + 0.95 * r, -0.2);
      H1(spot(-0.45, mix(0.62, 0.07, hit), mix(0.34, 0.56, hit)), V(0.9, 0.6, -0.2)); H2(spot(-0.92, 0.06, 0.5), V(0.4, 0, 1)); grip(hi, "fist"); grip(lo, "fist");
    } else if (way === "ball" || way === "curl") {   // hecho un ovillo: rodillas al pecho; con miedo tiembla y se muerde las uñas, triste se abraza y suspira
      const sc = way === "ball", tr = sc ? 0.014 * Math.sin(t * 47) : 0, sigh = sc ? 0 : bell(bt % 3.2, 1.2, 2.4); spine(0.1 + tr, 0.2 + 0.05 * sigh, 0.12, sc ? 0.28 * Math.sign(noise(t * 0.9, who + 8)) : 0); q.torso.scale.x = 1 + 0.03 * sigh; leg(LL, 0.62 + tr, 1.25, -0.5); leg(HL, 1.25 - tr - 0.05 * sigh, 2.1, -0.55);
      if (sc) { H1(at(q, hs * 0.1, 0.04 + 0.014 * Math.sin(t * 25), 0.45), V(0.8, -1, 0.1)); H2(at(q, ls * 0.1, 0.04 - 0.014 * Math.sin(t * 25), 0.45), V(0.8, -1, 0.1)); grip(hi, "claw"); grip(lo, "claw"); }
      else { H1(spot(0.02, 0.42 + 0.02 * sigh, 0.62), V(0.9, 0.2, 0.4)); H2(at(q, ls * 0.36, 0.02, 0.2), down(ls, 0.6)); grip(hi, "soft"); grip(lo, "flat"); }
    } else if (way === "wake") {   // se despierta en el suelo: se incorpora sobre un brazo, se frota la cabeza y mira a un lado y a otro
      const up = was ? 1 : sm((bt - 0.75) / 0.5), sway = Math.sin(t * 1.9); spine(mix(0.06, 0.8, up) + 0.04 * sway, mix(0.12, 0.42, up) - 0.08 * sway, 0, 0.42 * sway * up); leg(LL, 0.02, 0.1); leg(HL, mix(0.1, 0.85, up), mix(0.3, 1.7, up));
      const c = t * 7; H2(spot(mix(-1.2, -0.86, up), 0.05, 0.12), V(0.7, 0, -1)); grip(lo, "open"); H1(spot(-0.4, 0.06, 0.5), V(0.9, 0.2, 0.4), 1 - up); if (up > 0) { handTo(hi, at(q, hs * (0.3 + 0.03 * Math.cos(c)), 0.42 + 0.03 * Math.sin(c), 0.2), hs, rest * up, V(1, 0.2, 0)); grip(hi, "claw"); }
    } else {   // dormido: las dos manos de almohada, las rodillas algo dobladas y el pecho que sube y baja
      const br = Math.sin(t * 1.7); spine(0.1 + 0.015 * br, 0.2, 0.04, 0); q.torso.scale.set(1 + 0.022 * br, 1, 1 + 0.03 * br); leg(LL, 0.18, 0.5, -0.2); leg(HL, 0.42, 0.95, -0.25);
      H2(at(q, ls * 0.38, 0.0, 0.2), down(ls, 0.6)); H1(at(q, ls * 0.34, -0.02, 0.33), V(0.9, -0.2, 0.6)); grip(hi, "flat"); grip(lo, "flat"); }
    if (LIE.haul) { const w = tug(bt); leg(LL, 0.66 + 0.07 * w, 0.04, 0.05); leg(HL, 0.76 + 0.09 * w, 0.08, -0.12); q.body.position.y -= 0.02 * w; }   // con las piernas en las manos del otro, que no consigue moverlo ni un dedo
    return true; },
  /** LANZAR DE VERDAD (25-12-2026, tira de tres segundos): levantaba el brazo, el objeto salía y él se quedaba el resto del plano con el puño junto a la oreja. Se arma hacia atrás con la pierna en alto,
   *  da el paso y suelta con todo el cuerpo, el brazo acaba cruzado y luego mira a dónde ha ido: orgulloso, echando humo o con la mano de visera. */
  throw: ({ p, q, t, bt, mood, who }) => {
    const dir = p.pair !== undefined ? Math.sign(p.pair) || 1 : (p.fx ?? 0.5) > 0.5 ? -1 : 1, w = sm(bt / 0.24), r = sm((bt - 0.27) / 0.13), back = sm((bt - 0.85) / 0.35), W = w * (1 - r), R = r * (1 - back), F = dir > 0 ? q.R : q.L, B = dir > 0 ? q.L : q.R, fs = dir > 0 ? 1 : -1;
    const sway = noise(t * 0.7, who); q.body.rotation.set(0, dir * (0.55 * w - 0.5 * W + 0.3 * R - 0.2 * back), 0); q.body.position.set(dir * (-0.07 * W + 0.12 * R + 0.05 * back), -0.03 * W - 0.07 * R, 0);
    F.hip.rotation.set(-1.0 * W - 0.5 * R - 0.05 * back, 0, fs * 0.08); F.knee.rotation.set(1.25 * W + 0.35 * R + 0.1 * back, 0, 0); B.hip.rotation.set(0.12 * W + 0.42 * R, 0, -fs * 0.06); B.knee.rotation.set(0.12 * W + 0.5 * R, 0, 0);
    q.torso.rotation.set(-0.2 * W + 0.44 * R + 0.03 * back, 0, dir * (0.1 * W - 0.06 * R) + 0.02 * sway * back); q.head.rotation.x += 0.12 * W - 0.3 * R; q.head.rotation.y += dir * 0.12 * back;
    const A = q.RA, O = q.LA, pump = mood === "happy" || mood === "smug" || mood === "love", mad = mood === "angry" || mood === "evil" || mood === "disgust", h = pump ? Math.abs(Math.sin(bt * 5.2)) : 0;
    const to = V(0.4, 1.02, -0.3).multiplyScalar(1).lerp(V(0.38, 1.16, 0.4), sm((bt - 0.25) / 0.09)).lerp(V(-0.24, 0.1, 0.46), sm((bt - 0.36) / 0.16)), end = pump ? V(0.42, 0.66 + 0.22 * h, 0.32) : mad ? V(0.345, 0.075, 0.06) : at(q, 0.29, 0.435, 0.29);
    handTo(A, to.lerp(end, back), 1, w, back > 0.5 ? (pump ? V(0.9, -0.8, -0.3) : mad ? V(1, 0.12, -0.28) : V(1, -0.1, 0.02)) : V(1, -0.1, -0.3), 1, 1.35); if (bt > 0.36) grip(A, back > 0.5 ? (pump || mad ? "fist" : "flat") : "open");
    const o1 = V(-0.58, 0.8, 0.42).lerp(V(-0.42, 0.16, -0.12), r), o2 = mad || !pump ? V(-0.345, 0.075, 0.06) : V(-0.42, 0.66 + 0.22 * h, 0.32); handTo(O, o1.lerp(o2, back), -1, w, back > 0.5 && !pump ? V(1, 0.12, -0.28) : V(0.9, -0.7, -0.2)); if (back > 0.5) grip(O, "fist");
    if (pump) q.body.position.y += 0.05 * h * back; return true; },
  /** SENTADO CON ACTITUD: cada ánimo se sienta de una manera; gesticula al hablar y no para quieto. */
  sit: ({ p, q, t, bt, mood, who, open, settle = () => {} }) => {
    const n = noise(t * 0.6, who + 3), talk = Math.min(1, open * 2.4), hold = !!p.prop, breathe = 0.02 * Math.sin(t * 2.3);
    q.body.rotation.x = q.body.rotation.z = 0; q.body.position.x = 0; q.body.position.y = -SIT_DROP_G; q.L.hip.userData.sitHip = true;
    if (p.nib) return false;   // comiendo a la mesa: lo lleva actArms
    const clean = has("clean_frame"), lap = (A: Arm | undefined, sd: number, z = 0.3, y = 0.0) => (clean ? onLap(q, A, sd, { u: Math.min(0.98, 0.78 + 1.4 * (z - 0.3)), up: Math.max(0, y) }) : handTo(A, V(0.17 * sd, y, z), sd, 1, V(1, 0.1, -0.4)));
    const cup = () => { const c = (bt + who) % 4.2, sip = 0; void c; if (p.prop === "hand_fan") { handTo(q.RA, V(0.42, 0.56 + 0.02 * n, 0.3), 1, 1, V(0.8, -1, -0.1)); return; } handTo(q.RA, V(0.3, 0.34 + 0.06 * n + sip, 0.4), 1, 1, V(1, -0.7, 0)); };
    const say = (A: Arm | undefined, sd: number, d: number) => { const g = Math.max(0, Math.sin(bt * 5.1 + d)) * talk; if (clean) return onLap(q, A, sd, { lift: [V(0.47 * sd, 0.58, 0.4), g] }); handTo(A, V((0.17 + 0.3 * g) * sd, 0.02 + 0.56 * g, 0.3 + 0.1 * g), sd, 1, V(1, -0.5, -0.1)); };
    const slap = (p as unknown as { slap?: number }).slap;
    if (slap !== undefined) {   // «WELP» (27-12-2026, la despedida): levanta las dos manos, se da en las rodillas a los `slap` s y se queda a punto de levantarse
      const c = bt - slap, up = sm((c + 0.42) / 0.2) * (1 - sm((c + 0.08) / 0.08)), hit = c > 0 ? Math.exp(-c * 9) : 0; q.torso.rotation.set(0.12 - 0.12 * up + 0.2 * sm((c + 0.08) / 0.12) + breathe, 0, 0); q.head.rotation.x = -0.1 + 0.12 * hit; legs(q, [-1.5, -0.2, 1.5], [-1.5, 0.2, 1.5]); q.body.position.y -= 0.03 * hit;
      [-1, 1].forEach((sd) => { const A = sd < 0 ? q.LA : q.RA; handTo(A, V((0.25 + 0.12 * up) * sd, 0.02 + 0.46 * up, 0.4), sd, 1, V(1, 0.1, -0.4)); }); return true;
    }
    if (mood === "smug") {   // el jefe: repantigado, tobillo sobre la rodilla y brazo por detrás del respaldo
      q.torso.rotation.set(-0.2 + breathe, 0.1 * n, 0.05); q.head.rotation.x = 0.1; q.head.rotation.z += 0.06; if (clean) overLeg(q, 0.1 * Math.sin(t * 5), 0.1); else { legs(q, [-1.5, 0.1, 1.5], [-1.78, 0.34, 0.95 + 0.1 * Math.sin(t * 5)]); q.R.hip.rotation.y = -0.75; } settle();
      handTo(q.LA, V(-0.56, 0.42, -0.16), -1, 1, V(1, 0.2, -0.4)); if (hold) cup(); else say(q.RA, 1, 0);
    } else if (mood === "bored" && !hold && has("cel_look")) {   // SE DUERME (25-12-2026): la mejilla en el puño, la cabeza que se va cayendo… se le resbala, da un respingo y vuelta a empezar
      const c = nodClock(bt, who), sink = sm((c - 0.4) / 1.6) * (1 - sm((c - NOD_AT) / 0.09)), slip = bell(c, NOD_AT, NOD_AT + 0.36), up = bell(c, NOD_AT + 0.3, NOD_AT + 0.62);
      q.torso.rotation.set(0.34 + 0.09 * sink - 0.12 * up + breathe, 0, -0.07); legs(q, [-1.5, -0.14, 1.5], [-1.5, 0.12, 1.5]); q.head.rotation.x = -0.08 + 0.13 * sink - 0.1 * up; q.head.rotation.z = -0.15 - 0.1 * sink; settle();
      const fist = () => { handTo(q.RA, at(q, 0.31, 0.02, 0.24), 1, 1, V(0.35, -1, 0.35), 1, 1.4); grip(q.RA, "fist"); }; fist(); const root = q.body.parent; if (root && slip < 0.05) root.userData.regrip = fist;   // cuando la cabeza se vuelve hacia el público, el puño va con ella
      q.head.rotation.x += 0.36 * slip; q.head.rotation.z -= 0.14 * slip; lap(q.LA, -1, 0.36, 0.015 + 0.03 * Math.max(0, Math.sin(t * 9)) * (1 - sink));
    } else if (mood === "sad" || mood === "cry" || mood === "bored") {   // hundido, codos en las rodillas
      q.torso.rotation.set(0.42 + breathe, 0, 0.03 * n); q.head.rotation.x = -0.12 + 0.06 * Math.sin(t * 0.9); legs(q, [-1.5, -0.12, 1.5], [-1.5, 0.12, 1.5]); settle();
      handTo(q.LA, V(-0.09, 0.02, 0.44), -1, 1, V(1, -0.2, 0)); if (hold) handTo(q.RA, V(0.12, 0.06, 0.46), 1, 1, V(1, -0.2, 0)); else handTo(q.RA, V(0.09, 0.02, 0.44), 1, 1, V(1, -0.2, 0));
    } else if (mood === "angry") {   // brazos cruzados y la pierna que no para
      q.torso.rotation.set(0.05 + breathe, 0.1 * n, 0); legs(q, [-1.5, -0.1, 1.5], [-1.5 - 0.05 * Math.abs(Math.sin(t * 13)), 0.1, 1.5 - 0.05 * Math.abs(Math.sin(t * 13))]); settle();
      if (!hold && has("clean_frame")) crossArms(q.LA, q.RA, 1); else { handTo(q.LA, V(0.2, 0.3, 0.27), -1, 1, V(0.9, -0.6, 0.4)); if (hold) cup(); else handTo(q.RA, V(-0.2, 0.36, 0.29), 1, 1, V(0.9, -0.6, 0.4)); }   // cruzados de verdad, como de pie (27-12-2026: le asomaban las dos manos por los lados)
    } else if (mood === "scared" || mood === "shock") {   // tieso, agarrado a las rodillas
      q.torso.rotation.set(-0.05, 0, 0.012 * Math.sin(t * 41)); q.head.rotation.y += 0.3 * Math.sign(noise(t * 0.9, who + 8)); legs(q, [-1.52, 0.1, 1.5 + 0.03 * Math.sin(t * 39)], [-1.52, -0.1, 1.5 - 0.03 * Math.sin(t * 39)]); settle();
      lap(q.LA, -1, 0.42, -0.02); if (hold) cup(); else lap(q.RA, 1, 0.42, -0.02);
    } else if (mood === "stoned") {   // derretido en la silla
      q.torso.rotation.set(-0.3 + breathe, 0, 0.1 * Math.sin(t * 0.9)); q.head.rotation.x += 0.12; q.head.rotation.z += 0.14 * Math.sin(t * 0.9 - 0.8); legs(q, [-1.38, -0.3, 1.18], [-1.38, 0.3, 1.18]); settle();
      const limp = (A: Arm | undefined, sd: number) => (clean ? onLap(q, A, sd, { u: 0.62, out: 0.85, g: "soft" }) : handTo(A, V(0.28 * sd, -0.06, 0.24), sd)); limp(q.LA, -1); if (hold) cup(); else limp(q.RA, 1);
    } else if (sitWay(p) === 1 && !hold) {   // a gusto: echado hacia atrás, las manos detrás de la cabeza y el tobillo sobre la rodilla, moviendo el pie
      q.torso.rotation.set(-0.24 + breathe, 0.06 * n, 0); q.head.rotation.x += 0.17; overLeg(q, 0.09 * Math.sin(t * 4.4)); settle();
      [-1, 1].forEach((sd) => handTo(sd < 0 ? q.LA : q.RA, clean ? at(q, 0.29 * sd, 0.28, -0.12) : V(0.29 * sd, 1.0, -0.12), sd, 1, V(1, 0.3, 0.15)));
    } else if (sitWay(p) === 3 && !hold) {   // embobado: los codos en las rodillas y la barbilla en los puños, balanceando los pies
      const sw = 0.2 * Math.sin(t * 2.6); q.torso.rotation.set(0.36 + breathe, 0, 0.03 * n); q.head.rotation.x = -0.3 + 0.03 * Math.sin(t * 1.6); q.head.rotation.z += 0.07 * Math.sin(t * 1.1); legs(q, [-1.5, -0.12, 1.5 - Math.max(0, sw)], [-1.5, 0.12, 1.5 - Math.max(0, -sw)]); settle();
      [-1, 1].forEach((sd) => { const A = sd < 0 ? q.LA : q.RA; if (clean) { handTo(A, at(q, 0.17 * sd, 0.02, 0.29), sd, 1, V(0.6, -1, 0.35)); grip(A, "fist"); } else handTo(A, V(0.13 * sd, 0.62, 0.4), sd, 1, V(0.7, -1, 0.3)); });
    } else {   // atento: se inclina hacia quien habla, balancea los pies y gesticula
      const sw = 0.16 * Math.sin(t * 3.1), c = (bt + who * 0.13) % 2.8, drum = has("cel_look") && !talk ? sm((c - 0.5) / 0.15) * (1 - sm((c - 1.7) / 0.15)) : 0, tk = (d: number) => 0.075 * drum * Math.max(0, Math.sin(t * 15 + d));   // sin nada que decir, tamborilea en las rodillas y mira alrededor (25-12-2026: tres segundos con las manos quietas)
      q.torso.rotation.set(0.1 + 0.06 * talk + breathe, 0.12 * n, 0.04 * Math.sin(t * 1.3)); legs(q, [-1.5, -0.1, 1.5 - Math.max(0, sw)], [-1.5, 0.1, 1.5 - Math.max(0, -sw)]); q.head.rotation.z += 0.05 * drum * Math.sin(t * 7.5); if (!talk && has("cel_look")) q.head.rotation.y += 0.24 * noise(t * 0.8, who + 4) * (1 - drum); settle();
      if (drum > 0) { lap(q.LA, -1, 0.36, tk(0)); if (hold) cup(); else lap(q.RA, 1, 0.36, tk(Math.PI)); } else { say(q.LA, -1, 2.4); if (hold) cup(); else say(q.RA, 1, 0); }
    }
    q.head.rotation.x -= 0.05 * talk; return true; },
  /** DE RODILLAS, de medio lado: con algo en la mano lo ofrece (el anillo); sin nada, suplica con las manos juntas. */
  kneel: ({ p, q, t, bt, e, mood }) => {
    const k = Math.min(1, e), dir = (p.turn ?? 0) !== 0 ? Math.sign(p.turn as number) : (p.fx ?? 0.5) > 0.55 ? -1 : 1, bob = 0.02 * Math.sin(t * 3.3);
    q.body.rotation.set(0, mix(q.body.rotation.y, dir * 0.72, k), 0); q.body.position.set(0, -KNEEL_DROP * k, 0);
    const F = dir > 0 ? q.R : q.L, B = dir > 0 ? q.L : q.R; F.hip.rotation.set(-1.5 * k, 0, 0); F.knee.rotation.set(1.5 * k, 0, 0); B.hip.rotation.set(0.06 * k, 0, 0); B.knee.rotation.set(1.62 * k, 0, 0);
    q.torso.rotation.set((mood === "angry" ? 0.12 : 0.02) + bob, 0, 0);
    if (p.prop) { handTo(q.RA, V(0.14, 0.46 + bob, 0.56), 1, k, V(1, -0.8, 0)); handTo(q.LA, V(0.03, 0.36, 0.25), -1, k); q.head.rotation.x -= 0.08; }   // ofrece con una mano y la otra en el pecho
    else if (mood === "angry" || mood === "smug" || mood === "neutral") { handTo(q.RA, V(0.2, 0.0, 0.42), 1, k, V(1, 0.2, -0.2)); handTo(q.LA, V(-0.2, 0.02, 0.4), -1, k, V(1, 0.2, -0.2)); }   // manos en la rodilla, concentrado
    else { const y = 0.44 + 0.06 * Math.sin(bt * 9); handTo(q.LA, V(-0.045, y, 0.4), -1, k, V(1, -0.7, 0)); handTo(q.RA, V(0.045, y, 0.4), 1, k, V(1, -0.7, 0)); q.head.rotation.x -= 0.12; }
    return true; },
  /** TOCAR EL SUELO CON UN DEDO (27-12-2026, «you touch the grass»): rodilla en tierra; alarga un dedo, lo toca y lo aparta como si quemara, y luego apoya la mano y se queda mirándola. */
  touch: ({ p, q, t, bt, e }) => {
    const k = Math.min(1, e), dir = (p.turn ?? 0) !== 0 ? Math.sign(p.turn as number) : (p.fx ?? 0.5) > 0.55 ? -1 : 1, poke = sm((bt - 0.3) / 0.22) * (1 - sm((bt - 0.62) / 0.09)), stay = sm((bt - 1.0) / 0.28), d = Math.max(poke, stay), ow = bt > 0.62 && bt < 1 ? Math.exp(-(bt - 0.62) * 6) : 0, br = 0.012 * Math.sin(t * 2.4);
    q.body.rotation.set(0, mix(q.body.rotation.y, dir * 0.62, k), 0); q.body.position.set(0, -KNEEL_DROP * k, 0); const F = dir > 0 ? q.L : q.R, B = dir > 0 ? q.R : q.L; F.hip.rotation.set(-1.5 * k, 0, 0); F.knee.rotation.set(1.5 * k, 0, 0); B.hip.rotation.set(0.06 * k, 0, 0); B.knee.rotation.set(1.62 * k, 0, 0);
    q.torso.rotation.set((0.3 + 0.32 * d - 0.3 * ow) * k + br, -0.12 * dir * k, 0); q.head.rotation.set((0.04 - 0.1 * d - 0.12 * ow) * k, -0.1 * dir * k, 0.06 * dir * k); const T = dir > 0 ? q.RA : q.LA, H = dir > 0 ? q.LA : q.RA; handToFloor(q, T, dir, 0.42 + 0.06 * d, k, 0.05 + 0.42 * (1 - d) + 0.12 * ow); handTo(H, V(-dir * 0.19, 0.02, 0.36), -dir, k, V(1, 0.2, -0.2)); return true; },
  /** A GATAS, BUSCANDO ALGO EN EL SUELO (26-12-2026, la moneda que se cae: «you get down to look for it»): rodillas y manos en el suelo, la cabeza rastreando de un lado a otro; las manos palpan a turnos y
   *  cada poco levanta la cara. `turn`: hacia dónde mira el cuerpo (sin él, de medio lado). */
  crawl: ({ p, q, t, bt, e, who, mood }, flat) => {
    const k = Math.min(1, e), yaw = p.turn ?? ((p.fx ?? 0.5) > 0.55 ? -0.95 : 0.95), w = t * 5.2 + who * 1.7, s = Math.sin(w), drop = q.L.hip.position.y + q.L.knee.position.y - 0.085, c = (bt + (who % 7) * 0.31) % 2.7, alert = mood === "shock" || mood === "scared", up = alert ? 1 : sm((c - 1.55) / 0.2) * (1 - sm((c - 2.35) / 0.25));
    q.body.rotation.set(0, mix(q.body.rotation.y, yaw, k), 0); q.body.position.set(0, (-drop + 0.014 * Math.abs(s)) * k, 0);
    ([[q.L, -1], [q.R, 1]] as const).forEach(([l, sd]) => { const a = 0.13 * s * sd * (1 - up); l.hip.rotation.set(a * k, 0, sd * 0.08 * k); l.knee.rotation.set((1.5 - a) * k, 0, 0); flat?.(l.knee, 1.2 * k, l.hip.position.y + l.knee.position.y); });
    q.torso.rotation.set((1.24 - 0.1 * up) * k, 0, 0.05 * s * k * (1 - up)); q.head.rotation.set((-0.62 - 0.55 * up) * k, 0.34 * noise(t * 0.9, who) * (1 - up) * k, 0.1 * noise(t * 0.7, who + 9) * k);
    const pat = 1 - up; handToFloor(q, q.LA, -1, 0.08 + 0.13 * s * pat, k, 0.05 + 0.08 * Math.max(0, Math.cos(w)) * pat); handToFloor(q, q.RA, 1, 0.08 - 0.13 * s * pat, k, 0.05 + 0.08 * Math.max(0, -Math.cos(w)) * pat); return true; },
  /** PATADA (26-12-2026, «you kick the door open»): la rodilla al pecho, la pierna que se estira de golpe hacia delante, un instante clavada y la baja; el cuerpo se echa atrás y los brazos hacen de contrapeso. Da a los 0,3 s. */
  kick: ({ p, q, t, bt, e }, flat) => {
    if (p.low) {   // CHUTAR ALGO DEL SUELO (27-12-2026, F-01): la pierna va atrás, barre a ras de suelo, le da (Contact.KICK_AT) y sigue hacia arriba
      const k = Math.min(1, e), dir = p.turn !== undefined ? 1 : (p.fx ?? 0.5) > 0.55 ? -1 : 1, back = sm(bt / 0.17), hit = sm((bt - 0.19) / 0.1), down = sm((bt - 0.85) / 0.32), on = 1 - down, w = back * (1 - hit);
      q.body.rotation.set(0, mix(q.body.rotation.y, p.turn ?? dir * 1.05, k), 0); q.body.position.set(0, -0.02 * w * k, (0.05 * hit - 0.04 * w) * on * k);
      q.R.hip.rotation.set((0.62 * w - 1.05 * hit) * on * k, 0, 0.05 * on * k); q.R.knee.rotation.set((1.0 * w + 0.12 * hit) * on * k, 0, 0); q.L.hip.rotation.set(0.06 * hit * on * k, 0, -0.04 * on * k); q.L.knee.rotation.set(0.14 * (w + hit) * on * k, 0, 0); flat?.(q.L.knee, -(q.L.hip.rotation.x + q.L.knee.rotation.x), q.L.hip.position.y + q.L.knee.position.y);
      q.torso.rotation.set((0.16 * w - 0.2 * hit) * on * k, 0, 0); q.head.rotation.set((0.12 * w + 0.1 * hit) * on * k, 0, 0); handTo(q.LA, V(-0.44, 0.3 + 0.14 * hit * on, 0.26 * w - 0.12 * hit), -1, k * Math.max(w, hit) * on, V(-0.4, 0.3, 1)); handTo(q.RA, V(0.46, 0.3 + 0.1 * hit * on, -0.2 * w + 0.2 * hit), 1, k * Math.max(w, hit) * on, V(0.4, 0.3, 1)); return true; }
    const k = Math.min(1, e), dir = p.turn !== undefined ? 1 : (p.fx ?? 0.5) > 0.55 ? -1 : 1, up = sm(bt / 0.2), hit = sm((bt - 0.23) / 0.07), down = sm((bt - 0.95) / 0.3), a = up * (1 - down), sh = hit * (1 - down), buzz = bt > 0.3 && bt < 0.55 ? 0.02 * Math.sin(t * 60) * (1 - (bt - 0.3) / 0.25) : 0;
    q.body.rotation.set(0, mix(q.body.rotation.y, p.turn ?? dir * 1.05, k), 0); q.body.position.set(0, -0.03 * a * k, (0.06 * sh - 0.05 * (a - sh)) * k); q.R.hip.rotation.set((-1.75 * a + 0.32 * sh) * k + buzz, 0, 0.06 * a * k); q.R.knee.rotation.set((1.9 * a - 1.78 * sh) * k, 0, 0); q.L.hip.rotation.set(0.1 * a * k, 0, -0.05 * a * k); q.L.knee.rotation.set(0.16 * a * k, 0, 0); flat?.(q.L.knee, -(q.L.hip.rotation.x + q.L.knee.rotation.x), q.L.hip.position.y + q.L.knee.position.y);
    q.torso.rotation.set((-0.12 * a - 0.24 * sh) * k + buzz, 0, 0); q.head.rotation.set((0.1 * a + 0.2 * sh) * k, 0, 0); handTo(q.LA, V(-0.46, 0.36 + 0.16 * sh, 0.2 - 0.1 * sh), -1, k, V(-0.4, 0.3, 1)); handTo(q.RA, V(0.46, 0.36 + 0.1 * sh, 0.12 - 0.2 * sh), 1, k, V(0.4, 0.3, 1)); return true; },
  /** SALIDA DE VELOCISTA («OLYMPIC SPRINTER» era arrodillarse con los brazos abiertos): manos en el suelo, y al final del plano sube la cadera. */
  ready: ({ p, q, t, bt, e }, flat) => {
    const k = Math.min(1, e), dir = (p.fx ?? 0.5) > 0.62 ? -1 : 1, T = Math.max(0.7, (p.dur ?? 1.9) - 0.5), s = sm((bt - T) / 0.22), tr = 0.006 * Math.sin(t * 44) * s;
    q.body.rotation.set(0, mix(q.body.rotation.y, dir * 1.12, k), 0); q.body.position.set(0, mix(0, mix(-0.3, -0.11, s), k), 0); /* las puntas, en el suelo: con −0,4 se hundían 10 cm (31-12-2026) */ q.torso.rotation.set(mix(0, mix(0.98, 1.24, s), k) + tr, 0, 0); q.head.rotation.set(-mix(0.72, 0.9, s) * k, dir * -0.32 * k, 0);
    const F = dir > 0 ? q.L : q.R, B = dir > 0 ? q.R : q.L;
    F.hip.rotation.set(mix(-1.95, -1.6, s) * k, 0, 0); F.knee.rotation.set(mix(2.15, 1.55, s) * k, 0, 0); B.hip.rotation.set(mix(-0.72, -0.62, s) * k, 0, 0); B.knee.rotation.set(mix(2.0, 1.25, s) * k, 0, 0);
    if (flat) { const S = (l: typeof F) => l.hip.position.y + l.knee.position.y; flat(F.knee, 0.35 * k, S(F)); flat(B.knee, 0.15 * k, S(B)); }
    handToFloor(q, q.LA, -1, 0.1, k); handToFloor(q, q.RA, 1, 0.1, k); return true; },
  /** LE DUELE LA ESPALDA (26-12-2026: «your back hurts» era una reverencia con la visera tapándole la cara). De medio perfil y doblado, una mano en los riñones y la otra en el muslo; intenta
   *  enderezarse, le da el pinchazo en la palabra fuerte y se queda clavado. La estrella de dolor la pone Cartoon.ts. */
  sore: ({ p, q, t, bt, e }, flat) => {
    const { x, bend } = sorePain(bt), k = Math.min(1, e), pair = p.pair !== undefined, s = p.prop ? (q.inLeft ? 1 : -1) : pair ? -(Math.sign(p.pair!) || 1) : (p.fx ?? 0.5) > 0.6 ? -1 : 1, buzz = x > 0 && x < 0.7 ? 0.014 * Math.sin(t * 52) * (1 - x / 0.7) : 0, ow = x > 0 ? Math.exp(-x * 4.5) : 0;   // s: hacia qué lado del plano queda la espalda
    q.body.rotation.set(0, pair ? q.body.rotation.y : mix(q.body.rotation.y, -0.62 * s, k), 0); q.body.position.set(0, (-0.03 - 0.02 * ow) * k, -0.04 * k); legs(q, [-0.34 * k, -0.06 * k, 0.5 * k], [-0.22 * k, 0.06 * k, 0.36 * k]);
    if (flat) [q.L, q.R].forEach((l) => flat(l.knee, -(l.hip.rotation.x + l.knee.rotation.x), l.hip.position.y + l.knee.position.y));
    q.torso.rotation.set(bend * k + buzz, -0.1 * s * k, 0.05 * s * k); q.head.rotation.set((-0.8 * bend - 0.2 * ow) * k, (pair ? 0 : 0.34 * s) * k, 0.1 * s * k + buzz);
    q.torso.userData.painSide = s; const back = s > 0 ? q.RA : q.LA, front = s > 0 ? q.LA : q.RA; handTo(back, V(s * 0.12, 0.08, -0.25), s, k, V(s, 0.15, -0.7)); palmTo(q, back, "flat", V(0, 0, 1)); if (!p.prop) { handTo(front, V(-s * 0.17, -0.06, 0.31), -s, k, V(-s, -0.1, -0.25)); palmTo(q, front, "flat", V(0.1 * s, -1, -0.35)); }
    return true; },
  /** ESCONDERSE: encogido, manos sobre la cabeza y temblando; cada poco asoma a mirar. */
  hide: ({ q, t, bt, e, who }) => {
    const k = Math.min(1, e), c = (bt + 0.4) % 2.3, peek = sm((c - 1.25) / 0.2) * (1 - sm((c - 2.0) / 0.2)), tr = 0.014 * Math.sin(t * 48) * (1 - peek);
    q.body.position.set(0, -mix(0.4, 0.27, peek) * k, 0); q.body.rotation.x = q.body.rotation.z = 0; const h = mix(1.28, 0.95, peek) * k; legs(q, [-h, -0.12 * k, 2 * h * 0.98], [-h, 0.12 * k, 2 * h * 0.98]);
    q.torso.rotation.set(mix(0.42, 0.12, peek) * k, 0, tr); q.head.rotation.set(-mix(0.12, 0.08, peek) * k, 0.45 * peek * (hash(Math.floor((bt + 0.4) / 2.3), who) > 0.5 ? 1 : -1), tr * 2); q.head.position.y -= 0.07 * k * (1 - peek);
    for (const sd of [-1, 1]) handTo(sd < 0 ? q.LA : q.RA, at(q, sd * mix(0.24, 0.36, peek), mix(0.56, 0.3, peek), mix(0.22, 0.2, peek)), sd, k, V(1, -0.1, 0.35)); return true; },
  /** PÁNICO: manos a la cabeza, mirando a un lado y a otro, y a ratos los brazos al aire dando saltitos. */
  panic: ({ p, q, t, bt, who }) => {
    const c = (bt + 0.8 * hash(who, 5)) % 2.6, wild = sm((c - 1.35) / 0.18) * (1 - sm((c - 2.42) / 0.18)), f = t * 13, s = Math.sin(f), sway = Math.sin(t * 3.6);
    q.body.rotation.y += 0.42 * sway * (1 - 0.4 * wild); q.torso.rotation.set(0.05 - 0.12 * wild, 0.2 * sway, 0.05 * Math.sin(t * 6.5)); q.head.rotation.y += 0.32 * Math.sin(t * 3.6 + 0.5); q.head.rotation.z += 0.05 * Math.sin(t * 13);
    if (p.prop) return true;
    const w = [Math.sin(f), Math.sin(f + 2.4)]; [q.LA, q.RA].forEach((A, i) => { const sd = i ? 1 : -1; handTo(A, at(q, sd * 0.37, 0.36, 0.06), sd, 1, V(1, 0, 0.2)); if (wild > 0 && A?.sh) handTo(A, V(sd * (0.62 + 0.1 * w[i]), 1.12 + 0.2 * w[i], 0.12), sd, wild, V(1, -0.3, 0)); });
    void s; return true; },
};

// ------------------------------------------------------------------ boca del gesto
/** Gestos que SON la boca: gritar, reírse, bostezar, roncar. */
const BIG_MOUTH = new Set(["scream", "laugh", "stretch", "lie", "sleep"]);
/** Cuánto abre la boca el gesto aunque no hable (0–1). Con voz manda lo que esté más abierto. */
export function mouthFor(p: { pose?: string; bt: number; mood?: string }, open: number, pose = p.pose): number {
  const b = Math.max(0, p.bt), s = Math.abs(Math.sin(b * 8.5));
  if (pose === "fall" && has("clean_frame")) { const sp = spillMouth(p); return sp === null || (open > 0.02 && spillPhase(p) === "dazed") ? open : sp; }   // el grito, los dientes apretados y el quejido; ya en el suelo, manda la voz (Spills.ts)
  if (open > 0 && voiceMeasured() && !BIG_MOUTH.has(pose ?? "") && !(pose === "fall" && b < 0.75)) return open;   // con la voz medida manda la voz: celebrando también cierra los labios en la «b» de «bike» (26-12-2026)
  switch (pose) {
    case "scream": return Math.max(open, 0.86 + 0.12 * Math.sin(b * 29));
    case "laugh": return Math.max(open, 0.36 + 0.55 * Math.abs(Math.sin(b * 10)));
    case "stretch": { const c = b % 2.8; return Math.max(open, 0.95 * sm(c / 0.35) * (1 - sm((c - 1.5) / 0.35))); }   // bostezo
    case "panic": return Math.max(open, 0.42 + 0.3 * s);
    case "fall": return b < 0.75 ? Math.max(open, 0.85) : Math.max(open, 0.2 + 0.15 * s);
    case "recoil": return Math.max(open, 0.6 * (1 - sm((b - 0.5) / 0.5)));
    case "cheer": case "jump": return p.mood === "sad" || p.mood === "angry" ? open : Math.max(open, 0.22 + 0.2 * s);
    case "run": return p.mood === "scared" || p.mood === "shock" ? Math.max(open, 0.5 + 0.3 * s) : open;
    case "hang": return p.mood === "scared" || p.mood === "shock" ? Math.max(open, 0.45 + 0.25 * s) : open;
    case "lie": case "sleep": return LIE.asleep && b > 0.5 ? Math.max(open, 0.12 + 0.34 * Math.max(0, Math.sin(b * 1.7))) : open;   // ronca
    default: return open;
  }
}
/** LA VISERA NO TAPA LOS OJOS: en lo que se inclina hacia delante la cabeza compensa y la cara sigue mirando al público. */
export const FACE_DOWN = 0.13, BOWED = new Set(["bow", "lie", "fall", "grab", "sleep", "ready", "eat", "drink", "write"]);
export function chinUp(q: BodyParts, pose: string) {
  if (BOWED.has(pose)) return; const quick = (q.head.userData.quick as number | undefined) ?? 0, pitch = q.body.rotation.x + q.torso.rotation.x + q.head.rotation.x - quick, max = pose === "facepalm" || pose === "hide" ? 0.3 : FACE_DOWN;
  if (pitch > max) q.head.rotation.x -= 0.9 * (pitch - max);
}
/** Gestos que necesitan las dos manos libres: ahí no se saca la carpeta por defecto (Gary). */
export const FREE_HANDS = (pose: string) => pose in HANDS || pose in WHOLE || pose in DUO;
/** Los de DOS, cuando está solo: lo más parecido que se hace sin nadie delante. */
export const SOLO: Record<string, string> = { shake: "clench", high_five: "cheer", handshake: "wave", whisper: "talk", shove: "punch", pat: "clap" };
/** Empieza (giro, tronco) y termina (manos) un gesto a dos; `null` si no toca. */
export function duo(h: H, ps: string): { body: () => number; hands: () => void } | null {
  const D = h.p.pair !== undefined && h.p.gap !== undefined ? DUO[ps] : undefined; if (!D) return null; const d = duoOf(h);
  const yaw = D.yaw + 0.55 * Math.min(1, Math.max(0, -(h.p.dz ?? 0)) / 0.55);   // si está más atrás, se gira más hacia él
  // en los planos puestos a mano ya viene girado hacia él (`ry`): el abrazo cuenta desde ahí, que si no se le sumaban los dos giros y daba la espalda al público (1-1-2027)
  const e = (ps === "hug" || ps === "pull") && has("clean_frame") ? h.q.body.parent?.matrixWorld.elements : undefined, set = e ? Math.atan2(e[8], e[10]) : 0;
  return { body: () => { h.q.body.rotation.y = mix(h.p.turn ?? 0, d.sd * yaw - set, d.k); return D.body?.(d) || 0; }, hands: () => { duoOf(h); D.hands(d); } };
}
export { fold as laughFold };

/** EL QUE ESTÁ SENTADO TAMBIÉN REACCIONA (25-12-2026: en la mesa, la clase o la sala de juntas, «everyone cheers» y los sentados seguían con las manos en las rodillas; el que «bailaba»,
 *  tumbado encima de la mesa). Con el culo en la silla: brazos arriba, palmas, risa con palmada en la rodilla, dedo que señala o manos a la cabeza. Devuelve la cabezada y sus manos. */
const SEAT_DO: Record<string, string> = { cheer: "cheer", dance: "cheer", flex: "cheer", dance_cup: "cup", toast: "cup", laugh: "laugh", laugh_cup: "laugh", laugh_coffee: "laugh", clap: "clap", point: "point", panic: "panic", papers_drop: "panic", popcorn_drop: "panic", cup_drop: "panic" };
export function seatedAct(role: string, [LA, RA]: [Arm, Arm], t: number, bt: number, i: number): { nod: number; hands: [Arm, number, Grip, number, number, number][] } | null {
  const a = SEAT_DO[role]; if (!a) return null; const u = Math.min(1, Math.max(0, (bt - 0.06 * (i % 4)) / 0.28)), k = u * u * (3 - 2 * u), out = V(1, -0.35, -0.2), w = (sd: number) => 0.5 + 0.5 * Math.sin(t * 6.2 + 0.8 * sd + i * 1.7), cup = /cup|coffee|toast/.test(role) && a !== "panic";
  if (a === "cheer") { handTo(LA, V(-0.45, 1.0 + 0.17 * w(-1), 0.2), -1, k, out); handTo(RA, V(0.45, 1.0 + 0.17 * w(1), 0.2), 1, k, out); return { nod: -0.1, hands: [[LA, -1, "fist", 0, 0, 1], [RA, 1, "fist", 0, 0, 1]] }; }
  if (a === "cup") { handTo(RA, V(0.42, 0.92 + 0.08 * w(1), 0.34), 1, k, out); return { nod: -0.08, hands: [] }; }
  if (a === "clap") { const o = 0.03 + 0.15 * Math.abs(Math.sin(t * 8 + i)); handTo(LA, V(-o, 0.56, 0.44), -1, k, out); handTo(RA, V(o, 0.58, 0.44), 1, k, out); return { nod: 0, hands: [[LA, -1, "flat", -1, 0.2, 0], [RA, 1, "flat", -1, 0.2, 0]] }; }
  if (a === "laugh") { const slap = Math.abs(Math.sin(t * 4.6 + i)); if (!cup) handTo(RA, V(0.08, 0.3, 0.38), 1, k, out); handTo(LA, V(-0.3, 0.06 + 0.2 * slap, 0.46), -1, k, out); return { nod: 0.12 + 0.05 * Math.sin(t * 15 + i), hands: [[LA, -1, "flat", 0, -1, 0], [RA, 1, "open", 0, 0, -1]] }; }
  if (a === "point") { handTo(RA, V(0.24, 0.72 + 0.03 * w(1), 0.6), 1, k, out); return { nod: 0, hands: [] }; }
  const f = 0.02 * Math.sin(t * 17 + i); handTo(LA, V(-0.37 + f, 1.12, 0.18), -1, k, out); handTo(RA, V(0.37 + f, 1.12, 0.18), 1, k, out); return { nod: 0.06 * Math.sin(t * 13), hands: [[LA, -1, "open", -1, 0, 0], [RA, 1, "open", -1, 0, 0]] };
}
