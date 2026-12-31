/** JARDÍN DE DIBUJO (31-12-2026, visto en «Some guy is following you»: el arbusto donde se esconde era un erizo de cristales rotos; los setos, pelotas en fila; y las flores de las ventanas, canicas). Las hojas van siempre en masas festoneadas
 *  (`FxShapes.leafShape`), de dos o tres verdes con la luz arriba, unos trazos de hoja pintados y flores de cinco pétalos. Medidas en metros; de frente, +z. Para una planta nueva, usa esto y no `k.ball`. */
import { has } from "./upgrades";
import * as THREE from "three";
import { bloomGeo, leafShape } from "./FxShapes";
import { painted } from "./FoodProps";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
const rnd = (n: number) => { const x = Math.sin(n * 91.3458 + 47.17) * 47453.5453; return x - Math.floor(x); };
const tone = (c: number, k: number) => new THREE.Color(c).multiplyScalar(k).getHex(), PETALS = [0xff6a8a, 0xffd23a, 0xffffff, 0xb07ae8, 0xff8a3a];
const BALLS = new Map<string, THREE.BufferGeometry>();
/** Una masa de hojas del tamaño de una bola de radio `r` (se escala y se gira como ella). */
export function leafBall(k: O, r: number, c: number, x: number, y: number, z: number, g: O, i = 0): THREE.Mesh {
  const lumps = r > 0.4 ? 12 : r > 0.2 ? 9 : 7, key = `${((i % 6) + 6) % 6}|${lumps}|${r.toFixed(3)}`; let q = BALLS.get(key); if (!q) { q = leafShape(i, lumps).clone(); q.computeBoundingBox(); const b = q.boundingBox!, s = (2 * r) / (b.max.x - b.min.x); q.scale(s, (2 * r) / (b.max.y - b.min.y), 1.15 * s); q.boundingBox = q.boundingSphere = null; BALLS.set(key, q); }
  return k.mesh(q, c, x, y, z, 0.014, g) as THREE.Mesh;
}
/** Flor de cinco pétalos, de radio `r`, de cara a +z y algo vuelta hacia arriba. */
export function bloom(k: O, r: number, c: number, x: number, y: number, z: number, g: O, i = 0): THREE.Group {
  const f = k.group(x, y, z, g) as THREE.Group; f.rotation.set(-0.28, 0.5 * (rnd(i + 3) - 0.5), i * 1.3); f.scale.setScalar(2 * r); k.mesh(petalGeo(), c, 0, 0, 0, 0, f); painted(k.ball(0.17, c === 0xffd23a ? 0xe8862a : 0xffc23a, 0, 0, 0.05, f) as THREE.Mesh).scale.z = 0.5; return f;
}
let PETAL: THREE.BufferGeometry | null = null;
/** Los mismos cinco pétalos, recortados en plano: para las muchas flores pequeñas de una fachada. */
function petalGeo(): THREE.BufferGeometry { if (PETAL) return PETAL; const s = new THREE.Shape(), N = 40; for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, r = 0.32 + 0.18 * Math.pow(Math.abs(Math.cos(a * 2.5)), 0.7); if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } PETAL = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false, curveSegments: 4 }); return PETAL; }
export { bloomGeo };
/** Trazos de hoja: tres arcos seguidos, como el borde de una mata, pintados de un verde más oscuro (uno suelto parecía un ojo cerrado). */
const NIP = (() => { const P: number[] = [], N: number[] = [], I: number[] = []; [[-0.062, 0.012, 0.034, 0.25], [0, 0, 0.04, 0], [0.066, 0.02, 0.03, -0.3]].forEach(([x, y, r, a]) => { const g = new THREE.TorusGeometry(r, 0.0075, 5, 10, Math.PI * 0.9); g.rotateZ(Math.PI * 1.05 + a); g.scale(1, 0.85, 0.5); g.translate(x, y, 0); const at = P.length / 3; P.push(...(g.attributes.position.array as unknown as number[])); N.push(...(g.attributes.normal.array as unknown as number[])); for (let i = 0; i < g.index!.count; i++) I.push(at + g.index!.getX(i)); }); const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); q.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); q.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); q.setIndex(I); return q; })();
export function nips(k: O, g: O, c: number, at: [number, number, number][], s = 1): void { at.forEach(([x, y, z], i) => { const m = painted(k.mesh(NIP, tone(c, 0.72), x, y, z, 0, g) as THREE.Mesh); m.scale.setScalar(s * (0.85 + 0.35 * rnd(i + 5))); m.rotation.z = 0.5 * (rnd(i * 3 + 1) - 0.5); }); }
/** Los cinco bultos de un arbusto, de atrás adelante: centro, tamaño y tono. */
const LUMPS: number[][] = [[0, 0.5, -0.25, 1, 1.06, 1.1, 0.76], [-0.26, 0.36, 0.22, 0.56, 0.78, 0.9, 0.9], [0.29, 0.33, 0.25, 0.5, 0.7, 0.9, 0.9], [0.02, 0.4, 0.42, 0.5, 0.74, 0.8, 1.02], [-0.05, 0.66, 0.5, 0.32, 0.36, 0.5, 1.16]];
/** ARBUSTO grande, para esconderse detrás o llenar un rincón: `w` ancho, `h` alto, `c` verde, `flowers` cuántas (6), `seed`. */
export function leafyBush(k: O, g: O, o: O = {}): void {
  const W = o.w ?? 1.6, H = o.h ?? 0.9, c = o.c ?? 0x46a24c, S = Math.round(o.seed ?? 0), D = Math.min(0.42 * W, 0.62), lump = (q: number, x: number, y: number, z: number, w: number, h: number, d: number, i: number) => leafBall(k, 0.5, tone(c, q), x * W, y * H, z * D, g, S + i).scale.set(w * W, h * H, d * D);
  LUMPS.forEach(([x, y, z, w, h, d, q], i) => lump(q, x, y, z, w, h, d, i));
  const skin = (x: number, y: number) => Math.max(...LUMPS.map(([lx, ly, lz, w, h, d]) => { const q = 1 - ((x - lx) / (0.47 * w)) ** 2 - ((y - ly) / (0.47 * h)) ** 2; return q > 0.08 ? lz + 0.5 * d * Math.sqrt(q) : -9; }));   // sobre la mata, nunca en el aire ni en la hierba de debajo
  nips(k, g, c, ([[-0.34, 0.5], [-0.2, 0.3], [0.08, 0.36], [0.27, 0.5], [0.36, 0.27], [-0.06, 0.58], [0.1, 0.74]] as [number, number][]).map(([x, y]) => [x, y, skin(x, y)]).filter((q) => q[2] > -5).map(([x, y, z]) => [x * W, y * H, z * D + 0.004] as [number, number, number]), 0.6 + 0.4 * H);
  const n = o.flowers ?? 6; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n - 0.5; bloom(k, 0.055 + 0.018 * rnd(S + i), PETALS[(S + (o.fc ?? 0) + (i % 2)) % 5], u * 0.86 * W, (0.24 + 0.52 * rnd(S * 7 + i * 5)) * H, (1.0 - 0.55 * Math.abs(u)) * D, g, i); }
}
/** SETO de `x0` a `x1`, de alto `h`: una masa seguida con el borde festoneado y dos verdes. `gap`: [x, medio ancho] del hueco de la entrada. */
export function hedgeRow(k: O, g: O, o: O): void {
  const h = o.h ?? 0.95, c = o.c ?? 0x3f9a48, z = o.z ?? 0, step = 0.86 * h, n = Math.max(1, Math.round((o.x1 - o.x0) / step)); for (let i = 0; i <= n; i++) { const x = o.x0 + ((o.x1 - o.x0) * i) / n; if (o.gap && Math.abs(x - o.gap[0]) < o.gap[1]) continue;
    leafBall(k, 0.5, tone(c, i % 2 ? 0.88 : 1), x, 0.46 * h, z - (i % 2 ? 0.05 : 0), g, i).scale.set(1.2 * h, (1.06 + 0.06 * rnd(i)) * h, 0.8 * h); if (i % 3 !== 1) { const dy = i % 2 ? -0.1 : 0.16, dx = 0.16 * (rnd(i * 5) - 0.5); nips(k, g, c, [[x + dx * h, (0.46 + dy) * h, z - (i % 2 ? 0.05 : 0) + 0.4 * h * Math.sqrt(1 - (dx / 0.6) ** 2 - (dy / 0.53) ** 2) + 0.004]], 0.85 + 0.25 * rnd(i)); } }   // uno alto y otro bajo, y alguna mata sin ninguno: dos a la misma altura eran dos ojos cerrados
}
/** JARDINERA de ventana: cajón, hojas que asoman por el borde y flores. `w` ancho, `n` flores; el borde de arriba del cajón, en y = 0. */
export function flowerBox(k: O, g: O, o: O): void {
  const w = o.w ?? 1.2, n = o.n ?? 5, S = Math.round(o.seed ?? 0), c = o.c ?? 0xa8703e; k.box(w, 0.2, 0.24, c, 0, -0.1, 0, 0.02, g); k.box(w + 0.05, 0.05, 0.27, tone(c, 1.14), 0, -0.01, 0, 0.012, g);
  for (let i = 0; i < 4; i++) leafBall(k, 0.13, i % 2 ? 0x57ad4c : 0x3f9145, ((i + 0.5) / 4 - 0.5) * w, 0.07, -0.01, g, S + i).scale.set(1.35, 0.95, 0.9);
  for (let i = 0; i < n; i++) bloom(k, 0.082, PETALS[(S + i) % 3], ((i + 0.5) / n - 0.5) * (w - 0.1), 0.1 + 0.07 * ((i + S) % 2), 0.12, g, i + S);
}
const BLADE = new Map<string, THREE.BufferGeometry>();
/** Hoja ancha de 1 m, del tallo (0, 0) a la punta (0, 1), doblada por el nervio y caída hacia +z (`bend`). `side`: 0 la hoja entera; ±1 solo esa mitad, algo metida, para pintarla más clara. */
export function bladeGeo(w: number, bend: number, side = 0): THREE.BufferGeometry {
  const key = [w, bend, side].join("|"), had = BLADE.get(key); if (had) return had; const n = has("clean_frame") ? 16 : 10, P: number[] = [], I: number[] = [], C = side ? [0, 0.84 * side] : [-1, 0, 1], m = C.length;
  for (let i = 0; i <= n; i++) { const v = side ? 0.05 + (0.88 * i) / n : i / n, r = w * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(v, 0.8))), 0.8), a = bend * v, y = Math.sin(a) / bend, z = (1 - Math.cos(a)) / bend; for (const q of C) P.push(q * r, y + 0.1 * Math.abs(q) * r, z - 0.21 * Math.abs(q) * r + (side ? 0.012 : 0)); }
  for (let i = 0; i < n; i++) for (let j = 0; j + 1 < m; j++) { const b = i * m + j; I.push(b, b + 1, b + m, b + 1, b + m + 1, b + m); if (!side) I.push(b, b + m, b + 1, b + 1, b + m, b + m + 1); else if (side < 0) { /* misma vuelta: C va de 0 hacia fuera */ I.splice(-6, 6, b, b + m, b + 1, b + 1, b + m, b + m + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const N = new Float32Array(P.length); for (let i = 0; i < N.length; i += 3) { N[i + 1] = 0.35; N[i + 2] = 0.94; } g.setAttribute("normal", new THREE.BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); BLADE.set(key, g); return g;
}
/** PLANTA DE HOJA ANCHA (un ficus de salón): tallo y hojas una a una, abiertas en abanico, con media hoja al sol y otras oscuras detrás. Era un palo con dos bolas verdes, y sale al fondo de casi todas las casas (31-12-2026).
 *  `y0`, `y1`: de dónde a dónde del tallo nacen; `len`: lo que mide la mayor. Cada una de FRONT y BACK: a qué altura, hacia dónde (0, arriba), tamaño y cuánto se adelanta. */
const FRONT = [[0.42, -1.7, 0.86, 0.03], [0.3, 1.78, 0.82, 0.03], [0.66, -1.16, 1, 0.05], [0.58, 1.24, 0.98, 0.05], [0.86, -0.62, 1, 0.03], [0.84, 0.7, 1.02, 0.03], [0.98, 0.06, 0.96, 0.02], [0.44, -0.5, 0.74, 0.12], [0.2, 0.62, 0.7, 0.13]], BACK = [[0.5, -1.42, 0.96], [0.44, 1.5, 0.94], [0.76, -0.9, 1.04], [0.72, 0.98, 1.04], [0.92, -0.3, 1.02], [0.94, 0.38, 1], [0.5, 0.05, 0.84], [0.24, -0.35, 0.66], [0.2, 0.4, 0.66]];
export function broadLeaves(k: O, g: O, o: { y0: number; y1: number; len?: number; c?: number; seed?: number; w?: number }): void {
  const L0 = o.len ?? 0.36, c = o.c ?? 0x3a8f55, S = o.seed ?? 0, W = o.w ?? 0.29, H = o.y1 - o.y0, flip = S % 2 ? -1 : 1, bend = 0.75;
  const leaf = (u: number, a: number, L: number, z: number, t: number, lit: number, i: number) => { const b = k.group(0.012 * Math.sin(5 * u), o.y0 + H * u, z, g) as THREE.Group; b.rotation.set(0.1, 0.22 * (rnd(S + i * 7) - 0.5), -a, "ZYX"); b.scale.setScalar(L0 * L * (0.94 + 0.12 * rnd(S + i))); k.mesh(bladeGeo(W, bend), tone(c, t), 0, 0.1, 0, 0, b); if (lit) painted(k.mesh(bladeGeo(W, bend, lit), tone(c, t * 1.28), 0, 0.1, 0, 0, b) as THREE.Mesh); };
  const had = new Set<THREE.Object3D>(g.children as THREE.Object3D[]);
  BACK.forEach(([u, a, L], i) => leaf(u, flip * a + 0.16 * (rnd(S + i * 3) - 0.5), L, -0.1, 0.66, 0, i)); FRONT.forEach(([u, a, L, z], i) => { const q = flip * a + 0.2 * (rnd(S + i * 5 + 1) - 0.5); leaf(u, q, L, z, i % 3 === 1 ? 1.08 : 0.96, q > 0 ? -1 : 1, i + 9); });
  (g.children as THREE.Object3D[]).filter((q) => !had.has(q)).forEach((q) => q.traverse((m) => { m.castShadow = false; })); shadowBlob(g, 0, o.y0 + 0.56 * H + 0.1, 0, L0 * 0.95, H * 0.5 + L0 * 0.55, L0 * 0.5);   // hoja a hoja, la sombra en la pared eran manchas de humedad: la de una copa entera
}
/** La sombra de una mata, de una pieza: un huevo que no se ve y solo la deja. */
export function shadowBlob(g: O, x: number, y: number, z: number, rx: number, ry: number, rz: number): void {
  const m = new THREE.Mesh(BLOB, SHADE); m.position.set(x, y, z); m.scale.set(rx, ry, rz); m.castShadow = true; m.receiveShadow = false; m.userData.noInk = m.userData.decor = m.userData.solo = true; m.name = "sombra"; g.add(m);
}
const BLOB = new THREE.SphereGeometry(1, 20, 14), SHADE = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
/** COPA ALTA Y ESTRECHA (un álamo): masas de hojas de más ancha a más fina, con la luz a un lado. Era un huevo liso con otro encima. */
export function poplarTop(k: O, g: O, c: number, i = 0): void {
  [[0, 0.42, -0.12, 1.02, 0.95, 0.76], [0.03, 1.02, -0.12, 0.98, 1.0, 0.8], [-0.02, 1.62, -0.1, 0.74, 0.86, 0.84], [-0.13, 0.5, 0.16, 0.66, 0.72, 1], [0.12, 0.98, 0.2, 0.66, 0.74, 1], [-0.06, 1.46, 0.16, 0.56, 0.72, 1.02], [0.01, 2.02, 0, 0.44, 0.64, 1.04], [0.13, 1.3, 0.34, 0.34, 0.44, 1.18], [-0.12, 0.78, 0.38, 0.32, 0.4, 1.16]].forEach(([x, y, z, w, h, t], j) => leafBall(k, 0.5, tone(c, t), x, y, z, g, i + j).scale.set(w, h, 0.8 * w));
}
