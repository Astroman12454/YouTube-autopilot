/** COCHES DE DIBUJO (24-12-2026, repaso entero del motor). Eran tres cajas de goma: el techo flotaba sobre el capó y las lunas eran una faja
 *  azul que daba la vuelta entera. Ahora cada coche tiene su silueta (morro, parabrisas inclinado, techo, maletero), los pasos de rueda
 *  recortados en la chapa, puertas con su línea y su tirador, lunas con marco y reflejo, faros, parrilla, retrovisores, matrícula y llantas
 *  que se ven girar. Cinco carrocerías a escala real: turismo, compacto, familiar alto, camioneta y furgón. Delante es +x. */
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type CarStyle = "sedan" | "compact" | "suv" | "pickup" | "van";
/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
type P2 = [number, number];
const INK = 0x1d1d22, GLASS = 0x86c5ea, SHINE = 0xd9f1ff, CHROME = 0xc9ced6;
const tint = (c: number, k: number) => { const f = (s: number) => Math.max(0, Math.min(255, Math.round(((c >> s) & 255) * k))); return (f(16) << 16) | (f(8) << 8) | f(0); };
const cache = new Map<string, THREE.BufferGeometry>();
const memo = (key: string, make: () => THREE.BufferGeometry) => { let g = cache.get(key); if (!g) { g = make(); cache.set(key, g); } return g; };

/** Polígono con las esquinas redondeadas: cada punto es [x, y, radio]. `arch` recorta un paso de rueda (centro, radio) en el lado de abajo. */
export function softShape(pts: [number, number, number?][], arches: [number, number, number][] = []): THREE.Shape {
  const s = new THREE.Shape(), n = pts.length, cut = (a: ArrayLike<number | undefined>, b: ArrayLike<number | undefined>, r: number) => { const ax = a[0]!, ay = a[1]!, dx = b[0]! - ax, dy = b[1]! - ay, L = Math.hypot(dx, dy) || 1, q = Math.min(r, L * 0.48) / L; return [ax + dx * q, ay + dy * q]; };
  for (let i = 0; i < n; i++) {
    const p = pts[i], prev = pts[(i + n - 1) % n], next = pts[(i + 1) % n], r = p[2] ?? 0.05, a = cut(p, prev, r), b = cut(p, next, r);
    if (i === 0) s.moveTo(a[0], a[1]); else s.lineTo(a[0], a[1]);
    s.quadraticCurveTo(p[0], p[1], b[0], b[1]);
    if (i === 0) for (const [cx, cy, R] of arches) { const d = Math.asin(Math.max(-1, Math.min(1, (cy - p[1]) / R))); s.absarc(cx, cy, R, Math.PI + d, -d, true); }
  }
  s.closePath(); return s;
}
/** Contorno metido `d` hacia dentro (polígono antihorario). Una arista que al meterse se daría la vuelta (esquinas con menos radio que el
 *  bisel, el pico de un paso de rueda) se quita y sus dos vértices van al cruce de las vecinas: así el relleno nunca se solapa ni deja huecos. */
