/** VEHÍCULOS QUE SE CONDUCEN (25-12-2026, hoja de vehículos con el acabado de serie). Eran cajas de esquinas vivas y él iba dentro con los brazos colgando: el
 *  patinete se movía solo, nadie tocaba el volante y la camioneta no se parecía a las de la calle. Ahora tienen forma de dibujo (chapa redondeada, faros,
 *  llantas) y él se agarra: al manillar, al volante, al borde del cubo o de la chimenea (`GRIPS`, `gripRide`). Delante es +z. */
import * as THREE from "three";
import { castMaterials } from "./Cel";
import { buildCar, slab, softShape } from "./Cars";
import { puff } from "./FxShapes";
import { handTo } from "./Gestures";
import { HANDS, pinHand } from "./Limbs";
import { headOf } from "./Framing";
import { noise } from "./Natural";
import { PUSH } from "./Push";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
type Arm = { sh?: THREE.Object3D; el: THREE.Object3D };
const PI = Math.PI, INK = 0x1d1d22, CHROME = 0xc9ced6, RED = 0xd6262e, WHITE = 0xf6f6f2;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const tint = (c: number, k: number) => { const f = (s: number) => Math.max(0, Math.min(255, Math.round(((c >> s) & 255) * k))); return (f(16) << 16) | (f(8) << 8) | f(0); };
const lathe = (pts: [number, number][], seg = 40) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0.0005, r), y)), seg);
export const tube = (pts: [number, number, number][], r: number, seg = 24, round = 10, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => V(...q)), closed), seg, r, round, closed);

/** Dónde se agarra (izquierda y derecha de la pantalla mirando de frente), en medidas del vehículo ya colocado, y con qué forma de mano. */
export type Grab = { l: [number, number, number]; r: [number, number, number]; how: "fist" | "over"; /** el borde entero, por si se gira dentro: medio ancho y medio largo (o redondo) */ rim?: { x: number; z: number; round?: boolean } };
export type Ride = { lift: number; climb: boolean; push?: boolean; reach?: number; g: THREE.Object3D; /** su caja, de proa a popa, sin girar */ hull?: THREE.Box3; hold?: THREE.Object3D; grab?: Grab; update(on: boolean, X: number, Z: number, heading: number, dist: number, t?: number, moving?: boolean): void };
export const RIDE_K = 0.68;

/** Ruedas con neumático gordo, llanta y tapacubos; giran con lo recorrido. */
export function wheel(k: O, g: THREE.Object3D, r: number, w: number, x: number, y: number, z: number, rim = 0xe8ebf0): THREE.Object3D {
  const h = k.group(x, y, z, g), t = k.mesh(lathe([[r * 0.5, -w / 2], [r * 0.86, -w / 2], [r, -w / 4], [r, w / 4], [r * 0.86, w / 2], [r * 0.5, w / 2]], 26), INK, 0, 0, 0, 0.014, h); t.rotation.z = PI / 2;
  const d = k.cyl(r * 0.58, r * 0.58, w * 0.92, rim, 0, 0, 0, h, 20); d.rotation.z = PI / 2; const c = k.cyl(r * 0.2, r * 0.2, w * 1.04, tint(rim, 0.6), 0, 0, 0, h, 12); c.rotation.z = PI / 2;
  for (let i = 0; i < 3; i++) { const b = k.box(w * 0.98, r * 0.16, r * 0.8, tint(rim, 0.8), 0, 0, 0, 0.004, h); b.rotation.x = (i * PI) / 3; } return h;
}
/** Volante con aro, tres radios y centro; mira al conductor. */
function steer(k: O, g: THREE.Object3D, r: number, x: number, y: number, z: number, lean: number) {
  const q = k.group(x, y, z, g); q.rotation.x = lean; k.mesh(new THREE.TorusGeometry(r, r * 0.15, 12, 34), INK, 0, 0, 0, 0.012, q); [0, 2.09, 4.19].forEach((a) => { const s = k.box(r * 0.2, r, r * 0.12, 0x5a5f69, Math.sin(a) * r * 0.5, Math.cos(a) * r * 0.5, 0, 0.004, q); s.rotation.z = -a; }); k.cyl(r * 0.3, r * 0.3, r * 0.2, RED, 0, 0, 0, q, 20).rotation.x = PI / 2; return q;
}

