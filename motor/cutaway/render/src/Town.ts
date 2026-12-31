/** CADA VÍDEO, SU BARRIO (26-12-2026, repaso de los 12 vídeos del día). Los guiones copian de un sitio a otro el mismo trío de fachadas (azul, ocre y verde), y la de en medio
 *  —la zapatería verde del toldo rojo— salía en ocho vídeos de doce, en los dos canales. Esos colores de catálogo son ahora solo un PUESTO en la calle: qué tienda es, de qué
 *  color, con qué remate, qué toldo y qué saca a la acera lo decide el vídeo (`TOWN.seed`, de su identificador), y es la misma en todos sus planos. Igual con las casas. Lo que
 *  el guion pide de verdad (un rótulo, un color que no es de catálogo) no se toca, y sin semilla (hojas de sitios, pruebas) todo queda como estaba. */
import * as THREE from "three";
import { leafBall } from "./Garden";
import { slab, softShape } from "./Cars";
import type { Goods } from "./Shops";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
type Rnd = [number, number, number?];
export const TOWN = { seed: 0 };
export const setTown = (s?: number | null) => { TOWN.seed = Math.abs(Math.floor(s ?? 0)) % 1000003; };
const INK = 0x1d1d22, WHITE = 0xfdfaf2, WOOD = 0x9a6236, GOLD = 0xf2b632, RED = 0xd6262e, LEAF = 0x3f8f46, PI = Math.PI;
const tint = (c: number, k: number) => { const f = (s: number) => Math.max(0, Math.min(255, Math.round(((c >> s) & 255) * k))); return (f(16) << 16) | (f(8) << 8) | f(0); };
/** Los números 0…n−1 barajados por el vídeo: dos puestos distintos nunca salen iguales. */
export function deal(n: number, salt: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i); let r = (Math.imul(TOWN.seed + 1, 2654435761) ^ Math.imul(salt + 7, 1597334677)) >>> 0;
  for (let i = n - 1; i > 0; i--) { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; const j = (r >>> 9) % (i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a;
}
export type Shop = { goods: Goods; c: number; aw: number; aw2: number; door: number; h: number; face: number; win: number; skin: number; toldo: number };
/** Negocios y juegos de colores (pared, toldo ×2 y puerta). Se reparten por separado: dos jugueterías del mismo día no se parecen. */
const SHOPS: [Goods, number, number, number, number][] = [
  ["bakery", 0xe0a08c, 0xc24a5a, 0xfff2e0, 0x8a4a2a], ["cafe", 0x5f9a8e, 0xf4ead2, 0x2f6a5a, 0xd98a3a], ["diner", 0xe6cfa2, 0xd6262e, WHITE, 0xc23a32], ["books", 0x6480ae, 0xe2ae44, 0xfff6e4, 0x8a4a2a],
  ["pharmacy", 0xa9cfc0, 0x2f9a4a, WHITE, 0x2f7a4a], ["laundry", 0x93bcd8, 0x3a72c8, WHITE, 0xe8b23a], ["barber", 0xb8665a, 0x35548c, WHITE, 0x35548c], ["skate", 0x8676ac, 0xf0b83a, 0x33333c, 0x2fa294],
  ["toys", 0xdcae52, 0x3a8ac8, WHITE, 0xc83a32], ["flowers", 0xc4a8d0, 0x4a9a58, WHITE, 0x7a4488], ["records", 0xc88058, 0x33333c, 0xfff0d0, 0x2f8686], ["pizza", 0x9a5048, 0x3a8a48, WHITE, 0xe2ae44],
  ["pets", 0x68a8ac, 0xe07c3a, WHITE, 0xf0ead8], ["fruit", 0x88aa6a, 0xf0b83a, WHITE, 0x9a5a2a], ["icecream", 0xe8b8c2, 0x8cccbc, WHITE, 0x9a5a3a], ["fashion", 0x8e647c, 0xe8b444, 0xfff6e4, 0x33333c],
  ["tv", 0x8698a8, 0xd0605a, WHITE, 0x4a505c], ["shoes", 0x9aa478, 0x8a5434, 0xf4ead2, 0x35507a],
];
/** Colores que los guiones copian sin pensar en ellos: cada uno es un puesto de la calle. */
const SPOT = [0x6a8ab8, 0xc8a85a, 0x8a9a6a, 0xa8584a, 0x4a7a6a, 0xc89a4a, 0xd6a03a, 0xc87a5a, 0x7aa85a, 0xa86a9a, 0xd8c8a0, 0xd8a878, 0xa8b8c8, 0xc8b8a0];
export function shopOf(c: number, text: unknown): Shop | null {
  if (!TOWN.seed || text) return null; const own = !SPOT.includes(c), i = own ? SPOT.length + ((c ^ (c >> 9)) % (SHOPS.length - SPOT.length)) : SPOT.indexOf(c);   // un color que el guion ha elegido se respeta: cambia lo demás
  const goods = SHOPS[deal(SHOPS.length, 1)[i]][0], [, wall, aw, aw2, door] = SHOPS[deal(SHOPS.length, 4)[i]], face = deal(6, 2)[i % 6], q = deal(7, 3 + Math.floor(i / 7))[i % 7];
  return { goods, c: own ? c : wall, aw, aw2, door, h: [4.5, 3.95, 5.1, 4.5, 4.75, 5.4, 4.2][q], face, win: (q + face) % 3, skin: (q + (face >> 1)) % 3, toldo: (q * 2 + face) % 3 };
}
/** Casas de barrio: pared, tejado y puerta. Los colores que más copian los guiones cambian con el vídeo; un tejado blanco (sitio nevado) sigue nevado. */
const HOMES: [number, number, number][] = [[0xf0d48e, 0x5a6a7a, 0xb83a34], [0xaed4c4, 0x7a5040, 0xe0a030], [0xecb0a0, 0x4e5e7a, 0x2f7a6a], [0xc6bade, 0x5f4a62, 0xe0a030], [0xa8c8e0, 0x4a5f82, 0xb83a34], [0xf2ede0, 0xa8503e, 0x2f6ab0], [0xb8c6a0, 0x64503e, 0x8a3a5a], [0xc88274, 0x4e4e5a, 0xf0ead8],
  [0x82b8b0, 0x6f4636, 0xe8d8b0], [0xf0c8a0, 0x71597c, 0x2f7a8a], [0xe6dcb4, 0x3f7468, 0xb5302c], [0x9cb0c0, 0x3c4a5c, 0xe07c3a]];
const HOME_SPOT = [0xa8c0d8, 0xd8a878, 0xd8c8a8, 0xf2e2c4, 0xe8d0a0, 0xf2d8a0, 0xe8c8a8, 0xa8c8e8, 0xa8c8e0, 0xc8dcf0, 0xb8a888, 0x8a9ab8];
export function homeOf(wall: number, roof: number): { wall: number; roof: number; door?: number } {
  const i = HOME_SPOT.indexOf(wall); if (!TOWN.seed || i < 0) return { wall, roof };
  const [w, r, d] = HOMES[deal(HOMES.length, 11)[i]], snow = 0.3 * (roof >> 16) + 0.59 * ((roof >> 8) & 255) + 0.11 * (roof & 255) > 209; return { wall: w, roof: snow ? roof : r, door: d };
}

// ------------------------------------------------------------------------------------------------ el remate, el emblema y la acera
const cut = (k: O, g: O, pts: Rnd[], depth: number, c: number, x = 0, y = 0, z = 0, bevel = 0.015, line = 0.03) => k.mesh(slab(softShape(pts), depth, Math.min(bevel, depth * 0.45)), c, x, y, z, line, g) as THREE.Mesh;
const disc = (k: O, g: O, r: number, c: number, x: number, y: number, z: number, d = 0.04, line = 0.014) => { const m = k.mesh(new THREE.CylinderGeometry(r, r, d, 26), c, x, y, z, line, g) as THREE.Mesh; m.rotation.x = PI / 2; return m; };
/** Dibujo del negocio, plano y con pocos trazos, para el medallón del remate y el rótulo de encima de la puerta. Cabe en un círculo de radio 1 (`s` lo escala). */
export function emblem(k: O, g: O, kind: Goods, x: number, y: number, z: number, s: number) {
  const q = k.group(x, y, z, g); q.scale.set(s, s, 1);
  const sh = (p: Rnd[], c: number, dz = 0, a = 0) => { const m = cut(k, q, p, 0.025, c, 0, 0, dz, 0.004, 0); m.rotation.z = a; return m; }, d = (r: number, c: number, a: number, b: number, dz = 0) => disc(k, q, r, c, a, b, dz, 0.025, 0), b = (w: number, h: number, c: number, a: number, e: number, dz = 0, r = 0) => { const m = k.box(w, h, 0.025, c, a, e, dz, 0.004, q) as THREE.Mesh; m.rotation.z = r; return m; };
  if (kind === "bakery") { sh([[-0.7, -0.3], [0.7, -0.3], [0.72, 0.12], [0.36, 0.42], [-0.36, 0.42], [-0.72, 0.12]], 0xc98240); [-0.34, 0, 0.34].forEach((a) => b(0.09, 0.4, 0xf4d79a, a, 0.08, 0.016, -0.5)); }
  else if (kind === "cafe") { sh([[-0.5, 0.36], [0.38, 0.36], [0.28, -0.42], [-0.4, -0.42]], WHITE); const h = k.mesh(new THREE.TorusGeometry(0.19, 0.06, 8, 18), WHITE, 0.45, 0.02, 0, 0, q) as THREE.Mesh; h.scale.z = 0.3; b(1.1, 0.1, 0x8a4a2a, -0.05, -0.52); }
  else if (kind === "diner") { sh([[-0.62, 0.02], [0.62, 0.02], [0.52, 0.42], [0.2, 0.58], [-0.2, 0.58], [-0.52, 0.42]], 0xe0a04a); b(1.3, 0.14, 0x6ab04a, 0, -0.02, 0.012); b(1.2, 0.18, 0x6a3a22, 0, -0.16, 0.008); sh([[-0.6, -0.24], [0.6, -0.24], [0.5, -0.48], [-0.5, -0.48]], 0xe0a04a); }
  else if (kind === "books") { [-1, 1].forEach((e) => sh([[0, -0.42], [e * 0.72, -0.3], [e * 0.72, 0.42], [0, 0.3]], e < 0 ? 0xfff2d8 : WHITE)); b(0.07, 0.78, 0x35507a, 0, -0.05, 0.016); [0.2, 0.02, -0.16].forEach((e) => [-1, 1].forEach((a) => b(0.42, 0.045, 0x8a94a8, a * 0.37, e, 0.016, a * 0.14))); }
  else if (kind === "shoes") { sh([[-0.5, -0.4], [0.68, -0.4], [0.66, -0.1], [0.12, 0.06], [0, 0.56], [-0.5, 0.56]], 0x8a4a2a); b(1.24, 0.12, INK, 0.08, -0.46); }
  else if (kind === "pharmacy") { b(0.42, 1.24, 0x2fa04a, 0, 0); b(1.24, 0.42, 0x2fa04a, 0, 0, 0.004); }
  else if (kind === "laundry") { d(0.62, 0x5a6470, 0, 0); d(0.48, 0x9fd8ff, 0, 0, 0.01); [[-0.18, 0.1, 0.17], [0.16, -0.12, 0.2], [0.1, 0.24, 0.1]].forEach(([a, e, r]) => d(r, WHITE, a, e, 0.022)); }
  else if (kind === "barber") { b(0.34, 1.1, WHITE, 0, 0); [-0.36, 0, 0.36].forEach((e, i) => b(0.4, 0.13, i % 2 ? 0x2a6ad6 : RED, 0, e, 0.01, 0.5)); [-1, 1].forEach((e) => b(0.5, 0.16, GOLD, 0, e * 0.62, 0.014)); }
  else if (kind === "skate") { sh([[-0.8, 0.22], [-0.62, 0.02], [0.62, 0.02], [0.8, 0.22], [0.7, 0.3], [0.58, 0.16], [-0.58, 0.16], [-0.7, 0.3]], 0xe07c3a); [-0.38, 0.38].forEach((a) => d(0.15, INK, a, -0.12, 0.01)); }
  else if (kind === "toys") { d(0.46, 0xa8703c, 0, -0.06); [-1, 1].forEach((e) => { d(0.2, 0xa8703c, e * 0.38, 0.36); d(0.1, 0xf0c8a0, e * 0.38, 0.36, 0.012); d(0.055, INK, e * 0.16, 0.02, 0.02); }); d(0.2, 0xf0c8a0, 0, -0.2, 0.012); d(0.07, INK, 0, -0.13, 0.024); }
  else if (kind === "flowers") { b(0.09, 0.9, LEAF, 0, -0.3); sh([[0, -0.4], [0.36, -0.12], [0.1, -0.1]], LEAF); [0, 1, 2, 3, 4].forEach((i) => d(0.23, 0xff6a9a, 0.27 * Math.cos(i * 1.2566 + 0.3), 0.3 + 0.27 * Math.sin(i * 1.2566 + 0.3), 0.006)); d(0.17, GOLD, 0, 0.3, 0.02); }
  else if (kind === "records") { d(0.66, INK, 0, 0); d(0.24, RED, 0, 0, 0.012); d(0.06, WHITE, 0, 0, 0.02); const h = k.mesh(new THREE.TorusGeometry(0.46, 0.018, 6, 28), 0x6a6a74, 0, 0, 0.012, 0, q) as THREE.Mesh; h.scale.z = 0.3; }
  else if (kind === "pizza") { sh([[-0.56, 0.42], [0.56, 0.42], [0, -0.68]], 0xffd25a); sh([[-0.64, 0.36], [0.64, 0.36], [0.6, 0.58], [-0.6, 0.58]], 0xc98240, 0.008); [[-0.2, 0.18], [0.2, 0.2], [0, -0.16]].forEach(([a, e]) => d(0.13, 0xc8322a, a, e, 0.016)); }
  else if (kind === "pets") { d(0.34, 0x8a4a2a, 0, -0.2); [[-0.44, 0.1], [-0.17, 0.36], [0.17, 0.36], [0.44, 0.1]].forEach(([a, e]) => d(0.16, 0x8a4a2a, a, e)); }
  else if (kind === "fruit") { d(0.36, RED, -0.18, -0.08); d(0.36, RED, 0.18, -0.08); sh([[-0.42, -0.1], [0.42, -0.1], [0.24, -0.5], [-0.24, -0.5]], RED); b(0.07, 0.34, 0x6a4326, 0.02, 0.38, 0, -0.2); sh([[0.06, 0.38], [0.36, 0.62], [0.42, 0.38]], LEAF, 0.006); }
  else if (kind === "icecream") { sh([[-0.3, -0.02], [0.3, -0.02], [0, -0.74]], 0xe0a050); d(0.3, 0xff9ac0, 0, 0.12, 0.006); d(0.25, WHITE, 0, 0.42, 0.012); d(0.09, RED, 0, 0.68, 0.018); }
  else if (kind === "fashion") { sh([[-0.2, 0.62], [-0.08, 0.5], [0.08, 0.5], [0.2, 0.62], [0.3, 0.52], [0.16, 0.06], [0.52, -0.62], [-0.52, -0.62], [-0.16, 0.06], [-0.3, 0.52]], 0xd64a7a); b(0.36, 0.09, GOLD, 0, 0.05, 0.016); }
  else if (kind === "tv") { b(1.2, 0.84, 0xa86a3a, 0, -0.1); b(0.8, 0.62, 0x9fd8ff, -0.13, -0.1, 0.012); [0.1, -0.1].forEach((e) => d(0.07, INK, 0.44, e, 0.016)); [-1, 1].forEach((e) => b(0.05, 0.5, INK, e * 0.18, 0.5, 0, -e * 0.6)); }
  else sh(Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + (i * PI) / 5, r = i % 2 ? 0.32 : 0.72; return [Math.cos(a) * r, Math.sin(a) * r, 0.01] as Rnd; }), GOLD);
  return q;
}
/** Medallón redondo con el emblema: en el remate y colgado encima de la puerta. */
export function medal(k: O, g: O, kind: Goods, x: number, y: number, z: number, r: number, rim: number) { disc(k, g, r, rim, x, y, z, 0.08, 0.02); disc(k, g, r * 0.84, 0xfff6e4, x, y, z + 0.03, 0.05, 0); emblem(k, g, kind, x, y, z + 0.07, r * 0.74); }
/** REMATE de la fachada (lo que recorta contra el cielo, por encima del titular): 0 cornisa (la de siempre, no pasa por aquí), 1 escalonado, 2 frontón redondo, 3 a dos aguas,
 *  4 falso frente de tablas, 5 moderno con torreta. `w`, `h`, `D`: el bloque; de frente es +z. */