function inset(P: THREE.Vector2[], d: number): THREE.Vector2[] {
  const n = P.length; if (d <= 0) return P.map((q) => q.clone());
  const E = P.map((a, i) => { const b = P[(i + 1) % n], t = b.clone().sub(a).normalize(); return { t, o: a.clone().add(new THREE.Vector2(-t.y, t.x).multiplyScalar(d)), on: true }; });
  const cross = (a: number, b: number, back: THREE.Vector2) => { const A = E[a], B = E[b], k = A.t.x * B.t.y - A.t.y * B.t.x; if (Math.abs(k) < 1e-4) return back; const w = B.o.clone().sub(A.o), u = (w.x * B.t.y - w.y * B.t.x) / k; return A.o.clone().addScaledVector(A.t, u); };
  let Q: THREE.Vector2[] = [];
  for (let pass = 0; pass < n; pass++) {
    const near = (i: number, s: number) => { let k = ((i % n) + n) % n; for (let q = 0; q < n && !E[k].on; q++) k = (k + s + n) % n; return k; };
    Q = P.map((p, i) => { const a = near(i - 1, -1), b = near(i, 1), nv = new THREE.Vector2(-E[b].t.y, E[b].t.x); return cross(a, b, p.clone().addScaledVector(nv, d)); });
    let worst = -1, wv = -1e-9; for (let i = 0; i < n; i++) if (E[i].on) { const v = Q[(i + 1) % n].clone().sub(Q[i]).dot(E[i].t); if (v < wv) { wv = v; worst = i; } }
    if (worst < 0 || E.filter((e) => e.on).length <= 3) break; E[worst].on = false;
  }
  return Q;
}
/** Solo los puntos que se notan (25-12-2026): cada esquina llevaba catorce tramos, también las de un milímetro, y una maceta pesaba más de un millón de vértices en cada fotograma. Se quitan los
 *  que se apartan de la línea menos de medio píxel a la distancia del personaje. */
function thin(P: THREE.Vector2[]): THREE.Vector2[] {
  const n = P.length; if (n < 7) return P; const b = new THREE.Box2().setFromPoints(P), tol = Math.min(0.0011, Math.max(0.0002, 0.0007 * b.min.distanceTo(b.max))), out: THREE.Vector2[] = [], ab = new THREE.Vector2(), ap = new THREE.Vector2(); let i = 0;
  while (i < n) { out.push(P[i]); let j = i + 1; for (let k = i + 2; k <= n; k++) { const A = P[i], B = P[k % n]; ab.subVectors(B, A); const L = ab.length() || 1e-9; let far = 0; for (let q = i + 1; q < k && far <= tol; q++) { ap.subVectors(P[q], A); far = Math.max(far, Math.abs(ab.x * ap.y - ab.y * ap.x) / L, -ap.dot(ab) / L, ap.dot(ab) / L - L); } if (far > tol) break; j = k; } i = j; }
  return out.length >= 3 ? out : P;
}
/** Extruido a lo ancho (z), centrado, con los cantos redondeados hacia dentro: la silueta que se ve de lado es la del dibujo. */
const SLABS = new Map<string, THREE.BufferGeometry>();   // la misma silla ocho veces, o el mismo sitio montado dos veces, se calcula una (24-12-2026); se entrega una copia, que hay quien la gira
export function slab(shape: THREE.Shape, depth: number, bevel: number, seg = 3): THREE.BufferGeometry {
  let P = shape.getPoints(14); const HS = shape.holes.map((q) => { const L = q.getPoints(6).filter((v, i, a) => v.distanceTo(a[(i + 1) % a.length]) > 1e-5); return THREE.ShapeUtils.isClockWise(L) ? L : L.reverse(); }) /* huecos de lado a lado: la ventana del camión de tacos */, key = `${depth}|${bevel}|${seg}|` + [P, ...HS].map((L) => L.map((q) => `${q.x.toFixed(5)},${q.y.toFixed(5)}`).join(";")).join("/"), had = SLABS.get(key); if (had) return had.clone(); P = thin(P.filter((q, i) => q.distanceTo(P[(i + 1) % P.length]) > 1e-5)); if (THREE.ShapeUtils.isClockWise(P)) P.reverse();
  const n = P.length, h = depth / 2, b = Math.min(bevel, h * 0.98), rings = [...Array(seg + 1)].map((_, i) => { const a = (i / seg) * Math.PI / 2; return { q: inset(P, b * (1 - Math.sin(a))), z: h - b * (1 - Math.cos(a)) }; }), pos: number[] = [];
  const tri = (a: THREE.Vector2, za: number, c: THREE.Vector2, zc: number, e: THREE.Vector2, ze: number) => { if (Math.abs((c.x - a.x) * (e.y - a.y) - (c.y - a.y) * (e.x - a.x)) < 1e-10 && Math.abs(za - zc) + Math.abs(zc - ze) + Math.abs(za - ze) < 1e-9) return; pos.push(a.x, a.y, za, c.x, c.y, zc, e.x, e.y, ze); };
  const strip = (A: THREE.Vector2[], za: number, B: THREE.Vector2[], zb: number) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (A[i].distanceTo(A[j]) > 1e-6) tri(A[i], za, B[i], zb, A[j], za); if (B[i].distanceTo(B[j]) > 1e-6) tri(A[j], za, B[i], zb, B[j], zb); } };
  for (let r = 0; r < seg; r++) { strip(rings[r].q, rings[r].z, rings[r + 1].q, rings[r + 1].z); strip(rings[r + 1].q, -rings[r + 1].z, rings[r].q, -rings[r].z); }
  strip(rings[seg].q, rings[seg].z, rings[seg].q, -rings[seg].z);
  const cap = rings[0].q.filter((q, i, a) => q.distanceTo(a[(i + 1) % a.length]) > 1e-5); const all = [...cap, ...HS.flat()]; for (const [a, c, e] of THREE.ShapeUtils.triangulateShape(cap, HS)) { tri(all[a], h, all[c], h, all[e], h); tri(all[e], -h, all[c], -h, all[a], -h); }
  for (const L of HS) L.forEach((a, i) => { const c = L[(i + 1) % L.length]; tri(a, h, a, -h, c, h); tri(c, h, a, -h, c, -h); });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); const out = smooth(g); if (SLABS.size > 400) SLABS.clear(); SLABS.set(key, out); return out.clone();
}
/** Cantos suaves y contorno entero: el extruido de Three trae cada triángulo suelto, y la tinta repasaba cada escalón del bisel y dejaba el
 *  contorno a rayitas. Aquí se alisan las normales (salvo en las aristas de verdad) y la cáscara del contorno sale de la malla soldada. */
