import * as THREE from "three";
import { skullOf } from "./Hats";

/** DOS CABEZAS NUNCA SE METEN UNA EN OTRA (24-12-2026, hoja de un vídeo de Rocco: al abrazarse, las dos caras se fundían en una de tres ojos).
 *  Las cabezas de los personajes son mucho más anchas que sus cuerpos: cuando los cuerpos se juntan (abrazo, cuchicheo, beso) las cabezas se
 *  montaban. Aquí, ya colocados los dos, si las calaveras se tocan cada uno echa el tronco y el cuello hacia su lado lo justo para quedar
 *  mejilla con mejilla, como en los dibujos. Se deshace al empezar el fotograma siguiente: no se acumula. */
type Parts = { head: THREE.Object3D; torso: THREE.Object3D; c: THREE.Vector3; R: number; back?: { q: THREE.Quaternion; p: THREE.Vector3 } };
const PARTS = new WeakMap<THREE.Object3D, Parts | null>();
/** A qué parte de la suma de los radios se quedan: un pelín menos de 1, que se toquen. */
export const CHEEK = 0.97;
const LEAN = 0.5, NECK = 0.24, MAX = 0.7;   // parte que pone el tronco; tope del cuello (m); tope de separación (m)
function partsOf(root: THREE.Object3D): Parts | null {
  if (PARTS.has(root)) return PARTS.get(root)!; let head: THREE.Object3D | null = null; root.traverse((o) => { if (!head && o.userData.head) head = o; });
  const h = head as THREE.Object3D | null, s = h && h.parent ? skullOf(h) : null, out = s ? { head: h!, torso: h!.parent!, c: s.c.clone(), R: s.R } : null; PARTS.set(root, out); return out;
}
/** Antes de volver a poner la pose: deja el tronco y el cuello como estaban. */
export function headsBack(root: THREE.Object3D) { const P = PARTS.get(root); if (!P?.back) return; P.torso.quaternion.copy(P.back.q); P.head.position.copy(P.back.p); P.back = undefined; }
export function headsApart(a: THREE.Object3D, b: THREE.Object3D) {
  if (!a.visible || !b.visible) return; const A = partsOf(a), B = partsOf(b); if (!A || !B) return;
  const at = (P: Parts) => P.head.localToWorld(P.c.clone()), wide = (P: Parts) => P.R * P.head.getWorldScale(new THREE.Vector3()).x, need = () => { const p = at(A), q = at(B), n = (wide(A) + wide(B)) * CHEEK, dx = q.x - p.x, rest = Math.hypot(q.y - p.y, q.z - p.z); return { sg: Math.sign(dx) || 1, lack: rest >= n ? 0 : Math.min(MAX, Math.max(0, Math.sqrt(n * n - rest * rest) - Math.abs(dx))) }; };
  a.updateWorldMatrix(true, true); b.updateWorldMatrix(true, true); const first = need(); if (first.lack <= 0.004) return;
  ([[A, -first.sg], [B, first.sg]] as [Parts, number][]).forEach(([P, sd]) => { P.back = { q: P.torso.quaternion.clone(), p: P.head.position.clone() };
    const root = P.torso.getWorldPosition(new THREE.Vector3()), h = Math.max(0.3, at(P).y - root.y), ang = -Math.asin(Math.max(-0.5, Math.min(0.5, (sd * first.lack * 0.5 * LEAN) / h)));
    const up = P.torso.parent!.getWorldQuaternion(new THREE.Quaternion()), turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), ang); P.torso.quaternion.premultiply(up.clone().invert().multiply(turn).multiply(up)); P.torso.updateWorldMatrix(true, true); });
  const left = need(); if (left.lack <= 0.004) return;
  ([[A, -left.sg], [B, left.sg]] as [Parts, number][]).forEach(([P, sd]) => { const q = P.torso.getWorldQuaternion(new THREE.Quaternion()).invert(), s = P.torso.getWorldScale(new THREE.Vector3());
    P.head.position.add(new THREE.Vector3(sd * Math.min(NECK, left.lack * 0.5), 0, 0).applyQuaternion(q).divide(s)); P.head.updateWorldMatrix(true, true); });
}
