/** ROPA DE CAMA (26-12-2026, tarde, repasando los vídeos ya publicados: en «I CAN'T SLEEP» la cama era un cajón azul con cuatro rombos, y él, un busto asomado por detrás). En una serie la
 *  cama se dibuja con la colcha en cuesta hacia el público, el bulto de quien duerme, los dos picos de los pies y la tela que cae en pliegues. Aquí está esa tela, para todas las camas:
 *   - `quilt`: la colcha entera (lo de arriba con sus bultos y la caída por los pies y los lados), a cuadros, a rayas o lisa con lunares, según el vídeo (Town.ts);
 *   - `field`: un trozo de tela con el mismo dibujo (el bulto de quien se mete en la cama, Pieces8.bedTuck);
 *   - `fold`: el embozo de la sábana, vuelto sobre la colcha; `pillow`: la almohada, con sus cuatro picos.
 *  Todo son funciones puras: la misma cama, igual en todos los fotogramas; lo único que se mueve son los pies. */
import * as THREE from "three";
import { softMaterial } from "./Cel";
import { tint } from "./Pieces7";
import { TOWN } from "./Town";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
const WHITE = 0xfbfaf6, PI = Math.PI;
const hump = (v: number, m: number, r: number) => Math.exp(-(((v - m) / r) ** 2)), clamp = (v: number) => Math.min(1, Math.max(0, v)), ease = (a: number, b: number, v: number) => { const u = clamp((v - a) / (b - a)); return u * u * (3 - 2 * u); };
const mix = (a: number, b: number, u: number) => new THREE.Color(a).lerp(new THREE.Color(b), u).getHex();

export interface QuiltO {
  /** ancho de la cama, y de dónde a dónde va la colcha (de la cabeza a los pies) */ w: number; z0: number; z1: number;
  /** alto en la cabeza y en los pies (en cuesta, se ve entera desde delante) */ y0: number; y1: number;
  /** hasta dónde cae */ low: number; c: number;
  /** quién hay debajo: dónde y de qué tamaño */ bodies?: [number, number][];
  /** 0 a cuadros · 1 a rayas · 2 lisa con lunares; sin él, la que le toque al vídeo */ style?: number;
  /** manta doblada a los pies, de esta a esta z */ band?: [number, number];
}
/** Qué dibujo lleva: cada vídeo el suyo, y siempre el mismo para el mismo color dentro del vídeo. */
export const quiltStyle = (c: number, style?: number) => style ?? (((TOWN.seed >>> 3) + (c >> 4) + (c >> 13)) >>> 0) % 3;

