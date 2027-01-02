import * as THREE from "three";
import { CARRY } from "./Carry";
import { girth, HANDS, JOINTS, TUBE } from "./Limbs";
import { armLengths, armShot, stretchArm } from "./Gestures";
import type { BodyParts, HandsAt, HandsFrom } from "./Body";
import { flats, lift, onTop, seatOfHand, slabsFor, sunk, type Slab } from "./Tops";

/** LOS BRAZOS, POR FUERA DEL CUERPO (27-12-2026, Luis: «hay veces que los brazos atraviesan a la persona y eso no puede ser»; 28-12-2026: «los brazos y esas cosas siguen atravesando el personaje, eso es muy falso»).
 *  Cada gesto está pensado para un cuerpo medio, y encima se le suman el balanceo, el peso y el paso de una pose a otra. La primera versión solo miraba el tronco, el centro del brazo y a mitad del fotograma: la
 *  cabeza, la cadera y las piernas no contaban, la manga cortaba por dentro de la esquina del codo, medio brazo podía ir hundido en la camisa, y lo que se movía después volvía a meterse. Ahora:
 *   1. EL CUERPO ENTERO: tronco, cabeza (con su gorro, su pelo y su barba), cadera, falda y piernas, cada uno en su sitio de ese momento.
 *   2. LA MANO SE QUEDA DONDE ESTÁ salvo que esté dentro de él: el codo es el que gira hacia fuera, y si no llega, el brazo da un poco de sí, como en los dibujos. Si la mano está dentro, sale a la superficie con sus dedos.
 *   3. LA MANGA RODEA (`TUBE.wrap`): lo que quede del brazo por dentro va por encima del cuerpo, apoyado en él.
 *   4. LA MESA, LA BARRA O EL MOSTRADOR que tenga delante (Tops.ts) cuentan igual: la mano se apoya encima en vez de atravesar el tablero (29-12-2026).
 *   5. LO ÚLTIMO DE TODO (`lastArms`): se vuelve a mirar justo antes de dibujar, a todos los que salen, con la postura, la cabeza y las manos como se van a ver.
 *  Función pura de la postura. Medir: `armsIn` (lo usa el ensayo) y `node tools/arm_through.mjs`. */
const NY = 44, NA = 36, DY = 0.025, Y0 = -0.3, NP = 19;
type O = THREE.Object3D;
type Arm = Parameters<typeof armShot>[0];
export type Shell = { r: Float32Array; head: { o: O; c: THREE.Vector3; r: number } | null };
/** Una cabeza (y un gorro) vista desde su centro: hasta dónde llega en cada dirección. */
type Skull = { c: THREE.Vector3; r: Float32Array };
type Body = { trunk: Float32Array; hips: Float32Array | null; skirts: THREE.Mesh[]; head: O | null; skull: Skull | null; hats: WeakMap<O, Skull>; q: BodyParts; low: number };
const SHELLS = new WeakMap<O, Shell>(), BODIES = new WeakMap<O, Body>();
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, sm = (u: number) => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); };
const A = V(), B = V(), C = V(), P = V();

// ------------------------------------------------------------------ el cuerpo, medido una vez
const fix = (v: number) => Math.round(v * 1e6) / 1e6;   // un punto justo en la raya caía en una casilla o en la de al lado según el último decimal
/** Los puntos de la superficie de `o`, vistos desde `inv`. `skip`: por ahí no se entra; `ok`: qué piezas cuentan. */
function skin(o: O, inv: THREE.Matrix4, skip: (q: O) => boolean, put: (x: number, y: number, z: number) => void, ok: (m: THREE.Mesh, M: THREE.Matrix4) => boolean = () => true) {
  if (skip(o)) return; const m = o as THREE.Mesh, mat = m.material as THREE.Material | undefined, M = new THREE.Matrix4();
  if (m.isMesh && m.geometry?.attributes?.position && mat && !Array.isArray(mat) && !(mat.transparent && mat.opacity < 0.9) && mat.side !== THREE.BackSide && ok(m, M.multiplyMatrices(inv, m.matrixWorld))) { const p = m.geometry.attributes.position, ix = m.geometry.index, n = (ix ? ix.count : p.count) / 3, at = (v: THREE.Vector3, q: number) => v.fromBufferAttribute(p, ix ? ix.getX(q) : q).applyMatrix4(M);
    for (let t = 0; t < n; t++) { at(A, t * 3); at(B, t * 3 + 1); at(C, t * 3 + 2); const s = Math.min(8, Math.ceil(Math.max(A.distanceTo(B), B.distanceTo(C), C.distanceTo(A)) / 0.018)); for (let a = 0; a <= s; a++) for (let b = 0; b <= s - a; b++) { P.copy(A).multiplyScalar(a / s).addScaledVector(B, b / s).addScaledVector(C, (s - a - b) / s); put(fix(P.x), fix(P.y), fix(P.z)); } } }
  o.children.forEach((c) => skin(c, inv, skip, put, ok));
}
const cell = (r: Float32Array, x: number, y: number, z: number) => { const i = Math.round((y - Y0) / DY); if (i < 0 || i >= NY) return; const j = Math.round(((Math.atan2(x, z) / TAU + 1) % 1) * NA) % NA, k = i * NA + j, d = Math.hypot(x, z); if (d > r[k]) r[k] = d; };
const NOT = (u: Record<string, unknown>) => u.armSide !== undefined || !!(u.handRig || u.limb || u.head || u.propName || u.addon || u.noInk || u.blob || u.tail || u.brush || u.air || u.spillFx);
const skip = (o: O, torso: O) => { for (let q: O | null = o; q && q !== torso; q = q.parent) if (!q.visible || NOT(q.userData)) return true; return false; };
/** La superficie del tronco en su propio espacio (con la cadera en reposo): hasta dónde llega el cuerpo a cada altura y en cada dirección. La usan también las herramientas (Tools.ts). */
export function shellOf(root: O, torso: O, arms: Arm[]): Shell { const had = SHELLS.get(torso); if (had) return had; root.updateMatrixWorld(true); return atRest(torso, () => shellNow(torso, arms)); }
function shellNow(torso: O, arms: Arm[]): Shell {
  const r = new Float32Array(NY * NA), mine = new Set<O>(arms.map((a) => a.sh as O)); let head: Shell["head"] = null;
  const inv = torso.matrixWorld.clone().invert(), no = (o: O) => mine.has(o) || JOINTS.has(o) || (o !== torso && skip(o, torso)), put = (x: number, y: number, z: number) => cell(r, x, y, z); skin(torso, inv, no, put); torso.parent?.children.filter((o) => o.userData.pelvis).forEach((o) => skin(o, inv, no, put));
  torso.children.forEach((o) => { if (!o.userData.head || head) return; const m = o.children.find((q) => (q as THREE.Mesh).isMesh) as THREE.Mesh | undefined; if (m) { m.geometry.computeBoundingSphere(); const b = m.geometry.boundingSphere!; head = { o: m, c: b.center.clone(), r: b.radius }; } });
  const out = { r, head }; SHELLS.set(torso, out); return out;
}
/** Un mapa sin agujeros ni escalones: lo que no tocó ningún punto toma lo de al lado. */
function even(r: Float32Array, rows: number, ring = true): Float32Array {
  const at = (i: number, j: number) => r[i * NA + ((j + NA) % NA)], out = new Float32Array(r.length);
  for (let i = 0; i < rows; i++) for (let j = 0; j < NA; j++) { let v = at(i, j); if (!v) { const a = Math.max(at(i, j - 1), at(i, j - 2)), b = Math.max(at(i, j + 1), at(i, j + 2)); v = a && b ? (a + b) / 2 : 0; if (!v && !ring) v = Math.max(i > 0 ? at(i - 1, j) : 0, i < rows - 1 ? at(i + 1, j) : 0); } out[i * NA + j] = v; }
  const soft = new Float32Array(r.length), of = (i: number, j: number) => out[i * NA + ((j + NA) % NA)]; for (let i = 0; i < rows; i++) for (let j = 0; j < NA; j++) { const v = of(i, j); soft[i * NA + j] = v && Math.max(v, 0.5 * v + 0.25 * (of(i, j - 1) + of(i, j + 1))); } return soft;
}
const BOX = new THREE.Box3(), SIZE = V();
/** Piezas de la cabeza que hacen bulto: ni la visera, ni las orejas del mapache, ni los mechones, ni lo pintado. La nariz y las orejas de Earl, sí: la mano se apoya en ellas. */
const bulk = (m: THREE.Mesh, M: THREE.Matrix4) => { for (let q: O | null = m; q && !q.userData.head; q = q.parent) { const u = q.userData; if (u.nose || u.ear) return true; if (u.tuft || u.sign || u.bow) return false; } if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); BOX.copy(m.geometry.boundingBox!).applyMatrix4(M).getSize(SIZE); return Math.min(SIZE.x, SIZE.y, SIZE.z) > 0.115; };
function skullOf(head: O, hat: O | null): Skull | null {
  head.updateWorldMatrix(true, true); const inv = head.matrixWorld.clone().invert(), box = new THREE.Box3(), M = new THREE.Matrix4(); let best = 0; const c = V();
  head.children.forEach((o) => { const m = o as THREE.Mesh; if (!m.isMesh || NOT(m.userData) || !m.geometry?.attributes?.position) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); box.copy(m.geometry.boundingBox!).applyMatrix4(M.multiplyMatrices(inv, m.matrixWorld)); const s = box.getSize(SIZE), v = s.x * s.y * s.z; if (v > best * 1.01) { best = v; box.getCenter(c); } }); if (!best) return null;
  const r = new Float32Array(NP * NA), put = (x: number, y: number, z: number) => { const a = x - c.x, b = y - c.y, d = z - c.z, l = Math.hypot(a, b, d); if (l < 1e-4) return; const i = Math.round((Math.asin(b / l) / Math.PI + 0.5) * (NP - 1)), j = Math.round(((Math.atan2(a, d) / TAU + 1) % 1) * NA) % NA, k = i * NA + j; if (l > r[k]) r[k] = l; };
  const mine = (u: Record<string, unknown>) => !hat && (u.jig === "hat" || !!u.ownHat || !!u.ear);   // sin sombrero lleva lo suyo, aunque en este fotograma lo tenga quitado
  head.children.forEach((o) => skin(o, inv, (q) => (!q.visible && !mine(q.userData)) || NOT(q.userData) || q.userData.jaw, put, bulk)); if (hat) hat.children.forEach((o) => skin(o, inv, (q) => !q.visible, put, bulk));
  for (const i of [0, NP - 1]) { let top = 0; for (let j = 0; j < NA; j++) top = Math.max(top, r[i * NA + j]); for (let j = 0; j < NA; j++) r[i * NA + j] = top; }   // en los polos, todas las direcciones son la misma
  return { c, r: even(r, NP, false) };
}
/** SIEMPRE EL MISMO CUERPO: se mide con lo que se mece (la gorra, la barriga, la coleta, las orejas, la nariz del borracho) en su sitio. Medido como estuviera en el primer fotograma que le tocara, dos máquinas sacaban dos mapas distintos y el
 *  brazo daba un salto en el empalme (hasta 6 cm). */
