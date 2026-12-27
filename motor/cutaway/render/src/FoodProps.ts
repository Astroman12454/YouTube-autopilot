/** COMIDA Y BEBIDA DE LA MANO (25-12-2026, Luis: «cómo coge las cosas, cómo interactúa, cómo se los come, todo»; repaso de episodios: «SIX THOUSAND COOKIES» y Santa mordía
 *  una hamburguesa, porque quien come sin decir qué, come hamburguesa, y no había más que doce cosas que comer). Lo que se come o se bebe es lo que dice la frase
 *  (`propFromText`), y aquí están las que faltaban, dibujadas para reconocerse a la distancia del plano: silueta clara, dos o tres colores y un detalle.
 *  `g` es el grupo del objeto: +y arriba, +z hacia la cámara, la mano en el origen. Medidas en metros antes del ×1,7 de los objetos de mano. */
import * as THREE from "three";
import { slab, softShape } from "./Cars";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
type P3 = [number, number, number];
const PI = Math.PI;
export const cut = (k: O, g: O, pts: [number, number, number?][], depth: number, c: number, x = 0, y = 0, z = 0, line = 0.011) => k.mesh(slab(softShape(pts), depth, Math.min(0.008, depth * 0.45)), c, x, y, z, line, g) as THREE.Mesh;
export const turn = (k: O, g: O, pts: [number, number][], c: number, x = 0, y = 0, z = 0, line = 0.01, seg = 26) => k.mesh(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(Math.max(0.0005, r), h)), seg), c, x, y, z, line, g) as THREE.Mesh;
export const pill = (k: O, g: O, r: number, len: number, c: number, x: number, y: number, z: number, line = 0) => k.mesh(new THREE.CapsuleGeometry(r, len, 6, 14), c, x, y, z, line, g) as THREE.Mesh;
export const tube = (k: O, g: O, pts: P3[], r: number, c: number, line = 0, seg = 30) => k.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 9), c, 0, 0, 0, line, g) as THREE.Mesh;
/** Detalle pintado encima (fideos de azúcar, hierbas, brillos): color sin línea de tinta; con ella, a esa distancia, eran rayitas negras. */
const PAINT = new Map<number, THREE.Material>();
export const painted = <M extends THREE.Mesh>(m: M): M => { const c = (m.material as THREE.MeshToonMaterial).color.getHex(); let q = PAINT.get(c); if (!q) { q = (m.material as THREE.Material).clone(); q.defines = { ...(q.defines ?? {}), CEL_PAINT: "", CEL_CAST: "" }; PAINT.set(c, q); } m.material = q; m.castShadow = false; return m; };
export const disc = (k: O, g: O, r: number, h: number, c: number, x: number, y: number, z: number) => { const m = k.cyl(r, r, h, c, x, y, z, g, 18); m.rotation.x = PI / 2; return m as THREE.Mesh; };

