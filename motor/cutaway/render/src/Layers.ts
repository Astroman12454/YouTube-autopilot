/** CADA UNO EN SU ACETATO (29-12-2026, Luis, de los cinco pescando: «ahí hay muchos que atraviesan»). Con la gente muy junta, las cabezas, las alas de los sombreros, las colas y los codos se metían unos en otros y en pantalla salía el
 *  corte. En una serie cada personaje va dibujado en su hoja: el de delante tapa al de detrás y no se mezclan nunca. Aquí igual: quien va delante se acerca a la cámara encogiéndose a la vez alrededor del ojo, así que en pantalla queda
 *  clavado donde estaba, con el mismo tamaño y la misma pose, y lo único que cambia es quién tapa a quién.
 *  Se mira lo que se ve (un mapa de lejanía de cada persona, celdas de dos centímetros, en varios momentos del plano), se decide UNA vez por plano y solo actúa donde dos se cortan de verdad: un brazo por encima de los hombros o alguien
 *  que ya está entero delante no se tocan. Nadie pasa por delante de un mueble o de un plato que le tapaba. */
import * as THREE from "three";
import { headOf, how } from "./Framing";

type O = THREE.Object3D;
export type Grid = { u0: number; v0: number; q: number; nu: number; nv: number };
/** `w`: cuánto se acerca cada uno (logaritmo de la lejanía: con esa cuenta, acercarse encogiendo es restar) */
export type Layers = { o: O; w: number }[];
const NONE = 1e9, CELL = 0.022, EPS = 0.004, MOST = 0.42, CROSS = 5, NEAR_TIE = 0.05, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const mat = (m: THREE.Mesh) => (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.Material | undefined;
/** Quién es (el actor va dentro de su pieza del sitio). */
const whoIs = (o: O): string => { let w = ""; o.traverse((q) => { if (!w && q.userData.celActor) w = String(q.userData.who ?? "?"); }); return w || String(o.userData.who ?? o.userData.pieza ?? "?"); };
/** Las mallas que se ven de `o`: ni lo escondido, ni los halos, ni el contorno. */
export function skins(o: O, skip?: (q: O) => boolean, out: THREE.Mesh[] = []): THREE.Mesh[] {
  if (!o.visible || o.userData.noInk || skip?.(o)) return out; const m = o as THREE.Mesh, t = m.isMesh && !(m as THREE.InstancedMesh).isInstancedMesh && m.geometry?.attributes?.position ? mat(m) : undefined;
  if (t && t.visible && t.side !== THREE.BackSide && !(t.transparent && t.opacity < 0.5)) out.push(m); for (const c of o.children) skins(c, skip, out); return out;
}
/** Los cristales del sitio (el parabrisas, una ventanilla): no tapan, pero si alguien se adelanta a través de uno, la frente le sale sin el color del cristal, como un parche (31-12-2026, el taxista). */
function panes(scene: O, out: THREE.Mesh[] = []): THREE.Mesh[] { scene.traverseVisible((o) => { const m = o as THREE.Mesh, q = m.isMesh ? (m.geometry as THREE.PlaneGeometry) : undefined, t = q ? mat(m) : undefined; if (q?.type === "PlaneGeometry" && t?.transparent && t.opacity >= 0.06 && t.opacity < 0.5 && t.blending === THREE.NormalBlending && !(t as THREE.MeshBasicMaterial).map && Math.min(q.parameters.width, q.parameters.height) > 0.3 && Math.abs(m.matrixWorld.elements[10]) + Math.abs(m.matrixWorld.elements[8]) > 0.5) out.push(m); }); return out; }
/** Pinta los triángulos de `L` en la cuadrícula: `put(celda, lejanía)`. */
export function raster(L: THREE.Mesh[], view: THREE.Matrix4, g: Grid, put: (cell: number, z: number) => void) {
  const M = new THREE.Matrix4(), S = new THREE.Sphere();
  for (const m of L) {
    const a = m.geometry.attributes.position as THREE.BufferAttribute, ix = m.geometry.index, n = a.count; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); M.multiplyMatrices(view, m.matrixWorld);
    S.copy(m.geometry.boundingSphere!).applyMatrix4(M); const d = -S.center.z, near = Math.max(0.05, d - S.radius); if (d + S.radius < 0.05) continue; if (d > S.radius * 1.2 && ((S.center.x + S.radius) / near < g.u0 && (S.center.x + S.radius) / (d + S.radius) < g.u0 || (S.center.x - S.radius) / near > g.u0 + g.nu * g.q && (S.center.x - S.radius) / (d + S.radius) > g.u0 + g.nu * g.q)) continue;
    const e = M.elements, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), d1 = -(e[2] * x + e[6] * y + e[10] * z + e[14]); Z[i] = d1; if (d1 > 0.05) { X[i] = ((e[0] * x + e[4] * y + e[8] * z + e[12]) / d1 - g.u0) / g.q; Y[i] = ((e[1] * x + e[5] * y + e[9] * z + e[13]) / d1 - g.v0) / g.q; } }
    const spot = (x: number, y: number, z: number) => { const i = Math.floor(x), j = Math.floor(y); if (i >= 0 && j >= 0 && i < g.nu && j < g.nv) put(j * g.nu + i, z); }, tot = ix ? ix.count : n, r = m.geometry.drawRange, end = Math.min(tot, r.start + r.count);
    for (let t = r.start; t + 2 < end; t += 3) { const i = ix ? ix.getX(t) : t, j = ix ? ix.getX(t + 1) : t + 1, k = ix ? ix.getX(t + 2) : t + 2; if (Z[i] <= 0.05 || Z[j] <= 0.05 || Z[k] <= 0.05) continue;
      const x0 = Math.min(X[i], X[j], X[k]), x1 = Math.max(X[i], X[j], X[k]), y0 = Math.min(Y[i], Y[j], Y[k]), y1 = Math.max(Y[i], Y[j], Y[k]); if (x1 < 0 || y1 < 0 || x0 >= g.nu || y0 >= g.nv) continue;
      if (x1 - x0 < 1.2 && y1 - y0 < 1.2) { spot((X[i] + X[j] + X[k]) / 3, (Y[i] + Y[j] + Y[k]) / 3, (Z[i] + Z[j] + Z[k]) / 3); continue; }
      const A = (X[j] - X[i]) * (Y[k] - Y[i]) - (X[k] - X[i]) * (Y[j] - Y[i]); if (Math.abs(A) < 1e-6) continue; const a0 = Math.max(0, Math.floor(x0)), a1 = Math.min(g.nu - 1, Math.floor(x1)), b0 = Math.max(0, Math.floor(y0)), b1 = Math.min(g.nv - 1, Math.floor(y1)), wi = 1 / Z[i], wj = 1 / Z[j], wk = 1 / Z[k];
      for (let v = b0; v <= b1; v++) for (let u = a0; u <= a1; u++) { const px = u + 0.5, py = v + 0.5, bj = ((px - X[i]) * (Y[k] - Y[i]) - (X[k] - X[i]) * (py - Y[i])) / A, bk = ((X[j] - X[i]) * (py - Y[i]) - (px - X[i]) * (Y[j] - Y[i])) / A; if (bj < -1e-4 || bk < -1e-4 || bj + bk > 1.0001) continue; put(v * g.nu + u, 1 / (wi * (1 - bj - bk) + wj * bj + wk * bk)); } }
  }
}
/** EL BRAZO DE ATRÁS DE UN ABRAZO, EN SU SITIO (1-1-2027): con cada uno entero en su hoja, el brazo que rodea la espalda del otro se dibujaba por delante de su pecho. Ese brazo (Gestures.DUO.hug → `rear`) no cuenta al mirar quién va
 *  delante y, al adelantar a su dueño, se queda donde estaba: detrás del otro. */