function atRest<X>(torso: O, f: () => X): X {
  const back: (() => void)[] = []; torso.traverse((o) => { const u = o.userData, j = u.jig0 as { rx: number; py: number; sx: number; sy: number; sz: number } | undefined, ear = typeof u.ear === "number", still = u.still as THREE.Vector3 | undefined; if (!j && !ear && !still) return; const p = o.position.clone(), q = o.quaternion.clone(), s = o.scale.clone(); back.push(() => { o.position.copy(p); o.quaternion.copy(q); o.scale.copy(s); });
    if (j) { o.position.y = j.py; o.rotation.set(j.rx, 0, 0); o.scale.set(j.sx, j.sy, j.sz); } else if (still) o.scale.copy(still); else { o.rotation.set(0, 0, (u.rest as number | undefined) ?? o.rotation.z); o.scale.setScalar(1); } });
  if (back.length) torso.updateMatrixWorld(true); const out = f(); back.forEach((b) => b()); if (back.length) torso.updateMatrixWorld(true); return out;
}
function bodyOf(root: O, q: BodyParts, arms: Arm[]): Body { const had = BODIES.get(q.torso); if (had) { had.q = q; return had; } root.updateMatrixWorld(true); return atRest(q.torso, () => bodyNow(root, q, arms)); }
function bodyNow(root: O, q: BodyParts, arms: Arm[]): Body {
  const torso = q.torso, mine = new Set<O>(arms.map((a) => a.sh as O)), map = (from: O[], inv: THREE.Matrix4, stop: O) => { const r = new Float32Array(NY * NA); from.forEach((o) => skin(o, inv, (m) => mine.has(m) || JOINTS.has(m) || !!m.userData.skirt || (m !== stop && skip(m, stop)), (x, y, z) => cell(r, x, y, z))); return r; };
  const trunk = map([torso], torso.matrixWorld.clone().invert(), torso), skirts: THREE.Mesh[] = []; torso.children.forEach((o) => { if (o.userData.skirt && (o as THREE.Mesh).isMesh) skirts.push(o as THREE.Mesh); });
  const pelvis = q.body.children.filter((o) => o.userData.pelvis), at = pelvis.length ? pelvis[0].position.y : 0, hinv = q.body.matrixWorld.clone().invert(); hinv.premultiply(new THREE.Matrix4().makeTranslation(0, -at, 0)); const hips = pelvis.length ? map(pelvis, hinv, q.body) : null;
  // por abajo, la camisa acaba en su dobladillo: el mapa sigue recto un palmo para que no empuje hacia los pies
  let low = 0; while (low < NY && !trunk.subarray(low * NA, low * NA + NA).some((v) => v > 0.05)) low++; const b: Body = { trunk: even(trunk, NY), hips: hips && even(hips, NY), skirts, head: q.head ?? null, skull: q.head ? skullOf(q.head, null) : null, hats: new WeakMap(), q, low: Y0 + low * DY }; (b as Body & { at: number }).at = at; BODIES.set(torso, b); return b;
}
/** Hasta dónde llega el cuerpo en la dirección de (x, z) a la altura y; 0 = ahí no hay cuerpo. */
const read = (r: Float32Array, x: number, y: number, z: number): number => {
  const v = (y - Y0) / DY, i = Math.floor(v); if (i < 0 || i >= NY - 1) return 0; const u = ((Math.atan2(x, z) / TAU + 1) % 1) * NA, j = Math.floor(u), fy = v - i, fa = u - j, q = (a: number, b: number) => r[a * NA + (b % NA)];
  const lo = q(i, j) * (1 - fa) + q(i, j + 1) * fa, hi = q(i + 1, j) * (1 - fa) + q(i + 1, j + 1) * fa; return lo * (1 - fy) + hi * fy;
};
export const reach = (s: Shell, x: number, y: number, z: number): number => read(s.r, x, y, z);

// ------------------------------------------------------------------ …y colocado en este momento
type Leg = { a: THREE.Vector3; b: THREE.Vector3; ra: number; rb: number };
type Now = { b: Body; T: THREE.Matrix4; Ti: THREE.Matrix4; at: number; H: THREE.Matrix4 | null; Hi: THREE.Matrix4; skull: Skull | null; legs: Leg[]; cloth: Float32Array | null; mates?: Mate[]; tops?: Slab[]; /** al abrazar, el brazo que va por la espalda del otro: de su cuerpo solo sale por detrás (1-1-2027) */ rear?: THREE.Vector3 };
/** Quien está pegado a él: su cuerpo (`n`), cómo se pasa de mis medidas a las suyas (`M`, `k` de escala) y vuelta (`R`), y cuánto cuenta (`f`: si ya estaban uno dentro del otro, no es cosa de los brazos). */
type Mate = { n: Now; M: THREE.Matrix4; R: THREE.Matrix4; k: number; f: number };
const MATES = new WeakMap<O, { list: Mate[]; tops?: Slab[]; v: number }>();
const hatOn = (head: O): O | null => head.children.find((o) => o.userData.addon && o.visible && (o as THREE.Group).children.length > 0) ?? null;
function nowOf(b: Body): Now {
  const { q } = b, torso = q.torso, at = (b as Body & { at: number }).at; torso.updateMatrix(); const T = torso.matrix.clone(), Ti = T.clone().invert(); let H: THREE.Matrix4 | null = null, skull = b.skull; const Hi = new THREE.Matrix4();
  if (b.head && skull && b.head.parent === torso) { b.head.updateMatrix(); H = b.head.matrix.clone(); Hi.copy(H).invert(); const hat = hatOn(b.head); if (hat) { let s = b.hats.get(hat); if (!s) { const head = b.head; s = atRest(torso, () => skullOf(head, hat)) ?? skull; b.hats.set(hat, s); } skull = s; } }
  const legs: Leg[] = []; for (const g of [q.L, q.R]) { if (!g?.hip?.visible || !g.knee) continue; g.hip.updateMatrix(); g.knee.updateMatrix(); const r = (u: number, d: number) => girth(g.hip, u) ?? d, y = g.knee.position.y, a = V(0, 0, 0).applyMatrix4(g.hip.matrix), k = V(0, 0, 0).applyMatrix4(g.knee.matrix).applyMatrix4(g.hip.matrix), f = V(0, 0.92 * y, 0).applyMatrix4(g.knee.matrix).applyMatrix4(g.hip.matrix);
    [a, k, f].forEach((v) => v.applyMatrix4(Ti)); legs.push({ a, b: k, ra: r(0.12, 0.11), rb: r(0.95, 0.09) }, { a: k, b: f, ra: r(1, 0.09), rb: r(1.8, 0.075) }); }
  let cloth: Float32Array | null = null; if (b.skirts.some((m) => m.visible)) { const r = new Float32Array(NY * NA); for (const m of b.skirts) if (m.visible) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) cell(r, p.getX(i) + m.position.x, p.getY(i) + m.position.y, p.getZ(i) + m.position.z); } cloth = even(r, NY); }
  return { b, T, Ti, at, H, Hi, skull, legs, cloth };
}
const SOFT = 0.012, HUGE = 9, L1 = V(), L2 = V(), L3 = V(), SUM = V(), ONEW = V();
/** Cuánto hay que sacar una bola de radio `rad` que está en `p` (medidas del tronco) para que toque el cuerpo por fuera, y hacia dónde (`D`). Donde se juntan dos partes, la dirección es la mezcla de las dos (elegir una
 *  hacía que la mano saltara de lado de un fotograma a otro). Lo que está casi en el eje sale hacia delante, que es por donde se ve; de una pierna, hacia arriba y hacia delante, o hacia fuera si ya va por fuera. */
