/** ENSAYO SIN DIBUJAR (C-75 y C-76, 26-12-2026). El vídeo entero pasa por la página tal cual, pero en vez de dibujar cada fotograma se MIDE: dónde está la cámara, hacia dónde mira y con qué
 *  objetivo, dónde cae cada cara en la pantalla y si alguna parte del cuerpo de alguien está metida en un mueble. Dibujar un vídeo son 20 minutos de máquina; ensayarlo, uno. Con eso los fallos de
 *  cámara y de «atraviesa la silla» salen antes de gastar el render, con su segundo y su sitio. Se enciende con REMOTION_ENSAYO=1 (tools/ensayo.mjs) y lo lee engine/ensayo.py; en un render normal no hace nada. */
import * as THREE from "three";
import { flicker, floating, inHead, pokes, unheld } from "./EnsayoAir";
import { flatSign, headOf, HOW } from "./Framing";
import { SQUASHED } from "./Hd";
import { howSeen, namedPieces, type Body, type Piece } from "./Named";
import { between, FACE_PTS, solids, topOf } from "./Sight"; import { armsIn } from "./Clear"; import { thingsIn } from "./Things"; import { sunkIn } from "./SitFit"; import { waists } from "./Footing";

import { ENSAYO_MANO } from "./EnsayoOn";
export { ENSAYO } from "./EnsayoOn";
export type Actor = { n: string; root: THREE.Object3D; pose: string; head: { u: number; v: number; r: number } | null };
/** Cada cuántos fotogramas se miran los cuerpos contra los muebles (la cámara, en todos). */
export const BODY_EVERY = 6;
/** …y cada cuántos, los brazos de cada uno contra su propio cuerpo. */
export const ARMS_EVERY = 3;
/** y a los sentados, dos veces por segundo */
export const SEAT_EVERY = 15;
const DEEP = 0.045;   // metros: el CENTRO de esa parte del cuerpo está dentro del mueble y no es un roce
const Q = new THREE.Vector3(), S = new THREE.Vector3(), I = new THREE.Matrix4();

type Part = { m: THREE.Mesh; at: THREE.Vector3[]; r: number; name: string };
const PARTS = new WeakMap<THREE.Object3D, Part[]>();
const under = (o: THREE.Object3D, test: (q: THREE.Object3D) => boolean) => { for (let q: THREE.Object3D | null = o; q; q = q.parent) if (test(q)) return true; return false; };
/** Los puntos de dentro del cuerpo: el centro de cada pieza y, en las largas, dos más a lo largo. Ni lo que lleva en la mano, ni la cara pintada, ni los dedos. */
function partsOf(root: THREE.Object3D): Part[] {
  const had = PARTS.get(root); if (had) return had; const out: Part[] = [];
  root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || under(o, (q) => !!(q.userData.propName || q.userData.addon || q.userData.handRig || q.userData.noInk))) return; const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox();
    const b = g.boundingBox!; if (b.isEmpty()) return; const s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), big = Math.max(s.x, s.y, s.z), small = Math.min(s.x, s.y, s.z); if (big < 0.09 || small < 0.03) return;
    const at = [c]; if (big > 1.8 * small) { const ax = s.x === big ? "x" : s.y === big ? "y" : "z"; for (const k of [-0.32, 0.32]) { const p = c.clone(); p[ax] += k * big; at.push(p); } }
    out.push({ m, at, r: small / 2, name: under(o, (q) => !!q.userData.head) ? "cabeza" : under(o, (q) => q.userData.armSide !== undefined) ? "brazo" : "cuerpo" }); });
  PARTS.set(root, out); return out;
}

