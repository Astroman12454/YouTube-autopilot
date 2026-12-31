/** MANOS EN PRIMER PLANO (31-12-2026: la palma con los tornillos era una caja con cuatro cápsulas y unos palos por rayas; el puño del tirachinas, una bola con tres óvalos). Las del reparto (`Limbs.cartoonHand`) sirven a su tamaño; cuando la mano
 *  ES el plano, esta: tres dedos y pulgar como todos aquí, de una sola pieza (`Soft.ts`), con sus pliegues, las rayas de la palma, las uñas y el puño de la manga. La palma mide 0,62 de ancho y va centrada en el origen; los dedos, hacia +y.
 *   · `open` la palma, de cara · `back` el dorso, con uñas · `grip` puño cerrado alrededor de un palo vertical que pasa por el origen · `press` el índice que aprieta algo que está delante (−z), visto por detrás.
 *  `side`: 1, el pulgar a la derecha; −1, a la izquierda. `arm`: largo del antebrazo hasta la manga. */
import * as THREE from "three";
import { painted } from "./FoodProps";
import { creaseGeo, softField, softGeo, type Lump, type P3 } from "./Soft";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
export type HandLook = { skin: number; sleeve?: number; nails?: number };
export type BigPose = "open" | "back" | "grip" | "press";
const tone = (c: number, k: number) => new THREE.Color(c).multiplyScalar(k).getHex();
const FOLD = (c: number) => { const q = new THREE.Color(c), h = { h: 0, s: 0, l: 0 }; q.getHSL(h); return q.setHSL(h.h - 0.02, h.s * 0.72, h.l * 0.72).getHex(); };   // el pliegue: más oscuro y un poco más rojo
type Pt = [number, number];
/** `ink`: la raya entre dos dedos que se tocan. */
type Shape = { L: Lump[]; folds: [Pt[], number][]; ink?: Pt[][]; nails: { p: P3; r: P3; rx: number; rz: number }[]; wrist: P3; k?: number };

