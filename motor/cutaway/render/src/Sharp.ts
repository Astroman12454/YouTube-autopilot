/** DIBUJOS SIEMPRE NÍTIDOS (31-12-2026, Luis: «hay que seguir mejorando los gráficos»). Un dibujo pegado a una pieza (los productos del supermercado, el mantel, la ciudad por la ventana, la foto de la pantalla)
 *  se pintaba siempre en un lienzo de los mismos puntos, midiera diez centímetros o cinco metros: medido en 590 sitios, veinte clases de piezas salían ampliadas de 1,5 a 9 veces y al lado de la línea, que sí es
 *  nítida, se veían borrosas. Ahora cada dibujo guarda cómo se pinta (`repaintable`) y, con el sitio montado y sabiendo desde dónde se va a mirar, el que no llega se vuelve a pintar con los puntos que ocupa
 *  en pantalla (`sharpen`). */
import * as THREE from "three";
import { has } from "./upgrades";
import { VIEW, seen } from "./View";

type Redo = { w: number; h: number; k: number; draw: (c: CanvasRenderingContext2D) => void };
const REDO = new WeakMap<object, Redo>(), A = new THREE.Vector3();   // por lienzo: hay texturas que son copia de otra y comparten el mismo
/** Más allá de esto un lienzo pesa más de lo que se ve. */
export const MOST = { side: 3072, area: 4.6e6 };
/** Al crear la textura: `w` × `h` son las medidas con las que hace sus cuentas `draw`, y `k` los puntos de más que ya lleva su lienzo (`Hd.fine`). */
export function repaintable<T extends THREE.Texture>(t: T, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): T {
  const cv = t.image as HTMLCanvasElement | undefined; if (cv && w > 0 && h > 0) REDO.set(cv, { w, h, k: cv.width / w || 1, draw }); return t;
}
/** La medida de verdad de la pieza aunque ahora esté encogida (lo que aparece de golpe se monta a escala 0,001). */
const FULL = new THREE.Matrix4(), PS = new THREE.Vector3(), QT = new THREE.Quaternion(), SC = new THREE.Vector3();
function grown(m: THREE.Object3D): THREE.Matrix4 {
  m.matrixWorld.decompose(PS, QT, SC); if (Math.min(Math.abs(SC.x), Math.abs(SC.y)) > 0.12) return m.matrixWorld;
  let s = 1; for (let q: THREE.Object3D | null = m; q; q = q.parent) if (Math.abs(q.scale.x) > 0.12) s *= Math.abs(q.scale.x); return FULL.compose(PS, QT, SC.setScalar(s));
}
/** Cuántas veces ampliado sale en pantalla lo pintado (1 = un punto del lienzo por punto de la pantalla), en el peor momento del plano. `near`: lo que se ve; `far`: lo que ahora queda fuera, como si entrase. */
export function blur(m: THREE.Mesh, map: THREE.Texture): { near: number; far: number } {
  const im = map.image as HTMLCanvasElement, P = m.geometry.attributes.position, U = m.geometry.attributes.uv, X = m.geometry.index; if (!im || !P || !U) return { near: 0, far: 0 };
  const n = (X ? X.count : P.count) / 3, st = Math.max(1, Math.floor(n / 24)), rx = Math.abs(map.repeat?.x || 1), ry = Math.abs(map.repeat?.y || 1), M = grown(m), T: { p: THREE.Vector3[]; t: number }[] = []; let world = 0, all = 0;
  for (let i = 0; i < n; i += st) { const I = [0, 1, 2].map((j) => (X ? X.getX(i * 3 + j) : i * 3 + j)), p = I.map((j) => new THREE.Vector3().fromBufferAttribute(P, j).applyMatrix4(M)), t = flat2(I.map((j) => [U.getX(j) * im.width * rx, U.getY(j) * im.height * ry])); T.push({ p, t }); all += t; world += A.copy(p[1]).sub(p[0]).cross(B.copy(p[2]).sub(p[0])).length() / 2; }
  if (!(all > 0)) return { near: 0, far: 0 }; const by = Math.sqrt(world / all), far = by * (VIEW.on && VIEW.at.length ? 960 / (Math.max(1, VIEW.at[0].d) * Math.tan((VIEW.fov * Math.PI) / 360)) : 430); let near = 0;   // sin cámara puesta a mano, la de un plano de cuerpo entero
  if (!VIEW.on || !VIEW.at.length) return { near: far, far };
  for (const v of VIEW.at) { let s = 0, t = 0; for (const q of T) { const S = q.p.map((a) => seen(v, a.x, a.y, a.z)); if (S.some((e) => e.far < 0.3) || S.every((e) => e.u > 1.15) || S.every((e) => e.u < -1.15) || S.every((e) => e.v > 1.1) || S.every((e) => e.v < -1.1)) continue; s += flat2(S.map((e) => [e.u * 540, e.v * 960])); t += q.t; } if (t > 0) near = Math.max(near, Math.sqrt(s / t)); }
  return { near, far };
}
const B = new THREE.Vector3();
const flat2 = (p: number[][]) => Math.abs((p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[2][0] - p[0][0]) * (p[1][1] - p[0][1])) / 2;
/** Con el sitio montado: lo que se vería ampliado se vuelve a pintar más fino. Devuelve cuántos dibujos ha rehecho. */
export function sharpen(root: THREE.Object3D): number {
  if (!has("clean_frame") || typeof document === "undefined") return 0; const need = new Map<HTMLCanvasElement, { near: number; far: number; maps: Set<THREE.Texture> }>(); root.updateMatrixWorld(true);
  root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; for (const q of Array.isArray(m.material) ? m.material : [m.material]) { const t = (q as THREE.MeshBasicMaterial)?.map; const cv = t?.image as HTMLCanvasElement | undefined; if (!t || !cv || !REDO.has(cv)) continue; const b = blur(m, t), w = need.get(cv) ?? { near: 0, far: 0, maps: new Set<THREE.Texture>() }; w.near = Math.max(w.near, b.near); w.far = Math.max(w.far, b.far); w.maps.add(t); need.set(cv, w); } });
  let n = 0; need.forEach(({ near, far, maps }, cv) => { const b = near > 0 ? near : far / 1.6; if (b < 1.12) return; const r = REDO.get(cv)!;   // lo que no se ve al empezar (lo que entra después) también, con menos puntos
    const k = Math.min(r.k * b * 1.15, MOST.side / Math.max(r.w, r.h), Math.sqrt((near > 0 ? MOST.area : MOST.area / 3) / (r.w * r.h))); if (k < r.k * 1.1) return;   // un 15 % de margen: los acercamientos
    cv.width = Math.round(r.w * k); cv.height = Math.round(r.h * k); const c = cv.getContext("2d"); if (!c) return; (cv as HTMLCanvasElement & { hd?: number }).hd = k; c.scale(k, k); r.draw(c); r.k = k; maps.forEach((t) => { t.dispose(); t.needsUpdate = true; }); n++; });
  return n;
}
