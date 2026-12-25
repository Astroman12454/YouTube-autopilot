/** OBJETOS DE MANO REHECHOS (24-12-2026, repaso entero del motor, hoja con los 55). Los que no se leían en el móvil: el regalo llevaba dos
 *  asas por lazo, el dedo de espuma eran tres cajas, el perrito unas capas rectas, el taco media rueda lisa, la cinta americana una bola gris
 *  y el escáner un grumo amarillo. Mismo sitio en la mano y mismo tamaño; `g` es el grupo del objeto, +y hacia arriba y +z hacia la cámara
 *  (el perrito y el taco se construyen de canto: `UP_BASE` los gira). */
import * as THREE from "three";
import { slab, softShape } from "./Cars";
import { bow } from "./Pieces3";
import { cloudShape } from "./FxShapes";
import { has } from "./upgrades";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
type Rnd = [number, number, number?];
const PI = Math.PI;
const cut = (k: O, g: O, pts: Rnd[], depth: number, c: number, x = 0, y = 0, z = 0, bevel = 0.008, line = 0.012) => k.mesh(slab(softShape(pts), depth, Math.min(bevel, depth * 0.45)), c, x, y, z, line, g) as THREE.Mesh;
const turn = (k: O, g: O, pts: [number, number][], c: number, x = 0, y = 0, z = 0, seg = 24, line = 0.01) => k.mesh(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(Math.max(0.0005, r), h)), seg), c, x, y, z, line, g) as THREE.Mesh;
const pill = (k: O, g: O, r: number, len: number, c: number, x: number, y: number, z: number, line = 0.01) => k.mesh(new THREE.CapsuleGeometry(r, len, 6, 14), c, x, y, z, line, g) as THREE.Mesh;
const tube = (k: O, g: O, pts: [number, number, number][], r: number, c: number, seg = 40) => k.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 7), c, 0, 0, 0, 0, g) as THREE.Mesh;
/** Dibujo pintado en una lámina (el «#1» del dedo, el logo del vaso). */
const ART = new Map<string, THREE.Material>();
function art(key: string, draw: (c: CanvasRenderingContext2D) => void): THREE.Material {
  const old = ART.get(key); if (old) return old; const cv = document.createElement("canvas"); cv.width = cv.height = 256; draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.4, toneMapped: false }); ART.set(key, m); return m;
}
const sticker = (g: O, m: THREE.Material, w: number, h: number, x: number, y: number, z: number) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(x, y, z); g.add(q); return q; };