function openShape(back: boolean): Shape {
  const F: [P3, P3, P3, number, number][] = [[[-0.2, 0.2, 0], [-0.285, 0.5, 0.01], [-0.315, 0.73, 0.035], 0.103, 0.09], [[0.01, 0.26, 0], [0.012, 0.6, 0.012], [0.02, 0.87, 0.045], 0.108, 0.094], [[0.205, 0.2, 0], [0.29, 0.49, 0.01], [0.325, 0.71, 0.035], 0.101, 0.088]];
  const L: Lump[] = [{ a: [0, -1.4, -0.03], b: [0, -0.42, -0.02], r: 0.215, r2: 0.18, flat: [1, 1, 0.8] }, { a: [-0.13, -0.12, 0], b: [-0.15, 0.15, 0], r: 0.19, flat: [1, 1, 0.66] }, { a: [0.12, -0.12, 0], b: [0.14, 0.15, 0], r: 0.19, flat: [1, 1, 0.66] }, { a: [0, -0.28, 0], r: 0.2, flat: [1.08, 1, 0.76] },
    ...(back ? [{ a: [0, 0.02, 0.02] as P3, r: 0.22, flat: [1.1, 1, 0.55] as P3 }] : [{ a: [0.17, -0.2, 0.06] as P3, b: [0.24, -0.02, 0.07] as P3, r: 0.12, k: 0.1 }, { a: [-0.2, -0.2, 0.05] as P3, b: [-0.22, 0, 0.05] as P3, r: 0.1, k: 0.1 }])];
  F.forEach(([a, b, c, r, r2], i) => { L.push({ a, b, r, r2: (r + r2) / 2, g: i + 1, k: 0.07 }, { a: b, b: c, r: (r + r2) / 2, r2, g: i + 1, k: 0.07 }); });
  const T: P3[] = [[0.2, -0.16, 0.04], [0.44, 0.04, 0.05], [0.55, 0.27, 0.05]]; L.push({ a: T[0], b: T[1], r: 0.125, r2: 0.1, g: 4, k: 0.16 }, { a: T[1], b: T[2], r: 0.1, r2: 0.088, g: 4, k: 0.16 });
  const across = (a: P3, b: P3, u: number, w: number, bow = 0.018): Pt[] => { const x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l; return [-1, -0.4, 0.4, 1].map((s) => [x - dy * s * w - dx * bow * (1 - s * s), y + dx * s * w - dy * bow * (1 - s * s)] as Pt); };
  const folds: [Pt[], number][] = back ? F.map(([a, b]) => [across(a, b, 0.92, 0.045, -0.02), 0.013] as [Pt[], number]) : [...F.flatMap(([a, b, c]) => [[across(a, b, 0.3, 0.07), 0.013], [across(b, c, 0.12, 0.062), 0.013]] as [Pt[], number][]), [across(T[1], T[2], 0.12, 0.06), 0.012],
    [[[-0.3, 0.075], [-0.16, 0.05], [0, 0.085], [0.1, 0.175]], 0.016], [[[0.27, 0.075], [0.1, 0.01], [-0.08, -0.05], [-0.24, -0.15]], 0.016], [[[0.25, 0.05], [0.09, -0.03], [0.02, -0.17], [0.05, -0.34]], 0.017]];
  const nails = back ? [...F.map(([, b, c, , r2]) => ({ p: c, q: b, r: r2 })), { p: T[2], q: T[1], r: 0.088 }].map(({ p, q, r }) => ({ p: [p[0] + 0.012 * Math.sign(p[0] - q[0]), p[1] + 0.012, p[2] + r * 0.72] as P3, r: [r * 0.62, r * 0.78, r * 0.34] as P3, rx: -0.12, rz: -Math.atan2(p[0] - q[0], p[1] - q[1]) })) : [];
  return { L, folds, nails, wrist: [0, -0.62, -0.02] };
}
function gripShape(): Shape {
  const L: Lump[] = [{ a: [-0.03, -1.35, -0.09], b: [-0.03, -0.3, -0.08], r: 0.185, r2: 0.15, flat: [1, 1, 0.9] }, { a: [-0.03, -0.15, -0.07], b: [-0.02, 0.13, -0.07], r: 0.2, flat: [1.12, 1, 0.72] }, { a: [0.17, -0.12, -0.02], b: [0.17, 0.1, -0.02], r: 0.12 }];
  [0.145, 0.005, -0.135].forEach((y, i) => { const w = i === 2 ? 0.9 : 1; L.push({ a: [0.2, y, 0], b: [0.1, y + 0.004, 0.125], r: 0.082, g: i + 1, k: 0.05 }, { a: [0.1, y + 0.004, 0.125], b: [-0.17 * w, y - 0.006, 0.115], r: 0.082, r2: 0.074, g: i + 1, k: 0.05 }); });
  L.push({ a: [-0.2, 0.02, -0.02], b: [-0.18, 0.2, 0.05], r: 0.1, r2: 0.088, g: 4, k: 0.12 }, { a: [-0.18, 0.2, 0.05], b: [0.05, 0.255, 0.12], r: 0.088, r2: 0.078, g: 4, k: 0.12 });
  return { L, folds: [[[[0.115, 0.185], [0.098, 0.145], [0.115, 0.105]], 0.012], [[[0.115, 0.045], [0.098, 0.005], [0.115, -0.035]], 0.012], [[[0.115, -0.095], [0.098, -0.135], [0.115, -0.175]], 0.012]],
    ink: [[[0.235, 0.078], [0.1, 0.076], [-0.06, 0.07], [-0.215, 0.066]], [[0.232, -0.064], [0.1, -0.066], [-0.06, -0.072], [-0.205, -0.076]], [[-0.19, 0.155], [-0.08, 0.185], [0.06, 0.196], [0.125, 0.215]]], nails: [{ p: [0.07, 0.262, 0.186], r: [0.052, 0.04, 0.02], rx: -0.25, rz: 0.12 }], wrist: [-0.03, -0.42, -0.08] };
}
/** El índice va hacia −z; la mano se ve por detrás y por encima. */
function pressShape(): Shape {
  const L: Lump[] = [{ a: [0.02, 0.0, -0.5], b: [0.01, 0.04, -0.2], r: 0.078, r2: 0.088, g: 1, k: 0.09 }, { a: [0.01, 0.04, -0.2], b: [0.02, 0, 0.1], r: 0.088, r2: 0.1, g: 1, k: 0.09 }, { a: [0.05, -0.05, 0.14], b: [0.17, -0.09, 0.2], r: 0.15, flat: [1.1, 0.85, 1] }, { a: [0.1, -0.07, 0.3], r: 0.17, flat: [1.1, 0.82, 1] }, { a: [0.1, -0.08, 0.36], b: [0.12, -0.12, 1.4], r: 0.14, r2: 0.17 }];
  L.push({ a: [0.09, -0.075, 0.03], b: [0.22, -0.085, 0.03], r: 0.105, k: 0.05 });   // la palma por detrás de los nudillos: por el hueco se veía lo de delante
  [[0.165, 2], [0.29, 3]].forEach(([x, g]) => L.push({ a: [x, -0.04, 0.1], b: [x + 0.005, -0.1, -0.05], r: 0.09, r2: 0.086, g, k: 0.06 }, { a: [x + 0.005, -0.1, -0.05], b: [x - 0.01, -0.2, 0.03], r: 0.086, r2: 0.08, g, k: 0.06 }));
  L.push({ a: [-0.02, -0.1, 0.26], b: [-0.12, -0.12, 0.08], r: 0.1, r2: 0.085, g: 4, k: 0.12 }, { a: [-0.12, -0.12, 0.08], b: [-0.07, -0.13, -0.1], r: 0.085, r2: 0.074, g: 4, k: 0.12 });
  return { L, folds: [], nails: [{ p: [0.02, 0.055, -0.515], r: [0.052, 0.024, 0.066], rx: 0.12, rz: 0 }], wrist: [0.112, -0.1, 0.5] };
}
const SHAPES: Record<BigPose, () => Shape> = { open: () => openShape(false), back: () => openShape(true), grip: gripShape, press: pressShape };
/** Los de piel sin dibujar: para saber dónde queda la superficie (posar algo en la palma). */
export const handField = (pose: BigPose) => { const s = SHAPES[pose](); return softField(s.L, 0.12); };
export function bigHand(k: O, g: O, pose: BigPose, look: HandLook, o: { side?: 1 | -1; arm?: number } = {}): THREE.Group {
  const q = k.group(0, 0, 0, g) as THREE.Group, S = SHAPES[pose](), sd = o.side ?? 1, f = softField(S.L, 0.12); q.scale.x = sd;   // el lado, en espejo
  const m = k.mesh(softGeo(S.L, { k: 0.12, cell: 0.026 }), look.skin, 0, 0, 0, 0.014, q) as THREE.Mesh; m.castShadow = false; void m;
  S.folds.forEach(([P, w]) => painted(k.mesh(creaseGeo(f, P, w), FOLD(look.skin), 0, 0, 0, 0, q) as THREE.Mesh)); S.ink?.forEach((P) => painted(k.mesh(creaseGeo(f, P, 0.013, 0.004), 0x23252c, 0, 0, 0, 0, q) as THREE.Mesh)); if (pose !== "open") S.nails.forEach((n) => { const e = painted(k.ball(1, look.nails ?? tone(look.skin, 1.12), ...n.p, q) as THREE.Mesh); e.scale.set(...n.r); e.rotation.set(n.rx, 0, n.rz); if (look.nails !== undefined) { const s = painted(k.ball(1, 0xffffff, n.p[0] - n.r[0] * 0.3, n.p[1] + n.r[1] * 0.35, n.p[2] + n.r[2] * 0.85, q) as THREE.Mesh); s.scale.set(n.r[0] * 0.16, n.r[1] * 0.26, 0.006); s.rotation.z = n.rz; } });
  if (look.sleeve !== undefined) { const [x, y, z] = S.wrist, d = o.arm ?? 0, c = k.group(x, pose === "press" ? y : y - d, pose === "press" ? z + d : z, q); if (pose === "press") c.rotation.x = -Math.PI / 2; const r = pose === "press" ? 0.215 : pose === "grip" ? 0.225 : 0.255, a = k.cyl(r, r * 1.16, 1.3, look.sleeve, 0, -0.67, 0, c, 28) as THREE.Mesh, b = k.cyl(r * 1.08, r * 1.08, 0.13, tone(look.sleeve, 1.08), 0, -0.02, 0, c, 28) as THREE.Mesh; a.scale.z = b.scale.z = 0.88; const hole = painted(k.cyl(r * 0.98, r * 0.98, 0.01, tone(look.sleeve, 0.55), 0, 0.045, 0, c, 28) as THREE.Mesh); hole.scale.z = 0.88; }
  q.traverse((o) => { o.castShadow = false; o.receiveShadow = false; }); return q;   // ni se echa sombra ella misma: en el puño blanco salía a mordiscos
}
/** LA MANO QUE SUJETA UN MÓVIL (o una carta, un mando: algo plano) puesto de frente en el origen, de `w` × `h` y `t` de grueso: la palma por detrás, tres dedos que dan la vuelta por un canto y el pulgar por delante. Devuelve el pulgar, que gira
 *  por su base para teclear o deslizar. `side`: 1, el pulgar a la derecha. Antes eran cuatro huevos en un borde y un disco debajo (31-12-2026, «Dad wants your phone»: ocho planos de veintiuno). */
