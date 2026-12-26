/** LO QUE SE EMPUJA (26-12-2026, tarde, repaso de los vídeos ya publicados: en «the left cart» quien llevaba el carro iba SIEMPRE metido dentro, también cuando la frase decía que lo empujaba). `ride` monta
 *  a alguien EN algo; estos van DELANTE de él, con las dos manos en el asa, el cuerpo echado hacia delante y las piernas andando: `"ride": "push_cart"` y compañía. Mismas medidas que Rides.ts:
 *  delante es +z, él está en el origen y el asa le queda a 42 cm, a la altura de las manos. */
import * as THREE from "three";
import { slab, softShape } from "./Cars";
import { softMaterial } from "./Cel";
import { grassTuft, puff } from "./FxShapes";
import { lawnMower } from "./Pieces10";
import { cartBody, tube, wheel, type Made } from "./Rides";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
type P3 = [number, number, number];
const PI = Math.PI, INK = 0x1d1d22, CHROME = 0xc9ced6, RED = 0xd6262e, WHITE = 0xfbfaf6, WOOD = 0xb87a44, CARD = 0xd2a26a;
const tint = (c: number, k: number) => { const f = (s: number) => Math.max(0, Math.min(255, Math.round(((c >> s) & 255) * k))); return (f(16) << 16) | (f(8) << 8) | f(0); };
/** Perfil visto de lado (z, y), con `w` de ancho. */
const side = (k: O, g: THREE.Object3D, pts: [number, number, number?][], w: number, c: number, bevel = 0.03) => { const m = k.mesh(slab(softShape(pts), w, bevel), c, 0, 0, 0, 0.016, g) as THREE.Mesh; m.rotation.y = -PI / 2; return m; };
const pipe = (k: O, g: THREE.Object3D, pts: P3[], r: number, c: number, seg = 18) => k.mesh(tube(pts, r, seg, 10), c, 0, 0, 0, 0.008, g) as THREE.Mesh;