export function crown(k: O, g: O, s: Shop, w: number, h: number, D: number) {
  const f = D / 2, a = w / 2, c = s.c, dark = tint(c, 0.74), light = tint(c, 1.14), lip = (x0: number, x1: number, y: number, hh = 0.15) => k.box(x1 - x0, hh, 0.4, dark, (x0 + x1) / 2, y, f - 0.06, 0.03, g);
  if (s.face === 1) { const p = w * 0.2, q = w * 0.34; cut(k, g, [[-a, -0.05], [a, -0.05], [a, 0.28], [q, 0.28], [q, 0.62], [p, 0.62], [p, 0.98], [-p, 0.98], [-p, 0.62], [-q, 0.62], [-q, 0.28], [-a, 0.28]], 0.36, c, 0, h, f - 0.18, 0.01);
    [-1, 1].forEach((e) => { lip(Math.min(e * q, e * (a + 0.08)), Math.max(e * q, e * (a + 0.08)), h + 0.33); lip(Math.min(e * p, e * (q + 0.08)), Math.max(e * p, e * (q + 0.08)), h + 0.67); }); lip(-p - 0.08, p + 0.08, h + 1.04); medal(k, g, s.goods, 0, h + 0.42, f + 0.04, 0.36, dark); }
  else if (s.face === 2) { const r = Math.min(1.25, w * 0.23), P: Rnd[] = [[r, 0], ...Array.from({ length: 13 }, (_, i) => [r * Math.cos((i / 12) * PI), 0.1 + r * 0.9 * Math.sin((i / 12) * PI)] as Rnd), [-r, 0]]; lip(-a - 0.12, a + 0.12, h + 0.08, 0.24); k.box(w + 0.1, 0.1, 0.3, light, 0, h - 0.1, f - 0.02, 0.02, g); cut(k, g, P, 0.3, c, 0, h + 0.18, f - 0.12, 0.012);
    const t = k.mesh(new THREE.TorusGeometry(r, 0.085, 10, 30, PI), dark, 0, h + 0.28, f - 0.08, 0.02, g) as THREE.Mesh; t.scale.set(1, 0.9, 1.6); medal(k, g, s.goods, 0, h + 0.2 + r * 0.44, f + 0.07, r * 0.36, dark); [-1, 1].forEach((e) => { k.box(0.32, 0.42, 0.32, light, e * (a - 0.18), h + 0.4, f - 0.12, 0.02, g); k.ball(0.17, dark, e * (a - 0.18), h + 0.76, f - 0.12, g); }); }
  else if (s.face === 3) { const rise = Math.min(1.5, w * 0.25), e = 0.3, sl = rise / a, roof = s.skin === 1 ? 0x4e5e7a : s.skin === 2 ? 0x8a4a3a : 0x5c4b60, v = (t: number, dy: number, q: number): Rnd[] => [[-a - q, h - q * sl + dy], [0, h + rise + dy], [a + q, h - q * sl + dy], [a + q, h - q * sl + dy + t], [0, h + rise + dy + t], [-a - q, h - q * sl + dy + t]];
    cut(k, g, [[-a, h - 0.06], [a, h - 0.06], [0, h + rise - 0.02]], D - 0.1, c, 0, 0, 0, 0.01); cut(k, g, v(0.2, 0.02, e), D + 0.5, roof, 0, 0, 0, 0.02); [1].forEach(() => cut(k, g, v(0.13, -0.08, e - 0.03), 0.07, 0xfbf7ee, 0, 0, f + 0.24, 0.01, 0.014)); medal(k, g, s.goods, 0, h + rise * 0.36, f + 0.03, Math.min(0.36, rise * 0.27), 0xfbf7ee); }
  else if (s.face === 4) { const b = w * 0.39, hh = 1.0; k.box(2 * b, hh, 0.26, c, 0, h + hh / 2 - 0.04, f - 0.13, 0.01, g); [-1, 1].forEach((e) => cut(k, g, [[e * (b - 0.02), 0], [e * a, 0], [e * a, 0.14], [e * (b - 0.02), 0.62]], 0.24, c, 0, h - 0.03, f - 0.13, 0.008)); lip(-b - 0.18, b + 0.18, h + hh + 0.02, 0.2); lip(-a - 0.08, a + 0.08, h - 0.04, 0.1);
    [-0.42, -0.21, 0, 0.21, 0.42].forEach((u) => k.box(0.12, 0.2, 0.2, light, u * 2 * b, h + hh - 0.17, f + 0.05, 0.02, g)); medal(k, g, s.goods, 0, h + 0.4, f + 0.05, 0.33, dark); }
  else { k.box(w + 0.5, 0.15, D + 0.9, 0xf4f0e6, 0, h + 0.05, 0.2, 0.02, g); const x = -(a - 0.62); k.box(1.24, 1.35, 0.8, dark, x, h + 0.72, f - 0.36, 0.02, g); k.box(1.4, 0.12, 0.96, 0xf4f0e6, x, h + 1.44, f - 0.36, 0.02, g); medal(k, g, s.goods, x, h + 0.74, f + 0.08, 0.42, s.aw); for (let i = 0; i < 7; i++) k.box(0.07, 0.5, 0.1, light, 0.05 + i * ((a - 0.25) / 7), h - 0.3, f + 0.04, 0.01, g); }
}
/** Lo que cada negocio saca a la acera, a los lados del escaparate (nunca delante de la puerta). */
export function pavement(k: O, g: O, s: Shop, w: number, f: number, seed: number) {
  const z = f + 0.62, L = -w * 0.41, R = w * 0.44, bucket = (x: number, zz: number, c: number, fl: number[]) => { const q = k.group(x, 0, zz, g); (k.mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.3, 14), c, 0, 0.15, 0, 0.018, q) as THREE.Mesh); fl.forEach((cc, i) => { const a = i * 2.4 + seed, r = 0.05 + 0.06 * (i % 3); k.ball(0.075, i % 3 === 2 ? LEAF : cc, Math.cos(a) * r * 1.5, 0.38 + 0.07 * (i % 3), Math.sin(a) * r, q); }); };
  const planter = (x: number) => { const q = k.group(x, 0, z - 0.1, g); k.box(0.42, 0.4, 0.42, [WOOD, 0x6a7480, 0xc87a5a][seed % 3], 0, 0.2, 0, 0.03, q); if (seed % 2) { leafBall(k, 0.32, LEAF, 0, 0.66, 0, q, seed); leafBall(k, 0.24, 0x56a852, 0.04, 1.0, 0.05, q, seed + 2); } else [0.52, 0.86, 1.16].forEach((y, i) => (k.mesh(new THREE.ConeGeometry(0.31 - i * 0.07, 0.44, 12), i % 2 ? 0x56a852 : LEAF, 0, y + 0.06, 0, 0.018, q))); };
  const table = (x: number) => { const q = k.group(x, 0, z + 0.05, g); k.cyl(0.3, 0.3, 0.05, WHITE, 0, 0.66, 0, q, 18); k.cyl(0.03, 0.03, 0.64, INK, 0, 0.33, 0, q, 8); k.cyl(0.17, 0.19, 0.04, INK, 0, 0.02, 0, q, 14); [-1, 1].forEach((e) => { const c = k.group(e * 0.52, 0, 0.02, q); k.box(0.3, 0.05, 0.3, s.aw, 0, 0.42, 0, 0.015, c); k.box(0.05, 0.42, 0.28, s.aw, e * 0.14, 0.66, 0, 0.015, c); [-0.11, 0.11].forEach((a) => [-0.11, 0.11].forEach((b) => k.box(0.035, 0.42, 0.035, INK, a, 0.21, b, 0.008, c))); }); k.cyl(0.045, 0.035, 0.1, 0xffffff, 0.08, 0.74, 0.05, q, 10); };
  const crate = (x: number, c: number, c2: number) => { const q = k.group(x, 0, z, g); k.box(0.56, 0.42, 0.42, tint(WOOD, 0.85), 0, 0.21, -0.02, 0.012, q); const b = k.group(0, 0.5, 0.04, q); b.rotation.x = 0.42; k.box(0.6, 0.13, 0.5, WOOD, 0, 0, 0, 0.012, b); for (let i = 0; i < 12; i++) k.ball(0.085, i % 5 === 4 ? c2 : c, -0.2 + (i % 4) * 0.135, 0.1, -0.15 + Math.floor(i / 4) * 0.15, b); };
  const easel = (x: number) => { const q = k.group(x, 0, z, g); q.rotation.y = 0.12; cut(k, q, [[-0.24, 0], [0.24, 0], [0.24, 0.8, 0.04], [-0.24, 0.8, 0.04]], 0.05, WOOD, 0, 0.04, 0, 0.01); cut(k, q, [[-0.19, 0.1], [0.19, 0.1], [0.19, 0.74], [-0.19, 0.74]], 0.02, 0x2f3a38, 0, 0.04, 0.032, 0.004, 0); emblem(k, q, s.goods, 0, 0.46, 0.055, 0.17); };
  if (s.goods === "flowers") { [[L, z], [L + 0.36, z + 0.14], [L + 0.72, z - 0.02], [R, z]].forEach(([x, zz], i) => bucket(x, zz, [0x8f959f, 0x5a9ad0, 0xc87a5a, 0x8f959f][i], [[0xff6a9a, 0xff9ac0, 0xff6a9a, 0xffffff, 0xff9ac0, 0xff6a9a], [0xffd23a, 0xffb03a, 0xffd23a, 0xffffff, 0xffd23a, 0xffb03a], [0xa86ad6, 0xc89af0, 0xa86ad6, 0xffffff, 0xa86ad6, 0xc89af0], [RED, 0xff6a5a, RED, 0xffffff, RED, 0xff6a5a]][i])); }
  else if (s.goods === "fruit") { crate(L + 0.05, 0xe03a30, 0x6ab04a); crate(L + 0.72, 0xff9a2a, 0xffb84a); crate(R - 0.02, 0x7ac04a, 0xe8d84a); }
  else if (/cafe|diner|pizza|icecream|bakery/.test(s.goods)) { table(L + 0.28); easel(R); }
  else if (s.goods === "barber") { const q = k.group(w * 0.31 + 0.78, 1.3, f + 0.14, g); k.cyl(0.085, 0.085, 0.7, WHITE, 0, 0, 0, q, 14); const p = k.group(0, 0, 0, q); for (let i = 0; i < 5; i++) { const m = k.mesh(new THREE.TorusGeometry(0.088, 0.024, 6, 18), i % 2 ? 0x2a6ad6 : RED, 0, -0.28 + i * 0.14, 0, 0, p) as THREE.Mesh; m.rotation.x = PI / 2 + 0.5; } k.ups.push((t: number) => { p.rotation.y = t * 2.2; }); [-1, 1].forEach((e) => k.ball(0.11, GOLD, 0, e * 0.4, 0, q)); planter(L + 0.1); }
  else if (/books|records/.test(s.goods)) { const q = k.group(L + 0.3, 0, z, g); k.box(1.0, 0.36, 0.44, WOOD, 0, 0.6, 0, 0.015, q); [-0.42, 0.42].forEach((x) => k.box(0.06, 0.44, 0.38, tint(WOOD, 0.75), x, 0.22, 0, 0.01, q)); for (let i = 0; i < 9; i++) k.box(0.075, 0.34, 0.34, [RED, 0xffc22a, 0x3a9a4a, 0x2a6ad6, 0xff7ab4, 0xf07a2a, 0x8a4ac0][(i * 3 + seed) % 7], -0.41 + i * 0.102, 0.88 + 0.02 * (i % 3), 0, 0.008, q); easel(R); }
  else if (s.goods === "toys") { const q = k.group(L + 0.2, 0, z, g); disc(k, q, 0.3, 0xffd23a, 0, 0.3, 0, 0.3); disc(k, q, 0.22, RED, 0, 0.3, 0.14, 0.06, 0); disc(k, q, 0.1, 0x2a6ad6, 0, 0.3, 0.17, 0.05, 0); [[0.62, 0.17, 0x3a9a4a], [0.95, 0.17, 0xf07a2a], [0.78, 0.49, 0x2a6ad6]].forEach(([x, y, c]) => k.box(0.32, 0.32, 0.32, c, x, y, 0, 0.03, q)); planter(R); }
  else if (s.goods === "pets") { const q = k.group(L + 0.3, 0, z, g); cut(k, q, [[-0.4, 0], [0.4, 0], [0.4, 0.5], [0, 0.86], [-0.4, 0.5]], 0.5, 0xc83a32, 0, 0.02, 0, 0.015); cut(k, q, [[-0.17, 0], [0.17, 0], [0.17, 0.26, 0.1], [0, 0.44, 0.16], [-0.17, 0.26, 0.1]], 0.02, INK, 0, 0.03, 0.26, 0.004, 0); planter(R); }
  else { const q = k.group(L + 0.45, 0, z, g); [0.46, 0.74].forEach((y, i) => k.box(1.24, i ? 0.12 : 0.06, i ? 0.05 : 0.36, WOOD, 0, y, i ? -0.18 : 0, 0.012, q)); [-0.52, 0.52].forEach((x) => k.box(0.06, 0.78, 0.4, 0x3a3f48, x, 0.39, 0, 0.012, q)); planter(R); }
}