/** Hamburguesa: pan con sésamo, lechuga rizada, tomate, queso que cuelga por las esquinas y carne. */
export function burger(k: O, g: O) {
  turn(k, g, [[0, -0.062], [0.07, -0.062], [0.086, -0.05], [0.088, -0.032], [0, -0.032]], 0xd89a4a);
  turn(k, g, [[0, -0.032], [0.086, -0.032], [0.094, -0.022], [0.094, -0.01], [0.086, 0], [0, 0]], 0x6a3a1a);
  const ch = k.box(0.142, 0.007, 0.142, 0xffc83a, 0, 0.004, 0, 0.002, g); ch.rotation.y = PI / 4; [0, 1, 2, 3].forEach((i) => { const a = (i * PI) / 2, t = k.mesh(new THREE.ConeGeometry(0.02, 0.022, 3), 0xffc83a, Math.sin(a) * 0.09, -0.006, Math.cos(a) * 0.09, 0, g); t.rotation.x = PI; });
  k.cyl(0.082, 0.082, 0.012, 0xd8362e, 0, 0.013, 0, g, 20); for (let i = 0; i < 15; i++) { const a = (i / 15) * PI * 2; k.ball(0.017, i % 2 ? 0x6fcb4a : 0x57b23a, Math.sin(a) * 0.085, 0.024 + 0.004 * Math.sin(i * 2.4), Math.cos(a) * 0.085, g).scale.set(1.25, 0.5, 1.25); }
  turn(k, g, [[0, 0.029], [0.084, 0.029], [0.09, 0.04], [0.082, 0.062], [0.06, 0.086], [0.03, 0.1], [0, 0.104]], 0xd89a4a);   // de abajo arriba: al revés, la pieza sale del revés (negra)
  for (let i = 0; i < 13; i++) { const r = i ? 0.028 + 0.036 * ((i * 0.37) % 1) : 0, a = i * 2.4, y = 0.104 - 3.6 * r * r - 0.0; const s = k.ball(0.0062, 0xfff1cf, Math.sin(a) * r, y - 0.001, Math.cos(a) * r, g); s.scale.set(0.8, 0.7, 1.35); s.rotation.y = a; }
}
/** Perrito (de canto: a lo largo de y; +x será arriba): dos mitades de pan, salchicha más larga y mostaza en zigzag. */
export function hotdog(k: O, g: O) {
  [-1, 1].forEach((s) => { const b = pill(k, g, 0.034, 0.15, s > 0 ? 0xe6ad66 : 0xd89a52, -0.014, 0, s * 0.024); b.scale.set(1.05, 1, 0.82); });
  pill(k, g, 0.0245, 0.2, 0xb8442a, 0.018, 0, 0.002); tube(k, g, Array.from({ length: 15 }, (_, i) => [0.0365 + 0.002 * (i % 2), -0.1 + i * 0.0143, 0.012 + (i % 2 ? 0.013 : -0.011)] as [number, number, number]), 0.0055, 0xffd02a, 60);
}
/** Taco (de canto: la cara mira a x): tortilla doblada y el relleno asomando por arriba. */
export function taco(k: O, g: O, bite = false) {   // `bite`: con un mordisco arriba a la derecha (tres dentelladas)
  const gone = (a: number) => bite && a > PI * 0.17 && a < PI * 0.48, pol = (a: number, r: number, q: number) => [r * Math.cos(a * PI), r * Math.sin(a * PI), q] as Rnd, arc = Array.from({ length: 11 }, (_, i) => PI * (0.06 + 0.088 * i));
  const geo = slab(softShape([[0.1, 0, 0.012], ...arc.filter((a) => a <= PI * 0.17).map((a) => pol(a / PI, 0.1, 0.01)), ...(bite ? [[0.185, 0.1, 0.002], [0.2, 0.074, 0.008], [0.255, 0.068, 0.008], [0.27, 0.08, 0.001], [0.29, 0.058, 0.008], [0.36, 0.058, 0.008], [0.375, 0.08, 0.001], [0.395, 0.068, 0.008], [0.45, 0.074, 0.008], [0.465, 0.1, 0.002]].map(([a, r, q]) => pol(a, r, q)) : arc.filter((a) => a > PI * 0.17 && a < PI * 0.48).map((a) => pol(a / PI, 0.1, 0.01))), ...arc.filter((a) => a >= PI * 0.48).map((a) => pol(a / PI, 0.1, 0.01)), [-0.1, 0, 0.012]]), 0.012, 0.004);
  [-1, 1].forEach((s) => { const p = k.group(s * 0.012, -0.045, 0, g); p.rotation.y = PI / 2; const q = k.mesh(geo, s < 0 ? 0xf6c765 : 0xe0a94a, 0, 0, 0, 0.01, p); q.rotation.x = s * 0.16; });
  for (let i = 0; i < 11; i++) { const a = PI * (0.08 + 0.84 * (i / 10)); if (!gone(PI - a)) k.ball(0.021, i % 2 ? 0x6fcb4a : 0x4fa83a, 0, -0.045 + Math.sin(a) * 0.094, Math.cos(a) * 0.094, g).scale.set(1.3, 0.8, 1.1); }
  for (let i = 0; i < 5; i++) { const a = PI * (0.17 + 0.165 * i); if (!gone(PI - a)) k.box(0.022, 0.02, 0.022, 0xe0382e, -0.012 + 0.02 * (i % 2), -0.045 + Math.sin(a) * 0.108, Math.cos(a) * 0.108, 0.005, g).rotation.set(a, 0.5, 0.3); }
  for (let i = 0; i < 6; i++) { const a = PI * (0.12 + 0.15 * i); if (gone(PI - a)) continue; const c = k.box(0.008, 0.034, 0.008, 0xffc83a, 0.012 - 0.022 * (i % 2), -0.045 + Math.sin(a) * 0.106, Math.cos(a) * 0.106, 0.002, g); c.rotation.x = -a + 0.9 * (i % 2 ? 1 : -1); }
}
/** Dedo de espuma: una mano de verdad con el índice arriba, el pulgar y los otros tres doblados, y su «#1». */
export function foamFinger(k: O, g0: O) {
  const g = k.group(0, 0.02, 0.12, g0);   // por delante del puño: es un guante, la mano va dentro
  const c = 0x2f6fe0, d = 0x2358bb; cut(k, g, [[-0.095, -0.17, 0.03], [0.1, -0.17, 0.03], [0.13, -0.03, 0.03], [0.128, 0.075, 0.035], [0.035, 0.085, 0.012], [0.032, 0.33, 0.034], [-0.052, 0.33, 0.034], [-0.054, 0.045, 0.02], [-0.135, 0.12, 0.028], [-0.178, 0.07, 0.03], [-0.12, -0.035, 0.03]], 0.085, c, 0, 0, 0, 0.022, 0.014);
  [0.062, 0.094].forEach((x) => k.box(0.005, 0.07, 0.006, d, x, 0.036, 0.043, 0.001, g)); k.box(0.085, 0.005, 0.006, d, 0.078, -0.002, 0.043, 0.001, g);   // los dedos doblados
  sticker(g, art("uno", (x) => { x.clearRect(0, 0, 256, 256); x.fillStyle = "#ffffff"; x.font = "900 170px Montserrat, Arial"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("#1", 128, 136); }), 0.17, 0.17, 0, -0.088, 0.045);
}
/** Balón de fútbol americano: cuero, dos franjas blancas y la costura con sus puntadas. */
export function football(k: O, g: O) {
  const b = turn(k, g, Array.from({ length: 17 }, (_, i) => { const u = -1 + i / 8; return [0.066 * Math.pow(Math.max(0, 1 - u * u), 0.62), 0.112 * u] as [number, number]; }), 0x8a4720); void b;
  const R = (y: number) => 0.066 * Math.pow(1 - (y / 0.112) ** 2, 0.62) + 0.0014; [-0.067, 0.067].forEach((y) => turn(k, g, [y - 0.007, y, y + 0.007].map((v) => [R(v), v] as [number, number]), 0xffffff, 0, 0, 0, 24, 0));
  k.box(0.007, 0.082, 0.006, 0xffffff, 0, 0, 0.0655, 0.002, g); for (let i = -2; i <= 2; i++) k.box(0.03, 0.006, 0.006, 0xffffff, 0, i * 0.0175, 0.0665 - 0.0012 * i * i, 0.002, g);
}
/** Rollo de cinta americana: aro gris con su cartón y una tira despegada. */
export function ductTape(k: O, g: O) {
  const q = k.group(0, -0.045, 0.02, g); q.rotation.x = PI / 2; q.scale.setScalar(1.45); turn(k, q, [[0.052, -0.03], [0.09, -0.03], [0.094, -0.024], [0.094, 0.024], [0.09, 0.03], [0.052, 0.03]], 0xb4bac4, 0, 0, 0, 30); turn(k, q, [[0.052, 0.03], [0.045, 0.031], [0.045, -0.031], [0.052, -0.03]], 0xc99a5e, 0, 0, 0, 24, 0);
  { const m = k.mesh(new THREE.TorusGeometry(0.073, 0.0022, 5, 30), 0x98a0ac, 0, 0.031, 0, 0, q).rotateX(PI / 2); m.userData.noInk = true; }   // la vuelta de la cinta, sin tinta: eran dos y se leía una espiral negra (25-12-2026)
  const s = k.box(0.006, 0.1, 0.05, 0xc6ccd5, 0.094, -0.09, 0.02, 0.002, g); s.rotation.z = 0.12;
}
/** Escáner de caja: pistola amarilla y negra con su gatillo y la ventanita roja encendida. */
export function scanner(k: O, g: O) {
  const side = (pts: Rnd[], w: number, c: number, b = 0.01) => { const m = cut(k, g, pts, w, c, 0, 0, 0, b); m.rotation.y = -PI / 2; return m; };   // perfil: x = hacia delante, y = arriba
  side([[-0.03, -0.1, 0.012], [0.018, -0.1, 0.012], [0.03, 0.05, 0.01], [-0.022, 0.05, 0.01]], 0.044, 0x26262c); side([[-0.055, 0.045, 0.02], [0.075, 0.04, 0.012], [0.088, 0.115, 0.014], [-0.03, 0.12, 0.03]], 0.078, 0xffc62a, 0.014); side([[0.062, 0.036, 0.008], [0.1, 0.034, 0.008], [0.112, 0.12, 0.008], [0.072, 0.122, 0.008]], 0.088, 0x26262c);
  k.box(0.014, 0.034, 0.012, 0xe0382e, 0, 0.022, 0.036, 0.004, g); const w = k.box(0.066, 0.05, 0.006, 0xff2a2a, 0, 0.078, 0.107, 0.004, g) as THREE.Mesh; w.rotation.x = -0.13; w.material = new THREE.MeshBasicMaterial({ color: 0xff3030 });
}
/** Regalo de la abuela: caja con tapa, cinta por las cuatro caras y un lazo grande. */
export function gift(k: O, g0: O) {
  const g = k.group(0, -0.13, 0.02, g0);   // más bajo y más pequeño (24-12-2026, vídeo de Papá Noel: el lazo le tapaba la boca a quien lo llevaba)
  const c = 0xd6262e, d = 0xb51d26, y = 0xffcf3a; k.box(0.48, 0.32, 0.4, c, 0, -0.045, 0, 0.02, g); k.box(0.53, 0.1, 0.45, d, 0, 0.15, 0, 0.018, g);
  k.box(0.085, 0.322, 0.41, y, 0, -0.045, 0, 0.006, g); k.box(0.49, 0.322, 0.085, y, 0, -0.045, 0, 0.006, g); k.box(0.09, 0.104, 0.462, y, 0, 0.151, 0, 0.006, g); k.box(0.542, 0.104, 0.09, y, 0, 0.151, 0, 0.006, g);
  [[-0.15, -0.1], [0.15, -0.02], [-0.14, 0.04], [0.16, -0.13]].forEach(([x, yy]) => k.ball(0.02, 0xffffff, x, yy, 0.196, g).scale.set(1, 1, 0.4));   // papel con lunares
  bow(k, g, 0, 0.2, 0.06, 0.5, y);
}
/** Café para llevar: vaso blanco, faja de cartón con su grano y tapa. */
export function coffee(k: O, g: O) {
  turn(k, g, [[0, -0.078], [0.034, -0.078], [0.036, -0.07], [0.0465, 0.062], [0, 0.062]], 0xfbfaf6, 0, 0, 0, 22); turn(k, g, [[0.0385, -0.036], [0.0405, -0.036], [0.0462, 0.03], [0.044, 0.03]], 0xb98552, 0, 0, 0, 22);
  turn(k, g, [[0, 0.06], [0.05, 0.06], [0.05, 0.072], [0.041, 0.074], [0.038, 0.084], [0.034, 0.09], [0, 0.09]], 0x5a3a26, 0, 0, 0, 22);
  sticker(g, art("grano", (x) => { x.clearRect(0, 0, 256, 256); x.fillStyle = "#4a2e1e"; x.save?.(); x.translate?.(128, 128); x.rotate?.(0.5); x.beginPath(); x.ellipse(0, 0, 66, 96, 0, 0, PI * 2); x.fill(); x.strokeStyle = "#e8c79a"; x.lineWidth = 16; x.beginPath(); x.moveTo(8, -92); x.bezierCurveTo(-46, -30, 46, 30, -8, 92); x.stroke(); x.restore?.(); }), 0.034, 0.034, 0, -0.003, 0.0455);
}
/** Vela en tarro SIN ENCENDER (25-12-2026, «You Unwrapped Your Own Gift»: era un cilindro diminuto con llama, y la gracia es que nadie la ha
 *  encendido nunca): tarro ancho de cristal con cera rosa, etiqueta con una flor, tapa de corcho no, mecha negra y su cinta con etiqueta. */