export type Made = { lift: number; climb?: boolean; /** va delante de él y lo empuja (Push.ts); `reach`: a cuánto le queda el centro */ push?: boolean; reach?: number; /** pieza a la que se agarra, si se mueve sola */ hold?: THREE.Object3D; /** lo menudo, sin línea */ soft?: THREE.Material[]; grab?: Grab; wheels?: THREE.Object3D[]; roll?: number; tick?: (d: number, t: number, moving: number) => void };
const MAKE: Record<string, (k: O, g: THREE.Object3D) => Made> = {
  /** Patinete: tabla con cola y rueda detrás, cuello inclinado, manillar con puños y cintas. */
  scooter: (k, g) => {
    const deck = slab(softShape([[-0.46, 0.07, 0.03], [0.34, 0.07, 0.05], [0.44, 0.2, 0.04], [0.37, 0.215, 0.03], [0.3, 0.125, 0.05], [-0.42, 0.125, 0.03], [-0.52, 0.17, 0.02], [-0.55, 0.13, 0.02]]), 0.24, 0.022); const d = k.mesh(deck, RED, 0, 0.02, 0, 0.02, g); d.rotation.y = -PI / 2;
    k.box(0.18, 0.012, 0.56, 0x3a3f4a, 0, 0.15, -0.08, 0.004, g); k.mesh(tube([[0, 0.12, 0.47], [0, 0.3, 0.43], [0, 0.95, 0.34]], 0.024, 16), CHROME, 0, 0, 0, 0.012, g); k.cyl(0.036, 0.036, 0.16, RED, 0, 0.32, 0.427, g, 16).rotation.x = -0.14;
    k.mesh(tube([[-0.27, 0.985, 0.29], [-0.1, 0.96, 0.335], [0.1, 0.96, 0.335], [0.27, 0.985, 0.29]], 0.021, 20), CHROME, 0, 0, 0, 0.012, g); [-1, 1].forEach((s) => { const p = k.cyl(0.036, 0.036, 0.13, INK, s * 0.235, 0.98, 0.3, g, 14); p.rotation.set(0, s * 0.25, PI / 2); [RED, 0xffd23a, 0x3aa6ff].forEach((c, i) => k.mesh(tube([[s * 0.3, 0.98, 0.285], [s * (0.36 + 0.02 * i), 0.93, 0.26 - 0.02 * i], [s * (0.37 + 0.03 * i), 0.8 + 0.03 * i, 0.24 - 0.03 * i]], 0.007, 8, 6), c, 0, 0, 0, 0.004, g)); });
    k.mesh(new THREE.TorusGeometry(0.115, 0.018, 8, 18, 2.2), RED, 0, 0.1, -0.47, 0.01, g).rotation.set(0, PI / 2, 0); return { lift: 0.155, wheels: [wheel(k, g, 0.095, 0.06, 0, 0.095, 0.49), wheel(k, g, 0.095, 0.06, 0, 0.095, -0.47)], grab: { l: [-0.235, 0.985, 0.31], r: [0.235, 0.985, 0.31], how: "fist" } };
  },
  /** Carrito del súper: cesta de alambre que se estrecha hacia abajo, asa, bandeja y ruedas con horquilla. Él, de pie dentro. */
  cart: (k, g) => {
    const y0 = 0.42, y1 = 0.93, w0 = 0.27, w1 = 0.34, z0 = 0.38, z1 = 0.47, wire = 0xb9c1cc, at = (u: number, side: number, y: number): [number, number, number] => { const q = (y - y0) / (y1 - y0), w = w0 + (w1 - w0) * q, z = z0 + (z1 - z0) * q; return side < 2 ? [(side ? 1 : -1) * w, y, u * z] : [u * w, y, (side === 2 ? 1 : -1) * z]; };
    [y0, y0 + 0.17, y0 + 0.34, y1].forEach((y, i) => k.mesh(tube([[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]].map(([x, z]) => { const q = (y - y0) / (y1 - y0); return [x * (w0 + (w1 - w0) * q), y, z * (z0 + (z1 - z0) * q)] as [number, number, number]; }), i === 3 ? 0.024 : 0.009, 60, 8, true), i === 3 ? CHROME : wire, 0, 0, 0, i === 3 ? 0.012 : 0.004, g).userData.thin = i < 3);
    for (let s = 0; s < 4; s++) for (let i = -3; i <= 3; i++) { const u = i / 3.4; k.mesh(tube([at(u, s, y0), at(u, s, (y0 + y1) / 2), at(u, s, y1)], 0.008, 4, 6), wire, 0, 0, 0, 0.003, g).userData.thin = true; }
    k.box(0.52, 0.025, 0.74, wire, 0, y0, 0, 0.01, g); k.box(0.24, 0.15, 0.02, RED, 0, 0.7, 0.45, 0.02, g); k.mesh(tube([[-0.33, 0.93, -0.45], [-0.31, 1.03, -0.56], [0, 1.05, -0.58], [0.31, 1.03, -0.56], [0.33, 0.93, -0.45]], 0.026, 30), RED, 0, 0, 0, 0.012, g);
    k.box(0.5, 0.03, 0.74, CHROME, 0, 0.17, 0, 0.012, g); const W = [[-0.24, 0.36], [0.24, 0.36], [-0.24, -0.36], [0.24, -0.36]].map(([x, z]) => { k.mesh(tube([[x, 0.42, z * 0.95], [x, 0.3, z], [x, 0.13, z]], 0.017, 8, 8), CHROME, 0, 0, 0, 0.008, g); return wheel(k, g, 0.075, 0.05, x, 0.075, z); });
    return { lift: 0.435, wheels: W, grab: { l: [-0.22, 0.945, 0.46], r: [0.22, 0.945, 0.46], how: "over", rim: { x: 0.335, z: 0.46 } } };
  },
  /** Coche de choque: goma gorda, carrocería redonda con su franja, faros, morro con número, asiento, volante y palo con chispa. */
  bumper: (k, g) => {
    const oval = (o: THREE.Mesh, sz = 1.18) => { o.scale.z *= sz; return o; }; oval(k.mesh(new THREE.TorusGeometry(0.62, 0.115, 16, 48), 0x26272e, 0, 0.2, 0, 0.02, g), 1).rotation.x = PI / 2; g.children[g.children.length - 1].scale.set(1, 1.18, 1.1);
    oval(k.mesh(lathe([[0.42, 0.12], [0.58, 0.16], [0.61, 0.3], [0.585, 0.44], [0.52, 0.56], [0.47, 0.6], [0.44, 0.585], [0.44, 0.4], [0.0, 0.4]], 48), RED, 0, 0, 0, 0.02, g)); oval(k.mesh(lathe([[0.613, 0.3], [0.618, 0.31], [0.61, 0.39], [0.598, 0.4]], 48), 0xffd23a, 0, 0, 0, 0.004, g));
    [-1, 1].forEach((s) => { const q = k.cyl(0.085, 0.095, 0.08, CHROME, s * 0.3, 0.42, 0.62, g, 22); q.rotation.set(PI / 2 - 0.1, 0, -s * 0.3); const l = k.mesh(new THREE.SphereGeometry(0.075, 18, 12), 0xfff4c2, s * 0.312, 0.424, 0.655, 0, g, 0.4); l.scale.z = 0.5; }); k.cyl(0.12, 0.12, 0.03, WHITE, 0, 0.36, 0.715, g, 26).rotation.x = PI / 2 - 0.05; k.box(0.045, 0.13, 0.02, INK, 0, 0.36, 0.736, 0.006, g);
    const seat = k.mesh(slab(softShape([[-0.32, 0, 0.05], [0.32, 0, 0.05], [0.29, 0.42, 0.14], [-0.29, 0.42, 0.14]]), 0.1, 0.03), 0x2f3540, 0, 0.52, -0.42, 0.016, g); seat.rotation.x = -0.16; k.mesh(tube([[0, 0.5, -0.56], [0, 1.2, -0.58], [0, 1.96, -0.55]], 0.019, 10), CHROME, 0, 0, 0, 0.01, g); const sp = k.mesh(new THREE.OctahedronGeometry(0.075), 0xffd23a, 0, 2.0, -0.55, 0.012, g, 0.7); sp.scale.y = 1.4;
    steer(k, g, 0.125, 0, 0.77, 0.38, -0.75); k.mesh(tube([[0, 0.74, 0.4], [0, 0.6, 0.5], [0, 0.5, 0.54]], 0.02, 8), CHROME, 0, 0, 0, 0.008, g); return { lift: 0.05, grab: { l: [-0.13, 0.785, 0.37], r: [0.13, 0.785, 0.37], how: "fist" } };
  },
  /** Coche de golf: morro redondo con cara de faros, parabrisas con marco, techo a rayas, asiento y bolsa de palos. */
  golf: (k, g) => {
    const W = 0.98, side = slab(softShape([[-1.02, 0.24, 0.08], [0.92, 0.24, 0.12], [1.03, 0.42, 0.12], [0.96, 0.78, 0.2], [0.62, 0.84, 0.08], [0.5, 0.46, 0.1], [-0.12, 0.44, 0.08], [-0.2, 0.72, 0.05], [-0.98, 0.74, 0.08]], [[0.62, 0.2, 0.26], [-0.62, 0.2, 0.26]]), W, 0.07); k.mesh(side, WHITE, 0, 0, 0, 0.022, g).rotation.y = -PI / 2;
    k.box(W + 0.02, 0.07, 1.9, 0x2a8a4a, 0, 0.33, -0.02, 0.03, g); [-1, 1].forEach((s) => { k.cyl(0.095, 0.1, 0.06, CHROME, s * 0.29, 0.58, 1.01, g, 22).rotation.x = PI / 2 - 0.16; const l = k.mesh(new THREE.SphereGeometry(0.078, 18, 12), 0xfff4c2, s * 0.29, 0.585, 1.035, 0, g, 0.35); l.scale.z = 0.5; }); k.box(0.26, 0.05, 0.04, 0x33363e, 0, 0.5, 1.03, 0.02, g); k.box(W + 0.06, 0.1, 0.1, 0x33363e, 0, 0.27, 1.0, 0.04, g);
    k.box(0.9, 0.13, 0.46, 0x2a8a4a, 0, 0.79, -0.46, 0.05, g); const b = k.box(0.9, 0.46, 0.12, 0x2a8a4a, 0, 1.04, -0.69, 0.06, g); b.rotation.x = -0.1; [-0.15, 0.15].forEach((x) => k.box(0.012, 0.4, 0.13, 0x1f6a38, x, 1.04, -0.688, 0.004, g).rotation.set(-0.1, 0, 0));
    const roofY = 2.02, post = (x: number, z: number, z1: number) => k.mesh(tube([[x, 0.74, z], [x * 0.98, 1.4, (z + z1) / 2], [x * 0.95, roofY, z1]], 0.022, 8, 8), 0x33363e, 0, 0, 0, 0.01, g); [-0.45, 0.45].forEach((x) => { post(x, 0.72, 0.56); post(x, -0.82, -0.78); });
    k.mesh(slab(softShape([[-0.94, 0, 0.05], [0.8, 0, 0.05], [0.76, 0.09, 0.07], [-0.9, 0.09, 0.07]]), 1.12, 0.04), WHITE, 0, roofY, 0, 0.02, g).rotation.y = -PI / 2; for (let i = 0; i < 4; i++) k.box(0.14, 0.012, 1.62, 0x2a8a4a, -0.42 + 0.28 * i, roofY + 0.093, -0.07, 0.004, g); for (let i = 0; i < 9; i++) k.box(0.115, 0.1, 0.018, i % 2 ? WHITE : 0x2a8a4a, -0.46 + 0.115 * i, roofY - 0.02, 0.8, 0.012, g);
    k.mesh(tube([[-0.44, 0.86, 0.7], [0, 0.87, 0.71], [0.44, 0.86, 0.7]], 0.016, 8, 8), 0x33363e, 0, 0, 0, 0.006, g); [[0.33, 0.045], [0.395, 0.02]].forEach(([x, w]) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.42), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false })); s.userData.noInk = true; s.position.set(x, 1.2, 0.665); s.rotation.z = -0.38; s.userData.brillo = true; g.add(s); });   // el cristal, solo sus dos reflejos: un velo gris le apagaba la cara
    steer(k, g, 0.14, 0, 1.06, 0.36, -0.9); k.mesh(tube([[0, 1.03, 0.38], [0, 0.85, 0.52], [0, 0.72, 0.6]], 0.02, 8), 0x33363e, 0, 0, 0, 0.008, g);
    { const c = k.group(0.27, 0.72, -0.96, g); c.rotation.x = -0.12; k.mesh(lathe([[0.001, 0], [0.12, 0], [0.13, 0.05], [0.14, 0.62], [0.155, 0.64], [0.15, 0.72], [0.12, 0.7]], 24), 0x9a5a2e, 0, 0, 0, 0.016, c); [[-0.05, 0], [0.06, 0.03], [0, -0.06]].forEach(([x, z], i) => { k.cyl(0.011, 0.011, 0.46, CHROME, x, 0.86 + 0.04 * i, z, c, 8); const h = k.box(0.11, 0.05, 0.05, i ? 0x3a3f4a : CHROME, x + 0.03, 1.09 + 0.04 * i, z, 0.02, c); h.rotation.z = 0.3; }); }
    return { lift: 0.24, wheels: [[-0.42, 0.62], [0.42, 0.62], [-0.42, -0.62], [0.42, -0.62]].map(([x, z]) => wheel(k, g, 0.21, 0.17, x, 0.21, z)), grab: { l: [-0.145, 1.075, 0.35], r: [0.145, 1.075, 0.35], how: "fist" } };
  },
  /** Camioneta: la misma de la calle (Cars.ts), vista por detrás, y él de pie en la caja. */
  truck: (k, g) => { const car = k.group(0, 0, -1.02, g); car.scale.setScalar(RIDE_K); car.rotation.y = PI / 2; const body = k.group(0, 0, 0, car), W = buildCar(k, car, body, 0xc0202a, "pickup"); return { lift: 0.86 * RIDE_K, climb: true, wheels: W, roll: -1 }; },
  /** Moto de agua: casco con quilla y proa levantada, capó, asiento largo, manillar con puños y chorro de agua detrás. */
  jetski: (k, g) => {
    const q = k.group(0, 0, 0, g); q.scale.setScalar(RIDE_K); const yel = 0xffc21a;
    k.mesh(slab(softShape([[-1.18, 0.2, 0.1], [-0.9, 0.05, 0.14], [0.9, 0.04, 0.3], [1.72, 0.62, 0.1], [1.45, 0.6, 0.2], [-1.16, 0.46, 0.08]]), 0.98, 0.2, 5), WHITE, 0, 0, 0, 0.024, q).rotation.y = -PI / 2;
    k.mesh(slab(softShape([[-1.12, 0.42, 0.05], [1.3, 0.5, 0.05], [1.62, 0.66, 0.04], [1.2, 0.64, 0.06], [-1.1, 0.57, 0.05]]), 0.78, 0.05, 4), yel, 0, 0, 0, 0.02, q).rotation.y = -PI / 2;   // cubierta
    k.mesh(slab(softShape([[0.2, 0.5, 0.05], [1.4, 0.56, 0.08], [1.52, 0.7, 0.1], [1.05, 0.98, 0.34], [0.62, 1.14, 0.12], [0.42, 1.06, 0.12], [0.24, 0.66, 0.16]]), 0.6, 0.13, 5), yel, 0, 0, 0, 0.022, q).rotation.y = -PI / 2;   // capó
    [-1, 1].forEach((s) => { const l = k.mesh(slab(softShape([[-1.05, 0.3, 0.03], [1.1, 0.34, 0.03], [1.5, 0.56, 0.03], [1.2, 0.5, 0.05], [-1.05, 0.38, 0.02]]), 0.03, 0.01), RED, s * 0.485, 0, 0, 0.008, q); l.rotation.y = -PI / 2; const e = k.mesh(new THREE.SphereGeometry(0.085, 16, 12), 0xfff4c2, s * 0.2, 0.86, 1.14, 0.01, q, 0.3); e.scale.set(1, 0.8, 0.6); });
    k.mesh(slab(softShape([[-1.02, 0.54, 0.05], [-0.28, 0.54, 0.08], [-0.34, 0.8, 0.1], [-0.86, 0.82, 0.1], [-1.02, 0.96, 0.06]]), 0.4, 0.08), 0x2b2f38, 0, 0, 0, 0.018, q).rotation.y = -PI / 2; const ws = k.mesh(slab(softShape([[-0.24, 0, 0.03], [0.24, 0, 0.03], [0.17, 0.27, 0.12], [-0.17, 0.27, 0.12]]), 0.03, 0.01), 0x7fd0ee, 0, 1.08, 0.66, 0.012, q); ws.rotation.x = -0.45;
    k.mesh(tube([[0, 1.02, 0.6], [0, 1.4, 0.5], [0, 1.66, 0.42]], 0.05, 12), 0x33363e, 0, 0, 0, 0.012, q); k.mesh(tube([[-0.4, 1.7, 0.3], [-0.16, 1.66, 0.42], [0.16, 1.66, 0.42], [0.4, 1.7, 0.3]], 0.032, 20), 0x33363e, 0, 0, 0, 0.012, q); [-1, 1].forEach((s) => { const p = k.cyl(0.052, 0.052, 0.2, RED, s * 0.35, 1.695, 0.325, q, 14); p.rotation.set(0, s * 0.45, PI / 2); });
    const jet = [...Array(9)].map((_, i) => { const m = puff(q, i, 0.1 + 0.035 * (i % 3), i % 2 ? 0xe9f7ff : 0xbfe6fb, 0.3); return m; });
    return { lift: 0.36, tick: (d) => jet.forEach((m, i) => { const u = (((d * 0.9 + i / 9) % 1) + 1) % 1; m.position.set(0.5 * Math.sin(i * 2.3) * (0.35 + u), 0.22 + 0.95 * u - 1.05 * u * u, -1.2 - 1.45 * u); m.scale.setScalar(Math.max(0.01, 1.25 - u)); }), grab: { l: [-0.35 * RIDE_K, 1.7 * RIDE_K, 0.33 * RIDE_K], r: [0.35 * RIDE_K, 1.7 * RIDE_K, 0.33 * RIDE_K], how: "fist" } };
  },
  /** Barra de bar: tablero con canto, frente de tablas con molduras y reposapiés de latón. */
  bar: (k, g) => {
    k.box(2.7, 0.09, 0.82, 0x7a4a26, 0, 1.035, 0, 0.035, g); k.box(2.62, 0.05, 0.74, 0x55301a, 0, 0.965, 0, 0.015, g); k.box(2.5, 0.94, 0.58, 0x4a2a18, 0, 0.47, -0.03, 0.02, g); for (let i = 0; i < 5; i++) { k.box(0.42, 0.62, 0.03, 0x643a20, -0.96 + 0.48 * i, 0.55, 0.27, 0.03, g); k.box(0.3, 0.48, 0.03, 0x55301a, -0.96 + 0.48 * i, 0.55, 0.285, 0.025, g); } k.box(2.52, 0.1, 0.62, 0x341c10, 0, 0.05, -0.02, 0.02, g);
    const r = k.cyl(0.026, 0.026, 2.5, 0xe0b040, 0, 0.2, 0.42, g, 12); r.rotation.z = PI / 2; [-1, 0, 1].forEach((x) => k.box(0.035, 0.05, 0.16, 0xc09030, x, 0.2, 0.34, 0.01, g)); return { lift: 1.08, climb: true };
  },
  /** Mesa de comedor: tablero gordo de cantos redondos, faldón y patas torneadas. */
  table: (k, g) => {
    k.box(1.5, 0.08, 0.96, 0x9a6234, 0, 0.72, 0, 0.035, g); k.box(1.3, 0.1, 0.78, 0x7a4a26, 0, 0.64, 0, 0.02, g); [[-0.62, -0.36], [0.62, -0.36], [-0.62, 0.36], [0.62, 0.36]].forEach(([x, z]) => k.mesh(lathe([[0.001, 0], [0.034, 0], [0.04, 0.05], [0.03, 0.12], [0.042, 0.3], [0.052, 0.46], [0.036, 0.52], [0.052, 0.56], [0.052, 0.66]], 18), 0x8a562c, x, 0, z, 0.014, g)); return { lift: 0.76, climb: true };
  },
};
/** Vehículo con el acabado de serie, o null si ese sigue con el de siempre (cubo, chimenea y bola de ropa). */
export const cartBody = (k: O, g: THREE.Object3D): Made => MAKE.cart(k, g);
export function celRide(k: O, kind: string): Ride | null {
  const make = MAKE[kind] ?? PUSH[kind]; if (!make) return null; const g = new THREE.Group(); g.visible = false; g.userData.air = true; (k.s as THREE.Scene).add(g); const m = make(k, g); castMaterials(g, new Set(m.soft ?? [])); g.userData.celSeen = true; const hull = new THREE.Box3().setFromObject(g);   // de proa a popa, sin el chorro (que todavía no ha salido)
  const R = kind === "truck" ? 0.4 * RIDE_K : kind === "golf" ? 0.21 : kind === "push_barrow" ? 0.17 : m.push ? 0.12 : 0.09;
  return { hull, lift: m.lift, climb: !!m.climb, push: m.push, reach: m.reach, g, hold: m.hold, grab: m.grab, update(on, X, Z, heading, dist, t = 0, moving = false) { g.visible = on; if (!on) return; g.position.set(X, 0, Z); g.rotation.y = heading; m.wheels?.forEach((w) => { if (m.roll) w.rotation.y = (m.roll * dist) / R; else w.rotation.x = dist / R; }); m.tick?.(dist, t, moving ? 1 : 0); } };
}
/** El cubo de basura y la chimenea, por el borde: los dedos por encima. */
export const RIM: Record<string, Grab> = { car: { l: [0.5, 0.86, -0.06], r: [0.5, 0.86, 0.2], how: "fist" }, trashcan: { l: [-0.34, 0.965, 0.46], r: [0.34, 0.965, 0.46], how: "over", rim: { x: 0.572, z: 0.572, round: true } }, chimney: { l: [-0.34, 1.105, 0.44], r: [0.34, 1.105, 0.44], how: "over", rim: { x: 0.44, z: 0.44 } } };
/** Con qué gestos suelta las dos manos y con cuáles una (la del gesto, la derecha). */
const FREE = new Set(["panic", "clap", "hug", "facepalm", "cover", "cross_arms", "plead", "shiver", "flex", "dance", "lie", "fall", "jump", "phone", "kiss", "stretch"]), ONE = new Set(["cheer", "point", "wave", "salute", "shrug", "thumbs_up", "punch", "throw", "eat", "drink", "give", "grab", "write", "talk", "look"]);
/** Quien empuja echa el cuerpo hacia delante y levanta la cara. */
function leanIn(root: THREE.Object3D) { const torso = (root.userData.arms as [Arm, Arm] | undefined)?.[0]?.sh?.parent, head = headOf(root); if (torso) torso.rotation.x += 0.13; if (head) head.rotation.x -= 0.1; }
/** Punto del borde que le queda delante a esa mano (26-12-2026, vídeo del carrito: se giraba hacia la cámara, las manos seguían en el borde de delante del carro y el brazo izquierdo le atravesaba la
 *  barriga). Desde él, un rayo hacia donde mira el cuerpo, abierto un poco a cada lado, hasta el borde: mirando de frente cae donde siempre y, al girarse, la mano va corriendo por el borde con él. */