/** ¿Cuántos metros por dentro de la pieza está este punto? 0 = fuera. Las formas sencillas, con su fórmula; lo demás, contando caras en tres direcciones. */
export function depthIn(m: THREE.Mesh, p: THREE.Vector3): number {
  const g = m.geometry as THREE.BufferGeometry & { parameters?: Record<string, number | boolean> }; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox!; Q.copy(p).applyMatrix4(I.copy(m.matrixWorld).invert());
  if (!b.containsPoint(Q)) return 0; S.setFromMatrixScale(m.matrixWorld); const sx = Math.abs(S.x), sy = Math.abs(S.y), sz = Math.abs(S.z), P = g.parameters ?? {}, c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()), x = Q.x - c.x, y = Q.y - c.y, z = Q.z - c.z;
  const box = Math.min((s.x / 2 - Math.abs(x)) * sx, (s.y / 2 - Math.abs(y)) * sy, (s.z / 2 - Math.abs(z)) * sz), near = (a: number, q: number) => Math.abs(a - q) < 0.02 * Math.max(a, q, 0.01);
  if (/Box/.test(g.type)) return box;
  if (g.type === "SphereGeometry" && near(s.x, 2 * Number(P.radius)) && near(s.y, 2 * Number(P.radius)) && near(s.z, 2 * Number(P.radius))) return Math.max(0, (Number(P.radius) - Math.hypot(x, y, z)) * Math.min(sx, sy, sz));
  if ((g.type === "CylinderGeometry" || g.type === "ConeGeometry") && !P.openEnded && near(s.y, Number(P.height)) && near(s.x, 2 * Math.max(Number(P.radiusTop ?? 0), Number(P.radiusBottom ?? P.radius ?? 0)))) {
    const u = y / s.y + 0.5, r = Number(P.radiusBottom ?? P.radius ?? 0) * (1 - u) + Number(P.radiusTop ?? 0) * u; return Math.max(0, Math.min((r - Math.hypot(x, z)) * Math.min(sx, sz), (s.y / 2 - Math.abs(y)) * sy)); }
  const pos = g.attributes.position, idx = g.index, n = (idx ? idx.count : pos.count) / 3; if (n > 6000) return 0; let votes = 0; const A = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], ray = new THREE.Ray(), hit = new THREE.Vector3();
  for (const d of [new THREE.Vector3(0.93, 0.31, 0.17), new THREE.Vector3(-0.21, 0.94, 0.27), new THREE.Vector3(0.13, -0.29, 0.95)]) { ray.set(Q, d.normalize()); let k = 0;
    for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) A[j].fromBufferAttribute(pos, idx ? idx.getX(i * 3 + j) : i * 3 + j); if (ray.intersectTriangle(A[0], A[1], A[2], false, hit)) k++; } votes += k % 2; }
  return votes >= 2 ? box : 0;
}

/** Lo del sitio que cuenta como mueble: ni gente, ni animales, ni efectos, ni cristal, ni suelo, ni lo que no se ve. */
const NOT = new Set(["person", "seated", "crowd", "animal", "mascot"]);
/** Piezas de los planos puestos a mano que no son un mueble: agua, palabras, cosas que se llevan o que atraviesan a propósito. */
export const SOFT = new Set(["plano", "actor", "wave_words", "flood_water", "card_shield", "arm_in", "hook_line", "falling", "idea_bulb", "brain_cap", "tray_in"]);
/** `hand`: en los planos puestos a mano, los muebles son piezas marcadas `air` (28-12-2026: nadie miraba si quien se sienta en el sillón reclinable tiene las piernas dentro). */
export function furniture(scene: THREE.Object3D, skip: THREE.Object3D[], hand = false): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  const walk = (o: THREE.Object3D) => { if (!o.visible || skip.includes(o) || NOT.has(String(o.userData.kind)) || o.userData.air && !(hand && (o.parent !== scene || o.userData.pieza && !SOFT.has(String(o.userData.pieza)))) || o.userData.noInk || o.userData.celActor || o.userData.glass || o.userData.fx) return;
    const m = o as THREE.Mesh; if (m.isMesh && !(m as THREE.InstancedMesh).isInstancedMesh && !o.userData.merged && m.geometry?.attributes?.position && !Array.isArray(m.material)) { const q = m.material as THREE.Material; if (!(q.transparent && q.opacity < 0.9) && q.side !== THREE.BackSide && q.visible) out.push(m); } o.children.forEach(walk); };
  walk(scene); return out;
}
const label = (m: THREE.Object3D) => { let kind = "", name = ""; for (let q: THREE.Object3D | null = m; q; q = q.parent) if (q.userData.pieza && q.userData.air) return String(q.userData.pieza); for (let q: THREE.Object3D | null = m; q; q = q.parent) { if (!kind && q.userData.kind) kind = String(q.userData.kind); if (!name && (q.userData.propName || q.name)) name = String(q.userData.propName || q.name); } return kind || name || m.name || (m as THREE.Mesh).geometry.type.replace("Geometry", ""); };

