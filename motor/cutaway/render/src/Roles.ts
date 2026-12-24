/** VESTUARIO POR PAPEL (24-12-2026). Uniforme, traje, bata, delantal, tirantes, gorra de plato, gorro de Papá Noel… en un solo sitio y para
 *  los dos mundos: lo llevan igual la familia de Earl y la de mapaches de Rocco (antes el policía mapache era un gorro liso y su Papá Noel,
 *  una gorra roja). Todo va posado sobre el tronco (`Wear.ts`) o sobre la cabeza, a partir de sus medidas. */
import * as THREE from "three";
import { openCoat, patch, stick, strap, type Trunk } from "./Wear";
import { beardGeo, mustache, tuftGeo } from "./Hair";

type P = THREE.Object3D;
export type Tailor = {
  mesh(g: THREE.BufferGeometry, c: number, x: number, y: number, z: number, line?: number, p?: P, em?: number): THREE.Mesh;
  box(w: number, h: number, d: number, c: number, x: number, y: number, z: number, r?: number, p?: P): THREE.Mesh;
  group(x?: number, y?: number, z?: number, p?: P): THREE.Group;
};
const tone = (c: number, k: number) => { const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k))); return (f(c >> 16) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255); };
type Edge = [number, number, number];
/** Franja a un lado del centro: `s` = lado; `a`, `b` = distancias al centro. */
const side = (y: number, s: number, a: number, b: number): Edge => [y, Math.min(a * s, b * s), Math.max(a * s, b * s)];
/** Las medidas de abajo están tomadas en el tronco humano (0–0,72 m, 0,21 de radio); `K` las lleva al de cada cual. */
const fit = (T: Trunk) => { const y0 = Math.max(-0.066, T.y0); return { w: (T.sx * T.r(0.5)) / 0.24, y: (v: number) => y0 + ((v + 0.04) / 0.76) * (T.y1 - y0) }; };

