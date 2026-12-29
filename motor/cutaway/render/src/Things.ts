/** LO QUE LLEVAN EN LA MANO TAMPOCO ATRAVIESA NADA (29-12-2026). Aquí se mide y se arregla justo antes de dibujar, con todos ya colocados. */
import * as THREE from "three";
import type { HandsFrom } from "./Body";
import { fleshOf, fleshOut, OWN_WAY, shiftHeld, tallOf, type Flesh } from "./Clear";
import { flats, inFlat, inside, ledgesFor, offLedge } from "./Tops";

type O = THREE.Object3D;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), P = V(), D = V();
/** Puntos de la superficie de lo que lleva, en sus propias medidas (una vez): ni el vapor, ni las migas, ni las gotas, ni lo escondido. */
const PTS = new WeakMap<O, { way: unknown; L: THREE.Vector3[] }>();
export function pointsOf(o: O, most = 72): THREE.Vector3[] {
  const had = PTS.get(o), way = o.userData.fitKey; if (had && had.way === way) return had.L; o.updateWorldMatrix(true, true); const inv = o.matrixWorld.clone().invert(), L: THREE.Vector3[] = [], M = new THREE.Matrix4();
  const walk = (q: O) => { const u = q.userData; if (q !== o && (!q.visible || u.noInk || u.steam !== undefined || u.crumb !== undefined || u.splash !== undefined || u.grain !== undefined || u.toast !== undefined || u.blob || u.live || u.fx)) return; const m = q as THREE.Mesh, a = m.isMesh ? (m.geometry?.attributes?.position as THREE.BufferAttribute | undefined) : undefined, mt = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.Material | undefined;
    if (a && mt && mt.side !== THREE.BackSide && !(mt.transparent && mt.opacity < 0.5)) { M.multiplyMatrices(inv, m.matrixWorld); const n = Math.max(1, Math.floor(a.count / 24)); for (let i = 0; i < a.count; i += n) L.push(V().fromBufferAttribute(a, i).applyMatrix4(M)); } q.children.forEach(walk); }; walk(o);
  const out = L.length > most ? L.filter((_, i) => i % Math.ceil(L.length / most) === 0) : L; PTS.set(o, { way, L: out }); return out;
}
/** Lo que cambia de forma según quién lo lleva y cómo está (la caña, el bastón): `userData.fit` en una pieza suya, que deja en `fitKey` cómo ha quedado. */
export const fitThing = (o: O, root: O): void => o.children.forEach((c) => (c.userData.fit as ((r: O) => void) | undefined)?.(root));
/** Las cosas a la vista que lleva cada uno. */
export const heldBy = (root: O): O[] => { const L: O[] = [], walk = (o: O) => { if (!o.visible) return; if (o.userData.propName) { L.push(o); return; } o.children.forEach(walk); }; walk(root); return L; };
/** En la boca, en la oreja o delante de los labios: ahí tiene que tocar la cara. */
const atFace = (o: O) => ["mouthK", "earK", "speakK"].some((k) => ((o.userData[k] as number | undefined) ?? 0) > 0.05);
/** QUÉ SE LE METE A QUIÉN: de lo que lleva cada uno y de lo que les cae encima, [quién, qué, en qué, metros] (lo peor de cada pareja). `least`: desde cuánto. */
export function thingsIn(scene: O, least = 0.02): [string, string, string, number][] {
  scene.updateMatrixWorld(true); const F = fleshOf(scene), T = flats(scene), out: [string, string, string, number][] = [], name = (r: O) => String(r.userData.quien ?? r.userData.who ?? "?");
  for (const f of F) for (const o of heldBy(f.root)) { if (OWN_WAY.has(String(o.userData.propName))) continue; const worst: Record<string, number> = {}, put = (k: string, d: number) => { if (d > (worst[k] ?? least)) worst[k] = d; }, face = atFace(o);
    for (const l of pointsOf(o)) { P.copy(l).applyMatrix4(o.matrixWorld); for (const g of F) { if (g === f && face) continue; put(g === f ? "su cabeza" : `la cabeza de ${name(g.root)}`, fleshOut(g, P, 0, D, "cabeza")); put(g === f ? "su cuerpo" : `el cuerpo de ${name(g.root)}`, fleshOut(g, P, 0, D, "tronco")); }
      if (P.y < 0) put("el suelo", -P.y); for (const t of T) put("la mesa", inFlat(t, P)); }
    for (const k in worst) out.push([name(f.root), String(o.userData.propName), k, Math.round(worst[k] * 1000) / 1000]); }
  for (const g of scene.children) if (g.visible) for (const o of dropsOf(g)) { if (!o.visible || o.scale.x < 0.5) continue; o.getWorldPosition(P); for (const f of F) { const d = Math.max(fleshOut(f, P, 0, D, "cabeza"), fleshOut(f, P, 0, D, "tronco")); if (d > least) out.push([name(f.root), "lo que cae", "su cuerpo", Math.round(d * 1000) / 1000]); } }
  return out;
}