/** El lado del aparato que ve el público, según hacia dónde lo lleva. */
const near = (g: THREE.Object3D) => (Math.sin(g.rotation.y) >= 0 ? -1 : 1);
export const PUSH: Record<string, (k: O, g: THREE.Object3D) => Made> = {
  /** El carro del súper con la compra dentro, asomando. */
  push_cart: (k, g) => {
    const q = k.group(0, 0, 0.98, g) as THREE.Object3D, m = cartBody(k, q), b = k.group(0, 0.44, 0, q); k.box(0.2, 0.42, 0.11, 0xf2a62e, -0.13, 0.22, 0.24, 0.015, b).rotation.set(0.08, 0.3, 0.05); k.box(0.12, 0.16, 0.012, RED, -0.113, 0.27, 0.3, 0.02, b).rotation.set(0.08, 0.3, 0.05); k.ball(0.17, 0x3f9a4a, 0.1, 0.17, -0.12, b); for (let i = -1; i <= 1; i++) { const r = k.mesh(new THREE.TorusGeometry(0.171, 0.012, 6, 26, PI), 0x2a6e34, 0.1, 0.17, -0.12, 0, b); r.rotation.y = i * 0.8; }
    const f = k.cyl(0.045, 0.045, 0.62, 0xe0a050, 0.18, 0.36, 0.16, b, 14); f.rotation.set(0.35, 0, -0.28); k.ball(0.047, 0xe0a050, 0.267, 0.655, 0.262, b); k.cyl(0.075, 0.085, 0.24, WHITE, -0.15, 0.14, -0.1, b, 18); k.cyl(0.03, 0.05, 0.09, WHITE, -0.15, 0.3, -0.1, b, 14); k.cyl(0.036, 0.036, 0.04, 0x3a86e0, -0.15, 0.36, -0.1, b, 14); for (const [x, z, a] of [[-0.02, 0.36, 0.2], [0.03, 0.33, -0.1], [-0.06, 0.33, 0.5]]) { const s = k.cyl(0.018, 0.026, 0.4, 0x8ccf5a, x, 0.3, z - 0.26, b, 8); s.rotation.set(-0.2, 0, a * 0.5); k.ball(0.055, 0x5fb03a, x - a * 0.11, 0.51, z - 0.3, b).scale.y = 0.8; }
    return { lift: 0, push: true, reach: 1.02, wheels: m.wheels, grab: { l: [-0.21, 1.062, 0.405], r: [0.21, 1.062, 0.405], how: "over" } };
  },
  /** El cortacésped: ruge, tiembla y va soltando hierba por un lado. */
  push_mower: (k, g) => {
    const q = k.group(0, 0, 1.42, g) as THREE.Object3D; q.rotation.y = -PI / 2; lawnMower({}, k, q, {}); const T = [...Array(6)].map((_, i) => { const m = k.mesh(grassTuft(), i % 2 ? 0x6ac04a : 0x3f8f34, 0, 0, 0, 0, g) as THREE.Mesh; m.material = softMaterial(m.material as THREE.Material); (m.material as THREE.Material).side = THREE.DoubleSide; m.castShadow = false; return m; }), S = [0, 1].map((i) => puff(g, i + 2, 0.1, 0xe6e8ee, 0.2));
    return { lift: 0, push: true, reach: 1.5, soft: T.map((m) => m.material as THREE.Material), grab: { l: [-0.19, 1.045, 0.42], r: [0.19, 1.045, 0.42], how: "fist" }, tick: (d, t) => { q.position.y = 0.008 * Math.sin(t * 61); q.rotation.z = 0.006 * Math.sin(t * 47 + 1); const e = near(g); T.forEach((m, i) => { const u = (((t * 1.5 + i / 6) % 1) + 1) % 1; m.position.set(e * (0.5 + 0.62 * u + 0.06 * Math.sin(i * 2.7)), 0.16 + 0.55 * u - 0.72 * u * u, 1.34 + 0.2 * Math.sin(i * 3.1) - 0.3 * u); m.rotation.set(0, -g.rotation.y, t * 7 + 2 * i); m.scale.setScalar(0.5 * Math.min(1, u * 6) * (1 - 0.5 * u)); }); S.forEach((m, i) => { const u = (((t * 0.9 + i / 2) % 1) + 1) % 1; m.rotation.y = -g.rotation.y; m.position.set(0, 0.68 + 0.5 * u, 1.46 + 0.42 * u); m.scale.setScalar(Math.max(0.01, 0.5 + 0.9 * u - 1.2 * u * u)); }); void d; } };
  },
  /** El cochecito: cuna con su capota, cuatro ruedas y el bebé con el chupete, que asoma y mira. */
  push_stroller: (k, g) => {
    const C = 0x3a9ad6, D = tint(C, 0.8), W: THREE.Object3D[] = []; for (const s of [-1, 1]) { pipe(k, g, [[s * 0.25, 0.13, 0.74], [s * 0.25, 0.34, 0.94], [s * 0.24, 0.56, 1.16]], 0.02, CHROME); pipe(k, g, [[s * 0.25, 0.13, 1.36], [s * 0.25, 0.34, 1.14], [s * 0.24, 0.62, 0.86], [s * 0.23, 0.9, 0.56], [s * 0.2, 1.0, 0.44]], 0.02, CHROME, 24); for (const z of [0.72, 1.38]) W.push(wheel(k, g, 0.125, 0.05, s * 0.29, 0.125, z)); } pipe(k, g, [[-0.2, 1.0, 0.44], [-0.1, 1.02, 0.42], [0.1, 1.02, 0.42], [0.2, 1.0, 0.44]], 0.03, INK, 16); for (const z of [0.72, 1.38]) k.cyl(0.014, 0.014, 0.56, CHROME, 0, 0.125, z, g, 8).rotation.z = PI / 2;
    const bowl = k.mesh(new THREE.SphereGeometry(0.31, 34, 14, 0, PI * 2, PI / 2, PI / 2), C, 0, 0.74, 1.06, 0.02, g) as THREE.Mesh; bowl.scale.set(0.92, 0.86, 1.42); (bowl.material as THREE.Material).side = THREE.DoubleSide; const rim = k.mesh(new THREE.TorusGeometry(0.31, 0.03, 10, 44), WHITE, 0, 0.745, 1.06, 0.008, g) as THREE.Mesh; rim.rotation.x = PI / 2; rim.scale.set(0.92, 1.42, 1);
    const n = 5; for (let i = 0; i < n; i++) { const h = k.mesh(new THREE.SphereGeometry(0.335 - 0.004 * (i % 2), 26, 5, 0, PI, (i / n) * (PI / 2) * 1.12, (PI / 2 / n) * 1.12 + 0.02), i % 2 ? WHITE : D, 0, 0.75, 1.13, 0.006, g) as THREE.Mesh; h.rotation.set(0, 0, 0); h.scale.set(0.9, 1.06, 1.2); (h.material as THREE.Material).side = THREE.DoubleSide; }
    const b = k.group(0, 0.84, 0.92, g); k.ball(0.135, 0xf2c09a, 0, 0.06, 0, b); const cap = k.mesh(new THREE.SphereGeometry(0.142, 22, 10, 0, PI * 2, 0, PI * 0.46), 0xffd23a, 0, 0.075, 0.012, 0.01, b); cap.rotation.x = 0.35; k.ball(0.035, WHITE, 0, 0.215, 0.05, b); for (const s of [-1, 1]) { k.ball(0.034, WHITE, s * 0.048, 0.085, -0.108, b).scale.z = 0.6; k.ball(0.016, INK, s * 0.046, 0.085, -0.13, b); k.ball(0.03, 0xf2c09a, s * 0.13, 0.05, 0, b); } k.cyl(0.036, 0.036, 0.02, RED, 0, 0.015, -0.135, b, 16).rotation.x = PI / 2; const ring = k.mesh(new THREE.TorusGeometry(0.026, 0.007, 8, 18), WHITE, 0, 0.0, -0.158, 0, b); ring.rotation.x = 0.2; side(k, g, [[0.78, 0.7, 0.05], [1.34, 0.72, 0.05], [1.3, 0.8, 0.06], [1.0, 0.86, 0.08], [0.82, 0.8, 0.05]], 0.46, WHITE, 0.04);
    return { lift: 0, push: true, reach: 1.1, wheels: W, grab: { l: [-0.13, 1.03, 0.42], r: [0.13, 1.03, 0.42], how: "fist" }, tick: (d, t) => { b.rotation.set(0.05 * Math.sin(t * 1.7), -near(g) * 0.95 + 0.25 * Math.sin(t * 0.9), 0.1 * Math.sin(t * 2.3)); b.position.y = 0.84 + 0.012 * Math.abs(Math.sin(d * 5)); ring.position.y = 0.006 * Math.sin(t * 8); } };
  },
  /** La carretilla con su montón de tierra, la pala y una planta: al andar se levanta sobre la rueda. */
  push_barrow: (k, g) => {
    const q = k.group(0, 0.17, 1.52, g) as THREE.Object3D, u = k.group(0, -0.17, -1.52, q), C = 0x2f9a5a; side(k, u, [[0.78, 0.44, 0.06], [1.24, 0.4, 0.08], [1.66, 0.8, 0.04], [0.62, 0.8, 0.04]], 0.6, C, 0.05); k.mesh(tube([[-0.32, 0.81, 0.62], [0.32, 0.81, 0.62], [0.32, 0.81, 1.66], [-0.32, 0.81, 1.66]], 0.024, 60, 8, true), tint(C, 0.8), 0, 0, 0, 0.006, u);
    for (const s of [-1, 1]) { pipe(k, u, [[s * 0.1, 0.18, 1.52], [s * 0.2, 0.38, 1.14], [s * 0.235, 0.58, 0.78], [s * 0.25, 0.8, 0.44]], 0.026, WOOD, 20); const p = k.cyl(0.036, 0.036, 0.15, INK, s * 0.25, 0.815, 0.415, u, 14); p.rotation.x = PI / 2 - 0.55; pipe(k, u, [[s * 0.2, 0.42, 1.0], [s * 0.22, 0.2, 0.92], [s * 0.22, 0.03, 0.94]], 0.018, 0x4a505c, 10); } const w = wheel(k, u, 0.17, 0.08, 0, 0.17, 1.52, RED);
    const e = k.ball(0.33, 0x7a5232, 0, 0.8, 1.13, u); e.scale.set(0.82, 0.5, 1.36); for (const [x, y, z, r] of [[-0.14, 0.9, 0.98, 0.08], [0.12, 0.94, 1.2, 0.09], [0.02, 0.92, 1.36, 0.07], [0.16, 0.87, 0.94, 0.06]]) k.ball(r, 0x8a6040, x, y, z, u); const s = k.group(-0.05, 0.92, 1.02, u); s.rotation.set(-0.35, 0, 0.75); k.cyl(0.02, 0.02, 0.72, WOOD, 0, 0.36, 0, s, 10); k.box(0.16, 0.035, 0.035, WOOD, 0, 0.73, 0, 0.014, s);
    const f = k.group(0.21, 0.88, 1.36, u); f.scale.setScalar(0.78); k.cyl(0.012, 0.014, 0.3, 0x3f8f46, 0, 0.15, 0, f, 8); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; k.ball(0.042, 0xffd23a, Math.cos(a) * 0.062, 0.33 + Math.sin(a) * 0.062, 0, f).scale.z = 0.5; } k.ball(0.036, 0x8a5230, 0, 0.33, 0.012, f);
    return { lift: 0, push: true, reach: 1.5, wheels: [w], hold: u, grab: { l: [-0.25, 0.822, 0.415], r: [0.25, 0.822, 0.415], how: "fist" }, tick: (d, t, on) => { q.rotation.x = 0.05 * on + 0.008 * Math.sin(d * 9) * on; f.rotation.z = 0.12 * Math.sin(t * 5) * (0.3 + 0.7 * on); } };
  },
  /** La carretilla de mudanza (plancha y dos ruedas) con tres cajas, echada hacia él. */
  push_dolly: (k, g) => {
    const q = k.group(0, 0.11, 0.86, g) as THREE.Object3D, u = k.group(0, -0.11, 0, q); q.rotation.x = -0.36; for (const s of [-1, 1]) pipe(k, u, [[s * 0.17, 0.06, 0], [s * 0.17, 0.62, 0], [s * 0.17, 1.02, -0.02], [s * 0.13, 1.09, -0.1]], 0.022, RED, 20); pipe(k, u, [[-0.13, 1.09, -0.1], [0, 1.1, -0.115], [0.13, 1.09, -0.1]], 0.026, INK, 10); for (const y of [0.3, 0.58, 0.86]) k.cyl(0.014, 0.014, 0.34, RED, 0, y, 0, u, 8).rotation.z = PI / 2; k.box(0.42, 0.03, 0.3, 0x4a505c, 0, 0.06, 0.16, 0.012, u); const W = [-0.22, 0.22].map((x) => wheel(k, u, 0.11, 0.06, x, 0.11, -0.03));
    let y = 0.08; for (const [w, h, d, a, c] of [[0.56, 0.36, 0.42, 0, CARD], [0.5, 0.3, 0.38, 0.09, 0xc8945a], [0.36, 0.25, 0.32, -0.12, 0xdab07a]] as const) { const b = k.group(0.02 * a * 10, y + h / 2, 0.05 + d / 2, u); b.rotation.y = a; k.box(w, h, d, c, 0, 0, 0, 0.016, b); k.box(0.07, h + 0.006, d + 0.006, 0xeed9a8, 0, 0, 0, 0.012, b); k.box(0.11, 0.08, 0.01, INK, w * 0.27, -h * 0.18, d / 2 + 0.004, 0.004, b); k.box(0.09, 0.06, 0.012, c, w * 0.27, -h * 0.18, d / 2 + 0.006, 0.003, b); y += h + 0.004; }
    return { lift: 0, push: true, reach: 0.86, wheels: W, hold: u, grab: { l: [-0.1, 1.1, -0.11], r: [0.1, 1.1, -0.11], how: "fist" }, tick: (d, _t, on) => { u.position.x = 0.006 * Math.sin(d * 13) * on; } };
  },
  /** El cubo de basura de ruedas: tapa medio abierta con una bolsa que asoma, tumbado hacia él. */
  push_bin: (k, g) => {
    const C = 0x3f7f5a, q = k.group(0, 0.13, 0.62, g) as THREE.Object3D, u = k.group(0, -0.13, 0, q); q.rotation.x = -0.2; side(k, u, [[0.03, 0.09, 0.05], [0.44, 0.09, 0.05], [0.53, 0.96, 0.04], [-0.03, 0.96, 0.04]], 0.5, C, 0.045); for (const x of [-0.12, 0, 0.12]) k.box(0.03, 0.6, 0.02, tint(C, 0.8), x, 0.5, 0.505, 0.008, u).rotation.x = 0.1; k.box(0.58, 0.055, 0.64, tint(C, 0.86), 0, 0.98, 0.25, 0.022, u); const W = [-0.25, 0.25].map((x) => wheel(k, u, 0.12, 0.07, x, 0.12, 0.0, 0x8a909c)); pipe(k, u, [[-0.22, 0.97, -0.05], [-0.22, 1.0, -0.12], [0, 1.0, -0.13], [0.22, 1.0, -0.12], [0.22, 0.97, -0.05]], 0.02, INK, 24);
    const bag = k.ball(0.2, 0x2f333c, 0.02, 1.03, 0.31, u); bag.scale.set(1.05, 0.62, 1.1); k.cyl(0.026, 0.05, 0.08, 0x2f333c, 0.02, 1.17, 0.34, u, 10); for (const s of [-1, 1]) k.ball(0.035, 0x2f333c, 0.02 + s * 0.045, 1.215, 0.34, u).scale.set(1.2, 0.7, 0.6); const lid = k.box(0.58, 0.05, 0.5, tint(C, 0.94), 0, 1.13, 0.1, 0.022, u); lid.rotation.x = -0.5; k.box(0.16, 0.08, 0.02, WHITE, 0, 0.66, 0.51, 0.01, u).rotation.x = 0.1; const fl = [0, 1].map((i) => k.ball(0.016, INK, 0, 0, 0, g));
    return { lift: 0, push: true, reach: 0.8, wheels: W, hold: u, grab: { l: [-0.17, 1.005, -0.125], r: [0.17, 1.005, -0.125], how: "fist" }, tick: (d, t, on) => { u.position.y = -0.13 + 0.006 * Math.abs(Math.sin(d * 11)) * on; fl.forEach((m, i) => m.position.set(0.3 * Math.sin(t * (3.1 + i) + i * 2), 1.55 + 0.12 * Math.sin(t * (4.3 + i)), 0.72 + 0.22 * Math.cos(t * (2.7 + i)))); } };
  },
};
/** Hacia dónde va lo que empuja cuando está parado: de lado, un poco hacia el público; él, a medio girar. */
export const PUSH_YAW = 1.02, PUSH_TURN = 0.62;
export const PUSH_KINDS = Object.keys(PUSH);