export function rimPoint(g: THREE.Object3D, torso: THREE.Object3D, grab: Grab, s: number): THREE.Vector3 {
  const R = grab.rim!, y = grab.r[1], c = g.worldToLocal(torso.getWorldPosition(V(0, 0, 0))), f = g.worldToLocal(torso.localToWorld(V(0, 0, 1))).sub(c), open = Math.atan2(Math.abs(grab.r[0]), Math.abs(grab.r[2])), a = Math.atan2(f.x, f.z) + s * open, dx = Math.sin(a), dz = Math.cos(a), x0 = Math.max(-0.12, Math.min(0.12, c.x)), z0 = Math.max(-0.12, Math.min(0.12, c.z));
  if (R.round) { const b = x0 * dx + z0 * dz, q = -b + Math.sqrt(Math.max(0, b * b - (x0 * x0 + z0 * z0) + R.x * R.x)); return V(x0 + dx * q, y, z0 + dz * q); }
  const q = Math.min(Math.abs(dx) < 1e-4 ? 9 : ((dx > 0 ? R.x : -R.x) - x0) / dx, Math.abs(dz) < 1e-4 ? 9 : ((dz > 0 ? R.z : -R.z) - z0) / dz); return V(x0 + dx * q, y, z0 + dz * q);
}
/** Se agarra: las manos van al manillar, al volante o al borde, y se quedan ahí aunque el cuerpo se mueva. */
export function gripRide(root: THREE.Object3D, ride: { g: THREE.Object3D; hold?: THREE.Object3D; push?: boolean }, grab: Grab, pose: string, t: number, prop: "l" | "r" | undefined) {
  if (FREE.has(pose)) return; if (ride.push) leanIn(root); const arms = root.userData.arms as [Arm, Arm] | undefined, torso = arms?.[0]?.sh?.parent; if (!arms || !torso) return; root.updateMatrixWorld(true); ride.g.updateMatrixWorld(true);
  ([[0, "l", -1], [1, "r", 1]] as const).forEach(([i, sd, s]) => { if (prop === sd || (prop && ONE.has(pose)) || (ONE.has(pose) && sd === "r" && !prop)) return; const A = arms[i]; if (!A?.sh) return; A.sh.visible = true;
    const p = (ride.hold ?? ride.g).localToWorld(grab.rim ? rimPoint(ride.hold ?? ride.g, torso, grab, s) : V(...grab[sd])); p.y += 0.006 * noise(t * 2.1, 3 + i); const to = torso.worldToLocal(p.clone()); handTo(A, to, s, 1, V(0.95, -0.35, -0.35)); A.el.userData.held = true;   // agarrada: Clear.ts aparta el codo, no la mano
    const h = A.el.children.find((c) => HANDS.has(c)); if (h) pinHand(h, grab.how === "fist" ? { to: "fist", palm: [0, -1, 0] } : { to: "claw", palm: [0, -1, 0] }); });
}
