import * as THREE from "three";
import { isAsleep, setAsleep, sideLook } from "./ClayEyes";
import { eyeLines } from "./EyeLine";
import { lipState, setLips } from "./ClaySpeech";

/** CARA AL PÚBLICO (27-12-2026, mirando los nueve vídeos de los apuros a tamaño real). En una conversación, quien se gira hacia el otro quedaba de perfil puro: la cabeza es una bola, así que se veía media cara apretada en
 *  el borde, la boca era una raya fuera de la barba y un mapache, una esfera con nariz. En una serie eso no se dibuja: el cuerpo mira al otro, la cara se queda a tres cuartos para que se vea hablar y los ojos se van
 *  hacia él. Aquí se hace igual: al dibujar, la cabeza gira hacia la cámara lo justo (nunca más de 51° de lado) y las pupilas compensan. Quien está de espaldas sigue de espaldas. Si lleva algo a la cara (come, piensa, habla
 *  por teléfono, se tapa los ojos), gira desde la cintura, con las manos y lo que lleven. Dos caras pegadas (un beso, un susurro) no se tocan. Se pone y se quita en cada fotograma. */
const FAR: [number, number][] = [[0, 0], [35, 35], [90, 47], [100, 51], [118, 118], [180, 180]];
/** A cuántos grados de la cámara se dibuja una cara que está a `a` grados. */
export function seenAt(a: number): number { for (let i = 1; i < FAR.length; i++) if (a <= FAR[i][0]) { const [a0, b0] = FAR[i - 1], [a1, b1] = FAR[i]; return b0 + ((b1 - b0) * (a - a0)) / (a1 - a0); } return a; }
/** LA CARA DE QUIEN HABLA (28-12-2026: la abuela decía «look at you boys» de espaldas a nosotros, pellizcando una mejilla). En una serie, al que habla se le ve la boca: la cabeza se vuelve hasta 58° por encima del hombro. Solo quien
 *  está del todo de espaldas (más de 160°) se queda como está. */