type Of = "todo" | "cabeza" | "tronco";
function own(n: Now, p: THREE.Vector3, rad: number, D: THREE.Vector3, of: Of, mate = false): number {
  let best = 0, sum = 0; SUM.set(0, 0, 0); const add = (d: number, v: THREE.Vector3) => { if (d <= 0) return; if (d > best) best = d; const k = d * d * d; SUM.addScaledVector(v, k); sum += k; };
  const round = (r: Float32Array, x: number, y: number, z: number, low: number, turn: THREE.Matrix4 | null) => {
    if (y < low - 0.12) return; const d0 = Math.hypot(x, z); if (d0 < 0.09) z += (z < -0.03 ? -1 : 1) * (0.09 - d0); const l = Math.hypot(x, z) || 1, Y = Math.max(low + 0.01, y), R = read(r, x, Y, z) * (y < low ? 1 - 0.45 * sm((low - y) / 0.12) : 1); if (R < 0.03) return; const s = Y > low + 0.05 ? Math.max(-3, Math.min(3, (read(r, x, Y + 0.03, z) - read(r, x, Y - 0.03, z)) / 0.06)) : 0, k = 1 / Math.sqrt(1 + s * s), d = rad - SOFT + (R - l) * k;
    if (d > 0) { ONEW.set((x / l) * k, -s * k, (z / l) * k); if (turn) ONEW.transformDirection(turn); add(d, ONEW); } };
  if (of !== "cabeza") {
  round(n.b.trunk, p.x, p.y, p.z, n.b.low, null); if (n.cloth) round(n.cloth, p.x, p.y, p.z, -HUGE, null);
  if (n.b.hips) { L1.copy(p).applyMatrix4(n.T); round(n.b.hips, L1.x, L1.y - n.at, L1.z, -HUGE, n.Ti); } }
  if (of !== "tronco" && n.H && n.skull) { const s = n.skull; L2.copy(p).applyMatrix4(n.Hi).sub(s.c); const l = L2.length() || 1e-4; if (l < 0.62) { const v = (Math.asin(L2.y / l) / Math.PI + 0.5) * (NP - 1), i = Math.min(NP - 2, Math.floor(v)), fy = v - i, u = ((Math.atan2(L2.x, L2.z) / TAU + 1) % 1) * NA, j = Math.floor(u), fa = u - j, q = (a: number, b: number) => s.r[a * NA + (b % NA)], R = (q(i, j) * (1 - fa) + q(i, j + 1) * fa) * (1 - fy) + (q(i + 1, j) * (1 - fa) + q(i + 1, j + 1) * fa) * fy, d = rad - SOFT + R - l; if (d > 0) { ONEW.copy(L2).divideScalar(l);
    if (mate) { const w = sm((ONEW.z + 0.35) / 0.7) * sm((ONEW.y + 0.9) / 0.5); ONEW.y += 0.55 * w; ONEW.z -= 1.05 * w; ONEW.normalize(); }   // de la cabeza de otro se sale por arriba o por detrás, nunca por delante de su cara
    add(d, ONEW.transformDirection(n.H)); } } }
  if (of === "todo") for (const g of n.legs) { L1.copy(g.b).sub(g.a); const l2 = L1.lengthSq(); if (l2 < 1e-6) continue; const u = Math.min(1, Math.max(0, L2.copy(p).sub(g.a).dot(L1) / l2)); L3.copy(g.a).addScaledVector(L1, u); L2.copy(p).sub(L3); const l = L2.length(), r = g.ra + (g.rb - g.ra) * u, d = r + rad - SOFT - l; if (d <= 0) continue;
    const side = sm((Math.abs(p.x) - Math.abs(L3.x)) / 0.12) * Math.sign(p.x); L3.set(1.3 * side, 0.45, 1 - 0.7 * Math.abs(side)); L3.addScaledVector(L1, -L3.dot(L1) / l2).normalize(); add(d, ONEW.copy(L2).divideScalar(Math.max(0.02, r)).addScaledVector(L3, 0.25 + 0.75 * sm(1 - l / (0.7 * r))).normalize()); }
  if (best > 0) { if (SUM.lengthSq() < 1e-14 * sum * sum + 1e-24) D.set(0, 0, 1); else D.copy(SUM).normalize(); } return best;
}

const MP = V(), MD = V(), MS = V();
/** Lo mismo contando también a quien tiene pegado (28-12-2026: al abrazar, sacudir o cuchichear, el brazo de uno se metía hasta 30 cm en la cabeza del otro). */
function out(n: Now, p: THREE.Vector3, rad: number, D: THREE.Vector3, of: Of = "todo"): number {
  let best = own(n, p, rad, D, of); if (!n.mates?.length && !n.tops?.length) return best; MS.copy(D).multiplyScalar(best > 0 ? best ** 3 : 0);
  if (n.tops?.length && of === "todo") { const d = onTop(n.tops, p, rad - SOFT, MD); if (d > 0) { MS.addScaledVector(MD, d ** 3); if (d > best) best = d; } }
  for (const m of n.mates ?? []) { MP.copy(p).applyMatrix4(m.M); if (Math.abs(MP.x) > 0.95 || Math.abs(MP.z) > 0.95 || MP.y > 1.7) continue; const d = (own(m.n, MP, (rad - SOFT) * m.k + SOFT, MD, of, true) / m.k) * m.f; if (d <= 0) continue; MD.transformDirection(m.R); if (n.rear) { const z = MD.dot(n.rear); MD.addScaledVector(n.rear, Math.abs(z) - z + 0.6).normalize(); } MS.addScaledVector(MD, d ** 3); if (d > best) best = d; }
  if (best > 0) { if (MS.lengthSq() < 1e-24) D.set(0, 0, 1); else D.copy(MS).normalize(); } return best;
}

// ------------------------------------------------------------------ el brazo
const DOWN = V(0, -1, 0), Q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), ONE = V(1, 1, 1), MOST = 1.3;
type Reach = { S: THREE.Vector3; E: THREE.Vector3; W: THREE.Vector3; sc: THREE.Vector3; h: THREE.Mesh | undefined; l1: number; l2: number };
/** Hombro, codo y mano en medidas del tronco. `live`: con el tirón de dibujo que lleve el brazo en este fotograma (Cartoon.ts lo pone después de la primera pasada). */
function reachOf(a: Arm, live: boolean): Reach {
  const sh = a.sh as O, s = armShot(a), sc = live ? sh.scale : ONE, S = sh.position, inv = Q0.copy(sh.quaternion).invert(), pt = (v: THREE.Vector3) => (live ? v.sub(S).applyQuaternion(inv).multiply(sc).applyQuaternion(sh.quaternion).add(S) : v), E = pt(s.elbow), W = pt(s.hand);
  return { S, E, W, sc, h: a.el.children.find((o) => o.userData.handRig) as THREE.Mesh | undefined, l1: E.distanceTo(S), l2: W.distanceTo(E) };
}
/** Lleva codo y mano a `E` y `W`, girando lo justo hombro y codo (lo que lleva en la mano gira lo mínimo) y dando de sí el brazo si hace falta. */
function aim(a: Arm, r: Reach, E: THREE.Vector3, W: THREE.Vector3) {
  const sh = a.sh as O, el = a.el as O, [L, F] = armLengths(a), u = E.clone().sub(r.S), n1 = u.length(), g0 = sh.quaternion.clone().multiply(el.quaternion), f0 = r.W.clone().sub(r.E).normalize(), f1 = W.clone().sub(E); if (n1 < 1e-3 || f1.lengthSq() < 1e-6) return;
  sh.quaternion.premultiply(Q0.setFromUnitVectors(r.E.clone().sub(r.S).normalize(), u.divideScalar(n1))); const inv = sh.quaternion.clone().invert(), v = f1.clone().applyQuaternion(inv).divide(r.sc), n2 = v.length(); v.divideScalar(n2);
  el.quaternion.copy(inv).multiply(Q1.setFromUnitVectors(f0, f1.normalize()).multiply(g0)); el.quaternion.premultiply(Q0.setFromUnitVectors(P.copy(DOWN).applyQuaternion(el.quaternion), v)); const s = n1 / (r.sc.y * L); stretchArm(a, s, n2 / (F * s));
}
/** Por dónde pasa de verdad la manga (Limbs.limb redondea la esquina del codo): cuánto pone cada articulación en cada punto, y su grueso. */
const ARC = 0.62, US = [0.1, 0.24, 0.38, 0.5, 0.62, 0.76, 0.9];
const along = (r: Reach): [number, number, number, number][] => { const b = ARC * Math.min(r.l1, r.l2), k1 = b / r.l1, k2 = b / r.l2; return [...US.map((u): [number, number, number, number] => { const v = 1 - u, s = v * v * k1, w = u * u * k2; return [s, 1 - s - w, w, 0.084 - 0.024 * u]; }), [0, 0.22, 0.78, 0.056]]; };
const IM = new THREE.Matrix4(), EASY = new Set(["soft", "open", "flat", "claw"]), LAID = 0.036;
/** Los dedos de verdad, vistos desde la palma. En la primera pasada, solo los de una mano cerrada o que señala: la abierta se posa al final (`lay`). Una mano que se ha encogido porque queda tapada no cuenta. */
function tipsOf(a: Arm, r: Reach, torso: O, live: boolean): [THREE.Vector3, number][] | null {
  const h = r.h, pin = h?.userData.pin as { big?: number; to?: string } | undefined; if (!h || (pin?.big ?? 1) < 0.6) return null; if (!live && (!pin || EASY.has(String(pin.to)))) return [];
  torso.updateWorldMatrix(true, false); (a.el as O).updateWorldMatrix(true, false); h.updateMatrixWorld(true); IM.copy(torso.matrixWorld).invert().multiply(h.matrixWorld); const p = h.geometry.attributes.position, step = Math.max(1, Math.floor(p.count / 48)), c = V(0, 0, 0).applyMatrix4(IM), L: [THREE.Vector3, number][] = []; for (let i = 0; i < p.count; i += step) L.push([V().fromBufferAttribute(p, i).applyMatrix4(IM).sub(c), 0.006]); return L;
}
/** LA MANO SE POSA (28-12-2026): una mano abierta que llega a la cara, a la gorra, al pecho o a la barriga se apoya en ella, con la palma hacia dentro y los dedos siguiendo la curva. Iban siempre en línea con el antebrazo:
 *  o se clavaban en la mejilla o se quedaban tiesos en el aire. */
