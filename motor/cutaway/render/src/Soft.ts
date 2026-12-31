/** FORMAS BLANDAS DE UNA PIEZA (31-12-2026). Una mano, una nariz o un bicho hechos con cilindros y bolas sueltas enseñan las juntas: cada pieza con su borde y su línea. Aquí se dan los trozos (cápsulas y huevos) y sale UNA malla lisa, con las
 *  uniones redondeadas como la carne y una sola silueta. Se calcula una vez y se comparte.
 *   · Cada trozo: `a` → `b` (sin `b`, una bola), radio `r` → `r2`; `flat`: [x, y, z] lo aplasta por ejes.
 *   · Los del mismo grupo `g` se funden entre sí y con el cuerpo (grupo 0) con radio `k`; dos grupos distintos se tocan sin fundirse, y entre ellos queda el pliegue (los dedos de un puño). */
import * as THREE from "three";

export type P3 = [number, number, number];
export type Lump = { a: P3; b?: P3; r: number; r2?: number; flat?: P3; k?: number; g?: number };
type F3 = (x: number, y: number, z: number) => number;
const smin = (a: number, b: number, k: number) => { if (k <= 0) return Math.min(a, b); const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k * 0.25; };
/** Distancia a un trozo. */
function lump(q: Lump): F3 {
  const [ax, ay, az] = q.a, [bx, by, bz] = q.b ?? q.a, r = q.r, r2 = q.r2 ?? q.r, f = q.flat, dx = bx - ax, dy = by - ay, dz = bz - az, L = dx * dx + dy * dy + dz * dz, s = f ? Math.min(...f) : 1;
  return (x, y, z) => { let px = x - ax, py = y - ay, pz = z - az; const u = L > 1e-9 ? Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / L)) : 0; px -= dx * u; py -= dy * u; pz -= dz * u; if (f) { px /= f[0]; py /= f[1]; pz /= f[2]; } return (Math.sqrt(px * px + py * py + pz * pz) - (r + (r2 - r) * u)) * s; };
}
/** La distancia al conjunto. `k`: cuánto se funden si el trozo no dice otra cosa. */
export function softField(L: Lump[], k = 0.12): F3 {
  const body = L.filter((q) => !q.g).map((q) => [lump(q), q.k ?? k] as [F3, number]), G = new Map<number, [F3, number][]>(); L.forEach((q) => { if (q.g) (G.get(q.g) ?? G.set(q.g, []).get(q.g)!).push([lump(q), q.k ?? k]); });
  const all = (P: [F3, number][], x: number, y: number, z: number, d0 = 1e9) => { let d = d0; for (const [f, w] of P) { const e = f(x, y, z); d = d > 1e8 ? e : smin(d, e, w); } return d; }, groups = [...G.values()];
  return (x, y, z) => { const b = all(body, x, y, z); let d = b; for (const g of groups) d = Math.min(d, all(g, x, y, z, b)); return d; };
}
const MADE = new Map<string, THREE.BufferGeometry>();
/** La malla. `cell`: lado de la celda (cuanto más pequeña, más fina); `cut`: por debajo de esa altura no se dibuja (la muñeca que se mete en la manga). */
export function softGeo(L: Lump[], o: { k?: number; cell?: number } = {}): THREE.BufferGeometry {
  const key = JSON.stringify([L, o]), had = MADE.get(key); if (had) return had; const f = softField(L, o.k), h = o.cell ?? 0.03, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const q of L) for (const p of [q.a, q.b ?? q.a]) for (let i = 0; i < 3; i++) { const r = Math.max(q.r, q.r2 ?? q.r) * (q.flat?.[i] ?? 1) + 2.2 * h; lo[i] = Math.min(lo[i], p[i] - r); hi[i] = Math.max(hi[i], p[i] + r); }
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / h) + 1), [nx, ny, nz] = n, V = new Float32Array(nx * ny * nz), id = (x: number, y: number, z: number) => x + nx * (y + ny * z);
  for (let z = 0, w = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, w++) V[w] = f(lo[0] + x * h, lo[1] + y * h, lo[2] + z * h);
  // redes de superficie: un vértice por celda que corta la piel, llevado hasta ella
  const P: number[] = [], N: number[] = [], I: number[] = [], at = new Int32Array(nx * ny * nz).fill(-1), e = 0.4 * h, grad = (x: number, y: number, z: number, g: number[]) => { g[0] = f(x + e, y, z) - f(x - e, y, z); g[1] = f(x, y + e, z) - f(x, y - e, z); g[2] = f(x, y, z + e) - f(x, y, z - e); const l = Math.hypot(g[0], g[1], g[2]) || 1; g[0] /= l; g[1] /= l; g[2] /= l; }, g3 = [0, 0, 0];
  for (let z = 0; z + 1 < nz; z++) for (let y = 0; y + 1 < ny; y++) for (let x = 0; x + 1 < nx; x++) {
    let m = 0, c = 0, sx = 0, sy = 0, sz = 0; const C: number[] = []; for (let i = 0; i < 8; i++) { const v = V[id(x + (i & 1), y + ((i >> 1) & 1), z + (i >> 2))]; C.push(v); if (v < 0) m |= 1 << i; } if (m === 0 || m === 255) continue;
    for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) { if (i & b) continue; const j = i | b; if ((C[i] < 0) === (C[j] < 0)) continue; const u = C[i] / (C[i] - C[j]); sx += (i & 1) + (b === 1 ? u : 0); sy += ((i >> 1) & 1) + (b === 2 ? u : 0); sz += (i >> 2) + (b === 4 ? u : 0); c++; }
    let px = lo[0] + (x + sx / c) * h, py = lo[1] + (y + sy / c) * h, pz = lo[2] + (z + sz / c) * h; for (let i = 0; i < 2; i++) { const d = f(px, py, pz); grad(px, py, pz, g3); const s = Math.max(-0.6 * h, Math.min(0.6 * h, d)); px -= g3[0] * s; py -= g3[1] * s; pz -= g3[2] * s; } grad(px, py, pz, g3); at[id(x, y, z)] = P.length / 3; P.push(px, py, pz); N.push(g3[0], g3[1], g3[2]); }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d); };
  for (let z = 1; z + 1 < nz; z++) for (let y = 1; y + 1 < ny; y++) for (let x = 1; x + 1 < nx; x++) { const v = V[id(x, y, z)] < 0;
    if (v !== V[id(x + 1, y, z)] < 0) quad(at[id(x, y - 1, z - 1)], at[id(x, y, z - 1)], at[id(x, y, z)], at[id(x, y - 1, z)], !v); if (v !== V[id(x, y + 1, z)] < 0) quad(at[id(x - 1, y, z - 1)], at[id(x - 1, y, z)], at[id(x, y, z)], at[id(x, y, z - 1)], !v); if (v !== V[id(x, y, z + 1)] < 0) quad(at[id(x - 1, y - 1, z)], at[id(x, y - 1, z)], at[id(x, y, z)], at[id(x - 1, y, z)], !v); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); geo.setIndex(I); MADE.set(key, geo); return geo;
}
/** Dónde está la piel vista de frente: a qué z queda en (x, y), viniendo de +z. */
export function skinAt(f: F3, x: number, y: number, from = 1): number | null { let z = from; for (let i = 0; i < 60; i++) { const d = f(x, y, z); if (d < 0.002) return z; z -= Math.max(0.004, d * 0.9); if (z < -from) return null; } return null; }
/** ARRUGA pintada sobre la piel: una raya que nace fina, engorda y acaba fina, pegada a la superficie. `pts`: por dónde pasa, visto de frente; `w`: grosor. */
export function creaseGeo(f: F3, pts: [number, number][], w: number, lift = 0.006): THREE.BufferGeometry {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0))), n = 6 * pts.length + 8, P: number[] = [], N: number[] = [], I: number[] = [], q = new THREE.Vector3(), t = new THREE.Vector3(), e = 0.01;
  for (let i = 0; i <= n; i++) { const u = i / n; c.getPoint(u, q); c.getTangent(u, t); const half = 0.5 * w * Math.pow(Math.sin(Math.PI * Math.min(0.985, Math.max(0.015, u))), 0.6), sx = -t.y * half, sy = t.x * half; for (const s of [-1, 1]) { const x = q.x + s * sx, y = q.y + s * sy, z = skinAt(f, x, y) ?? 0, gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(gx, gy, gz) || 1; P.push(x + (gx / l) * lift, y + (gy / l) * lift, z + (gz / l) * lift); N.push(gx / l, gy / l, gz / l); } if (i < n) { const a = 2 * i; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3, a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); g.setIndex(I); return g;
}