/** El dibujo de la tela: de qué color va cada punto de la colcha vista desde arriba. */
export function pattern(o: QuiltO) {
  const a = o.w / 2 + 0.05, st = quiltStyle(o.c, o.style), L = o.z1 - o.z0, cols = Math.max(3, Math.round((2 * a) / (st === 1 ? 0.21 : 0.33)) | 1), rows = Math.max(2, Math.round(L / 0.33));
  const light = mix(o.c, 0xffffff, 0.24), deep = tint(o.c, 0.8), cream = mix(o.c, 0xfff6e2, 0.72), at = (i: number, j: number) => (st === 2 ? o.c : st === 1 ? (i % 2 ? light : o.c) : (i + j) % 2 === 0 ? o.c : (i * 5 + j * 3) % 7 === 0 ? cream : (i + 2 * j) % 3 === 0 ? deep : light);
  const col = (x: number) => Math.min(cols - 1, Math.max(0, Math.floor(((x + a) / (2 * a)) * cols))), row = (z: number) => Math.min(rows - 1, Math.max(0, Math.floor(((z - o.z0) / L) * rows)));
  const cloth = (x: number, z: number) => { if (o.band && z > o.band[0] && z < o.band[1]) { const u = (z - o.band[0]) / (o.band[1] - o.band[0]); return u > 0.12 && u < 0.24 || u > 0.76 && u < 0.88 ? light : deep; } return at(col(x), row(z)); };
  // por dónde pasan las costuras: la malla se corta ahí y el dibujo sale limpio
  const xs = [...Array(cols + 1)].map((_, i) => -a + (i * 2 * a) / cols), zs = [...Array(rows + 1)].map((_, j) => o.z0 + (j * L) / rows); if (o.band) for (const u of [0, 0.12, 0.24, 0.76, 0.88, 1]) zs.push(o.band[0] + u * (o.band[1] - o.band[0]));
  return { a, cols, rows, st, light, deep, cloth, at, xs, zs: zs.sort((p, q) => p - q) };
}
/** Líneas de la malla: las costuras y, entre medias, las que hagan falta para que la curva sea suave. */
function lines(cuts: number[], from: number, to: number, step: number): number[] {
  const C = [from, ...cuts.filter((v) => v > from + 0.004 && v < to - 0.004), to], out: number[] = [];
  for (let i = 0; i + 1 < C.length; i++) { const n = Math.max(1, Math.round((C[i + 1] - C[i]) / step)); for (let j = 0; j < n; j++) out.push(C[i] + ((C[i + 1] - C[i]) * j) / n); } out.push(to); return out;
}
/** Una malla con varios colores: los mismos vértices, y cada color con sus triángulos. */
function sheet(k: O, g: O, pos: number[], quads: [number, number, number, number, number][], both = false): { meshes: THREE.Mesh[]; base: THREE.BufferGeometry } {
  const base = new THREE.BufferGeometry(); base.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); base.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  base.setIndex(quads.flatMap(([a, b, c, d]) => [a, b, c, b, d, c])); base.computeVertexNormals(); const by = new Map<number, number[]>(); quads.forEach(([a, b, c, d, q]) => { let L = by.get(q); if (!L) by.set(q, (L = [])); L.push(a, b, c, b, d, c); });
  const meshes = [...by].map(([color, idx]) => { const q = new THREE.BufferGeometry(); q.setAttribute("position", base.attributes.position); q.setAttribute("normal", base.attributes.normal); q.setAttribute("uv", base.attributes.uv); q.setIndex(idx); const m = k.mesh(q, color, 0, 0, 0, 0, g) as THREE.Mesh; if (both) { m.material = (m.material as THREE.Material).clone(); m.material.side = THREE.DoubleSide; } return m; });
  return { meshes, base };
}
/** Un trozo de tela sobre la cama, con el dibujo de la colcha. */
export function field(k: O, g: O, o: QuiltO, x0: number, x1: number, z0: number, z1: number, Y: (x: number, z: number) => number, step = 0.05): THREE.Mesh[] {
  const P = pattern(o), X = lines(P.xs, x0, x1, step), Z = lines(P.zs, z0, z1, step), pos: number[] = [], Q: [number, number, number, number, number][] = [], n = X.length;
  Z.forEach((z) => X.forEach((x) => pos.push(x, Y(x, z), z))); for (let j = 0; j + 1 < Z.length; j++) for (let i = 0; i + 1 < n; i++) Q.push([j * n + i, (j + 1) * n + i, j * n + i + 1, (j + 1) * n + i + 1, P.cloth((X[i] + X[i + 1]) / 2, (Z[j] + Z[j + 1]) / 2)]);
  return sheet(k, g, pos, Q, true).meshes;
}