export function smooth(src: THREE.BufferGeometry, crease = 0.75): THREE.BufferGeometry {
  const g = src.index ? src.toNonIndexed() : src, p = g.attributes.position, n = p.count, cos = Math.cos(crease);
  const bare = new THREE.BufferGeometry(); bare.setAttribute("position", p.clone()); const hull = mergeVertices(bare, 1e-4); hull.computeVertexNormals();
  // normal de cada vértice = las caras que se juntan ahí, pesadas por lo que mide TODO su plano: la chapa grande sigue plana (si no, los
  // triángulos del relleno se notaban como rayas en diagonal) y la curva se queda en el bisel
  const U: THREE.Vector3[] = [], pl: string[] = [], area = new Map<string, number>(), at = new Map<string, number[]>(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), key = (i: number) => `${Math.round(p.getX(i) * 5e3)},${Math.round(p.getY(i) * 5e3)},${Math.round(p.getZ(i) * 5e3)}`;
  for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); const f = b.sub(a).cross(c.sub(a)); const A = f.length(), u = f.clone().normalize(), k0 = `${u.x.toFixed(2)},${u.y.toFixed(2)},${u.z.toFixed(2)},${u.dot(a).toFixed(2)}`; U.push(u); pl.push(k0); area.set(k0, (area.get(k0) ?? 0) + A); for (let j = 0; j < 3; j++) { const k = key(i + j); if (!at.has(k)) at.set(k, []); at.get(k)!.push(i / 3); } }
  const N = new Float32Array(n * 3), v = new THREE.Vector3(); for (let i = 0; i < n; i++) { const f = Math.floor(i / 3); v.set(0, 0, 0); const seen = new Set<string>(); let best = -1, w = 0, sum = 0; for (const q of at.get(key(i))!) if (U[q].dot(U[f]) > cos && !seen.has(pl[q])) { seen.add(pl[q]); const A = area.get(pl[q])!; v.addScaledVector(U[q], A); sum += A; if (A > w) { w = A; best = q; } } if (best >= 0 && w > 0.72 * sum) v.copy(U[best]); v.normalize(); N[i * 3] = v.x; N[i * 3 + 1] = v.y; N[i * 3 + 2] = v.z; }
  g.setAttribute("normal", new THREE.BufferAttribute(N, 3)); g.userData.hull = hull; return g;
}