function lay(n: Now, a: Arm, torso: O, most: number) {
  const r = reachOf(a, true), h = r.h, five = h && HANDS.get(h), p = five?.now; if (!h || !five || !p || p.stay || !EASY.has(p.to) || (p.big ?? 1) < 0.6 || (a.el as O).children.some((o) => o.visible && o.userData.propName)) return;
  const near = LAID + 0.055 + SOFT, kh = sm(out(n, r.W, near, D, "cabeza") / 0.045); G.copy(D).multiplyScalar(kh); const kt = sm(out(n, r.W, near, D, "tronco") / 0.045) * sm((r.W.z - 0.06) / 0.1); G.addScaledVector(D, kt); const kb = n.tops?.length ? sm(onTop(n.tops, r.W, near - SOFT, D) / 0.045) : 0; G.addScaledVector(D, kb); const k = Math.min(1, kh + kt + kb) * most; if (k < 0.02 || G.lengthSq() < 1e-8) return; G.normalize();
  const f = r.W.clone().sub(r.E).normalize(), dot = Math.max(-0.95, Math.min(0.95, f.dot(G))), want = G.clone().negate().addScaledVector(f, dot), flat = want.length(); torso.updateWorldMatrix(true, false); (a.el as O).updateWorldMatrix(true, false); h.updateMatrixWorld(true); const T = new THREE.Matrix4().copy(torso.matrixWorld), now = V(0, 0, -1).transformDirection(h.matrixWorld).transformDirection(IM.copy(T).invert());
  if (flat > 1e-3) now.lerp(want.divideScalar(flat), k * sm((flat - 0.12) / 0.3)); if (now.lengthSq() < 1e-4) return; now.normalize().transformDirection(T); five.lay({ ...p, palm: [now.x, now.y, now.z], flex: (p.flex ?? 0) * (1 - k) + Math.max(-1.15, Math.min(1.15, Math.asin(dot))) * k });
}
const D = V(), G = V(), X = V(), N1 = V(), OUTW = V(), AVG = V();
/** El otro brazo, como cosa que rodear: por dónde va su manga, su grueso y a qué altura del brazo (0 el hombro, 1 la mano). `k`: cuánto se aparta este por él donde se cruzan. */
type Rope = { p: THREE.Vector3[]; r: number[]; t: number[]; k: number };
const TS = [...US.map((u) => 0.19 + 0.31 * 2 * u), 0.89], ropeOf = (r: Reach): Rope => { const p: THREE.Vector3[] = [], w: number[] = []; for (const [s, e, q, rad] of along(r)) { p.push(V().copy(r.S).multiplyScalar(s).addScaledVector(r.E, e).addScaledVector(r.W, q)); w.push(rad - 0.004); } const f = r.W.clone().sub(r.E).normalize(); for (const d of [0, 0.055]) { p.push(r.W.clone().addScaledVector(f, d)); w.push(0.048); } return { p, r: w, t: [...TS, 1, 1.08], k: 1 }; };
const palmy = (t: number) => sm((t - 0.84) / 0.12), high = (t: number) => 1 - sm((t - 0.4) / 0.16);
/** UN BRAZO SOBRE EL OTRO: el que va por encima se apoya en el de debajo, no lo atraviesa. Sale hacia fuera del cuerpo si se cruzan y hacia su lado si van en paralelo. Una mano en el brazo contrario va siempre encima
 *  de él, y las dos manos juntas (aplaudir, rezar) sí se tocan. `t`: a qué altura de su brazo está el punto. */
function over(o: Rope, p: THREE.Vector3, rad: number, t: number, D: THREE.Vector3): number {
  let best = 0; SUM.set(0, 0, 0); OUTW.set(p.x, 0, Math.max(0.05, p.z)).normalize(); for (let i = 0; i < o.p.length - 1; i++) { const a = o.p[i], b = o.p[i + 1]; L1.copy(b).sub(a); const u = Math.min(1, Math.max(0, L2.copy(p).sub(a).dot(L1) / (L1.lengthSq() || 1))); L3.copy(a).addScaledVector(L1, u); N1.copy(p).sub(L3); const l = N1.length(), r = o.r[i] + (o.r[i + 1] - o.r[i]) * u, q = o.t[i] + (o.t[i + 1] - o.t[i]) * u, mine = palmy(t) * high(q), yours = palmy(q) * high(t), d = (r + rad - SOFT - l) * Math.min(1, o.k * (1 - mine) * (1 - yours) + mine) * (1 - palmy(t) * palmy(q)); if (d <= 0) continue;
    N1.divideScalar(Math.max(l, 1e-4)); const z = N1.dot(OUTW); N1.addScaledVector(OUTW, Math.abs(z) - z + 0.35); SUM.addScaledVector(N1.normalize(), d * d * d); if (d > best) best = d; }
  if (best > 0) D.copy(SUM).normalize(); return best;
}
/** LAS DOS MANOS EN LA MISMA COSA (una pala, una escoba): se apartan juntas y con ella; cada una por su cuenta, el mango se quedaba solo en el aire. Devuelve lo que se han movido. */
function solveBoth(n: Now, l: Arm, r: Arm, torso: O, thing: O): number {
  const R = [reachOf(l, true), reachOf(r, true)], tips = [tipsOf(l, R[0], torso, true), tipsOf(r, R[1], torso, true)], by = V(), to = V(); thing.updateWorldMatrix(true, false); const at = thing.getWorldPosition(V()), turn = thing.getWorldQuaternion(new THREE.Quaternion());
  for (let k = 0; k < 14; k++) { let worst = 0; to.set(0, 0, 0); R.forEach((q, i) => { const W = q.W.clone().add(by); let d = out(n, W, 0.05, D); if (d > 0) { worst = Math.max(worst, d); to.addScaledVector(D, d ** 3); } for (const [o, w] of tips[i] ?? []) { d = out(n, X.copy(W).add(o), w, D); if (d > 0) { worst = Math.max(worst, d); to.addScaledVector(D, d ** 3); } } }); if (worst < 0.002) break; by.addScaledVector(to.normalize(), worst); }
  if (by.length() > 0.001) [l, r].forEach((a, i) => aim(a, R[i], R[i].E.clone().addScaledVector(by, 0.4), R[i].W.clone().add(by)));
  const R0 = ropeOf(reachOf(r, true)); solve(n, l, torso, true, R0, true); solve(n, r, torso, true, null, true);
  // la cosa, donde estaba respecto a las dos manos: al girar la muñeca se iba con ella
  thing.parent!.updateWorldMatrix(true, false); at.add(V().copy(by).applyMatrix3(new THREE.Matrix3().setFromMatrix4(torso.matrixWorld))); thing.position.copy(thing.parent!.worldToLocal(at)); thing.quaternion.copy(thing.parent!.getWorldQuaternion(new THREE.Quaternion()).invert()).multiply(turn); return by.length();
}
/** EL BRAZO QUE VA POR LA ESPALDA DEL OTRO (1-1-2027, los abrazos puestos a mano: camino de la espalda cruzaba el pecho del otro, salía por delante —que era lo más corto— y ahí se quedaba: dos brazos de sonámbulo). `rear` = qué brazo es (-1 el izquierdo, 1 el derecho). */
const rearOf = (torso: O, a: Arm): THREE.Vector3 | undefined => { const sd = torso.userData.rear as number | undefined; if (!sd || sd !== ((a.sh as O).position.x < 0 ? -1 : 1)) return undefined; torso.updateWorldMatrix(true, false); return V(0, 0, -1).transformDirection(new THREE.Matrix4().copy(torso.matrixWorld).invert()); };
/** `held`: la mano no se mueve de donde está; solo el codo. */
function solve(n: Now, a: Arm, torso: O, live: boolean, other: Rope | null, held = false): number {
  n.rear = rearOf(torso, a); let most = 0; for (let round = 0; round < 2; round++) {
    const r = reachOf(a, live); if (r.l1 < 0.05 || r.l2 < 0.05) break; const { S } = r, E = r.E.clone(), W = r.W.clone(), tips = held ? null : tipsOf(a, r, torso, live), pts = along(r), [L, F] = armLengths(a), hi1 = Math.max(r.l1, MOST * L * r.sc.y), hi2 = Math.max(r.l2, MOST * F); let moved = false;
    const hold = (l: number, lo: number, hi: number) => (l < lo ? lo : Math.min(hi, lo + 0.75 * (l - lo)));
    for (let k = 0; k < 24; k++) { let bad = 0; if (held) W.copy(r.W);
      if (tips) { const d0 = out(n, W, 0.2, G); if (d0 > 0) { const c0 = d0 - 0.2 + LAID + SOFT; let worst = Math.max(0, c0); AVG.copy(G).multiplyScalar(worst ** 3); for (const [o, w] of tips) { const d = out(n, X.copy(W).add(o), w, D); if (d > 0) { worst = Math.max(worst, d); AVG.addScaledVector(D, d * d * d); } }
        if (worst > 0.0015) { AVG.normalize(); AVG.addScaledVector(G, 0.4 - Math.min(0, AVG.dot(G))); W.addScaledVector(AVG.normalize(), worst); bad = worst; } } }   // la mano entera sale hacia el lado en que está: cada dedo por su cuenta tiraba hacia el suyo y saltaba por encima de la pierna
      else if (!held) { const d = out(n, W, 0.042, G); if (d > 0.0015) { W.addScaledVector(G, d); bad = d; } }   // la que se esconde al cruzar los brazos: solo la muñeca (camino de su sitio cruzaba la barriga)
      if (other && !held) for (const f of [0, 0.055]) { X.copy(W).sub(E).normalize(); X.multiplyScalar(f).add(W); const d = over(other, X, 0.046, 1 + 1.4 * f, D); if (d > 0.0015) { W.addScaledVector(D, 0.85 * d); bad = Math.max(bad, d); } }
      for (let i = 0; i < pts.length; i++) { const [s, e, w, rad] = pts[i]; X.copy(S).multiplyScalar(s).addScaledVector(E, e).addScaledVector(W, w); let d = out(n, X, rad, D); if (d > 0.0015) { bad = Math.max(bad, d * Math.min(1, 2.5 * e)); E.addScaledVector(D, (0.85 * d) / Math.max(0.34, e)); }
        if (other) { if (held) W.copy(r.W); X.copy(S).multiplyScalar(s).addScaledVector(E, e).addScaledVector(W, w); d = over(other, X, rad - 0.004, TS[i], D); if (d > 0.0015) { const q = 1 / (e * e + w * w); bad = Math.max(bad, d); E.addScaledVector(D, 0.85 * d * e * q); W.addScaledVector(D, 0.85 * d * w * q); } } }
      if (bad < 0.003) break; moved = true;
      // el largo: la mano manda; el codo se queda a su distancia de los dos, y lo que no llegue lo da de sí el brazo
      if (held) W.copy(r.W); const far = W.distanceTo(S); if (!held && far > (hi1 + hi2) * 0.99) W.sub(S).multiplyScalar(((hi1 + hi2) * 0.99) / far).add(S);
      for (let c = 0; c < 3; c++) { X.copy(E).sub(W); const l = X.length() || 1; E.copy(W).addScaledVector(X, hold(l, r.l2, hi2) / l); X.copy(E).sub(S); const m = X.length() || 1; E.copy(S).addScaledVector(X, hold(m, r.l1, hi1) / m); } }
    if (!moved) break; most = Math.max(most, E.distanceTo(r.E), W.distanceTo(r.W)); aim(a, r, E, W); }
  n.rear = undefined; return most;
}
/** EL BRAZO Y LA MESA (29-12-2026). Quien tiene la mesa delante y deja las manos en el regazo o colgando las apoya en ella; la mano que solo asoma por debajo del borde se queda en el borde, y el codo sale hacia fuera. De una vez, sin
 *  tanteos: empujado como contra el cuerpo (`solve`), un brazo colgando justo en el canto de la barra tenía dos sitios igual de buenos y saltaba medio metro de uno a otro con cada vaivén. */