/** Porción de pizza: la punta que se dobla, el borde gordo por donde se coge, pepperoni, albahaca y dos hilos de queso. */
export function pizzaSlice(k: O, g0: O) {
  const g = k.group(0, 0.01, 0.01, g0); g.rotation.set(-0.12, 0, 0.1);
  cut(k, g, [[0, -0.128, 0.008], [0.092, 0.05, 0.012], [-0.092, 0.05, 0.012]], 0.02, 0xffc93c); cut(k, g, [[0, -0.108, 0.006], [0.07, 0.044, 0.01], [-0.07, 0.044, 0.01]], 0.006, 0xffe07a, 0, 0, 0.0125, 0);
  const b = pill(k, g, 0.0245, 0.165, 0xd58a42, 0, 0.066, 0.002, 0.011); b.rotation.z = PI / 2; [-0.05, 0.012, 0.062].forEach((x, i) => pill(k, g, 0.006, 0.02, 0xb46a2a, x, 0.074 - 0.006 * i, 0.022).rotation.set(0, 0, 1.3));
  [[-0.036, 0.022, 0.021], [0.036, 0.006, 0.019], [-0.004, -0.044, 0.018], [0.012, 0.036, 0.012]].forEach(([x, y, r]) => { disc(k, g, r, 0.008, 0xd23a2c, x, y, 0.0165); painted(disc(k, g, r * 0.5, 0.0085, 0xe8604c, x - r * 0.15, y + r * 0.15, 0.017)); });
  [[-0.02, -0.014, 0.6], [0.03, -0.024, -0.5]].forEach(([x, y, r]) => { const l = painted(k.ball(0.011, 0x3f9a3a, x, y, 0.018, g)); l.scale.set(1.5, 0.8, 0.35); l.rotation.z = r; }); [[-0.03, -0.06], [0.036, -0.044]].forEach(([x, y]) => pill(k, g, 0.006, 0.03, 0xffc93c, x, y, 0));
}
/** Dónut: masa, glaseado rosa con su borde ondulado y fideos de colores. */
export function donut(k: O, g0: O) {
  const g = k.group(0, 0.01, 0.015, g0); g.rotation.set(-0.12, 0.2, 0); k.mesh(new THREE.TorusGeometry(0.056, 0.036, 16, 34), 0xdb9a52, 0, 0, 0, 0.012, g);
  const gl = new THREE.TorusGeometry(0.056, 0.0365, 14, 60), p = gl.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, x), r = Math.hypot(x, y), w = 0.0045 * Math.sin(a * 7) + 0.003 * Math.sin(a * 11 + 1); if (z < 0.002) p.setZ(i, 0.002); else if (r > 0.056) { p.setX(i, x * (1 + w)); p.setY(i, y * (1 + w)); } } gl.computeVertexNormals();
  k.mesh(gl, 0xff79b4, 0, 0, 0.0055, 0.006, g); const C = [0xffffff, 0xffe04a, 0x57c4ff, 0x7be36a, 0xff5a4a, 0x8a5cf0];
  for (let i = 0; i < 15; i++) { const a = i * 2.4, r = 0.044 + 0.024 * ((i * 0.41) % 1); painted(pill(k, g, 0.0046, 0.013, C[i % 6], Math.cos(a) * r, Math.sin(a) * r, 0.0425)).rotation.z = i * 1.3; }
}
/** Helado: cucurucho de rejilla, dos bolas, el churrete que se derrite y la guinda. */
export function iceCream(k: O, g0: O) {
  const g = k.group(0, 0.03, 0.01, g0); turn(k, g, [[0, -0.17], [0.008, -0.168], [0.047, -0.03], [0.05, -0.02], [0, -0.02]], 0xe2a552);
  for (let i = 0; i < 5; i++) { const y = -0.135 + i * 0.026, w = 0.014 + i * 0.0075; [-1, 1].forEach((s) => { const l = painted(k.box(w * 2, 0.0042, 0.004, 0xb87830, 0, y, w * 0.92 + 0.003, 0.001, g)); l.rotation.z = s * 0.5; }); }
  k.ball(0.058, 0xff8fbe, 0, 0.014, 0, g); [[-0.04, -0.02, 0.028], [0.005, -0.03, 0.048], [0.042, -0.018, 0.026]].forEach(([x, y, z], i) => pill(k, g, 0.012 - 0.002 * (i % 2), 0.018, 0xff8fbe, x, y, z, 0.005)); k.ball(0.049, 0xfff3d6, 0, 0.085, 0, g);
  k.ball(0.0175, 0xe0262e, 0.006, 0.142, 0.004, g); tube(k, g, [[0.006, 0.156, 0.004], [0.012, 0.176, 0.004], [0.028, 0.19, 0.004]], 0.0028, 0x5a8a2a, 0, 10); [0xffe04a, 0x57c4ff, 0xff5a4a, 0x7be36a, 0x8a5cf0].forEach((c, i) => { painted(pill(k, g, 0.004, 0.01, c, -0.026 + i * 0.0135, 0.1 - 0.014 * (i % 2), 0.0455)).rotation.z = i * 1.2; });
}
/** Sándwich cortado en triángulo: se ven las capas (pan, lechuga, tomate, queso, jamón, pan). */
export function sandwich(k: O, g0: O) {
  const g = k.group(0, 0.005, 0.01, g0); g.rotation.set(0.1, -0.22, 0.08); const bread = (y: number) => { k.box(0.2, 0.03, 0.12, 0xf3d6a2, 0, y, 0, 0.01, g); k.box(0.204, 0.012, 0.124, 0xb97a3a, 0, y + (y > 0 ? 0.014 : -0.014), 0, 0.005, g); };
  bread(-0.052); bread(0.052); k.box(0.198, 0.014, 0.122, 0xff9ea8, 0, -0.029, 0.002, 0.005, g); k.box(0.206, 0.009, 0.128, 0xffc93c, 0, -0.017, 0.002, 0.003, g); [-0.06, 0.02, 0.075].forEach((x, i) => cut(k, g, [[-0.014, 0, 0.002], [0.014, 0, 0.002], [0, -0.022 - 0.004 * i, 0.003]], 0.006, 0xffc93c, x, -0.02, 0.066, 0.004));
  k.box(0.19, 0.015, 0.12, 0xdc3a30, 0, -0.002, 0.001, 0.005, g); for (let i = 0; i < 11; i++) k.ball(0.0145, i % 2 ? 0x74cf4e : 0x55b03a, -0.1 + i * 0.02, 0.019 + 0.004 * Math.sin(i * 2.1), 0.056, g).scale.set(1.15, 0.8, 1); k.box(0.19, 0.012, 0.11, 0x55b03a, 0, 0.02, 0, 0.004, g);
  k.cyl(0.0032, 0.0032, 0.11, 0xe6c58e, -0.03, 0.1, 0, g, 6); k.ball(0.0125, 0x7d9a2e, -0.03, 0.148, 0, g);   // palillo con su aceituna
}
/** Magdalena de fiesta: cápsula de rayas, remolino de crema y guinda. */
export function cupcake(k: O, g0: O) {
  const g = k.group(0, -0.005, 0.01, g0); turn(k, g, [[0, -0.075], [0.046, -0.075], [0.066, 0.0], [0, 0.0]], 0x4aa8e8); for (let i = 0; i < 9; i++) { const a = -1.1 + i * 0.275, b = painted(k.box(0.0085, 0.074, 0.004, 0xffffff, Math.sin(a) * 0.0565, -0.037, Math.cos(a) * 0.0565, 0.001, g)); b.rotation.set(-0.26 * Math.cos(a), a, 0.26 * Math.sin(a)); }
  [[0.07, 0.022, 0.012], [0.055, 0.021, 0.044], [0.037, 0.018, 0.073], [0.019, 0.014, 0.096]].forEach(([r, t, y], i) => { const m = k.mesh(new THREE.TorusGeometry(Math.max(0.004, r - t), t, 12, 28), i % 2 ? 0xffd0e4 : 0xffe6f0, 0, y, 0, 0.007, g); m.rotation.x = PI / 2 + 0.06; k.ball(Math.max(0.01, r - t * 0.8), 0xffe6f0, 0, y, 0, g).scale.y = 0.45; });
  k.ball(0.0185, 0xe0262e, 0, 0.121, 0, g); tube(k, g, [[0, 0.135, 0], [0.006, 0.152, 0], [0.02, 0.163, 0]], 0.0028, 0x5a8a2a, 0, 8); [0x57c4ff, 0xffe04a, 0x7be36a, 0x8a5cf0].forEach((c, i) => { painted(pill(k, g, 0.0042, 0.01, c, -0.03 + i * 0.02, 0.036 + 0.02 * (i % 2), 0.0565 - 0.008 * (i % 2))).rotation.z = i; });
}
/** Manzana: brillo, rabito y hoja. */
export function apple(k: O, g0: O) {
  const g = k.group(0, 0.0, 0.01, g0); turn(k, g, [[0, -0.062], [0.022, -0.068], [0.05, -0.05], [0.068, -0.01], [0.066, 0.03], [0.045, 0.056], [0.02, 0.055], [0, 0.043]], 0xe2322c, 0, 0, 0, 0.012, 30);
  tube(k, g, [[0, 0.04, 0], [0.004, 0.07, 0], [0.016, 0.092, 0]], 0.0055, 0x6a4222, 0, 8); const l = k.ball(0.022, 0x5fb83a, 0.036, 0.083, 0, g); l.scale.set(1.35, 0.6, 0.4); l.rotation.z = 0.5; const h = painted(k.ball(0.013, 0xffffff, -0.032, 0.026, 0.053, g)); h.scale.set(0.7, 1.5, 0.5); h.rotation.z = -0.4;
}
/** Chuletón pinchado en el tenedor, con su hueso en T y las marcas de la parrilla. */
export function steak(k: O, g0: O) {
  const g = k.group(0, 0.03, 0.01, g0); g.rotation.z = -0.1; k.cyl(0.0085, 0.0085, 0.13, 0xcfd5dd, 0, -0.12, 0.012, g, 10); k.box(0.052, 0.018, 0.012, 0xcfd5dd, 0, -0.062, 0.014, 0.004, g); [-0.019, 0, 0.019].forEach((x) => k.box(0.0075, 0.05, 0.009, 0xcfd5dd, x, -0.032, 0.0165, 0.002, g));
  const S: [number, number, number][] = [[-0.09, -0.03, 0.03], [0.0, -0.075, 0.03], [0.095, -0.045, 0.035], [0.105, 0.045, 0.035], [0.03, 0.08, 0.03], [-0.08, 0.065, 0.035]]; cut(k, g, S, 0.026, 0xf6e2c6, 0, 0.02, 0, 0.012); cut(k, g, S.map(([x, y, r]) => [x * 0.86, y * 0.84, r * 0.86]), 0.03, 0xa3472a, 0, 0.02, 0.002, 0.004);
  k.box(0.012, 0.115, 0.034, 0xfbf3e2, 0.014, 0.022, 0.003, 0.005, g); k.box(0.075, 0.014, 0.034, 0xfbf3e2, 0.014, 0.076, 0.003, 0.005, g).rotation.z = -0.1; [-0.055, -0.026, 0.05, 0.078].forEach((x, i) => { const m = painted(k.box(0.0085, 0.07 - 0.012 * (i % 2), 0.004, 0x5a2012, x, 0.02, 0.0185, 0.001, g)); m.rotation.z = 0.5; });
}
/** Nacho: el triángulo de maíz con su queso fundido, un aro de jalapeño y motas tostadas. */
export function nacho(k: O, g0: O) {
  const g = k.group(0, 0.02, 0.01, g0); g.rotation.set(-0.1, 0, 0.12); cut(k, g, [[-0.1, -0.075, 0.018], [0.1, -0.075, 0.018], [0.0, 0.1, 0.018]], 0.02, 0xf2b84a); cut(k, g, [[-0.062, -0.012, 0.01], [-0.02, -0.03, 0.012], [0.004, -0.062, 0.01], [0.03, -0.024, 0.012], [0.062, -0.018, 0.01], [0.03, 0.05, 0.012], [0.0, 0.098, 0.012], [-0.032, 0.046, 0.012]], 0.012, 0xffd23a, 0, 0, 0.012, 0.007);
  const j = k.mesh(new THREE.TorusGeometry(0.018, 0.0075, 8, 20), 0x57b23a, 0.012, 0.012, 0.022, 0.004, g); void j; [[-0.066, -0.05], [0.05, -0.054], [-0.03, -0.058], [0.074, -0.062]].forEach(([x, y]) => { painted(k.ball(0.0055, 0xb4702a, x, y, 0.0115, g)); });
}
/** Bastón de caramelo: rayas rojas y blancas de verdad, tramo a tramo. */
export function candyCane(k: O, g0: O) {
  const g = k.group(-0.012, 0.03, 0.01, g0), C = new THREE.CatmullRomCurve3(([[0, -0.16, 0], [0, -0.05, 0], [0, 0.07, 0], [0.012, 0.115, 0], [0.045, 0.135, 0], [0.078, 0.115, 0], [0.086, 0.078, 0]] as P3[]).map((p) => new THREE.Vector3(...p))), n = 13;
  for (let i = 0; i < n; i++) { const q = [0, 0.5, 1].map((v) => C.getPointAt(Math.min(1, (i + v) / n))); k.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q), 5, 0.0195, 12), i % 2 ? 0xffffff : 0xe0262e, 0, 0, 0, 0.009, g); } [0, 1].forEach((u) => { const p = C.getPointAt(u); k.ball(0.0193, u ? 0xe0262e : 0xe0262e, p.x, p.y, p.z, g); });
}
/** Lata de refresco con su ola blanca y la pajita de rayas. */
export function soda(k: O, g0: O) {
  const g = k.group(0, 0.005, 0, g0); turn(k, g, [[0, -0.082], [0.04, -0.082], [0.048, -0.07], [0.048, 0.062], [0.04, 0.076], [0, 0.076]], 0xe0302e); turn(k, g, [[0, 0.074], [0.041, 0.074], [0.043, 0.082], [0.036, 0.082], [0.034, 0.078], [0, 0.078]], 0xd9dee6, 0, 0, 0, 0.006); turn(k, g, [[0.0484, -0.066], [0.041, -0.083], [0.0, -0.083]], 0xd9dee6, 0, 0, 0, 0);
  const w = new THREE.CylinderGeometry(0.0486, 0.0486, 0.036, 30, 3, true, -1.35, 2.7), p = w.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)); p.setY(i, p.getY(i) * (1 - 0.25 * Math.abs(a)) + 0.018 * Math.sin(a * 2.2)); } painted(k.mesh(w, 0xffffff, 0, -0.004, 0, 0, g));
  [0, 1, 2, 3, 4].forEach((i) => k.cyl(0.0062, 0.0062, 0.02, i % 2 ? 0xe0302e : 0xffffff, 0.013 + 0.004 * i, 0.088 + 0.0195 * i, 0, g, 8).rotation.z = -0.2);
}
/** Vaso de leche, copa de vino y jarra de cerveza: el cristal es un borde claro; lo de dentro, color entero (transparente se perdía contra la camisa). */
export function milk(k: O, g0: O) { const g = k.group(0, 0, 0, g0); turn(k, g, [[0, -0.08], [0.04, -0.08], [0.042, -0.072], [0.05, 0.05], [0, 0.05]], 0xffffff); turn(k, g, [[0.05, 0.048], [0.0535, 0.05], [0.055, 0.082], [0.05, 0.082], [0.0485, 0.05]], 0xbfe4f7, 0, 0, 0, 0.007); painted(k.box(0.0085, 0.075, 0.004, 0xd6ecf8, -0.028, -0.01, 0.0385, 0.002, g)).rotation.z = 0.07; }
export function wine(k: O, g0: O) { const g = k.group(0, 0.03, 0, g0); turn(k, g, [[0, -0.135], [0.042, -0.135], [0.04, -0.128], [0.008, -0.12], [0.0065, -0.045], [0, -0.045]], 0xd5e8f3); turn(k, g, [[0, -0.046], [0.03, -0.036], [0.05, -0.008], [0.054, 0.02], [0, 0.02]], 0x9a1638); turn(k, g, [[0.054, 0.018], [0.0575, 0.02], [0.05, 0.072], [0.045, 0.072], [0.052, 0.02]], 0xd5e8f3, 0, 0, 0, 0.007); painted(k.ball(0.0075, 0xffffff, -0.026, 0.0, 0.045, g)).scale.y = 1.9; }
export function beerMug(k: O, g0: O) {
  const g = k.group(-0.008, 0.0, 0, g0); turn(k, g, [[0, -0.085], [0.058, -0.085], [0.062, -0.075], [0.062, 0.045], [0, 0.045]], 0xf5a81c, 0, 0, 0, 0.012); turn(k, g, [[0.0625, -0.086], [0.064, -0.075], [0.064, -0.062], [0, -0.062]], 0xffd977, 0, 0, 0, 0); [-0.6, 0, 0.6].forEach((a) => { painted(k.box(0.013, 0.082, 0.006, 0xffc94e, Math.sin(a) * 0.0615, -0.012, Math.cos(a) * 0.0615, 0.004, g)).rotation.y = a; });
  const h = k.mesh(new THREE.TorusGeometry(0.036, 0.0095, 10, 22, PI * 1.1), 0xdfeef6, 0.062, -0.015, 0, 0.009, g); h.rotation.z = -PI * 0.55; [[0, 0.062, 0.036], [-0.034, 0.055, 0.028], [0.036, 0.055, 0.027], [0.012, 0.058, 0.04], [-0.02, 0.05, 0.044], [0.03, 0.046, 0.04]].forEach(([x, y, z], i) => k.ball(0.029 - 0.002 * (i % 3), 0xfffaf0, x, y, z * (i ? 1 : 0), g)); k.ball(0.014, 0xfffaf0, -0.042, 0.022, 0.044, g).scale.y = 1.6;
}

