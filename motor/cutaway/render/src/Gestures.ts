/** GESTOS QUE SE LEEN (24-12-2026, revisión del motor entero: hoja con los 49 gestos en movimiento). Fallos vistos: la mano de «facepalm» iba al
 *  cuello, reía y gritaba con la boca cerrada, gritar enfadado era lo mismo que asustarse, el que caía quedaba hecho una bola flotando,
 *  sentado y arrodillado eran maniquíes, y la visera tapaba los ojos en todo lo que se inclina hacia delante.
 *   - `handTo` lleva la mano a un punto exacto (frente, visera, barriga, rodilla) doblando hombro y codo; si no llega, el brazo se estira un
 *     poco, como en los dibujos.
 *   - `WHOLE`: gestos de cuerpo entero con piernas propias. `HANDS`: manos que se colocan al final, cuando el cuerpo ya se ha movido.
 *   - `mouthFor`: la boca del gesto (reír, gritar, bostezar…) aunque no hable.
 *  Todo es función pura del tiempo. */
import * as THREE from "three";
import { HAND_RIG } from "./ClayArms";
import { hash, noise } from "./Natural";
import type { BodyParts } from "./Body";
import { HANDS as LIMB_HANDS, pinHand, type Grip } from "./Limbs";
import { has } from "./upgrades";

type Arm = { sh?: THREE.Object3D; el: THREE.Object3D };
export type GP = { pose: string; bt: number; fx?: number; from?: string; mood?: string; prop?: string; turn?: number; heading?: number; dur?: number; nib?: boolean; pair?: number; gap?: number; wrap?: number; dz?: number; dy?: number; knock?: number; pole?: boolean; don?: boolean; holds?: boolean; cues?: unknown[] };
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
/** Dónde está la mano ahora mismo, en el mundo. */
export const handWorld = (A: Arm) => { const b = baseOf(A); A.el.updateWorldMatrix(true, false); return A.el.localToWorld(V(0, -b.L2 * b.s * b.f, 0)); };
/** BRAZOS CRUZADOS de verdad (24-12-2026): a su largo, las manos solo se juntaban en el pecho, como rezando. En los dibujos el antebrazo se estira lo que haga
 *  falta: uno pasa por encima del otro y cada mano llega al brazo contrario. `deep`: cuánto sobresale el pecho. */
export function crossArms(LA: Arm | undefined, RA: Arm | undefined, e: number, deep = 0.29) {
  ([[LA, -1, 0.05, 0], [RA, 1, -0.07, 0.07]] as [Arm | undefined, number, number, number][]).forEach(([A, sd, up, out]) => { if (!A?.sh) return; const b = baseOf(A), S = A.sh.position, w = Math.abs(S.x);
    const arm = V(sd * (w + 0.05), S.y - 0.27, 0.1).sub(S).normalize(), elbow = arm.clone().multiplyScalar(b.L1).add(S), fore = V(-sd * w * 0.52, S.y - 0.2 + up, deep + out).sub(elbow), far = fore.length(); fore.divideScalar(far);
    Q1.setFromUnitVectors(DOWN, arm); Q2.setFromUnitVectors(DOWN, fore); const el = Q1.clone().invert().multiply(Q2); A.sh.quaternion.slerp(Q1, e); A.el.quaternion.slerp(el, e); stretchArm(A, 1, 1 + (far / b.L2 - 1) * e); });
}
/** Lo grande que se lleva con las dos manos: cuánto queda por encima y por delante del punto medio de las manos en la postura de llevarlo (medidas del tronco). */
export function carryOffset(LA: Arm, RA: Arm, inLeft: boolean, p0: THREE.Vector3) {
  const pt = (A: Arm, s: number, v: THREE.Vector3) => { const b = baseOf(A), sh = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.5, 0, s * 0.06)), el = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.2, 0, -s * 0.42)); return v.clone().applyQuaternion(el).add(V(0, -b.L1, 0)).applyQuaternion(sh).add(A.sh!.position); };
  const l = pt(LA, -1, V(0, -baseOf(LA).L2, 0)), r = pt(RA, 1, V(0, -baseOf(RA).L2, 0)); return pt(inLeft ? LA : RA, inLeft ? -1 : 1, p0).sub(l.add(r).multiplyScalar(0.5));
}
/** Punto de la cabeza (medidas de la cabeza: boca 0,12; ojos 0,3; visera 0,42; cara en z 0,38) en medidas del tronco. */
export const at = (q: BodyParts, x: number, y: number, z: number) => { q.head.updateMatrix(); return V(x, y, z).applyMatrix4(q.head.matrix); };
/** Fija la forma de una mano y hacia dónde mira su palma (`to`, medidas del tronco). */
export function palmTo(q: BodyParts, A: Arm | undefined, to: Grip, dir: THREE.Vector3, big = 1, flex = 0) { const h = A?.el.children.find((c) => LIMB_HANDS.has(c)); if (!h) return; q.torso.updateWorldMatrix(true, false); const d = dir.transformDirection(q.torso.matrixWorld); pinHand(h, { to, palm: [d.x, d.y, d.z], big, ...(flex ? { flex } : {}) }); }
/** Lo mismo, con la dirección ya en el mundo (gestos a dos). */
function palmW(A: Arm | undefined, to: Grip, d: THREE.Vector3) { const h = A?.el.children.find((c) => LIMB_HANDS.has(c)); if (h) pinHand(h, { to, palm: [d.x, d.y, d.z] }); }
export const HUG_STRETCH = 1.5;   // para rodear al otro el brazo da de sí
/** Las dos palmas, una frente a otra (rogar, aplaudir). */
const palms = (q: BodyParts) => { palmTo(q, q.LA, "flat", V(1, 0, 0.12)); palmTo(q, q.RA, "flat", V(-1, 0, 0.12)); };
const set = (A: Arm | undefined, x: number, z: number, e: number, ez = 0) => { if (A?.sh) { A.sh.rotation.set(x, 0, z); A.el.rotation.set(e, 0, ez); } };
/** Brazo que lleva algo mientras el otro hace el gesto. */
const carry = (A: Arm | undefined, sd: number) => set(A, -0.35, sd * 0.12, -0.95);

