/** ROPA (24-12-2026). La ropa del reparto eran piezas sueltas pegadas al pecho: tirantes que flotaban, placa medio hundida, chaquetas cuya
 *  abertura era el cruce de dos bultos (una tira que se estrechaba y ensanchaba sola) y la camiseta de Earl partida en dos lóbulos. Aquí el
 *  tronco es una superficie conocida (radio según la altura, aplastada por delante) y todo se hace SOBRE ella: capas abiertas por delante
 *  con su grosor (`openCoat`) y parches que siguen la curva (`patch`: tirantes, corbata, bolsillo, delantal) o piezas apoyadas (`stick`). */
import * as THREE from "three";

/** Tronco: `r(y)` antes de escalar, `sx`/`sz` = ancho y fondo, `y0`–`y1` = de dónde a dónde va, `belly` = barriga que sale por delante. */
export type Trunk = { r: (y: number) => number; sx: number; sz: number; y0: number; y1: number; belly?: (y: number) => number };
/** Radio según la altura a partir de unos pocos puntos [radio, altura], con curva suave entre ellos (Catmull-Rom monótona de sobra aquí). */
export function profile(pts: [number, number][]) {
  return (y: number) => {
    if (y <= pts[0][1]) return pts[0][0]; const n = pts.length; if (y >= pts[n - 1][1]) return pts[n - 1][0];
    let i = 0; while (y > pts[i + 1][1]) i++;
    const [r1, y1] = pts[i], [r2, y2] = pts[i + 1], [r0, y0] = pts[Math.max(0, i - 1)], [r3, y3] = pts[Math.min(n - 1, i + 2)], h = y2 - y1, u = (y - y1) / h;
    const m1 = ((r2 - r0) / Math.max(1e-6, y2 - y0)) * h, m2 = ((r3 - r1) / Math.max(1e-6, y3 - y1)) * h, u2 = u * u, u3 = u2 * u;
    return Math.max(0.0005, (2 * u3 - 3 * u2 + 1) * r1 + (u3 - 2 * u2 + u) * m1 + (3 * u2 - 2 * u3) * r2 + (u3 - u2) * m2);
  };
}
/** Punto de la superficie a la altura `y` y al ángulo `f` (0 = delante), separado `lift` metros hacia fuera, y su normal. */
export function onTrunk(T: Trunk, f: number, y: number, lift = 0) {
  const r = T.r(y), s = Math.sin(f), c = Math.cos(f), b = T.belly ? T.belly(y) * Math.max(0, c) * c : 0;
  const n = new THREE.Vector3(s / T.sx, (T.r(y - 0.008) - T.r(y + 0.008)) / 0.016, c / T.sz).normalize();
  return { p: new THREE.Vector3(T.sx * r * s + n.x * lift, y + n.y * lift, T.sz * r * c + b + n.z * lift), n };
}
/** Ángulo del punto que está a `x` metros del centro, a esa altura (por delante; `back` = por la espalda). */
export const angleAt = (T: Trunk, x: number, y: number, back = false) => { const a = Math.asin(Math.max(-0.995, Math.min(0.995, x / (T.sx * T.r(y))))); return back ? Math.PI - a : a; };

function build(pos: number[], uv: number[], idx: number[]) {
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** Cuerpo cerrado (camiseta, jersey): la superficie entera, con su barriga. */
export function trunkGeo(T: Trunk, lift = 0, cols = 40, rows = 26) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const y = T.y0 + (T.y1 - T.y0) * (j / rows), { p } = onTrunk(T, (i / cols) * 2 * Math.PI - Math.PI, y, lift); pos.push(p.x, p.y, p.z); uv.push(i / cols, j / rows); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = build(pos, uv, idx), N = g.attributes.normal;   // costura de la espalda: la misma normal a los dos lados
  for (let j = 0; j <= rows; j++) { const a = j * (cols + 1), b = a + cols, v = new THREE.Vector3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); }
  return g;
}
/** CADERA DEL PANTALÓN (24-12-2026): une el cinturón con las dos piernas. Sin ella la camisa asomaba por debajo del cinturón y las piernas salían de
 *  la nada. `rx`, `rz`: medio ancho y medio fondo en la cintura; `top`: hasta dónde sube por debajo del cinturón. Va con las piernas, no con el tronco. */