// ------------------------------------------------------------------ lo que cae
/** LO QUE CAE DEL CIELO CHOCA (29-12-2026: los billetes le salían por la visera, una galleta se quedaba dentro de la cabeza del caballo y las migas cruzaban el sofá). Cada cosa marcada con `userData.drop` (Pieces18.falling) baja por
 *  su línea; aquí, ya con todos en su sitio, lo que toca a alguien resbala por encima de él y cae recto desde donde más sobresale, y lo que llega a una mesa, a un sofá o al suelo se queda tumbado encima. */
type Drop = { r: number; h: number; top: number; thin?: boolean; /** por dónde cae sin el vaivén (medidas de su grupo) */ x?: number; z?: number };
type Lump = { m: THREE.Mesh; c: THREE.Vector3; h: THREE.Vector3 };
const DROPS = new WeakMap<O, O[]>(), LUMPS = new WeakMap<O, Lump[]>(), Q = V(), N = V(), IM = new THREE.Matrix4(), FLAT = new THREE.Quaternion(), YAW = new THREE.Quaternion(), UP = V(0, 1, 0);
const sm = (u: number) => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); };
const dropsOf = (o: O): O[] => { let L = DROPS.get(o); if (!L) { L = []; o.traverse((q) => { if (q.userData.drop) L!.push(q); }); DROPS.set(o, L); } return L; };
/** Los bultos de un animal o de cualquier pieza sin caras planas, como huevos: por ahí se resbala. */
function lumpsOf(o: O): Lump[] {
  const had = LUMPS.get(o); if (had) return had; const out: Lump[] = []; const walk = (q: O) => { const u = q.userData; if (u.celActor || u.rig || u.propName || u.noInk || u.merged || u.drop || u.plane) return; const m = q as THREE.Mesh, g = m.geometry;
    if (m.isMesh && !(m as THREE.InstancedMesh).isInstancedMesh && g?.attributes?.position && !Array.isArray(m.material) && m.material.side !== THREE.BackSide && !(m.material.transparent && m.material.opacity < 0.9) && !/Box|Plane|Shape|Torus/.test(g.type)) { if (!g.boundingBox) g.computeBoundingBox(); const h = g.boundingBox!.getSize(V()).multiplyScalar(0.5); if (Math.min(h.x, h.y, h.z) > 0.05 && Math.max(h.x, h.y, h.z) < 1.6) out.push({ m, c: g.boundingBox!.getCenter(V()), h }); } q.children.forEach(walk); };
  walk(o); LUMPS.set(o, out); return out;
}
/** Saca `p` de un bulto; devuelve si lo ha movido. */
function offLump(l: Lump, p: THREE.Vector3, r: number): boolean { Q.copy(p).applyMatrix4(IM.copy(l.m.matrixWorld).invert()).sub(l.c); const u = Math.hypot(Q.x / l.h.x, Q.y / l.h.y, Q.z / l.h.z); if (u >= 1.25 || u < 1e-3) return false; N.set(Q.x / l.h.x ** 2, Q.y / l.h.y ** 2, Q.z / l.h.z ** 2).normalize().transformDirection(l.m.matrixWorld); Q.divideScalar(u).add(l.c).applyMatrix4(l.m.matrixWorld).addScaledVector(N, r); const d = Q.sub(p).dot(N); if (d <= 0.001) return false; p.addScaledVector(N, d); return true; }
const reachOf = (F: Flesh[], p: THREE.Vector3) => F.filter((f) => Math.hypot(f.W.elements[12] - p.x, f.W.elements[14] - p.z) < 0.75 * f.k);
function rain(scene: O, F: Flesh[]) {
  const groups = scene.children.filter((o) => o.visible && dropsOf(o).length); if (!groups.length) return; const T = flats(scene, true), lumps = scene.children.flatMap((o) => (o.visible && !groups.includes(o) ? lumpsOf(o) : [])).filter((l) => { for (let q: O | null = l.m; q; q = q.parent) if (!q.visible) return false; return true; }), near = new Map<Lump, [THREE.Vector3, number]>(), S = new THREE.Sphere();
  for (const l of lumps) { if (!l.m.geometry.boundingSphere) l.m.geometry.computeBoundingSphere(); l.m.updateWorldMatrix(true, false); S.copy(l.m.geometry.boundingSphere!).applyMatrix4(l.m.matrixWorld); if (S.radius < 1.7 && S.center.y > 0.2) near.set(l, [S.center.clone(), S.radius]); }
  const out = (p: THREE.Vector3, r: number, who: Flesh[], L: Lump[]) => { for (let k = 0; k < 4; k++) { let any = false; for (const l of L) any = offLump(l, p, r) || any; for (const f of who) { const d = fleshOut(f, p, r, D); if (d > 0.002) { p.addScaledVector(D, d); any = true; } } if (!any) break; } };
  for (const g of groups) { const base = g.getWorldPosition(V()).y; g.updateWorldMatrix(true, false); for (const [i, o] of dropsOf(g).entries()) { if (!o.visible || o.scale.x < 0.01) continue; const d = o.userData.drop as Drop, p0 = o.getWorldPosition(V()), who = reachOf(F, p0), L = [...near].filter(([, [c, r]]) => Math.hypot(c.x - p0.x, c.z - p0.z) < r + d.r).map(([l]) => l);
      // baja desde arriba por fuera de quien se encuentre, siempre por el mismo lado: mirado solo a su altura, el que caía justo en mitad de alguien salía un fotograma por la izquierda y otro por la derecha
      const l0 = V(d.x ?? o.position.x, o.position.y, d.z ?? o.position.z).applyMatrix4(g.matrixWorld), p = p0.clone(); if (who.length || L.length) { let x = l0.x, z = l0.z; for (let y = Math.min(base + d.top, 2.4); y > p0.y; y -= 0.08) { P.set(x, y, z); out(P, d.r * 0.6, who, L); x = P.x; z = P.z; } p.set(x + p0.x - l0.x, p0.y, z + p0.z - l0.z); out(p, d.r * 0.6, who, L); } let floor = Math.min(0, base) + d.h; for (const t of T) { Q.copy(p).applyMatrix4(t.F); if (inside(Q, t) > 0 && t.at.y < base + d.top - 0.2 && t.at.y + d.h > floor) floor = t.at.y + d.h; }
      floor += (i % 5) * Math.min(0.03, 1.1 * d.h); const w = sm((floor + 0.16 - p.y) / 0.16); if (p.y < floor) p.y = floor; o.position.copy(o.parent!.worldToLocal(p)); if (w > 0 && d.thin) { YAW.setFromAxisAngle(UP, i * 1.7); FLAT.copy(o.parent!.getWorldQuaternion(new THREE.Quaternion()).invert()).multiply(YAW); o.quaternion.slerp(FLAT, w); } } }
}