export function collar(k: Tailor, torso: P, T: Trunk, color: number, lift = 0.022) {
  const F = fit(T); [-1, 1].forEach((s) => k.mesh(patch(T, (v) => side(F.y(0.55 + 0.085 * v), s, 0.008 + 0.035 * v, (0.07 + 0.05 * v) * F.w), lift, 6, 6), color, 0, 0, 0, 0.012, torso));
}
export function necktie(k: Tailor, torso: P, T: Trunk, color: number, lift = 0.022, low = 0.1) {
  const F = fit(T);
  k.mesh(patch(T, (v) => { const w = (v < 0.12 ? 0.012 + 0.032 * (v / 0.12) : 0.044 - 0.024 * (v - 0.12)) * F.w; return [F.y(low + (0.57 - low) * v), -w, w]; }, lift), color, 0, 0, 0, 0.014, torso);
  k.mesh(patch(T, (v) => [F.y(0.565 + 0.055 * v), -(0.026 + 0.014 * v) * F.w, (0.026 + 0.014 * v) * F.w], lift + 0.012, 6, 4), color, 0, 0, 0, 0.012, torso);   // el nudo
}
/** Capa abierta por delante: rebeca o americana (hasta la cadera) o bata (hasta medio muslo). */
export function jacket(k: Tailor, torso: P, T: Trunk, color: number, long = false) {
  const lo = T.r(0.06), L: Trunk = long ? { ...T, r: (y) => (y < 0.06 ? Math.max(T.y0 < -0.1 ? T.r(y) + 0.006 : 0, lo * (1 + 0.75 * (0.06 - y))) : T.r(y)) } : T;
  return k.mesh(openCoat(L, long ? -0.24 : Math.max(-0.035, T.y0 + 0.005), T.y1 - 0.02, (u) => 0.13 + 0.62 * Math.pow(u, 3.2) + 0.2 * Math.pow(1 - u, 3), 0.024), color, 0, 0, 0, 0.026, torso);
}
/** Camisa de policía: cuello, corbata oscura, bolsillo con solapa y placa. */
export function copShirt(k: Tailor, torso: P, T: Trunk, color: number, gold: THREE.Material) {
  const F = fit(T); necktie(k, torso, T, 0x10141f, 0.012, 0.14); collar(k, torso, T, tone(color, 1.18));
  k.mesh(patch(T, (v) => side(F.y(0.33 + 0.1 * v), 1, 0.07 * F.w, 0.165 * F.w), 0.007), tone(color, 1.1), 0, 0, 0, 0.006, torso);
  k.mesh(patch(T, (v) => side(F.y(0.41 + 0.035 * v), 1, 0.064 * F.w, 0.171 * F.w), 0.013, 8, 4), tone(color, 1.18), 0, 0, 0, 0.006, torso);
  const b = k.mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.022, 6).rotateX(Math.PI / 2), 0xf2c84a, 0, 0, 0, 0.012, torso); b.material = gold; stick(b, T, -0.11 * F.w, F.y(0.44), 0.012);
}
export function apron(k: Tailor, torso: P, T: Trunk, color: number) {
  const F = fit(T), low = T.y0 < -0.1 ? -0.24 : F.y(-0.03);   // con falda, el delantal la tapa por delante
  k.mesh(patch(T, (v) => { const w = (v < 0.62 ? 0.17 : 0.17 - 0.2 * (v - 0.62)) * F.w; return [low + (F.y(0.52) - low) * v, -w, w]; }, 0.014, 14, 22), color, 0, 0, 0, 0.014, torso);
  k.mesh(patch(T, (v) => [F.y(0.09 + 0.1 * v), -0.085 * F.w, 0.085 * F.w], 0.024, 8, 5), tone(color, 0.8), 0, 0, 0, 0.008, torso);
  [-1, 1].forEach((s) => k.mesh(strap(T, 0.095 * s * F.w, 0.1 * s * F.w, 0.024, F.y(0.5), F.y(0.69), 0.01), tone(color, 0.8), 0, 0, 0, 0.006, torso));
}
export function nameTag(k: Tailor, torso: P, T: Trunk, lift = 0.02) { const F = fit(T); return stick(k.box(0.11, 0.05, 0.012, 0xf4f4f2, 0, 0, 0, 0.005, torso), T, -0.085 * F.w, F.y(0.43), lift); }
/** Tirantes con pinza: suben por delante, pasan el hombro y bajan por la espalda. */
export function braces(k: Tailor, torso: P, T: Trunk, color: number) {
  const F = fit(T); [-1, 1].forEach((s) => { k.mesh(strap(T, 0.1 * s * F.w, 0.115 * s * F.w, 0.042, F.y(0), F.y(0.69)), color, 0, 0, 0, 0.012, torso); stick(k.box(0.05, 0.04, 0.012, 0xf2c84a, 0, 0, 0, 0.004, torso), T, 0.1 * s * F.w, F.y(0.045), 0.014); });
}
export function shirtPocket(k: Tailor, torso: P, T: Trunk, color: number) { const F = fit(T); return k.mesh(patch(T, (v) => side(F.y(0.42 + 0.1 * v), 1, (v < 0.2 ? 0.145 : 0.135) * F.w, (v < 0.2 ? 0.205 : 0.215) * F.w), 0.008), color, 0, 0, 0, 0.008, torso); }
/** Sudadera: bolsillo canguro y cordones blancos. */
export function hoodieBits(k: Tailor, torso: P, T: Trunk, color: number, cords = true) {
  const F = fit(T);
  k.mesh(patch(T, (v) => { const w = (v < 0.55 ? 0.125 : 0.125 - 0.1 * (v - 0.55)) * F.w; return [F.y(0.07 + 0.15 * v), -w, w]; }, 0.012, 12), color, 0, 0, 0, 0.012, torso);
  if (cords) [-1, 1].forEach((s) => k.mesh(patch(T, (v) => side(F.y(0.44 + 0.15 * v), s, 0.037, 0.053), 0.012, 2), 0xf4f4f2, 0, 0, 0, 0, torso));
}
export function pearls(k: Tailor, torso: P, T: Trunk) {
  const F = fit(T); for (let i = 0; i < 11; i++) { const a = (i / 10 - 0.5) * 2; stick(k.mesh(new THREE.SphereGeometry(0.019, 12, 9), 0xf6f2e8, 0, 0, 0, 0.004, torso), T, 0.13 * F.w * a, F.y(0.545 + 0.08 * a * a), 0.012); }
}
export function stethoscope(k: Tailor, torso: P, T: Trunk) {
  const F = fit(T); [-1, 1].forEach((s) => k.mesh(patch(T, (v) => { const x = 0.035 + 0.075 * Math.sqrt(v); return side(F.y(0.44 + 0.2 * v), s, (x - 0.007) * F.w, (x + 0.007) * F.w); }, 0.036, 2), 0x22242c, 0, 0, 0, 0.004, torso));
  k.mesh(patch(T, (v) => [F.y(0.36 + 0.085 * v), -0.008, 0.008], 0.034, 2, 8), 0x22242c, 0, 0, 0, 0.004, torso);
  const d = k.mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.018, 18).rotateX(Math.PI / 2), 0xc4c8d0, 0, 0, 0, 0.006, torso); stick(d, T, 0, F.y(0.35), 0.036);
}
/** Traje de Papá Noel: franja blanca por delante y bajo de algodón. */
export function santaTrim(k: Tailor, torso: P, T: Trunk) {
  const F = fit(T); k.mesh(patch(T, (v) => [F.y(-0.03 + 0.66 * v), -0.05 * F.w, 0.05 * F.w], 0.03, 6, 20), 0xf6f6f2, 0, 0, 0, 0.016, torso);
  const r = T.r(0.02), hem = k.mesh(new THREE.TorusGeometry(1, 0.26, 10, 32), 0xf6f6f2, 0, F.y(0.01), 0, 0.01, torso); hem.rotation.x = Math.PI / 2; hem.scale.set(T.sx * r + 0.012, T.sz * r + 0.012, 0.2);
}