const BOW = V(), POLE = V(), ELB = V();
function elbowAt(S: THREE.Vector3, W: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3, to: THREE.Vector3): THREE.Vector3 { const d = BOW.copy(W).sub(S), l = Math.max(1e-3, d.length()), s = Math.max(1, l / (0.985 * (l1 + l2))), a = l1 * s, b = l2 * s, m = Math.max(Math.abs(a - b) + 1e-3, l); d.divideScalar(l); const p = L3.copy(pole).addScaledVector(d, -pole.dot(d)); if (p.lengthSq() < 1e-6) p.set(0, -d.z, d.y); p.normalize(); const x = (a * a - b * b + m * m) / (2 * m); return to.copy(S).addScaledVector(d, x).addScaledVector(p, Math.sqrt(Math.max(0, a * a - x * x))); }
/** CADA UNO EN SU SITIO (31-12-2026). Quien saluda, celebra o levanta los brazos pegado a otro pasaba la mano por donde estaba el otro; al llegar a su eje, la salida más corta cambiaba de lado y la mano daba un salto de hasta 85 cm de un
 *  fotograma a otro, y vuelta (noventa sitios de 1.410). El gesto que no toca a nadie no pasa del hombro del de al lado: la mano se queda en su lado y el codo baja. Por delante, por detrás o por encima de su cabeza, libre. */
const SOLO = new Set("stand sit cheer point cross_arms wave recoil hold_up look clap shrug hands_up think plead panic stare phone thumbs_up scream facepalm dance drink eat write salute cover flex laugh shake_head shush nod talk raise_hand shiver stretch hide ears listen bow throw explain look_around cough clench sore stand_up jump yawn run walk sneak hang spin".split(" "));
const EA = V(), EB = V(), CT = V(), CH = V(), PQ = V(), TMP = V(), soft0 = (x: number, w: number) => (x <= -w ? 0 : x >= w ? x : ((x + w) * (x + w)) / (4 * w));
const skullR = (n: Now, d: THREE.Vector3): number => { const s = n.skull!; TMP.copy(d).transformDirection(n.Hi); const v = (Math.asin(Math.max(-1, Math.min(1, TMP.y))) / Math.PI + 0.5) * (NP - 1), i = Math.min(NP - 2, Math.floor(v)), fy = v - i, u = ((Math.atan2(TMP.x, TMP.z) / TAU + 1) % 1) * NA, j = Math.floor(u), fa = u - j, q = (a: number, b: number) => s.r[a * NA + (b % NA)]; return (q(i, j) * (1 - fa) + q(i, j + 1) * fa) * (1 - fy) + (q(i + 1, j) * (1 - fa) + q(i + 1, j + 1) * fa) * fy; };
/** Hasta dónde puede llegar un brazo hacia `m`: devuelve cuánto se pasa el punto `p` (m) y deja en `EA` hacia dónde vuelve. */
function beyond(m: Mate, S: THREE.Vector3, p: THREE.Vector3, rad: number): number {
  CT.set(0, 0.32, 0).applyMatrix4(m.R); const l = Math.hypot(CT.x, CT.z); if (l < 0.2) return 0; EA.set(-CT.x / l, 0, -CT.z / l); EB.copy(EA).transformDirection(m.M); const n = m.n, wide = (d: THREE.Vector3) => { let r = 0; for (const y of [0.08, 0.2, 0.32, 0.44]) r = Math.max(r, read(n.b.trunk, d.x, y, d.z)); return r / m.k; };
  MP.copy(p).applyMatrix4(m.M); const y = MP.y, up = sm((y - 0.44) / 0.14), head = n.H && n.skull ? CH.copy(n.skull.c).applyMatrix4(n.H) : null, topY = head ? head.y + 0.92 * skullR(n, V(0, 1, 0)) : 0.62, over = 1 - sm((y - topY) / 0.18); if (over <= 0) return 0;
  const lt = l - wide(EB), rh = head ? skullR(n, EB) / m.k : 0, hc = head ? head.clone().applyMatrix4(m.R) : CT, lh = head ? -(hc.x * EA.x + hc.z * EA.z) - rh : lt, lim = Math.max(lt + (Math.min(lt, lh) - lt) * up - rad, -(S.x * EA.x + S.z * EA.z) + 0.03);
  // por delante o por detrás del otro, libre
  PQ.set(-EA.z, 0, EA.x); const mid = CT.clone().lerp(hc, up), q = (p.x - mid.x) * PQ.x + (p.z - mid.z) * PQ.z; if (q < 0) PQ.negate(); EB.copy(PQ).transformDirection(m.M); const half = wide(EB) * (1 - up) + (head ? skullR(n, EB) / m.k : wide(EB)) * up, side = 1 - sm((Math.abs(q) - (half + rad - 0.09)) / 0.15); if (side <= 0) return 0;
  return soft0(-(p.x * EA.x + p.z * EA.z) - lim, 0.03) * side * over * m.f;
}
function keepRoom(n: Now, a: Arm, k: number) {
  const r = reachOf(a, true); if (r.l1 < 0.05 || r.l2 < 0.05) return; const W = r.W.clone(), sd = r.S.x < 0 ? -1 : 1; let most = 0; for (const m of n.mates!) { const d = beyond(m, r.S, W, 0.075) * k; if (d > 0) { W.addScaledVector(EA, d); most = Math.max(most, d); } }
  POLE.copy(r.E).sub(r.S); BOW.copy(W).sub(r.S).normalize(); POLE.addScaledVector(BOW, -POLE.dot(BOW)); if (POLE.lengthSq() < 1e-5) POLE.set(0.3 * sd, -1, -0.3); POLE.normalize(); const E = most > 1e-4 ? elbowAt(r.S, W, r.l1, r.l2, POLE, V()) : r.E.clone(); let out = 0; for (const m of n.mates!) out = Math.max(out, beyond(m, r.S, E, 0.08) * k);
  if (out > 1e-4) { const w = sm(out / 0.12); POLE.multiplyScalar(1 - w).addScaledVector(L3.set(0.15 * sd, -1, 0.12).normalize(), w); elbowAt(r.S, W, r.l1, r.l2, POLE.clone(), E); most = Math.max(most, out); }   // el codo, hacia abajo en vez de hacia el otro
  if (most > 1e-4) aim(a, r, E, W);
}
/** LA MANO DE UNO, NUNCA DELANTE DE LA CARA DE OTRO (1-1-2027, «Dad real quick»: el padre pide el móvil con la palma abierta y los dedos caían sobre la boca de Earl; Earl saca músculo y el puño tapa el bigote del padre). En el espacio no se
 *  tocan —la mano pasa por delante—, pero en la pantalla sí. Mirado desde la cámara del plano, la mano que no va a tocar a nadie se queda a un palmo de esa cara: hacia su lado y hacia abajo, lo justo. `EYE`: la cámara, en el mundo. */
