import * as THREE from "three";
import { creases } from "./Creases";
import { has } from "./upgrades";

/** BRAZOS Y PIERNAS DE UNA PIEZA, Y MANOS CON DEDOS (24-12-2026, Luis: «que parezca una serie de dibujos… los personajes, hasta el más mínimo detalle»).
 *
 *  Los brazos eran dos tubos tiesos metidos uno en otro: al doblarse, la manga cortaba al antebrazo por donde caía y el codo salía a mordiscos; las
 *  rodillas, igual, con una bola en medio para taparlo. Y la mano era una bola. En los dibujos el brazo es una manguera que se curva y la mano tiene
 *  tres dedos y pulgar. Aquí:
 *    limb()   un tubo que sigue una curva del hombro a la muñeca (o de la cadera al tobillo). Mira cómo están las dos articulaciones de siempre y se
 *             dobla con ellas, así que valen todas las poses que ya había, y el estirón de goma también.
 *    hand()   palma, tres dedos y pulgar en una sola malla que cambia de forma (suelta, abierta, puño, señalar, pulgar, agarrar, contar) y que gira sobre
 *             el brazo: colgando se ve el dorso; en alto, la palma. */

type Builder = { mesh(geo: THREE.BufferGeometry, color: number, x: number, y: number, z: number, line: number, parent: THREE.Object3D): THREE.Mesh };
/** [metros desde el hombro (negativo = la bola del hombro), radio, fijo] · `fijo` (0–1): ese radio no engorda con el brazo (`userData.thick`): la muñeca es la de la mano que lleva. */
export type Ring = [number, number, number?];

const D1 = new THREE.Vector3(0, -1, 0), D2 = new THREE.Vector3(), E = new THREE.Vector3(), C = new THREE.Vector3(), T = new THREE.Vector3(), X = new THREE.Vector3(), Z = new THREE.Vector3(), Q = new THREE.Quaternion();
const onWorld = (m: THREE.Object3D, before: () => void) => { const base = m.updateMatrixWorld; m.updateMatrixWorld = function (force?: boolean) { before(); base.call(this, force); }; };

/** Articulaciones de cada tubo (fuera de userData: un personaje se tiene que poder clonar). */
export const JOINTS = new WeakMap<THREE.Object3D, { from: THREE.Object3D; mid: THREE.Object3D; end: THREE.Object3D | null; L2: number; L1?: number; rings?: Ring[] }>();
/** Lo gorda que es la manguera que sale de `from` a la altura `u` de su primer tramo (0, la articulación; 1, la siguiente): para apoyar algo encima sin que se hunda. */
export function girth(from: THREE.Object3D, u: number): number | undefined {
  for (const m of from.children) { const j = JOINTS.get(m); if (!j?.rings || j.from !== from) continue; const s = u * (j.L1 ?? 1), k = j.rings.findIndex((r) => r[0] >= s), [b, a] = [j.rings[Math.max(0, k)], j.rings[Math.max(0, k - 1)]], w = b[0] === a[0] ? 0 : (s - a[0]) / (b[0] - a[0]); return (a[1] + (b[1] - a[1]) * w) * ((m.userData.thick as number | undefined) ?? 1); } return undefined;
}
/** LA MANGA RODEA AL CUERPO (28-12-2026; lo pone Clear.ts, que es quien sabe dónde está el cuerpo). `wrap` recibe los centros de los anillos en el espacio del hombro y saca a la superficie los que caen dentro; `key`,
 *  de qué depende. Solo los brazos. */
export const TUBE: { wrap?: (sh: THREE.Object3D, c: Float32Array, s: ArrayLike<number>, r: ArrayLike<number>, n: number, l1: number, end: number) => boolean; key?: (sh: THREE.Object3D, into: Float64Array) => number } = {};
/** Por dónde va el eje a `a` metros del hombro (deja el punto en C y la dirección en T): recto, curva en el codo y recto. D2 y E, puestos antes. */
function axis(a: number, l1: number, b: number) {
  if (a <= l1 - b) { C.set(0, -a, 0); T.copy(D1); } else if (a >= l1 + b) { C.copy(E).addScaledVector(D2, a - l1); T.copy(D2); }
  else { const u = (a - (l1 - b)) / (2 * b), v = 1 - u; C.set(0, -(l1 - b) * v * v, 0).addScaledVector(E, 2 * u * v + u * u).addScaledVector(D2, b * u * u); T.set(0, -v, 0).addScaledVector(D2, u).normalize(); }
}
/** LO QUE SE APARTA EL BRAZO, UNA VEZ PARA TODO ÉL (31-12-2026). La manga corta y el antebrazo son dos tubos, y cada uno buscaba por su cuenta cómo rodear el cuerpo: con la melena o la cadera al lado se separaban y la piel
 *  asomaba a través de la manga, como un desgarrón. Ahora se mira el brazo entero, tan gordo como lo que lleva más por fuera, y los dos se mueven con él. */