type Spec = {
  body: [number, number, number?][]; arches: number[]; wheelR: number; width: number;       // chapa de abajo
  cabin: [P2, P2, P2, P2]; top: number; base?: number;                                      // parabrisas abajo, arriba, luneta arriba, abajo; ancho del techo y de la base
  doors: [number, number][]; pillars: number[]; nose: number; tail: number; lampY: number; rearY: number; rearWin?: boolean;
};
export const SPECS: Record<CarStyle, Spec> = {
  sedan: { width: 1.8, wheelR: 0.35, arches: [-1.32, 1.36], nose: 2.12, tail: -2.12, lampY: 0.7, rearY: 0.78, top: 1.36,
    body: [[-2.04, 0.26, 0.1], [2.04, 0.26, 0.1], [2.12, 0.5, 0.1], [2.1, 0.8, 0.16], [1.0, 0.98, 0.3], [-1.42, 1.0, 0.2], [-2.06, 0.97, 0.12], [-2.12, 0.6, 0.12]],
    cabin: [[1.02, 0.95], [0.42, 1.43], [-0.86, 1.43], [-1.56, 0.96]], doors: [[-0.2, 0.8], [-1.02, -0.2]], pillars: [-0.22] },
  compact: { width: 1.72, wheelR: 0.33, arches: [-1.14, 1.16], nose: 1.84, tail: -1.84, lampY: 0.72, rearY: 0.86, top: 1.36,
    body: [[-1.76, 0.25, 0.1], [1.76, 0.25, 0.1], [1.84, 0.52, 0.12], [1.76, 0.84, 0.2], [0.98, 1.0, 0.24], [-1.5, 1.02, 0.1], [-1.82, 0.98, 0.1], [-1.84, 0.6, 0.12]],
    cabin: [[1.0, 0.95], [0.4, 1.52], [-1.18, 1.5], [-1.64, 0.96]], doors: [[-0.32, 0.72]], pillars: [-0.36] },
  suv: { width: 1.88, wheelR: 0.39, arches: [-1.38, 1.4], nose: 2.2, tail: -2.2, lampY: 0.84, rearY: 0.95, top: 1.5,
    body: [[-2.12, 0.32, 0.1], [2.12, 0.32, 0.1], [2.2, 0.6, 0.12], [2.16, 0.98, 0.16], [1.12, 1.12, 0.2], [-1.9, 1.14, 0.08], [-2.18, 1.12, 0.08], [-2.2, 0.7, 0.12]],
    cabin: [[1.14, 1.09], [0.6, 1.72], [-1.86, 1.72], [-2.12, 1.1]], doors: [[-0.12, 0.92], [-1.0, -0.12]], pillars: [-0.14, -1.08] },
  pickup: { width: 1.9, wheelR: 0.4, arches: [-1.62, 1.6], nose: 2.46, tail: -2.62, lampY: 0.88, rearY: 0.86, top: 1.52,
    body: [[-2.56, 0.36, 0.08], [2.38, 0.36, 0.1], [2.46, 0.62, 0.1], [2.42, 1.02, 0.14], [1.4, 1.14, 0.18], [-0.3, 1.14, 0.02], [-2.6, 1.14, 0.05], [-2.62, 0.7, 0.05]],
    cabin: [[1.42, 1.1], [0.9, 1.78], [-0.24, 1.78], [-0.42, 1.12]], doors: [[-0.2, 1.06]], pillars: [] },
  van: { width: 1.9, wheelR: 0.4, arches: [-1.55, 1.62], nose: 2.46, tail: -2.62, lampY: 0.84, rearY: 0.95, top: 1.72, base: 1.88,
    body: [[-2.56, 0.34, 0.08], [2.38, 0.34, 0.1], [2.46, 0.62, 0.1], [2.4, 1.02, 0.16], [1.7, 1.18, 0.12], [-2.4, 1.2, 0.04], [-2.62, 1.18, 0.04], [-2.62, 0.7, 0.05]],
    cabin: [[1.74, 1.14], [1.2, 2.06], [-2.5, 2.06], [-2.6, 1.14]], doors: [[0.2, 1.24]], pillars: [], rearWin: true },
};
/** Alto del coche con ruedas, para apoyar cosas encima (sirenas, carteles, equipaje). */
export const roofOf = (s: CarStyle) => SPECS[s].cabin[1][1];