/** Galleta con pepitas: borde irregular, grietas y chocolate de distintos tamaños. */
export function cookieBig(k: O, g0: O) {
  const g = k.group(0, 0, 0, g0), P: [number, number, number][] = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * PI * 2, r = 0.08 + 0.004 * Math.sin(i * 2.7); return [Math.cos(a) * r, Math.sin(a) * r, 0.012]; }); cut(k, g, P, 0.026, 0xd69a52, 0, 0, 0, 0.012);
  [[-0.036, 0.026, 0.0135], [0.032, 0.036, 0.0115], [0.004, -0.002, 0.0145], [-0.03, -0.034, 0.0105], [0.04, -0.022, 0.0125], [0.006, -0.054, 0.009], [-0.002, 0.056, 0.009], [-0.058, -0.004, 0.008]].forEach(([x, y, r]) => { const c = k.ball(r, 0x4a2814, x, y, 0.012, g); c.scale.z = 0.6; }); [[-0.012, 0.03, 0.5], [0.024, 0.008, -0.7], [-0.044, -0.018, 1.2], [0.022, -0.04, 0.3]].forEach(([x, y, r]) => { const l = painted(k.box(0.017, 0.0032, 0.003, 0xb07a34, x, y, 0.0135, 0.001, g)); l.rotation.z = r; });
}