type Shift = { limbs: { m: THREE.Object3D; rings: Ring[]; L1: number; L2: number }[]; key: string; sig: Float64Array; n: number; any: boolean; c: Float32Array; d: Float32Array; s: Float32Array; r: Float32Array };
const SHIFT = new WeakMap<THREE.Object3D, Shift>(), NS = 30;
function shift(parent: THREE.Object3D, key: string, sig: Float64Array, n: number, l1: number, l2: number, b: number, cen: Float32Array, arc: Float32Array, N: number): boolean {
  const h = SHIFT.get(parent)!; let same = h.key === key && h.n === n; for (let i = 0; same && i < n; i++) if (Math.abs(h.sig[i] - sig[i]) > 1e-9) same = false; const w = l1 + l2;
  if (!same) { h.key = key; h.n = n; h.sig.set(sig);
    for (let i = 0; i < NS; i++) { const a = (i / (NS - 1)) * w; axis(a, l1, b); h.c.set([C.x, C.y, C.z], i * 3); h.s[i] = a; let r = 0.03; for (const q of h.limbs) { const R = q.rings, at = a <= l1 ? (a * q.L1) / l1 : q.L1 + ((a - l1) * q.L2) / l2; if (at < R[0][0] || at > R[R.length - 1][0]) continue; const j = Math.max(1, R.findIndex((v) => v[0] >= at)); r = Math.max(r, Math.max(R[j][1], R[j - 1][1]) * ((q.m.userData.thick as number | undefined) ?? 1)); } h.r[i] = r; }
    h.d.set(h.c); h.any = TUBE.wrap!(parent, h.c, h.s, h.r, NS, l1, w); for (let i = 0; i < NS * 3; i++) h.d[i] = h.c[i] - h.d[i]; }
  if (!h.any) return false; for (let i = 0; i < N; i++) { const u = Math.min(NS - 1.001, Math.max(0, (arc[i] / w) * (NS - 1))), j = Math.floor(u), f = u - j; for (let q = 0; q < 3; q++) cen[i * 3 + q] += h.d[j * 3 + q] * (1 - f) + h.d[j * 3 + 3 + q] * f; } return true;
}
/** Tubo de `parent` (hombro) a `tip` (mano) pasando por `child` (codo). `L1`, `L2`: largos con los que se dibujó el perfil. */
export function limb(k: Builder, parent: THREE.Object3D, child: THREE.Object3D, tip: THREE.Object3D | null, L1: number, L2: number, color: number, rings: Ring[], o: { sides?: number; soft?: number; /** es tela: se arruga al doblarse (Creases.ts); la pernera, además, encima del zapato */ cloth?: "arm" | "leg" } = {}): THREE.Mesh {
  const M = o.sides ?? (has("clean_frame") ? 28 : 18) /* con 18 lados y un anillo cada 3,5 cm el contorno de la manga iba a tramos rectos y las líneas de dentro, a puntadas (31-12-2026) */, N = rings.length, pos = new Float32Array(N * (M + 1) * 3), nor = new Float32Array(N * (M + 1) * 3), uv = new Float32Array(N * (M + 1) * 2), idx: number[] = [];
  for (let i = 0; i < N; i++) for (let j = 0; j <= M; j++) { const q = (i * (M + 1) + j) * 2; uv[q] = j / M; uv[q + 1] = i / (N - 1); if (i < N - 1 && j < M) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  // la pendiente del perfil entra en la normal: el hombro es una bola y el puño de la manga tiene canto
  const lean = rings.map((_, i) => { const a = rings[Math.max(0, i - 1)], b = rings[Math.min(N - 1, i + 1)], ds = b[0] - a[0], dr = b[1] - a[1], l = Math.hypot(ds, dr) || 1; return [ds / l, -dr / l]; });
  const m = k.mesh(g, color, 0, 0, 0, 0, parent); m.frustumCulled = false; m.userData.limb = true; JOINTS.set(m, { from: parent, mid: child, end: tip, L2, L1, rings }); let last = "";
  const arm = !!tip?.userData.handRig, cen = new Float32Array(N * 3), tan = new Float32Array(N * 3), arc = new Float32Array(N), fatR = new Float32Array(N), was = new Float32Array(N * 3), flat = new Float32Array(N).fill(1), inn = new Float32Array(N * 3), sig = [new Float64Array(64), new Float64Array(64)]; let seen = -1; if (arm) { const h = SHIFT.get(parent) ?? { limbs: [], key: "", sig: new Float64Array(64), n: -1, any: false, c: new Float32Array(NS * 3), d: new Float32Array(NS * 3), s: new Float32Array(NS), r: new Float32Array(NS) }; h.limbs.push({ m, rings, L1, L2 }); h.key = ""; SHIFT.set(parent, h); } const folds = o.cloth ? creases(m, o.cloth === "leg") : null, tube = { cen, tan, arc, r: fatR, flat, n: N, l1: L1, end: L1 + L2 }; let suit: unknown = null;
  const bend = () => {
    const q = child.quaternion, l1 = -child.position.y, l2 = tip ? -tip.position.y : L2, fat = (m.userData.thick as number | undefined) ?? 1, key = `${fat}|${q.x.toFixed(4)},${q.y.toFixed(4)},${q.z.toFixed(4)},${q.w.toFixed(4)},${l1.toFixed(4)},${l2.toFixed(4)}`; const n = arm && TUBE.key ? TUBE.key(parent, sig[0]) : 0; let same = key === last && n === seen; for (let i = 0; same && i < n; i++) if (Math.abs(sig[0][i] - sig[1][i]) > 1e-5) same = false; if (same && (!folds || suit === m.material)) return; suit = m.material; last = key; seen = n; sig.reverse();
    D2.set(0, -1, 0).applyQuaternion(q); E.set(0, -l1, 0); const b = (o.soft ?? 0.62) * Math.min(l1, l2); let w = 0;
    for (let i = 0; i < N; i++) { const s = rings[i][0], z = l1 + ((s - L1) * l2) / L2, a = s < 0 ? s : s <= L1 ? (s * l1) / L1 : z + (l1 + l2 - (L1 + L2 - s) - z) * (arm ? step3(s, L1 + L2 - 0.22, L1 + L2 - 0.1) : 0) /* la muñeca y el puño se miden desde la mano: con el brazo estirado (cruzarlos, abrazar) se quedaban cortos y entre el antebrazo y la mano se veía la camisa */; arc[i] = a; fatR[i] = rings[i][1] * (1 + (fat - 1) * (1 - (rings[i][2] ?? 0))); 
      axis(a, l1, b);
      cen[i * 3] = C.x; cen[i * 3 + 1] = C.y; cen[i * 3 + 2] = C.z; tan[i * 3] = T.x; tan[i * 3 + 1] = T.y; tan[i * 3 + 2] = T.z; }
    if (n) { was.set(cen); if (shift(parent, key, sig[1], n, l1, l2, b, cen, arc, N)) for (let i = 1; i < N; i++) { const p = i - 1, k = Math.min(N - 1, i + 1), far = Math.max(...[p, i, k].map((j) => Math.hypot(cen[j * 3] - was[j * 3], cen[j * 3 + 1] - was[j * 3 + 1], cen[j * 3 + 2] - was[j * 3 + 2]))); if (far < 1e-4 || arc[i] < 0) continue;   // y el tubo mira hacia donde va ahora
      C.set(cen[k * 3] - cen[p * 3], cen[k * 3 + 1] - cen[p * 3 + 1], cen[k * 3 + 2] - cen[p * 3 + 2]); if (C.lengthSq() < 1e-8) continue; T.set(tan[i * 3], tan[i * 3 + 1], tan[i * 3 + 2]).lerp(C.normalize(), step3(far, 0, 0.012)).normalize(); tan[i * 3] = T.x; tan[i * 3 + 1] = T.y; tan[i * 3 + 2] = T.z; } }
    // muy doblado, el tubo se metía en sí mismo por el hueco del codo y ahí salían motas y rayitas sueltas (31-12-2026): por dentro de la curva la tela se aplasta, como mucho hasta el centro del giro
    for (let i = 0; i < N; i++) { const p = Math.max(0, i - 1), q = Math.min(N - 1, i + 1), l = Math.hypot(cen[q * 3] - cen[p * 3], cen[q * 3 + 1] - cen[p * 3 + 1], cen[q * 3 + 2] - cen[p * 3 + 2]), x = tan[q * 3] - tan[p * 3], y = tan[q * 3 + 1] - tan[p * 3 + 1], z = tan[q * 3 + 2] - tan[p * 3 + 2], t = Math.hypot(x, y, z), R = t > 1e-4 && l > 1e-4 ? (0.94 * l) / t : 9; flat[i] = Math.min(1, Math.max(0.12, R / Math.max(1e-4, fatR[i]))); inn[i * 3] = t > 1e-4 ? x / t : 0; inn[i * 3 + 1] = t > 1e-4 ? y / t : 0; inn[i * 3 + 2] = t > 1e-4 ? z / t : 0; }
    for (let i = 0; i < N; i++) { const r0 = fatR[i], sq = 1 - flat[i], ix = inn[i * 3], iy = inn[i * 3 + 1], iz = inn[i * 3 + 2]; C.set(cen[i * 3], cen[i * 3 + 1], cen[i * 3 + 2]); T.set(tan[i * 3], tan[i * 3 + 1], tan[i * 3 + 2]);
      Q.setFromUnitVectors(D1, T); X.set(1, 0, 0).applyQuaternion(Q); Z.set(0, 0, 1).applyQuaternion(Q); const [n0, n1] = lean[i];
      for (let j = 0; j <= M; j++) { const f = (j / M) * Math.PI * 2, c = Math.cos(f), d = Math.sin(f), x = X.x * c + Z.x * d, y = X.y * c + Z.y * d, z = X.z * c + Z.z * d, r = sq > 0 ? r0 * (1 - sq * Math.max(0, x * ix + y * iy + z * iz)) : r0;
        pos[w] = C.x + x * r; pos[w + 1] = C.y + y * r; pos[w + 2] = C.z + z * r; nor[w] = x * n0 + T.x * n1; nor[w + 1] = y * n0 + T.y * n1; nor[w + 2] = z * n0 + T.z * n1; w += 3; } }
    if (folds) { tube.l1 = l1; tube.end = l1 + l2; folds(tube, D2, Z.set(0, 0, 1)); }
    g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; g.boundingBox = null; g.boundingSphere = null;
  };
  bend(); onWorld(m, bend); m.userData.bend = bend; return m;
}
/** Perfil redondeado entre puntos (s, r): añade anillos intermedios para que se curve bien. */
export function rings(points: Ring[], step = has("clean_frame") ? 0.021 : 0.035): Ring[] {
  const out: Ring[] = []; points.forEach((p, i) => { const q = points[i + 1]; out.push(p); if (!q) return; const n = Math.floor((q[0] - p[0]) / step); for (let j = 1; j <= n; j++) { const u = j / (n + 1), w = u * u * (3 - 2 * u); out.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * w, (p[2] ?? 0) + ((q[2] ?? 0) - (p[2] ?? 0)) * w]); } }); return out;
}
/** La bola del hombro (o de la cadera): anillos de una semiesfera de radio `r` por encima de la articulación. */
export const ballTop = (r: number, sq = 1): Ring[] => [1.57, 1.25, 0.95, 0.65, 0.32].map((a) => [-r * sq * Math.sin(a), a > 1.5 ? 0 : r * Math.cos(a)] as Ring);