/** LA COLCHA. Devuelve el alto de la tela en cada punto (para poner encima el embozo o lo que sea). */
export function quilt(k: O, g: O, o: QuiltO): (x: number, z: number) => number {
  const P = pattern(o), { a } = P, L = o.z1 - o.z0, rc = 0.15, r = 0.085, bodies = o.bodies ?? [], fine = bodies.length ? 0.026 : 0.045;
  const half = (z: number) => (z < o.z1 - rc ? a : a - rc + Math.sqrt(Math.max(0, rc * rc - (z - o.z1 + rc) ** 2)));
  // el bulto: el pecho y la barriga, las piernas más bajas y los dos pies de punta. `s`: cuánto se han movido los pies
  const zf = o.z1 - 0.31, dome = (x: number, z: number, rx: number, rz: number) => { const d = (x / rx) ** 2 + (z / rz) ** 2; return d >= 1 ? 0 : (1 - d) ** 1.6; }, both = (p: number, q: number) => Math.pow(p ** 5 + q ** 5, 0.2);   // juntar dos bultos sin que quede un filo entre ellos
  const bulk = (x: number, z: number, s: number) => { let h = 0; for (const [bx, q] of bodies) { const chest = 1 - ease(o.z0 + 0.12 * L, o.z0 + 0.5 * L, z), body = (0.105 + 0.035 * chest) * q * hump(x, bx, (0.25 + 0.1 * chest) * q); let feet = 0; for (const f of [-1, 1]) feet = both(feet, 0.2 * q * dome(x - bx - f * 0.125 * q - s * (0.03 + 0.012 * f), z - zf - 0.02 * f * s, 0.175 * q, 0.21)); h = both(h, both(body, feet)); } return h * ease(0, 0.16, a - Math.abs(x)) * ease(0, 0.15, o.z1 - z); };
  const Y = (x: number, z: number, s = 0) => o.y0 + (o.y1 - o.y0) * ease(-0.25, 1.05, (z - o.z0) / L) + bulk(x, z, s);
  const Z = [...lines(P.zs, o.z0, o.z1 - rc, fine).slice(0, -1), ...[...Array(7)].map((_, j) => o.z1 - rc + rc * Math.sin((j / 6) * (PI / 2)))], U = lines(P.xs.map((x) => x / a), -1, 1, fine / a), n = U.length, m = Z.length, pos: number[] = [], Q: [number, number, number, number, number][] = [];
  Z.forEach((z) => U.forEach((u) => pos.push(u * half(z), Y(u * half(z), z), z))); for (let j = 0; j + 1 < m; j++) for (let i = 0; i + 1 < n; i++) Q.push([j * n + i, (j + 1) * n + i, j * n + i + 1, (j + 1) * n + i + 1, P.cloth(((U[i] + U[i + 1]) / 2) * a, (Z[j] + Z[j + 1]) / 2)]);
  // la caída: por el lado izquierdo, los pies y el lado derecho, en pliegues que se abren hacia abajo
  const edge: { v: number; nx: number; nz: number; q: number }[] = [], push = (v: number, nx: number, nz: number) => { const e = edge[edge.length - 1], q = e ? e.q + Math.hypot(pos[v * 3] - pos[e.v * 3], pos[v * 3 + 2] - pos[e.v * 3 + 2]) : 0; edge.push({ v, nx, nz, q }); }, turnAt = (z: number) => (z <= o.z1 - rc ? 0 : Math.asin(clamp((z - o.z1 + rc) / rc)));
  for (let j = 0; j < m; j++) { const f = turnAt(Z[j]); push(j * n, -Math.cos(f), Math.sin(f)); } for (let i = 1; i < n - 1; i++) push((m - 1) * n + i, 0, 1); for (let j = m - 1; j >= 0; j--) { const f = turnAt(Z[j]); push(j * n + n - 1, Math.cos(f), Math.sin(f)); }
  const wave = (q: number) => 0.5 + 0.5 * Math.sin(q * 17.5 + 1.5 * Math.sin(q * 5.3) + 0.7), rowsD = 9, sideOf = (e: { v: number }) => Math.floor(e.v / n);
  const drop = (e: (typeof edge)[0], h: number, lift = 0): [number, number, number] => { const y = pos[e.v * 3 + 1], H = y - o.low - 0.028 * wave(e.q + 0.05) + r * (PI / 2 - 1), d = h * H, bend = Math.min(d / r, PI / 2), out = r * Math.sin(bend) + (0.012 + (0.022 + 0.044 * e.nz) * wave(e.q)) * ease(0.12, 1, h) + lift /* por los lados, pliegues más cortos: ahí va la mesilla */; return [pos[e.v * 3] + e.nx * out, y - r * (1 - Math.cos(bend)) - Math.max(0, d - r * (PI / 2)), pos[e.v * 3 + 2] + e.nz * out]; };
  const D0 = pos.length / 3; edge.forEach((e) => { for (let j = 1; j <= rowsD; j++) pos.push(...drop(e, j < rowsD - 1 ? (j / (rowsD - 1)) * 0.86 : j === rowsD - 1 ? 0.862 : 1)); });
  const id = (i: number, j: number) => (j === 0 ? edge[i].v : D0 + i * rowsD + j - 1), xOf = (v: number) => pos[v * 3], zOf = (v: number) => pos[v * 3 + 2];
  for (let i = 0; i + 1 < edge.length; i++) { const A = edge[i], B = edge[i + 1], foot = sideOf(A) === m - 1 && sideOf(B) === m - 1, x = (xOf(A.v) + xOf(B.v)) / 2, z = (zOf(A.v) + zOf(B.v)) / 2, band = !!o.band && z > o.band[0] && z < o.band[1] && !foot; const main = foot ? P.at(Math.min(P.cols - 1, Math.max(0, Math.floor(((x + a) / (2 * a)) * P.cols))), P.rows) : band ? P.cloth(0, z) : P.st === 1 ? o.c : P.at(x < 0 ? -1 + P.cols * 2 : P.cols, Math.max(0, Math.floor(((z - o.z0) / L) * P.rows)));
    for (let j = 0; j < rowsD; j++) Q.push([id(i, j), id(i, j + 1), id(i + 1, j), id(i + 1, j + 1), j === rowsD - 1 ? (P.st === 2 ? P.light : P.deep) : main]); }
  const { meshes, base } = sheet(k, g, pos, Q); void meshes;
  // los pies no paran quietos: un vaivén corto cada poco (solo cambian los puntos de alrededor)
  if (bodies.length) { const near: number[] = []; for (let v = 0; v < D0; v++) if (zOf(v) > zf - 0.32 && zOf(v) < o.z1 - 0.02) near.push(v); const p = base.attributes.position as THREE.BufferAttribute;
    k.ups.push((t: number) => { const s = Math.sin(t * 5.2) * ease(0.25, 0.8, Math.sin(t * 0.9 + bodies[0][0])); near.forEach((v) => p.setY(v, Y(p.getX(v), p.getZ(v), s))); p.needsUpdate = true; base.computeVertexNormals(); }); }
  // los pliegues de la caída, como se dibujan: una sombra en punta que sube desde el borde por cada hueco y, entre medias, un trazo corto que nace en el canto
  const F = edge.filter((e) => sideOf(e) === m - 1), ribbon = (e: (typeof edge)[0], h0: number, h1: number, wide: (u: number) => number, bend: number, lift: number) => { const pt: number[] = [], ix: number[] = [], N = 10; for (let j = 0; j <= N; j++) { const u = j / N, [x, y, z] = drop(e, h0 + (h1 - h0) * u, lift), wd = wide(u), sw = bend * u * u; pt.push(x - wd + sw, y, z, x + wd + sw, y, z); if (j < N) (h1 > h0 ? ix.push(2 * j, 2 * j + 2, 2 * j + 1, 2 * j + 1, 2 * j + 2, 2 * j + 3) : ix.push(2 * j, 2 * j + 1, 2 * j + 2, 2 * j + 1, 2 * j + 3, 2 * j + 2)); } const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(pt, 3)); q.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pt.length / 3) * 2), 2)); q.setIndex(ix); q.computeVertexNormals(); return q; };
  const shade = new THREE.MeshBasicMaterial({ color: 0x1c1650, transparent: true, opacity: 0.2, depthWrite: false }); for (let i = 1, s = 0; i + 1 < F.length; i++) { const w0 = wave(F[i].q); if (w0 >= wave(F[i - 1].q) || w0 > wave(F[i + 1].q)) continue; const m2 = new THREE.Mesh(ribbon(F[i], 0.858, 0.34 - 0.16 * Math.sin(s * 2.3 + 1), (u) => 0.048 * Math.pow(1 - u, 0.8), 0.03 * (s % 2 ? 1 : -1), 0.008), shade); m2.castShadow = m2.receiveShadow = false; g.add(m2); s++; }
  const n2 = Math.max(3, Math.round(o.w / 0.5)); for (let s = 0; s < n2; s++) { const e = F[Math.min(F.length - 1, Math.round(((s + 0.5 + 0.22 * Math.sin(s * 2.7)) / n2) * (F.length - 1)))], q = k.mesh(ribbon(e, 0.1, 0.4 + 0.18 * Math.sin(s * 4.1 + 1), (u) => 0.0055 * Math.pow(1 - u, 0.6), 0.03 * (s % 2 ? 1 : -1), 0.006), tint(o.c, 0.56), 0, 0, 0, 0, g) as THREE.Mesh; q.material = softMaterial(q.material as THREE.Material); q.castShadow = false; }
  if (P.st === 2) { const dot = new THREE.CircleGeometry(0.042, 18), up = new THREE.Vector3(0, 0, 1), N = new THREE.Vector3(); for (let j = 0; j < P.rows; j++) for (let i = 0; i < P.cols; i++) { const x = -a + ((i + 0.5 + (j % 2 ? 0.25 : -0.25)) * 2 * a) / P.cols, z = o.z0 + ((j + 0.5) * L) / P.rows; if (Math.abs(x) > a - 0.1 || o.band && z > o.band[0] - 0.05 && z < o.band[1] + 0.05 || bodies.some(([bx]) => Math.abs(x - bx) < 0.3 && z > zf - 0.24)) continue; const e = 0.02; N.set(Y(x - e, z) - Y(x + e, z), 2 * e, Y(x, z - e) - Y(x, z + e)).normalize(); const d = k.mesh(dot, P.light, x + N.x * 0.004, Y(x, z) + N.y * 0.004, z + N.z * 0.004, 0, g) as THREE.Mesh; d.quaternion.setFromUnitVectors(up, N); d.castShadow = false; } }
  return (x, z) => Y(x, z);
}