export const pelvisGeo = (rx: number, rz: number, top: number) => trunkGeo({ r: profile([[0.32, -0.18], [0.62, -0.155], [0.86, -0.105], [0.97, -0.045], [1, 0.005], [0.985, top]]), sx: rx, sz: rz, y0: -0.18, y1: top }, 0, 28, 14);
/** Chaqueta, rebeca, bata o camisa abierta: envuelve el tronco y se abre por delante `gap(u)` radianes a cada lado (u = 0 abajo, 1 en el
 *  cuello). Tiene grosor, así que el borde se ve redondo y la tinta le saca una sola línea limpia. */
export function openCoat(T: Trunk, y0: number, y1: number, gap: (u: number) => number, thick = 0.02, cols = 36, rows = 24) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], ring = 2 * (cols + 1);
  for (let j = 0; j <= rows + 1; j++) for (let k = 0; k < ring; k++) {
    const v = Math.min(1, j / rows), y = y0 + (y1 - y0) * v, g0 = gap(v), out = k <= cols, i = out ? k : 2 * cols + 1 - k, f = g0 + (2 * Math.PI - 2 * g0) * (i / cols);
    const rim = Math.min(1, Math.min(i, cols - i) / 1.2), lift = out ? thick * (0.55 + 0.45 * rim) : -0.004;
    const { p } = onTrunk(T, f, y, j > rows ? -0.01 : lift); pos.push(p.x, p.y, p.z); uv.push(((f + Math.PI) / (2 * Math.PI)) % 1.0001, v);
  }
  for (let j = 0; j <= rows; j++) for (let k = 0; k < ring; k++) { const k2 = (k + 1) % ring, a = j * ring + k, b = j * ring + k2, c = a + ring, d = b + ring; idx.push(a, b, c, b, d, c); }
  for (let k = 1; k < cols; k++) idx.push(k, ring - 1 - k, k + 1, k, ring - k, ring - 1 - k);   // canto de abajo
  return build(pos, uv, idx);
}
/** Parche que sigue la curva: `edge(v)` da [y, xIzq, xDer] para v de 0 (abajo) a 1 (arriba). Va levantado `thick` y con los cantos cerrados. */
export function patch(T: Trunk, edge: (v: number) => [number, number, number], thick = 0.014, cols = 8, rows = 18, back = false) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], C = cols + 3, R = rows + 3;
  for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) {
    const v = Math.min(1, Math.max(0, (j - 1) / rows)), u = Math.min(1, Math.max(0, (i - 1) / cols)), [y, a, b] = edge(v), under = j === 0 || j === R - 1 || i === 0 || i === C - 1;
    const near = Math.min(Math.min(u, 1 - u) * cols, Math.min(v, 1 - v) * rows), x = a + (b - a) * u, { p } = onTrunk(T, angleAt(T, x, y, back), y, under ? -0.012 : thick * (near < 0.5 ? 0.7 : 1));
    pos.push(p.x, p.y, p.z); uv.push(u, v);
  }
  for (let j = 0; j < R - 1; j++) for (let i = 0; i < C - 1; i++) { const a = j * C + i, b = a + 1, c = a + C, d = c + 1; if (back) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
  return build(pos, uv, idx);
}
/** Tirante completo: sube por delante desde el cinturón, pasa por el hombro y baja por la espalda, a `x0` del centro abajo y `x1` arriba. */
export function strap(T: Trunk, x0: number, x1: number, w: number, ya: number, yb: number, thick = 0.011) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], M = 44, C = 6;
  for (let j = 0; j <= M; j++) for (let i = 0; i < C; i++) {
    const u = j / M, front = u < 0.5, v = front ? u * 2 : (1 - u) * 2, y = ya + (yb - ya) * Math.sin(v * Math.PI / 2), x = x0 + (x1 - x0) * v, off = [-0.5, -0.5, -0.17, 0.17, 0.5, 0.5][i] * w, under = i === 0 || i === C - 1;
    const { p } = onTrunk(T, angleAt(T, x + off, y, !front), y, under ? -0.01 : thick); pos.push(p.x, p.y, p.z); uv.push(i / (C - 1), u);
  }
  for (let j = 0; j < M; j++) for (let i = 0; i < C - 1; i++) { const a = j * C + i, b = a + 1, c = a + C, d = c + 1; idx.push(a, b, c, b, d, c); }
  return build(pos, uv, idx);
}
/** Apoya un objeto (placa, botón, chapa) en la superficie, mirando hacia fuera: su +z queda en la normal. */
export function stick(o: THREE.Object3D, T: Trunk, x: number, y: number, lift = 0.004) {
  const { p, n } = onTrunk(T, angleAt(T, x, y), y, lift); o.position.copy(p); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n); return o;
}