/** Rueda: neumático redondeado, llanta con cinco huecos y tapacubos. Gira por su eje `y` (el grupo ya está tumbado). */
function tyre(k: O, R: number, w: number, x: number, z: number, g: THREE.Object3D, rim: number) {
  const s = z > 0 ? 1 : -1, wheel = k.mesh(memo(`tyre${R}|${w}`, () => new THREE.LatheGeometry([[0.001, -w / 2 + 0.03], [R * 0.6, -w / 2 + 0.02], [R * 0.72, -w / 2], [R * 0.92, -w / 2 + 0.01], [R, -w / 4], [R, w / 4], [R * 0.92, w / 2 - 0.01], [R * 0.72, w / 2], [R * 0.6, w / 2 - 0.02], [0.001, w / 2 - 0.03]].map(([a, b]) => new THREE.Vector2(a, b)), 26)), 0x2a2b31, x, R, z, 0.03, g) as THREE.Mesh;
  wheel.rotation.x = Math.PI / 2;
  const disc = k.cyl(R * 0.62, R * 0.62, 0.02, rim, 0, s * (w / 2 - 0.018), 0, wheel, 22), hub = k.cyl(R * 0.17, R * 0.2, 0.035, tint(rim, 1.08), 0, s * (w / 2 + 0.002), 0, wheel, 14); void disc; void hub;
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2, h = k.mesh(memo(`hole${R}`, () => new THREE.CylinderGeometry(R * 0.115, R * 0.115, 0.012, 10)), 0x33353c, Math.cos(a) * R * 0.39, s * (w / 2 - 0.004), Math.sin(a) * R * 0.39, 0, wheel); h.scale.set(1.25, 1, 1); h.rotation.y = -a; }
  return wheel;
}

