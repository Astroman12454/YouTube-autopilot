/** LA CAJA REDONDEADA DE THREE, LA MISMA PERO AL INSTANTE (24-12-2026). Casi todo el motor son cajas de estas, y calcularlas era la mitad de lo que se
 *  tardaba en montar un sitio: por cada vértice se medían dos ángulos, y siempre salen los mismos. Aquí se miden una vez por número de tramos y luego
 *  solo se estiran a la medida (mismas posiciones, normales y texturas, número a número: `tests/test_speed_24dec.py`).
 *  Y los cantos llevan los tramos que se ven: todos iban con ocho, también los de un botón de un centímetro, y esas cajas eran dos tercios de los
 *  triángulos de cada fotograma. */
import * as THREE from "three";

type Tpl = { count: number; sg: Float64Array; nr: Float64Array; nf: Float32Array; ang: [Float64Array, Float64Array]; pos: [Uint8Array, Uint8Array]; ax: [Uint8Array, Uint8Array]; inv: [Uint8Array, Uint8Array] };
const TPL = new Map<number, Tpl>(), V = new THREE.Vector3(), D = new THREE.Vector3();
// cara → [eje de u, eje que se aplana, ¿1−u?], [eje de v, eje que se aplana, ¿1−v?] (RoundedBoxGeometry de Three r170)
const FACE: [number[], [number, number, number], [number, number, number]][] = [[[1, 0, 0], [2, 1, 0], [1, 2, 1]], [[-1, 0, 0], [2, 1, 1], [1, 2, 1]], [[0, 1, 0], [0, 2, 1], [2, 0, 0]], [[0, -1, 0], [0, 2, 1], [2, 0, 1]], [[0, 0, 1], [0, 1, 1], [1, 0, 1]], [[0, 0, -1], [0, 1, 0], [1, 0, 1]]];
function template(S: number): Tpl {
  const g = new THREE.BoxGeometry(1, 1, 1, S, S, S).toNonIndexed(), p = g.attributes.position.array, n = p.length / 3, half = 0.5 / S;
  const T: Tpl = { count: n, sg: new Float64Array(n * 3), nr: new Float64Array(n * 3), nf: new Float32Array(n * 3), ang: [new Float64Array(n), new Float64Array(n)], pos: [new Uint8Array(n), new Uint8Array(n)], ax: [new Uint8Array(n), new Uint8Array(n)], inv: [new Uint8Array(n), new Uint8Array(n)] };
  for (let i = 0; i < n; i++) {
    const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; V.set(x - Math.sign(x) * half, y - Math.sign(y) * half, z - Math.sign(z) * half).normalize();
    T.sg.set([Math.sign(x), Math.sign(y), Math.sign(z)], i * 3); T.nr.set([V.x, V.y, V.z], i * 3); T.nf.set([V.x, V.y, V.z], i * 3);
    const [dir, U, W] = FACE[Math.floor((i * 6) / n)]; D.fromArray(dir); const nx = V.x, ny = V.y, nz = V.z;
    [U, W].forEach(([axis, flat, inv], k) => { V.set(nx, ny, nz).setComponent(flat, 0).normalize(); T.ang[k][i] = 1 - V.angleTo(D) / (Math.PI / 4); T.pos[k][i] = Math.sign(V.getComponent(axis)) === 1 ? 1 : 0; T.ax[k][i] = axis; T.inv[k][i] = inv; });
  }
  return T;
}
export function roundedBox(w: number, h: number, d: number, segments = 4, r = 0.1): THREE.BufferGeometry {
  const S = segments * 2 + 1, R = Math.min(w / 2, h / 2, d / 2, r); let T = TPL.get(S); if (!T) TPL.set(S, T = template(S));
  const n = T.count, P = new Float32Array(n * 3), UV = new Float32Array(n * 2), B = [w / 2 - R, h / 2 - R, d / 2 - R], size = [w, h, d], { sg, nr } = T;
  for (let i = 0; i < n * 3; i += 3) { P[i] = B[0] * sg[i] + nr[i] * R; P[i + 1] = B[1] * sg[i + 1] + nr[i + 1] * R; P[i + 2] = B[2] * sg[i + 2] + nr[i + 2] * R; }
  const arc = (2 * Math.PI * R) / 4, mid = size.map((q) => Math.max(q - 2 * R, 0)), arcU = mid.map((m) => (0.5 * arc) / (arc + m)), lenU = mid.map((m) => m / (arc + m));
  for (let k = 0; k < 2; k++) { const A = T.ang[k], G = T.pos[k], X = T.ax[k], I = T.inv[k]; for (let i = 0; i < n; i++) { const a = X[i], q = arcU[a], u = G[i] ? A[i] * q : lenU[a] + q + q * (1 - A[i]); UV[i * 2 + k] = I[i] ? 1 - u : u; } }
  const g = new THREE.BufferGeometry(); (g as { type: string }).type = "BoxGeometry";   // la nieve reconoce las cajas por aquí
  g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(T.nf.slice(), 3)); g.setAttribute("uv", new THREE.BufferAttribute(UV, 2));
  return g;
}
/** Tramos del canto según su radio (m): el error de la silueta se queda por debajo de un milímetro, menos de medio píxel a la distancia del personaje. */
export const boxSegments = (r: number) => (r < 0.009 ? 1 : r < 0.035 ? 2 : r < 0.07 ? 3 : 4);
export const ballSegments = (r: number): [number, number] => (r < 0.02 ? [12, 8] : r < 0.045 ? [18, 12] : r < 0.24 ? [24, 16] : r < 0.6 ? [38, 24] : [56, 36]);   // de cerca, a una barriga de un metro se le contaban las esquinas (26-12-2026)
/** Lados de un cilindro según su grosor: lo mismo, para el canto de una mesa redonda o de un bidón. */
export const roundSegments = (r: number) => (r < 0.25 ? 20 : r < 0.6 ? 32 : 48);