export function phoneGrip(k: O, g: O, look: HandLook, o: { w?: number; h?: number; t?: number; side?: 1 | -1 } = {}): THREE.Group {
  const W = (o.w ?? 0.82) / 2, H = o.h ?? 1.6, T = (o.t ?? 0.08) / 2, u = H / 1.6, q = k.group(0, 0, 0, g) as THREE.Group; q.scale.x = o.side ?? 1;
  const L: Lump[] = [{ a: [0.42, -2.5 * u, -0.24], b: [0.2, -1.16 * u, -0.17], r: 0.28, r2: 0.225, flat: [1, 1, 0.8] }, { a: [0.2, -1.0 * u, -0.17], b: [0.06, -0.3 * u, -0.2], r: 0.33, flat: [1.1, 1, 0.5] }, { a: [W - 0.02, -0.9 * u, -0.17], b: [W + 0.1, -0.5 * u, -0.16], r: 0.18, k: 0.22 }];
  [0.3, 0.06, -0.18].forEach((y, i) => { const r = 0.112 - 0.006 * i, x = -W - 0.03, y0 = (y - 0.03) * u; L.push({ a: [0, (y - 0.12) * u, -0.2], b: [x, y0, -0.07], r: r + 0.01, r2: r, g: i + 1, k: 0.08 }, { a: [x, y0, -0.07], b: [x + 0.045, y0 + 0.012, T + 0.03], r, r2: r - 0.008, g: i + 1, k: 0.05 }, { a: [x + 0.045, y0 + 0.012, T + 0.03], b: [-W + (0.075 - 0.01 * i), y0 + 0.03, T + 0.05], r: r - 0.008, r2: 0.082, g: i + 1, k: 0.05 }); });
  k.mesh(softGeo(L, { k: 0.14, cell: 0.032 }), look.skin, 0, 0, 0, 0.014, q);
  const at: P3 = [W + 0.1, -0.6 * u, 0], th = k.group(...at, q) as THREE.Group, M: P3[] = [[0.09, -0.22, -0.12], [0.035, 0.2, T + 0.02], [-0.17, 0.5, T + 0.07]], LT: Lump[] = [{ a: M[0], b: M[1], r: 0.165, r2: 0.12, k: 0.2 }, { a: M[1], b: M[2], r: 0.12, r2: 0.098, k: 0.2 }], f = softField(LT, 0.16);
  k.mesh(softGeo(LT, { k: 0.16, cell: 0.028 }), look.skin, 0, 0, 0, 0.014, th); painted(k.mesh(creaseGeo(f, [[-0.075, 0.24], [-0.01, 0.29], [0.07, 0.31]], 0.013), FOLD(look.skin), 0, 0, 0, 0, th) as THREE.Mesh);
  const n = painted(k.ball(1, look.nails ?? tone(look.skin, 1.12), M[2][0] - 0.012, M[2][1] + 0.02, M[2][2] + 0.068, th) as THREE.Mesh); n.scale.set(0.062, 0.08, 0.036); n.rotation.set(-0.1, 0, 0.6);
  if (look.sleeve !== undefined) { const c = k.group(0.23, -1.36 * u, -0.18, q); c.rotation.z = 0.17; const a = k.cyl(0.3, 0.35, 1.3, look.sleeve, 0, -0.67, 0, c, 28) as THREE.Mesh, b = k.cyl(0.325, 0.325, 0.13, tone(look.sleeve, 1.08), 0, -0.02, 0, c, 28) as THREE.Mesh; a.scale.z = b.scale.z = 0.85; }
  q.traverse((m) => { m.castShadow = false; m.receiveShadow = false; }); return th;
}