// ------------------------------------------------------------------ manos
export type Grip = "soft" | "open" | "flat" | "fist" | "point" | "thumb" | "grip" | "claw" | "one" | "two" | "three" | "hook";
/** Por dedo (índice, medio, anular): giro en el nudillo y curva hasta la punta, en dos articulaciones. Pulgar: por dónde pasa y dónde acaba, en metros
 *  desde el centro de la palma (x hacia el lado del pulgar, y hacia la muñeca, z hacia el dorso). */
export type V3 = [number, number, number];
type Shape = { k: V3; c: V3; fan: number; mid: V3; tip: V3; fat: number; flex?: number; turn?: number };
const OVER = { mid: [0.074, -0.022, -0.066] as V3, tip: [0.004, -0.03, -0.088] as V3 };   // pulgar cruzado por delante de los dedos cerrados
const SHAPES: Record<Grip, Shape> = {
  soft: { k: [0.3, 0.36, 0.42], c: [0.85, 0.95, 1.05], fan: 0.05, mid: [0.083, -0.012, -0.022], tip: [0.077, -0.058, -0.036], fat: 1 },
  open: { k: [0.02, -0.04, 0.02], c: [0.16, 0.12, 0.2], fan: 0.3, mid: [0.09, 0.008, -0.01], tip: [0.136, -0.016, -0.014], fat: 1 },
  flat: { k: [0.05, 0.02, 0.05], c: [0.1, 0.1, 0.1], fan: 0.05, mid: [0.082, -0.008, -0.01], tip: [0.088, -0.058, -0.012], fat: 1 },
  fist: { k: [1.42, 1.42, 1.42], c: [3.0, 3.0, 3.0], fan: 0, ...OVER, fat: 1 },
  point: { k: [0, 1.42, 1.42], c: [0.04, 3.0, 3.0], fan: 0, ...OVER, fat: 1 },
  thumb: { k: [1.42, 1.42, 1.42], c: [3.0, 3.0, 3.0], fan: 0, mid: [0.108, 0.016, -0.014], tip: [0.178, 0.022, -0.014], fat: 1.25 },   // sale de lado, no hacia la muñeca (25-12-2026): con el antebrazo hacia el público, el pulgar mira arriba
  grip: { k: [0.95, 0.95, 0.95], c: [1.9, 1.9, 1.9], fan: 0.03, mid: [0.08, -0.006, -0.056], tip: [0.05, -0.036, -0.094], fat: 1 },
  claw: { k: [0.22, 0.12, 0.22], c: [1.25, 1.3, 1.3], fan: 0.26, mid: [0.09, 0.002, -0.026], tip: [0.112, -0.036, -0.05], fat: 1 },
  one: { k: [0, 1.42, 1.42], c: [0.04, 3.0, 3.0], fan: 0, ...OVER, fat: 1 },
  hook: { k: [0.12, 1.42, 1.42], c: [1.0, 3.0, 3.0], fan: 0, mid: [0.094, 0.004, -0.03], tip: [0.118, -0.05, -0.052], fat: 1 },   // pensando: el índice, doblado, delante de la barbilla y el pulgar por la mandíbula (31-12-2026; estirado parecía que señalaba, o algo peor)
  two: { k: [0, 0, 1.42], c: [0.06, 0.06, 3.0], fan: 0.24, ...OVER, fat: 1 },
  three: { k: [0, -0.02, 0], c: [0.08, 0.06, 0.1], fan: 0.3, mid: [0.07, -0.02, -0.052], tip: [0.016, -0.028, -0.066], fat: 1 },
};
/** Perfil de la palma: [altura, medio ancho, medio grueso, esquinas]. Arriba empalma con la muñeca sin escalón y en los nudillos es tan fina como los dedos:
 *  así no queda raya donde nace cada dedo, que hacía que la mano pareciera una bola con dedos pegados. */
