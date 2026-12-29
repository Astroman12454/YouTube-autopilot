/** OBJETOS DE MANO REHECHOS (24-12-2026, repaso entero del motor, hoja con los 55). Los que no se leían en el móvil: el regalo llevaba dos
 *  asas por lazo, el dedo de espuma eran tres cajas, el perrito unas capas rectas, el taco media rueda lisa, la cinta americana una bola gris
 *  y el escáner un grumo amarillo. Mismo sitio en la mano y mismo tamaño; `g` es el grupo del objeto, +y hacia arriba y +z hacia la cámara
 *  (el perrito y el taco se construyen de canto: `UP_BASE` los gira). */
import * as THREE from "three";
import { slab, softShape } from "./Cars";
import { bow } from "./Pieces3";
import { cloudShape } from "./FxShapes";
import { has } from "./upgrades";
import { fine } from "./Hd";
import { painted } from "./FoodProps";
import { BUZZING, buzz, handScreen, type HandScreen } from "./PhoneArt";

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
  const old = ART.get(key); if (old) return old; const cv = document.createElement("canvas"); cv.width = cv.height = 256; fine(cv); draw(cv.getContext("2d")!);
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
  for (let i = 0; i < 13; i++) { const r = i ? 0.028 + 0.036 * ((i * 0.37) % 1) : 0, a = i * 2.4, y = 0.104 - 3.6 * r * r - 0.0; const s = painted(k.ball(0.0068, 0xfff1cf, Math.sin(a) * r, y - 0.0005, Math.cos(a) * r, g)); s.scale.set(0.8, 0.7, 1.35); s.rotation.y = a; }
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
export function foamFinger(k: O, g0: O, c0 = 0x2f6fe0) {
  const g = k.group(0, 0.02, 0.12, g0);   // por delante del puño: es un guante, la mano va dentro
  const c = c0, d = new THREE.Color(c0).multiplyScalar(0.78).getHex(); cut(k, g, [[-0.095, -0.17, 0.03], [0.1, -0.17, 0.03], [0.13, -0.03, 0.03], [0.128, 0.075, 0.035], [0.035, 0.085, 0.012], [0.032, 0.33, 0.034], [-0.052, 0.33, 0.034], [-0.054, 0.045, 0.02], [-0.135, 0.12, 0.028], [-0.178, 0.07, 0.03], [-0.12, -0.035, 0.03]], 0.085, c, 0, 0, 0, 0.022, 0.014);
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

// ------------------------------------------------------------------------------------------------ 25-12-2026: los que a la distancia del plano no se leían
/** MÓVIL, un tercio más grande y con la pantalla dibujada: `on` = con sus mensajes; `light` = linterna encendida (destello con rayos); `dead` = pila roja vacía. */
export function phone(k: O, g0: O, mode: HandScreen) {
  const body = mode === "dead" || mode === "light" ? 0x20232c : 0x2b3344, g = k.group(0, 0, 0, g0); k.box(0.112, 0.216, 0.02, body, 0, 0, 0, 0.018, g); k.box(0.004, 0.034, 0.012, 0x8a92a4, 0.058, 0.035, 0, 0.002, g);
  k.box(0.118, 0.222, 0.012, mode === "dead" ? 0x596275 : 0x3b86e8, 0, 0, -0.0085, 0.02, g); k.box(0.05, 0.05, 0.008, 0x1d2433, -0.024, 0.072, -0.0165, 0.012, g); [[-0.035, 0.083], [-0.013, 0.061]].forEach(([x, y]) => { k.ball(0.0115, 0xe6eefa, x, y, -0.021, g).scale.z = 0.35; });   // la funda y las cámaras: al hablar se le ve la espalda
  const m = new THREE.MeshBasicMaterial({ map: handScreen(mode), toneMapped: false }), q = sticker(g, m, 0.096, 0.188, 0, 0, 0.0112); q.userData.noInk = true;
  if (!BUZZING.has(mode)) return;
  const zz = k.group(0, 0, 0, g0), b = new THREE.MeshBasicMaterial({ color: mode === "call" ? 0xffd23a : 0xff7a2f, toneMapped: false });   // suena: tiembla en la mano y le salen dos arcos a cada lado
  [-1, 1].forEach((s) => [0.086, 0.114].forEach((x, i) => { const a = 0.62 + i * 0.12, r = 0.05 + i * 0.022, e = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0062, 8, 16, a * 2), b); e.position.set(s * (x - r), 0.045, 0.012); e.rotation.z = (s > 0 ? 0 : PI) - a; zz.add(e); }));
  g.userData.live = (t: number) => { const on = buzz(t); g.rotation.z = on * 0.085 * Math.sin(t * 71); g.position.x = on * 0.0045 * Math.sin(t * 83); zz.visible = on > 0; zz.scale.setScalar(1 + 0.1 * on * Math.abs(Math.sin(t * 24))); }; g.userData.live(0);
}
/** TARJETA: casi el doble, con su banda, su chip, los números en relieve y el brillo en diagonal. */
export function card(k: O, g: O) {
  const q = k.group(0, 0.03, 0, g); k.box(0.2, 0.128, 0.009, 0x2a6ad6, 0, 0, 0, 0.004, q); k.box(0.2, 0.024, 0.0105, 0x173a86, 0, 0.04, 0, 0.002, q); k.box(0.042, 0.032, 0.012, 0xffc83a, -0.062, 0.002, 0, 0.004, q);
  for (let i = 0; i < 4; i++) k.box(0.032, 0.0095, 0.0115, 0xe9f0ff, -0.066 + i * 0.044, -0.032, 0, 0.002, q); k.ball(0.019, 0xff5a4a, 0.052, 0.004, 0.0035, q).scale.z = 0.25; k.ball(0.019, 0xffb03a, 0.074, 0.004, 0.0045, q).scale.z = 0.25;
}
/** DIPLOMA: rollo de papel con las puntas enroscadas, cinta roja con su lazo y sello de lacre. */
export function diploma(k: O, g: O) {
  const q = k.group(0, 0, 0, g); q.rotation.z = 0.2; k.cyl(0.04, 0.04, 0.34, 0xfbf5df, 0, 0, 0, q, 20).rotation.z = PI / 2;
  [-1, 1].forEach((s) => { k.cyl(0.0445, 0.0445, 0.022, 0xe9dcb4, s * 0.168, 0, 0, q, 20).rotation.z = PI / 2; const e = k.mesh(new THREE.TorusGeometry(0.02, 0.0055, 6, 18), 0xb99a5a, s * 0.1805, 0, 0, 0, q); e.rotation.y = PI / 2; });
  k.cyl(0.0445, 0.0445, 0.042, 0xd6262e, 0, 0, 0, q, 20).rotation.z = PI / 2; [-1, 1].forEach((s) => { const l = k.mesh(new THREE.TorusGeometry(0.024, 0.0105, 8, 16), 0xd6262e, s * 0.027, 0.008, 0.045, 0, q); l.rotation.z = s * 0.4; l.scale.set(1.25, 0.8, 0.7); const t = k.box(0.018, 0.085, 0.007, 0xb51c26, s * 0.02, -0.05, 0.043, 0.003, q); t.rotation.z = s * 0.32; }); k.ball(0.0165, 0xff5a4a, 0, 0.008, 0.052, q);
}
/** CAÑA DE PESCAR: fina, doblada por la punta, con el mango de corcho, el carrete, el sedal y el flotador. Se inclina hacia fuera; antes venía hacia la cámara y era un tronco. */
export function fishingRod(k: O, g0: O, sd = 1) {
  const g = k.group(0, 0, 0, g0); g.scale.x = sd;   // siempre hacia fuera: en la mano izquierda se le echaba encima de la cara
  const q = k.group(0, 0, 0, g); q.rotation.z = -0.4; const P = (u: number) => [0.13 * u * u, -0.16 + 1.2 * u, 0] as [number, number, number], n = 7;
  for (let i = 0; i < n; i++) { const a = P(i / n), b = P((i + 1) / n), r = (u: number) => 0.0155 - 0.0105 * u, L = Math.hypot(b[0] - a[0], b[1] - a[1]), s = k.cyl(r((i + 1) / n), r(i / n), L * 1.03, i < 1 ? 0x8a4a22 : 0xc8743a, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, q, 10); s.rotation.z = -Math.atan2(b[0] - a[0], b[1] - a[1]); }
  k.cyl(0.027, 0.03, 0.26, 0xe0b27a, 0, -0.04, 0, q, 14); k.cyl(0.031, 0.031, 0.022, 0x2a2f3a, 0, 0.095, 0, q, 14); k.cyl(0.032, 0.026, 0.03, 0x2a2f3a, 0, -0.18, 0, q, 14);
  const rl = k.cyl(0.046, 0.046, 0.036, 0xc3cad6, 0.052, 0.13, 0.02, q, 18); rl.rotation.x = PI / 2; const hub = k.cyl(0.02, 0.02, 0.05, 0xd6262e, 0.052, 0.13, 0.02, q, 12); hub.rotation.x = PI / 2; k.box(0.012, 0.055, 0.01, 0x2a2f3a, 0.075, 0.13, 0.05, 0.003, q); k.ball(0.013, 0x2a2f3a, 0.082, 0.155, 0.055, q);
  [0.34, 0.6, 0.82, 1].forEach((u) => { const p = P(u); k.mesh(new THREE.TorusGeometry(0.011, 0.0035, 6, 12), 0x8f97a6, p[0] + 0.014, p[1], 0, 0, q); });
  // el sedal cae a plomo desde la punta, esté como esté la caña: fuera del grupo inclinado
  const L = 0.52, l = k.group(0, 0, 0, g), ln = k.cyl(0.0022, 0.0022, L, 0xf4f7ff, 0.012, -L / 2, 0, l, 5); ln.userData.noInk = true;
  k.ball(0.036, 0xf6f7fb, 0.012, -L, 0, l); k.mesh(new THREE.SphereGeometry(0.0372, 18, 10, 0, PI * 2, 0, PI / 2), 0xe0262e, 0.012, -L, 0, 0, l); const hk = k.mesh(new THREE.TorusGeometry(0.018, 0.004, 6, 14, PI * 1.25), 0x8f97a6, 0.012, -L - 0.07, 0, 0, l); hk.rotation.z = PI * 0.95;
  // de pie, echada hacia fuera; sentado a la orilla, hacia el agua: echada de lado le cruzaba la cara, y luego el pecho, al que tuviera sentado al lado (29-12-2026)
  const lay = (sat: boolean) => { q.rotation.set(sat ? 1.17 : 0, 0, sat ? 0.05 : -0.4); l.position.set(...P(1)).applyEuler(q.rotation); g0.userData.fitKey = sat ? "sentado" : ""; }; lay(false); g.userData.fit = (root: THREE.Object3D) => lay(!!root.userData.seated);
}
/** RED DE CAZAR (la de la perrera): mango corto, aro de tres cuartos y la bolsa de malla clara que cuelga por detrás. Se lleva a un lado, sin tapar la cara. */
export function catchNet(k: O, g0: O, sd = 1) {
  const g = k.group(0, 0, 0, g0); g.scale.x = sd;
  const q = k.group(0, 0, 0, g); q.rotation.z = -0.5; k.cyl(0.017, 0.02, 0.74, 0xb8743a, 0, 0.1, 0, q, 12); k.cyl(0.025, 0.027, 0.2, 0x2a4a8a, 0, -0.18, 0, q, 12); k.cyl(0.026, 0.02, 0.05, 0x8f97a6, 0, 0.47, 0, q, 12);
  const h = k.group(0, 0.64, 0, q); h.rotation.set(-0.35, 0.55, 0); const R = 0.165; k.mesh(new THREE.TorusGeometry(R, 0.0145, 10, 34), 0xc3cad6, 0, 0, 0, 0, h);
  const bag = (a: number, u: number): [number, number, number] => { const r = R * Math.cos((u * PI) / 2) ** 0.75, y = Math.sin(a) * r - 0.13 * u * u; return [Math.cos(a) * r, y, -0.24 * u]; }, C = 0xf6efdc;   // malla: gajos y aros
  const net = k.mesh(new THREE.SphereGeometry(1, 20, 10, 0, PI * 2, 0, PI / 2), 0xe9dcb8, 0, 0, 0, 0, h) as THREE.Mesh; { const p = net.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const u = Math.asin(Math.min(1, Math.max(0, p.getY(i)))) / (PI / 2), a = Math.atan2(p.getZ(i), p.getX(i)), v = bag(a, u * 0.985); p.setXYZ(i, v[0] * 0.97, v[1] * 0.97, v[2]); } net.geometry.computeVertexNormals(); const m = (net.material as THREE.Material).clone() as THREE.MeshStandardMaterial; m.side = THREE.DoubleSide; net.material = m; }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2; const t = tube(k, h, [0, 0.25, 0.5, 0.75, 1].map((u) => bag(a, u)), 0.0042, C, 14); t.castShadow = false; } [0.3, 0.58, 0.82].forEach((u) => { tube(k, h, Array.from({ length: 17 }, (_, i) => bag((i / 16) * PI * 2, u)), 0.0042, C, 32).castShadow = false; });
}
/** RISTRA DE LUCES: una madeja de tres vueltas colgando de la mano y el cabo suelto, con las bombillas gordas y encendidas. */
export function stringLights(k: O, g: O) {
  const cs = [0xff4a4a, 0x3ad06a, 0xffd23a, 0x4a9aff, 0xff7ad0], glow = (c: number, x: number, y: number, z: number) => { const b = k.ball(0.021, c, x, y, z, g) as THREE.Mesh; b.scale.set(0.85, 1.35, 0.85); b.material = new THREE.MeshBasicMaterial({ color: c, toneMapped: false }); b.castShadow = false; k.cyl(0.0085, 0.0085, 0.014, 0x2a6a3a, x, y + 0.029, z, g, 8); };
  [[0.1, 0.2, 0], [0.125, 0.245, 0.02], [0.085, 0.17, 0.035]].forEach(([rx, ry, z], j) => { const at = (a: number): [number, number, number] => [Math.sin(a) * rx + 0.012 * (j - 1), -ry - 0.01 + Math.cos(a) * ry, z + 0.012 * Math.sin(a * 2)]; tube(k, g, Array.from({ length: 25 }, (_, i) => at((i / 24) * PI * 2)), 0.0065, 0x2f7a45, 60); for (let i = 1; i < 8; i++) { const p = at(((i + 0.3 * j) / 8) * PI * 2); glow(cs[(i + j * 2) % 5], p[0], p[1] - 0.022, p[2] + 0.014); } });
  const end: [number, number, number][] = [[0.02, -0.02, 0.03], [0.09, -0.2, 0.05], [0.05, -0.42, 0.06], [0.12, -0.6, 0.06]]; tube(k, g, end, 0.0065, 0x2f7a45, 30); const c = new THREE.CatmullRomCurve3(end.map((p) => new THREE.Vector3(...p))); [0.42, 0.62, 0.82, 1].forEach((u, i) => { const p = c.getPoint(u); glow(cs[(i + 1) % 5], p.x, p.y - 0.022, p.z + 0.008); });
}
/** ALBÓNDIGA CONGELADA: un cubito de hielo azul claro con la albóndiga dentro, dibujada en su cara con los brillos. Transparente de verdad, la tinta le pintaba una jaula negra alrededor. */
export function frozenMeatball(k: O, g: O) {
  k.box(0.26, 0.26, 0.24, 0xa9e0fb, 0, 0, 0, 0.03, g);
  const m = art("hielo-albondiga", (c) => { const g0 = c.createLinearGradient?.(0, 0, 256, 256); if (g0) { g0.addColorStop(0, "#d9f4ff"); g0.addColorStop(1, "#93d3f4"); } c.fillStyle = g0 ?? "#b9e8ff"; c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#b0602c"; c.strokeStyle = "#1b1430"; c.lineWidth = 9; c.beginPath(); c.arc(130, 134, 82, 0, 7); c.fill(); c.stroke(); c.fillStyle = "#8a4620"; c.beginPath(); c.arc(130, 134, 77, 0.35, 2.5); c.quadraticCurveTo(140, 180, 202, 160); c.fill();
    [[92, 100, 0], [150, 92, 1], [112, 150, 1], [168, 138, 0], [142, 184, 1], [82, 146, 0]].forEach(([x, y, q]) => { c.fillStyle = q ? "#6fcf62" : "#6e3517"; c.beginPath(); c.ellipse(x, y, 11, 8, x, 0, 7); c.fill(); });
    c.lineCap = "round"; c.strokeStyle = "#ffffff"; c.lineWidth = 17; c.beginPath(); c.moveTo(30, 104); c.lineTo(98, 32); c.stroke(); c.lineWidth = 9; c.beginPath(); c.moveTo(56, 128); c.lineTo(120, 60); c.stroke(); c.beginPath(); c.moveTo(196, 226); c.lineTo(226, 196); c.stroke(); });
  m.transparent = false; sticker(g, m, 0.236, 0.236, 0, 0, 0.1212);
}