export function rearArms(o: O): O[] {
  const out: O[] = []; o.traverse((q) => { const sd = (q.userData.rig as { torso?: O } | undefined)?.torso?.userData.rear as number | undefined; if (!sd) return; const a = (q.userData.arms as ({ sh?: O } | undefined)[] | undefined)?.find((v) => v?.sh && (v.sh.position.x < 0 ? -1 : 1) === sd)?.sh; if (a) out.push(a); }); return out;
}
/** Las piezas sueltas y pequeñas que van con alguien (la chapa del pecho, unas chanclas, la silla plegable): se mueven con él. */
function withHim(scene: O, g: O, folk: Set<O>): O[] {
  const B = new THREE.Box3(), out: O[] = []; for (const o of scene.children) { if (o === g || folk.has(o) || !o.visible || !o.userData.pieza || o.userData.plano || o.userData.going || Math.hypot(o.position.x - g.position.x, o.position.z - g.position.z) > 0.3) continue; let away = false, own = false; o.traverse((m) => { away ||= !!m.userData.mergedAway; own ||= !!m.userData.merged; }); if (away && !own) continue; B.setFromObject(o); if (!B.isEmpty() && B.max.x - B.min.x < 0.9 && B.max.z - B.min.z < 0.9) out.push(o); }
  return out;
}
/** Lo que se cruzan dos, sumado de todos los momentos mirados. `a`: lo que tendría que acercarse el primero para quedar entero delante; `b`: el segundo; `cut`: cuántas celdas de corte se ven. */
type Pair = { hist: Uint32Array; n: number; cut: number; /** celdas de la cara del primero y del segundo que tapa el otro si va delante */ fa: number; fb: number };
const BINS = 480, SPAN = 1.2, bin = (x: number) => Math.max(0, Math.min(BINS - 1, Math.floor(((x + SPAN) / (2 * SPAN)) * BINS))), edge = (i: number) => (i / BINS) * 2 * SPAN - SPAN;
/** Lo más grande de la cuenta, sin las cuatro celdas más raras. */
const topOf = (h: Uint32Array, skip = 4) => { let k = 0; for (let i = BINS - 1; i >= 0; i--) if ((k += h[i]) > skip) return edge(i + 1); return -SPAN; }, lowOf = (h: Uint32Array, skip = 4) => { let k = 0; for (let i = 0; i < BINS; i++) if ((k += h[i]) > skip) return edge(i); return SPAN; };
/** El reparto en hojas que menos caras tapa y menos acerca a nadie: `need[i][j]`, lo que i tiene que ganarle a j para taparlo entero (`NaN`: no se cruzan en pantalla); `allow[i]`, hasta dónde puede acercarse sin pasar por delante
 *  de algo del sitio; `hide[i][j]`, qué parte de la cara de j tapa i si va delante (la del protagonista cuenta por tres). */
