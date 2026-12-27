import * as THREE from "three";
import { CARRY } from "./Carry";
import { JOINTS } from "./Limbs";
import { armShot } from "./Gestures";

/** LOS BRAZOS, POR FUERA DEL CUERPO (27-12-2026, Luis: «hay veces que los brazos atraviesan a la persona y eso no puede ser»). Cada gesto está pensado para un cuerpo medio, y encima se le suman el balanceo, el
 *  peso y el paso de una pose a otra: en el de la barriga, el antebrazo acababa dentro de la camisa. Aquí, con la postura ya puesta, se mira por dónde van codo, antebrazo y mano, y lo que cae dentro
 *  sale a la superficie. El brazo no se estira ni se encoge: solo giran el hombro y el codo. Medir: `node tools/arm_through.mjs`. */
const NY = 44, NA = 36, DY = 0.025, Y0 = -0.3;
type Shell = { r: Float32Array; head: { o: THREE.Object3D; c: THREE.Vector3; r: number } | null };
type Arm = Parameters<typeof armShot>[0];
const SHELLS = new WeakMap<THREE.Object3D, Shell>(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), P = new THREE.Vector3();
const skip = (o: THREE.Object3D, torso: THREE.Object3D) => { for (let q: THREE.Object3D | null = o; q && q !== torso; q = q.parent) { const u = q.userData; if (!q.visible || u.armSide !== undefined || u.handRig || u.limb || u.head || u.propName || u.addon || u.noInk || u.blob || u.tail) return true; } return false; };
/** La superficie del tronco en su propio espacio: hasta dónde llega el cuerpo a cada altura y en cada dirección. Se hace una vez, con la persona recién puesta. */
export function shellOf(root: THREE.Object3D, torso: THREE.Object3D, arms: Arm[]): Shell {
  const had = SHELLS.get(torso); if (had) return had; const r = new Float32Array(NY * NA), inv = new THREE.Matrix4(), M = new THREE.Matrix4(), mine = new Set<THREE.Object3D>(arms.map((a) => a.sh as THREE.Object3D)); let head: Shell["head"] = null;
  root.updateMatrixWorld(true); inv.copy(torso.matrixWorld).invert();
  const put = (x: number, y: number, z: number) => { const i = Math.round((y - Y0) / DY); if (i < 0 || i >= NY) return; const j = Math.round(((Math.atan2(x, z) / (2 * Math.PI) + 1) % 1) * NA) % NA, k = i * NA + j, d = Math.hypot(x, z); if (d > r[k]) r[k] = d; };
  const walk = (o: THREE.Object3D) => { if (mine.has(o) || JOINTS.has(o)) return; if (o.userData.head) { const m = o.children.find((q) => (q as THREE.Mesh).isMesh) as THREE.Mesh | undefined; if (m) { m.geometry.computeBoundingSphere(); const b = m.geometry.boundingSphere!; head = { o: m, c: b.center.clone(), r: b.radius }; } return; } if (o !== torso && skip(o, torso)) return;
    const m = o as THREE.Mesh, mat = m.material as THREE.Material | undefined; if (m.isMesh && mat && !Array.isArray(mat) && !(mat.transparent && mat.opacity < 0.9) && mat.side !== THREE.BackSide) { M.multiplyMatrices(inv, m.matrixWorld); const g = m.geometry, p = g.attributes.position, ix = g.index, n = (ix ? ix.count : p.count) / 3;
      for (let t = 0; t < n; t++) { const at = (v: THREE.Vector3, q: number) => v.fromBufferAttribute(p, ix ? ix.getX(t * 3 + q) : t * 3 + q).applyMatrix4(M); at(A, 0); at(B, 1); at(C, 2); const s = Math.min(8, Math.ceil(Math.max(A.distanceTo(B), B.distanceTo(C), C.distanceTo(A)) / 0.018)); for (let a = 0; a <= s; a++) for (let b = 0; b <= s - a; b++) { P.copy(A).multiplyScalar(a / s).addScaledVector(B, b / s).addScaledVector(C, (s - a - b) / s); put(P.x, P.y, P.z); } } }
    o.children.forEach(walk); };
  walk(torso); const hip = torso.parent?.children.filter((o) => o.userData.pelvis) ?? []; hip.forEach(walk);
  const out = { r, head }; SHELLS.set(torso, out); return out;
}
/** Hasta dónde llega el cuerpo en la dirección de (x, z) a la altura y; 0 = ahí no hay cuerpo. */
export function reach(s: Shell, x: number, y: number, z: number): number {
  const v = (y - Y0) / DY, i = Math.floor(v); if (i < 0 || i >= NY - 1) return 0; const u = ((Math.atan2(x, z) / (2 * Math.PI) + 1) % 1) * NA, j = Math.floor(u), fy = v - i, fa = u - j, q = (a: number, b: number) => s.r[a * NA + (b % NA)];
  const lo = q(i, j) * (1 - fa) + q(i, j + 1) * fa, hi = q(i + 1, j) * (1 - fa) + q(i + 1, j + 1) * fa; return lo * (1 - fy) + hi * fy;
}
const UPPER = 0.082, FORE = 0.066, HAND = 0.064, SOFT = 0.012;
/** Cuánto hay que sacar un punto (m) y hacia dónde. Lo que está casi en el eje sale hacia delante, que es por donde se ve. */
function out(s: Shell, p: THREE.Vector3, rad: number, dir: THREE.Vector3): number { let x = p.x, z = p.z; const d = Math.hypot(x, z); if (d < 0.09) z += (z < -0.03 ? -1 : 1) * (0.09 - d); const l = Math.hypot(x, z) || 1; dir.set(x / l, 0, z / l); const R = reach(s, x, p.y, z); if (R < 0.03) return 0; return Math.max(0, R + rad - SOFT - d); }
/** La mano y los dedos: a cuánto de la palma, siguiendo el antebrazo, y con qué grueso. */
const IM = new THREE.Matrix4(), G = new THREE.Vector3(), F = new THREE.Vector3(), TIPS = [[0.035, 0.064], [0.07, 0.058], [0.1, 0.046]];
/** Si el gesto ha fijado la mano (en jarras, en la barriga), sus dedos de verdad, vistos desde la palma. Una mano suelta toma su forma después de esto: ahí se miraría la del fotograma anterior, y va con `TIPS`. */
function tipsOf(el: THREE.Object3D, torso: THREE.Object3D, W: THREE.Vector3): THREE.Vector3[] | null { const h = el.children.find((o) => o.userData.handRig) as THREE.Mesh | undefined; if (!h?.userData.pin) return null; torso.updateWorldMatrix(true, false); (el.parent as THREE.Object3D).updateMatrixWorld(true); IM.copy(torso.matrixWorld).invert().multiply(h.matrixWorld);
  const p = h.geometry.attributes.position, step = Math.max(1, Math.floor(p.count / 44)), L: THREE.Vector3[] = []; for (let i = 0; i < p.count; i += step) L.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(IM).sub(W)); return L; }
