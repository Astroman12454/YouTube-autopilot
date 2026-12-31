/** FORMAS DE DIBUJOS PARA LOS EFECTOS (24-12-2026, repaso entero del motor; vídeo real «borracho a la carrera»): el polvo de la carrera se leía
 *  como un montón de patatas (cada bola con su contorno), las llamas de los pies como conos de tráfico y la estela como un casco transparente
 *  flotando con un aro blanco en las piernas. Aquí están las piezas nuevas:
 *   - NUBE: varias bolas fundidas en UNA malla con las normales abiertas hacia fuera desde el centro (el truco de las copas de los árboles):
 *     la luz y la tinta la ven como un solo bulto con bordes de nube, sin rayas por dentro.
 *   - LLAMA: lengua con panza y punta que se dobla, naranja por fuera y amarilla por dentro.
 *   - GOTA y RAYA de velocidad.
 *  Todo es geometría fija; el movimiento lo pone cada efecto en función del tiempo. */
import * as THREE from "three";
import { has } from "./upgrades";

const rnd = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7 + 17.3) * 43758.5453; return v - Math.floor(v); };

/** Nube de ~1 m de ancho centrada en el origen. `seed` cambia la silueta. */
export function cloudGeo(seed = 1, lumps = 8, wide = 1.15, rim = 0): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], v = new THREE.Vector3(), n = new THREE.Vector3(), o = new THREE.Vector3();
  const L: number[][] = [];
  for (let i = 0; i < lumps; i++) {
    const a = (i / (lumps - 1)) * Math.PI * 2 + 0.5 * rnd(seed, i), R = i ? 0.17 + 0.11 * rnd(seed, i + 9) : 0.3, d = i ? 0.27 + 0.07 * rnd(seed, i + 31) : 0;
    L.push([Math.cos(a) * d * wide, Math.sin(a) * d * 0.74, i ? (rnd(seed, i + 20) - 0.5) * 0.18 : 0, R]);
  }
  // `rim`: racimos pequeños justo en el borde (31-12-2026: un árbol de cerca era una bola lisa; los bultos grandes, de más de un metro, no se leían como hojas)
  const big = L.length; for (let i = 0; i < rim; i++) { const a = ((i + 0.5 * rnd(seed, i + 50)) / rim) * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), R = 0.088 + 0.04 * rnd(seed, i + 70); let out = 0; for (const [cx, cy, , r] of L.slice(0, big)) { const q = x * cx + y * cy, h = r * r - (cx * cx + cy * cy - q * q); if (h > 0) out = Math.max(out, q + Math.sqrt(h)); } L.push([x * (out - 0.35 * R), y * (out - 0.35 * R), 0.05 + 0.06 * rnd(seed, i + 90), R]); }
  for (const [cx, cy, cz, R] of L) {
    const g = new THREE.SphereGeometry(R, 14, 10), P = g.attributes.position, N = g.attributes.normal, base = pos.length / 3;
    for (let j = 0; j < P.count; j++) {
      v.fromBufferAttribute(P, j).add(o.set(cx, cy, cz)); pos.push(v.x, v.y, v.z);
      n.fromBufferAttribute(N, j).multiplyScalar(0.3).add(o.set(v.x / wide, v.y / 0.74, v.z * 1.3).normalize().multiplyScalar(0.7)).normalize(); nor.push(n.x, n.y, n.z);
    }
    const I = g.index!; for (let j = 0; j < I.count; j++) idx.push(base + I.getX(j)); g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); out.setIndex(idx); return out;
}
/** Llama de 1 m de alto con la base en el origen: panza abajo, punta arriba y un poco ladeada (`bend`). */
export function flameGeo(bend = 0.16): THREE.BufferGeometry {
  const prof = [[0.02, 0], [0.17, 0.04], [0.27, 0.15], [0.29, 0.28], [0.24, 0.44], [0.16, 0.62], [0.085, 0.8], [0.03, 0.94], [0.001, 1]].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(prof, 12), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const y = P.getY(i); P.setX(i, P.getX(i) + bend * Math.sin(y * 3.3) * y); }
  g.computeVertexNormals(); return g;
}
/** Gota (sudor, lágrimas, agua): redonda por abajo y con punta arriba, 1 de alto. */
export function dropGeo(): THREE.BufferGeometry {
  // perfil suave y 28 lados: con 12, de cerca la gota de sudor salía tallada como un diamante (25-12-2026)
  const c = new THREE.SplineCurve([[0.001, 0], [0.17, 0.03], [0.29, 0.14], [0.33, 0.29], [0.28, 0.46], [0.17, 0.65], [0.07, 0.84], [0.001, 1]].map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.LatheGeometry(c.getPoints(24).map((p) => new THREE.Vector2(Math.max(0.001, p.x), p.y)), 28);
}
/** Raya de velocidad: huso fino de 1 m a lo largo de −z (la cabeza en el origen, la cola detrás). */
export function streakGeo(): THREE.BufferGeometry {
  const g = new THREE.LatheGeometry([[0.001, 0], [0.5, 0.1], [0.42, 0.35], [0.001, 1]].map(([x, y]) => new THREE.Vector2(x, y)), 6); g.rotateX(-Math.PI / 2); return g;
}
const CLOUDS: THREE.BufferGeometry[] = [];
/** Una de las cinco siluetas de nube (compartidas: no se construyen en cada plano). */
/** 24-12-2026: van aplastadas de fondo. Con su bulto entero, cada bola quedaba a otra distancia y la tinta le repasaba el borde a cada una: la
 *  nube del cambio de traje parecía una coliflor. Así solo se dibuja la silueta, como en los dibujos. */
export const cloudShape = (i: number) => { let q = CLOUDS[i % 5]; if (!q) { q = CLOUDS[i % 5] = cloudGeo(1 + (i % 5) * 3, 7 + (i % 3)); const p = q.attributes.position, N = q.attributes.normal, v = new THREE.Vector3(); for (let j = 0; j < p.count; j++) { v.set(p.getX(j) * 1.1, p.getY(j) * 1.5 + 0.12, p.getZ(j) >= 0 ? 0.62 : -0.62).normalize(); N.setXYZ(j, v.x, v.y, v.z); p.setZ(j, p.getZ(j) * 0.16); } q.boundingBox = q.boundingSphere = null; } return q; };
/** La misma nube, del tamaño de una bola de radio `r`: para el humo y el polvo de las piezas, que eran esferas y se leían como pelotas. */
export const puffGeo = (i: number, r: number) => cloudShape(i).clone().scale(2.2 * r, 2.2 * r, 2.2 * r);
/** Nubecilla de humo, polvo o peste de una pieza, ya montada: dos tonos limpios y la línea gorda de los efectos (con el material del sitio salía gris y a manchas). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function puff(g: any, i: number, r: number, color: number, glow = 0.25): THREE.Mesh {
  const mat = new THREE.MeshToonMaterial({ color, emissive: color, emissiveIntensity: glow }); mat.defines = { ...(mat.defines ?? {}), CEL_EXTRA: "" };
  const m = new THREE.Mesh(puffGeo(i, r), mat); m.castShadow = false; m.userData.air = true; m.userData.noInk = true; g.add(m); return m;
}
/** Vida de una nubecilla: sale de golpe, se hincha un poco más despacio y se deshace encogiendo. u = 0..1. */
export const puffScale = (u: number) => (u <= 0 || u >= 1 ? 0 : u < 0.18 ? 0.25 + 0.6 * Math.sin((u / 0.18) * Math.PI / 2) : u < 0.5 ? 0.85 + 0.15 * Math.sin(((u - 0.18) / 0.32) * Math.PI / 2) : Math.cos(((u - 0.5) / 0.5) * Math.PI / 2));

const LEAVES = new Map<string, THREE.BufferGeometry>();
/** Copa de árbol o mata: el mismo truco de la nube con más racimos (silueta festoneada de dibujo animado y un solo bulto de luz). Compartida. */
export function leafShape(i: number, lumps = 11): THREE.BufferGeometry { const rim = has("clean_frame") && lumps > 11 ? 15 : 0, k = `${((i % 6) + 6) % 6}|${lumps}|${rim}`; if (!LEAVES.has(k)) LEAVES.set(k, cloudGeo(40 + (((i % 6) + 6) % 6) * 7, lumps, 1.2, rim)); return LEAVES.get(k)!; }
/** Hoja larga (palmera de interior, helecho): lámina de 1 m que nace en el origen, sube y se dobla hacia +z; con nervio. */
export function frondGeo(droop = 0.9, w = 0.16): THREE.BufferGeometry {
  const n = 8, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) { const u = i / n, a = droop * u * u * 1.4, r = w * Math.sin(Math.PI * Math.min(1, 0.12 + 0.88 * u)) * (1 - 0.25 * u), y = Math.sin(1.25 - a) * u * 0.95, z = Math.cos(1.25 - a) * u; pos.push(-r, y - 0.02, z, 0, y + 0.02, z, r, y - 0.02, z); }
  for (let i = 0; i < n; i++) { const b = i * 3; for (const q of [0, 1]) idx.push(b + q, b + q + 1, b + q + 3, b + q + 1, b + q + 4, b + q + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx.concat(idx.slice().reverse())); g.computeVertexNormals(); return g;
}

let TUFT: THREE.BufferGeometry | null = null;
/** Mata de hierba de dibujo (25-12-2026): siete hojas planas que nacen juntas y se abren en abanico, cada una doblada hacia su lado y acabada en punta. De cara a +z. Compartida. */
export function grassTuft(): THREE.BufferGeometry {
  if (TUFT) return TUFT; const P: number[] = [], I: number[] = [], n = 5;
  [[-1.02, 0.2, -0.05], [-0.62, 0.27, 0.02], [-0.27, 0.33, -0.03], [0.05, 0.36, 0.03], [0.36, 0.31, -0.02], [0.7, 0.26, 0.03], [1.1, 0.18, -0.04]].forEach(([a, h, z]) => { const at = P.length / 3, w = 0.021 + 0.03 * h; for (let i = 0; i <= n; i++) { const u = i / n, q = a * (0.35 + 0.75 * u), x = a * 0.045 + Math.sin(q) * h * u, y = Math.cos(q) * h * u - 0.01, t = w * (1 - u ** 1.7) * (0.75 + 0.5 * Math.min(1, u * 3)), c = Math.cos(q), s = Math.sin(q); P.push(x - c * t, y + s * t, z, x + c * t, y - s * t, z); if (i < n) { const k = at + 2 * i; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k, k + 2, k + 1, k + 1, k + 2, k + 3); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const N = new Float32Array(P.length); for (let i = 0; i < N.length; i += 3) { N[i + 1] = 0.8; N[i + 2] = 0.6; } g.setAttribute("normal", new THREE.BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); TUFT = g; return g;   // todas con la misma luz: un color, como pintada
}

let BLOOM: THREE.BufferGeometry | null = null;
/** Flor de cinco pétalos de 1 m, de cara a +z (matas y arbustos: eran bolitas de colores). Compartida. */
export function bloomGeo(): THREE.BufferGeometry {
  if (BLOOM) return BLOOM; const s = new THREE.Shape(), N = 60; for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, r = 0.32 + 0.18 * Math.pow(Math.abs(Math.cos(a * 2.5)), 0.7); if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  BLOOM = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 4 }); return BLOOM;
}

const FIRS = new Map<number, THREE.BufferGeometry>();
/** Falda de un pino (0 abajo, 1 en medio, 2 arriba): ramas que acaban en pico y caen un poco, con la base en y = 0. Eran tres conos lisos (25-12-2026). Compartidas. */
export function firTier(j: number, v = 0): THREE.BufferGeometry {   // `v`: girada, para que dos pinos no sean el mismo (en la propia figura: girando la malla, su caja crecía y «atravesaba» la casa de al lado)
  const key = j + 3 * v; if (FIRS.has(key)) return FIRS.get(key)!; const r = 0.85 - j * 0.2, h = 1.18 - j * 0.04, n = 11 - j * 2, seg = n * 4, rows = 5, P: number[] = [], I: number[] = [], geo = new THREE.BufferGeometry();
  for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2, w = 0.5 + 0.5 * Math.cos(a * n + j), big = 1 + 0.055 * Math.sin(a * 3 + j * 1.7); for (let q = 0; q <= rows; q++) { const u = q / rows, rr = r * big * (1 - u) * (1 - 0.2 * (1 - w) * (1 - u) ** 0.6) + 0.012; P.push(Math.sin(a + v * 1.3 + j) * rr, h * u ** 0.88 - 0.16 * w * (1 - u) ** 2.4, Math.cos(a + v * 1.3 + j) * rr); } }
  for (let i = 0; i < seg; i++) for (let q = 0; q < rows; q++) { const a = i * (rows + 1) + q, b = a + rows + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  // tapa de abajo: vista desde una cuesta no se ve hueco
  const c0 = P.length / 3; P.push(0, 0.1, 0); for (let i = 0; i < seg; i++) I.push(c0, (i + 1) * (rows + 1), i * (rows + 1));
  geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); geo.setIndex(I); geo.computeVertexNormals(); geo.userData.fir = [j, v]; FIRS.set(key, geo); return geo;
}
const FIRSNOW = new Map<number, THREE.BufferGeometry>();
/** La nieve de esa falda: un manto que cubre la mitad de arriba, baja más por cada rama y acaba en un borde gordo y ondulado (25-12-2026: con las ramas nuevas, los pinos de los
 *  sitios nevados se habían quedado verdes). Mismas medidas que `firTier`. Compartidas. */
export function firSnow(j: number, v = 0): THREE.BufferGeometry {
  const key = j + 3 * v; if (FIRSNOW.has(key)) return FIRSNOW.get(key)!; const r = 0.85 - j * 0.2, h = 1.18 - j * 0.04, n = 11 - j * 2, seg = n * 6, rows = 7, P: number[] = [], I: number[] = [], geo = new THREE.BufferGeometry();
  for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2, w = 0.5 + 0.5 * Math.cos(a * n + j), big = 1 + 0.055 * Math.sin(a * 3 + j * 1.7), u0 = 0.4 - 0.2 * w + 0.07 * Math.sin(a * 4 + v * 2 + j);
    for (let q = 0; q <= rows; q++) { const e = q / rows, u = u0 + (1 - u0) * e, lip = q === 0 ? 0 : 0.03 + 0.022 * Math.sin(Math.PI * Math.min(1, e * 1.6)), rr = r * big * (1 - u) * (1 - 0.2 * (1 - w) * (1 - u) ** 0.6) + 0.012 + lip * (1 - 0.5 * e); P.push(Math.sin(a + v * 1.3 + j) * rr, h * u ** 0.88 - 0.16 * w * (1 - u) ** 2.4 + (q === 0 ? -0.012 : 0.02 + 0.03 * e), Math.cos(a + v * 1.3 + j) * rr); } }
  for (let i = 0; i < seg; i++) for (let q = 0; q < rows; q++) { const a = i * (rows + 1) + q, b = a + rows + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); geo.setIndex(I); geo.computeVertexNormals(); FIRSNOW.set(key, geo); return geo;
}