const PALM: [number, number, number, number][] = [[0.074, 0.0502, 0.0502, 2], [0.052, 0.0515, 0.049, 2], [0.028, 0.058, 0.0465, 2.1], [0.004, 0.067, 0.043, 2.3], [-0.018, 0.073, 0.0385, 2.5], [-0.036, 0.075, 0.0345, 2.6], [-0.05, 0.0705, 0.0295, 2.5], [-0.0585, 0.057, 0.021, 2.3], [-0.063, 0, 0, 2]];
/** Con `neat`, la muñeca sale tan fina como el antebrazo que la trae y la palma se abre poco a poco: con la de siempre asomaba un escalón alrededor, como un guante (31-12-2026). */
const NEAT: [number, number, number, number][] = [[0.074, 0.0408, 0.0408, 2], [0.052, 0.0452, 0.0428, 2], [0.03, 0.0545, 0.0435, 2.1], ...PALM.slice(3)];
const FINGER = { r: 0.0308, tip: 0.0262, len: [0.09, 0.098, 0.088], x: 0.0452 }, THUMB = { r: 0.031, tip: 0.0275, base: [0.047, 0.026, -0.01] as V3 };
const mixN = (a: number, b: number, u: number) => a + (b - a) * u, mix3 = (a: V3, b: V3, u: number) => a.map((v, i) => mixN(v, b[i], u)) as V3;
const mixS = (a: Shape, b: Shape, u: number): Shape => ({ k: mix3(a.k, b.k, u), c: mix3(a.c, b.c, u), fan: mixN(a.fan, b.fan, u), mid: mix3(a.mid, b.mid, u), tip: mix3(a.tip, b.tip, u), fat: mixN(a.fat, b.fat, u) });
const step3 = (x: number, a: number, b: number) => { const v = Math.min(1, Math.max(0, (x - a) / (b - a))); return v * v * (3 - 2 * v); };