// ------------------------------------------------------------------ qué lleva, según lo que dice la frase
type Rule = [RegExp, string];
const EAT: Rule[] = [[/\bfruit ?cakes?\b/, "fruitcake"], [/\bcookies?\b/, "cookie"], [/\bpizzas?\b/, "pizza_slice"], [/\b(?:do(?:ugh)?nuts?)\b/, "donut"], [/\bhot ?dogs?\b|\bcorn ?dogs?\b/, "hotdog"], [/\b(?:tacos?|burritos?)\b/, "taco"], [/\bfries\b/, "fries"], [/\bnachos?\b|\btortilla chips?\b|\bsalsa\b|\bguac(?:amole)?\b/, "nacho"], [/\bpop ?corn\b/, "popcorn"], [/\bice ?creams?\b|\bsundaes?\b/, "ice_cream"],
  [/\bcandy canes?\b|\bcandy\b(?! bar)/, "candy_cane"], [/\bmeat ?balls?\b/, "meatball"], [/\bcup ?cakes?\b|\bmuffins?\b|\bfrosting\b|\bbrownies?\b/, "cupcake"], [/\b(?:turkey|drumsticks?|chicken|wings?|ham|ribs?|leftovers)\b/, "drumstick"], [/\b(?:steaks?|brisket|beef|meat|bbq|barbecue)\b/, "steak"], [/\b(?:sandwich(?:es)?|sub|bagels?|toast|blt|lunch)\b/, "sandwich"], [/\b(?:apples?|fruit)\b/, "apple"], [/\b(?:cheese|ham)?burgers?\b/, "burger"],
  // con cuchara, tenedor o palillos, y lo que faltaba (FoodPlates.ts, 25-12-2026)
  [/\bcereals?\b|\boatmeal\b|\bgranola\b/, "cereal"], [/\bsoups?\b|\bchili\b|\bstews?\b|\bbroth\b|\bchowder\b|\bgumbo\b/, "soup"], [/\bspaghetti\b|\bpasta\b|\blasagna\b|\bravioli\b|\bmac (?:and|&|n) cheese\b/, "spaghetti"], [/\bnoodles?\b|\bramen\b|\blo mein\b|\bchinese food\b|\btake ?out\b/, "noodles"], [/\bsalads?\b|\bkale\b|\blettuce\b|\bvegetables?\b|\bveggies\b|\bbroccoli\b|\bdiet\b|\bhealthy\b/, "salad"], [/\bmashed potatoes\b|\bpotato(?:es)?\b(?! chip)|\bstuffing\b|\bgravy\b|\bgrits\b|\bcasserole\b/, "mash"],
  [/\bdog food\b|\bkibble\b|\bpet food\b/, "kibble"], [/\bcat food\b|\btuna\b|\bsardines?\b/, "tuna"], [/\bpan ?cakes?\b|\bwaffles?\b|\bsyrup\b|\bflap ?jacks?\b/, "pancakes"], [/\beggs?\b|\bbacon\b|\bomelets?\b|\bbreakfast\b|\bbrunch\b/, "eggs"], [/\bhash ?browns?\b|\btater tots?\b/, "hash_browns"], [/(?<!fruit|cup|pan|fruit |pan |cup )\b(?:cheese)?cakes?\b/, "cake_slice"], [/\bpies?\b/, "pie_slice"], [/\bsushi\b/, "sushi"], [/\bbeans?\b/, "beans"], [/\byogh?urt\b|\bpudding\b|\bjell-?o\b|\bbaby food\b|\bapple ?sauce\b/, "pudding"], [/(?<!tortilla )\bchips?\b|\bdoritos?\b/, "chips"],
  [/\bcorn\b(?! ?dog)/, "corn"], [/\bwatermelons?\b/, "watermelon"], [/\bpretzels?\b/, "pretzel"], [/(?<!and |& |n )\bcheese\b(?! ?cake| ?burger)/, "cheese"], [/\bchocolates?\b|\bcandy bars?\b/, "chocolate"], [/\blobsters?\b|\bcrabs?\b|\bseafood\b|\bshrimps?\b/, "lobster"], [/\bremotes?(?: controls?)?\b/, "tv_remote"], [/\bmicrophones?\b|\bmic\b/, "mic"], [/\bcandles?\b/, "candle"], [/\bpopsicles?\b/, "popsicle"]];
