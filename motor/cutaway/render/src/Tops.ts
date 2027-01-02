/** LA MESA NO SE ATRAVIESA (29-12-2026, Luis: «¿está arreglado ya lo de los personajes al sentarse y lo de las físicas que atraviesan cosas?»). Los brazos ya iban por fuera del cuerpo (Clear.ts), pero nadie les había hablado
 *  de los muebles: sentado a cenar, cada gesto con las manos en el regazo o hacia delante metía medio antebrazo por el tablero, hasta 20 cm, y parecía que se lo habían cortado por el codo. Aquí se buscan los tableros del sitio
 *  (la cara de arriba de cualquier caja o disco de ese tamaño: mesa, barra, mostrador, pupitre, cama, cojín), y el que alguien tiene delante cuenta como una parte más de lo que sus brazos tienen que rodear:
 *  la mano que iba por debajo sale y se apoya encima. Función pura de cómo está todo en ese fotograma. */
import * as THREE from "three";

type O = THREE.Object3D;
/** `c` centro de la cara de arriba en la malla; `up` qué eje de la malla mira hacia arriba; `hu`, `hv` medio largo y medio fondo (en los redondos, el radio). */
type Board = { m: THREE.Mesh; b: THREE.Box3; r: number };
/** Un tablero en el mundo, en este fotograma: `F` pasa del mundo a él (x a lo largo, y por encima, z a lo ancho). */
export type Flat = { F: THREE.Matrix4; at: THREE.Vector3; hu: number; hv: number; round: boolean; /** grueso (m) */ thick: number; m: THREE.Mesh };
/** El mismo, visto desde el tronco de alguien: `M` pasa de sus medidas al tablero, `way` es por dónde se sale (hacia arriba y hacia él, en medidas de su tronco), `ox`, `oz` hacia dónde queda él en planta, `k` su escala y `f` cuánto cuenta (nada, si está metido en el mueble a propósito: en la cama, saliendo de los cojines). */
export type Slab = { M: THREE.Matrix4; F: THREE.Matrix4; way: THREE.Vector3; up: THREE.Vector3; ox: number; oz: number; hu: number; hv: number; round: boolean; k: number; f: number; /** está encima o dentro de él (su asiento, la cama): ahí no se apoya como en una mesa */ on: boolean };
type Edge = { hu: number; hv: number; round: boolean };
const BOARDS = new WeakMap<O, Board[]>(), LONG = 0.5, WIDE = 0.28, LEDGE = 0.12, TILT = 0.97, V = () => new THREE.Vector3(), P = V();
/** SE SALE POR ARRIBA Y HACIA ATRÁS, a la vez: por cada metro que sube, `LEAN` hacia él. Quien asoma la mano un poco por debajo del borde la deja en el borde y quien la mete más la sube a la mesa, sin escalón entre las dos cosas (solo hacia
 *  arriba, la mano que pasaba del regazo a la mesa daba un salto de 30 cm de un fotograma a otro). */