let EYE: THREE.Vector3 | null = null;
const PASS = new Set([...SOLO, "give"]), FC = V(), FD = V(), FW = V(), FU = V();
function offFace(n: Now, a: Arm, k: number, T: THREE.Matrix4) {
  if (!EYE) return; const r = reachOf(a, true); if (r.l1 < 0.05 || r.l2 < 0.05) return; const eye = EYE.clone().applyMatrix4(IM.copy(T).invert()), W = r.W.clone(), tips = (tipsOf(a, r, n.b.q.torso, true) ?? []).map(([o]) => o.clone()); let most = 0;
  for (const m of n.mates!) { const o = m.n; if (!o.H || !o.skull) continue; FC.copy(o.skull.c).applyMatrix4(o.H).applyMatrix4(m.R); const face = V(0, 0, 1).transformDirection(o.H).transformDirection(m.R), to = eye.clone().sub(FC), dc = to.length(); to.divideScalar(dc); const open = sm((face.dot(to) + 0.15) / 0.35); if (open <= 0) continue; FD.copy(to).negate(); const skull = Math.max(skullR(o, V(1, 0, 0)), skullR(o, V(0.8, -0.6, 0)), skullR(o, V(-0.8, -0.6, 0))) / m.k; FC.addScaledVector(face, 0.3 * skull);   // la cara es lo de delante: de perfil, la nariz y el bigote asoman del cráneo
   
    const side = V().copy(r.S).sub(FC).setY(0), up = FU.set(0, 1, 0); side.addScaledVector(FD, -side.dot(FD)); if (side.lengthSq() < 1e-6) continue; side.normalize().multiplyScalar(0.55).addScaledVector(up.addScaledVector(FD, -up.dot(FD)).normalize(), -0.83).normalize(); let g = 0;
    for (const q of [null, ...tips]) { FW.copy(W); if (q) FW.add(q); FW.sub(eye); const t = FW.dot(FD), front = sm((dc - t + 0.02) / 0.12); if (t < 0.3 || front <= 0) continue; const R = (skull + 0.09) * (t / dc), w = FW.addScaledVector(FD, -t), l = w.length(); if (l >= R) continue; const b = w.dot(side); g = Math.max(g, (-b + Math.sqrt(Math.max(0, b * b - l * l + R * R))) * front); }
    g *= open * k * m.f; W.addScaledVector(side, g); most = Math.max(most, g); }
  if (most < 1e-4) return; POLE.copy(r.E).sub(r.S); BOW.copy(W).sub(r.S).normalize(); POLE.addScaledVector(BOW, -POLE.dot(BOW)); if (POLE.lengthSq() < 1e-5) POLE.set(0.3 * (r.S.x < 0 ? -1 : 1), -1, -0.3); aim(a, r, elbowAt(r.S, W, r.l1, r.l2, POLE.normalize(), V()), W);
}
/** Desde dónde se mira este sitio (KitSets lo deja apuntado al montarlo). */
const lookAt = (scene: O) => { const e = scene.userData.ojo as THREE.Vector3 | undefined; EYE = e ? scene.localToWorld(e.clone()) : null; };
/** De un sitio a otro por fuera del cuerpo (de la espalda a la mesa, por su costado): en línea recta la mano cruzaba el tronco y salía por delante de golpe. */
function around(p: THREE.Vector3, to: THREE.Vector3, w: number, sd: number) { const turn = (v: THREE.Vector3) => { const a = Math.atan2(v.x * sd, v.z); return a < -Math.PI / 2 ? a + TAU : a; }, a = turn(p), b = turn(to), t = a + (b - a) * w, r0 = Math.hypot(p.x, p.z), r = r0 + (Math.hypot(to.x, to.z) - r0) * w; p.set(sd * r * Math.sin(t), p.y + (to.y - p.y) * w, r * Math.cos(t)); }
function tableArm(n: Now, a: Arm, i: number, root: O) {
  const r = reachOf(a, true); if (r.l1 < 0.05 || r.l2 < 0.05) return; const T = n.b.q.torso.matrixWorld, k = V().setFromMatrixScale(T).x, sd = r.S.x < 0 ? -1 : 1, m = root.userData.hands as HandsFrom | undefined, at = (G: THREE.Matrix4, h: THREE.Vector3) => seatOfHand(n.tops!, G, r.S, h, 1.06 * k * (r.l1 + r.l2), k * (LAID + 0.012)), of = (h: HandsAt) => at(new THREE.Matrix4().multiplyMatrices(root.matrixWorld, h.M), h.h[i]);
  const mixed = () => { const u = of(m!.a), v = m!.e > 0 ? of(m!.b) : u, w = (u?.w ?? 0) * (1 - m!.e) + (v?.w ?? 0) * m!.e; return (u ?? v) && w > 0.005 ? { w, to: u && v ? u.to.lerp(v.to, m!.e) : (v ?? u)!.to } : null; }, q = m?.a.h[i] && m.b.h[i] ? mixed() : at(T, r.W), W = r.W.clone(); if (q) around(W, q.to.applyMatrix4(IM.copy(T).invert()), q.w, sd);
  const on = q?.w ?? 0; let up = lift(n.tops!, W, LAID, 1 - on, D); G.copy(D); for (const [o] of tipsOf(a, r, n.b.q.torso, true) ?? []) { const d = lift(n.tops!, X.copy(W).add(o), 0.004, 1 - on, D); if (d > up) { up = d; G.copy(D); } } if (up > 0) W.add(G);
  // el codo, hacia donde lo doblaba el gesto; lo que se doble de más, hacia fuera, abajo y atrás (de un brazo estirado no se sabe hacia dónde dobla), y con la mano en la mesa, hacia el lado y a la altura del tablero
  const far = W.distanceTo(r.W), l = W.distanceTo(r.S); BOW.copy(r.W).sub(r.S).normalize(); POLE.copy(r.E).sub(r.S); POLE.addScaledVector(BOW, -POLE.dot(BOW)); const h0 = POLE.length() * (1 - on), x1 = (r.l1 * r.l1 - r.l2 * r.l2 + l * l) / (2 * Math.max(0.05, l)), h1 = Math.sqrt(Math.max(0, r.l1 * r.l1 - x1 * x1)); L3.set((0.8 + 0.15 * on) * sd, -0.3 + 0.28 * on, -0.45 + 0.15 * on).normalize(); POLE.multiplyScalar(1 - on).addScaledVector(L3, sm(far / 0.05) * Math.max(0, -POLE.dot(L3)) + 1.5 * Math.max(0, h1 - h0)); BOW.copy(W).sub(r.S).normalize(); const E = far > 1e-4 ? elbowAt(r.S, W, r.l1, r.l2, POLE, V()) : r.E.clone();
  // y si el codo o el antebrazo quedan por debajo del tablero, el codo se abre
  const low = Math.max(onTop(n.tops!, E, 0.05, D), onTop(n.tops!, X.copy(E).lerp(W, 0.35), 0.035, D)); if (low > 0.002) { const v = sm(low / 0.12) * Math.abs(2 * (m?.e ?? 0) - 1); POLE.copy(E).sub(r.S); POLE.addScaledVector(BOW, -POLE.dot(BOW)); if (POLE.lengthSq() > 1e-6) POLE.normalize(); POLE.multiplyScalar(1 - v).addScaledVector(L3.set(0.95 * sd, 0.3, -0.35).normalize(), v); elbowAt(r.S, W, r.l1, r.l2, POLE, E); }
  if (far > 1e-4 || low > 0.002) aim(a, r, E, W);
}
/** Cuál de los dos va por encima donde se cruzan (0 el izquierdo, 1 el derecho): el derecho, salvo que el otro vaya claramente por fuera. Sin escalón, para que no se cambien de sitio de un fotograma a otro. */
function upper(l: Rope, r: Rope): number {
  let dl = 0, dr = 0, sum = 0; for (let i = 0; i < l.p.length; i++) for (let j = 0; j < r.p.length; j++) { const u = l.p[i], v = r.p[j], d = u.distanceTo(v); if (d > 0.3) continue; const k = (1 - palmy(l.t[i])) * (1 - palmy(r.t[j])) * (0.3 - d) ** 4; dl += k * Math.hypot(u.x, u.z); dr += k * Math.hypot(v.x, v.z); sum += k; } return sum > 1e-12 ? sm(((dr - dl) / sum + 0.1) / 0.06) : 1;
}
const rigOf = (root: O): { q: BodyParts; arms: Arm[] } | null => { const q = root.userData.rig as BodyParts | undefined, arms = ((root.userData.arms as (Arm | undefined)[] | undefined) ?? []).filter((a): a is Arm => !!a?.sh); return q?.torso && arms.length && arms[0].sh!.parent === q.torso ? { q, arms } : null; };
/** Para las herramientas (Tools.outside): cuánto se le mete en la cabeza una bola de radio `rad`, con la postura de ahora, y hacia dónde sale. */
export function headRoom(root: O): ((p: THREE.Vector3, rad: number, D: THREE.Vector3) => number) | null { const g = rigOf(root); if (!g) return null; const n = nowOf(bodyOf(root, g.q, g.arms)); return (p, rad, D) => own(n, p, rad, D, "cabeza"); }
/** LA MEMORIA DE LOS BRAZOS (31-12-2026). Cada fotograma se arreglaba por su cuenta: con alguien pegado, la salida más corta cambiaba de lado a mitad del gesto y la mano se teletransportaba medio metro (118 veces en 1.410 sitios). En los
 *  planos puestos a mano (KitSets.armSense) el plano se recorre desde el principio, sin dibujar: cada fotograma parte de lo que se apartó en el anterior, así que el brazo sale siempre por el mismo lado y nunca se aparta de golpe.
 *  Sigue siendo función del plano: lo dibuje la máquina que lo dibuje, sale lo mismo. */