const DRINK: Rule[] = [[/\b(?:coffee|latte|espresso|cappuccino|decaf|caffeine|pumpkin spice)\b/, "coffee"], [/\b(?:cocoa|hot chocolate|eggnog|tea)\b/, "mug"], [/\bbeers?\b|\bkeg\b/, "beer_mug"], [/\b(?:soda|cola|coke|pop|root beer)\b/, "soda"], [/\bmilk\b/, "milk"], [/\bwine\b/, "wine"], [/\bchampagne\b|\btoast\b/, "champagne"], [/\bglass(?:es)? of water\b|\bwater glass\b|\btap water\b/, "glass_water"], [/\bwater\b/, "water"], [/\bsmoothies?\b|\bmilk ?shakes?\b|\bshakes?\b|\bslush(?:y|ies|ie|ees?)\b|\bfrapp\w*\b|\bboba\b/, "smoothie"], [/\bjuice\b|\blemonade\b/, "juice"], [/\benergy drinks?\b/, "energy"], [/\b(?:margaritas?|cocktails?|martinis?|mimosas?|daiquiris?)\b/, "cocktail"], [/\bbaby bottles?\b|\bformula\b/, "baby_bottle"]];
const GIVE: Rule[] = [[/\bsweaters?\b/, "sweater"], [/\b(?:jackets?|coats?|hoodies?|sweatshirts?)\b/, "jacket"], [/\bcoupons?\b/, "coupon"], [/\bnewspapers?\b/, "newspaper"], [/\bballoons?\b/, "balloon"], [/\bpillows?\b/, "pillow"], [/\b(?:pills?|medicine|aspirins?|vitamins?)\b/, "pill_bottle"], [/\bpiggy ?banks?\b/, "piggy_bank"], [/\b(?:house ?)?plants?\b/, "plant_pot"], [/\bgold ?fish\b/, "fishbowl"], [/\blottery\b|\bscratch(?:-| )?offs?\b/, "scratch_ticket"], [/\blight ?bulbs?\b/, "lightbulb"], [/\b(?:credit|gift|membership|business|costco)? ?cards?\b/, "card"], [/\b(?:gifts?|presents?)\b/, "gift"], [/\brings?\b|\bpropos/, "ring"], [/\bcookies\b/, "cookies"], [/\bpurse\b|\bhandbag\b/, "purse"], [/\bwallets?\b/, "wallet"], [/\bcandles?\b/, "candle"], [/\bphones?\b/, "smartphone"], [/\bpies?\b/, "pie"], [/\btoasters?\b/, "toaster"], [/\bdiplomas?\b/, "diploma"], [/\btroph(?:y|ies)\b/, "trophy"], [/\bbooks?\b/, "book"], [/\bletters?\b|\bmail\b|\benvelopes?\b/, "letter"], [/\breceipts?\b|\binvoices?\b|(?<!dollar )\bbill\b/, "receipt"], [/\bnotes?\b/, "note"], [/\b(?:parking|speeding) tickets?\b|\bcitations?\b/, "ticket"], [/\bpackages?\b|\bparcels?\b/, "parcel"], [/\b(?:flowers|bouquets?|roses)\b/, "bouquet"],
  [/\bkeys\b/, "car_keys"], [/\bteddy\b|\bstuffed animals?\b/, "teddy"], [/\btissues?\b/, "tissues"], [/\blaptops?\b|\bcomputers?\b/, "laptop"], [/\bumbrellas?\b/, "umbrella"], [/\btoilet paper\b/, "toilet_paper"], [/\bflashlights?\b/, "flashlight"], [/\bcash\b|\$|\bmoney\b|\bdollars?\b|\bbucks?\b|\btips?\b|\bpay/, "cash"]];