const LEAN = 1, SLOPE = Math.hypot(1, LEAN), RIM = 0.02;
const sm = (u: number) => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); };
/** Radio de la cara de arriba de algo torneado; 0 si acaba en punta (un montón de arena, un jarrón). */
function flatTop(g: THREE.BufferGeometry, b: THREE.Box3): number { const p = g.attributes.position, y = b.max.y - 0.03 * (b.max.y - b.min.y); let r = 0; for (let i = 0; i < p.count; i++) if (p.getY(i) >= y) r = Math.max(r, Math.hypot(p.getX(i), p.getZ(i))); return r > 0.8 * Math.max(b.max.x, b.max.z) ? r : 0; }
function boardsOf(o: O): Board[] {
  const had = BOARDS.get(o); if (had) return had; const out: Board[] = [];
  const walk = (q: O) => { const u = q.userData; if (u.celActor || u.rig || u.propName || u.noInk || u.merged || u.kind === "rug" || u.plane || u.drop /* un billete que cae no es el suelo de otro */ || u.physics || u.lap /* la manta de las piernas */) return; const m = q as THREE.Mesh, g = m.geometry as THREE.BufferGeometry & { parameters?: Record<string, number> };
    if (m.isMesh && !(m as THREE.InstancedMesh).isInstancedMesh && g?.attributes?.position && !Array.isArray(m.material) && m.material.side !== THREE.BackSide && !(m.material.transparent && m.material.opacity < 0.9)) { if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox!, s = b.getSize(V());
      if (/Box/.test(g.type)) { if ([s.x, s.y, s.z].sort((a, c) => c - a)[1] >= LEDGE) out.push({ m, b, r: 0 }); } else if (/Cylinder|Lathe/.test(g.type) && Math.max(s.x, s.z) >= 2 * LEDGE) { const r = g.type === "CylinderGeometry" ? Number(g.parameters?.radiusTop ?? 0) : flatTop(g, b); if (r >= LEDGE) out.push({ m, b, r }); } }
    q.children.forEach(walk); };
  walk(o); BOARDS.set(o, out); return out;
}
const shown = (o: O) => { for (let q: O | null = o; q; q = q.parent) if (!q.visible) return false; return true; };
/** Los tableros que se ven ahora en el sitio, entre el suelo y la altura del pecho, y no se mueven en todo el plano. `ledges`: también los estrechos (un respaldo, una caja) y los que se mueven, donde se queda lo que cae. */
export function flats(scene: O, ledges = false): Flat[] {
  const out: Flat[] = [], X = [V(), V(), V()], C = V();
  for (const o of scene.children) { if (!o.visible) continue; for (const { m, b, r } of boardsOf(o)) { if (!ledges && scene.userData.anchored && !m.userData.anchored || !shown(m)) continue; m.updateWorldMatrix(true, false); X.forEach((v, i) => v.setFromMatrixColumn(m.matrixWorld, i)); const L = X.map((v) => v.length()); if (L.some((l) => l < 1e-4)) continue;
      const i = r ? 1 : X.findIndex((v, j) => Math.abs(v.y) > TILT * L[j]); if (i < 0 || Math.abs(X[i].y) < TILT * L[i]) continue; const up = X[i].y > 0, [a, c] = [0, 1, 2].filter((j) => j !== i), S = b.getSize(V()), hu = (S.getComponent(a) / 2) * L[a], hv = (S.getComponent(c) / 2) * L[c]; if (!ledges && (r ? r * L[0] < LONG / 2 : Math.max(hu, hv) < LONG / 2 || Math.min(hu, hv) < WIDE / 2)) continue;
      b.getCenter(C); C.setComponent(i, up ? b.max.getComponent(i) : b.min.getComponent(i)); const at = C.clone().applyMatrix4(m.matrixWorld); if (at.y < 0.2 || at.y > 3.6 && (ledges || at.y > 60 || Math.max(hu, hv) > 1.6)) continue;   // la mesa también puede estar en una azotea (2-1-2027: con el desayuno a cinco pisos de altura, el bocadillo bajaba a través del tablero); un techo, no
      const N = new THREE.Vector3(0, 1, 0), U = X[a].clone().setY(0).normalize(), W = V().crossVectors(U, N); out.push({ F: new THREE.Matrix4().makeBasis(U, N, W).setPosition(at).invert(), at, hu: r ? r * L[0] : hu, hv: r ? r * L[2] : hv, round: r > 0, thick: S.getComponent(i) * L[i], m }); } }
  return out;
}
/** Lo que se mete un punto (medidas del mundo, ya en el tablero) por el borde: negativo, fuera. */
export const inside = (q: THREE.Vector3, s: { hu: number; hv: number; round: boolean }) => (s.round ? s.hu - Math.hypot(q.x, q.z) : Math.min(s.hu - Math.abs(q.x), s.hv - Math.abs(q.z)));
/** Cuánto está metido un punto del mundo dentro de un tablero (m): lo que le falta para salir por arriba o por el borde más cercano. */
export function inFlat(s: Flat, p: THREE.Vector3): number { P.copy(p).applyMatrix4(s.F); return P.y >= 0 || P.y < -s.thick ? 0 : Math.max(0, Math.min(-P.y, inside(P, s))); }
/** Hacia dónde queda, en planta, quien está en `q` (medidas del tablero): el borde que tiene delante, o la esquina. */
function toward(q: THREE.Vector3, s: Edge): [number, number] { if (s.round) { const l = Math.hypot(q.x, q.z); return l > 1e-3 ? [q.x / l, q.z / l] : [0, 1]; } const a = Math.abs(q.x) - s.hu, c = Math.abs(q.z) - s.hv, m = Math.max(a, c), x = Math.exp((a - m) / 0.06), z = Math.exp((c - m) / 0.06), l = Math.hypot(x, z); return [((q.x < 0 ? -1 : 1) * x) / l, ((q.z < 0 ? -1 : 1) * z) / l]; }
/** Lo que le falta a un punto para salir del tablero en esa dirección (m): 0 en cualquiera de sus bordes. */
function toEdge(q: THREE.Vector3, s: Edge, ox: number, oz: number): number {
  const e = inside(q, s) + RIM; if (e <= 0) return 0; let t: number; if (s.round) { const R = s.hu + RIM, b = q.x * ox + q.z * oz; t = -b + Math.sqrt(Math.max(0, b * b - q.x * q.x - q.z * q.z + R * R)); }
  else t = Math.min(Math.abs(ox) > 1e-3 ? (s.hu + RIM - Math.sign(ox) * q.x) / Math.abs(ox) : 99, Math.abs(oz) > 1e-3 ? (s.hv + RIM - Math.sign(oz) * q.z) / Math.abs(oz) : 99); return Math.min(t, 3 * e);
}
/** Los que tiene al alcance quien lleva el tronco `W` (su matriz en el mundo), con los hombros a la altura `high`. */
export function slabsFor(all: Flat[], W: THREE.Matrix4, high: number): Slab[] {
  const at = V().setFromMatrixPosition(W), k = V().setFromMatrixScale(W).x, out: Slab[] = [], q = V(), Wi = new THREE.Matrix4().copy(W).invert();
  for (const s of all) { if (s.at.y < at.y - 0.4 * k) continue; q.copy(at).applyMatrix4(s.F); const e = inside(q, s); if (e < -0.85 * k) continue; const f = (q.y > 0.05 * k ? 1 : 1 - sm((e - 0.1 * k) / (0.1 * k))) * (1 - sm((s.at.y - high + 0.17 * k) / (0.14 * k))); if (f < 0.02) continue; const [ox, oz] = toward(q, s);
    out.push({ M: new THREE.Matrix4().multiplyMatrices(s.F, W), F: s.F, way: V().set(LEAN * ox, 1, LEAN * oz).transformDirection(new THREE.Matrix4().copy(s.F).invert()).transformDirection(Wi), up: V().set(0, 1, 0).transformDirection(Wi), ox, oz, hu: s.hu, hv: s.hv, round: s.round, k, f, on: e > 0.02 }); }
  return out;
}
/** Lo que tiene que subir (m) un punto que está a `h` por debajo de la cara de arriba. */
const rise = (h: number, q: THREE.Vector3, s: Edge, ox: number, oz: number) => { if (h <= 0) return 0; const e = toEdge(q, s, ox, oz); return e <= 0 ? 0 : Math.min(h, e / LEAN); };
/** Cuánto hay que mover, y hacia dónde (`D`), una bola de radio `rad` que está en `p` (medidas del tronco) para que quede apoyada encima del tablero o en su borde. El que cuenta a medias está más hondo. */
export function onTop(list: Slab[], p: THREE.Vector3, rad: number, D: THREE.Vector3): number {
  let best = 0; for (const s of list) { P.copy(p).applyMatrix4(s.M); const d = (rise(rad * s.k - P.y - 0.6 * (1 - s.f), P, s, s.ox, s.oz) * SLOPE) / s.k; if (d > best) { best = d; D.copy(s.way); } } return best;
}
/** Lo mismo, en `D` con su largo. `back`: cuánto de lo que se sale es hacia él (1, tanto como hacia arriba; 0, solo hacia arriba: la mano que va a quedarse en la mesa no vuelve al borde). Devuelve lo que sube. */
export function lift(list: Slab[], p: THREE.Vector3, rad: number, back: number, D: THREE.Vector3): number {
  let best = 0; for (const s of list) { P.copy(p).applyMatrix4(s.M); const d = rise(rad * s.k - P.y - 0.6 * (1 - s.f), P, s, s.ox, s.oz) / s.k; if (d > best) { best = d; D.copy(s.way).multiplyScalar(SLOPE * back).addScaledVector(s.up, 1 - back).multiplyScalar(d); } } return best;
}
/** Cuánto está metido de verdad (medidas del tronco), para medir. */
export function sunk(list: Slab[], p: THREE.Vector3): number { let best = 0; for (const s of list) { P.copy(p).applyMatrix4(s.M); if (P.y < 0) best = Math.max(best, Math.min(-P.y, inside(P, s)) / s.k); } return best; }
/** Lo mismo con las cosas, en el mundo: los tableros que tiene delante quien está en `at`, y lo que hay que mover un punto para que no se meta en ninguno. */
export type Ledge = { s: Flat; way: THREE.Vector3; ox: number; oz: number };
export const ledgesFor = (all: Flat[], at: THREE.Vector3, low: number, high: number): Ledge[] => all.filter((s) => s.at.y > low && s.at.y < high).map((s) => { const [ox, oz] = toward(P.copy(at).applyMatrix4(s.F), s); return { s, way: V().set(LEAN * ox, 1, LEAN * oz).transformDirection(new THREE.Matrix4().copy(s.F).invert()), ox, oz }; });
export function offLedge(l: Ledge, p: THREE.Vector3, D: THREE.Vector3): number { P.copy(p).applyMatrix4(l.s.F); if (P.y < -l.s.thick - 0.35) return 0; const d = rise(-P.y, P, l.s, l.ox, l.oz) * SLOPE; if (d > 0) D.copy(l.way); return d; }
/** DÓNDE SE APOYA LA MANO EN LA MESA. `G` pasa del tronco al mundo; `S` el hombro y `W` la mano tal como la deja el gesto (medidas del tronco); `far` lo que alcanza el brazo y `lift` a qué altura va la muñeca (m). Si la mano se queda bien por
 *  debajo del tablero (en el regazo, colgando), su sitio es encima: por delante de su hombro, a media distancia de brazo, y dentro del borde. `w`: cuánto (0, como estaba; 1, en la mesa); `to`, el sitio en el mundo. */
