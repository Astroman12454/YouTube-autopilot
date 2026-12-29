/** MOVIMIENTOS DE PERSONAS DE VERDAD (29-12-2026, Luis: «mete todas»). Un baile o una carcajada hechos a mano con senos se notan: todo se mueve a la vez y a compás. Aquí el
 *  cuerpo entero sigue una grabación de estudio (CMU, `tools/mocap.py`; aviso y licencia en `real/NOTICE.md`), pasada a las medidas de cada personaje: la cadera, el tronco y la
 *  cabeza giran como los de la persona, los pies pisan donde pisó (a escala de sus piernas) y las manos llegan a donde llegaron (a escala de sus brazos).
 *  Función pura del tiempo. Cada fila: cadera (3, en largos de pierna), giro de la pelvis (4), del tronco respecto a ella (4), cabeza (3°: cabeceo, giro, ladeo), por mano su
 *  sitio desde el hombro (3, en largos de brazo) y hacia dónde va el codo (3), y por pie el tobillo (3), hacia dónde va la rodilla (3) y su giro (2°). 0 = lado −x (LA, L). */
import * as THREE from "three";
import type { BodyParts } from "./Body";
import { armLengths, handTo } from "./Gestures";
import { lowest } from "./Spills";
import { flatFoot } from "./Feet";

export type Clip = { from: string; fps: number; w: number; f: number[][] };
export type RealOpt = {
  /** cuánto se queda en su sitio: 1 no se mueve de sus pies, 0 recorre lo que recorrió la persona */ stay?: number;
  /** giro del cuerpo entero (rad) */ yaw?: number; /** al revés, como en un espejo */ mirror?: boolean;
  /** exageración de dibujos en tronco y cabeza (1 = tal cual) */ more?: number; /** funde el final con el principio (s) */ loop?: number };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), D = Math.PI / 180, UP = V(0, 1, 0), ID = new THREE.Quaternion();
const sm = (u: number) => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); };
const QUATS = [3, 7], SIDES = [14, 20], FEET = [26, 34];

function lerpRow(a: number[], b: number[], k: number): number[] {
  if (k <= 0) return a; const o = a.map((x, i) => x + (b[i] - x) * k);
  for (const i of QUATS) { const q = new THREE.Quaternion(a[i], a[i + 1], a[i + 2], a[i + 3]).slerp(new THREE.Quaternion(b[i], b[i + 1], b[i + 2], b[i + 3]), k); o[i] = q.x; o[i + 1] = q.y; o[i + 2] = q.z; o[i + 3] = q.w; }
  return o;
}
const raw = (c: Clip, f: number) => { const n = c.f.length - 1, x = Math.min(n, Math.max(0, f)), i = Math.min(n - 1, Math.floor(x)); return n < 1 ? c.f[0] : lerpRow(c.f[i], c.f[i + 1], x - i); };
/** La postura en el segundo `s`. Con `loop`, el final se funde con el principio y vuelve a empezar sin salto. */
export function rowAt(c: Clip, s: number, loop = 0): number[] {
  const f = Math.max(0, s) * c.fps, n = c.f.length - 1; if (!loop) return raw(c, f);
  const m = Math.min(n / 2, loop * c.fps), len = n - m, x = f % len; return x < m && f >= len ? lerpRow(raw(c, len + x), raw(c, x), sm(x / m)) : raw(c, x);
}
export const clipLen = (c: Clip, loop = 0) => (c.f.length - 1) / c.fps - loop;
function flip(r: number[]): number[] {
  const o = r.slice(), q = (i: number) => { o[i + 1] = -r[i + 1]; o[i + 2] = -r[i + 2]; }; o[0] = -r[0]; q(3); q(7); o[12] = -r[12]; o[13] = -r[13];
  for (const [[a, b], n] of [[SIDES, 6], [FEET, 8]] as const) for (const [x, y] of [[a, b], [b, a]]) for (let i = 0; i < n; i++) o[x + i] = (i === 0 || i === 3 || (n === 8 && i === 7) ? -1 : 1) * r[y + i];
  return o;
}
const powQ = (q: THREE.Quaternion, k: number) => { const w = Math.min(1, Math.max(-1, q.w)), a = Math.acos(Math.abs(w)), s = Math.sin(a); if (s < 1e-4 || k === 1) return q; const g = w < 0 ? -1 : 1, z = Math.sin(a * k) / s * g; return q.set(q.x * z, q.y * z, q.z * z, Math.cos(a * k)); };
const M = new THREE.Matrix4();