// ------------------------------------------------------------------ lo que llevan
const SLIDES = new Set(["ladder_hand"]), PLANT = new Set(["cane"]), NEXT = V(), SUM = V(), BY = V(), GRIP = 0.012;
/** LO QUE LLEVA EN LA MANO (29-12-2026: la caña le cruzaba la cabeza al de al lado, la bandeja se le metía en la barriga, el muslo de pavo en la mesa y el bastón medio metro en el suelo). Se miran sus puntos contra su dueño, los que
 *  tiene cerca, la mesa y el suelo, y la mano se corre lo justo, con la cosa igual de derecha. */
function carried(scene: O, F: Flesh[]) {
  let T: ReturnType<typeof flats> | null = null; for (const f of F) for (const o of heldBy(f.root)) { const u = o.userData, k = String(u.propName); const face = atFace(o); if (OWN_WAY.has(k) || u.fed || u.behind || ((u.floorK as number | undefined) ?? 0) > 0 || ((u.spill as number | undefined) ?? -1) >= 0 || ((u.jolt as number | undefined) ?? 0) > 0.3) continue;
    const feet = Math.min(0, f.root.getWorldPosition(NEXT).y), all = () => { o.updateWorldMatrix(true, true); return pointsOf(o).map((l) => l.clone().applyMatrix4(o.matrixWorld)); }; let pts = all(); if (!pts.length) continue;
    if (SLIDES.has(k)) { const low = Math.min(...pts.map((p) => p.y)); if (low < feet) { const w = o.getWorldPosition(V()); o.position.copy(o.parent!.worldToLocal(w.setY(w.y + feet - low))); pts = all(); } }   // una escalera de mano se apoya en el suelo y sube por la mano, no la mano con ella
    const near = F.filter((g) => g === f || pts.some((p) => Math.hypot(p.x - g.W.elements[12], p.z - g.W.elements[14]) < 0.6 * g.k)), at = o.getWorldPosition(V()); T ??= flats(scene); const high = (tallOf(f.root) ?? NEXT.setFromMatrixPosition(f.W).y + 0.45 * f.k) - 0.15 * f.k, tops = ledgesFor(T, f.root.getWorldPosition(V()), Math.min(0, feet) + 0.2, high); BY.set(0, 0, 0); if (PLANT.has(k) && !f.root.userData.walks) BY.y = Math.max(-0.3, Math.min(0.3, feet + 0.012 - Math.min(...pts.map((p) => p.y))));   // el bastón se apoya: la mano baja o sube hasta que la contera toca el suelo
    let deep = 0; for (const p of pts) for (const g of near) { if (g === f && face) continue; P.copy(p).add(BY); deep = Math.max(deep, fleshOut(g, P, 0, D, "cabeza", g !== f), fleshOut(g, P, 0, D, "tronco", g !== f)); } const go = (f.root.userData.hands as HandsFrom | undefined)?.e ?? 0, slack = deep * Math.max(sm((deep - 0.14) / 0.12), 1 - Math.abs(2 * go - 1));   // lo que cruza a alguien de parte a parte (recogiendo una caja del suelo, por delante del cuerpo) no tiene un lado por el que salir, y a mitad de un cambio de gesto va de paso: se deja como iba, o saltaba de un lado a otro
    for (let i = 0; i < 6; i++) { let worst = 0; SUM.set(0, 0, 0); const add = (d: number) => { if (d <= GRIP) return; const e = d - GRIP; SUM.addScaledVector(D, e ** 3); if (e > worst) worst = e; };
      for (const p of pts) { P.copy(p).add(BY); for (const g of near) { if (g === f && face) continue; add(fleshOut(g, P, 0, D, "cabeza", g !== f) - slack); add(fleshOut(g, P, 0, D, "tronco", g !== f) - slack); } if (!u.using && P.y < feet) { D.set(0, 1, 0); add(feet - P.y + GRIP); } for (const t of tops) { const d = offLedge(t, P, D); if (d > 0.004) add(d + GRIP); } }
      if (worst < 0.004) break; BY.addScaledVector(SUM.normalize(), worst); }
    const l = BY.length(); if (l < 0.004) continue; if (l > 0.5) BY.multiplyScalar(0.5 / l); shiftHeld(f.root, o, BY, !!u.both || f.root.userData.joined === o); }
}
/** Lo último antes de dibujar, después de los brazos (Clear.lastArms). */
export function lastThings(scene: O) { const F = fleshOf(scene); carried(scene, F); rain(scene, F); }