export function candle(k: O, g0: O) {
  const g = k.group(0, 0.01, 0.02, g0); g.scale.setScalar(1.28);
  turn(k, g, [[0, -0.075], [0.082, -0.075], [0.09, -0.064], [0.09, 0.05], [0.082, 0.062], [0, 0.062]], 0xe86aa6, 0, 0, 0, 30); turn(k, g, [[0.084, 0.05], [0.096, 0.052], [0.096, 0.084], [0.084, 0.086]], 0xd9f1fa, 0, 0, 0, 30); turn(k, g, [[0, 0.06], [0.083, 0.062], [0.08, 0.068], [0, 0.066]], 0xffa9cf, 0, 0, 0, 26, 0);
  k.cyl(0.007, 0.007, 0.045, 0x26262c, 0.004, 0.088, 0, g, 8).rotation.z = 0.2;
  k.box(0.11, 0.078, 0.012, 0xfff6e4, 0, -0.008, 0.088, 0.008, g); sticker(g, art("flor", (x) => { x.clearRect(0, 0, 256, 256); x.fillStyle = "#ffffff"; x.strokeStyle = "#d6469a"; x.lineWidth = 12; for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2 - PI / 2; x.beginPath(); x.arc(128 + Math.cos(a) * 58, 128 + Math.sin(a) * 58, 42, 0, PI * 2); x.fillStyle = "#ff9ccb"; x.fill(); x.stroke(); } x.beginPath(); x.arc(128, 128, 34, 0, PI * 2); x.fillStyle = "#ffd23a"; x.fill(); }), 0.062, 0.062, 0, -0.008, 0.0965);
  // el culo, con la lista de nombres que ya la tuvieron (se ve al darle la vuelta)
  const bt = new THREE.Mesh(new THREE.CircleGeometry(0.078, 28), new THREE.MeshLambertMaterial({ color: 0xfff6e4 })); bt.rotation.x = PI / 2; bt.position.y = -0.0765; g.add(bt); ["#2a4ad6", "#1d1d22", "#1d6a3a", "#8a2ad6"].forEach((c, i) => { const l = new THREE.Mesh(new THREE.PlaneGeometry([0.075, 0.1, 0.085, 0.095][i], 0.013), new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); l.rotation.x = PI / 2; l.position.set(0, -0.0775, -0.042 + 0.027 * i); g.add(l); const r = new THREE.Mesh(new THREE.PlaneGeometry(0.115, 0.004), new THREE.MeshBasicMaterial({ color: 0xd6262e, toneMapped: false })); r.rotation.x = PI / 2; r.rotation.z = 0.06 * (i % 2 ? 1 : -1); r.position.set(0, -0.0785, -0.042 + 0.027 * i); g.add(r); });
  const t = k.group(0.092, 0.06, 0.03, g); t.rotation.z = -0.35; k.box(0.05, 0.072, 0.007, 0xf2c84a, 0.024, -0.036, 0.01, 0.006, t);   // la etiqueta «PARA…», que nadie quitó
}
/** Cerilla larga encendida. */
export function match(k: O, g: O) {
  const q = k.group(0, 0.1, 0, g); k.box(0.02, 0.3, 0.02, 0xe8c890, 0, 0, 0, 0.004, q); k.ball(0.022, 0x3a1a14, 0, 0.155, 0, q);
  const f = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.032, 0.03], [0.036, 0.062], [0.018, 0.12], [0, 0.165]].map(([r, h]) => new THREE.Vector2(Math.max(0.0005, r), h)), 16), new THREE.MeshBasicMaterial({ color: 0xffa62a, toneMapped: false })); f.position.y = 0.15; q.add(f);
  const i = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff2b0, toneMapped: false })); i.position.set(0, 0.185, 0.022); i.scale.y = 1.6; q.add(i);
}
/** Martillo: mango de madera y cabeza de acero con su uña; sigue a la mano. */
export function hammer(k: O, g: O) {
  const q = k.group(0, -0.02, 0.02, g); q.rotation.x = -0.5; k.cyl(0.02, 0.024, 0.36, 0xc8884a, 0, 0, 0.15, q, 12).rotation.x = PI / 2; k.cyl(0.027, 0.027, 0.12, 0xd6262e, 0, 0, 0.02, q, 12).rotation.x = PI / 2;
  k.box(0.07, 0.1, 0.075, 0x8f959f, 0, 0, 0.33, 0.012, q); const h = k.cyl(0.046, 0.05, 0.075, 0x8f959f, 0, -0.08, 0.33, q, 16); void h; const c = k.box(0.05, 0.11, 0.035, 0x8f959f, 0, 0.09, 0.315, 0.012, q); c.rotation.x = -0.5;
}
/** Salero: tarro de cristal con tapa de agujeros y una S grande. */
export function salt(k: O, g: O) {
  turn(k, g, [[0, -0.09], [0.058, -0.09], [0.064, -0.08], [0.05, 0.05], [0, 0.05]], 0xf4fbff, 0, 0, 0, 22); turn(k, g, [[0, 0.045], [0.056, 0.045], [0.058, 0.07], [0.044, 0.1], [0, 0.112]], 0xb8bec8, 0, 0, 0, 22); [[0, 0], [0.02, 0.012], [-0.02, 0.012], [0, 0.026]].forEach(([x, z]) => k.ball(0.005, 0x26262c, x, 0.108 - Math.abs(x) * 0.4, z, g));
  sticker(g, art("sal", (x) => { x.clearRect(0, 0, 256, 256); x.fillStyle = "#d6262e"; x.font = "900 230px Arial Black, Arial"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("S", 128, 140); }), 0.075, 0.075, 0, -0.02, 0.062);
  const gm = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), gg = new THREE.SphereGeometry(0.011, 6, 5); for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(gg, gm); m.userData.grain = i; m.visible = false; m.castShadow = false; g.add(m); }   // los granos que caen (uprightProps)
}
/** Vapor: bocanadas blancas sin contorno (llevaban la línea de tinta y parecían burbujas negras). */
let STEAM: THREE.Material | null = null, PUFF: THREE.BufferGeometry | null = null, PUFF_M: THREE.Material | null = null;
export function steamPuff(g: O, i: number): THREE.Mesh {
  STEAM ??= new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false });
  const m = has("cel_look") ? new THREE.Mesh((PUFF ??= cloudShape(1).clone().scale(0.085, 0.085, 0.085)), (PUFF_M ??= new THREE.MeshToonMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.4 }))) : new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), STEAM); m.userData.steam = i; m.castShadow = m.receiveShadow = false; m.scale.set(1, 1.3, 1); g.add(m); return m;
}