type Aside = { /** lo que lo ha sacado del cuerpo o del otro (solve) */ w: THREE.Vector3; e: THREE.Vector3; /** todo lo que se ha apartado de su gesto, también por la mesa o por no pasar del de al lado */ W: THREE.Vector3; E: THREE.Vector3 };
export type ArmMem = Map<O, (Aside | null)[]>;
/** `more`: otras cosas que se apartan poco a poco (lo que lleva en la mano, de delante de su cara: Toon3D.byStep). */
export type Sense = { prev: ArmMem | null; next?: ArmMem; /** fotogramas desde `prev` */ dt: number; more?: { prev: Record<string, THREE.Vector3> | null; next: Record<string, THREE.Vector3> } };
const STEP = 0.07, EASE_OUT = 0.82, capped = (to: THREE.Vector3, from: THREE.Vector3, most: number) => { const l = to.distanceTo(from); if (l > most) to.sub(from).multiplyScalar(most / l).add(from); return to; };
/** Pone codo y mano en `E` y `W` sin cambiarle el largo al brazo. */
export function bendTo(a: Arm, E: THREE.Vector3, W: THREE.Vector3, live = true) { const r = reachOf(a, live); if (r.l1 < 0.05 || r.l2 < 0.05 || r.W.distanceTo(W) < 1e-4 && r.E.distanceTo(E) < 1e-4) return; aim(a, r, elbowAt(r.S, W, r.l1, r.l2, POLE.copy(E).sub(r.S), V()), W); }
/** `place`: a su lado y a la mesa; `go`: fuera del cuerpo (solve), partiendo de lo que se apartó en el fotograma anterior. Nada se aparta más de STEP por fotograma. */
function steady(root: O, arms: Arm[], s: Sense, live: boolean, on: (a: Arm) => boolean, fast: (a: Arm) => boolean, place: () => void, go: () => number): number {
  const spots = () => arms.map((a) => reachOf(a, live)).map((r) => ({ E: r.E.clone(), W: r.W.clone() })), raw = spots(); place(); const mid = spots(), had = s.prev?.get(root), dt = had ? s.dt : 1, ease = had ? Math.pow(EASE_OUT, dt) : 1, last = arms.map((_, i) => had?.[i] ?? { w: V(), e: V(), W: V(), E: V() }); let most = 0;
  for (let k = 0; k < (had ? 1 : 9); k++) { let moved = 0;   // al empezar el plano no hay anterior: sale poco a poco, por donde esté más cerca
    arms.forEach((a, i) => { if (on(a)) bendTo(a, mid[i].E.clone().addScaledVector(last[i].e, ease), mid[i].W.clone().addScaledVector(last[i].w, fast(a) ? 0 : ease), live); }); most = go(); const out = spots();
    arms.forEach((a, i) => { if (!on(a)) return; const w = capped(out[i].W.clone().sub(mid[i].W), last[i].w, STEP * dt), e = capped(out[i].E.clone().sub(mid[i].E), last[i].e, 1.3 * STEP * dt), W = mid[i].W.clone().add(w).sub(raw[i].W), E = mid[i].E.clone().add(e).sub(raw[i].E); if (had) { capped(W, last[i].W, 1.3 * STEP * dt); capped(E, last[i].E, 1.6 * STEP * dt); }
      bendTo(a, raw[i].E.clone().add(E), raw[i].W.clone().add(W), live); moved = Math.max(moved, w.distanceTo(last[i].w), e.distanceTo(last[i].e)); last[i] = { w, e, W, E }; }); if (moved < 0.004) break; }
  s.next?.set(root, arms.map((a, i) => (on(a) ? last[i] : null))); return most;
}
/** Los dos brazos de `root`, por fuera de él. Devuelve lo que ha tenido que mover la mano o el codo (m). `live`: la última pasada, con el fotograma como se va a dibujar. */
export function clearArms(root: O, live = false, sense: Sense | null = null): number {
  const g = rigOf(root); if (!g || __arms.off) return 0; const { q, arms } = g, n = nowOf(bodyOf(root, q, arms)); let most = 0; if (live) { const m = MATES.get(q.torso); n.mates = m?.list; n.tops = m?.tops; } else { MATES.delete(q.torso); root.userData.joined = undefined; } const fast = (a: Arm) => (a.el as O).userData.held === true, busy = (a: Arm) => (a.el as O).children.some((o) => o.visible && CARRY[String(o.userData.propName)]);   // con algo colgando de la mano ya va separado del cuerpo (Carry.ts), y girarlo lo arrastraba por el suelo
  const place = () => {
    if (live && n.tops?.length && !root.userData.walks && !(root.userData.joined as O | undefined)?.visible && !drives(arms)) arms.forEach((a, i) => { if (!busy(a) && !fast(a)) tableArm(n, a, i, root); });
    if (live && n.mates?.length && !drives(arms)) { const act = root.userData.act as { pose?: string; from?: string; bt?: number; paw?: boolean } | undefined, on = (p?: string) => (SOLO.has(String(p)) ? 1 : 0), now = act && !act.paw ? on(act.pose) : 0, was = act?.from === undefined ? now : on(act.from), k = was + (now - was) * sm((act?.bt ?? 9) / 0.25); if (act && !act.paw && k > 0.01) for (const a of arms) if (!busy(a) && !fast(a)) keepRoom(n, a, k); 
      if (EYE && act && !act.paw) { const may = (p?: string) => (PASS.has(String(p)) ? 1 : 0), v0 = may(act.pose), v = act.from === undefined ? v0 : may(act.from) + (v0 - may(act.from)) * sm((act.bt ?? 9) / 0.25); if (v > 0.01) for (const a of arms) if (!fast(a)) offFace(n, a, v, q.torso.matrixWorld); } }
    if (live) { const k = arms.length > 1 ? sm((reachOf(arms[0], true).W.distanceTo(reachOf(arms[1], true).W) - 0.13) / 0.08) : 1; if (k > 0.02) for (const a of arms) if (!busy(a) && !fast(a)) lay(n, a, q.torso, k); n.tops = undefined; }   // las dos manos juntas (entrelazadas, rezando) se quedan como están: se abrían en abanico delante de la barba
  };
  // con la mano agarrada a algo que no es suyo (el volante, un remo, las teclas), solo se aparta el codo
  const thing = live ? (root.userData.joined as O | undefined) : undefined, two = !!thing?.visible && !!thing.parent && arms.length > 1, mem = live ? sense : (root.userData.sense0 as Sense | undefined) ?? null /* también la primera pasada, la que decide dónde va lo que lleva en la mano */, sensed = !!mem && !two; if (!sensed) place(); if (two && thing) return solveBoth(n, arms[0], arms[1], q.torso, thing);
  const go = () => {
    if (arms.length < 2) { if (!busy(arms[0])) most = solve(n, arms[0], q.torso, live, null, fast(arms[0])); return most; }
    const [l, r] = arms, both = !busy(l) && !busy(r), R0 = ropeOf(reachOf(r, live)), k = both ? upper(ropeOf(reachOf(l, live)), R0) : 1; R0.k = 1 - k;
    if (!busy(l)) most = solve(n, l, q.torso, live, both ? R0 : null, fast(l)); const L0 = ropeOf(reachOf(l, live)); L0.k = k; if (!busy(r)) most = Math.max(most, solve(n, r, q.torso, live, both ? L0 : null, fast(r))); return most; };
  return sensed ? steady(root, arms, mem!, live, (a) => !busy(a), fast, place, go) : go();
}
/** Mueve `by` metros (mundo) la mano que lleva `thing` —las dos, si va con las dos— y la cosa con ella, tan derecha como estaba; el codo se busca su sitio. */
export function shiftHeld(root: O, thing: O, by: THREE.Vector3, both: boolean): void {
  const g = rigOf(root); if (!g || by.lengthSq() < 1e-6) return; const { q, arms } = g, mine = arms.filter((a) => { if (both) return true; for (let o: O | null = thing; o; o = o.parent) if (o === (a.el as O)) return true; return false; }); if (!mine.length) return;
  thing.updateWorldMatrix(true, false); const at = thing.getWorldPosition(V()).add(by), turn = thing.getWorldQuaternion(new THREE.Quaternion()); q.torso.updateWorldMatrix(true, false); const v = by.clone().applyMatrix3(new THREE.Matrix3().setFromMatrix4(IM.copy(q.torso.matrixWorld).invert())), n = nowOf(bodyOf(root, q, arms)), near = MATES.get(q.torso); n.mates = near?.list;
  for (const a of mine) { const r = reachOf(a, true); aim(a, r, r.E.clone().addScaledVector(v, 0.45), r.W.clone().add(v)); solve(n, a, q.torso, true, null, true); }
  thing.parent!.updateWorldMatrix(true, false); thing.position.copy(thing.parent!.worldToLocal(at)); thing.quaternion.copy(thing.parent!.getWorldQuaternion(new THREE.Quaternion()).invert()).multiply(turn);
}
/** LO ÚLTIMO ANTES DE DIBUJAR: a todos los que salen. Después de la primera pasada se vuelve la cara al público, se coge el volante, el manillar o la herramienta, y se da el tirón de dibujo. */
export function lastArms(scene: O) {
  const all: O[] = [], walk = (o: O) => { if (!o.visible) return; if (o.userData.rig && o.userData.arms) { all.push(o); return; } o.children.forEach(walk); }; walk(scene); together(all, scene); lookAt(scene); if (__arms.off) return; const s = scene.userData.armSense as { cast: Set<O>; prev: ArmMem | null; dt: number } | undefined; for (const o of all) clearArms(o, true, s?.cast.has(o) ? s : null);
}
/** Un fotograma de los que se recorren sin dibujar: lo que se aparta cada brazo del reparto `cast`, partiendo de `prev` (KitSets.armSense). */
export function senseArms(scene: O, cast: Set<O>, prev: ArmMem | null): ArmMem {
  const all: O[] = [], walk = (o: O) => { if (!o.visible) return; if (o.userData.rig && o.userData.arms) { all.push(o); return; } o.children.forEach(walk); }; walk(scene); together(all, scene); lookAt(scene); const next: ArmMem = new Map(); for (const o of all) if (cast.has(o)) clearArms(o, true, { prev, next, dt: 1 }); return next;
}
/** Se agarra desde el sitio o tiene su propia manera de ir en la mano: ahí no se toca, ni se le busca sitio en la mesa. */
export const OWN_WAY = new Set(["steering_wheel", "walker_frame", "push_bar", "phone_light"]);
const drives = (arms: Arm[]) => arms.some((a) => (a.el as O).children.some((o) => o.visible && OWN_WAY.has(String(o.userData.propName))));
let stamp = 0;
/** A qué altura tiene los hombros en este plano, de pie o sentado (lo mide SitFit.seatThem una vez por plano): con los de cada fotograma, al agacharse un poco la barra dejaba de contar y volvía a contar. */
export const tallOf = (o: O): number | undefined => { const t = o.userData.tall as { up?: number; sat?: number } | undefined, w = (o.userData.seatedNow as number | undefined) ?? 0; return t && (t.up ?? t.sat) !== undefined ? (t.up ?? t.sat!) * (1 - w) + (t.sat ?? t.up!) * w : undefined; };
/** Quién y qué mesa está al alcance de los brazos de quién. */
function together(all: O[], scene: O) {
  const L = all.flatMap((o) => { const g = rigOf(o); if (!g) return []; g.q.torso.updateWorldMatrix(true, false); const W = g.q.torso.matrixWorld; return [{ g, o, W, at: V().setFromMatrixPosition(W), k: V().setFromMatrixScale(W).x, n: null as Now | null }]; }), tables = L.length ? flats(scene) : [];
  for (const a of L) { const list: Mate[] = [], tops = tables.length ? slabsFor(tables, a.W, tallOf(a.o) ?? Math.max(...a.g.arms.map((s) => MP.copy((s.sh as O).position).applyMatrix4(a.W).y))) : []; for (const b of L) { if (a === b || Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z) > 0.42 * (a.k + b.k) + 0.62 * a.k || Math.abs(a.at.y - b.at.y) > 1.5) continue;
      b.n ??= nowOf(bodyOf(b.o, b.g.q, b.g.arms)); const M = new THREE.Matrix4().copy(b.W).invert().multiply(a.W), m: Mate = { n: b.n, M, R: M.clone().invert(), k: a.k / b.k, f: 1 };
      for (const s of a.g.arms) { MP.copy((s.sh as O).position).applyMatrix4(M); m.f = Math.min(m.f, 1 - sm((own(b.n, MP, SOFT, MD, "todo") - 0.03) / 0.08)); } if (m.f > 0.02) list.push(m); }
    if (list.length || tops.length) MATES.set(a.g.q.torso, { list, tops, v: ++stamp }); else MATES.delete(a.g.q.torso); }
}