const D = new THREE.Vector3(), Q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), H = new THREE.Vector3();
/** Lleva codo y mano a `E` y `W` girando hombro y codo; el largo no cambia. */
function aim(a: Arm, E: THREE.Vector3, W: THREE.Vector3) { const sh = a.sh as THREE.Object3D, el = a.el as THREE.Object3D, S = sh.position, was = armShot(a);
  Q0.setFromUnitVectors(was.elbow.sub(S).normalize(), E.clone().sub(S).normalize()); sh.quaternion.premultiply(Q0); const now = armShot(a); Q0.setFromUnitVectors(now.hand.sub(now.elbow).normalize(), W.clone().sub(now.elbow).normalize()); Q1.copy(sh.quaternion).multiply(el.quaternion).premultiply(Q0); el.quaternion.copy(sh.quaternion).invert().multiply(Q1); sh.updateMatrixWorld(true); }
/** UN BRAZO SOBRE EL OTRO: al cruzarlos, el que va por encima se apoya en el de debajo, no lo atraviesa. Las dos manos juntas (aplaudir, rezar) sí se tocan: eso no se separa. */
const CROSS = 0.118;
function apart(a: Arm, b: Arm): number { let most = 0; const U = new THREE.Vector3(), W = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3();
  for (let n = 0; n < 4; n++) { const s = [armShot(a), armShot(b)], end = s.map((q) => q.hand.clone().add(q.hand.clone().sub(q.elbow).setLength(0.06))); let best = 9, ta = 0, tb = 0;
    for (let i = 0; i <= 12; i++) { u.lerpVectors(s[0].elbow, end[0], i / 12); for (let j = 0; j <= 12; j++) { const d = u.distanceTo(v.lerpVectors(s[1].elbow, end[1], j / 12)); if (d < best) { best = d; ta = i / 12; tb = j / 12; } } }
    if (best >= CROSS - 0.004 || ta > 0.72 && tb > 0.72) break; u.lerpVectors(s[0].elbow, end[0], ta); v.lerpVectors(s[1].elbow, end[1], tb); if (u.z < 0.05 && v.z < 0.05) break;
    const over = Math.hypot(u.x, u.z) + 0.25 * (ta < tb ? 0.06 : -0.06) >= Math.hypot(v.x, v.z) ? 0 : 1, arm = over ? b : a, t = over ? tb : ta, q = s[over], p = over ? v : u; D.set(p.x, 0, Math.max(0.05, p.z)).normalize(); const need = CROSS - best, k = 1 / (t * t + (1 - t) * (1 - t)); U.copy(q.elbow).addScaledVector(D, need * (1 - t) * k); W.copy(q.hand).addScaledVector(D, need * t * k); aim(arm, U, W); most = Math.max(most, need); }
  return most; }