const THROW: Rule[] = [[/\bsnow ?balls?\b/, "snowball"], [/\bpillows?\b/, "pillow"], [/\bbowling ?balls?\b/, "bowling_ball"], [/\balarm clocks?\b/, "alarm_clock"], [/\bfoot ?balls?\b|\btouchdowns?\b/, "football"], [/\bphones?\b/, "smartphone"], [/\b(?:money|cash)\b/, "cash"], [/\btrash\b|\bgarbage\b/, "trash_bag"], [/\bpizzas?\b/, "pizza_slice"], [/\bdonuts?\b/, "donut"], [/\bbooks?\b/, "book"], [/\bmeat ?balls?\b/, "meatball"], [/\bfruit ?cakes?\b/, "fruitcake"], [/\bremotes?\b/, "tv_remote"], [/\btoilet paper\b|\btp\b/, "toilet_paper"], [/\bletters?\b|\bmail\b/, "letter"], [/\bteddy\b/, "teddy"], [/\b(?:game )?controllers?\b/, "controller"], [/\bpackages?\b/, "parcel"]];
const BY_POSE: Record<string, Rule[]> = { eat: EAT, drink: DRINK, give: [...GIVE, ...EAT, ...DRINK], throw: THROW, grab: [...GIVE, ...THROW, ...EAT, ...DRINK] };
/** Lo que lleva quien come, bebe, da o lanza sin que el guion diga qué: lo que nombra la frase (lo último que nombra: el remate va al final); nada nombrado, lo de siempre. */
export function propFromText(pose: string, text: string): string | undefined {
  const L = BY_POSE[pose]; if (!L) return undefined; const s = text.toLowerCase(); let best: string | undefined, at = -1;
  for (const [re, p] of L) for (const m of s.matchAll(new RegExp(re.source, "g"))) if (m[0] && m.index! > at) { at = m.index!; best = p; }
  return best;
}
/** «HE SHARES IT», «YOU GIVE IT BACK»: quien da algo que la frase llama «it» da lo que llevaba (repartía billetes en vez de su ponche). */
const PRONOUN = /\b(?:it|this|that|them|these|half|one|yours|mine|back)\b/i;
export function carried(pose: string, text: string, held: string | undefined): string | undefined { return propFromText(pose, text) ?? (pose === "give" && held && PRONOUN.test(text) ? held : undefined); }
/** «GRANDMA TAKES ONE BITE» en el vídeo del pavo y mordía una hamburguesa (25-12-2026): si la frase no nombra qué come o bebe, es lo último que se ha nombrado en el vídeo; si no, lo primero que se va a nombrar. */
const NOT_FOOD = new Set(["tv_remote", "mic", "candle"]);
export function foodInMind(pose: string, says: string[], k: number): string | undefined {
  if (pose !== "eat" && pose !== "drink") return undefined; const at = (i: number) => { const f = propFromText(pose, says[i]); return f && !NOT_FOOD.has(f) ? f : undefined; };
  for (let i = k; i >= 0; i--) { const f = at(i); if (f) return f; } for (let i = k + 1; i < says.length; i++) { const f = at(i); if (f) return f; } return undefined;
}