const n3 = (v: number) => Math.round(v * 1e4) / 1e4;
/** Lo que hay a la vista en cada momento: si algo del sitio sale o entra de golpe a mitad de un plano, se apunta. */
let LAST = { f: -9, id: "", on: new Map<number, string>() };
function pops(f: number, id: string, scene: THREE.Object3D, cast: Actor[], c: THREE.PerspectiveCamera): string[] {
  const on = new Map<number, string>(), P = new THREE.Vector3(), B = new THREE.Box3();
  for (const o of scene.children) { const kind = o.userData.kind ? String(o.userData.kind) : cast.some((a) => a.root === o) ? "reparto" : ""; if (!kind || !o.visible || o.userData.air && kind !== "person" && kind !== "mascot") continue; on.set(o.id, kind); }
  const out: string[] = []; if (LAST.f === f - 1 && LAST.id === id) { const seen = (i: number, sign: string, kind: string) => { const o = scene.children.find((q) => q.id === i); if (!o) return; const v = o.visible; o.visible = true; B.setFromObject(o); o.visible = v; if (B.isEmpty()) return; B.getCenter(P); const w = P.clone().project(c); if (w.z < 1 && Math.abs(w.x) < 1.15 && Math.abs(w.y) < 1.1) out.push(`${sign}${kind}@${P.x.toFixed(1)},${P.y.toFixed(1)},${P.z.toFixed(1)}`); };
    on.forEach((k, i) => { if (!LAST.on.has(i)) seen(i, "+", k); }); LAST.on.forEach((k, i) => { if (!on.has(i)) seen(i, "-", k); }); }
  LAST = { f, id, on }; return out;
}
/** LO QUE DICE LA FRASE, ¿SE VE? (26-12-2026: «you pass a cow» y la vaca, cortada por el borde detrás de él). Cuánto se ve (0–1) de cada pieza del sitio que nombra la frase, con la cámara de ese
 *  fotograma y con cada cosa donde está de verdad en ese momento. `undefined` si la frase no nombra nada del sitio. */
export function namedSeen(scene: THREE.Object3D, c: THREE.PerspectiveCamera, text: string, cast: THREE.Object3D[], top = 0.97): [string, number, string][] | undefined {
  const list = scene.userData.piezas as Piece[] | undefined, hit = (list?.length && text ? namedPieces(list, text) : []).filter((p) => !p.obj?.userData.decor && p.box.max.x - p.box.min.x < 5); if (!list || !hit.length) return undefined; c.updateMatrixWorld();
  const now = new Map<Piece, Piece | null>(), P = new THREE.Vector3(), fresh = (p: Piece): Piece | null => { if (!p.obj) return p; if (now.has(p)) return now.get(p)!; let on = true; for (let q: THREE.Object3D | null = p.obj; q; q = q.parent) if (!q.visible) on = false; const box = on ? new THREE.Box3().setFromObject(p.obj) : null, r = box && !box.isEmpty() ? { ...p, box, face: p.face ? p.face.clone().add(box.getCenter(new THREE.Vector3())).sub(p.box.getCenter(P)) : undefined } : null; now.set(p, r); return r; };
  const me = cast.map((o): Body | null => { const b = new THREE.Box3().setFromObject(o); if (b.isEmpty()) return null; const m = b.getCenter(new THREE.Vector3()), v = (y: number) => P.set(m.x, y, m.z).project(c).y, u = P.copy(m).project(c).x, side = P.set(m.x + 0.32, m.y, m.z).project(c).x; return { u, half: Math.abs(side - u), top: v(b.max.y), low: v(b.min.y), z: m.z }; }).filter((q): q is Body => !!q), all = list.map(fresh).filter((q): q is Piece => !!q);
  return hit.map((p) => { const q = fresh(p); return [p.kind, q ? Math.round(howSeen(q, c, me, all, 1, top) * 100) / 100 : 0, String(p.obj?.userData.kind ?? "")] as [string, number, string]; });
}
/** LETREROS CORTADOS (27-12-2026: «SURPRISE!» salía «URPRIS» y el letrero del autobús perdía la H y la interrogación al acercarse la cámara). De cada texto a la vista (`userData.ancho`: [texto, metros que
 *  ocupa]), qué parte cae fuera por los lados. Los que están casi fuera del todo no cuentan: son fondo. */
