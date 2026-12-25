/** LO QUE CAE DEL CIELO (`drop`), dibujado (25-12-2026, Luis: «cómo se ven los objetos»): llovían cilindros, bolas y cajas lisas. Cada cosa, la misma que cuando se lleva en la mano, a tamaño de
 *  lluvia, y las cajas de cartón con su cinta. `m`: el grupo que mueve la física (su caja sale de lo que se dibuje aquí). */
import * as THREE from "three";
import { cookieBig, painted, pill, pizzaSlice, donut, sandwich, tube, turn } from "./FoodProps";
import * as HG from "./HandGear";
import * as HP from "./HandProps";
import { bow } from "./Pieces3";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
const PI = Math.PI, WHITE = 0xffffff;
const at = (k: O, m: O, s: number, y = 0, rz = 0) => { const q = k.group(0, y, 0, m); q.scale.setScalar(s); q.rotation.z = rz; return q; };
export const FOOD_RAIN = ["donuts", "burgers", "tacos", "hotdogs", "cookies", "sandwiches"] as const;

/** Caja de cartón cerrada: cinta por arriba y por delante, solapas y las flechas de «este lado arriba». */
export function carton(k: O, m: O, w: number, h: number, d: number, i: number) {
  const C = [0xd2a064, 0xc8955a, 0xdcac70][i % 3], D = 0xa87440; k.box(w, h, d, C, 0, 0, 0, 0.014, m); painted(k.box(w * 0.17, h + 0.004, d + 0.004, 0xf0dcb0, 0, 0, 0, 0.004, m)); painted(k.box(w + 0.004, 0.004, 0.006, D, 0, h / 2 + 0.001, 0, 0.001, m));
  for (const s of [-1, 1]) { const y = 0.02 * h, x = s * w * 0.3; painted(k.box(0.012, h * 0.26, 0.003, D, x, y - 0.02, d / 2 + 0.0025, 0.001, m)); for (const q of [-1, 1]) { const a = painted(k.box(0.012, h * 0.15, 0.003, D, x + q * h * 0.04, y + h * 0.085, d / 2 + 0.0025, 0.001, m)); a.rotation.z = q * 0.75; } } painted(k.box(w * 0.26, h * 0.16, 0.003, WHITE, -w * 0.3, -h * 0.32, d / 2 + 0.002, 0.004, m));
}
export function can(k: O, m: O, c: number) {
  turn(k, m, [[0, -0.1], [0.056, -0.1], [0.067, -0.086], [0.067, 0.078], [0.056, 0.096], [0, 0.096]], c, 0, 0, 0, 0.014, 26); turn(k, m, [[0, 0.094], [0.058, 0.094], [0.06, 0.104], [0.052, 0.104], [0.049, 0.099], [0, 0.099]], 0xd3d9e2, 0, 0, 0, 0.007, 24); turn(k, m, [[0.056, -0.101], [0.0672, -0.087], [0.0672, -0.076], [0, -0.103]], 0xd3d9e2, 0, 0, 0, 0, 24);
  painted(turn(k, m, [[0.0672, -0.022], [0.0682, -0.022], [0.0682, 0.03], [0.0672, 0.03]], WHITE, 0, 0, 0, 0, 26)); for (const a of [0, PI]) { const b = painted(k.ball(0.019, c, 0.066 * Math.sin(a), 0.004, 0.066 * Math.cos(a), m)); b.scale.z = 0.3; } const p = k.mesh(new THREE.TorusGeometry(0.011, 0.003, 6, 14), 0xb8c0cc, 0, 0.106, 0.012, 0, m) as THREE.Mesh; p.rotation.x = -PI / 2;
}
/** Pelota de playa: seis gajos de color y blanco, con su tapón. */
export function beachBall(k: O, m: O, c: number, r = 0.15) {
  k.ball(r, WHITE, 0, 0, 0, m); [0, 2, 4].forEach((i) => { const q = painted(k.mesh(new THREE.SphereGeometry(r * 1.006, 12, 20, (i / 6) * PI * 2, PI / 3), [c, 0xffd23a, 0x3a8fe0][i / 2], 0, 0, 0, 0, m)); void q; }); for (const s of [-1, 1]) painted(k.ball(r * 0.24, WHITE, 0, s * r * 0.955, 0, m)).scale.y = 0.35;
}
export function present(k: O, m: O, c: number, r: number, s = 1) {
  const W = 0.38 * s, H = 0.28 * s; k.box(W, H, W, c, 0, -0.03 * s, 0, 0.012, m); k.box(W + 0.03 * s, 0.075 * s, W + 0.03 * s, c, 0, 0.13 * s, 0, 0.012, m); k.box(0.07 * s, H + 0.003, W + 0.006, r, 0, -0.03 * s, 0, 0.004, m); k.box(W + 0.006, H + 0.003, 0.07 * s, r, 0, -0.03 * s, 0, 0.004, m); k.box(0.074 * s, 0.079 * s, W + 0.038 * s, r, 0, 0.13 * s, 0, 0.004, m); k.box(W + 0.038 * s, 0.079 * s, 0.074 * s, r, 0, 0.13 * s, 0, 0.004, m); bow(k, m, 0, 0.17 * s, 0.03 * s, 0.36 * s, r);
  [[-0.12, 0.02], [0.11, -0.09], [-0.1, -0.11], [0.13, 0.035]].forEach(([x, y]) => { for (const z of [-1, 1]) painted(k.ball(0.014 * s, WHITE, x * s, y * s, (z * W) / 2, m)).scale.z = 0.3; });
}
/** Rollo de papel higiénico con su canuto y la hoja que cuelga. */
export function paperRoll(k: O, m: O) {
  turn(k, m, [[0.03, -0.066], [0.078, -0.066], [0.086, -0.058], [0.086, 0.058], [0.078, 0.066], [0.03, 0.066]], 0xfdfbf4, 0, 0, 0, 0.013, 30); turn(k, m, [[0.031, 0.067], [0.026, 0.067], [0.026, -0.067], [0.031, -0.067]], 0xc99a5e, 0, 0, 0, 0.005, 20); painted(k.mesh(new THREE.TorusGeometry(0.056, 0.002, 5, 26), 0xd6d0c2, 0, 0.0665, 0, 0, m)).rotation.x = PI / 2; const s = k.box(0.004, 0.122, 0.12, 0xfdfbf4, 0.086, 0, 0.055, 0.002, m); s.rotation.y = -0.18; for (let i = 0; i < 5; i++) painted(k.box(0.006, 0.012, 0.004, 0xcac3b2, 0.082, -0.045 + i * 0.0225, 0.095, 0.001, m));
}
export function sample(k: O, m: O) { turn(k, m, [[0, -0.045], [0.044, -0.045], [0.05, -0.02], [0.062, 0.036], [0.067, 0.038], [0.066, 0.045], [0.058, 0.04], [0, 0.03]], 0xfdfbf4, 0, 0, 0, 0.012, 26); painted(turn(k, m, [[0.0528, -0.012], [0.0538, -0.012], [0.0588, 0.014], [0.0578, 0.014]], 0xe23b30, 0, 0, 0, 0, 26)); k.ball(0.044, 0xb0602c, 0, 0.056, 0, m); [[0.014, 0.088, 0.02], [-0.018, 0.08, 0.026]].forEach(([x, y, z]) => painted(k.ball(0.006, 0x6fcf62, x, y, z, m))); k.cyl(0.004, 0.004, 0.09, 0xe6c58e, 0, 0.12, 0, m, 8); const f = k.box(0.05, 0.032, 0.004, 0x3a8fe0, 0.026, 0.15, 0, 0.002, m); void f; }
/** Maleta de cabina: canto redondo, estrías, asa, ruedas y pegatinas de viajes. */
export function suitcase(k: O, m: O, c: number, i: number) {
  k.box(0.38, 0.52, 0.2, c, 0, 0, 0, 0.05, m); [-0.11, 0, 0.11].forEach((x) => painted(k.box(0.016, 0.44, 0.206, new THREE.Color(c).multiplyScalar(0.78).getHex(), x, 0, 0, 0.004, m))); tube(k, m, [[-0.06, 0.25, 0], [-0.05, 0.31, 0], [0.05, 0.31, 0], [0.06, 0.25, 0]], 0.0125, 0x2b3045, 0.008, 18); for (const s of [-1, 1]) for (const z of [-1, 1]) k.ball(0.028, 0x2b3045, s * 0.13, -0.275, z * 0.055, m).scale.x = 0.6; k.box(0.05, 0.032, 0.012, 0xffd23a, 0.0, 0.225, 0.102, 0.006, m);
  const s1 = painted(k.cyl(0.046, 0.046, 0.004, [0xffd23a, WHITE, 0xff8fbe][i % 3], -0.09, 0.08, 0.103, m, 22)); s1.rotation.x = PI / 2; painted(k.ball(0.016, 0xe23b30, -0.09, 0.08, 0.105, m)).scale.z = 0.3; const s2 = painted(k.box(0.105, 0.056, 0.004, WHITE, 0.07, -0.1, 0.104, 0.006, m)); s2.rotation.z = 0.2; painted(k.box(0.07, 0.012, 0.004, 0x3a8fe0, 0.07, -0.1, 0.1065, 0.002, m)).rotation.z = 0.2;
}
/** Una de las cosas de la lluvia. Falso si no sabe dibujarla (se queda la de siempre). */
export function fallingThing(k: O, m: O, kind: string, i: number, bill: () => THREE.Material): boolean {
  if (kind === "cans") can(k, m, [0xe0302e, 0x3a8fe0, 0x3ab06a, 0xff9a1c][i % 4]);
  else if (kind === "balls") beachBall(k, m, [0xe23b30, 0xff7ad0, 0x3ab06a, 0x8a5cf0][i % 4]);
  else if (kind === "presents") present(k, m, [0xe0302e, 0x2f9a4a, 0x3a7fe0, 0x9a4ad0][i % 4], [0xffcf3a, WHITE, 0xffd23a, 0xff9ccb][i % 4], 0.86 + 0.1 * (i % 3));
  else if (kind === "money") { k.box(0.3, 0.008, 0.145, 0x8fd08a, 0, 0, 0, 0.003, m); for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.139, 0.292), bill()); f.rotation.set((-s * PI) / 2, 0, 0); f.rotation.z = PI / 2; f.position.y = s * 0.0055; m.add(f); } }
  else if (kind === "pizza") { if (i % 3) pizzaSlice(k, at(k, m, 2.3)); else { k.box(0.44, 0.075, 0.44, 0xe6c690, 0, 0, 0, 0.012, m); painted(k.cyl(0.12, 0.12, 0.004, 0xe23b30, 0, 0.039, 0, m, 28)); painted(k.cyl(0.095, 0.095, 0.004, 0xffc93c, 0, 0.041, 0, m, 26)); [[0, 0.03], [0.04, -0.03], [-0.045, -0.02]].forEach(([x, z]) => painted(k.cyl(0.02, 0.02, 0.004, 0xd23a2c, x, 0.043, z, m, 14))); } }
  else if (kind === "tp") paperRoll(k, m);
  else if (kind === "samples") sample(k, m);
  else if (kind === "suitcases") suitcase(k, m, [0xe0302e, 0x3a8fe0, 0x3aa05a, 0x9a5cd8, 0xff9a2a][i % 5], i);
  else if (kind === "fries") HG.fries(k, at(k, m, 1.9));
  else if (kind === "drumsticks") HG.drumstick(k, at(k, m, 1.7));
  else if (kind === "donuts") donut(k, at(k, m, 2.1)); else if (kind === "burgers") HP.burger(k, at(k, m, 1.7)); else if (kind === "tacos") HP.taco(k, at(k, m, 1.9)); else if (kind === "hotdogs") HP.hotdog(k, at(k, m, 1.9)); else if (kind === "sandwiches") sandwich(k, at(k, m, 1.7)); else if (kind === "cookies") cookieBig(k, at(k, m, 1.7));
  else if (kind === "boxes") carton(k, m, 0.4 + 0.05 * (i % 3), 0.3 + 0.04 * (i % 2), 0.36 + 0.04 * ((i + 1) % 2), i);
  else return false; void pill; return true;
}