/** Monta el coche dentro de `body` (chapa y todo lo que se mece) y las ruedas en `g`. `two` pinta de otro color el techo y las puertas (policía). */
export function buildCar(k: O, g: THREE.Object3D, body: THREE.Object3D, c: number, style: CarStyle, o: { two?: number; rim?: number; seed?: number; glass?: number } = {}): THREE.Object3D[] {
  g.userData.carStyle = style; g.userData.carBody = body;   // para la capa de nieve (Snow.ts)
  const S = SPECS[style], W = S.width, hw = W / 2, [w0, w1, r1, r0] = S.cabin, yb = Math.min(w0[1], r0[1]), yt = w1[1], cab = o.two ?? c, dark = tint(c, 0.62), glass = o.glass ?? GLASS;
  const R = S.wheelR, arch: [number, number, number][] = S.arches.map((x) => [x, R, R + 0.075]);
  // chapa de abajo con los pasos de rueda recortados; detrás de las ruedas, los bajos oscuros
  k.mesh(memo(`body${style}`, () => slab(softShape(S.body, arch), W, 0.075)), c, 0, 0, 0, 0.035, body);
  k.box(S.nose - S.tail - 0.5, 0.3, W - 0.42, 0x24252b, (S.nose + S.tail) / 2, R + 0.14, 0, 0.02, body);
  // cabina: más estrecha arriba
  const Wb = S.base ?? W - 0.14, half = (y: number) => Wb / 2 + ((S.top - Wb) / 2) * Math.max(0, Math.min(1, (y - yb) / (yt - yb)));
  k.mesh(memo(`cabin${style}`, () => { const q = slab(softShape([[r0[0], r0[1], 0.02], [w0[0], w0[1], 0.02], [w1[0], w1[1], 0.16], [r1[0], r1[1], 0.16]]), Wb, 0.09), p = q.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * half(p.getY(i)) / (Wb / 2)); return smooth(q); }), cab, 0, 0, 0, 0.035, body);

  /** Lámina plana en un costado (sd = ±1): `pts` de lado (x, y) pegada a la chapa (`cabina`: sigue la inclinación de las lunas). */
  const side = (key: string, pts: [number, number, number?][], color: number, lift: number, sd: number, cabina: boolean, hole?: [number, number, number?][]) => {
    const geo = memo(`${style}|${key}|${sd}`, () => { const sh = softShape(pts); if (hole) sh.holes.push(new THREE.Path(softShape(hole).getPoints(8))); const q = new THREE.ShapeGeometry(sh, 8), p = q.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, sd * ((cabina ? half(p.getY(i)) : hw) + lift));
      if (sd < 0) { const ix = q.index!; for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i); ix.setX(i, ix.getX(i + 2)); ix.setX(i + 2, t); } } q.computeVertexNormals(); return q; });
    return k.mesh(geo, color, 0, 0, 0, 0, body) as THREE.Mesh;
  };
  /** Lámina en el parabrisas o la luneta: u de −1 a 1 a lo ancho, v de 0 (abajo) a 1 (arriba). */
  const face = (key: string, a: P2, b: P2, pts: [number, number, number?][], color: number, lift: number, sg: number) => {
    const geo = memo(`${style}|${key}`, () => { const q = new THREE.ShapeGeometry(softShape(pts), 8), p = q.attributes.position, L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / L * sg, ny = Math.abs(b[0] - a[0]) / L;
      for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i), y = a[1] + (b[1] - a[1]) * v; p.setXYZ(i, a[0] + (b[0] - a[0]) * v + nx * lift, y + ny * lift, -sg * u * half(y)); }
      q.computeVertexNormals(); return q; });
    return k.mesh(geo, color, 0, 0, 0, 0, body) as THREE.Mesh;
  };
  // lunas de los lados: marco oscuro, cristal y dos reflejos en diagonal, partidas por los montantes
  const y0 = yb + 0.075, y1 = yt - 0.1, xAt = (a: P2, b: P2, y: number) => a[0] + (b[0] - a[0]) * ((y - a[1]) / (b[1] - a[1]));
  const f0 = xAt(w0, w1, y0) - 0.12, f1 = xAt(w0, w1, y1) - 0.1, b0 = xAt(r0, r1, y0) + 0.12, b1 = xAt(r0, r1, y1) + 0.1, cuts = style === "van" ? [0.36] : [...S.pillars, NaN];
  let right0 = f0, right1 = f1;
  for (const [n, cut] of cuts.entries()) {
    const last = Number.isNaN(cut), l0 = last ? b0 : cut + 0.045, l1 = last ? b1 : cut + 0.045; if (right0 - l0 < 0.12) break;
    for (const sd of [1, -1]) {
      side(`fr${n}`, [[l0, y0, 0.05], [right0, y0, 0.05], [right1, y1, 0.07], [l1, y1, 0.07]], INK, 0.004, sd, true);
      side(`gl${n}`, [[l0 + 0.03, y0 + 0.026, 0.04], [right0 - 0.036, y0 + 0.026, 0.04], [right1 - 0.03, y1 - 0.026, 0.05], [l1 + 0.024, y1 - 0.026, 0.05]], glass, 0.009, sd, true);
      const m = (Math.max(l0, l1) + Math.min(right0, right1)) / 2, H = y1 - y0 - 0.052, q = Math.min(0.09, (Math.min(right0, right1) - Math.max(l0, l1)) * 0.16);
      if (q > 0.03) side(`sh${n}`, [[m - q * 1.6, y0 + 0.03, 0.01], [m, y0 + 0.03, 0.01], [m + H * 0.45, y1 - 0.03, 0.01], [m + H * 0.45 - q * 1.6, y1 - 0.03, 0.01]], SHINE, 0.013, sd, true);
    }
    right0 = cut - 0.045; right1 = cut - 0.045;
  }
  // parabrisas y luneta
  face("ws", w0, w1, [[-0.86, 0.1, 0.08], [0.86, 0.1, 0.08], [0.84, 0.9, 0.1], [-0.84, 0.9, 0.1]], INK, 0.006, 1); face("wsg", w0, w1, [[-0.81, 0.15, 0.07], [0.81, 0.15, 0.07], [0.79, 0.85, 0.09], [-0.79, 0.85, 0.09]], glass, 0.012, 1);
  face("wss", w0, w1, [[-0.42, 0.17, 0.01], [-0.16, 0.17, 0.01], [0.12, 0.83, 0.01], [-0.14, 0.83, 0.01]], SHINE, 0.016, 1); face("wst", w0, w1, [[-0.04, 0.17, 0.01], [0.05, 0.17, 0.01], [0.33, 0.83, 0.01], [0.24, 0.83, 0.01]], SHINE, 0.016, 1);
  face("rw", r0, r1, [[-0.8, 0.14, 0.08], [0.8, 0.14, 0.08], [0.78, 0.86, 0.1], [-0.78, 0.86, 0.1]], INK, 0.006, -1); face("rwg", r0, r1, [[-0.75, 0.2, 0.07], [0.75, 0.2, 0.07], [0.73, 0.8, 0.09], [-0.73, 0.8, 0.09]], glass, 0.012, -1);
  // puertas: línea de corte, tirador, y faldón oscuro abajo
  const dy0 = S.body[0][1] + 0.12, dy1 = yb + 0.03;
  for (const sd of [1, -1]) {
    S.doors.forEach(([a, b], n) => {
      const pts: [number, number, number?][] = [[a, dy0, 0.09], [b, dy0, 0.09], [b, dy1, 0.03], [a, dy1, 0.03]], t = 0.013;
      if (o.two !== undefined) side(`two${n}`, pts, o.two, 0.003, sd, false);
      side(`door${n}`, pts, o.two !== undefined ? INK : dark, 0.005, sd, false, [[a + t, dy0 + t, 0.085], [b - t, dy0 + t, 0.085], [b - t, dy1 - t, 0.02], [a + t, dy1 - t, 0.02]]);
      k.box(0.17, 0.035, 0.03, CHROME, a + 0.17, dy1 - 0.13, sd * (hw + 0.012), 0.012, body);
    });
    side("sill", [[S.arches[0] + R + 0.13, S.body[0][1] + 0.015, 0.01], [S.arches[1] - R - 0.13, S.body[0][1] + 0.015, 0.01], [S.arches[1] - R - 0.13, S.body[0][1] + 0.075, 0.01], [S.arches[0] + R + 0.13, S.body[0][1] + 0.075, 0.01]], 0x2f3038, 0.004, sd, false);
    const mx = xAt(w0, w1, yb + 0.1) - 0.04, mir = k.box(0.1, 0.13, 0.16, cab, mx, yb + 0.12, sd * (hw + 0.02), 0.03, body); void mir; k.box(0.015, 0.09, 0.11, SHINE, mx - 0.056, yb + 0.12, sd * (hw + 0.025), 0.004, body);
  }
  // morro: parrilla con lamas, faros redondos con aro, intermitentes; atrás, pilotos y tapa del maletero
  const fx = S.nose, bx = S.tail, big = style === "pickup" || style === "van" || style === "suv", gh = big ? 0.3 : 0.2, gw = big ? 0.92 : 0.8;
  k.box(0.05, gh, gw, 0x24252b, fx - 0.005, S.lampY - 0.03, 0, 0.02, body); for (let i = 0; i < (big ? 3 : 2); i++) k.box(0.03, 0.028, gw - 0.08, CHROME, fx + 0.022, S.lampY - 0.03 + (i - (big ? 1 : 0.5)) * 0.085, 0, 0.008, body);
  for (const sd of [1, -1]) {
    const lz = sd * (hw - 0.24), ring = k.cyl(0.155, 0.165, 0.07, CHROME, fx - 0.02, S.lampY, lz, body, 22); ring.rotation.z = -Math.PI / 2;
    const lens = k.mesh(memo("lens", () => new THREE.SphereGeometry(0.122, 18, 12)), 0xfff4c2, fx + 0.008, S.lampY, lz, 0, body, 0.35); lens.scale.set(0.42, 1, 1);
    k.box(0.04, 0.06, 0.16, 0xff9a2a, fx + 0.004, S.lampY - 0.215, lz, 0.015, body);
    const tl = k.box(0.05, big ? 0.34 : 0.17, big ? 0.15 : 0.3, 0xe0242c, bx + 0.004, S.rearY, sd * (hw - (big ? 0.15 : 0.24)), 0.03, body); void tl;
    k.box(0.03, 0.06, big ? 0.1 : 0.09, 0xf6f6f2, bx - 0.022, S.rearY - (big ? 0.06 : 0), sd * (hw - (big ? 0.15 : 0.31)), 0.01, body);
  }
  for (const [x, sg] of [[fx, 1], [bx, -1]] as P2[]) {   // parachoques y matrícula
    k.box(0.16, 0.17, W + 0.02, style === "compact" ? 0x3a3c44 : CHROME, x + sg * 0.02, S.body[0][1] + 0.13, 0, 0.05, body);
    k.box(0.02, 0.13, 0.36, 0xf6f6f2, x + sg * 0.108, S.body[0][1] + 0.14, 0, 0.01, body); k.box(0.012, 0.045, 0.25, 0x2a3f8a, x + sg * 0.121, S.body[0][1] + 0.135, 0, 0.004, body);
  }
  k.cyl(0.035, 0.035, 0.12, 0x6a6e76, bx - 0.05, S.body[0][1] - 0.01, -hw * 0.5, body, 10).rotation.z = Math.PI / 2;   // tubo de escape
  if (style === "pickup") {   // caja abierta: el hueco oscuro, con su borde y el portón
    k.box(1.98, 0.05, W - 0.3, 0x2a2b31, -1.5, 1.135, 0, 0.01, body); k.box(0.02, 0.3, W - 0.36, dark, bx - 0.012, 0.92, 0, 0.01, body);
    for (const sd of [1, -1]) k.box(2.1, 0.05, 0.1, tint(c, 0.86), -1.5, 1.16, sd * (hw - 0.09), 0.02, body);
  }
  if (style === "suv") for (const sd of [1, -1]) { k.box(1.7, 0.035, 0.04, CHROME, -0.65, yt + 0.06, sd * 0.56, 0.015, body); [-1.4, 0.1].forEach((x) => k.box(0.05, 0.06, 0.04, 0x3a3c44, x, yt + 0.025, sd * 0.56, 0.01, body)); }   // barras del techo
  if (style === "van") { for (const sd of [1, -1]) side("cargo", [[-2.3, 1.3, 0.04], [0.02, 1.3, 0.04], [0.02, 1.88, 0.04], [-2.3, 1.88, 0.04]], dark, 0.006, sd, true, [[-2.282, 1.318, 0.035], [0.002, 1.318, 0.035], [0.002, 1.862, 0.035], [-2.282, 1.862, 0.035]]); }
  const rim = o.rim ?? (big ? 0xb4b9c2 : 0xd3d7de);
  return S.arches.flatMap((x) => [1, -1].map((sd) => tyre(k, R, 0.25, x, sd * (hw - 0.1), g, rim)));
}
/** Carrocería de un coche cualquiera de la calle, según dónde está: así un aparcamiento no es el mismo coche repetido. */
export const anyCar = (seed: number): CarStyle => (["sedan", "suv", "compact", "sedan", "compact", "suv"] as CarStyle[])[((Math.round(seed) % 6) + 6) % 6];
