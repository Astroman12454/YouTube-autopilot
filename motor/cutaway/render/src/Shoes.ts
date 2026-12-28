import * as THREE from "three";
import { painted } from "./FoodProps";

/** ZAPATOS Y PATAS DE DIBUJO (24-12-2026, Luis: «los personajes, hasta el más mínimo detalle»).
 *
 *  El zapato era una cápsula tumbada sobre una tabla rectangular: en cuanto se veía de lado, las esquinas de la tabla asomaban como si pisara un
 *  listón. En los dibujos el pie manda mucho en la silueta: puntera gorda y redonda, empeine que baja, talón metido y una suela con la misma forma
 *  que el zapato, de otro tono. Y el mapache no lleva zapatos: lleva patas, con sus tres dedos.
 *
 *  Todo en metros. La suela toca el suelo a la misma altura que la de antes (`bottom`), que es lo que usa el paso (Gait.shoeOf). */

type Builder = { mesh(geo: THREE.BufferGeometry, color: number, x: number, y: number, z: number, line: number, parent: THREE.Object3D): THREE.Mesh };
const ease = (x: number, a: number, b: number) => { const v = Math.min(1, Math.max(0, (x - a) / (b - a))); return v * v * (3 - 2 * v); };
const through = (P: [number, number][], t: number) => { let i = 0; while (i < P.length - 2 && t > P[i + 1][0]) i++; const [a, u] = P[i], [b, v] = P[i + 1]; return u + (v - u) * ease(t, a, b); };
/** Medio ancho de la huella (parte del total) de talón (0) a puntera (1): talón metido, cintura y puntera gorda, redonda en los dos extremos. */
const PRINT: [number, number][] = [[0, 0.84], [0.36, 0.8], [0.7, 1], [1, 0.98]];
const round = (t: number, a = 0.17, b = 0.27) => (t < a ? Math.sqrt(Math.max(0, 1 - Math.pow((a - t) / a, 2))) : t > 1 - b ? Math.sqrt(Math.max(0, 1 - Math.pow((t - 1 + b) / b, 2))) : 1);
export const footprint = (t: number) => through(PRINT, t) * round(t);

/** Cuerpo cerrado hecho de secciones a lo largo del pie: `at(t)` da el medio ancho, el alto y a qué altura apoya cada una. */
function loft(z0: number, z1: number, at: (t: number) => [number, number, number], under = 0.012, N = 18, M = 16): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = [], ts = [...Array(N + 1)].map((_, i) => 0.5 - 0.5 * Math.cos((i / N) * Math.PI));   // más secciones en los extremos, que es donde se redondea
  ts.forEach((t) => { const [w, h, y] = at(t); for (let j = 0; j <= M; j++) { const f = (j / M) * Math.PI * 2, c = Math.cos(f), s = Math.sin(f); pos.push(w * Math.sign(c) * Math.pow(Math.abs(c), 0.86), y + (s > 0 ? h * Math.pow(s, 0.9) : under * s * Math.min(1, h * 30)), z0 + (z1 - z0) * t); } });
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal as THREE.BufferAttribute; for (let i = 0; i <= N; i++) { const a = i * (M + 1), b = a + M, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }   // sin costura
  for (const [ring, s] of [[0, -1], [N, 1]] as const) for (let j = 0; j <= M; j++) n.setXYZ(ring * (M + 1) + j, 0, 0, s); return g;
}
/** Suela: la huella del zapato con grosor, el canto redondeado y las tapas lisas. */
function slab(z0: number, z1: number, W: number, y0: number, y1: number): THREE.BufferGeometry {
  const H = 20, ring: [number, number][] = []; for (let i = 0; i <= H; i++) { const t = 0.5 - 0.5 * Math.cos((i / H) * Math.PI); ring.push([W * footprint(t), z0 + (z1 - z0) * t]); } for (let i = H - 1; i > 0; i--) ring.push([-ring[i][0], ring[i][1]]);
  const n = ring.length, pos: number[] = [], nor: number[] = [], idx: number[] = [], out = ring.map((_, i) => { const a = ring[(i + n - 1) % n], b = ring[(i + 1) % n], x = b[1] - a[1], z = -(b[0] - a[0]), l = Math.hypot(x, z) || 1; return [x / l, z / l]; }), r = Math.min(0.006, (y1 - y0) / 2.2);
  const lap = (y: number, inset: number, ny: number, nh: number) => { const at = pos.length / 3; ring.forEach(([x, z], i) => { const [a, b] = out[i]; pos.push(x - a * inset, y, z - b * inset); nor.push(a * nh, ny, b * nh); }); return at; };
  const A = lap(y0, r, -1, 0), B = lap(y0, r, -0.7, 0.7), C = lap(y0 + r, 0, 0, 1), D = lap(y1 - r, 0, 0, 1), E = lap(y1, r, 0.7, 0.7), F = lap(y1, r, 1, 0);
  const wall = (a: number, b: number) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(a + i, b + i, a + j, a + j, b + i, b + j); } }; wall(B, C); wall(C, D); wall(D, E);
  const cap = (a: number, y: number, up: number) => { const m = pos.length / 3; pos.push(0, y, (z0 + z1) / 2); nor.push(0, up, 0); for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(m, ...(up > 0 ? [a + j, a + i] : [a + i, a + j])); } }; cap(A, y0, -1); cap(F, y1, 1);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}