const ROCKS = new Map<string, THREE.BufferGeometry>();
/** Piedra de dibujo, de radio 1 (25-12-2026: eran dodecaedros grises, diamantes de papel): una bola tallada con una docena de caras anchas y los cantos matados, con la base plana.
 *  `j`: cuál; `lite`: pocas caras, para las que se siembran por el suelo. */
export function rockGeo(j = 0, lite = false): THREE.BufferGeometry {
  const key = `${j}|${lite}|${has("clean_frame")}`; if (ROCKS.has(key)) return ROCKS.get(key)!; const R = (i: number) => { const v = Math.sin(j * 71.3 + i * 12.9 + 4) * 43758.5453; return v - Math.floor(v); }, N = 12, W: [THREE.Vector3, number][] = [];
  for (let i = 0; i < N; i++) { const y = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996 + 0.9 * R(i); W.push([new THREE.Vector3(Math.cos(a) * r, y + 0.25 * (R(i + 20) - 0.5), Math.sin(a) * r).normalize(), 0.74 + 0.24 * R(i + 40)]); } W.push([new THREE.Vector3(0.15 * (R(60) - 0.5), 1, 0.2 * (R(61) - 0.5)).normalize(), 0.76 + 0.1 * R(62)]);
  const fine = !lite && has("clean_frame"), g = new THREE.SphereGeometry(1, lite ? 9 : fine ? 64 : 34, lite ? 6 : fine ? 42 : 22), p = g.attributes.position, d = new THREE.Vector3(), k = lite ? 14 : 11; for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); let q = 0; for (const [n, h] of W) { const c = d.dot(n); if (c > 0) q += (c / h) ** k; } const r = Math.min(1.12, q ** (-1 / k)); p.setXYZ(i, d.x * r, Math.max(-0.5, d.y * r), d.z * r); }
  if (fine) { const n = g.attributes.normal, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i); v.set(0, 0, 0); for (const [m, h] of W) { const c = d.dot(m); if (c > 0) v.addScaledVector(m, (c / h) ** (k - 1) / h); } if (d.y < -0.499) v.set(0, -1, 0); v.normalize().addScaledVector(d, 0.16 / d.length()).normalize(); n.setXYZ(i, v.x, v.y, v.z); } }   // la cara de cada corte, de su fórmula: sacada de los triángulos, la luz cambiaba a escalones en medio de la piedra (31-12-2026)
  else { g.computeVertexNormals(); const n = g.attributes.normal, w = lite ? 9 : 34, h = lite ? 6 : 22; for (let y = 0; y <= h; y++) { const a = y * (w + 1), b = a + w, v = new THREE.Vector3().fromBufferAttribute(n, a).add(d.fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } }   // la costura de la bola no se ve
  ROCKS.set(key, g); return g;
}