/** Lo que mueve la mano desde fuera (Cartoon.cartoonPass). `life`: los dedos nunca del todo quietos. */
export type HandPose = { to: Grip; from?: Grip; u?: number; life?: number; /** la palma, hacia el cielo: lo que lleva va encima (un plato, una bandeja) */ up?: boolean; /** hacia dónde mira la palma, en el mundo (el costado de una caja) */ palm?: [number, number, number]; /** cuántas veces su tamaño (el pulgar arriba, hacia el público) */ big?: number; /** muñeca doblada hacia la palma (rad): la mano de visera, con el antebrazo de pie y los dedos tumbados */ flex?: number; /** muñeca ladeada en el plano de la palma (rad): hacia el pulgar, o hacia el meñique en negativo */ turn?: number; /** así puesta a propósito: aunque roce la cara, no se posa en ella (Clear.lay) */ stay?: boolean;};
/** `now`: la última forma que le ha dado el gesto. `lay`: esa misma, posada en lo que toca (Clear.ts), solo para este fotograma. */
export const HANDS = new WeakMap<THREE.Object3D, { pose(p: HandPose): void; now?: HandPose; lay(p: HandPose): void; /** la palma, otra vez hacia donde le toque: lo que puso el fotograma anterior no cuenta */ free(): void }>();
/** Mano FIJADA a algo (el costado de una caja, el manillar): manda sobre la forma del gesto (`Cartoon.cartoonPass`) hasta que el cuerpo vuelva a posar (`Body.perform`). */
export function pinHand(h: THREE.Object3D, p: HandPose) { h.userData.pin = p; HANDS.get(h)!.pose(p); }