/** Dónde pasa la farola, en medidas del personaje: a la altura de la cara y un palmo por delante. */
export const POLE_GRIP: [number, number] = [1.5, 0.52];
export type H = { p: GP; q: BodyParts; t: number; bt: number; e: number; mood: string; who: number; open: number };
/** Entrada del gesto: 0→1 en 0,28 s, pasándose un poco (los gestos nuevos arrancan ya empezados en el corte: bt > 0). */
export const enter = (bt: number) => { const u = Math.max(0, bt) / 0.28; return u >= 1.5 ? 1 : 1 - Math.exp(-u * 4.4) * Math.cos(u * 4.6); };

// ------------------------------------------------------------------ manos que se colocan al final
export const CLAP_W = 8.5, HOP_W = 6.2, SNEAK_W = 3.2;   // rad/s de las palmadas, de los botes de «cheer» y de los pasos de puntillas: foley.py pone ahí cada sonido
export const HANDS: Record<string, (h: H) => void> = {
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
    handTo(q.RA, at(q, 0.07, 0.04 + 0.025 * Math.abs(Math.sin(bt * 4.2)), 0.38), 1, Math.min(1, e), V(0.6, -0.9, 0.3)); handTo(q.LA, V(0.14, 0.24, 0.27), -1, Math.min(1, e), V(0.9, -0.5, 0.1)); },
  plead: ({ p, q, bt, e }) => { if (p.prop) return; const y = 0.5 + 0.05 * Math.sin(bt * 11) * sm(bt / 0.5), cel = has("cel_look"), x = cel ? 0.1 : 0.045;   // manos juntas, rogando
    handTo(q.LA, V(-x, y + (cel ? 0.05 : 0), 0.4), -1, Math.min(1, e), cel ? V(0.45, -1, 0) : V(1, -0.7, 0)); handTo(q.RA, V(x, y + (cel ? 0.05 : 0), 0.4), 1, Math.min(1, e), cel ? V(0.45, -1, 0) : V(1, -0.7, 0)); if (cel) palms(q); },
  clap: ({ p, q, bt, e }) => { if (p.prop) return; const cel = has("cel_look"), d = (cel ? 0.085 : 0.05) + 0.24 * Math.abs(Math.cos(bt * CLAP_W)), y = 0.46 + 0.05 * Math.sin(bt * 2.1);   // las palmas se juntan de verdad
    handTo(q.LA, V(-d, y, 0.42), -1, Math.min(1, e), cel ? V(0.6, -1, 0) : V(1, -0.7, 0)); handTo(q.RA, V(d, y, 0.42), 1, Math.min(1, e), cel ? V(0.6, -1, 0) : V(1, -0.7, 0)); if (cel) palms(q); },
  shiver: ({ p, q, t, e }) => { if (p.prop) return; const r = 0.03 * Math.sin(t * 9);   // se abraza y se frota los brazos
    handTo(q.LA, V(0.25, 0.33 + r, 0.24), -1, Math.min(1, e), V(0.8, -0.8, 0.5)); handTo(q.RA, V(-0.25, 0.42 - r, 0.25), 1, Math.min(1, e), V(0.8, -0.8, 0.5)); },
  scream: ({ p, q, t, bt, e, mood }) => { const k = Math.min(1, e);
    if (mood === "angry") {   // ABRONCA: puño en alto que amenaza y el otro atrás; no las manos en la cara, que es susto
      const j = Math.max(0, Math.sin(bt * 9)); set(q.LA, 0.45 * k, -0.42 * k, -0.95 * k); if (p.prop) set(q.RA, 0.3 * k, 0.4 * k, -0.9 * k); else handTo(q.RA, V(0.62, 1.02 - 0.22 * j, 0.2 + 0.24 * j), 1, k, V(1, -0.5, -0.3)); }
    else { const w = 0.012 * Math.sin(t * 47); if (!p.prop) handTo(q.RA, at(q, 0.34, 0.13 + w, 0.24), 1, k); handTo(q.LA, at(q, -0.34, 0.13 - w, 0.24), -1, k); } },
  laugh: ({ p, q, bt, e }) => { const f = fold(bt), k = Math.min(1, e), slap = f * Math.abs(Math.sin(bt * 10));   // una mano en la barriga, la otra golpea el muslo cuando se dobla
    handTo(q.LA, V(-0.06, 0.2, 0.27), -1, k, V(1, -0.2, 0.1)); if (!p.prop) handTo(q.RA, V(mix(0.12, 0.3, f), mix(0.24, 0.02, f) + 0.14 * slap, mix(0.27, 0.27, f)), 1, k, V(1, -0.2, 0.1)); },
  kiss: ({ p, q, bt, e }) => { if (p.pair !== undefined || p.prop) return; const c = bt % 1.9, out = sm((c - 0.55) / 0.3) * (1 - sm((c - 1.5) / 0.3));   // tira un beso al público
    const m = at(q, 0.05, 0.1, 0.44); handTo(q.RA, m.lerp(V(0.46, 0.62, 0.55), out), 1, Math.min(1, e), V(1, -0.7, 0)); handTo(q.LA, V(0.02, 0.36, 0.26), -1, Math.min(1, e)); },
  hug: ({ p, q, t, bt, e }) => { if (p.prop) return; const o = 1 - sm((bt - 0.42) / 0.3), r = 0.025 * Math.sin(t * 5);   // a solas: abre los brazos y se abraza a sí mismo
    handTo(q.LA, V(0.24, 0.36 + r, 0.25).lerp(V(-0.72, 0.62, 0.3), o), -1, Math.min(1, e), V(0.8, -0.8, 0.5)); handTo(q.RA, V(-0.24, 0.44 - r, 0.26).lerp(V(0.72, 0.62, 0.3), o), 1, Math.min(1, e), V(0.8, -0.8, 0.5)); },
  hang: ({ p, q, e }) => { if (!p.pole) return;   // agarrado a la farola con las dos manos, una encima de otra, por delante de la cara
    q.body.updateMatrix(); q.torso.updateMatrix(); const M = q.body.matrix.clone().multiply(q.torso.matrix).invert();
    ([[q.LA, -1, -0.1], [q.RA, 1, 0.1]] as const).forEach(([A, sd, x]) => handTo(A, V(x, POLE_GRIP[0], POLE_GRIP[1] - 0.05).applyMatrix4(M), sd, Math.min(1, e), V(0.9, -0.5, 0.1))); },
  write: ({ q, e }) => { handTo(q.LA, V(-0.1, 0.26, 0.4), -1, Math.min(1, e) * 0.6, V(1, -0.6, 0)); },
  // --- 25-12-2026 (vídeos del día de Navidad): lo que hacían de pie con los brazos caídos
  inspect: ({ q, bt, e }) => {   // MIRAR POR DEBAJO: levanta lo que lleva por encima de los ojos, le da la vuelta (uprightProps, flipK) y lo mira desde abajo
    const sd = q.inLeft ? -1 : 1, A = q.inLeft ? q.LA : q.RA, B = q.inLeft ? q.RA : q.LA, k = Math.min(1, e), w = 0.02 * Math.sin(bt * 3.1); q.head.rotation.x -= 0.2 * k; q.head.rotation.z -= 0.07 * sd * k;
    handTo(A, V(0.56 * sd, 1.14 + w, 0.4), sd, k, V(1, -0.6, -0.1)); handTo(B, V(-0.2 * sd, 0.5 + w, 0.42), -sd, k, V(1, -0.6, -0.1)); },
  ears: ({ p, q, t, e }) => { const k = Math.min(1, e), w = 0.012 * Math.sin(t * 31), top = !!(q as { raccoon?: boolean }).raccoon;   // SE TAPA LOS OÍDOS («it's loud»): las palmas en las orejas, encogido
    q.head.rotation.x += 0.12 * k; q.head.rotation.z += 0.05 * Math.sin(t * 7) * k; const y = top ? 0.52 : 0.31; handTo(q.LA, at(q, -0.35, y - 0.14 + w, 0.24), -1, k, V(1, 0.1, -0.2)); if (p.prop) carry(q.RA, 1); else handTo(q.RA, at(q, 0.35, y - 0.14 - w, 0.24), 1, k, V(1, 0.1, -0.2)); },
  work: ({ p, q, bt, e }) => {   // MANOS A LA OBRA: las dos manos se turnan sobre la mesa (envolver, amasar, montar, teclear)
    const k = Math.min(1, e), a = bt * WORK_W, one = (A: BodyParts["LA"], sd: number, f: number) => handTo(A, V(sd * (0.15 + 0.1 * Math.cos(a * 0.5 + f)), 0.2 + 0.11 * Math.max(0, Math.sin(a + f)), 0.45 + 0.05 * Math.sin(a * 0.5 + f)), sd, k, V(1, -0.5, -0.15));
    one(q.LA, -1, 0); if (!p.prop) one(q.RA, 1, Math.PI); q.head.rotation.x += 0.07 * k; },
  hammer: ({ q, bt, e }) => {   // MARTILLAZOS: lo levanta despacio y lo deja caer; la otra mano sujeta
    const k = Math.min(1, e), A = q.inLeft ? q.LA : q.RA, B = q.inLeft ? q.RA : q.LA, sd = q.inLeft ? -1 : 1, up = hammerUp(bt);
    handTo(A, V(sd * mix(0.2, 0.42, up), mix(0.3, 1.02, up), mix(0.56, 0.2, up)), sd, k, V(1, -0.5, -0.4)); handTo(B, V(-sd * 0.1, 0.18, 0.5), -sd, k, V(1, -0.5, 0)); },
  sprinkle: ({ q, bt, e }) => {   // ECHAR SAL: el salero boca abajo a la altura del pecho, a sacudidas, con la otra mano debajo
    const sd = q.inLeft ? -1 : 1, A = q.inLeft ? q.LA : q.RA, B = q.inLeft ? q.RA : q.LA, k = Math.min(1, e), w = 0.05 * Math.sin(bt * SALT_W); handTo(A, V(0.27 * sd, 0.72 + w, 0.5), sd, k, V(1, -0.6, -0.1)); handTo(B, V(0.02 * sd, 0.22, 0.46), -sd, k, V(1, -0.6, 0)); },
  finger_pull: ({ q, bt, e }) => {   // TIRAR CON UN DEDO: engancha el tirador y lo trae hacia sí sin esfuerzo, con la otra mano en la cadera
    const k = Math.min(1, e), u = sm((bt - PULL_AT) / PULL_S); handTo(q.RA, V(mix(0.78, 0.5, u), mix(0.5, 0.44, u), mix(0.24, 0.52, u)), 1, k, V(0.6, -0.9, -0.1)); handTo(q.LA, V(-0.27, 0.06, 0.1), -1, k, V(1, 0.1, -0.3)); },
};
export const SALT_W = 19, WORK_W = 10.5, HAMMER_HZ = 2.1, PULL_AT = 0.35, PULL_S = 0.55;
/** 1 = martillo arriba, 0 = en la mesa. Cae en HAMMER_HIT (foley.py pone ahí el golpe). */
export const HAMMER_HIT = 0.72;
export const hammerUp = (bt: number) => { const c = (Math.max(0, bt) * HAMMER_HZ) % 1; return c < 0.6 ? sm(c / 0.6) : c < HAMMER_HIT ? 1 - Math.pow((c - 0.6) / (HAMMER_HIT - 0.6), 2) : 0; };
/** LO QUE LLEVA EN UNA MANO, CERCA Y A LA VISTA (24-12-2026, hoja con los 41 objetos): de pie, el café o el móvil colgaban junto a la rodilla y
 *  en los planos medios no se veían; hablando, el brazo del objeto se estiraba hacia un lado, y el micro y el megáfono no se acercaban a la
 *  boca. Ahora lo lleva con el codo doblado delante de la barriga, la otra mano gesticula, y al micro se le habla. Lo que cuelga (bolsas,
 *  regadera, caña, luces) sigue colgando. */
