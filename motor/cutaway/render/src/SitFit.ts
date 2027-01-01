/** SENTADO DE VERDAD EN LOS PLANOS PUESTOS A MANO (28-12-2026, visto en los vídeos del 27 y del 28: en los 47 sitios con gente sentada, la cadera quedaba entre 14 y 47 cm por debajo del cojín; las piernas salían de dentro del sofá,
 *  las manos del cojín, y al subir el reposapiés los pies se quedaban debajo). En el carril normal la silla se ajusta a quien se sienta (Actions3D.fitSeat); aquí el mueble es una pieza del sitio y a la persona la coloca a ojo quien
 *  monta el plano, con la cámara ya puesta en su cara. Por eso manda ella:
 *   1. Al montar el sitio (`lowerSeats`), EL MUEBLE BAJA hasta su muslo: lo que hay por debajo del cojín se acorta y el respaldo y los brazos bajan enteros; si el cojín le pasa de la corva, el mueble se echa atrás.
 *   2. Una vez por plano (`seatThem`), lo que falte lo pone ella: unos centímetros, los pies buscando el suelo y, con reposapiés, en el suelo o en un asiento muy hondo, las piernas estiradas por encima.
 *  Todo se mira con rayos en la geometría de verdad y es igual en cualquier fotograma. Quien no lleva piernas (`"legs": false`), quien va en un coche y quien no tiene asiento debajo, como estaba. */
import * as THREE from "three";
import { how } from "./Framing";
import { SIT_DROP_G, legs } from "./Gestures";
import { SEATED, type BodyParts } from "./Body";
import { seatedK } from "./Moves";