export function stack(need: number[][], allow: number[], hide?: number[][]): number[] | null {
  const n = allow.length; let best: number[] | null = null, cost = Infinity; const w = new Array<number>(n).fill(0), used = new Array<boolean>(n).fill(false), back: number[] = [];
  const go = (sum: number) => { if (sum >= cost - 1e-9) return; if (back.length === n) { cost = sum; best = w.slice(); return; } for (let i = 0; i < n; i++) { if (used[i]) continue; let s = 0, h = 0; for (const j of back) if (!Number.isNaN(need[i][j])) { s = Math.max(s, w[j] + need[i][j] + EPS); h += hide?.[i][j] ?? 0; } if (s > allow[i]) continue; used[i] = true; w[i] = s; back.push(i); go(sum + 1.5 * s + h); back.pop(); used[i] = false; w[i] = 0; } };
  go(0); return best;
}
/** Lo que se cruza en pantalla cada pareja, mirado en los segundos `T`. */
function look(scene: O, c: THREE.PerspectiveCamera, folk: () => O[], T: number[], at: (u: number) => void) {
  const pairs = new Map<string, Pair>(), seen = new Map<number, O>(), P = V(), maps: { g: Grid; view: THREE.Matrix4; Z: Map<number, Float32Array>; u: number }[] = [], face = new Map<number, number>();
  for (const u of T) { at(u); scene.updateMatrixWorld(true); c.updateMatrixWorld(true); const view = c.matrixWorldInverse.copy(c.matrixWorld).invert().clone(), F = folk(); if (F.length < 2) continue; const far = new Set(F.flatMap(rearArms)); const e = c.projectionMatrix.elements, win = [(-1 + e[8]) / e[0], (1 + e[8]) / e[0], (-1 + e[9]) / e[5], (1 + e[9]) / e[5]];
    const box = F.map((o) => { const L = skins(o, (q) => far.has(q)), b = new THREE.Box3(), t = new THREE.Box3(); for (const m of L) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); b.union(t.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld)); } let r = [9, -9, 9, -9], d = 0; for (let i = 0; i < 8; i++) { P.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(view); const z = Math.max(0.05, -P.z); d += z / 8; r = [Math.min(r[0], P.x / z), Math.max(r[1], P.x / z), Math.min(r[2], P.y / z), Math.max(r[3], P.y / z)]; } return { o, L, d, r: [Math.max(win[0], r[0]), Math.min(win[1], r[1]), Math.max(win[2], r[2]), Math.min(win[3], r[3])] }; }).filter((q) => q.L.length && q.r[1] > q.r[0] && q.r[3] > q.r[2]);
    const hit = (a: number[], b: number[]) => a[0] < b[1] && b[0] < a[1] && a[2] < b[3] && b[2] < a[3], close = box.filter((q) => box.some((v) => v !== q && hit(q.r, v.r) && Math.abs(q.d - v.d) < 1.1)); if (close.length < 2) continue;
    const mid = close.map((q) => q.d).sort((a, b) => a - b)[close.length >> 1], R = close.reduce((a, q) => [Math.min(a[0], q.r[0]), Math.max(a[1], q.r[1]), Math.min(a[2], q.r[2]), Math.max(a[3], q.r[3])], [9, -9, 9, -9]), cell = Math.max(CELL / mid, (R[1] - R[0]) / 220, (R[3] - R[2]) / 320), g: Grid = { u0: R[0], v0: R[2], q: cell, nu: Math.ceil((R[1] - R[0]) / cell), nv: Math.ceil((R[3] - R[2]) / cell) }, Z = new Map<number, Float32Array>(), C = new Map<number, [number, number, number]>();
    for (const q of close) { const h = headOf(q.o); if (h) { const k = h.getWorldScale(V()).x; h.localToWorld(P.set(0, 0.26, 0)).applyMatrix4(view); const d = -P.z, r0 = (0.34 * k) / d / g.q; if (d > 0.1) { C.set(q.o.id, [(P.x / d - g.u0) / g.q, (P.y / d - g.v0) / g.q, r0 * r0]); face.set(q.o.id, (face.get(q.o.id) ?? 0) + Math.PI * r0 * r0); } }
 const z = new Float32Array(g.nu * g.nv).fill(NONE); raster(q.L, view, g, (i, d) => { if (d < z[i]) z[i] = d; }); Z.set(q.o.id, z); seen.set(q.o.id, q.o); }
    const ids = [...Z.keys()]; for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) { const za = Z.get(ids[a])!, zb = Z.get(ids[b])!, k = ids[a] < ids[b] ? `${ids[a]}|${ids[b]}` : `${ids[b]}|${ids[a]}`, s = ids[a] < ids[b] ? 1 : -1, q = pairs.get(k) ?? { hist: new Uint32Array(BINS), n: 0, cut: 0, fa: 0, fb: 0 }, ca = C.get(s > 0 ? ids[a] : ids[b]), cb = C.get(s > 0 ? ids[b] : ids[a]); let cut = 0, n = 0;
      for (let v = 0; v < g.nv; v++) for (let x = 0; x < g.nu; x++) { const i = v * g.nu + x; if (za[i] === NONE || zb[i] === NONE) continue; n++; const m = za[i] - zb[i]; q.hist[bin(s * Math.log(za[i] / zb[i]))]++; if (ca && (x + 0.5 - ca[0]) ** 2 + (v + 0.5 - ca[1]) ** 2 < ca[2]) q.fa++; if (cb && (x + 0.5 - cb[0]) ** 2 + (v + 0.5 - cb[1]) ** 2 < cb[2]) q.fb++; for (const j of [x + 1 < g.nu ? i + 1 : -1, v + 1 < g.nv ? i + g.nu : -1]) if (j >= 0 && za[j] !== NONE && zb[j] !== NONE) { const m2 = za[j] - zb[j]; if (m * m2 < 0 && Math.abs(m) + Math.abs(m2) < NEAR_TIE) cut++; } }
      if (n) { q.n += n; q.cut = Math.max(q.cut, cut); pairs.set(k, q); } }
    maps.push({ g, view, Z, u }); }
  return { pairs, seen, maps, face };
}
/** Cuántas parejas se cortan a la vista (para medir). */
export const crossings = (scene: O, c: THREE.PerspectiveCamera, folk: () => O[], T: number[], at: (u: number) => void): number => [...look(scene, c, folk, T, at).pairs.values()].filter((q) => q.cut >= CROSS).length;
/** Quién va en qué hoja en este plano. `at(u)` lo pone todo como en el segundo `u`; `folk`: la gente que se ve entonces. Vacío si nadie se corta con nadie. */
export function layersOf(scene: O, c: THREE.PerspectiveCamera, folk: () => O[], T: number[], at: (u: number) => void): Layers {
  const { pairs, seen, maps, face } = look(scene, c, folk, T, at), hides = new Map<number, Uint32Array>(), size = new Map<number, number>(), bad = [...pairs].filter(([, q]) => q.cut >= CROSS); if (!bad.length) return [];
  // los que se cruzan en pantalla con alguno de los que se cortan van en la misma cuenta
  const link = [...pairs].map(([k]) => k.split("|").map(Number)), out: Layers = [], todo = new Set(bad.flatMap(([k]) => k.split("|").map(Number)));
  while (todo.size) { const G = new Set([todo.values().next().value as number]); for (let more = true; more;) { more = false; for (const [a, b] of link) if (G.has(a) !== G.has(b)) { G.add(a); G.add(b); more = true; } } G.forEach((i) => todo.delete(i)); let ids = [...G]; if (ids.length > 8) { const near = new Set(bad.flatMap(([k]) => k.split("|").map(Number))); ids = ids.filter((i) => near.has(i)).slice(0, 8); }
    // hasta dónde puede acercarse cada uno sin pasar por delante de un plato, una mesa o un cristal que le tapaba
    const mates = new Map(ids.map((i) => [i, withHim(scene, seen.get(i)!, new Set(seen.values()))])), own = new Set([...mates.values()].flat()), all = new Set(seen.values()); ids.forEach((i) => { hides.set(i, new Uint32Array(BINS)); size.set(i, 0); });
    for (const m of maps) { if (!ids.some((i) => m.Z.has(i))) continue; at(m.u); scene.updateMatrixWorld(true); const F = new Float32Array(m.g.nu * m.g.nv).fill(NONE); raster([...skins(scene, (o) => all.has(o) || own.has(o) || !!o.userData.celActor || !!o.userData.drop), ...panes(scene)], m.view, m.g, (i, d) => { if (d < F[i]) F[i] = d; });
      for (const i of ids) { const z = m.Z.get(i), h = hides.get(i)!; if (!z) continue; for (let k = 0; k < z.length; k++) if (z[k] !== NONE) { size.set(i, size.get(i)! + 1); if (F[k] < z[k] - 0.01) h[bin(Math.log(z[k] / F[k]))]++; } } }
    const allow = ids.map((i) => Math.min(MOST, Math.max(0, lowOf(hides.get(i)!, Math.max(12, 0.05 * size.get(i)!))))), need = ids.map((i) => ids.map((j) => { if (i === j) return NaN; const q = pairs.get(i < j ? `${i}|${j}` : `${j}|${i}`); if (!q?.n) return NaN; return i < j ? topOf(q.hist) : -lowOf(q.hist); })), hide = ids.map((i) => ids.map((j) => { const q = i === j ? undefined : pairs.get(i < j ? `${i}|${j}` : `${j}|${i}`); return q?.n ? ((i < j ? q.fb : q.fa) / Math.max(1, face.get(j) ?? 1)) * (whoIs(seen.get(j)!) === "hero" ? 3 : 1) : 0; }));
    // si no hay reparto posible, se suelta primero la pareja que menos se corta
    const loose = bad.map(([k, q]) => ({ p: k.split("|").map(Number), cut: q.cut })).filter((q) => G.has(q.p[0])).sort((a, b) => a.cut - b.cut); let w = stack(need, allow, hide);
    for (const { p } of loose) { if (w) break; const [a, b] = p.map((i) => ids.indexOf(i)); if (a < 0 || b < 0) continue; need[a][b] = need[b][a] = NaN; w = stack(need, allow, hide); }
    ids.forEach((i, k) => { if (w && w[k] > 1e-4) for (const o of [seen.get(i)!, ...mates.get(i)!]) if (!out.some((q) => q.o === o)) out.push({ o, w: w[k] }); }); how(`hojas: ${ids.map((i, k) => `${whoIs(seen.get(i)!)}${w ? ` ${w[k].toFixed(3)}` : " ?"} (hasta ${allow[k].toFixed(2)})`).join(", ")}`); }
  return out;
}
/** Pone a cada uno en su hoja justo antes de dibujar; devuelve cómo dejarlo todo como estaba. */
export function onSheets(L: Layers | undefined, c: THREE.PerspectiveCamera): () => void {
  if (!L?.length) return () => {}; const eye = c.getWorldPosition(V()), back = L.map(({ o }) => ({ o, p: o.position.clone(), s: o.scale.clone() }));
  for (const { o, w } of L) { const k = Math.exp(-w), e = o.parent ? o.parent.worldToLocal(eye.clone()) : eye; o.position.sub(e).multiplyScalar(k).add(e); o.scale.multiplyScalar(k); o.updateMatrixWorld(true);
    for (const a of rearArms(o)) { const f = a.parent!.worldToLocal(eye.clone()); back.push({ o: a, p: a.position.clone(), s: a.scale.clone() }); a.position.sub(f).divideScalar(k).add(f); a.scale.divideScalar(k); a.updateMatrixWorld(true); } }
  return () => back.forEach(({ o, p, s }) => { o.position.copy(p); o.scale.copy(s); o.updateMatrixWorld(true); });
}