export function cutTexts(scene: THREE.Object3D, c: THREE.PerspectiveCamera): [string, number][] | undefined {
  const out: [string, number][] = [], P = new THREE.Vector3(), R = new THREE.Vector3(), walk = (o: THREE.Object3D) => { if (!o.visible || o.userData.fondo /* el rótulo de una tienda de detrás puede asomar cortado */) return; const a = o.userData.ancho as [string, number] | undefined; if (a && a[0] && a[1] > 0) { const S = R.setFromMatrixColumn(o.matrixWorld, 0).clone().multiplyScalar(a[1] / 2), m = P.setFromMatrixPosition(o.matrixWorld).clone(), u = [m.clone().sub(S).project(c), m.clone().add(S).project(c)], v = m.clone().project(c); if (v.z < 1 && Math.abs(v.y) < 0.97 && Math.abs(v.x) < 1) { const x0 = Math.min(u[0].x, u[1].x), x1 = Math.max(u[0].x, u[1].x), cut = (Math.max(0, x1 - 0.98) + Math.max(0, -0.98 - x0)) / Math.max(1e-6, x1 - x0); if (cut > 0.015 && x1 - x0 > 0.2) out.push([a[0], Math.round(cut * 100) / 100]); } } o.children.forEach(walk); };
  walk(scene); return out.length ? out : undefined;
}
/** DÓNDE CAE CADA UNO EN EL CUADRO (28-12-2026, los doce del 28 vistos a tira: cabezas a media altura y el tercio de arriba, pared vacía). En los planos con la cámara a mano, de cada actor: [quién, izquierda, derecha, lo más
 *  alto de la cabeza, lo más bajo], en tanto por uno del cuadro (0,0 = arriba a la izquierda). Con eso se sabe si el plano se puede cerrar sin cortar a nadie. */
export function framed(scene: THREE.Object3D, c: THREE.PerspectiveCamera): [string, number, number, number, number][] | undefined {
  const out: [string, number, number, number, number][] = [], B = new THREE.Box3(), P = new THREE.Vector3(), walk = (o: THREE.Object3D) => { if (!o.visible) return; if (!o.userData.celActor) { o.children.forEach(walk); return; }
    let head: THREE.Object3D | null = null; o.traverse((q) => { if (!head && q.userData.head) head = q; }); B.setFromObject(o); if (B.isEmpty()) return; let x0 = 9, x1 = -9, y0 = 9, y1 = -9, near = false; for (let i = 0; i < 8; i++) { P.set(i & 1 ? B.max.x : B.min.x, i & 2 ? B.max.y : B.min.y, i & 4 ? B.max.z : B.min.z).project(c); if (P.z < 1) near = true; x0 = Math.min(x0, P.x); x1 = Math.max(x1, P.x); y0 = Math.min(y0, -P.y); y1 = Math.max(y1, -P.y); }
    if (head) { B.setFromObject(head); let h0 = 9, a0 = 9, a1 = -9; for (let i = 0; i < 8; i++) { P.set(i & 1 ? B.max.x : B.min.x, i & 2 ? B.max.y : B.min.y, i & 4 ? B.max.z : B.min.z).project(c); h0 = Math.min(h0, -P.y); a0 = Math.min(a0, P.x); a1 = Math.max(a1, P.x); } y0 = h0; x0 = Math.min(a0, x0 * 0.7 + a0 * 0.3); x1 = Math.max(a1, x1 * 0.7 + a1 * 0.3); }
    if (near) out.push([String(o.userData.who ?? ""), ...[x0, x1, y0, y1].map((v) => n3((v + 1) / 2))] as [string, number, number, number, number]); };
  walk(scene); return out.length ? out : undefined;
}
/** ¿LE TAPA ALGO LA CARA? (27-12-2026, «Called in sick»: el rótulo del informativo, delante de la boca de los dos durante tres segundos.) De cada persona a la vista se miran seis puntos de la cara
 *  (los ojos, la nariz y la boca) desde la cámara: si entre medias hay algo, se apunta qué es. Lo suyo (la mano, lo que lleva) va aparte: taparse la boca es un gesto. [quién, tamaño de la cara en px,
 *  ojos tapados (0–1), boca tapada (0–1), con qué, ¿es suyo?, ¿es un letrero suelto?] */