const HANG_LOW = new Set(["bag", "trash_bag", "watering_can", "fishing_rod", "catch_net", "pbank", "flag", "sign", "bat", "ruler", "clipboard", "selfie", "banana"]);
export const SPEAK_PROPS = new Set(["mic", "megaphone"]), SPEAK_POSES = new Set(["talk", "stand", "shrug", "point", "scream", "laugh", "look"]);
const HELD_FLAT = new Set(["smartphone", "phone", "phone_light", "phone_dead", "card", "scanner", "paddle", "diploma"]);   // siguen a la mano: algo más bajos, para que se les vea la cara
export function holdOne({ p, q, t, e, open }: H, ps: string) {
  if (!p.prop || q.inLeft === undefined || q.big || HANG_LOW.has(p.prop)) return; const say = SPEAK_PROPS.has(p.prop) && SPEAK_POSES.has(ps); if (!say && ps !== "talk" && ps !== "stand") return;
  const sd = q.inLeft ? -1 : 1, A = q.inLeft ? q.LA : q.RA, free = q.inLeft ? q.RA : q.LA, k = Math.min(1, e), s = (p.fx ?? 0.5) * 9;
  if (say) handTo(A, at(q, 0.12 * sd, -0.2, 0.46), sd, k, V(0.7, -1, 0.1));
  else if (p.prop === "foam_finger") handTo(A, V(sd * (0.4 + 0.1 * Math.sin(t * 5.4)), 1.22, 0.1), sd, k, V(1, 0, -0.2));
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
type DH = H & { sd: number; gap: number; wrap: number; k: number; cam: Arm | undefined; back: Arm | undefined; cs: number; bs: number };
type Duo = { yaw: number; body?: (h: DH) => number | void; hands: (h: DH) => void };   // `body` devuelve cuánto se echa la cadera hacia un lado (los pies siguen plantados)
const duoOf = (h: H): DH => { const sd = Math.sign(h.p.pair ?? 1) || 1, L = sd > 0; Object.assign(OFF, { sd, gap: h.p.gap ?? 0.95, dz: h.p.dz ?? 0, dy: h.p.dy ?? 0 }); return { ...h, sd, gap: h.p.gap ?? 0.95, wrap: h.p.wrap ?? 0.27, k: Math.min(1, h.e), cam: L ? h.q.LA : h.q.RA, back: L ? h.q.RA : h.q.LA, cs: L ? -1 : 1, bs: L ? 1 : -1 }; };   // cam = brazo del lado de la cámara
export const DUO: Record<string, Duo> = {
  /** ABRAZO: un brazo por delante y otro por la espalda del otro, la cabeza en su hombro, y cada poco aprieta. */
  hug: { yaw: 0.78, body: ({ q, sd, k, bt }) => { const sq = Math.max(0, Math.sin(bt * 3.1)); q.torso.rotation.x += (0.06 + 0.05 * sq) * k; q.head.rotation.z -= sd * 0.17 * k; },
    hands: ({ q, sd, gap, wrap, k, cam, back, cs, bs, bt }) => { const sq = 0.05 * Math.max(0, Math.sin(bt * 3.1));
      if (has("cel_look")) {   // RODEANDO al otro (25-12-2026): a la altura de la cara y sin llegar, las manos le tapaban la barbilla. Ahora van a la cintura y a la espalda, con el brazo de goma, y uno pasa por encima del otro
        const up = sd < 0 ? 0.09 : -0.02, z = 0.74 * wrap + 0.05; handTo(back, near(q, sd * (gap + 0.04), 1.0, -wrap * 0.7), bs, k, V(0.8, -0.5, 0.3), 1, HUG_STRETCH); handTo(cam, near(q, sd * (gap + 0.15 - sq), 0.83 + up, z), cs, k, V(0.6, -1, 0.5), 1, HUG_STRETCH); palmW(cam, "flat", V(-sd * 0.5, 0, -0.85)); return; }
      handTo(back, near(q, sd * (gap + 0.05), 1.12, -wrap * 0.8), bs, k, V(0.8, -0.5, 0.3)); handTo(cam, near(q, sd * (gap + 0.12 - sq), 0.98, wrap + 0.05), cs, k, V(0.6, -1, 0.5)); } },
  /** BESO en la mejilla: manos en los hombros del otro, se estira y sube un pie por detrás. */
  kiss: { yaw: 0.6, body: ({ q, k, bt }) => { const u = sm((bt - 0.18) / 0.3) * (1 - sm((bt - 1.5) / 0.4)); q.torso.rotation.x += 0.13 * u * k; q.head.rotation.x -= 0.08 * u; },
    hands: ({ q, sd, gap, k, cam, back, cs, bs, bt }) => { handTo(back, near(q, sd * (gap - 0.12), 1.13, -0.08), bs, k, V(0.8, -0.6, 0.2)); handTo(cam, near(q, sd * (gap - (has("cel_look") ? 0.1 : 0.17)), has("cel_look") ? 0.93 : 1.08, 0.22), cs, k, V(0.6, -1, 0.4)); if (has("cel_look")) palmW(cam, "flat", V(sd * 0.35, 0, -0.9));   // en el brazo del otro, no en su barbilla
      const pop = sm((bt - 0.32) / 0.2) * (1 - sm((bt - 1.5) / 0.3)), leg = sd > 0 ? q.L : q.R; leg.knee.rotation.x += 1.25 * pop; leg.hip.rotation.x += 0.16 * pop; } },
  /** PUÑETAZO: guardia alta y golpes que llegan a la cara del otro, uno con cada mano y con todo el cuerpo detrás. */
  punch: { yaw: 0.85, body: ({ q, sd, k, bt }) => { const { x, i } = jab(bt); q.torso.rotation.y += sd * (i % 2 ? -0.3 : 0.62) * x; q.torso.rotation.x += (0.1 + 0.14 * x) * k; return sd * (i % 2 ? 0.1 : 0.17) * x; },   // el hombro del puño va por delante
    hands: ({ q, sd, gap, k, cam, back, cs, bs, bt }) => { const { x, i } = jab(bt), g1 = near(q, sd * 0.3, 1.1, 0.25), g2 = near(q, sd * 0.27, 1.17, 0.0), hit = (z: number) => near(q, sd * (gap - 0.14), 1.22, z);
      handTo(cam, i % 2 ? g1 : g1.lerp(hit(0.14), x), cs, k, V(0.8, -0.7, -0.2)); handTo(back, i % 2 ? g2.lerp(hit(0.03), x) : g2, bs, k, V(0.8, -0.7, -0.2)); } },
  /** DAR: se lo ofrece con el brazo estirado hacia el otro y espera, insistiendo un poco. */
  give: { yaw: 0.62, body: ({ q, k, bt }) => { q.torso.rotation.x += (0.1 + 0.03 * Math.sin(bt * 4.2)) * k; },
    hands: ({ p, q, sd, gap, k, cam, back, cs, bs, bt }) => { const d = Math.min(0.62, gap * 0.58) + 0.03 * Math.sin(bt * 4.2), y = 0.95 + 0.02 * Math.sin(bt * 4.2 + 1); if (q.big) { const x = Math.min(0.5, gap * 0.5) + 0.02 * Math.sin(bt * 4.2); handTo(cam, near(q, sd * (x - 0.07), y - 0.13, 0.37), cs, k, V(0.9, -0.8, 0)); handTo(back, near(q, sd * (x + 0.05), y - 0.13, 0.1), bs, k, V(0.9, -0.8, 0)); const root = q.body.parent; if (root) root.userData.bigDuo = true; return; }
      const mine = p.prop && q.inLeft !== undefined ? (q.inLeft ? -1 : 1) : cs, A = mine < 0 ? q.LA : q.RA, B = mine < 0 ? q.RA : q.LA; handTo(A, near(q, sd * d, y, 0.24), mine, k, V(0.7, -1, 0)); handTo(B, near(q, sd * 0.14, 0.9, 0.27), -mine, k * 0.9, V(1, -0.6, 0)); } },
  /** QUITAR: echa mano a lo que tiene el otro y tira hacia sí, una y otra vez. */
  grab: { yaw: 0.72, body: ({ q, sd, k, bt }) => { const w = tug(bt); q.torso.rotation.x += (0.2 - 0.36 * w) * k; return -sd * 0.08 * w; },
    hands: ({ q, sd, gap, k, cam, back, cs, bs, bt }) => { const d = mix(gap - 0.24, gap * 0.52, tug(bt)); handTo(cam, near(q, sd * d, 0.94, 0.3), cs, k, V(0.8, -0.8, 0)); handTo(back, near(q, sd * d, 0.98, 0.1), bs, k, V(0.8, -0.8, 0)); } },
  /** TIRAR DEL OTRO: agarrado a su brazo con las dos manos, echado hacia atrás y a tirones. */
  pull: { yaw: 0.8, body: ({ q, sd, k, bt }) => { const w = tug(bt); q.torso.rotation.x = -(0.2 + 0.13 * w) * k; q.head.rotation.x += 0.17 * k; return -sd * (0.05 + 0.07 * w) * k; },
    hands: ({ q, sd, gap, k, cam, back, cs, bs }) => { handTo(cam, near(q, sd * (gap - 0.2), 0.9, 0.24), cs, k, V(0.6, -1, 0)); handTo(back, near(q, sd * (gap - 0.28), 0.84, 0.12), bs, k, V(0.6, -1, 0)); } },
  /** SACUDIR: agarrado a los hombros del otro con las dos manos, adelante y atrás deprisa; si el otro está tumbado, echado encima de él. */
  shake: { yaw: 0.85, body: ({ p, q, sd, k, bt }) => { const w = Math.sin(bt * SHAKE_W); q.torso.rotation.x += (0.16 + 0.09 * w + 0.5 * Math.max(0, -(p.dy ?? 0))) * k; q.head.rotation.x -= 0.1 * k; return sd * 0.05 * w * k; },
    hands: ({ q, sd, gap, k, cam, back, cs, bs, bt }) => { const d = gap - 0.17 + 0.07 * Math.sin(bt * SHAKE_W); handTo(cam, near(q, sd * d, 1.07, 0.2), cs, k, V(0.7, -1, 0)); handTo(back, near(q, sd * (d + 0.02), 1.1, -0.03), bs, k, V(0.7, -1, 0)); } },
  /** EMPUJÓN: toma impulso y le planta las dos manos en el pecho. */
  shove: { yaw: 0.85, body: ({ q, sd, bt, wrap }) => { const x = wrap === 0 ? strain(bt) : push(bt); q.torso.rotation.x += -0.12 * (1 - x) + (wrap === 0 ? 0.4 : 0.26) * x; if (wrap === 0) q.head.rotation.x -= 0.16 * x; return sd * 0.13 * x; },
    hands: ({ q, sd, gap, wrap, k, cam, back, cs, bs, bt }) => { const d = mix(0.22, gap - 0.2, wrap === 0 ? strain(bt) : push(bt)); handTo(cam, near(q, sd * d, 1.03, 0.2), cs, k, V(1, -0.5, -0.2)); handTo(back, near(q, sd * d, 1.05, 0.0), bs, k, V(1, -0.5, -0.2)); } },
  /** CHOCA ESOS CINCO: la mano atrás, palmada arriba en medio de los dos, y puño de celebración. */
  high_five: { yaw: 0.55, body: ({ q, bt }) => { const c = five(bt); q.torso.rotation.x += -0.1 * c.wind + 0.06 * c.hit; q.body.position.y += 0.02 * c.hit; q.head.rotation.x -= 0.08 * c.hit; },
    hands: ({ p, q, sd, gap, cam, back, cs, bs, bt }) => { const c = five(bt), A = p.prop && q.inLeft === (back === q.LA) ? cam : back, a = A === back ? bs : cs, B = A === back ? cam : back, b = A === back ? cs : bs;
      const up = near(q, sd * mix(0.2, gap * 0.5, c.hit), mix(1.34, 1.44, c.hit), mix(0.1, 0.2, c.hit)), pump = near(q, sd * 0.33, 0.98 + 0.13 * Math.max(0, Math.sin(bt * 11)), 0.3); handTo(A, up.lerp(pump, c.end), a, 1, V(1, -0.6, 0)); if (!p.prop) handTo(B, near(q, -sd * mix(0.12, 0.3, c.end), 0.86 + 0.13 * c.end * Math.max(0, Math.sin(bt * 11)), 0.26), b, 0.85, V(1, -0.5, 0)); } },
  /** APRETÓN DE MANOS: las dos manos en medio, arriba y abajo. */
  handshake: { yaw: 0.6, body: ({ q, k }) => { q.torso.rotation.x += 0.08 * k; },
    hands: ({ p, q, sd, gap, k, cam, cs, back, bs, t, bt }) => { const y = 0.93 + 0.055 * Math.sin(t * 10) * (0.35 + 0.65 * Math.exp(-Math.max(0, bt - 1.1) * 1.6)); handTo(back, near(q, sd * gap * 0.5, y, 0.2), bs, k, V(0.6, -1, 0)); if (!p.prop) handTo(cam, near(q, sd * (gap * 0.5 - 0.07), y - 0.07, 0.27), cs, k * sm((bt - 0.7) / 0.35), V(0.6, -1, 0.2)); } },   // al rato pone la otra mano encima: qué efusivo
  /** CUCHICHEAR: se inclina a la oreja del otro con la mano de pantalla en la boca. */
  whisper: { yaw: 0.5, body: ({ q, sd, k, t }) => { q.torso.rotation.z -= sd * 0.13 * k; q.torso.rotation.x += 0.05 * k; q.head.rotation.z -= sd * 0.13 * k; q.head.rotation.y += sd * 0.1 * k; q.head.rotation.x += 0.02 * Math.sin(t * 9); },
    hands: ({ p, q, sd, k, cam, cs, back, bs }) => { handTo(cam, at(q, sd * 0.3, 0.14, 0.46), cs, k, V(0.5, -1, 0.2)); if (has("cel_look")) palmW(cam, "flat", V(sd * 0.75, 0, -0.6)); if (!p.prop) handTo(back, near(q, sd * 0.1, 0.86, 0.32), bs, 0.8 * k, V(1, -0.5, 0)); } },
  /** PALMADITA en la espalda o en el hombro: consuela o da la enhorabuena. */
  pat: { yaw: 0.55, body: ({ q, sd, k }) => { q.head.rotation.z -= sd * 0.08 * k; },
    hands: ({ p, q, sd, gap, wrap, k, cam, back, cs, bs, bt }) => { const d = Math.abs(Math.sin(bt * 7.5)); void wrap; handTo(back, near(q, sd * (gap - 0.2), 1.13 + 0.1 * d, 0.1), bs, k, V(0.8, -0.6, 0)); if (!p.prop) handTo(cam, near(q, -sd * 0.1, 0.84, 0.34), cs, 0.85 * k, V(1, -0.3, -0.2)); } },
};
/** SUJETAR LA PUERTA (25-12-2026, «you're holding the door for a guy»: la puerta estaba abierta sola y él, a su lado, señalando). Con `holds` la
 *  mano derecha está siempre agarrada al tirador, haga lo que haga el resto: lo que se hacía con esa mano pasa a la otra. HOLD = dónde queda el
 *  tirador de la puerta (m, desde sus pies; el sitio lo coloca con `near` y `nz`). */
export const HOLD: [number, number, number] = [0.555, 0.98, 0.075], TO_LEFT = new Set(["wave", "point", "give", "grab", "phone", "thumbs_up", "punch", "salute", "drink", "eat", "scream", "finger_pull"]);
export function holdDoor(H: { q: BodyParts; bt: number }, ps: string) {
  const { q } = H; if (!q.RA?.sh || !q.LA?.sh) return;
  if (TO_LEFT.has(ps)) ([[q.RA.sh, q.LA.sh], [q.RA.el, q.LA.el]] as const).forEach(([r, l]) => l.quaternion.set(r.quaternion.x, -r.quaternion.y, -r.quaternion.z, r.quaternion.w));
  Object.assign(OFF, { sd: 1, gap: 9, dz: 0, dy: 0 }); handTo(q.RA, near(q, HOLD[0], HOLD[1], HOLD[2]), 1, 1, V(0.7, -1, -0.2));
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
const push = (bt: number) => sm((bt - 0.14) / (SHOVE_AT - 0.14)) * (1 - 0.35 * sm((bt - 0.9) / 0.5));
export const FIVE_AT = 0.42;   // s: cuándo suena la palmada
const five = (bt: number) => ({ wind: sm(bt / 0.2) * (1 - sm((bt - 0.28) / 0.12)), hit: sm((bt - 0.28) / (FIVE_AT - 0.28)) * (1 - sm((bt - 0.8) / 0.25)), end: sm((bt - 0.85) / 0.3) });
/** Gestos de contacto que, si no hay nadie al lado, se hacen de otra manera. */
const fold = (bt: number) => { const u = (Math.max(0, bt) % 2.3) / 2.3; return sm((u - 0.42) / 0.12) * (1 - sm((u - 0.86) / 0.12)); };

// ------------------------------------------------------------------ cuerpo entero
export const legs = (q: BodyParts, l: [number, number, number], r: [number, number, number]) => { q.L.hip.rotation.set(l[0], 0, l[1]); q.L.knee.rotation.set(l[2], 0, 0); q.R.hip.rotation.set(r[0], 0, r[1]); q.R.knee.rotation.set(r[2], 0, 0); };
/** Mano al suelo debajo del hombro (salida de velocista, a gatas): `fwd` = cuánto por delante, en metros del mundo. */
function handToFloor(q: BodyParts, A: Arm | undefined, sd: number, fwd: number, k = 1, lift = 0.05) {
  if (!A?.sh) return; const root = q.body.parent ?? q.body; root.updateWorldMatrix(true, true); const w = A.sh.getWorldPosition(V(0, 0, 0)), f = V(0, 0, 1).transformDirection(q.body.matrixWorld); f.y = 0; f.normalize();
  w.addScaledVector(f, fwd); w.y = lift; q.torso.worldToLocal(w); handTo(A, w, sd, k, V(0.5, 0, -1));
}
export const KNEEL_DROP = 0.345, SIT_DROP_G = 0.3;
/** De qué manera se sienta esta vez (25-12-2026: contento se sentaba siempre igual, con las manos en las rodillas): va cambiando cada vez que se sienta en el vídeo. */
const sitWay = (p: GP) => { const q = p as GP & { nth?: number; vs?: number }; return ((q.nth ?? 0) + (q.vs ?? 0)) % 4; };
export const FALL_AT = 0.38;   // s: cuándo da con la espalda en el suelo (el golpe de sonido va ahí)
export const WHOLE: Record<string, (h: H, flat?: (knee: THREE.Object3D, ang: number, S: number) => void) => boolean> = {
  /** RESBALÓN: los pies se van, vuela tumbándose de lado (atravesado en pantalla, con la cara al público), rebota dos veces y patalea. */
  fall: ({ p, q, t, bt }) => {
    const sd = p.heading !== undefined && Math.abs(Math.sin(p.heading)) > 0.3 ? Math.sign(Math.sin(p.heading)) : p.pair !== undefined ? -p.pair : (p.fx ?? 0.5) > 0.5 ? 1 : -1;   // la cabeza cae hacia −sd (atrás si corría; lejos del compañero)
    const u = Math.min(1, bt / FALL_AT), a = bt - FALL_AT, k = u * u * (1.6 - 0.6 * u), rot = 1.5 * k;
    const b1 = a > 0 && a < 0.26 ? Math.sin((a / 0.26) * Math.PI) : 0, b2 = a >= 0.26 && a < 0.42 ? Math.sin(((a - 0.26) / 0.16) * Math.PI) : 0;
    q.body.rotation.x = 0; q.body.rotation.y *= 1 - k; q.body.rotation.z = sd * (rot + 0.1 * b1); q.body.position.x = (sd * 1.02 - (p.pair ?? 0) * 0.35) * k; q.body.position.y = 0.34 * Math.sin(u * Math.PI) * (1 - 0.35 * u) + 0.265 * k + 0.13 * b1 + 0.04 * b2;
    const kick = a > 0.1 ? Math.exp(-Math.max(0, a - 0.5) * 0.9) : 0, w = Math.sin(t * 15), air = bell(u, 0, 1);
    legs(q, [-0.75 * air - 0.5 * k - 0.55 * kick * w, 0.12 * k, 0.5 * air + 0.55 * k + 0.4 * kick * Math.max(0, w)], [-1.15 * air - 0.25 * k + 0.55 * kick * w, -0.05 * k, 0.35 * air + 0.35 * k + 0.4 * kick * Math.max(0, -w)]);
    const fl = 0.35 * kick * Math.sin(t * 13), up = bell(bt, 0, 0.5), rest = sm((bt - 0.95) / 0.3), top = mix(1.5, 0.32, rest);   // el brazo de arriba se agita y acaba cayendo a plomo
    const hi = sd > 0 ? q.RA : q.LA, lo = sd > 0 ? q.LA : q.RA; set(hi, -0.35 * air - 0.35 * rest, sd * (top + 0.8 * up - fl), -0.3 * rest, sd * (0.35 + 0.3 * fl) * (1 - rest)); set(lo, -0.35 * air, -sd * (1.5 + 0.8 * up + fl * 0.4), 0, -sd * 0.35);
    q.torso.rotation.set(0.1 * b1, 0, sd * -0.1 * k); q.head.rotation.set(-0.12 * air, 0, sd * (-0.22 * k + 0.25 * b1 + 0.07 * rest * Math.sin(t * 2.4))); return true; },
  /** SENTADO CON ACTITUD: cada ánimo se sienta de una manera; gesticula al hablar y no para quieto. */
  sit: ({ p, q, t, bt, mood, who, open }) => {
    const n = noise(t * 0.6, who + 3), talk = Math.min(1, open * 2.4), hold = !!p.prop, breathe = 0.02 * Math.sin(t * 2.3);
    q.body.rotation.x = q.body.rotation.z = 0; q.body.position.x = 0; q.body.position.y = -SIT_DROP_G; q.L.hip.userData.sitHip = true;
    if (p.nib) return false;   // comiendo a la mesa: lo lleva actArms
    const lap = (A: Arm | undefined, sd: number, z = 0.3, y = 0.0) => handTo(A, V(0.17 * sd, y, z), sd, 1, V(1, 0.1, -0.4));
    const cup = () => { const c = (bt + who) % 4.2, sip = 0; void c; handTo(q.RA, V(0.3, 0.34 + 0.06 * n + sip, 0.4), 1, 1, V(1, -0.7, 0)); };
    const say = (A: Arm | undefined, sd: number, d: number) => { const g = Math.max(0, Math.sin(bt * 5.1 + d)) * talk; handTo(A, V((0.17 + 0.3 * g) * sd, 0.02 + 0.56 * g, 0.3 + 0.1 * g), sd, 1, V(1, -0.5, -0.1)); };
    if (mood === "smug") {   // el jefe: repantigado, tobillo sobre la rodilla y brazo por detrás del respaldo
      q.torso.rotation.set(-0.2 + breathe, 0.1 * n, 0.05); q.head.rotation.x = 0.1; q.head.rotation.z += 0.06; legs(q, [-1.5, 0.1, 1.5], [-1.78, 0.34, 0.95 + 0.1 * Math.sin(t * 5)]); q.R.hip.rotation.y = -0.75;
      handTo(q.LA, V(-0.56, 0.42, -0.16), -1, 1, V(1, 0.2, -0.4)); if (hold) cup(); else say(q.RA, 1, 0);
    } else if (mood === "sad" || mood === "cry" || mood === "bored") {   // hundido, codos en las rodillas
      q.torso.rotation.set(0.42 + breathe, 0, 0.03 * n); q.head.rotation.x = -0.12 + 0.06 * Math.sin(t * 0.9); legs(q, [-1.5, -0.12, 1.5], [-1.5, 0.12, 1.5]);
      handTo(q.LA, V(-0.09, 0.02, 0.44), -1, 1, V(1, -0.2, 0)); if (hold) handTo(q.RA, V(0.12, 0.06, 0.46), 1, 1, V(1, -0.2, 0)); else handTo(q.RA, V(0.09, 0.02, 0.44), 1, 1, V(1, -0.2, 0));
    } else if (mood === "angry") {   // brazos cruzados y la pierna que no para
      q.torso.rotation.set(0.05 + breathe, 0.1 * n, 0); legs(q, [-1.5, -0.1, 1.5], [-1.5 - 0.05 * Math.abs(Math.sin(t * 13)), 0.1, 1.5 - 0.05 * Math.abs(Math.sin(t * 13))]);
      handTo(q.LA, V(0.2, 0.3, 0.27), -1, 1, V(0.9, -0.6, 0.4)); if (hold) cup(); else handTo(q.RA, V(-0.2, 0.36, 0.29), 1, 1, V(0.9, -0.6, 0.4));
    } else if (mood === "scared" || mood === "shock") {   // tieso, agarrado a las rodillas
      q.torso.rotation.set(-0.05, 0, 0.012 * Math.sin(t * 41)); q.head.rotation.y += 0.3 * Math.sign(noise(t * 0.9, who + 8)); legs(q, [-1.52, 0.1, 1.5 + 0.03 * Math.sin(t * 39)], [-1.52, -0.1, 1.5 - 0.03 * Math.sin(t * 39)]);
      lap(q.LA, -1, 0.42, -0.02); if (hold) cup(); else lap(q.RA, 1, 0.42, -0.02);
    } else if (mood === "stoned") {   // derretido en la silla
      q.torso.rotation.set(-0.3 + breathe, 0, 0.1 * Math.sin(t * 0.9)); q.head.rotation.x += 0.12; q.head.rotation.z += 0.14 * Math.sin(t * 0.9 - 0.8); legs(q, [-1.38, -0.3, 1.18], [-1.38, 0.3, 1.18]);
      handTo(q.LA, V(-0.28, -0.06, 0.24), -1); if (hold) cup(); else handTo(q.RA, V(0.28, -0.06, 0.24), 1);
    } else if (sitWay(p) === 1 && !hold) {   // a gusto: echado hacia atrás, las manos detrás de la cabeza y el tobillo sobre la rodilla, moviendo el pie
      q.torso.rotation.set(-0.24 + breathe, 0.06 * n, 0); q.head.rotation.x += 0.17; legs(q, [-1.5, 0.12, 1.5], [-1.77, 0.32, 0.95 + 0.09 * Math.sin(t * 4.4)]); q.R.hip.rotation.y = -0.72;
      handTo(q.LA, V(-0.29, 1.0, -0.12), -1, 1, V(1, 0.3, 0.15)); handTo(q.RA, V(0.29, 1.0, -0.12), 1, 1, V(1, 0.3, 0.15));
    } else if (sitWay(p) === 3 && !hold) {   // embobado: los codos en las rodillas y la barbilla en los puños, balanceando los pies
      const sw = 0.2 * Math.sin(t * 2.6); q.torso.rotation.set(0.36 + breathe, 0, 0.03 * n); q.head.rotation.x = -0.3 + 0.03 * Math.sin(t * 1.6); q.head.rotation.z += 0.07 * Math.sin(t * 1.1); legs(q, [-1.5, -0.12, 1.5 - Math.max(0, sw)], [-1.5, 0.12, 1.5 - Math.max(0, -sw)]);
      handTo(q.LA, V(-0.13, 0.62, 0.4), -1, 1, V(0.7, -1, 0.3)); handTo(q.RA, V(0.13, 0.62, 0.4), 1, 1, V(0.7, -1, 0.3));
    } else {   // atento: se inclina hacia quien habla, balancea los pies y gesticula
      const sw = 0.16 * Math.sin(t * 3.1); q.torso.rotation.set(0.1 + 0.06 * talk + breathe, 0.12 * n, 0.04 * Math.sin(t * 1.3)); legs(q, [-1.5, -0.1, 1.5 - Math.max(0, sw)], [-1.5, 0.1, 1.5 - Math.max(0, -sw)]);
      say(q.LA, -1, 2.4); if (hold) cup(); else say(q.RA, 1, 0);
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
  /** SALIDA DE VELOCISTA («OLYMPIC SPRINTER» era arrodillarse con los brazos abiertos): manos en el suelo, y al final del plano sube la cadera. */
  ready: ({ p, q, t, bt, e }, flat) => {
    const k = Math.min(1, e), dir = (p.fx ?? 0.5) > 0.62 ? -1 : 1, T = Math.max(0.7, (p.dur ?? 1.9) - 0.5), s = sm((bt - T) / 0.22), tr = 0.006 * Math.sin(t * 44) * s;
    q.body.rotation.set(0, mix(q.body.rotation.y, dir * 1.12, k), 0); q.body.position.set(0, mix(0, mix(-0.4, -0.2, s), k), 0); q.torso.rotation.set(mix(0, mix(0.98, 1.24, s), k) + tr, 0, 0); q.head.rotation.set(-mix(0.72, 0.9, s) * k, dir * -0.32 * k, 0);
    const F = dir > 0 ? q.L : q.R, B = dir > 0 ? q.R : q.L;
    F.hip.rotation.set(mix(-1.95, -1.6, s) * k, 0, 0); F.knee.rotation.set(mix(2.15, 1.55, s) * k, 0, 0); B.hip.rotation.set(mix(-0.72, -0.62, s) * k, 0, 0); B.knee.rotation.set(mix(2.0, 1.25, s) * k, 0, 0);
    if (flat) { const S = (l: typeof F) => l.hip.position.y + l.knee.position.y; flat(F.knee, 0.35 * k, S(F)); flat(B.knee, 0.15 * k, S(B)); }
    handToFloor(q, q.LA, -1, 0.1, k); handToFloor(q, q.RA, 1, 0.1, k); return true; },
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
/** Cuánto abre la boca el gesto aunque no hable (0–1). Con voz manda lo que esté más abierto. */
export function mouthFor(p: { pose?: string; bt: number; mood?: string }, open: number, pose = p.pose): number {
  const b = Math.max(0, p.bt), s = Math.abs(Math.sin(b * 8.5));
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
    default: return open;
  }
}
/** LA VISERA NO TAPA LOS OJOS: en lo que se inclina hacia delante la cabeza compensa y la cara sigue mirando al público. */
export const FACE_DOWN = 0.13, BOWED = new Set(["bow", "lie", "fall", "grab", "sleep", "ready", "eat", "drink", "write"]);
export function chinUp(q: BodyParts, pose: string) {
  if (BOWED.has(pose)) return; const pitch = q.body.rotation.x + q.torso.rotation.x + q.head.rotation.x, max = pose === "facepalm" || pose === "hide" ? 0.3 : FACE_DOWN;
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
  return { body: () => { h.q.body.rotation.y = mix(h.p.turn ?? 0, d.sd * yaw, d.k); return D.body?.(d) || 0; }, hands: () => { duoOf(h); D.hands(d); } };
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