const lum = (c: number) => (0.3 * (c >> 16) + 0.59 * ((c >> 8) & 255) + 0.11 * (c & 255)) / 255;
/** De qué color es la suela según el zapato: goma clara en una bota marrón, gris en una zapatilla blanca, y un punto más clara que el cuero en un zapato negro. */
export const soleColor = (c: number) => (lum(c) > 0.75 ? 0xb9bcc4 : lum(c) < 0.2 ? 0x3c3a44 : 0xd2a867);

/** Varias piezas planas en una sola malla. */
function joined(L: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], idx: number[] = []; for (const g of L) { const n = pos.length / 3; pos.push(...(g.attributes.position.array as Float32Array)); nor.push(...(g.attributes.normal.array as Float32Array)); idx.push(...[...g.index!.array].map((i) => i + n)); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
/** LA PLANTA DEL PIE (28-12-2026, el padre con los pies en alto: dos ladrillos amarillos). Con las piernas estiradas se ve la suela: la pisada y el tacón, más oscuros que el canto; y las patas del mapache, sus almohadillas. */
function underfoot(k: Builder, knee: THREE.Object3D, o: ShoeSpec) {
  const Z = o.z1 - o.z0, at = (a: number, b: number, w: number, x = 0) => { const g = slab(o.z0 + a * Z, o.z0 + b * Z, w * o.w, -0.004, 0.006); return x ? g.translate(x * o.w, 0, 0) : g; }, c = o.sole ?? soleColor(o.color), dark = (c >> 16) * 0.6 << 16 | ((c >> 8) & 255) * 0.58 << 8 | (c & 255) * 0.6;
  const L = o.paw ? [at(0.2, 0.62, 0.66), at(0.7, 0.86, 0.27, -0.55), at(0.76, 0.93, 0.29), at(0.7, 0.86, 0.27, 0.55)] : [at(0.05, 0.33, 0.78), at(0.44, 0.95, 0.84)];
  painted(k.mesh(joined(L), o.paw ? 0xd98f9a : dark, 0, o.bottom, 0, 0, knee));
}

export type ShoeSpec = { /** medio ancho */ w: number; /** de dónde a dónde, en z */ z0: number; z1: number; bottom: number; color: number; sole?: number; paw?: boolean };
/** Zapato (o pata) colgado de la rodilla: empeine y suela. Devuelve el empeine. */
export function cartoonShoe(k: Builder, knee: THREE.Object3D, o: ShoeSpec): THREE.Mesh {
  knee.userData.sole = [o.bottom, (o.z0 + o.z1) / 2];   // dónde pisa (Tidy.feetOf)
  const th = o.paw ? 0.012 : 0.026, h = 1.12 * o.w, top = o.bottom + th - 0.004;
  // el alto baja del empeine a la puntera y vuelve a hincharse un poco en ella: puntera de dibujo
  const high: [number, number][] = o.paw ? [[0, 0.8], [0.35, 1], [0.7, 0.82], [1, 0.62]] : [[0, 0.86], [0.34, 1.08], [0.62, 0.86], [0.82, 0.9], [1, 0.72]];
  const up = k.mesh(loft(o.z0 + 0.006, o.z1 - 0.006, (t) => [o.w * 0.955 * footprint(t), h * through(high, t) * round(t, 0.12, 0.26), 0], o.paw ? 0.004 : 0.012), o.color, 0, top, 0, 0.03, knee);
  if (o.paw) {   // tres dedos en la puntera, que se cuentan
    for (const s of [-1, 0, 1]) { const toe = k.mesh(new THREE.SphereGeometry(0.4 * o.w, 14, 10), o.color, s * 0.6 * o.w, 0.3 * o.w, o.z1 - (s ? 0.3 : 0.16) * o.w - 0.02, 0.02, up); toe.scale.set(0.98, 0.86, 1.25); }
    k.mesh(slab(o.z0, o.z1, o.w, 0, th), o.color, 0, o.bottom, 0, 0, knee); underfoot(k, knee, o); return up;
  }
  const s = k.mesh(slab(o.z0 - 0.006, o.z1 + 0.008, o.w * 1.05, 0, th), o.sole ?? soleColor(o.color), 0, o.bottom, 0, 0.01, knee); s.castShadow = true; underfoot(k, knee, o);
  return up;
}