/** `hand.userData.fit`: cerrada sobre lo que lleva en este fotograma (Clasp.ts): cada dedo hasta donde lo toca, y el pulgar; `u`, cuánto. */
export type Fit = { k: V3; c: V3; mid: V3; tip: V3; u: number };
/** Por dónde va cada dedo (= `finger` de cartoonHand): sirve para saber si toca. `x`: el lado del pulgar; `u`: del nudillo (0) a la yema (1). */
export const FINGERS = {
  r: (u: number) => FINGER.r + (FINGER.tip - FINGER.r) * u,
  at(out: THREE.Vector3, x: number, i: number, a0: number, bend: number, u: number) { const go = (FINGER.len[i] + 0.012) * (1 + 0.4 * step3(bend, 1.5, 2.8)) / 9, n = Math.round(u * 9); out.set(x * FINGER.x * (1 - i), -0.034 + 0.004 * Math.abs(1 - i), 0);
    for (let j = 0; j < n; j++) { const v = j / 9, a = a0 + bend * (0.56 * step3(v, 0.2, 0.5) + 0.44 * step3(v, 0.56, 0.84)); out.y -= Math.cos(a) * go; out.z -= Math.sin(a) * go; } return out; },
};
/** Mano de dibujo colgada del codo a `grip` metros. `side`: −1 el brazo de la izquierda de la pantalla, 1 el de la derecha. */
export function cartoonHand(k: Builder, el: THREE.Object3D, grip: number, color: number, side: number, neat = false): THREE.Mesh {
  const FR = 12, FM = 12, PR = PALM.length - 1, PM = 22, nV = (PR + 1) * (PM + 1) + 4 * (FR + 1) * (FM + 1), pos = new Float32Array(nV * 3), nor = new Float32Array(nV * 3), idx: number[] = [], thumbX = -side;
  const grid = (at: number, R: number, M: number) => { for (let i = 0; i < R; i++) for (let j = 0; j < M; j++) { const a = at + i * (M + 1) + j, b = a + M + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } };
  const spot = (i: number, f: number): V3 => { const [y, wx, wz, n] = (neat ? NEAT : PALM)[Math.min(PR, Math.max(0, i))], c = Math.cos(f), d = Math.sin(f), e = 2 / n; return [wx * Math.sign(c) * Math.pow(Math.abs(c), e), y, wz * Math.sign(d) * Math.pow(Math.abs(d), e)]; };
  const P = new THREE.Vector3(), D = new THREE.Vector3(), S = new THREE.Vector3(), U = new THREE.Vector3();
  for (let i = 0, w = 0; i <= PR; i++) for (let j = 0; j <= PM; j++, w++) { const f = (j / PM) * Math.PI * 2, p = spot(i, f), a = spot(i, f + 0.09), b = spot(i, f - 0.09), u = spot(i - 1, f), v = spot(i + 1, f); pos.set(p, w * 3);
    if (i === PR) D.set(0, -1, 0); else { D.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]); U.set(v[0] - u[0], v[1] - u[1], v[2] - u[2]); if (i === 0) U.set(0, -1, 0); D.cross(U).normalize(); if (D.x * p[0] + D.z * p[2] < 0) D.negate(); } nor.set([D.x, D.y, D.z], w * 3); }
  grid(0, PR, PM); const at = [0, 1, 2, 3].map((i) => (PR + 1) * (PM + 1) + i * (FR + 1) * (FM + 1)); at.forEach((a) => grid(a, FR, FM));
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(nV * 2), 2)); g.setIndex(idx);
  const N = FR - 3, CAP = [0, 0.56, 1.08, Math.PI / 2];   // tramos de dedo; los tres últimos anillos son la yema, redonda
  /** Anillo `i` del dedo que empieza en `start`, centrado en `P`, mirando a `D`, con `S` de lado. */
  const ring = (start: number, i: number, r0: number, r1: number) => { U.crossVectors(D, S); const cap = Math.max(0, i - N), nr = cap === 3 ? 0 : Math.cos(CAP[cap]), nd = Math.sin(CAP[cap]), r = cap ? r1 * nr : r0 + (r1 - r0) * (i / N), off = r1 * nd;   /* la punta, cerrada del todo: un agujero de 1 mm en la yema salía como un punto de tinta */
    for (let j = 0, q = (start + i * (FM + 1)) * 3; j <= FM; j++, q += 3) { const f = (j / FM) * Math.PI * 2, c = Math.cos(f), s = Math.sin(f), nx = S.x * c + U.x * s, ny = S.y * c + U.y * s, nz = S.z * c + U.z * s; pos[q] = P.x + D.x * off + nx * r; pos[q + 1] = P.y + D.y * off + ny * r; pos[q + 2] = P.z + D.z * off + nz * r; nor[q] = nx * nr + D.x * nd; nor[q + 1] = ny * nr + D.y * nd; nor[q + 2] = nz * nr + D.z * nd; } };
  /** Raíz redonda (el pulgar): anillo `i` de media bola hacia atrás. Nacía de un corte en seco y en el puño asomaba como un pico. */
  const root = (start: number, i: number, r0: number) => { U.crossVectors(D, S); const nr = [0, 0.62, 1][i], nd = -[1, 0.78, 0][i], r = r0 * nr, off = r0 * nd;
    for (let j = 0, q = (start + i * (FM + 1)) * 3; j <= FM; j++, q += 3) { const f = (j / FM) * Math.PI * 2, c = Math.cos(f), s = Math.sin(f), nx = S.x * c + U.x * s, ny = S.y * c + U.y * s, nz = S.z * c + U.z * s; pos[q] = P.x + D.x * off + nx * r; pos[q + 1] = P.y + D.y * off + ny * r; pos[q + 2] = P.z + D.z * off + nz * r; nor[q] = nx * nr + D.x * nd; nor[q + 1] = ny * nr + D.y * nd; nor[q + 2] = nz * nr + D.z * nd; } };
  /** Dedo: sale del nudillo girado `a0` y dobla `bend` en sus dos articulaciones, hacia la palma (−z), abierto `fan` hacia los lados. Cerrado se estira un poco: la primera falange tiene que asomar de la palma. */
  const finger = (start: number, x: number, y: number, a0: number, bend: number, fan: number, len: number) => { P.set(x, y, 0); const go = (len * (1 + 0.4 * step3(bend, 1.5, 2.8))) / N;
    for (let i = 0; i <= FR; i++) { const u = Math.min(1, i / N), a = a0 + bend * (0.56 * step3(u, 0.2, 0.5) + 0.44 * step3(u, 0.56, 0.84)), cy = Math.cos(a), sy = Math.sin(a); D.set(Math.sin(fan) * cy, -Math.cos(fan) * cy, -sy); S.set(Math.cos(fan), Math.sin(fan), 0); ring(start, i, FINGER.r, FINGER.tip); if (i < N) P.addScaledVector(D, go); } };
  const thumb = (start: number, m: V3, e: V3, fat: number) => { const b = THUMB.base, pt = (u: number, out: THREE.Vector3) => { const v = 1 - u; return out.set(thumbX * (b[0] * v * v + 2 * m[0] * u * v + e[0] * u * u), b[1] * v * v + 2 * m[1] * u * v + e[1] * u * u, b[2] * v * v + 2 * m[2] * u * v + e[2] * u * u); };
    S.set(0, 0, 1); for (let i = 0; i <= FR; i++) { const u = Math.min(1, Math.max(0, i - 2) / (N - 2)); pt(Math.min(1, u + 0.04), D).sub(pt(Math.max(0, u - 0.04), P)).normalize(); pt(u, P); S.addScaledVector(D, -S.dot(D)).normalize(); if (i < 3) root(start, i, THUMB.r * fat); else ring(start, i, THUMB.r * fat, THUMB.tip * fat); } };
  const palm0 = pos.slice(0, (PR + 1) * (PM + 1) * 3), palm1 = nor.slice(0, (PR + 1) * (PM + 1) * 3); let bent = false;   // la palma sin doblar
  let last = ""; const shape = (h: Shape) => { const key = JSON.stringify(h, (_, v) => (typeof v === "number" ? Math.round(v * 300) / 300 : v)); if (key === last) return; last = key;
    [0, 1, 2].forEach((i) => finger(at[i], thumbX * FINGER.x * (1 - i), -0.034 + 0.004 * Math.abs(1 - i), h.k[i], h.c[i], thumbX * h.fan * (1 - i), FINGER.len[i] + 0.012)); thumb(at[3], h.mid, h.tip, h.fat);
    if (h.flex || h.turn || bent) { bent = !!(h.flex || h.turn); pos.set(palm0); nor.set(palm1); if (h.flex) for (let i = 0; i < pos.length; i += 3) { const y = pos[i + 1], z = pos[i + 2], a = h.flex * step3(-y, -0.07, -0.005), c = Math.cos(a), d = Math.sin(a), v = y - 0.036, n = nor[i + 1], o = nor[i + 2]; pos[i + 1] = 0.036 + v * c - z * d; pos[i + 2] = v * d + z * c; nor[i + 1] = n * c - o * d; nor[i + 2] = n * d + o * c; }
      if (h.turn) for (let i = 0; i < pos.length; i += 3) { const x = pos[i], y = pos[i + 1], a = thumbX * h.turn * step3(-y, -0.07, -0.005), c = Math.cos(a), d = Math.sin(a), v = y - 0.036, n = nor[i], o = nor[i + 1]; pos[i] = x * c - v * d; pos[i + 1] = 0.036 + v * c + x * d; nor[i] = n * c - o * d; nor[i + 1] = o * c + n * d; } }
    g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; g.boundingBox = null; g.boundingSphere = null; };
  shape(SHAPES.soft);
  const m = k.mesh(g, color, 0, -grip, 0, 0, el); m.frustumCulled = false; m.castShadow = false;   /* los dedos echaban sombritas a picos sobre la ropa */ m.userData.handRig = true; m.userData.fingers = true;
  // giro de la muñeca: colgando se ve el dorso con el pulgar hacia dentro; de lado y en alto, la palma; hacia delante, el pulgar arriba
  let face: [number, number, number] | undefined; const twist = () => { const e = el.matrixWorld.elements, l = Math.hypot(e[4], e[5], e[6]) || 1, up = -e[5] / l, fwd = -e[6] / l;
    if (face) { const a = (e[0] * face[0] + e[1] * face[1] + e[2] * face[2]) / l, b = (e[8] * face[0] + e[9] * face[1] + e[10] * face[2]) / l; if (Math.hypot(a, b) > 0.25) { m.rotation.y = Math.atan2(-a, -b); return; } }
    m.rotation.y = side * (Math.PI * step3(up, -0.6, 0.1) * (1 - 0.5 * step3(fwd, 0.45, 0.85)) + 0.5 * Math.PI * step3(fwd, 0.45, 0.85) * (1 - step3(up, -0.6, 0.1))); };
  /** `tilt`: la muñeca se dobla para poner el puño a lo largo de lo que lleva (Clasp.ts). */
  onWorld(m, () => { m.rotation.x = m.rotation.z = 0; twist(); const q = m.userData.tilt as THREE.Quaternion | undefined; if (q) m.quaternion.premultiply(q); });
  const lay = (p: HandPose) => { face = p.palm ?? (p.up ? [0, 1, 0] : undefined); const F = p.to === "grip" ? m.userData.fit as Fit | undefined : undefined, a = F ? mixS(SHAPES.grip, { ...SHAPES.grip, ...F, fan: 0.02 }, F.u) : SHAPES[p.to], b = p.from && (p.u ?? 1) < 1 ? mixS(SHAPES[p.from], a, p.u ?? 1) : a, q = p.life ?? 0; shape(q || p.flex || p.turn ? { ...b, flex: p.flex, turn: p.turn, k: b.k.map((v, i) => v + q * (1 - 0.25 * i)) as V3, c: b.c.map((v) => v + q * 0.8) as V3 } : b); }; const five = { now: undefined as HandPose | undefined, lay, free: () => { face = undefined; }, pose(p: HandPose) { five.now = p; lay(p); } }; HANDS.set(m, five);
  return m;
}