/** El embozo: la sábana vuelta sobre la colcha, que sigue el bulto del cuerpo y cae un poco por los lados. */
export function fold(k: O, g: O, w: number, z: number, Y: (x: number, z: number) => number, c = WHITE, wide = 0.125) {
  const a = w / 2 + 0.07, over = 0.16, r = 0.09, n = 64, ring = 14, pos: number[] = [], idx: number[] = [], E = a + over;
  for (let i = 0; i <= n; i++) { const s = -E + (2 * E * i) / n, d = Math.max(0, Math.abs(s) - a), sg = Math.sign(s), bend = Math.min(d / r, PI / 2), x = sg * (Math.min(Math.abs(s), a) + r * Math.sin(bend)), y = Y(Math.max(-a + 0.02, Math.min(a - 0.02, s)), z) + 0.012 - r * (1 - Math.cos(bend)) - Math.max(0, d - r * (PI / 2)), nx = sg * Math.sin(bend), ny = Math.cos(bend), wd = wide * (1 + 0.07 * Math.sin(s * 7.3 + 0.6) + 0.05 * Math.sin(s * 15.1)), th = 0.034 + 0.006 * Math.sin(s * 9.7);
    for (let j = 0; j < ring; j++) { const q = (j / ring) * PI * 2, cz = Math.sign(Math.cos(q)) * Math.pow(Math.abs(Math.cos(q)), 0.7) * wd, cn = Math.sign(Math.sin(q)) * Math.pow(Math.abs(Math.sin(q)), 0.7) * th; pos.push(x + nx * cn, y + ny * cn, z + cz); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < ring; j++) { const A = i * ring + j, B = i * ring + ((j + 1) % ring); idx.push(A, A + ring, B, B, A + ring, B + ring); }
  for (const [i, f] of [[0, 1], [n, -1]] as const) for (let j = 1; j + 1 < ring; j++) idx.push(i * ring, i * ring + (f > 0 ? j : j + 1), i * ring + (f > 0 ? j + 1 : j));
  const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); q.setIndex(idx); q.computeVertexNormals(); return k.mesh(q, c, 0, 0, 0, 0, g) as THREE.Mesh;
}