/** `dy` arriba, `fwd` adelante (m) · `tilt` cuánto sube la rodilla para que el pie pise (rad) · `out` piernas estiradas (0–1), `back` lo que se echa atrás con ellas y `drop` cuánto caen hacia el apoyo (rad) · `rest`: el reposapiés, que se mueve. */
export type Sit = { dy: number; fwd: number; tilt: number; out: number; back: number; drop: number; rest?: () => number };
type LegG = { hip: THREE.Object3D; knee: THREE.Object3D };
const RAY = new THREE.Raycaster(), DOWN = new THREE.Vector3(0, -1, 0), SOLE = 0.07, MOST = 0.62, LOW = 0.17;
const ss = (x: number) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); }, clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const shown = (o: THREE.Object3D) => { for (let q: THREE.Object3D | null = o; q; q = q.parent) if (!q.visible) return false; return true; };
/** Cuánto queda el muslo por debajo de la articulación de la cadera (m), medido en la malla tal como está ahora. */
function thighUnder(l: LegG, c: THREE.Vector3, d: THREE.Vector3, s: number): number {
  const P = new THREE.Vector3(), H = l.hip.getWorldPosition(new THREE.Vector3()); let lo = 9;
  const walk = (o: THREE.Object3D) => { if (o === l.knee || !o.visible) return; const m = o as THREE.Mesh, a = m.isMesh ? (m.geometry?.attributes?.position as THREE.BufferAttribute | undefined) : undefined; if (a) for (let i = 0; i < a.count; i++) { P.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld).sub(H); const u = P.x * d.x + P.z * d.z; if (u > -0.05 * s && u < 0.2 * s && Math.abs(P.x * d.z - P.z * d.x) < 0.2 * s) lo = Math.min(lo, P.y); } o.children.forEach(walk); };
  walk(l.hip); const r = H.y + lo < c.y ? c.y - H.y - lo : 0.1 * s; return clamp(r, 0.05 * s, 0.17 * s);
}
/** SENTADO Y HACIENDO OTRA COSA (29-12-2026: papá daba el bocado de pie detrás de la mesa y se sentaba de golpe para llorar; la abuela saludaba de pie dentro del sofá). Gestos que se hacen igual de cintura para arriba. */
export const SEAT_ACTS = new Set(["eat", "drink", "hold_up", "point", "talk", "laugh", "clap", "wave", "thumbs_up", "shrug", "think", "phone", "write", "look", "give", "facepalm", "cover", "shiver", "plead", "nod", "shake_head", "cross_arms", "stare", "hands_up", "raise_hand", "use"]);
/** …y los que, si ya tiene las piernas metidas en el asiento, también: antes atravesaba el cojín (el astronauta con la radio, 31-12-2026). */
export const SEAT_IN = new Set([...SEAT_ACTS, "grab", "handshake", "cheer", "cry", "yawn", "salute", "read", "type", "scream", "kiss", "count", "cough", "sneeze", "listen", "pray", "gasp", "shush", "ears", "sing"]);
/** Los pasos de un actor con lo que se deduce: el gesto que va pegado a un «sentado», sin moverse de sitio, se hace sentado. `"seat": false` lo quita y `"seat": true` lo pone. */
export function seatedSteps<T extends { pose?: string; seat?: boolean; to?: unknown; y?: number }>(S: T[]): T[] {
  const near = (v?: T) => !!v && (v.pose === "sit" || v.seat === true); return S.map((v, i) => (v.seat === undefined && v.pose && SEAT_ACTS.has(v.pose) && !v.to && v.y === undefined && (near(S[i - 1]) || S[i + 1]?.pose === "sit") ? { ...v, seat: true } : v));
}
/** El gesto ya hecho, de cadera para abajo sentado: lo que giraba el cuerpo entero lo gira el tronco. */
export function seatBody(root: THREE.Object3D) {
  const q = root.userData.rig as BodyParts | undefined; if (!q) return; const b = q.body; q.torso.rotation.y += 0.75 * b.rotation.y; q.torso.rotation.x *= 0.8; b.rotation.set(0, 0, 0); b.position.x = b.position.z = 0; b.position.y = -SIT_DROP_G; legs(q, [-1.5, -0.1, 1.5], [-1.5, 0.1, 1.5]); q.L.hip.userData.sitHip = true; root.userData.seated = q; (root.userData.redrape as (() => void) | undefined)?.();
}
SEATED.body = seatBody;   // lo pone la mezcla de gestos (Body.blended): del bocado a quedarse sentado, los dos ya sentados
/** ¿Está sentado ahora? (0–1). `seat`, `was`: si este gesto y el anterior son de los que se hacen sentados. */
export const seatedHow = (pose: string, bt: number, from?: string, seat = false, was = false) => { const w = was || from === "sit"; return pose === "sit_down" || pose === "stand_up" ? seatedK(pose, bt) : seat || pose === "sit" ? (!from || w || from === "sit_down" ? 1 : ss(bt / 0.3)) : w ? 1 - ss(bt / 0.25) : 0; };
/** Lo del sitio que para un rayo: ni la gente, ni los halos, ni lo transparente. */
export function things(scene: THREE.Object3D): THREE.Object3D[] {
  const all: THREE.Object3D[] = [], walk = (o: THREE.Object3D) => { if (!o.visible || o.userData.celActor || o.userData.noInk || o.userData.lap /* la manta de las piernas no es el asiento (30-12-2026) */) return; const m = o as THREE.Mesh; if (m.isMesh && m.geometry?.attributes?.position) { const q = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.Material; if (q.visible && !(q.transparent && q.opacity < 0.5)) all.push(m); } o.children.forEach(walk); };
  walk(scene); return all;
}
/** La caja de lo que SE VE de `o`. `Box3.setFromObject` cuenta también lo apagado: con las rayas de velocidad y el polvo escondidos del sofá que vuela medía cinco metros y medio, no parecía un asiento y la abuela se quedaba hundida en él (29-12-2026). */
export function seenBox(o: THREE.Object3D, B = new THREE.Box3()): THREE.Box3 { B.makeEmpty(); const b = new THREE.Box3(), walk = (q: THREE.Object3D) => { if (!q.visible) return; const m = q as THREE.Mesh; if (m.isMesh && m.geometry?.attributes?.position) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); if (!m.geometry.boundingBox!.isEmpty()) B.union(b.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld)); } q.children.forEach(walk); }; o.updateWorldMatrix(true, true); walk(o); return B; }
/** Los que tienen piernas y salen en el sitio. */
const cast = (scene: THREE.Object3D) => { const L: THREE.Object3D[] = []; scene.traverse((o) => { if (o.userData.celActor && !o.userData.noLegs) L.push(o); }); return L; };
/** La cadera de `root` (ya sentado) y el asiento que tiene debajo. */
export function under(root: THREE.Object3D, all: THREE.Object3D[]) {
  const L = root.userData.legs as LegG[] | undefined; if (!L?.length || !L[0].hip.visible || !L[0].hip.parent) return null; root.updateWorldMatrix(true, true);
  const body = L[0].hip.parent, s = body.getWorldScale(new THREE.Vector3()).y, hx = Math.abs(L[0].hip.position.x) * s, c = body.localToWorld(new THREE.Vector3(0, L[0].hip.position.y, L[0].hip.position.z)), d = new THREE.Vector3(0, 0, 1).transformDirection(body.matrixWorld).setY(0);
  if (d.lengthSq() < 0.2) return null; d.normalize(); const side = new THREE.Vector3(d.z, 0, -d.x), P = new THREE.Vector3(), lt = -L[0].knee.position.y * s, thigh = { r: thighUnder(L[0], c, d, s) }, shin = { r: 0.09 * s, len: -((L[0].knee.userData.sole as [number, number] | undefined)?.[0] ?? -0.38) * s }, feet = root.getWorldPosition(new THREE.Vector3()).y;
  const down = (u: number, x: number, y0: number) => { P.copy(c).addScaledVector(d, u).addScaledVector(side, x).setY(y0); RAY.set(P, DOWN); RAY.near = 0; RAY.far = 9; return RAY.intersectObjects(all, false); }, top = (u: number, x: number, y0: number) => down(u, x, y0)[0]?.point.y ?? -9;
  // el asiento: la superficie más alta que hay debajo de toda la cadera (nueve puntos). Un cojín suelto, el mando de la barriga o el borde de la mesa solo pillan alguno
  const hits = [-0.1, -0.02, 0.06].flatMap((u) => [-hx, 0, hx].map((x) => down(u * s, x, c.y + 0.55 * s))), near = (y: number) => hits.map((H) => H.find((h) => Math.abs(h.point.y - y) < 0.045)).filter((h) => !!h);
  const ys = [...new Set(hits.flatMap((H) => H.map((h) => h.point.y)))].sort((a, b) => b - a).find((y) => near(y).length >= 6); if (ys === undefined) return null;
  const dy = ys + thigh.r - 0.02 * s - c.y; if (Math.abs(dy) > MOST) return null;
  /** cuánto pasa el cojín de la corva (m), con la persona `u0` más adelante */
  const over = (u0: number) => { let e = -9; for (let u = 0.1 * s; u < lt + 0.9 * shin.len; u += 0.04 * s) { if (Math.max(top(u + u0, -hx, ys + 0.3 * s), top(u + u0, hx, ys + 0.3 * s)) < ys - 0.09) break; e = u; } return e - (lt - shin.r); };
  /** de la corva al canto de delante (m), si está cerca y al otro lado cuelgan las piernas: un muelle, un banco, un escalón. 9 si no hay canto */
  const brink = () => { const low = (u: number) => Math.max(top(u, -hx, ys + 0.12 * s), top(u, hx, ys + 0.12 * s)) < ys - 0.2 * s; for (let u = lt - shin.r; u < lt + 0.8 * s; u += 0.03 * s) if (low(u) && low(u + 0.08 * s) && low(u + 0.16 * s)) return u - (lt - shin.r); return 9; };
  return { s, hx, c, d, thigh, shin, lt, feet, top, over, brink, ys, dy, on: near(ys)[0]!.object, floor: ys < 0.06 };
}
/** ¿Le cabe la cabeza `up` metros más arriba? */
const headroom = (root: THREE.Object3D, all: THREE.Object3D[], up: number) => { let h: THREE.Object3D | null = null; root.traverse((o) => { if (!h && o.userData.head) h = o; }); if (!h) return true; const B = seenBox(h), P = B.getCenter(new THREE.Vector3()); RAY.set(P, new THREE.Vector3(0, 1, 0)); RAY.near = 0; RAY.far = B.max.y - P.y + up + 0.05; return !RAY.intersectObjects(all, false).length; };
/** Lo que hay que mover a `root`, que ya está puesto en su postura de sentado. `null` si no tiene un asiento debajo. */
export function sitOn(root: THREE.Object3D, all: THREE.Object3D[], rest?: () => number): Sit | null {
  const q = under(root, all); if (!q || q.dy < -0.14) return null;
  const { s, hx, c, d, thigh, shin, lt, top, over, ys, floor } = q, P = c.clone(), dy = q.dy;
  P.setY(c.y + dy + 0.34 * s); RAY.set(P, d.clone().negate()); RAY.near = 0; RAY.far = 1.2 * s; const gap = (RAY.intersectObjects(all, false)[0]?.distance ?? 9) - 0.19 * s;   // el respaldo, a la altura del pecho
  // EN UN CANTO (29-12-2026, los cinco pescando: el tablón del muelle les cortaba por la cintura y las piernas les salían por debajo): el muelle no puede bajar, así que sube la persona, se echa hasta el canto y le cuelgan las piernas por delante
  const edge = floor || rest || gap < 0.5 * s ? 9 : q.brink(), ledge = edge <= (dy > 0.24 ? 0.8 : 0.5) * s; if (dy > 0.24 && !(ledge && headroom(root, all, dy))) return null;   // muy lejos de su asiento es a propósito, o un coche: como estaba
  const feet = (u0: number) => Math.max(...[0.02, 0.1, 0.18].flatMap((u) => [-hx, hx].map((x) => top(lt + u * s + u0, x, ys + 0.12 * s)))), stool = (h: number) => h > q.feet + 0.12 && h > ys - 0.22 && h < ys + 0.08;   // algo donde irían los pies, a la altura del asiento
  let fwd = clamp(-gap, 0, 0.22 * s), out = 0; const far = over(fwd), rim = floor || rest ? 9 : q.brink() - fwd, on = rim <= 0.5 * s ? Math.max(0, rim) : far > 0.03 && far <= 0.5 * s ? far : 0;   // `rim`: el canto, si detrás de él no hay nada donde poner los pies
  // AL BORDE DEL COJÍN (1-1-2027, «Got the ring», Earl y su novia en el sofá con las suelas en la cámara): lo que había «a la altura del asiento donde irían los pies» era el propio cojín, y en vez de echarse adelante estiraban las piernas como críos
  if (ledge) fwd += edge; else if (rim <= 0.5 * s) fwd += on; else if (floor || !rest && stool(feet(fwd + on))) out = 1; else if (far > 0.03) { if (on) fwd += on; else out = 1; }
  const hipY = c.y + dy, ground = rest ? q.feet : Math.max(...[-hx, hx].map((x) => top(lt + 0.05 * s + fwd, x, hipY))), tilt = ground < -5 || ground < hipY - 1.25 * shin.len ? 0 : Math.asin(clamp((ground + shin.len - hipY) / lt, -0.3, 0.45));   // el pie, en el suelo
  const back = floor || gap < 0.04 ? 0 : -Math.min(0.3 * s, gap - 0.02), reach = lt + shin.len - 0.08 * s, heel = Math.max(...[-hx, hx].map((x) => top(reach + back, x, ys + 0.25 * s))), drop = Math.asin(clamp((hipY - (heel > ys - 0.2 && heel > q.feet + 0.05 ? heel : floor ? ys : ys - 0.02) - SOLE * s) / reach, -0.2, 0.5));
  // estiradas, por encima; si lo que tiene delante es más alto que ellas (el puf redondo con el gato), no: se quedan detrás y no asoman las suelas por el otro lado (1-1-2027)
  if (out && !floor && !rest) for (let u = 0.7 * lt; u < reach; u += 0.05 * s) if (Math.max(top(u + back, -hx, ys + 0.5 * s), top(u + back, hx, ys + 0.5 * s)) > hipY - u * Math.sin(drop) + 0.03 * s) { out = 0; break; }
  return { dy, fwd, tilt, out: rest ? 1 : out, back, drop, rest };
}
/** Para el ensayo: los sentados a los que su asiento les corta por encima del muslo, [quién, qué pieza, metros]. En un coche o un vehículo, donde la puerta lo tapa, no se mira. */
export function sunkIn(scene: THREE.Object3D, least = 0.08): [string, string, number][] {
  const all = things(scene), out: [string, string, number][] = []; for (const r of cast(scene)) { if (((r.userData.seatedNow as number | undefined) ?? 0) < 0.99 || !shown(r)) continue; const q = under(r, all); if (!q || q.dy < least) continue; const on = `${seatOf(q.on, scene).userData.pieza ?? ""} ${topOf(q.on, scene).userData.pieza ?? ""}`.trim();
    if (!/car\b|_car|truck|van\b|bus\b|cab\b|scooter|boat|sled|tub|pit/i.test(on)) out.push([String(r.userData.quien ?? r.userData.who ?? "?"), on || "el asiento", Math.round(q.dy * 1000) / 1000]); }
  return out;
}
/** Todos los que se sientan en este plano, ajustados a lo que tienen debajo. `T`: siete momentos del plano; `at(u)` lo pone todo como en el segundo `u`. */
export function seatThem(scene: THREE.Object3D, T: number[], at: (u: number) => void) {
  const all = cast(scene); all.forEach((r) => { r.userData.sit = undefined; }); const folk = people(scene).filter((r) => r.userData.rig && r.userData.arms), tall = new Map<THREE.Object3D, [number[], number[]]>(folk.map((r) => [r, [[], []]])); if (!all.length && !folk.length) return;
  const high = () => { for (const r of folk) { if (!shown(r)) continue; const A = (r.userData.arms as ({ sh?: THREE.Object3D } | undefined)[]).filter((a) => a?.sh); if (A.length) tall.get(r)![((r.userData.seatedNow as number | undefined) ?? 0) > 0.5 ? 1 : 0].push(Math.max(...A.map((a) => a!.sh!.getWorldPosition(new THREE.Vector3()).y))); } };
  const best = new Map<THREE.Object3D, { u: number; v: number; rest?: () => number }>(), P = new THREE.Vector3(), Q = new THREE.Vector3();
  for (const u of T) { at(u); scene.updateMatrixWorld(true); high(); for (const r of all) { if (((r.userData.seatedNow as number | undefined) ?? 0) < 0.99 || !shown(r)) continue; r.getWorldPosition(P);
    const rest = scene.children.map((o) => ({ f: o.userData.footrest as (() => number) | undefined, d: o.getWorldPosition(Q).setY(P.y).distanceTo(P) })).filter((q) => q.f && q.d < 0.75).sort((x, y) => x.d - y.d)[0]?.f, v = rest ? rest() : 0.5; if (v > (best.get(r)?.v ?? -1) + 1e-3) best.set(r, { u, v, rest }); } }   // con reposapiés que sale, mirado cuando ha salido
  const mid = (L: number[]) => (L.length ? L.sort((a, b) => a - b)[L.length >> 1] : undefined); tall.forEach(([up, sat], r) => { r.userData.tall = { up: mid(up), sat: mid(sat) }; });
  for (const u of [...new Set([...best.values()].map((q) => q.u))]) { at(u); scene.updateMatrixWorld(true); const T0 = things(scene);
    [...best].filter(([, q]) => q.u === u).map(([r, q]) => [r, sitOn(r, T0, q.rest)] as const).forEach(([r, s]) => { r.userData.sit = s ?? undefined; how(`sentado ${r.userData.who}: ${s ? `sube ${s.dy.toFixed(2)}, adelante ${s.fwd.toFixed(2)}, rodilla ${s.tilt.toFixed(2)}, estiradas ${s.out}` : "sin asiento"}`); }); }
}
/** Lo pone: `w` = cuánto está sentado. Se llama con la postura del fotograma ya hecha. */
export function sitPass(root: THREE.Object3D, q: Sit, w: number) {
  if (w < 1e-3) return; const L = root.userData.legs as LegG[], body = L[0].hip.parent!, up = root.parent ? root.parent.getWorldScale(new THREE.Vector3()).y : 1, o = w * q.out * (q.rest ? q.rest() : 1), f = q.fwd * (w - o) + q.back * o, a = root.rotation.y + body.rotation.y;
  root.position.y += (q.dy / up) * w; root.position.x += (Math.sin(a) * f) / up; root.position.z += (Math.cos(a) * f) / up;
  L.forEach((l, i) => { const t = q.tilt * (w - o); l.hip.rotation.x -= t; l.knee.rotation.x += t; if (o < 1e-3) return; const v = i ? 1 : -1; l.hip.rotation.x += (-(Math.PI / 2 - q.drop) - l.hip.rotation.x) * o; l.hip.rotation.y *= 1 - o; l.hip.rotation.z += (v * 0.05 - l.hip.rotation.z) * o; l.knee.rotation.x += (0.06 - l.knee.rotation.x) * o; });
}