/** `root.userData.arms` = los dos brazos. Devuelve lo que ha tenido que mover la mano o el codo (m). */
export function clearArms(root: THREE.Object3D): number {
  const arms = ((root.userData.arms as (Arm | undefined)[] | undefined) ?? []).filter((a): a is Arm => !!a?.sh); if (!arms.length) return 0; const torso = (arms[0].sh as THREE.Object3D).parent; if (!torso) return 0; const s = shellOf(root, torso, arms); let most = 0;
  const busy = arms.some((a) => (a.el as THREE.Object3D).children.some((o) => o.visible && CARRY[String(o.userData.propName)])); if (busy) return 0;   // con algo colgando de la mano ya va separado del cuerpo (Carry.ts), y girarlo lo arrastraba por el suelo
  for (const a of arms) for (let round = 0; round < 2; round++) { const sh = a.sh as THREE.Object3D, el = a.el as THREE.Object3D, S = sh.position, shot = armShot(a), E = shot.elbow.clone(), W = shot.hand.clone(), e0 = E.clone(), w0 = W.clone(), l1 = E.distanceTo(S), l2 = W.distanceTo(E); if (l1 < 0.05 || l2 < 0.05) break;
    const tips = tipsOf(el, torso, W); let moved = false; for (let n = 0; n < 24; n++) { let bad = 0;
      const push = (t: number, rad: number, upper: boolean) => { H.lerpVectors(upper ? S : E, upper ? E : W, t); const d = out(s, H, rad, D); if (d < 0.002) return; bad = Math.max(bad, d); if (upper) E.addScaledVector(D, d / Math.max(0.4, t)); else { const k = 1 / (t * t + (1 - t) * (1 - t)); E.addScaledVector(D, d * (1 - t) * k); W.addScaledVector(D, d * t * k); } };
      push(0.55, UPPER, true); push(0.8, UPPER - 0.008, true); push(0, UPPER - 0.012, false); push(0.3, FORE, false); push(0.55, FORE, false); push(0.8, FORE, false); push(1, HAND, false);
      let worst = 0; F.copy(W).sub(E).normalize(); if (tips) for (const o of tips) { const d = out(s, H.copy(W).add(o), 0.008, D); if (d > worst) { worst = d; G.copy(D); } } else for (const [f, rad] of TIPS) { const d = out(s, H.copy(W).addScaledVector(F, f), rad, D); if (d > worst) { worst = d; G.copy(D); } } if (worst > 0.002) { W.addScaledVector(G, worst); bad = Math.max(bad, worst); }   // y los dedos
      if (bad < 0.004) break; moved = true; 
      for (let c = 0; c < 3; c++) { const far = W.distanceTo(S); if (far > (l1 + l2) * 0.995) W.sub(S).multiplyScalar(((l1 + l2) * 0.995) / far).add(S); E.sub(W).setLength(l2).add(W); E.sub(S).setLength(l1).add(S); } W.sub(E).setLength(l2).add(E); }
    if (!moved) break; most = Math.max(most, E.distanceTo(e0), W.distanceTo(w0));
    aim(a, E, W); }
  if (arms.length === 2) most = Math.max(most, apart(arms[0], arms[1]));
  return most;
}