const PILLOWS = new Map<string, THREE.BufferGeometry>();
/** Almohada de pie, de cara a +z, centrada: los lados un poco metidos, los cuatro picos salidos y la barriga llena. */
export function pillowGeo(w: number, h: number, d: number): THREE.BufferGeometry {
  const key = [w, h, d].map((v) => v.toFixed(3)).join("|"); if (PILLOWS.has(key)) return PILLOWS.get(key)!; const n = 26, pos: number[] = [], idx: number[] = [];
  for (const f of [1, -1]) { const at = pos.length / 3; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = Math.sin(((i / n) * 2 - 1) * (PI / 2)), v = Math.sin(((j / n) * 2 - 1) * (PI / 2)), x = u * (w / 2) * (1 - 0.075 * (1 - v * v)) * (1 - 0.05 * Math.pow(Math.abs(u * v), 6)), y = v * (h / 2) * (1 - 0.11 * (1 - u * u)) * (1 - 0.07 * Math.pow(Math.abs(u * v), 6)); pos.push(x, y, f * (d / 2) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 3)), 0.5) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v), 3)), 0.5)); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = at + j * (n + 1) + i, b = a + 1, c = a + n + 1, e = c + 1; f > 0 ? idx.push(a, b, c, b, e, c) : idx.push(a, c, b, b, c, e); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); PILLOWS.set(key, g); return g;
}
/** La almohada con sus arrugas: dos trazos cortos en cada pico. */
export function pillow(k: O, g: O, w: number, h: number, d: number, c = WHITE): THREE.Mesh {
  const m = k.mesh(pillowGeo(w, h, d), c, 0, 0, 0, 0, g) as THREE.Mesh, ink = mix(c, 0x6a6f92, 0.42), Zf = (x: number, y: number) => { const u = Math.min(0.98, Math.abs(x) / (w / 2)), v = Math.min(0.98, Math.abs(y) / (h / 2)); return (d / 2) * Math.sqrt((1 - u ** 3) * (1 - v ** 3)) + 0.006; };
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const [q, len] of [[0.36, 0.17], [0.78, 0.12]]) { const x0 = sx * w * 0.43, y0 = sy * h * 0.4, dx = -sx * Math.cos(q), dy = -sy * Math.sin(q), pt: number[] = [], ix: number[] = [], N = 7; for (let j = 0; j <= N; j++) { const u = j / N, x = x0 + dx * len * u * Math.min(1, w / 0.8), y = y0 + dy * len * u * Math.min(1, w / 0.8), wd = 0.0075 * Math.pow(1 - u, 0.6); pt.push(x - dy * wd, y + dx * wd, Zf(x, y), x + dy * wd, y - dx * wd, Zf(x, y)); if (j < N) ix.push(2 * j, 2 * j + 1, 2 * j + 2, 2 * j + 1, 2 * j + 3, 2 * j + 2, 2 * j, 2 * j + 2, 2 * j + 1, 2 * j + 1, 2 * j + 2, 2 * j + 3); }
    const s = new THREE.BufferGeometry(); s.setAttribute("position", new THREE.Float32BufferAttribute(pt, 3)); s.setAttribute("normal", new THREE.Float32BufferAttribute(pt.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3)); s.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pt.length / 3) * 2), 2)); s.setIndex(ix); (k.mesh(s, ink, 0, 0, 0, 0, g) as THREE.Mesh).castShadow = false; }
  return m;
}