/** Gorra de plato: cinta, plato que se abre hacia arriba, cordón dorado, visera de charol y placa. `r` = radio de la cabeza a la altura `y`. */
export function policeCap(k: Tailor, head: P, y: number, r: number, color: number, gold: THREE.Material, visor: (p: P) => void) {
  const g = k.group(0, y, -0.01, head), q = r / 0.292; g.rotation.x = -0.1;
  k.mesh(new THREE.LatheGeometry([[0.2, -0.02], [0.292, -0.02], [0.297, 0.07], [0.322, 0.105], [0.362, 0.145], [0.368, 0.168], [0.35, 0.192], [0.21, 0.214], [0, 0.22]].map(([x, h]) => new THREE.Vector2(x * q, h)), 36), color, 0, 0, 0, 0.026, g);
  k.mesh(new THREE.TorusGeometry(0.298 * q, 0.014, 8, 36), 0xf2c84a, 0, 0.012, 0, 0, g).rotation.x = Math.PI / 2;
  visor(g);
  const b = k.mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.018, 6).rotateX(Math.PI / 2), 0xf2c84a, 0, 0.075, 0.318 * q, 0.008, g); b.material = gold; b.rotation.x = -0.25;
  return g;
}
/** Gorro de Papá Noel: ribete de algodón, capucha que se dobla hacia un lado y la borla en la misma punta. */
export function santaHat(k: Tailor, head: P, y: number, r: number) {
  const W = 0xf6f6f2, brim = k.mesh(new THREE.TorusGeometry(r, 0.065, 12, 32), W, 0, y, -0.01, 0.01, head); brim.rotation.x = Math.PI / 2 - 0.08;
  const cone = k.mesh(tuftGeo(0.52, r * 1.01, 0.85), 0xd6262e, 0, y + 0.08, -0.02, 0.028, head); cone.rotation.set(-0.1, 0, -0.08);
  k.mesh(new THREE.SphereGeometry(0.085, 20, 14), W, 0.52 * 0.85, 0.52, 0, 0.035, cone);
}
/** Barba y bigote blancos. `R` = radios de la calavera; `cy` = su centro. */
export function santaBeard(k: Tailor, head: P, R: [number, number, number], cy: number, my: number, mz: number, len = 1.75) {
  k.mesh(beardGeo(len, 9, 0.2).clone().scale(...R), 0xf6f6f2, 0, cy, 0, 0.026, head); mustache(k, head, 0xf6f6f2, 0.17, 0, my, mz);
}
/** Lazo: dos vueltas gordas y su nudo. */
export function ribbon(k: Tailor, head: P, color: number, x: number, y: number, z: number, s = 1) {
  const g = k.group(x, y, z, head); g.scale.setScalar(s);
  [-1, 1].forEach((sd) => { const l = k.mesh(new THREE.SphereGeometry(1, 18, 12), color, 0.062 * sd, 0, 0, 0.18, g); const p = l.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) * sd; p.setXYZ(i, p.getX(i), p.getY(i) * (0.62 + 0.42 * u), p.getZ(i) * (0.75 + 0.2 * u)); } l.geometry.computeVertexNormals(); l.scale.set(0.062, 0.062, 0.035); });
  k.mesh(new THREE.SphereGeometry(0.024, 14, 10), tone(color, 0.82), 0, 0, 0.012, 0.012, g); return g;
}
/** Asalto: casco con su banda, gafas subidas y barbuquejo, y chaleco con bolsillos. `word` = calcomanía de la espalda y el pecho. */
export function swatGear(k: Tailor, head: P, torso: P, T: Trunk, R: [number, number, number], cy: number, word?: (w: number, h: number) => THREE.Object3D) {
  const F = fit(T), BLK = 0x1b1d24, VEST = 0x2c313c;
  k.mesh(openCoat(T, F.y(0.1), F.y(0.655), () => 0.02, 0.034, 32, 14), VEST, 0, 0, 0, 0.022, torso);
  [-1, 1].forEach((s) => k.mesh(patch(T, (v) => side(F.y(0.13 + 0.12 * v), s, 0.03 * F.w, 0.13 * F.w), 0.062, 6, 5), 0x3a4150, 0, 0, 0, 0.01, torso));
  if (word) { const w = word(0.21 * F.w, 0.075); torso.add(w); stick(w, T, 0, F.y(0.42), 0.046); }
  const h = k.mesh(new THREE.SphereGeometry(1, 30, 16, 0, Math.PI * 2, 0, Math.PI * 0.54), BLK, 0, cy + R[1] * 0.42, -0.012, 0.09, head); h.scale.set(R[0] * 1.2, R[1] * 0.95, R[2] * 1.24);
  const rim = k.mesh(new THREE.TorusGeometry(1, 0.055, 8, 40), 0x2c313c, 0, cy + R[1] * 0.39, -0.012, 0.03, head); rim.rotation.x = Math.PI / 2; rim.scale.set(R[0] * 1.2, R[2] * 1.24, 0.3);
  // gafas de asalto subidas en el casco
  const lens = k.mesh(new THREE.SphereGeometry(1, 24, 14), 0x6fb7d8, 0, cy + R[1] * 0.86, R[2] * 1.05, 0.1, head); lens.scale.set(R[0] * 0.62, R[1] * 0.2, R[2] * 0.2); lens.rotation.x = -0.45;
  const strapG = k.mesh(new THREE.TorusGeometry(1, 0.05, 6, 40), 0x3a4150, 0, cy + R[1] * 0.82, -0.012, 0, head); strapG.rotation.x = Math.PI / 2 + 0.12; strapG.scale.set(R[0] * 1.1, R[2] * 1.16, 0.7);
}
/** Camiseta de rayas: tres bandas que abrazan el tronco. */
export function stripes(k: Tailor, torso: P, T: Trunk, color: number) {
  const F = fit(T); [0.16, 0.28, 0.4].forEach((v) => { const h = 0.024, q = (y: number, o: number) => new THREE.Vector2(T.r(y) + o, y), y = F.y(v);
    const g = new THREE.LatheGeometry([q(y - h, -0.012), q(y - h, 0.005), q(y, 0.006), q(y + h, 0.005), q(y + h, -0.012)], 40); g.scale(T.sx, 1, T.sz); k.mesh(g, color, 0, 0, 0, 0, torso); });
}