// ------------------------------------------------------------------ la manga, por encima
const SI = new THREE.Matrix4(), PT: THREE.Vector3[] = [], P0: THREE.Vector3[] = [];
TUBE.wrap = (sh, c, s, r, n, l1, tip) => {
  const torso = sh.parent, b = torso && BODIES.get(torso); if (!torso || !b) return false; const now = nowOf(b), M = sh.matrix, near = MATES.get(torso); now.mates = near?.list; now.tops = near?.tops; now.rear = rearOf(torso, { sh } as Arm); SI.copy(M).invert(); while (PT.length < n) { PT.push(V()); P0.push(V()); }
  const end = tip - 0.02, w = (i: number) => sm((s[i] - 0.24 * l1) / (0.3 * l1)) * sm((end + 0.012 - s[i]) / 0.05); let any = false;
  for (let i = 0; i < n; i++) PT[i].set(c[i * 3], c[i * 3 + 1], c[i * 3 + 2]).applyMatrix4(M), P0[i].copy(PT[i]);
  const push = () => { for (let i = 0; i < n; i++) { const k = w(i); if (k < 0.02) continue; const d = out(now, PT[i], Math.max(0.035, r[i]) * 0.9, D); if (d > 0.001) { PT[i].addScaledVector(D, d * k); any = true; } } };
  push(); if (!any) return false; for (let k = 0; k < 2; k++) { for (let pass = 0; pass < 3; pass++) { let px = 0, py = 0, pz = 0; for (let i = 1; i < n - 1; i++) { const a = PT[i], dx = a.x - P0[i].x, dy = a.y - P0[i].y, dz = a.z - P0[i].z, q = PT[i + 1], o = P0[i + 1]; X.set(0.5 * dx + 0.25 * (px + q.x - o.x), 0.5 * dy + 0.25 * (py + q.y - o.y), 0.5 * dz + 0.25 * (pz + q.z - o.z)); px = dx; py = dy; pz = dz; a.copy(P0[i]).add(X); } } push(); }
  for (let i = 0; i < n; i++) { X.copy(PT[i]).applyMatrix4(SI); c[i * 3] = X.x; c[i * 3 + 1] = X.y; c[i * 3 + 2] = X.z; } return true;
};
/** De qué depende por dónde va la manga: si nada de esto cambia, no se rehace. */
TUBE.key = (sh, into) => { const torso = sh.parent, b = torso && BODIES.get(torso); if (!b) return 0; let k = 0; const put = (v: { x: number; y: number; z: number; w?: number }) => { into[k++] = v.x; into[k++] = v.y; into[k++] = v.z; if (v.w !== undefined) into[k++] = v.w; }, { q } = b; put(sh.quaternion); put(sh.scale); put(torso!.quaternion); put(torso!.scale); put(torso!.position); if (b.head) { put(b.head.quaternion); put(b.head.position); put(b.head.scale); } for (const g of [q.L, q.R]) if (g?.hip) { put(g.hip.quaternion); put(g.knee.quaternion); } into[k++] = MATES.get(torso!)?.v ?? 0; return k; };

// ------------------------------------------------------------------ medir
export type ArmIn = { side: "izquierdo" | "derecho"; en: string; que: string; m: number };
/** ¿SE LE METE UN BRAZO? De los brazos tal como se van a dibujar: cuánto entra en cada parte del cuerpo, en el de al lado («otro») o en el tablero que tiene delante («mesa»), en metros: lo peor de la manga (su eje, de medio brazo para abajo) y de la mano (sus puntos). `least`: desde cuánto cuenta. */
export function armsIn(root: O, least = 0.012): ArmIn[] {
  const g = rigOf(root); if (!g) return []; const { q, arms } = g, b = bodyOf(root, q, arms), n = nowOf(b), ws = root.getWorldScale(V()).x, L: ArmIn[] = []; const near = (MATES.get(q.torso)?.list ?? []).filter((m) => m.f > 0.99), mate = (p: THREE.Vector3) => { let w = 0; for (const m of near) w = Math.max(w, own(m.n, MP.copy(p).applyMatrix4(m.M), SOFT, MD, "todo") / m.k); return w; }; const boards = MATES.get(q.torso)?.tops?.filter((s) => s.f > 0.99) ?? [], board = (p: THREE.Vector3) => (boards.length ? sunk(boards, p) : 0); q.torso.updateWorldMatrix(true, false); IM.copy(q.torso.matrixWorld).invert(); const it = IM.clone(), part = (k: "trunk" | "head" | "legs"): Now => ({ ...n, b: { ...b, trunk: k === "trunk" ? b.trunk : EMPTY, hips: k === "legs" ? b.hips : null }, H: k === "head" ? n.H : null, legs: k === "legs" ? n.legs : [], cloth: k === "legs" ? n.cloth : null }), parts = [["tronco", part("trunk")], ["cabeza", part("head")], ["piernas", part("legs")]] as const;
  for (const a of arms) { const sd = (a.sh as O).position.x < 0 ? "izquierdo" : "derecho", h = a.el.children.find((o) => o.userData.handRig) as THREE.Mesh | undefined, see: Record<string, [string, number]> = {}, take = (en: string, que: string, m: number) => { if (m > least && m > (see[en]?.[1] ?? 0)) see[en] = [que, m]; };
    for (const m of (a.sh as O).children) { const j = JOINTS.get(m), p = (m as THREE.Mesh).geometry?.attributes?.position; if (!j?.rings || !p || !m.visible) continue; const K = p.count / j.rings.length; m.updateWorldMatrix(false, false); for (let i = 0; i < j.rings.length; i++) { const s = j.rings[i][0], L0 = j.L1 ?? 0.3; if (s < 0.5 * L0 || s > L0 + j.L2 - 0.03) continue; X.fromBufferAttribute(p, i * K).add(P.fromBufferAttribute(p, i * K + (K - 1) / 2)).multiplyScalar(0.5).applyMatrix4(m.matrixWorld).applyMatrix4(it); for (const [en, now] of parts) take(en, s < 1.15 * L0 ? "codo" : "antebrazo", out(now, X, SOFT, D) * ws); take("otro", s < 1.15 * L0 ? "codo" : "antebrazo", mate(X) * ws); take("mesa", s < 1.15 * L0 ? "codo" : "antebrazo", board(X) * ws); } }
    if (h && ((h.userData.pin as { big?: number } | undefined)?.big ?? 1) >= 0.6) { const p = h.geometry.attributes.position, step = Math.max(1, Math.floor(p.count / 60)); for (let i = 0; i < p.count; i += step) { X.fromBufferAttribute(p, i).applyMatrix4(h.matrixWorld).applyMatrix4(it); for (const [en, now] of parts) take(en, "mano", (out(now, X, SOFT, D) - 0.012) * ws); take("otro", "mano", (mate(X) - 0.012) * ws); take("mesa", "mano", (board(X) - 0.012) * ws); } }
    for (const en in see) L.push({ side: sd, en, que: see[en][0], m: Math.round(see[en][1] * 1000) / 1000 }); }
  return L;
}
const EMPTY = new Float32Array(NY * NA);
/** De cada persona a la vista, su cuerpo colocado en este fotograma: para lo que llevan en la mano y lo que les cae encima (Things.ts). */
export type Flesh = { root: O; W: THREE.Matrix4; Wi: THREE.Matrix4; k: number; n: Now };
export function fleshOf(scene: O): Flesh[] {
  const all: O[] = [], walk = (o: O) => { if (!o.visible) return; if (o.userData.rig && o.userData.arms) { all.push(o); return; } o.children.forEach(walk); }; walk(scene);
  return all.flatMap((o) => { const g = rigOf(o); if (!g) return []; g.q.torso.updateWorldMatrix(true, false); const W = g.q.torso.matrixWorld.clone(); return [{ root: o, W, Wi: W.clone().invert(), k: V().setFromMatrixScale(W).x, n: nowOf(bodyOf(o, g.q, g.arms)) }]; });
}
/** Cuánto hay que sacar de `f` una bola de radio `rad` que está en `p` (mundo), y hacia dónde (`D`, mundo): en metros. */
export function fleshOut(f: Flesh, p: THREE.Vector3, rad: number, D: THREE.Vector3, of: Of = "todo", mate = false): number { FP.copy(p).applyMatrix4(f.Wi); if (Math.abs(FP.x) > 1.1 || Math.abs(FP.z) > 1.1 || FP.y > 1.9 || FP.y < -1.4) return 0; const d = own(f.n, FP, rad / f.k + SOFT, D, of, mate); if (d > 0) D.transformDirection(f.W); return d * f.k; }
const FP = V();
/** Para las pruebas. */
export const __arms = { off: false, out, nowOf, bodyOf, reachOf, ropeOf, over };
