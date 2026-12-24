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

type Arm = { sh?: THREE.Object3D; el: THREE.Object3D };
export type GP = { pose: string; bt: number; fx?: number; from?: string; mood?: string; prop?: string; turn?: number; heading?: number; dur?: number; nib?: boolean; pair?: number; pole?: boolean; cues?: unknown[] };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const sm = (u: number) => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const bell = (x: number, a: number, b: number) => (x <= a || x >= b ? 0 : Math.sin(((x - a) / (b - a)) * Math.PI));

// ------------------------------------------------------------------ brazo que llega a un punto
type Base = { L1: number; L2: number; up: { m: THREE.Object3D; y: number; s: number }[]; lo: { m: THREE.Object3D; y: number; s: number }[]; tips: { m: THREE.Object3D; y: number }[]; s: number };
const BASES = new WeakMap<THREE.Object3D, Base>();
function baseOf(A: Arm): Base {
  const hit = BASES.get(A.el); if (hit) return hit;
  const hand = A.el.children.find((c) => c.userData.handRig) ?? [...A.el.children].filter((c) => (c as THREE.Mesh).isMesh && Math.abs(c.position.y + 0.3) < 0.06).pop(), rig = hand ? HAND_RIG.get(hand as THREE.Mesh) : undefined;
  const L1 = -A.el.position.y, L2 = hand ? -hand.position.y : 0.3, tips = [hand, rig?.index, rig?.thumb].filter((o): o is THREE.Object3D => !!o).map((m) => ({ m, y: m.position.y }));
  const seg = (o: THREE.Object3D, min: number) => o.children.filter((c) => (c as THREE.Mesh).isMesh && !tips.some((t) => t.m === c) && c.position.y > min && c.position.y < 0.1).map((m) => ({ m, y: m.position.y, s: m.scale.y }));
  const b = { L1, L2, up: seg(A.sh!, -L1 - 0.05), lo: seg(A.el, -L2 - 0.02), tips, s: 1 }; BASES.set(A.el, b); return b;
}
/** Brazo de goma: alarga hombro-codo y codo-mano a la vez (1 = como se construyó). */
export function stretchArm(A: Arm | undefined, s: number) {
  if (!A?.sh) return; const b = baseOf(A); if (b.s === s) return; b.s = s;
  A.el.position.y = -b.L1 * s; for (const q of [...b.up, ...b.lo]) { q.m.position.y = q.y * s; q.m.scale.y = q.s * s; } for (const q of b.tips) q.m.position.y = q.y - b.L2 * (s - 1);
}
const DOWN = V(0, -1, 0), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
export const ARM_STRETCH = 1.24;
/** Lleva la mano de `A` a `to` (medidas del tronco). `sd` = −1 izquierda, 1 derecha; `k` = cuánto (0 el gesto que tenía, 1 llega); `pole` = hacia dónde apunta el codo. */
export function handTo(A: Arm | undefined, to: THREE.Vector3, sd: number, k = 1, pole = V(0.9, -0.6, -0.1)) {
  if (!A?.sh || k <= 0) return; const b = baseOf(A), S = A.sh.position, d0 = to.clone().sub(S), dist = d0.length() || 1e-3, reach = b.L1 + b.L2;
  const s = Math.min(ARM_STRETCH, Math.max(1, dist / (reach * 0.985))), a = b.L1 * s, c = b.L2 * s, d = Math.min((a + c) * 0.999, Math.max(Math.abs(a - c) + 1e-3, dist)), dir = d0.multiplyScalar(1 / dist);
  const P = V(pole.x * sd, pole.y, pole.z); P.addScaledVector(dir, -P.dot(dir)); if (P.lengthSq() < 1e-6) P.set(0, 0, 1); P.normalize();
  const x = (a * a - c * c + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x)), elbow = dir.clone().multiplyScalar(x).addScaledVector(P, h), fore = dir.clone().multiplyScalar(d).sub(elbow).normalize();
  Q1.setFromUnitVectors(DOWN, elbow.normalize()); Q2.setFromUnitVectors(DOWN, fore); const e = Q1.clone().invert().multiply(Q2);
  if (k >= 1) { A.sh.quaternion.copy(Q1); A.el.quaternion.copy(e); } else { A.sh.quaternion.slerp(Q1, k); A.el.quaternion.slerp(e, k); }
  stretchArm(A, 1 + (s - 1) * k);
}
/** CAMBIO DE GESTO DEL BRAZO: la MANO va de un sitio al otro por un arco (hacia fuera y hacia delante) y el brazo la sigue. Interpolar los
 *  ángulos daba latigazos cuando el hombro tenía que girar casi media vuelta (de abrazarse a los brazos en alto: 0,95 m en un fotograma). */