const STILL = new Map<string, THREE.BufferGeometry>();
/** La misma mano, quieta, para la gente de fondo: una malla compartida que se funde con el resto de su cuerpo. Dedos hacia −y, dorso hacia +z. */
export function stillHand(side: number, to: Grip = "soft"): THREE.BufferGeometry {
  const key = `${side < 0 ? -1 : 1}|${to}`, hit = STILL.get(key); if (hit) return hit;
  const h = cartoonHand({ mesh: (g) => new THREE.Mesh(g) }, new THREE.Group(), 0, 0, side < 0 ? -1 : 1); HANDS.get(h)!.pose({ to }); const g = h.geometry.clone(); g.boundingBox = null; g.boundingSphere = null; STILL.set(key, g); return g;
}
/** Altura del hombro (m) de un personaje recién hecho, antes de moverlo: a dónde va la mano de quien le consuela. Los animales no tienen. */
export function shoulderOf(root: THREE.Object3D): number | undefined {
  root.updateMatrixWorld(true); let y: number | undefined; const v = new THREE.Vector3(); root.traverse((o) => { if (y === undefined && HANDS.has(o) && o.parent?.parent) y = o.parent.parent.getWorldPosition(v).y; }); return y === undefined ? undefined : y - root.getWorldPosition(v).y;
}