// ------------------------------------------------------------------ el mueble, a su medida
type Seat = { g: THREE.Object3D; list: { dy: number; feet: number; ys: number; far: number; d: THREE.Vector3 }[] };
const people = (scene: THREE.Object3D) => { const L: THREE.Object3D[] = []; scene.traverse((o) => { if (o.userData.celActor) L.push(o); }); return L; };
/** ¿Está `r` metido en el mueble (no a su lado ni detrás)? */
const within = (r: THREE.Object3D, g: THREE.Object3D) => { const P = r.getWorldPosition(new THREE.Vector3()), y = P.y, L: THREE.Object3D[] = []; g.traverse((o) => { if ((o as THREE.Mesh).isMesh && !o.userData.noInk) L.push(o); }); RAY.set(P.setY(y + 3), DOWN); RAY.near = 0; RAY.far = 6; return RAY.intersectObjects(L, false).some((h) => h.point.y > 0.15 && h.point.y < 1.1); };
const SEATLIKE = /couch|sofa|seat|chair|bench|recliner|throne|stool|pew/i;
/** De pie DENTRO de un asiento, con las piernas atravesando el cojín y un gesto que se puede hacer sentado: se sienta. */
function inSeat(scene: THREE.Object3D, all: THREE.Object3D[], T0: () => THREE.Object3D[]) {
  for (const r of all) { if (r.userData.sits || !r.userData.canSit || !shown(r)) continue; const q = under(r, T0()); if (!q || q.floor || q.ys - q.feet < 0.22 || q.ys - q.feet > 0.8) continue; const g = seatOf(q.on, scene), t = topOf(q.on, scene); if (!SEATLIKE.test(`${g.userData.pieza ?? ""} ${t.userData.pieza ?? ""} ${t.userData.what ?? ""}`)) continue; r.userData.sits = r.userData.seatIt = true; }
}
/** El mueble: la pieza entera o, si es un sitio con asientos dentro (`userData.asientos`: la fila del avión), solo los asientos. */
const seatOf = (o: THREE.Object3D, scene: THREE.Object3D) => { let q = o; while (q.parent && q.parent !== scene && !q.userData.asientos) q = q.parent; return q; };
const topOf = (o: THREE.Object3D, scene: THREE.Object3D) => { let q = o; while (q.parent && q.parent !== scene) q = q.parent; return q; };
/** Baja (y echa atrás) los muebles en los que se sienta alguien. Al montar el sitio, antes de fundir las mallas; `at(u)`: el plano en el segundo `u`, sin voz. Devuelve lo que ha hecho, para las pruebas. */
export function lowerSeats(scene: THREE.Object3D, at: (u: number) => void): { kind: string; down: number; back: number }[] {
  { const all = cast(scene).filter((r) => r.userData.canSit); if (all.length) { at(0.3); scene.updateMatrixWorld(true); let L: THREE.Object3D[] | null = null; inSeat(scene, all, () => (L ??= things(scene))); } }
  const all = cast(scene).filter((r) => r.userData.sits), seats = new Map<THREE.Object3D, Seat>(), done = new Set<THREE.Object3D>(), out: { kind: string; down: number; back: number }[] = []; if (!all.length) return out;
  for (let u = 0; u < 8 && done.size < all.length; u += 0.3) { at(u); scene.updateMatrixWorld(true); let T0: THREE.Object3D[] | null = null;
    for (const r of all) { if (done.has(r) || ((r.userData.seatedNow as number | undefined) ?? 0) < 0.99 || !shown(r)) continue; done.add(r); const q = under(r, (T0 ??= things(scene))); if (!q || q.floor) continue; const g = seatOf(q.on, scene), B = seenBox(g), z = B.getSize(new THREE.Vector3());
      if (g.userData.plano || !g.userData.asientos && (z.x > 5 || z.z > 3.2 || z.y > 2.6) || q.ys - q.feet < 0.1) continue; const far = q.over(0); (seats.get(g) ?? seats.set(g, { g, list: [] }).get(g)!).list.push({ dy: q.dy, feet: q.feet, ys: q.ys, far: g.userData.footrest ? 0 : far, d: q.d }); } }
  const rest = new Set([...done]); for (const { g, list } of seats.values()) { if (people(scene).some((r) => !rest.has(r) && shown(r) && within(r, g))) continue;   // hay alguien más metido en él (medio cuerpo, saliendo de los cojines): lo han compuesto así
    const lo = Math.min(...list.map((q) => q.dy)), hi = Math.max(...list.map((q) => q.dy)), feet = Math.min(...list.map((q) => q.feet)), ys = Math.min(...list.map((q) => q.ys)), down = clamp(hi - lo < 0.24 ? (lo + hi) / 2 : lo + 0.12, 0, ys - feet - LOW), far = Math.min(...list.map((q) => q.far));
    const d = list.reduce((a, q) => a.add(q.d), new THREE.Vector3()).normalize(), back = far > 0.03 && far < 0.5 ? far : 0; if (down < 0.03 && !back) continue;
    const on = resting(scene, g, all); if (down >= 0.03) squash(g, feet, ys, down, at); on.forEach(({ o, y }) => { o.position.y -= down * clamp((y - feet) / (ys - feet), 0, 1); }); for (const o of [g, ...on.map((q) => q.o)]) o.position.addScaledVector(d, -back); g.userData.lowered = [down, back]; scene.updateMatrixWorld(true); out.push({ kind: String(g.userData.pieza ?? g.name), down, back }); }
  return out;
}
/** Lo que está posado en el mueble (una manta, el gato, el cuenco), que baja con él; ni quien se sienta, que manda, ni lo que se mueve por su cuenta. */
function resting(scene: THREE.Object3D, g: THREE.Object3D, seated: THREE.Object3D[]): { o: THREE.Object3D; y: number }[] {
  const mine: THREE.Object3D[] = [], out: { o: THREE.Object3D; y: number }[] = []; g.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.visible) mine.push(o); });
  for (const o of scene.children) { if (o === g || !o.visible || !o.userData.pieza || o.userData.plano || o.userData.going || seated.some((r) => topOf(r, scene) === o)) continue; const b = seenBox(o); if (b.isEmpty() || b.max.x - b.min.x > 1.6) continue; const c = b.getCenter(new THREE.Vector3());
    if (b.min.y < 0.12) continue; RAY.set(c.setY(b.min.y + 0.06), DOWN); RAY.near = 0; RAY.far = 0.14; const h = RAY.intersectObjects(mine, false)[0]; if (h) out.push({ o, y: h.point.y }); }
  return out;
}
/** De `y0` (los pies) a `ys` (el asiento), más corto; de ahí para arriba, `down` metros más abajo, entero. Lo que se mueve dentro de la pieza baja en bloque. */
function squash(g: THREE.Object3D, y0: number, ys: number, down: number, at: (u: number) => void) {
  const f = 1 - down / (ys - y0), map = (y: number) => (y <= y0 ? y : y >= ys ? y - down : y0 + (y - y0) * f), inv = new THREE.Matrix4(), rel = (o: THREE.Object3D) => inv.copy(g.matrixWorld).invert().multiply(o.matrixWorld).elements.slice(), far = (p: number[], q: number[]) => p.some((v, i) => Math.abs(v - q[i]) > (i > 11 ? 0.06 : 0.12));   // lo que solo cojea o respira no cuenta: la silla plegable que chirría «se movía», no bajaba y el doctor iba hundido en ella (29-12-2026)
  const nodes: THREE.Object3D[] = []; g.traverse((o) => { if (o !== g) nodes.push(o); }); const look = (u: number) => { at(u); g.updateMatrixWorld(true); return nodes.map(rel); }, A = look(0), live = new Set<THREE.Object3D>(); for (const u of [0.35, 0.9, 1.7, 3.1]) look(u).forEach((v, i) => { if (far(v, A[i])) live.add(nodes[i]); });
  at(0); g.updateMatrixWorld(true); const moves = (o: THREE.Object3D): boolean => live.has(o) || !!o.parent && o.parent !== g && moves(o.parent), P = new THREE.Vector3(), N = new THREE.Vector3(), M = new THREE.Matrix4(), N3 = new THREE.Matrix3();
  for (const o of nodes) { if (moves(o)) { if (live.has(o) && !(o.parent && o.parent !== g && moves(o.parent))) { const w = new THREE.Group(), y = o.getWorldPosition(P).y; o.parent!.add(w); w.add(o); w.position.y = (map(y) - y) / o.parent!.parent!.getWorldScale(N).y; } continue; }
    const m = o as THREE.Mesh; if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || !m.geometry?.attributes?.position) continue; const geo = m.geometry.clone(), pos = geo.attributes.position as THREE.BufferAttribute, nor = geo.attributes.normal as THREE.BufferAttribute | undefined; M.copy(m.matrixWorld).invert(); N3.getNormalMatrix(m.matrixWorld); const back = new THREE.Matrix3().getNormalMatrix(M);
    for (let i = 0; i < pos.count; i++) { P.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); const low = P.y > y0 && P.y < ys; P.y = map(P.y); P.applyMatrix4(M); pos.setXYZ(i, P.x, P.y, P.z); if (nor && low) { N.fromBufferAttribute(nor, i).applyMatrix3(N3); N.y /= f; N.normalize().applyMatrix3(back).normalize(); nor.setXYZ(i, N.x, N.y, N.z); } }
    pos.needsUpdate = true; if (nor) nor.needsUpdate = true; geo.boundingBox = null; geo.boundingSphere = null; m.geometry = geo; }
}
