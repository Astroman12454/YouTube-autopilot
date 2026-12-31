/** JARDÍN DE DIBUJO (31-12-2026, visto en «Some guy is following you»: el arbusto donde se esconde era un erizo de cristales rotos; los setos, pelotas en fila; y las flores de las ventanas, canicas). Las hojas van siempre en masas festoneadas
 *  (`FxShapes.leafShape`), de dos o tres verdes con la luz arriba, unos trazos de hoja pintados y flores de cinco pétalos. Medidas en metros; de frente, +z. Para una planta nueva, usa esto y no `k.ball`. */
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
  const lumps = r > 0.4 ? 11 : r > 0.2 ? 9 : 7, key = `${((i % 6) + 6) % 6}|${lumps}|${r.toFixed(3)}`; let q = BALLS.get(key); if (!q) { q = leafShape(i, lumps).clone(); q.computeBoundingBox(); const b = q.boundingBox!, s = (2 * r) / (b.max.x - b.min.x); q.scale(s, (2 * r) / (b.max.y - b.min.y), 1.15 * s); q.boundingBox = q.boundingSphere = null; BALLS.set(key, q); }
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
/** ARBUSTO grande, para esconderse detrás o llenar un rincón: `w` ancho, `h` alto, `c` verde, `flowers` cuántas (6), `seed`. */
export function leafyBush(k: O, g: O, o: O = {}): void {
  const W = o.w ?? 1.6, H = o.h ?? 0.9, c = o.c ?? 0x46a24c, S = Math.round(o.seed ?? 0), D = Math.min(0.42 * W, 0.62), lump = (q: number, x: number, y: number, z: number, w: number, h: number, d: number, i: number) => leafBall(k, 0.5, tone(c, q), x * W, y * H, z * D, g, S + i).scale.set(w * W, h * H, d * D);
  lump(0.76, 0, 0.5, -0.25, 1, 1.06, 1.1, 0); lump(0.9, -0.26, 0.36, 0.22, 0.56, 0.78, 0.9, 1); lump(0.9, 0.29, 0.33, 0.25, 0.5, 0.7, 0.9, 2); lump(1.02, 0.02, 0.4, 0.42, 0.5, 0.74, 0.8, 3); lump(1.16, -0.05, 0.66, 0.5, 0.32, 0.36, 0.5, 4);
  nips(k, g, c, ([[-0.34, 0.5], [-0.24, 0.24], [0.1, 0.32], [0.28, 0.46], [0.36, 0.2], [-0.04, 0.56], [0.12, 0.74], [-0.14, 0.12]] as [number, number][]).map(([x, y]) => [x * W, y * H, (0.92 - 0.5 * Math.abs(x)) * D] as [number, number, number]), 0.6 + 0.4 * H);
  const n = o.flowers ?? 6; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n - 0.5; bloom(k, 0.055 + 0.018 * rnd(S + i), PETALS[(S + (o.fc ?? 0) + (i % 2)) % 5], u * 0.86 * W, (0.24 + 0.52 * rnd(S * 7 + i * 5)) * H, (1.0 - 0.55 * Math.abs(u)) * D, g, i); }
}
/** SETO de `x0` a `x1`, de alto `h`: una masa seguida con el borde festoneado y dos verdes. `gap`: [x, medio ancho] del hueco de la entrada. */
export function hedgeRow(k: O, g: O, o: O): void {
  const h = o.h ?? 0.95, c = o.c ?? 0x3f9a48, z = o.z ?? 0, step = 0.86 * h, n = Math.max(1, Math.round((o.x1 - o.x0) / step)); for (let i = 0; i <= n; i++) { const x = o.x0 + ((o.x1 - o.x0) * i) / n; if (o.gap && Math.abs(x - o.gap[0]) < o.gap[1]) continue;
    leafBall(k, 0.5, tone(c, i % 2 ? 0.88 : 1), x, 0.46 * h, z - (i % 2 ? 0.05 : 0), g, i).scale.set(1.2 * h, (1.06 + 0.06 * rnd(i)) * h, 0.8 * h); nips(k, g, c, [[x + (rnd(i * 5) - 0.5) * 0.5 * h, (0.3 + 0.4 * rnd(i * 3 + 2)) * h, z + 0.44 * h]], 0.85); }
}
/** JARDINERA de ventana: cajón, hojas que asoman por el borde y flores. `w` ancho, `n` flores; el borde de arriba del cajón, en y = 0. */
export function flowerBox(k: O, g: O, o: O): void {
  const w = o.w ?? 1.2, n = o.n ?? 5, S = Math.round(o.seed ?? 0), c = o.c ?? 0xa8703e; k.box(w, 0.2, 0.24, c, 0, -0.1, 0, 0.02, g); k.box(w + 0.05, 0.05, 0.27, tone(c, 1.14), 0, -0.01, 0, 0.012, g);
  for (let i = 0; i < 4; i++) leafBall(k, 0.13, i % 2 ? 0x57ad4c : 0x3f9145, ((i + 0.5) / 4 - 0.5) * w, 0.07, -0.01, g, S + i).scale.set(1.35, 0.95, 0.9);
  for (let i = 0; i < n; i++) bloom(k, 0.082, PETALS[(S + i) % 3], ((i + 0.5) / n - 0.5) * (w - 0.1), 0.1 + 0.07 * ((i + S) % 2), 0.12, g, i + S);
}
