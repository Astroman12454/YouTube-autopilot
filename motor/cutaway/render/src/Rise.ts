/** LA PARTE DE LA PANTALLA QUE SE VE, PARA LOS PERSONAJES (30-12-2026). La «pantalla limpia» (Framing.openFrame: sin titular, la coronilla a 420 px y los personajes más grandes) solo valía para los planos normales. En los que
 *  llevan la cámara puesta a mano —casi todos los de los vídeos nuevos— las cabezas empezaban al 40 % del alto (medido en 93 planos): arriba, media pantalla de pared o de cielo; abajo, las piernas detrás de lo que tapan las
 *  apps, y las caras a la altura de los botones de la derecha. Ahora, en los planos sin titular ni rótulos, el conjunto sube y, si por los lados cabe, crece. La perspectiva no cambia: es la misma cámara, mirando un poco más abajo.
 *  El guion sigue mandando: lo que se lee queda entero, lo que cuenta la historia se sigue viendo, y `"rise": false` en el `plano` lo deja como está. */
import * as THREE from "three";
import { headAt, headOf, type Reframe } from "./Framing";

export type Rect = [number, number, number, number];   // u0, v0, u1, v1: de −1 a 1, con v hacia arriba
/** Un momento del plano: cabezas (`top`: la coronilla), cuerpos con lo que llevan, lo que se lee, los objetos del guion, los adornos que cruzan de lado a lado, los cuadros que el guion ha colgado en la pared y, aparte, los que llevan letras. */
export type Frame = { heads: { u: number; r: number; top: number }[]; bodies: Rect[]; words: Rect[]; things: Rect[]; wide: Rect[]; hung: Rect[]; notes: Rect[] };
export const RISE_TOP = 1 - (2 * 430) / 1920, RISE_MOST = 1.28, RISE_UP = 0.31;
const SIDE = 0.955, EDGE = 0.985, FEET = -0.68, READ = 0.8 /* lo que se lee, por debajo de la barra de arriba de las apps */;