export function seatOfHand(list: Slab[], G: THREE.Matrix4, S: THREE.Vector3, W: THREE.Vector3, far: number, lift: number): { w: number; to: THREE.Vector3 } | null {
  const w0 = V().copy(W).applyMatrix4(G), at = V().setFromMatrixPosition(G); let w = 0, s: Slab | null = null, up = -99, ox = 0, oz = 1; for (const q of list) { if (q.on) continue; const [x, z] = toward(P.copy(at).applyMatrix4(q.F), q); P.copy(w0).applyMatrix4(q.F); const h = lift - P.y - 0.6 * (1 - q.f), v = h <= 0 ? 0 : sm((toEdge(P, q, x, z) - 0.05) / 0.1) * sm(h / 0.12); if (v > w) w = v; if (v > 0.02 && -P.y > up) { up = -P.y; s = q; ox = x; oz = z; } } if (!s || w < 0.01) return null;
  const A = V().copy(S).applyMatrix4(G).applyMatrix4(s.F), B = V().copy(at).applyMatrix4(s.F), f = V().setFromMatrixColumn(G, 2).transformDirection(s.F).setY(0); if (f.lengthSq() < 0.1) return null; f.normalize(); w *= sm((0.3 - f.x * ox - f.z * oz) / 0.4);   // de espaldas a ella, no
  const sx = A.x - B.x, sz = A.z - B.z, k = sx * f.x + sz * f.z, to = V().set(A.x - 0.34 * (sx - k * f.x) + 0.6 * far * f.x, lift, A.z - 0.34 * (sz - k * f.z) + 0.6 * far * f.z), rim = 0.15 * s.k;
  if (s.round) { const l = Math.hypot(to.x, to.z), R = Math.max(0.02, s.hu - rim); if (l > R) { to.x *= R / l; to.z *= R / l; } } else { const X = Math.max(0.02, s.hu - rim), Z = Math.max(0.02, s.hv - rim); to.x = Math.max(-X, Math.min(X, to.x)); to.z = Math.max(-Z, Math.min(Z, to.z)); }
  w *= 1 - sm((to.distanceTo(A) - 0.96 * far) / (0.1 * far)); return w < 0.01 ? null : { w, to: to.applyMatrix4(new THREE.Matrix4().copy(s.F).invert()) };
}