export type ArmShot = { sh: THREE.Quaternion; el: THREE.Quaternion; hand: THREE.Vector3; elbow: THREE.Vector3; s: number };
export function armShot(A: Arm): ArmShot {
  const b = baseOf(A), sh = A.sh!, elbow = V(0, A.el.position.y, 0).applyQuaternion(sh.quaternion).add(sh.position), hand = V(0, -b.L2 * b.s, 0).applyQuaternion(A.el.quaternion).applyQuaternion(sh.quaternion).add(elbow);
  return { sh: sh.quaternion.clone(), el: A.el.quaternion.clone(), hand, elbow, s: b.s };
}
export const HAND_S = 0.24, HAND_FAR = 0.16;   // s que tarda la mano: más cuanto más lejos va
export function blendArm(A: Arm, sd: number, from: ArmShot, bt: number) {
  if (!A.sh) return; const to = armShot(A), far = to.hand.distanceTo(from.hand), T = HAND_S + HAND_FAR * Math.min(1, far / 1.1), x = Math.min(1, (bt + 1 / 60) / T); if (x >= 1) return;
  const w = sm(x), p = from.hand.clone().lerp(to.hand, w), arc = 0.2 * far * Math.sin(Math.PI * w); p.x += sd * 0.55 * arc; p.z += 0.8 * arc;
  const pole = from.elbow.clone().lerp(to.elbow, w).sub(A.sh.position); pole.x *= sd; handTo(A, p, sd, 1, pole);
  const a = 1 - sm(x / 0.35), b = sm((x - 0.6) / 0.4), s = BASES.get(A.el)!.s;   // al salir y al llegar, el giro propio de cada gesto (importa para lo que lleva en la mano)
  if (a > 0) { A.sh.quaternion.slerp(from.sh, a); A.el.quaternion.slerp(from.el, a); stretchArm(A, mix(s, from.s, a)); }
  if (b > 0) { A.sh.quaternion.slerp(to.sh, b); A.el.quaternion.slerp(to.el, b); stretchArm(A, mix(s, to.s, b)); }
}
/** Punto de la cabeza (medidas de la cabeza: boca 0,12; ojos 0,3; visera 0,42; cara en z 0,38) en medidas del tronco. */
const at = (q: BodyParts, x: number, y: number, z: number) => { q.head.updateMatrix(); return V(x, y, z).applyMatrix4(q.head.matrix); };
const set = (A: Arm | undefined, x: number, z: number, e: number, ez = 0) => { if (A?.sh) { A.sh.rotation.set(x, 0, z); A.el.rotation.set(e, 0, ez); } };
/** Brazo que lleva algo mientras el otro hace el gesto. */
const carry = (A: Arm | undefined, sd: number) => set(A, -0.35, sd * 0.12, -0.95);

/** Dónde pasa la farola, en medidas del personaje: a la altura de la cara y un palmo por delante. */
export const POLE_GRIP: [number, number] = [1.5, 0.52];
type H = { p: GP; q: BodyParts; t: number; bt: number; e: number; mood: string; who: number; open: number };
/** Entrada del gesto: 0→1 en 0,28 s, pasándose un poco (los gestos nuevos arrancan ya empezados en el corte: bt > 0). */
export const enter = (bt: number) => { const u = Math.max(0, bt) / 0.28; return u >= 1.5 ? 1 : 1 - Math.exp(-u * 4.4) * Math.cos(u * 4.6); };