/** De lado a lado, lo que se le ve. */
export const span = (r: Rect) => Math.min(1, r[2]) - Math.max(-1, r[0]);
export const seenArea = (r: Rect) => Math.max(0, Math.min(1, r[2]) - Math.max(-1, r[0])) * Math.max(0, Math.min(1, r[3]) - Math.max(-1, r[1]));
/** Cuánto sube y cuánto crece el conjunto. Es todo cuenta: se prueban unas cuantas combinaciones y se queda la mejor de las que no estropean nada. */
export function riseOf(M: Frame[]): Reframe | null {
  const heads = M.flatMap((m) => m.heads), all = (k: "bodies" | "words" | "things" | "wide" | "hung" | "notes") => M.flatMap((m) => m[k]), bodies = all("bodies"), words = all("words"), things = all("things"), wide = all("wide"), hung = all("hung"), art = hung.reduce((n, r) => n + seenArea(r), 0), notes = all("notes").map((r) => [r, seenArea(r)] as const);
  if (!heads.length || Math.max(...heads.map((h) => h.r)) < 0.1) return null; const t0 = Math.max(...heads.map((h) => h.top)); if (t0 > RISE_TOP - 0.05) return null;
  const mid = (Math.min(...heads.map((h) => h.u - h.r)) + Math.max(...heads.map((h) => h.u + h.r))) / 2, low = Math.min(...bodies.map((b) => b[1]), 9), parts = [...things.map((r) => [r, 0.86] as const), ...wide.map((r) => [r, 0.5] as const)].map(([r, k]) => [r, k * seenArea(r)] as const);
  const room = Math.min(1, Math.max(0, 1 - (Math.abs(mid) - 0.15) / 0.3));   // si está a un lado, el otro es de algo que cuenta la historia (la puerta a la que llaman): se sube, pero no se cierra sobre él
  let best: Reframe | null = null, top = 0.2;
  for (let i = 0; i <= 7; i++) {
    const z = 1 + ((RISE_MOST - 1) * room * i) / 7; let lo = -9, hi = 9;   // de lado: lo que cabía sigue cabiendo, y lo que ya asomaba fuera no asoma más
    const keep = (a: number, b: number, lim: number, slack: number) => { lo = Math.max(lo, Math.min(-lim, a - slack) - z * a); hi = Math.min(hi, Math.max(lim, b + slack) - z * b); };
    heads.forEach((h) => keep(h.u - 1.1 * h.r, h.u + 1.1 * h.r, SIDE, 0.01)); bodies.forEach((b) => keep(b[0], b[2], EDGE, 0.03)); words.forEach((b) => keep(b[0], b[2], EDGE, 0)); if (lo > hi) continue;
    const dx = Math.min(hi, Math.max(lo, (1 - z) * mid)), most = Math.min(RISE_TOP - z * t0, RISE_UP + (1 - z) * Math.min(0, t0), low > -0.98 ? Math.max(0, FEET - z * low) : 9);
    for (let j = 0; j <= 8; j++) {
      const dy = (most * j) / 8, R = (r: Rect): Rect => [z * r[0] + dx, z * r[1] + dy, z * r[2] + dx, z * r[3] + dy]; if (dy < 0) break;
      if (bodies.some((b) => z * b[3] + dy > Math.max(0.93, b[3] + 0.02)) || words.some((b) => z * b[3] + dy > Math.max(READ, b[3]) || z * b[1] + dy < Math.min(-0.98, b[1])) || parts.some(([r, a]) => seenArea(R(r)) < a * z * z) || things.some((r) => r[3] < 0.97 && z * r[3] + dy > 1) /* lo que se veía hasta arriba (los focos de un camión), también */ || art > 0 && hung.reduce((n, r) => n + seenArea(R(r)), 0) < 0.5 * z * z * art) continue;
      // un cuadro con letras, entero o fuera; y que se vaya solo compensa si él estaba muy abajo
      let lost = 0; if (notes.some(([r, a]) => { const w = seenArea(R(r)) / (z * z * a); if (w < 0.06) lost++; return w >= 0.06 && w < 0.92; })) continue;
      const q = 3 * (Math.min(RISE_TOP, z * t0 + dy) - t0) + (z - 1) / (RISE_MOST - 1) - lost / M.length; if (q > top + 1e-6) { top = q; best = { z, dx, dy, moves: [] }; }
    }
  }
  return best;
}
/** Primero `a` y encima `b`. */
export const over = (a: Reframe | null, b: Reframe | null): Reframe | null => (!b ? a : !a ? b : { z: b.z * a.z, dx: b.z * a.dx + b.dx, dy: b.z * a.dy + b.dy, moves: a.moves });