/** Pone el cuerpo entero como estaba la persona. */
export function play(q: BodyParts, row: number[], o: RealOpt = {}) {
  const r = o.mirror ? flip(row) : row, { body, torso, head } = q, H = q.L.hip.position.y || 0.72, L1 = -q.L.knee.position.y, S = H - L1, ay = S / 3, L2 = S - ay, L = L1 + L2, stay = o.stay ?? 0.6, yaw = new THREE.Quaternion().setFromAxisAngle(UP, o.yaw ?? 0);
  const dx = r[0] * stay, dz = r[2] * stay, at = (x: number, y: number, z: number) => V((x - dx) * L, ay + y * L, (z - dz) * L).applyQuaternion(yaw);
  const more = o.more ?? 1, qp = new THREE.Quaternion(r[3], r[4], r[5], r[6]).normalize().premultiply(yaw), qs = powQ(new THREE.Quaternion(r[7], r[8], r[9], r[10]).normalize(), more);
  const hips = at(r[0], r[1], r[2]); hips.y = Math.min(hips.y, H + 0.6);
  body.scale.set(1, 1, 1); body.quaternion.copy(qp); body.position.copy(hips).sub(V(0, H, 0).applyQuaternion(qp));
  torso.quaternion.copy(qs); head.rotation.set(r[11] * D * more, r[12] * D, r[13] * D * more);
  // los pies, donde pisó: cadera y rodilla se resuelven, y la suela queda como la llevaba
  const inv = qp.clone().invert();
  ([q.L, q.R] as const).forEach((g, i) => {
    const k = FEET[i], s = i ? 1 : -1, half = Math.abs(g.hip.position.x), fy = r[k + 7] * D, wide = V(s * Math.max(0, half - 0.1 * L), 0, 0).applyAxisAngle(UP, fy).applyQuaternion(yaw);   // las caderas del muñeco son más anchas: los pies también
    const A = at(r[k], Math.max(0, r[k + 1]), r[k + 2]).add(wide).sub(body.position).applyQuaternion(inv).sub(g.hip.position), pole = V(r[k + 3], r[k + 4], r[k + 5]).applyQuaternion(yaw).applyQuaternion(inv);
    const d = Math.min(L * 0.9995, Math.max(Math.abs(L1 - L2) + 0.02, A.length())), n = A.normalize(), cosH = (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), a = Math.acos(Math.min(1, Math.max(-1, cosH)));
    pole.addScaledVector(n, -pole.dot(n)); if (pole.lengthSq() < 1e-6) pole.set(0, 0, 1).addScaledVector(n, -n.z); pole.normalize();
    const th = n.clone().multiplyScalar(Math.cos(a)).addScaledVector(pole, Math.sin(a)), y = th.clone().negate(), z = pole.clone().addScaledVector(th, -pole.dot(th)).normalize(), x = V().crossVectors(y, z);
    g.hip.quaternion.setFromRotationMatrix(M.makeBasis(x, y, z)); const bend = Math.PI - Math.acos(Math.min(1, Math.max(-1, (L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2)))); g.knee.rotation.set(bend, 0, 0);
    const K = qp.clone().multiply(g.hip.quaternion).multiply(g.knee.quaternion), Z = V(0, 0, 1).applyQuaternion(K), Y = V(0, 1, 0).applyQuaternion(K), up = Math.max(-0.7, Math.min(0.9, r[k + 6] * D));
    flatFoot(g.knee, Math.max(-1.1, Math.min(1.1, Math.atan2(Z.y, Y.y) + up)), S);
  });
  const low = lowest(q); if (low < 0) body.position.y -= low;
  // las manos, donde las llevaba
  const it = qp.clone().multiply(qs).invert();
  ([q.LA, q.RA] as const).forEach((A, i) => {
    if (!A?.sh) return; const k = SIDES[i], s = i ? 1 : -1, [a, b] = armLengths(A as never), rel = V(r[k], r[k + 1], r[k + 2]).applyQuaternion(yaw).applyQuaternion(it).multiplyScalar((a + b) * 0.98), e = V(r[k + 3], r[k + 4], r[k + 5]).applyQuaternion(yaw).applyQuaternion(it); e.x *= s;
    handTo(A as never, rel.add(A.sh.position), s, 1, e);
  });
}