export type Veil = [string, number, number, number, string, boolean, boolean];
const named4 = (o: THREE.Object3D) => { let out = ""; for (let q: THREE.Object3D | null = o; q; q = q.parent) { const n = String(q.userData.propName ?? q.userData.pieza ?? q.userData.kind ?? q.name ?? ""), a = q.userData.ancho as [string, number] | undefined; if (a?.[0] && !out) out = `«${a[0]}»`; if (n && n !== "undefined") { out = out ? `${out} ${n}` : n; if (q.userData.kind || q.userData.pieza) break; } } return out || (o as THREE.Mesh).geometry?.type || "?"; };
export function veiled(scene: THREE.Object3D, c: THREE.PerspectiveCamera, who: { n: string; root: THREE.Object3D }[]): Veil[] | undefined {
  const all = solids(scene), out: Veil[] = [], P = new THREE.Vector3(), R = new THREE.Vector3(1, 0, 0).applyQuaternion(c.quaternion), F = new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion);
  for (const a of who) { const h = headOf(a.root); if (!h || under(h, (o) => !o.visible)) continue; const s = h.getWorldScale(S.clone()).x, m = h.localToWorld(new THREE.Vector3(0, 0.26, 0)), v = m.clone().project(c), px = Math.abs(m.clone().addScaledVector(R, 0.47 * s).project(c).x - v.x) * 540;
    if (v.z > 1 || Math.abs(v.x) > 0.95 || Math.abs(v.y) > 0.92 || px < 45) continue; const f = new THREE.Vector3(0, 0, 1).transformDirection(h.matrixWorld); if (f.dot(F) > 0.1) continue;   // de espaldas
    let eyes = 0, mouth = 0, own = 0, sign = false; const names = new Map<string, number>();
    FACE_PTS.forEach((l, i) => { if (i === 2) return; const hit = between(c, P.set(l[0], l[1], l[2]).applyMatrix4(h.matrixWorld), all, (o) => under(o, (q) => q === h), 0.03 * s); if (!hit) return; const mine = under(hit, (o) => o === a.root), w = named4(hit); own += mine ? 1 : -1; if (i < 2) eyes++; else mouth++; if (!mine && flatSign(topOf(hit, scene))) sign = true; names.set(w, (names.get(w) ?? 0) + 1); });
    const e = eyes / 2, b = mouth / 3; if (e < 0.5 && b < 0.3) continue; out.push([a.n, Math.round(px), Math.round(e * 100) / 100, Math.round(b * 100) / 100, [...names].sort((x, y) => y[1] - x[1])[0]?.[0] ?? "?", own > 0, sign]); }
  return out.length ? out : undefined;
}
/** Todos los que salen en el sitio y tienen cara (los actores de los planos puestos a mano, los sentados, la gente). */
export const folkOf = (s: THREE.Object3D, but: { root: THREE.Object3D }[]) => s.children.flatMap((o) => (o.visible && !/^(crowd_sea|run_crowd)$/.test(String(o.userData.pieza)) /* el gentío de detrás no es uno: lo corta el borde y está bien */ && !but.some((q) => q.root === o) && headOf(o) ? [{ n: String(o.userData.quien ?? o.userData.who ?? o.userData.kind ?? "?"), root: o }] : []));
/** BRAZOS METIDOS EN SU DUEÑO (28-12-2026): de todos los que salen, [quién, gesto, brazo, en qué parte, qué parte del brazo, metros]. */
export function armsOf(scene: THREE.Object3D, cast: Actor[]): [string, string, string, string, string, number][] | undefined {
  const out: [string, string, string, string, string, number][] = [], walk = (o: THREE.Object3D) => { if (!o.visible) return; if (o.userData.rig && o.userData.arms) { const a = cast.find((q) => q.root === o), n = a?.n ?? String(o.userData.quien ?? o.userData.who ?? o.userData.kind ?? "?"); for (const q of armsIn(o)) out.push([n, a?.pose ?? String(o.userData.pose ?? ""), q.side, q.en, q.que, q.m]); return; } o.children.forEach(walk); };
  walk(scene); return out.length ? out : undefined;
}
/** CUERPOS METIDOS EN COSAS DEL SITIO: de cada uno, [quién, gesto, parte del cuerpo, en qué pieza, metros, forma, dónde]. `hand`: los planos puestos a mano. */
export function bodiesIn(scene: THREE.Object3D, cast: Actor[], hand = false): unknown[] {
  const hits: unknown[] = [], W = furniture(scene, cast.map((a) => a.root), hand), sph = new THREE.Sphere(), p = new THREE.Vector3(), all = new THREE.Box3();
  for (const a of cast) { all.setFromObject(a.root); if (all.isEmpty()) continue; const near = W.filter((m) => { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); sph.copy(m.geometry.boundingSphere!).applyMatrix4(m.matrixWorld); return all.intersectsSphere(sph); }); if (!near.length) continue; const worst = new Map<string, [number, string, number[]]>();
    for (const q of partsOf(a.root)) { if (!under(q.m, (o) => o === a.root) || under(q.m, (o) => !o.visible)) continue; for (const l of q.at) { p.copy(l).applyMatrix4(q.m.matrixWorld); if (p.y < 0.12) continue; for (const m of near) { const d = depthIn(m, p); if (d < DEEP) continue; const k = `${q.name}|${label(m)}`, had = worst.get(k); if (!had || d > had[0]) worst.set(k, [d, m.geometry.type.replace("Geometry", ""), p.toArray().map(n3)]); } } }
    worst.forEach((v, k) => hits.push([a.n, a.pose, ...k.split("|"), n3(v[0]), v[1], v[2]])); }
  return hits;
}
/** LO QUE LLEVAN O LES CAE, metido en alguien, en la mesa o en el suelo (29-12-2026): [quién, qué, en qué, metros]. */
const heldIn = (scene: THREE.Object3D) => { const L = thingsIn(scene, 0.03); return L.length ? L : undefined; };
/** Un renglón por fotograma. `f`: fotograma del vídeo. */
let ENTRY = { id: "", f0: 0 };   // en qué plano va y cuándo entró
export function ensayar(f: number, id: string, scene: THREE.Object3D, c: THREE.PerspectiveCamera, cast: Actor[], extra: Record<string, unknown>) {
  if (ENTRY.id !== id) ENTRY = { id, f0: f };
  scene.updateMatrixWorld(); c.updateMatrixWorld(); const hits = f % BODY_EVERY === 0 && cast.length ? bodiesIn(scene, cast, ENSAYO_MANO && cast.some((a) => a.n.includes("#"))) : [];
  console.log("[ensayo]" + JSON.stringify({ f, id, p: c.position.toArray().map(n3), q: c.quaternion.toArray().map(n3), v: n3(c.fov), e: [0, 5, 8, 9].map((i) => n3(c.projectionMatrix.elements[i])), who: cast.map((a) => [a.n, a.pose, a.head ? [n3(a.head.u), n3(a.head.v), n3(a.head.r)] : null]), hits, pop: pops(f, id, scene, cast, c), txt: f % BODY_EVERY ? undefined : cutTexts(scene, c), box: f % BODY_EVERY ? undefined : framed(scene, c), arms: f % ARMS_EVERY ? undefined : armsOf(scene, cast), cosas: f % ARMS_EVERY ? undefined : heldIn(scene), hundidos: f % SEAT_EVERY ? undefined : ((L) => (L.length ? L : undefined))(sunkIn(scene)), cortados: f % SEAT_EVERY ? undefined : ((L) => (L.length ? L : undefined))(waists(scene, c)), /* quien va dentro de algo que llega después que él: medio segundo de busto flotando en la calle (la madre y su furgoneta, 2-1-2027) */ antes: f - ENTRY.f0 === 5 ? ((L) => (L.length ? L : undefined))(waists(scene, c)) : undefined, how: HOW.splice(0), apl: SQUASHED.size ? [...SQUASHED] : undefined, ...extra })); SQUASHED.clear();
}
/** Lo que flota, lo que no llega a la mano y lo que parpadea (EnsayoAir.ts). El parpadeo, una vez por plano y con la cámara ya puesta. */
const AIR_EVERY = 12;   // cada cuántos fotogramas (= engine/ensayo.AIR_EVERY)
const QUICK_EVERY = 4;   // lo que dura un suspiro: una puerta que se abre, una mano que se cuela por el marco (2-1-2027)
let FLICK = { id: "", f0: 0, done: false };
export function airOf(f: number, id: string, scene: THREE.Object3D, c: THREE.PerspectiveCamera, cast: { n: string; pose: string; root: THREE.Object3D }[], folk: { n: string; root: THREE.Object3D }[]) {
  if (FLICK.id !== id) FLICK = { id, f0: f, done: false }; const look = !FLICK.done && f - FLICK.f0 >= 8, on = f % AIR_EVERY === 0, quick = f % QUICK_EVERY === 0; if (!look && !on && !quick) return {}; scene.updateMatrixWorld(); c.updateMatrixWorld(); if (look) FLICK.done = true;
  const all = [...cast, ...folk], roots = all.map((q) => q.root); return { air: on ? floating(scene, all, roots, c) : undefined, hold: on ? unheld(all) : undefined, poke: quick ? pokes(scene, all, roots, c) : undefined, cabeza: quick ? inHead(scene, all, roots, c) : undefined, flick: look ? flicker(scene, c, roots) : undefined };
}