/** Lo que solo es sitio: que se corte por arriba no quita nada. */
export const PLACE = /tree|pine|palm|bush|hedge|grass|flower|rock|cactus|house|cottage|barn|cabin|porch|wall|fence|gate|road|street|walk|path|lawn|hill|mount|river|water|lake|sea|sky|city|cloud|front$|facade|building|shel[fv]|aisle|kitchen|rug|carpet|window|curtain|door|lamp|sofa|couch|bed|fridge|stove|cabinet|counter|table|bench|chair|stool|console|fireplace|plant|ficus|pole|crowd|fans|moon|^sun|star|court|stage|floor|roof|column|beam|stairs/;
const CROSS = /bunting|papel|lights|garland|string|streamer/;
const V = new THREE.Vector3(), B = new THREE.Box3(), B1 = new THREE.Box3();
/** Lo que ocupa de verdad, sin su luz ni su humo: el haz de un foco llegaba hasta detrás de la cámara y el foco no contaba. */
export function hardBox(o: THREE.Object3D, out = new THREE.Box3()): THREE.Box3 {
  out.makeEmpty(); o.updateWorldMatrix(true, true); const go = (q: THREE.Object3D) => { if (!q.visible) return; const m = q as THREE.Mesh, a = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.Material | undefined;
    if (m.isMesh && a && !m.userData.outline && !(a.transparent && (a.opacity < 0.8 || !a.depthWrite || a.blending === THREE.AdditiveBlending))) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); if (m.geometry.boundingBox && !m.geometry.boundingBox.isEmpty()) out.union(B1.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld)); } q.children.forEach(go); }; go(o); return out;
}
function rectOf(o: THREE.Object3D, c: THREE.PerspectiveCamera, hard = false): Rect | null {
  if (hard) hardBox(o, B); else B.setFromObject(o); if (B.isEmpty()) return null; const r: Rect = [9, 9, -9, -9]; for (let i = 0; i < 8; i++) { V.set(i & 1 ? B.max.x : B.min.x, i & 2 ? B.max.y : B.min.y, i & 4 ? B.max.z : B.min.z).project(c); if (V.z > 1) return null; r[0] = Math.min(r[0], V.x); r[1] = Math.min(r[1], V.y); r[2] = Math.max(r[2], V.x); r[3] = Math.max(r[3], V.y); }
  return r;
}
/** Todo lo que lleva letras y no es del fondo (`ancho`: su texto y lo que mide). */
export const written = (scene: THREE.Object3D) => { const L: THREE.Object3D[] = [], walk = (o: THREE.Object3D) => { if (!o.visible || o.userData.fondo) return; const a = o.userData.ancho as [string, number] | undefined; if (o.userData.plate || o.userData.page || a?.[0] && a[1] > 0) L.push(o); else o.children.forEach(walk); }; scene.children.forEach(walk); return L; };
/** Todos los que tienen cara, también los que van dentro de una pieza (el que está en la cama, los del coche); el gentío, no. */
export const everyone = (scene: THREE.Object3D) => { const L: THREE.Object3D[] = [], walk = (o: THREE.Object3D) => { if (!o.visible || o.userData.fondo || /crowd|fans|audience/.test(String(o.userData.pieza ?? ""))) return; if (o.userData.celActor || o.userData.kind === "person" || o.userData.kind === "mascot") { if (headOf(o)) L.push(o); } else o.children.forEach(walk); }; scene.children.forEach(walk); return L; };
/** Lo que hay en el cuadro en este momento, con la cámara como esté. */
export function frameOf(c: THREE.PerspectiveCamera, scene: THREE.Object3D): Frame {
  const out: Frame = { heads: [], bodies: [], words: [], things: [], wide: [], hung: [], notes: [] }, big = (r: Rect) => seenArea(r) > 0.004;
  const F = everyone(scene).flatMap((o) => { const h = headAt(c, o); return h && h.top < 9e3 && Math.abs(h.u) < 1.05 ? [{ o, h }] : []; }), main = Math.max(0, ...F.map((q) => q.h.r));
  for (const { o, h } of F) { if (h.r < 0.5 * main) continue; /* los del fondo no mandan */ out.heads.push({ u: h.u, r: h.r, top: 1 - (2 * h.top) / 1920 }); const r = rectOf(o, c); if (r) out.bodies.push(r); }
  for (const o of written(scene)) { const r = rectOf(o, c); if (!r || !big(r) || seenArea(r) < 0.6 * (r[2] - r[0]) * (r[3] - r[1])) continue; const m = 0.35 * (r[3] - r[1]); out.words.push([r[0], r[1] - m, r[2], r[3] + m]); /* con su tabla */ }
  for (const o of scene.children) { const k = String(o.userData.pieza ?? ""); if (!k || k === "actor" || !o.visible || o.userData.fondo || o.userData.plano || o.userData.plane) continue; if (k === "wall_art") { for (const q of o.children) { const r = rectOf(q, c); if (!r || !big(r)) continue; if (!q.userData.letters) out.hung.push(r); else if (seenArea(r) > 0.92 * (r[2] - r[0]) * (r[3] - r[1])) out.notes.push(r); } continue; } if (PLACE.test(k)) continue; const r = rectOf(o, c, true); if (!r || !big(r)) continue; if (CROSS.test(k)) out.wide.push(r); else if (span(r) < 1.4) out.things.push(r); }
  return out;
}