export function saysAt(a: number): number { return a <= 100 ? seenAt(a) : Math.max(FAR[3][1], a - 58 * (1 - ss(150, 172, a))); }
const ss = (a: number, b: number, x: number) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const F = new THREE.Vector3(), U = new THREE.Vector3(), V = new THREE.Vector3(), E = new THREE.Vector3(), P = new THREE.Vector3(), H = new THREE.Vector3(), Q = new THREE.Quaternion(), T = new THREE.Quaternion();
export type Turned = { o: THREE.Object3D; q: THREE.Quaternion; root?: THREE.Object3D }[];
const shown = (o: THREE.Object3D) => { for (let q: THREE.Object3D | null = o; q; q = q.parent) if (!q.visible) return false; return true; };
const twist = (o: THREE.Object3D, a: number, out: Turned, root?: THREE.Object3D) => { out.push({ o, q: o.quaternion.clone(), root }); o.parent!.getWorldQuaternion(Q); U.set(0, 1, 0).applyQuaternion(Q.invert()); o.quaternion.premultiply(T.setFromAxisAngle(U, a)); o.updateMatrix(); o.updateWorldMatrix(false, true); };
const TIP = new THREE.Euler(), tip = (o: THREE.Object3D, down: number, roll: number, out: Turned) => { out.push({ o, q: o.quaternion.clone() }); o.quaternion.multiply(T.setFromEuler(TIP.set(down, 0, roll))); o.updateMatrix(); o.updateWorldMatrix(false, true); };
/** Gestos con la mano en la cara de OTRO (pellizcarle la mejilla): la suya está libre, y la cabeza puede volverse sin mover el brazo. */
const REACH = new Set(["cheek", "slap", "pat", "give", "point", "feed"]);
type Rig = { root: THREE.Object3D; torso: THREE.Object3D; hands: THREE.Object3D[] };
const RIGS = new WeakMap<THREE.Object3D, Rig | null>();
function rigOf(head: THREE.Object3D): Rig | null { const had = RIGS.get(head); if (had !== undefined) return had; let r: THREE.Object3D | null = head; while (r && !r.userData.arms) r = r.parent; const arms = r?.userData.arms as { el: THREE.Object3D }[] | undefined, got = r && arms && head.parent ? { root: r, torso: head.parent, hands: arms.map((a) => a.el) } : null; if (got) RIGS.set(head, got); return got; }
/** `f` dibuja la cara de este momento; se guarda cómo estaban la boca y los párpados para poder dibujarla otra vez, igual, con los ojos hacia otro lado. */
export function keepFace(f: () => void) { const s = lipState(), z = isAsleep(); return () => { const s0 = lipState(), z0 = isAsleep(); setLips(s); setAsleep(z); f(); setLips(s0); setAsleep(z0); }; }
/** Gira hacia el público las caras de `heads` para esta cámara; devuelve cómo estaban (`faceBack`). */
export function faceAudience(heads: THREE.Object3D[], cam: THREE.Camera): Turned {
  E.setFromMatrixPosition(cam.matrixWorld); const L = heads.filter(shown).flatMap((h) => { const rig = rigOf(h); if (!rig) return []; h.updateWorldMatrix(true, true); return [{ h, rig, c: h.localToWorld(new THREE.Vector3(0, 0.3, 0)), s: h.getWorldScale(new THREE.Vector3()).x }]; }), out: Turned = [];
  const aims = eyeLines(L.map((q) => ({ root: q.rig.root, h: q.h, c: q.c, s: q.s })), E);   // a quién mira cada uno (EyeLine.ts)
  for (const q of L) {
    const aim = aims.get(q.rig.root), redo = q.rig.root.userData.redoFace as (() => void) | undefined; const ps = (q.rig.root.userData.papel as { pose?: string } | undefined)?.pose ?? "", reach = REACH.has(ps); let near = 9; if (!reach) for (const el of q.rig.hands) near = Math.min(near, el.localToWorld(H.set(0, -0.34, 0.06)).distanceTo(q.c) / q.s);
    const body = 1 - ss(0.46, 0.72, near), look = (d: number) => { if (redo) { sideLook((aim?.side ?? 0) + (aim ? aim.turn * body : 0) - d, aim?.tall ?? 0, aim?.lid ?? 0); redo(); sideLook(0); } }; if (aim && body < 0.99) { twist(q.h, (1 - body) * aim.turn, out); if (Math.abs(aim.nod) + Math.abs(aim.roll) > 1e-3) tip(q.h, (1 - body) * aim.nod, (1 - body) * aim.roll, out); }   // con la mano en la cara, solo los ojos
    F.set(0, 0, 1).transformDirection(q.h.matrixWorld); U.set(0, 1, 0).transformDirection(q.h.matrixWorld); V.copy(E).sub(q.c); const flat = Math.hypot(V.x, V.z), skip = () => { if (aim && redo && Math.abs(aim.side) + Math.abs(aim.turn) + Math.abs(aim.tall) + aim.lid > 0.005) { look(0); if (!out.length || out[out.length - 1].o !== q.h) out.push({ o: q.h, q: q.h.quaternion.clone() }); out[out.length - 1].root = q.rig.root; } }; if (flat < 1e-3 || U.y < 0.5) { skip(); continue; }
    const a = Math.atan2(V.z * F.x - V.x * F.z, V.x * F.x + V.z * F.z), deg = Math.abs(a) * 180 / Math.PI; const says = aim?.says ?? 0; if (deg <= FAR[1][0] || deg >= (says > 0 ? 172 : FAR[4][0])) { skip(); continue; }
    let w = ss(0.5, 0.75, U.y) * (1 - ss(0.7, 1.3, Math.abs(V.y) / flat));   // tumbado, o visto desde arriba, no
    if (!(reach && says > 0)) for (const o of L) if (o !== q) { P.copy(o.c).sub(q.c); if (P.x * F.x + P.z * F.z > 0) w *= ss(0.31, 0.36, P.length() / (q.s + o.s)); }   // la cara de alguien pegada a la suya (tocándose es 0,30)
    const d = Math.sign(a) * (seenAt(deg) + says * (saysAt(deg) - seenAt(deg)) - deg) * Math.PI / 180 * w; if (Math.abs(d) < 1e-3) { skip(); continue; }
    if (body > 0.01) twist(q.rig.torso, Math.max(-0.7, Math.min(0.7, body * d)), out); if (body < 0.99) twist(q.h, (1 - body) * d, out);
    if (redo) { look(d); out[out.length - 1].root = q.rig.root; }
  }
  return out;
}
export const faceBack = (L: Turned) => { for (let i = L.length - 1; i >= 0; i--) { const { o, q } = L[i]; o.quaternion.copy(q); o.updateMatrix(); o.updateWorldMatrix(false, true); } };