// ------------------------------------------------------------------ manos que se colocan al final
export const HANDS: Record<string, (h: H) => void> = {
  facepalm: ({ p, q, bt, e }) => {   // se tapa los ojos y se arrastra la mano por la cara, resoplando
    const c = Math.max(0, bt - 0.7) % 2.9, drag = sm((c - 0.35) / 0.9) * (1 - sm((c - 2.3) / 0.4)), y = mix(0.34, 0.15, drag), sd = p.prop ? -1 : 1, A = sd > 0 ? q.RA : q.LA;
    if (p.prop) carry(q.RA, 1); handTo(A, at(q, 0.09 * sd, y, 0.42), sd, Math.min(1, e), V(0.35, -1, 0.3)); },   // codo abajo: con el codo fuera el antebrazo cruzaba la cara
  salute: ({ p, q, bt, e }) => {   // canto de la mano en la visera, codo fuera; cada 2,4 s la baja de golpe y repite
    const c = bt % 2.4, off = bell(c, 1.75, 2.3), sd = p.prop ? -1 : 1; if (p.prop) carry(q.RA, 1);
    handTo(sd > 0 ? q.RA : q.LA, at(q, (0.3 + 0.35 * off) * sd, 0.4 + 0.02 * off, 0.24 + 0.3 * off), sd, Math.min(1, e), V(1, 0.05, -0.15)); },
  look: ({ p, q, e }) => { const sd = p.prop ? -1 : 1; if (p.prop) carry(q.RA, 1); handTo(sd > 0 ? q.RA : q.LA, at(q, 0.17 * sd, 0.42, 0.38), sd, Math.min(1, e), V(1, -0.05, 0)); },   // la mano de visera
  cover: ({ q, bt, e }) => {   // se tapa los ojos… y mira por un lado
    const c = bt % 2.7, peek = sm((c - 1.0) / 0.18) * (1 - sm((c - 1.9) / 0.18));
    handTo(q.LA, at(q, -0.13, 0.29, 0.42), -1, Math.min(1, e), V(0.35, -1, 0.25)); handTo(q.RA, at(q, 0.13 + 0.17 * peek, 0.29 - 0.12 * peek, 0.42 - 0.05 * peek), 1, Math.min(1, e), V(0.35, -1, 0.25)); q.head.rotation.z += 0.1 * peek; },
  think: ({ p, q, bt, e }) => { if (p.prop) return;   // índice en la barbilla y la otra mano sujetando el codo
    handTo(q.RA, at(q, 0.07, 0.04 + 0.025 * Math.abs(Math.sin(bt * 4.2)), 0.38), 1, Math.min(1, e), V(0.6, -0.9, 0.3)); handTo(q.LA, V(0.14, 0.24, 0.27), -1, Math.min(1, e), V(0.9, -0.5, 0.1)); },
  plead: ({ p, q, bt, e }) => { if (p.prop) return; const y = 0.5 + 0.05 * Math.sin(bt * 11) * sm(bt / 0.5);   // manos juntas, rogando
    handTo(q.LA, V(-0.045, y, 0.4), -1, Math.min(1, e), V(1, -0.7, 0)); handTo(q.RA, V(0.045, y, 0.4), 1, Math.min(1, e), V(1, -0.7, 0)); },
  clap: ({ p, q, t, e }) => { if (p.prop) return; const d = 0.05 + 0.24 * Math.abs(Math.cos(t * 8.5)), y = 0.46 + 0.05 * Math.sin(t * 2.1);   // las palmas se juntan de verdad
    handTo(q.LA, V(-d, y, 0.42), -1, Math.min(1, e), V(1, -0.7, 0)); handTo(q.RA, V(d, y, 0.42), 1, Math.min(1, e), V(1, -0.7, 0)); },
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
  hang: ({ p, q, e }) => { if (!p.pole) return;   // agarrado a la farola con las dos manos, una encima de otra, por delante de la cara
    q.body.updateMatrix(); q.torso.updateMatrix(); const M = q.body.matrix.clone().multiply(q.torso.matrix).invert();
    ([[q.LA, -1, -0.1], [q.RA, 1, 0.1]] as const).forEach(([A, sd, x]) => handTo(A, V(x, POLE_GRIP[0], POLE_GRIP[1] - 0.05).applyMatrix4(M), sd, Math.min(1, e), V(0.9, -0.5, 0.1))); },
  write: ({ q, e }) => { handTo(q.LA, V(-0.1, 0.26, 0.4), -1, Math.min(1, e) * 0.6, V(1, -0.6, 0)); },
};
/** LO QUE LLEVA EN UNA MANO, CERCA Y A LA VISTA (24-12-2026, hoja con los 41 objetos): de pie, el café o el móvil colgaban junto a la rodilla y
 *  en los planos medios no se veían; hablando, el brazo del objeto se estiraba hacia un lado, y el micro y el megáfono no se acercaban a la
 *  boca. Ahora lo lleva con el codo doblado delante de la barriga, la otra mano gesticula, y al micro se le habla. Lo que cuelga (bolsas,
 *  regadera, caña, luces) sigue colgando. */
const HANG_LOW = new Set(["bag", "trash_bag", "string_lights", "watering_can", "fishing_rod", "pbank", "flag", "sign", "bat", "ruler", "clipboard", "selfie", "banana"]);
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
const fold = (bt: number) => { const u = (Math.max(0, bt) % 2.3) / 2.3; return sm((u - 0.42) / 0.12) * (1 - sm((u - 0.86) / 0.12)); };

// ------------------------------------------------------------------ cuerpo entero
const legs = (q: BodyParts, l: [number, number, number], r: [number, number, number]) => { q.L.hip.rotation.set(l[0], 0, l[1]); q.L.knee.rotation.set(l[2], 0, 0); q.R.hip.rotation.set(r[0], 0, r[1]); q.R.knee.rotation.set(r[2], 0, 0); };
/** Mano al suelo debajo del hombro (salida de velocista, a gatas): `fwd` = cuánto por delante, en metros del mundo. */
function handToFloor(q: BodyParts, A: Arm | undefined, sd: number, fwd: number, k = 1, lift = 0.05) {
  if (!A?.sh) return; const root = q.body.parent ?? q.body; root.updateWorldMatrix(true, true); const w = A.sh.getWorldPosition(V(0, 0, 0)), f = V(0, 0, 1).transformDirection(q.body.matrixWorld); f.y = 0; f.normalize();
  w.addScaledVector(f, fwd); w.y = lift; q.torso.worldToLocal(w); handTo(A, w, sd, k, V(0.5, 0, -1));
}
export const KNEEL_DROP = 0.345, SIT_DROP_G = 0.3;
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
    case "scream": return Math.max(open, 0.78 + 0.18 * Math.sin(b * 29));
    case "laugh": return Math.max(open, 0.32 + 0.45 * Math.abs(Math.sin(b * 10)));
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
export const FREE_HANDS = (pose: string) => pose in HANDS || pose in WHOLE;
export { fold as laughFold };
