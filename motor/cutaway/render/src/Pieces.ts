/** PIEZAS DE ESCENARIO REDIBUJADAS (24-12-2026, repaso entero del motor: Luis, «mira entero el motor y mejóralo todo lo que puedas»). Mirando
 *  las 299 piezas del kit una a una, estas eran bloques de goma sin nada dentro: vitrinas, peceras y máquinas con el cristal macizo (lo de
 *  dentro estaba hecho, pero no se veía), carritos de la compra que eran una caja con patas, palmeras de cuatro tablas, un alce con dos
 *  chapas por cuernos… Mismo sitio, mismas medidas reales y mismas opciones; cambia el dibujo. KitSets.ts las llama por su nombre.
 *  Cada función recibe el grupo `g` ya colocado (de frente es +z) y es fija: lo que se mueve lo hace con `k.ups`, función pura del tiempo. */
import { markKnob } from "./Contact";
import { has } from "./upgrades";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { buildCar, roofOf, slab, softShape } from "./Cars";
import { shopLight } from "./NightLit";
import { beastLeg } from "./Pieces7";
import { turnsTo } from "./FaceLife";
import { acts, still, wild } from "./Beast";
import { fine } from "./Hd";
import { repaintable } from "./Sharp";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
type P3 = [number, number, number];
type Rnd = [number, number, number?];
const INK = 0x1d1d22, CHROME = 0xc9ced6, STEEL = 0x8f959f, WOOD = 0x8a5a34, GOLD = 0xe8b23a;
const PI = Math.PI;
const tint = (c: number, k: number) => { const f = (s: number) => Math.max(0, Math.min(255, Math.round(((c >> s) & 255) * k))); return (f(16) << 16) | (f(8) << 8) | f(0); };
const hex = (s: unknown, d: number) => (typeof s === "string" ? parseInt(s.replace("#", ""), 16) : typeof s === "number" ? s : d);
const V = (p: number[]) => new THREE.Vector3(p[0], p[1], p[2]);
const geos = new Map<string, THREE.BufferGeometry>();
const memo = (key: string, make: () => THREE.BufferGeometry) => { let q = geos.get(key); if (!q) { q = make(); geos.set(key, q); } return q; };

/** Silueta extruida a lo ancho, con los cantos redondeados: `pts` en (x, y), grosor en z. */
const cut = (k: O, g: O, pts: Rnd[], depth: number, c: number, x = 0, y = 0, z = 0, bevel = 0.02, line = 0.03) => k.mesh(slab(softShape(pts), depth, Math.min(bevel, depth * 0.45)), c, x, y, z, line, g) as THREE.Mesh;
/** Pieza torneada: `pts` [radio, altura] de abajo arriba. */
const turn = (k: O, g: O, pts: [number, number][], c: number, x = 0, y = 0, z = 0, seg = 22, line = 0.03) => k.mesh(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(Math.max(0.0005, r), h)), seg), c, x, y, z, line, g) as THREE.Mesh;
/** Tubo que pasa por los puntos (barandillas, patas, asas, cuernos). `r1`: radio en la punta. */
const pipe = (k: O, g: O, pts: P3[], r: number, c: number, r1 = r, seg = 18, line = 0.02) => {
  const cv = new THREE.CatmullRomCurve3(pts.map(V), false, "catmullrom", 0.5), q = new THREE.TubeGeometry(cv, seg, r, 8, false);
  if (r1 !== r) { const p = q.attributes.position; for (let i = 0; i <= seg; i++) { const m = cv.getPointAt(i / seg), f = 1 + (r1 / r - 1) * (i / seg); for (let j = 0; j <= 8; j++) { const n = i * 9 + j; p.setXYZ(n, m.x + (p.getX(n) - m.x) * f, m.y + (p.getY(n) - m.y) * f, m.z + (p.getZ(n) - m.z) * f); } } q.computeVertexNormals(); }
  return k.mesh(q, c, 0, 0, 0, line, g) as THREE.Mesh;
};
const rod = (k: O, g: O, a: P3, b: P3, r: number, c: number, line = 0.015) => { const A = V(a), B = V(b), d = B.clone().sub(A), m = k.mesh(new THREE.CylinderGeometry(r, r, d.length(), 9), c, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2, line, g) as THREE.Mesh; m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; };
/** Cristal: velo claro que deja ver lo de dentro (no escribe profundidad: la tinta de lo que hay detrás se queda) y dos reflejos en diagonal. */
let GLASS: THREE.Material | null = null, GLINT: THREE.Material | null = null;
function pane(k: O, g: O, w: number, h: number, x: number, y: number, z: number, glint = true) {
  GLASS ??= new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: has("clean_frame") ? 0.04 : 0.16, depthWrite: false }); GLINT ??= new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false });
  const a = k.mesh(new THREE.PlaneGeometry(w, h), 0xffffff, x, y, z, 0, g) as THREE.Mesh; a.material = GLASS; a.castShadow = false; a.receiveShadow = false; a.renderOrder = 2;
  if (!glint) return; const q = Math.min(w, h) * 0.1;
  [[-0.2, 1.5], [0.02, 0.6]].forEach(([u, f]) => { const s = new THREE.Shape(); const b = u * w, t = h * 0.42, l = Math.min(h * 0.42, w * 0.3); s.moveTo(b - l / 2, -t); s.lineTo(b - l / 2 + q * f, -t); s.lineTo(b + l / 2 + q * f, t); s.lineTo(b + l / 2, t); s.closePath();
    const m = k.mesh(new THREE.ShapeGeometry(s), 0xffffff, x, y, z + 0.004, 0, g) as THREE.Mesh; m.material = GLINT!; m.castShadow = false; m.receiveShadow = false; m.renderOrder = 3; m.userData.brillo = true; });
}
/** Lienzo pintado como material (azulejos de espejo, rejillas, dorsales): uno por dibujo, aunque la pieza se repita. */
const PAINT = new Map<string, THREE.Material | null>();
function painted(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): THREE.Material | null {
  if (typeof document === "undefined") return null; if (PAINT.has(key)) return PAINT.get(key)!; PAINT.set(key, null); const cv = document.createElement("canvas"); cv.width = w; cv.height = h; fine(cv); const c = cv.getContext("2d"); if (!c || !(c as unknown as { fillRect?: unknown }).fillRect) return null;
  draw(c); const tex = repaintable(new THREE.CanvasTexture(cv), w, h, draw); tex.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62 }); PAINT.set(key, m); return m;
}
/** El mismo color visto por las dos caras (o solo por detrás), compartido: así las piezas repetidas se funden en una sola malla. */
const SIDED = new Map<string, THREE.Material>();
export const sided = (m: THREE.Material | THREE.Material[], side: THREE.Side) => { const q = m as THREE.Material, key = `${q.uuid}|${side}`; if (!SIDED.has(key)) { const c = q.clone(); c.side = side; SIDED.set(key, c); } return SIDED.get(key)!; };
const tag = (A: O, k: O, g: O, text: string[], w: number, h: number, bg: string, fg: string, x: number, y: number, z: number, glow = false) => { const l = A.label(k, text, w, h, bg, fg, 0, 0, 0, 0, glow) as THREE.Mesh; l.removeFromParent(); l.position.set(x, y, z); g.add(l); return l; };
/** Rueda de mano, pequeña, con su horquilla (carritos, barbacoas). */
const caster = (k: O, g: O, x: number, y: number, z: number, r = 0.055) => { const w = k.cyl(r, r, 0.035, 0x2a2b31, x, y + r, z, g, 14) as THREE.Mesh; w.rotation.z = PI / 2; const h = k.cyl(r * 0.45, r * 0.45, 0.04, CHROME, x, y + r, z, g, 10) as THREE.Mesh; h.rotation.z = PI / 2; k.box(0.05, r * 1.5, 0.02, STEEL, x, y + r * 2, z, 0.004, g); };
const eyes = (k: O, g: O, x: number, y: number, z: number, r: number, gap: number, side = false) => [-1, 1].forEach((s) => { const e = side ? k.ball(r, 0xffffff, x, y, z + s * gap, g) : k.ball(r, 0xffffff, x + s * gap, y, z, g); void e; const p = side ? k.ball(r * 0.52, INK, x + r * 0.62, y, z + s * (gap + r * 0.28), g) : k.ball(r * 0.52, INK, x + s * gap, y, z + r * 0.66, g); void p; });

// ------------------------------------------------------------------------------------------------ la compra
/** Carrito: cesta de alambre que se estrecha hacia delante, asa roja, silla del niño, bandeja de abajo y cuatro ruedas. `full`: con la compra. */
export function shoppingCart(A: O, k: O, g: O, o: O, seed: number) {
  const L = 0.92, y0 = 0.52, y1 = 0.98, W = (z: number, y: number) => 0.2 + 0.07 * ((y - y0) / (y1 - y0)) + 0.03 * ((-z + L / 2) / L), Z = (u: number, y: number) => -L / 2 + 0.02 + u * (L - 0.04) + (u > 0.5 ? 0.05 * ((y - y0) / (y1 - y0)) : 0);
  // paneles de la cesta: chapa clara calada; detrás, el hueco oscuro
  const grid = painted("cart", 128, 96, (c) => { c.fillStyle = "#cfd6de"; c.fillRect(0, 0, 128, 96); c.strokeStyle = "#6d7683"; c.lineWidth = 5; for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(i * 16, 0); c.lineTo(i * 16, 96); c.stroke(); } for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(0, i * 24); c.lineTo(128, i * 24); c.stroke(); } });
  const quad = (a: P3, b: P3, c: P3, d: P3) => { const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); q.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2)); q.computeVertexNormals(); const m = k.mesh(q, 0xcfd6de, 0, 0, 0, 0, g) as THREE.Mesh; if (grid) m.material = grid; (m.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide; };
  const P = (s: number, u: number, y: number): P3 => { const z = Z(u, y); return [s * W(z, y), y, z]; };
  quad(P(-1, 0, y0), P(-1, 1, y0), P(-1, 1, y1), P(-1, 0, y1)); quad(P(1, 1, y0), P(1, 0, y0), P(1, 0, y1), P(1, 1, y1)); quad(P(-1, 1, y0), P(1, 1, y0), P(1, 1, y1), P(-1, 1, y1)); quad(P(1, 0, y0), P(-1, 0, y0), P(-1, 0, y1), P(1, 0, y1));
  k.box(0.42, 0.02, L - 0.06, 0x6d7683, 0, y0, 0.01, 0.004, g);
  const rim = [P(-1, 0, y1), P(-1, 1, y1), P(1, 1, y1), P(1, 0, y1)]; rim.forEach((a, i) => rod(k, g, a, rim[(i + 1) % 4], 0.016, CHROME));
  // chasis, bandeja de abajo y ruedas
  [-1, 1].forEach((s) => { rod(k, g, [s * 0.2, 0.17, -0.34], [s * 0.21, y0, -0.4], 0.016, STEEL); rod(k, g, [s * 0.2, 0.17, -0.36], [s * 0.18, 0.17, 0.4], 0.016, STEEL); rod(k, g, [s * 0.18, 0.17, 0.38], [s * 0.2, y0, 0.3], 0.014, STEEL); rod(k, g, [s * 0.24, y1, -0.42], [s * 0.24, y1 + 0.08, -0.52], 0.015, STEEL); caster(k, g, s * 0.2, 0, -0.33); caster(k, g, s * 0.17, 0, 0.37); });
  k.box(0.36, 0.02, 0.62, 0x9aa2ae, 0, 0.19, 0.02, 0.004, g);
  const h = k.cyl(0.026, 0.026, 0.56, hex(o.c, 0xd6262e), 0, y1 + 0.09, -0.53, g, 12) as THREE.Mesh; h.rotation.z = PI / 2;
  if (o.full ?? seed % 3 !== 0) {   // la compra asoma: caja de cereales, leche, barra de pan, piña o rollos
    k.box(0.16, 0.36, 0.08, 0xf0a52a, -0.09, y1 - 0.06, 0.18, 0.008, g).rotation.y = 0.3; k.box(0.11, 0.05, 0.085, 0xd6262e, -0.09, y1 + 0.02, 0.18, 0.004, g).rotation.y = 0.3;
    k.box(0.1, 0.26, 0.1, 0xf6f6f2, 0.1, y1 - 0.06, 0.24, 0.008, g); k.box(0.102, 0.09, 0.102, 0x2a7ad6, 0.1, y1 - 0.09, 0.24, 0.004, g); const roof = k.mesh(new THREE.CylinderGeometry(0.0, 0.072, 0.07, 4), 0xf6f6f2, 0.1, y1 + 0.1, 0.24, 0.02, g) as THREE.Mesh; roof.rotation.y = PI / 4;
    const loaf = k.mesh(new THREE.CapsuleGeometry(0.045, 0.42, 5, 12), 0xd99a4a, 0.02, y1 + 0.04, -0.1, 0.025, g) as THREE.Mesh; loaf.rotation.set(0.75, 0, 0.35); [-0.12, 0, 0.12].forEach((d) => { const c = k.box(0.07, 0.012, 0.02, 0xf4d8a0, 0, d, 0.042, 0.003, loaf); c.rotation.z = 0.5; });
    if (seed % 2) { [0, 1, 2].forEach((i) => k.ball(0.06, [0xd6262e, 0x4aa83a, 0xd6262e][i], -0.12 + i * 0.09, y1 - 0.02, -0.3 + (i % 2) * 0.05, g)); } else { const r = k.cyl(0.08, 0.08, 0.11, 0xfafaf6, -0.1, y1 + 0.02, -0.24, g, 16) as THREE.Mesh; k.cyl(0.03, 0.03, 0.112, 0xb89a72, 0, 0, 0, r, 10); }
  }
  void A;
}
/** Máquina de vending: cristal con filas de latas y bolsas de colores, cabecera encendida, teclado, ranura y trampilla. */
export function vending(A: O, k: O, g: O, o: O, seed: number) {
  const c = hex(o.c, 0xd6262e);
  cut(k, g, [[-0.5, 0.06, 0.03], [0.5, 0.06, 0.03], [0.5, 1.9, 0.09], [-0.5, 1.9, 0.09]], 0.78, c, 0, 0, 0, 0.05); [-0.36, 0.36].forEach((x) => [-0.26, 0.26].forEach((z) => k.box(0.1, 0.08, 0.1, INK, x, 0.04, z, 0.01, g)));
  k.box(0.68, 1.18, 0.03, 0x20222b, -0.12, 1.02, 0.385, 0.02, g); const back = k.box(0.62, 1.12, 0.02, 0xeaf6ff, -0.12, 1.02, 0.398, 0.01, g); back.material = A.T(0xeaf6ff, 0.35);
  const col = [0xffc22a, 0x2a7ad6, 0xd6262e, 0x3ab85a, 0xff6fae, 0xf07a1a, 0x7a4ac0];
  for (let r = 0; r < 5; r++) { const y = 0.52 + r * 0.225; k.box(0.62, 0.02, 0.05, STEEL, -0.12, y, 0.42, 0.004, g);
    for (let i = 0; i < 5; i++) { const x = -0.36 + i * 0.12, q = col[(seed + r * 3 + i) % 7]; if (r % 2) { const b = k.box(0.095, 0.15, 0.04, q, x, y + 0.09, 0.425, 0.012, g); void b; k.box(0.06, 0.04, 0.012, 0xffffff, x, y + 0.095, 0.449, 0.004, g); } else { k.cyl(0.036, 0.036, 0.13, q, x, y + 0.08, 0.43, g, 12); k.cyl(0.03, 0.036, 0.015, CHROME, x, y + 0.15, 0.43, g, 12); } } }
  pane(k, g, 0.62, 1.12, -0.12, 1.02, 0.47);
  tag(A, k, g, [String(o.text ?? ["SNACKS", "ICE COLD", "SNACKS"][seed % 3])], 0.84, 0.17, "#fff6d8", "#d6262e", 0, 1.75, 0.4, true);
  k.box(0.17, 0.36, 0.03, 0x20222b, 0.355, 1.28, 0.39, 0.015, g); const led = k.box(0.12, 0.06, 0.01, 0x3aff8a, 0.355, 1.41, 0.41, 0.004, g); led.material = A.T(0x3aff8a, 0.7); for (let i = 0; i < 9; i++) k.box(0.03, 0.03, 0.012, 0xe8eaee, 0.317 + (i % 3) * 0.038, 1.33 - Math.floor(i / 3) * 0.045, 0.408, 0.003, g);
  k.box(0.1, 0.02, 0.014, CHROME, 0.355, 1.03, 0.392, 0.003, g); k.box(0.11, 0.09, 0.02, CHROME, 0.355, 0.86, 0.39, 0.006, g);
  k.box(0.6, 0.2, 0.03, 0x20222b, -0.12, 0.28, 0.385, 0.02, g); k.box(0.5, 0.11, 0.02, 0x4a4e5a, -0.12, 0.29, 0.402, 0.01, g);
}
/** Vitrina de mostrador: base de madera, dos baldas con lo que vende y cristal de verdad (se ve lo de dentro). */
export function displayCase(A: O, k: O, g: O, o: O) {
  const w = o.w ?? 1.8, c = hex(o.c, WOOD), it = o.items ?? "cakes", D = 0.6;
  k.box(w, 0.52, D, c, 0, 0.3, 0, 0.03, g); k.box(w - 0.06, 0.08, D - 0.06, INK, 0, 0.04, 0, 0.01, g); const n = Math.max(2, Math.round(w / 0.62)); for (let i = 0; i < n; i++) k.box(w / n - 0.12, 0.3, 0.02, tint(c, 1.18), -w / 2 + (i + 0.5) * (w / n), 0.32, D / 2 + 0.004, 0.02, g);
  k.box(w + 0.04, 0.04, D + 0.04, 0xf2ecdf, 0, 0.58, 0, 0.012, g); k.box(w - 0.04, 0.56, 0.03, 0xf8f4ea, 0, 0.88, -D / 2 + 0.03, 0.01, g);   // fondo
  [-1, 1].forEach((s) => [-1, 1].forEach((f) => k.box(0.03, 0.58, 0.03, CHROME, s * (w / 2 - 0.02), 0.88, f * (D / 2 - 0.02), 0.006, g))); [k.box(w + 0.02, 0.035, D + 0.02, CHROME, 0, 1.18, 0, 0.01, g), k.box(w - 0.08, 0.016, D * 0.62, 0xdff0f8, 0, 0.885, -0.05, 0.004, g)].forEach((m) => { m.castShadow = false; });   // de cristal: lo de dentro no queda a oscuras
  const m = Math.max(3, Math.floor((w - 0.16) / 0.29));
  for (let r = 0; r < 2; r++) for (let i = 0; i < m; i++) { const x = -w / 2 + 0.2 + i * ((w - 0.4) / (m - 1)), y = r ? 0.893 : 0.602, z = r ? -0.05 : 0.06, q = (i + r * 2) % 4;
    if (it === "cakes") {
      if (q === 0) { k.cyl(0.095, 0.095, 0.1, 0xff9ac8, x, y + 0.06, z, g, 18); k.cyl(0.1, 0.1, 0.02, 0xfff2f6, x, y + 0.115, z, g, 18); k.ball(0.026, 0xd6262e, x, y + 0.145, z, g); }
      else if (q === 1) { const d = k.mesh(new THREE.TorusGeometry(0.065, 0.036, 10, 20), 0xc98a4a, x, y + 0.075, z, 0.025, g) as THREE.Mesh; d.rotation.x = -0.35; const f = k.mesh(new THREE.TorusGeometry(0.065, 0.032, 8, 20), 0x7a3a1e, x, y + 0.081, z + 0.012, 0, g) as THREE.Mesh; f.rotation.x = -0.35; }
      else if (q === 2) { turn(k, g, [[0.001, 0], [0.052, 0], [0.072, 0.07], [0.001, 0.07]], 0x8a5a9a, x, y, z, 14); const t = turn(k, g, [[0.001, 0.13], [0.03, 0.115], [0.062, 0.085], [0.078, 0.066], [0.001, 0.06]].reverse() as [number, number][], 0xfff2d8, x, y, z, 14); void t; k.ball(0.018, 0xd6262e, x, y + 0.142, z, g); }
      else { [[0.0, 0.052, 0x7a3e1c], [0.052, 0.018, 0xfff2e0], [0.07, 0.048, 0x7a3e1c], [0.118, 0.02, 0xff9ac8]].forEach(([h, t, c]) => { const q = memo(`slice${t}`, () => { const m = slab(softShape([[-0.1, 0, 0.012], [0.09, -0.075, 0.02], [0.09, 0.075, 0.02]]), t, 0.004); m.rotateX(-PI / 2); (m.userData.hull as THREE.BufferGeometry).rotateX(-PI / 2); return m; }); k.mesh(q, c, x, y + h + t / 2, z, 0.02, g).rotation.y = -0.9; }); k.ball(0.022, 0xd6262e, x + 0.02, y + 0.155, z, g); }   // porción de tarta por capas
    } else if (it === "bottles") { const cc = [0xff5a8a, 0xd6262e, 0x7a4ac0, 0x3ac0b0, 0xffb03a, 0x3a8ad6][(i + r * 3) % 6]; k.cyl(0.034, 0.04, 0.075, cc, x, y + 0.045, z, g, 16); k.cyl(0.014, 0.018, 0.065, INK, x, y + 0.113, z, g, 12); if (i < m - 1) { k.cyl(0.03, 0.036, 0.066, [0xffd23a, 0xff9ac8, 0x6ac04a][(i + r) % 3], x + 0.12, y + 0.04, z + 0.05, g, 16); k.cyl(0.013, 0.016, 0.055, INK, x + 0.12, y + 0.1, z + 0.05, g, 12); }
    } else if (it === "phones") { const st = k.group(x, y + 0.075, z, g); st.rotation.x = -0.28; k.box(0.085, 0.15, 0.014, INK, 0, 0, 0, 0.014, st); k.box(0.072, 0.13, 0.004, [0x3ac0e0, 0xff7ab4, 0x7ad06a, 0xffc83a][(i + r) % 4], 0, 0.002, 0.009, 0.008, st); k.box(0.06, 0.02, 0.07, 0xdfe4ea, 0, -0.072, -0.02, 0.006, st);
    } else if (it === "comics") { const st = k.group(x, y + 0.075, z, g); st.rotation.x = -0.2; k.box(0.12, 0.16, 0.01, 0xfffaf0, 0, 0, 0, 0.003, st); k.box(0.108, 0.1, 0.004, [0xd6262e, 0x3a8ad6, 0xffc83a, 0x7a4ac0][(i + r * 2) % 4], 0, -0.016, 0.007, 0.002, st); k.box(0.1, 0.026, 0.004, INK, 0, 0.056, 0.007, 0.002, st); k.ball(0.022, 0xfff2d8, 0, -0.012, 0.01, st).scale.z = 0.3;
    } else if (q % 2 === 0) { k.cyl(0.05, 0.065, 0.02, INK, x, y + 0.015, z, g, 14); const ring = k.mesh(new THREE.TorusGeometry(0.045, 0.011, 8, 22), GOLD, x, y + 0.075, z, 0.012, g) as THREE.Mesh; void ring; const gem = k.mesh(new THREE.OctahedronGeometry(0.026), [0x6ae0ff, 0xff5a8a][i % 2], x, y + 0.133, z, 0.01, g) as THREE.Mesh; gem.scale.y = 0.8; }
    else { k.box(0.12, 0.1, 0.09, [0xffd23a, 0xb8bcc4, 0x3a8ad6][i % 3], x, y + 0.055, z, 0.02, g); k.box(0.05, 0.03, 0.1, 0xffffff, x, y + 0.06, z, 0.004, g); }
  }
  pane(k, g, w - 0.08, 0.54, 0, 0.88, D / 2 - 0.004);
}
/** Mostrador: cuarterones, zócalo oscuro y encimera con vuelo. */
export function counterFront(k: O, g: O, w: number, c: number, top: number) {
  k.box(w, 0.92, 0.66, c, 0, 0.52, 0, 0.03, g); k.box(w - 0.05, 0.1, 0.6, INK, 0, 0.05, 0, 0.01, g); k.box(w + 0.12, 0.07, 0.82, top, 0, 1.025, 0, 0.025, g); k.box(w + 0.04, 0.04, 0.72, tint(c, 0.72), 0, 0.965, 0, 0.01, g);
  const n = Math.max(1, Math.round(w / 0.62)), q = w / n; for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * q; k.box(q - 0.12, 0.62, 0.02, tint(c, 0.8), x, 0.53, 0.327, 0.03, g); k.box(q - 0.18, 0.56, 0.02, tint(c, 1.12), x, 0.53, 0.335, 0.025, g); }
}
/** Vitrina de trofeos: armario abierto con copas, medallas y una foto enmarcada en tres baldas. */
export function trophyCase(k: O, g: O, o: O) {
  const w = o.w ?? 1.8, W0 = 0x6a3a1e, D = 0.45; k.box(w - 0.04, 1.8, 0.05, tint(W0, 0.55), 0, 0.98, -D / 2 + 0.03, 0.01, g);
  [-1, 1].forEach((s) => k.box(0.07, 1.86, D, W0, s * (w / 2 - 0.035), 0.95, 0, 0.015, g)); k.box(w + 0.06, 0.1, D + 0.05, tint(W0, 1.2), 0, 1.92, 0, 0.02, g).castShadow = false; k.box(w, 0.16, D, W0, 0, 0.08, 0, 0.02, g);
  for (let r = 0; r < 3; r++) { const y = 0.2 + r * 0.57; if (r) k.box(w - 0.1, 0.035, D - 0.06, tint(W0, 1.25), 0, y - 0.02, 0, 0.006, g).castShadow = false;
    const n = Math.max(3, Math.round(w / 0.45)); for (let i = 0; i < n; i++) { const x = -w / 2 + 0.24 + i * ((w - 0.48) / (n - 1)), q = (i + r) % 4, c = [GOLD, 0xc4cad4, GOLD, 0xc98a5a][q], s = 1 + 0.18 * ((i * 7 + r) % 3);
      if (q === 3) { k.box(0.24, 0.3, 0.03, GOLD, x, y + 0.17, -0.06, 0.012, g).rotation.x = -0.12; k.box(0.19, 0.25, 0.034, 0x9fd0ea, x, y + 0.17, -0.055, 0.006, g).rotation.x = -0.12; k.ball(0.045, 0xf0b890, x, y + 0.2, -0.045, g).scale.z = 0.3; k.box(0.12, 0.08, 0.036, 0xd6262e, x, y + 0.1, -0.045, 0.01, g).rotation.x = -0.12; continue; }
      k.box(0.13, 0.07, 0.13, INK, x, y + 0.035, 0, 0.012, g); const cup = turn(k, g, [[0.045, 0], [0.02, 0.03], [0.018, 0.08], [0.05, 0.11], [0.085, 0.17], [0.095, 0.25], [0.085, 0.252], [0.001, 0.2]], c, x, y + 0.07, 0, 18); cup.scale.set(1, s, 1);
      [-1, 1].forEach((d) => { const h = k.mesh(new THREE.TorusGeometry(0.042, 0.011, 7, 14, PI * 1.1), c, x + d * 0.095, y + 0.07 + 0.19 * s, 0, 0.012, g) as THREE.Mesh; h.rotation.z = d > 0 ? -PI / 2 - 0.15 : PI / 2 - 0.15 - PI * 0.02; }); } }
  pane(k, g, w - 0.14, 1.66, 0, 1.0, D / 2 - 0.02);
}
/** Pecera: agua con fondo de arena, algas que se mecen, castillo y peces con cola que van y vienen. */
export function fishTank(k: O, g: O, o: O) {
  const w = o.w ?? 1.4; k.box(w, 0.78, 0.5, 0x3a2a4a, 0, 0.39, 0, 0.03, g); [-1, 1].forEach((s) => k.box(w / 2 - 0.09, 0.6, 0.02, 0x54406a, s * w / 4, 0.4, 0.253, 0.02, g)); [-0.05, 0.05].forEach((x) => k.ball(0.02, GOLD, x, 0.44, 0.27, g));
  k.box(w, 0.05, 0.5, INK, 0, 0.81, 0, 0.01, g); const back = painted("tank", 8, 128, (c) => { const q = c.createLinearGradient(0, 0, 0, 128); if (!q) return; q.addColorStop(0, "#8ff0ff"); q.addColorStop(0.5, "#3ab8ee"); q.addColorStop(1, "#1a6ac0"); c.fillStyle = q; c.fillRect(0, 0, 8, 128); });
  const b = k.box(w - 0.04, 0.58, 0.02, 0x3ab8ee, 0, 1.12, -0.21, 0.004, g) as THREE.Mesh; if (back) b.material = back; k.box(w - 0.05, 0.07, 0.42, 0xf0d890, 0, 0.865, 0, 0.02, g);
  [-1, 1].forEach((s) => [-1, 1].forEach((f) => k.box(0.03, 0.62, 0.03, INK, s * (w / 2 - 0.015), 1.12, f * 0.22, 0.004, g))); k.box(w, 0.05, 0.48, INK, 0, 1.44, 0, 0.012, g).castShadow = false;
  // castillo y piedras
  const cx = w * 0.26; k.box(0.2, 0.17, 0.12, 0xc8a0d8, cx, 0.98, -0.06, 0.01, g); [-0.1, 0.1].forEach((d) => { k.cyl(0.045, 0.05, 0.27, 0xb888cc, cx + d, 1.03, -0.06, g, 12); k.mesh(new THREE.ConeGeometry(0.06, 0.1, 12), 0xff7ab8, cx + d, 1.21, -0.06, 0.015, g); }); k.box(0.06, 0.09, 0.02, 0x4a2a5a, cx, 0.945, 0.003, 0.02, g);
  [[-0.38, 0.05], [-0.3, 0.035], [0.05, 0.04]].forEach(([x, r]) => k.ball(r, 0x9aa2ae, x * w, 0.9, 0.05, g));
  // algas
  for (let i = 0; i < 4; i++) { const p = k.group([-0.42, -0.34, -0.06, 0.42][i] * w, 0.89, -0.08 + 0.06 * (i % 2), g); pipe(k, p, [[0, 0, 0], [0.02, 0.1, 0], [-0.02, 0.2, 0], [0.015, 0.3 + 0.05 * (i % 2), 0]], 0.016, [0x2fae5a, 0x59c03a][i % 2], 0.006, 12); k.ups.push((t: number) => { p.rotation.z = 0.12 * Math.sin(t * 1.6 + i * 1.7); }); }
  // peces
  for (let i = 0; i < 4; i++) { const f = k.group(0, 1.05 + 0.1 * i % 0.32, 0.06 - 0.05 * (i % 3), g), c = [0xff8a2a, 0xffd23a, 0xff4a9a, 0x7af05a][i]; k.ball(0.055, c, 0, 0, 0, f).scale.set(1.35, 0.95, 0.5); const tail = k.mesh(memo("fishtail", () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(-0.07, 0.055); s.quadraticCurveTo(-0.045, 0, -0.07, -0.055); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }); }), tint(c, 0.85), -0.055, 0, -0.006, 0.012, f) as THREE.Mesh;
    k.ball(0.016, 0xffffff, 0.045, 0.014, 0.024, f); k.ball(0.009, INK, 0.05, 0.014, 0.036, f); const v = 0.13 + 0.05 * i, span = w - 0.36, y0 = 1.0 + 0.1 * i;
    k.ups.push((t: number) => { const u = ((t * v + i * 0.61) % (2 * span)), d = u < span ? 1 : -1, x = u < span ? u : 2 * span - u; f.position.set(-span / 2 + x, y0 + 0.02 * Math.sin(t * 2.3 + i), f.position.z); f.rotation.y = d > 0 ? 0 : PI; tail.rotation.y = 0.5 * Math.sin(t * 11 + i); }); }
  [0, 1, 2].forEach((i) => { const q = k.ball(0.014, 0xeafcff, -w * 0.18, 0.95, 0.02, g); k.ups.push((t: number) => { const u = (t * 0.45 + i / 3) % 1; q.position.y = 0.94 + 0.46 * u; q.position.x = -w * 0.18 + 0.012 * Math.sin(t * 7 + i * 2); }); });
  pane(k, g, w - 0.06, 0.56, 0, 1.12, 0.236);
}
/** Tragaperras: mueble con copete redondo, marco cromado, tres rodillos, panel de botones, bandeja con monedas y palanca de bola roja. */
export function slotMachine(A: O, k: O, g: O, o: O, reels: (g: O, w: number, h: number, x: number, y: number, z: number) => void) {
  const c = hex(o.c, 0xd6262e);
  cut(k, g, [[-0.33, 0, 0.02], [0.33, 0, 0.02], [0.33, 1.42, 0.05], [-0.33, 1.42, 0.05]], 0.56, c, 0, 0, 0, 0.04); const head = cut(k, g, [[-0.33, 1.4, 0.02], [0.33, 1.4, 0.02], [0.33, 1.6, 0.14], [0, 1.76, 0.3], [-0.33, 1.6, 0.14]], 0.44, GOLD, 0, 0, -0.03, 0.04); void head;
  tag(A, k, g, ["777"], 0.46, 0.2, "#7a0d1a", "#ffe14a", 0, 1.54, 0.202, true);
  k.box(0.58, 0.36, 0.03, CHROME, 0, 1.16, 0.28, 0.03, g); k.box(0.52, 0.3, 0.03, INK, 0, 1.16, 0.288, 0.015, g); reels(g, 0.5, 0.28, 0, 1.16, 0.308);
  k.box(0.56, 0.05, 0.02, GOLD, 0, 1.38, 0.285, 0.008, g);
  const deck = k.box(0.62, 0.07, 0.24, INK, 0, 0.9, 0.32, 0.02, g); deck.rotation.x = 0.28; [0xffd23a, 0x3ad06a, 0x3a9aff, 0xff5aa0].forEach((q, i) => { const b = k.cyl(0.036, 0.036, 0.03, q, -0.2 + i * 0.133, 0.945, 0.33, g, 14); b.rotation.x = 0.28; b.material = A.T(q, 0.5); });
  k.box(0.5, 0.36, 0.02, tint(c, 0.62), 0, 0.55, 0.282, 0.03, g); tag(A, k, g, ["JACKPOT"], 0.44, 0.13, "#ffd23a", "#b0121e", 0, 0.6, 0.296); [-0.14, 0, 0.14].forEach((x) => { const s = k.cyl(0.04, 0.04, 0.012, GOLD, x, 0.46, 0.292, g, 16); s.rotation.x = PI / 2; });
  k.box(0.46, 0.09, 0.14, CHROME, 0, 0.2, 0.33, 0.02, g); k.box(0.4, 0.05, 0.1, INK, 0, 0.235, 0.34, 0.01, g); [-0.12, -0.05, 0.03, 0.1].forEach((x, i) => { const q = k.cyl(0.032, 0.032, 0.012, GOLD, x, 0.262 + 0.008 * (i % 2), 0.34, g, 14); q.rotation.set(0.5 * (i % 2 ? 1 : -1), 0, 0.4 * (i - 1.5)); });
  k.box(0.05, 0.12, 0.12, CHROME, 0.35, 0.98, 0.04, 0.015, g); const arm = k.group(0.39, 0.98, 0.04, g); rod(k, arm, [0, 0, 0], [0.01, 0.36, 0.05], 0.016, CHROME); k.ball(0.055, 0xe0242c, 0.01, 0.4, 0.055, arm);
}

// ------------------------------------------------------------------------------------------------ plantas y campo
/** Hoja de palmera: nervio que se arquea y cae, con los dos lados dentados y en V (se lee como palmera desde lejos). */
function palmLeaf(key: number, len: number, droop: number): THREE.BufferGeometry {
  return memo(`palm${key}`, () => { const N = 14, pos: number[] = [], idx: number[] = [], top: P3[] = [];
    for (let i = 0; i <= N; i++) { const u = i / N, a = 0.62 - droop * u * 1.5, r = top.length ? top[top.length - 1] : [0, 0, 0]; top.push(i ? [0, r[1] + Math.sin(a) * (len / N), r[2] + Math.cos(a) * (len / N)] : [0, 0, 0]); }
    for (let i = 0; i <= N; i++) { const u = i / N, w = len * 0.2 * Math.pow(Math.sin(PI * Math.min(1, 0.06 + 0.94 * u)), 0.7) * (i % 2 ? 1 : 0.62) * (1 - 0.35 * u), [, y, z] = top[i], back = i % 2 ? 0.06 * len : 0; pos.push(-w, y - w * 0.55, z + back, 0, y, z, w, y - w * 0.55, z + back, 0, y - 0.035, z); }
    for (let i = 0; i < N; i++) { const a = i * 4, b = a + 4; idx.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2, a + 3, b, a, a + 3, b + 3, b, a + 2, b + 2, a + 3, a + 3, b + 2, b + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const q = g.toNonIndexed(); q.computeVertexNormals(); return q; });
}
export function palmTree(k: O, g: O, o: O, seed: number) {
  const s = o.s ?? 1, H = 5.7 * s, bend = 0.55 * s * (seed % 2 ? 1 : -1), P = (u: number): P3 => [bend * u * u, H * u, 0], N = 9;
  for (let i = 0; i < N; i++) { const a = P(i / N), b = P((i + 1) / N), r = (0.2 - 0.075 * (i / N)) * s; const seg = turn(k, g, [[r * 0.86, 0], [r * 1.02, (b[1] - a[1]) * 0.75], [r * 1.12, (b[1] - a[1]) * 0.97], [r * 0.8, b[1] - a[1] + 0.01]], i % 2 ? 0xa67c48 : 0x946c3c, a[0], a[1], 0, 12, 0.028); seg.rotation.z = -Math.atan2(b[0] - a[0], b[1] - a[1]); }
  const e = P(1), top = k.group(e[0], e[1], 0, g);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2 + 0.3 * (seed % 5), j = i % 3, l = k.mesh(palmLeaf(j + 10 * Math.round(s * 10), 2.3 * s, [0.95, 1.3, 0.7][j]), [0x3fae4a, 0x2f9640, 0x57c052][j], 0, 0.02 * s, 0, 0.022, top) as THREE.Mesh; l.rotation.y = a; l.userData.a = a; }
  [[0.13, -0.12, 0.12], [-0.14, -0.13, 0.08], [0.02, -0.16, 0.17]].forEach(([x, y, z]) => k.ball(0.115 * s, 0x6a4424, x * s, y * s, z * s, top));
  k.ups.push((t: number) => { top.rotation.z = 0.035 * Math.sin(t * 1.2 + seed); top.rotation.x = 0.025 * Math.sin(t * 0.9 + seed * 2); });
}
/** Maíz: caña con nudos, hojas largas que se arquean, mazorcas a medio pelar y penacho. */
export function cornRow(k: O, g: O, o: O) {
  const n = o.n ?? 6; const blade = (len: number) => memo(`corn${len}`, () => { const N = 9, pos: number[] = [], idx: number[] = []; for (let i = 0; i <= N; i++) { const u = i / N, w = 0.105 * Math.pow(Math.sin(PI * Math.min(1, 0.16 + 0.84 * u)), 0.8), y = Math.sin(1.1) * len * u - 0.95 * len * u * u, x = len * (0.3 * u + 0.5 * u * u * (1 - 0.25 * u)); pos.push(x, y, -w, x, y - 0.018, 0, x, y, w); } for (let i = 0; i < N; i++) { const a = i * 3; for (const q of [0, 1]) idx.push(a + q, a + q + 1, a + q + 3, a + q + 1, a + q + 4, a + q + 3); } const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx.concat(idx.slice().reverse())); q.computeVertexNormals(); return q; });
  for (let i = 0; i < n; i++) { const x = (i - n / 2) * 0.38 + 0.19, z = (i % 2) * 0.28, H = 1.75 + 0.12 * ((i * 7) % 3), p = k.group(x, 0, z, g); k.cyl(0.026, 0.042, H, 0x7aa83a, 0, H / 2, 0, p, 8);
    for (let j = 0; j < 5; j++) { const l = k.mesh(blade([0.62, 0.54, 0.68][j % 3]), [0x74b83c, 0x93cc4c][j % 2], 0, H * (0.22 + 0.145 * j), 0, 0.01, p) as THREE.Mesh; l.rotation.y = j * 2.4 + i; }
    const ear = k.group(0.06, H * 0.55, 0.05, p); ear.rotation.set(0.25, 0, -0.35); turn(k, ear, [[0.02, 0], [0.05, 0.06], [0.048, 0.18], [0.025, 0.27], [0.002, 0.3]], 0xf6cc3a, 0, 0, 0, 12); [-1, 1].forEach((s) => { const h = turn(k, ear, [[0.02, -0.02], [0.058, 0.05], [0.05, 0.13], [0.002, 0.2]], 0x8cc452, s * 0.018, 0, -0.012, 10); h.rotation.z = -s * 0.22; });
    [-0.35, 0, 0.35].forEach((a) => { const q = rod(k, p, [0, H - 0.02, 0], [Math.sin(a) * 0.2, H + 0.2, 0.03 * a], 0.01, 0xd8b860); void q; }); k.ups.push((t: number) => { p.rotation.z = 0.025 * Math.sin(t * 1.3 + i * 0.8); }); }
}
/** Maizal: la misma caña en muchos sitios (una malla por color, repetida), cada una de su alto, girada a su manera y meciéndose con el viento. */
export function cornField(k: O, spots: [number, number][], tall = 1.32) {
  const box = new THREE.Group(), n0 = k.ups.length, by = new Map<number, THREE.BufferGeometry[]>(); cornRow(k, box, { n: 1 }); k.ups.length = n0; box.updateMatrixWorld(true);
  box.traverse((o) => { const m = o as THREE.Mesh, mat = m.material as THREE.MeshToonMaterial; if (!m.isMesh || !mat?.color || (mat as THREE.Material).side === THREE.BackSide) return; const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrixWorld); for (const q of Object.keys(g.attributes)) if (q !== "position" && q !== "normal") g.deleteAttribute(q); const c = mat.color.getHex(); by.set(c, [...(by.get(c) ?? []), g]); });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), ims = [...by].map(([c, gs]) => { const im = new THREE.InstancedMesh(mergeGeometries(gs, false)!, new THREE.MeshToonMaterial({ color: c, side: THREE.DoubleSide }), spots.length); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.name = "maizal"; k.s.add(im); return im; });
  const set = (t: number) => { spots.forEach(([x, z], i) => { const r = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1; E.set(0.02 * Math.sin(t * 1.1 + z), r * 6.28, 0); Q.setFromEuler(E); const lean = 0.045 * Math.sin(t * 1.7 - x * 0.45 + z * 0.2 + r); Q.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), lean)); S.setScalar(tall * (0.88 + 0.24 * r)); M.compose(P.set(x, 0, z), Q, S); ims.forEach((im) => im.setMatrixAt(i, M)); }); ims.forEach((im) => { im.instanceMatrix.needsUpdate = true; }); }; set(0); k.ups.push(set);
}
/** Vaca: cuerpo de barril con manchas pegadas a la piel, ubre, rabo que espanta moscas y cara con morro rosa. */
export function cow(k: O, g: O, seed: number) {
  const W = 0xf8f6f0, B = 0x26262c, body = k.ball(0.5, W, 0, 0.98, 0, g); body.scale.set(1.62, 0.86, 0.82);
  const spot = (d: P3, a: number) => { const q = new THREE.SphereGeometry(0.506, 20, 7, 0, PI * 2, 0, a); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), V(d).normalize())); const m = k.mesh(q, B, 0, 0.98, 0, 0, g) as THREE.Mesh; m.scale.set(1.62, 0.86, 0.82); };
  [[[0.15, 0.35, 1], 0.42], [[-0.12, 0.62, 0.9], 0.3], [[-0.75, 0.25, 0.7], 0.34], [[0.7, 0.75, 0.35], 0.26], [[0.1, 0.45, -1], 0.42], [[-0.65, 0.5, -0.6], 0.36], [[-0.95, 0.35, 0.1], 0.3]].forEach(([d, a]) => spot(d as P3, a as number));
  [[-0.52, 0.22], [-0.52, -0.22], [0.5, 0.22], [0.5, -0.22]].forEach(([x, z]) => { beastLeg(k, g, x, 0.86, z, 0.86, 0.145, W, B, 0.98); });
  k.ball(0.15, 0xffb0b8, -0.28, 0.6, 0, g).scale.set(1.2, 0.8, 1); const tail = k.group(-0.79, 1.12, 0, g); pipe(k, tail, [[0, 0, 0], [-0.08, -0.12, 0], [-0.07, -0.36, 0], [-0.09, -0.5, 0]], 0.022, W, 0.014, 12); k.ball(0.055, B, -0.09, -0.54, 0, tail).scale.y = 1.5;
  const h = k.group(0.88, 1.3, 0, g); k.ball(0.2, W, 0, 0, 0, h).scale.set(1.15, 1, 0.92); rod(k, g, [0.62, 1.08, 0], [0.86, 1.24, 0], 0.15, W, 0); const mz = k.group(0.17, -0.1, 0, h), ears: O[] = []; k.ball(0.15, 0xffb0b8, 0, 0, 0, mz).scale.set(0.95, 0.75, 1.12); [-1, 1].forEach((s) => { k.ball(0.018, 0xc8687a, 0.135, 0.02, s * 0.05, mz); const e = k.ball(0.07, B, -0.06, 0.1, s * 0.22, h); e.scale.set(0.6, 0.55, 1.35); ears.push(e); pipe(k, h, [[-0.02, 0.17, s * 0.1], [0.0, 0.24, s * 0.17], [0.03, 0.31, s * 0.16]], 0.026, 0xeadbb0, 0.008, 8); });
  eyes(k, h, 0.13, 0.06, 0, 0.05, 0.1, true); const pt = k.mesh(new THREE.SphereGeometry(0.203, 14, 10, 1.9, 1.3, 0.5, 1.1), B, 0, 0, 0, 0, h) as THREE.Mesh; pt.scale.set(1.15, 1, 0.92);
  h.rotation.y = -0.42; const bell = k.group(0.8, 1.0, 0.09, g); turn(k, bell, [[0.001, -0.11], [0.066, -0.12], [0.08, -0.12], [0.062, -0.08], [0.05, -0.02], [0.03, 0], [0.001, 0]], 0xf2c23a, 0, 0, 0, 14); k.ball(0.022, 0x8a6420, 0, -0.125, 0, bell);
  k.ups.push((t: number) => { const q = still(), chew = q < 1 ? Math.max(0, Math.min(1, 2.2 * Math.sin(t * 0.9 + seed) + 0.9)) : 1; h.rotation.z = q * 0.1 * Math.sin(t * 1.1 + seed); mz.position.z = 0.02 * chew * Math.sin(t * 5.5 + seed); bell.rotation.x = q * 0.16 * Math.sin(t * 2.2 + seed) + (q < 1 ? 0.3 * wild(t, seed + 7).tail : 0); tail.rotation.x = q < 1 ? 0.75 * wild(t, seed + 3).tail : 0.45 * Math.sin(t * 2.6 + seed); });   // rumia a ratos y se espanta las moscas
  turnsTo(k, h, 1.0, { ears });
}
/** Alce: joroba, patas largas, papada, morro caído y cuernas de pala con sus puntas. 2,1 m con la cornamenta. */
export function moose(k: O, g: O) {
  const c = 0x7a5232, d = 0x4a3020, body = k.ball(0.55, c, -0.08, 1.2, 0, g); body.scale.set(1.45, 0.86, 0.8); const hump = k.ball(0.4, tint(c, 0.92), 0.42, 1.42, 0, g); hump.scale.set(1.05, 0.95, 0.85);
  [[-0.6, 0.24], [-0.6, -0.24], [0.48, 0.24], [0.48, -0.24]].forEach(([x, z]) => { beastLeg(k, g, x, 1.06, z, 1.06, 0.15, tint(c, 1.1), INK, 0.78); });
  k.ball(0.07, d, -0.86, 1.25, 0, g); rod(k, g, [0.55, 1.4, 0], [0.95, 1.62, 0], 0.22, c, 0); const h = k.group(1.0, 1.66, 0, g);
  k.ball(0.2, c, 0, 0.02, 0, h).scale.set(1.1, 1, 0.9); const m = k.mesh(new THREE.CapsuleGeometry(0.13, 0.26, 6, 16), c, 0.22, -0.1, 0, 0.03, h) as THREE.Mesh; m.rotation.z = PI / 2 - 0.42; k.ball(0.15, tint(c, 1.18), 0.38, -0.2, 0, h).scale.set(0.95, 0.9, 1.05); [-1, 1].forEach((s) => k.ball(0.022, INK, 0.505, -0.16, s * 0.055, h));
  pipe(k, h, [[0.02, -0.14, 0], [0.03, -0.3, 0], [0.0, -0.4, 0]], 0.05, d, 0.015, 8); eyes(k, h, 0.12, 0.08, 0, 0.05, 0.1, true); const ears = [-1, 1].map((s) => { const e = k.ball(0.06, c, -0.1, 0.13, s * 0.2, h); e.scale.set(0.6, 0.7, 1.5); return e; });
  const pal: Rnd[] = [[0, 0, 0.02], [0.1, -0.03, 0.03], [0.34, 0.06, 0.05], [0.62, 0.12, 0.03], [0.68, 0.24, 0.02], [0.56, 0.23, 0.03], [0.57, 0.36, 0.02], [0.45, 0.28, 0.03], [0.42, 0.42, 0.02], [0.32, 0.29, 0.03], [0.26, 0.4, 0.02], [0.19, 0.22, 0.04], [0.06, 0.08, 0.03]];
  [-1, 1].forEach((s) => { const a = cut(k, h, pal, 0.06, 0xe2c88e, -0.04, 0.17, s * 0.08, 0.02); a.scale.setScalar(1.35); if (s > 0) a.rotation.y = -PI / 2 * 0.86; else a.rotation.y = PI / 2 * 0.86; });
  k.ups.push((t: number) => { h.rotation.z = still() * 0.06 * Math.sin(t * 1.3); h.rotation.y = still() * 0.1 * Math.sin(t * 0.7); });
  turnsTo(k, h, 0.95, { ears });
}
/** Caimán: cuerpo bajo con cresta, cola que se ondula, morro largo con dientes y ojos arriba. */
export function gator(k: O, g: O) {
  const c = 0x5c8a34, d = 0x3f6626, y = 0.24, body = k.ball(0.32, c, 0, y, 0, g); body.scale.set(2.3, 0.72, 1.1); k.ball(0.28, 0xd9dd9a, 0, y - 0.06, 0, g).scale.set(2.4, 0.6, 1.05);
  for (let i = 0; i < 6; i++) [-0.09, 0.09].forEach((z) => { const s = k.mesh(new THREE.ConeGeometry(0.05, 0.09, 5), d, -0.5 + i * 0.2, y + 0.2 + 0.03 * Math.sin(i), z, 0.012, g); void s; });
  [[-0.42, 1], [-0.42, -1], [0.42, 1], [0.42, -1]].forEach(([x, s]) => { rod(k, g, [x, y - 0.04, s * 0.28], [x + 0.06, 0.07, s * 0.42], 0.065, c); const f = k.ball(0.08, c, x + 0.1, 0.045, s * 0.44, g); f.scale.set(1.3, 0.5, 1); [-0.04, 0.02, 0.08].forEach((q) => k.ball(0.018, 0xf6f2dc, x + 0.19, 0.03, s * 0.44 + (q - 0.02) * s, g)); });
  const tail = k.group(-0.6, y, 0, g); pipe(k, tail, [[0.05, 0, 0], [-0.35, -0.03, 0.05], [-0.75, -0.09, -0.06], [-1.15, -0.14, 0.05]], 0.2, c, 0.03, 20, 0.028); for (let i = 0; i < 5; i++) k.mesh(new THREE.ConeGeometry(0.045, 0.1, 5), d, -0.1 - i * 0.2, 0.2 - i * 0.055, 0.02, 0.01, tail);
  const h = k.group(0.68, y + 0.02, 0, g); k.ball(0.25, c, 0, 0, 0, h).scale.set(1.1, 0.75, 1.05); const up = k.group(0.1, 0.02, 0, h); cut(k, up, [[0, -0.03, 0.02], [0.72, -0.03, 0.05], [0.76, 0.06, 0.05], [0.5, 0.07, 0.05], [0.05, 0.16, 0.06]], 0.3, c, 0, 0, 0, 0.05); const lo = cut(k, h, [[0.05, -0.15, 0.04], [0.76, -0.1, 0.05], [0.78, -0.03, 0.02], [0.05, -0.03, 0.02]], 0.27, 0xd9dd9a, 0.1, 0, 0, 0.04); void lo;
  for (let i = 0; i < 7; i++) [-1, 1].forEach((s) => { const q = k.mesh(new THREE.ConeGeometry(0.018, 0.05, 6), 0xffffff, 0.18 + i * 0.09, -0.045, s * 0.145, 0.006, up) as THREE.Mesh; q.rotation.x = PI; }); [-1, 1].forEach((s) => { k.ball(0.022, d, 0.72, 0.065, s * 0.05, up); k.ball(0.07, c, 0.06, 0.17, s * 0.11, h); k.ball(0.052, 0xfff3a8, 0.1, 0.19, s * 0.115, h); const p = k.ball(0.026, INK, 0.14, 0.195, s * 0.12, h); p.scale.y = 1.6; });
  k.ups.push((t: number) => { tail.rotation.y = 0.22 * Math.sin(t * 1.7); const u = (t % 3.6) / 3.6; up.rotation.z = still() < 1 ? (u < 0.55 ? 0.3 * Math.pow(u / 0.55, 0.7) : u < 0.585 ? 0.3 * (1 - (u - 0.55) / 0.035) : 0) : Math.max(0, Math.sin(t * 0.9)) * 0.22; });   // la abre poco a poco y… ¡zas!
  turnsTo(k, h, 0.45, { temper: "stern" });
}

// ------------------------------------------------------------------------------------------------ vehículos y máquinas
const wheelAt = (k: O, g: O, x: number, y: number, z: number, R: number, w: number, rim = CHROME) => { const s = z >= 0 ? 1 : -1, t = k.mesh(memo(`w${R}|${w}`, () => new THREE.LatheGeometry(([[0.001, -w / 2 + 0.03], [R * 0.7, -w / 2], [R * 0.93, -w / 2 + 0.01], [R, -w / 4], [R, w / 4], [R * 0.93, w / 2 - 0.01], [R * 0.7, w / 2], [0.001, w / 2 - 0.03]] as [number, number][]).map(([a, b]) => new THREE.Vector2(a, b)), 26)), 0x2a2b31, x, y, z, 0.03, g) as THREE.Mesh; t.rotation.x = PI / 2; k.cyl(R * 0.56, R * 0.56, 0.03, rim, 0, s * (w / 2 - 0.02), 0, t, 20); k.cyl(R * 0.16, R * 0.2, 0.05, tint(rim, 0.7), 0, s * (w / 2 + 0.004), 0, t, 12); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; k.cyl(R * 0.05, R * 0.05, 0.02, 0x4a4e58, Math.cos(a) * R * 0.38, s * (w / 2), Math.sin(a) * R * 0.38, t, 8); } return t; };
/** Camión de comida: furgón de panel con la ventana abierta (dentro se ve la cocina), toldo a rayas, mostrador, carta y farolillos. */
export function foodTruck(A: O, k: O, g: O, o: O) {
  const c = hex(o.c, 0xffd23a), d = tint(c, 0.8), W = 2.2, hw = W / 2, wx0 = -1.6, wx1 = 0.8, wy0 = 1.42, wy1 = 2.36;
  // caja con el hueco de la ventana de verdad: cuatro trozos alrededor
  const wall = (x0: number, x1: number, y0: number, y1: number) => k.box(x1 - x0, y1 - y0, 0.08, c, (x0 + x1) / 2, (y0 + y1) / 2, hw - 0.04, 0.01, g);
  const open = o.cook === false, bx = (wx0 + wx1) / 2, by = (wy0 + wy1) / 2, ww = wx1 - wx0, wh = wy1 - wy0; void wall;
  if (!open) { cut(k, g, [[-2.7, 0.42, 0.06], [2.62, 0.42, 0.06], [2.62, 2.86, 0.1], [-2.7, 2.86, 0.18]], W - 0.1, c, 0, 0, -0.05, 0.06); k.box(ww + 0.12, wh + 0.12, 0.05, INK, bx, by, hw - 0.09, 0.02, g); const inn = k.box(ww, wh, 0.03, 0xffe9b8, bx, by, hw - 0.068, 0.01, g); inn.material = A.T(0xffe9b8, 0.3); }
  else {   // la ventana, de verdad un hueco, con su cocina iluminada dentro (1-1-2027: era un panel liso pintado en la chapa y quien cocinaba salía por delante)
    const sh = softShape([[-2.7, 0.42, 0.06], [2.62, 0.42, 0.06], [2.62, 2.86, 0.1], [-2.7, 2.86, 0.18]]), H = new THREE.Path(); H.moveTo(wx0, wy0); H.lineTo(wx0, wy1); H.lineTo(wx1, wy1); H.lineTo(wx1, wy0); H.closePath(); sh.holes.push(H); k.mesh(slab(sh, W - 0.1, 0.045), c, 0, 0, -0.05, 0.03, g);
    k.box(ww + 0.3, wh + 0.3, 0.05, c, bx, by, -hw + 0.06, 0, g); const kt = k.group(0, 0, 0, g) /* encendida de noche */, warm = (m: O, e = 0.34) => { m.material = A.T((m.material as O).color.getHex(), e); return m; }, zb = hw - 1.05;
    warm(k.box(ww + 0.02, wh + 0.02, 0.04, 0xffdf9e, bx, by, zb, 0, kt)); [wx0 + 0.012, wx1 - 0.012].forEach((x) => warm(k.box(0.024, wh, 0.98, 0xf2c983, x, by, hw - 0.55, 0, kt), 0.2)); warm(k.box(ww, 0.024, 0.98, 0xf8d694, bx, wy1 - 0.012, hw - 0.55, 0, kt), 0.3); k.box(ww, 0.03, 0.98, 0xc9ced8, bx, wy0 + 0.012, hw - 0.55, 0, kt);
    // al fondo: campana, sartén colgada, comandas pinchadas y dos baldas
    k.box(0.72, 0.2, 0.2, STEEL, wx1 - 0.5, wy1 - 0.14, zb + 0.13, 0.014, kt); k.box(0.34, 0.16, 0.14, CHROME, wx1 - 0.5, wy1 - 0.02, zb + 0.1, 0.01, kt); [0, 1, 2].forEach((i) => { const p = k.box(0.1, 0.15, 0.012, [0xffffff, 0xfff3b0, 0xffffff][i], wx0 + 0.2 + i * 0.15, wy0 + 0.34 - 0.02 * (i % 2), zb + 0.03, 0.008, kt); p.rotation.z = 0.06 * (i - 1); });
    k.box(ww * 0.52, 0.03, 0.13, WOOD, wx0 + ww * 0.28, wy0 + 0.56, zb + 0.08, 0.008, kt); for (let i = 0; i < 6; i++) k.cyl(0.045, 0.045, 0.14 + 0.03 * (i % 2), [0xd6262e, 0xf0a52a, 0x3a9a4a, 0xf6f6f2, 0x7a4ac0][i % 5], wx0 + 0.16 + i * 0.19, wy0 + 0.65 + 0.015 * (i % 2), zb + 0.08, kt, 10); shopLight(kt); }
  // dentro: balda con botes, campana y quien cocina
  if (!open) k.box(wx1 - wx0 - 0.1, 0.03, 0.08, WOOD, (wx0 + wx1) / 2, 2.12, hw - 0.02, 0.005, g); for (let i = open ? 7 : 0; i < 7; i++) k.cyl(0.05, 0.05, 0.14, [0xd6262e, 0xf0a52a, 0x3a9a4a, 0xf6f6f2, 0x7a4ac0][i % 5], wx0 + 0.24 + i * 0.3, 2.21, hw - 0.02, g, 10);
  if (o.cook !== false) { const ck = k.group(-0.2, 1.42, hw - 0.03, g); k.box(0.42, 0.34, 0.09, 0xffffff, 0, 0.13, 0, 0.05, ck); k.ball(0.15, 0xc98a5a, 0, 0.42, 0, ck).scale.z = 0.5; k.cyl(0.13, 0.14, 0.09, 0xffffff, 0, 0.55, 0, ck, 14).scale.z = 0.5; k.ball(0.14, 0xffffff, 0, 0.62, 0, ck).scale.set(1.1, 0.7, 0.5); [-1, 1].forEach((s) => { k.ball(0.032, 0xffffff, s * 0.055, 0.45, 0.062, ck); k.ball(0.016, INK, s * 0.055, 0.45, 0.092, ck); }); k.box(0.1, 0.02, 0.02, 0x7a2a2a, 0, 0.36, 0.074, 0.004, ck); k.ups.push((t: number) => { ck.position.x = -0.2 + 0.35 * Math.sin(t * 0.8); ck.rotation.z = 0.05 * Math.sin(t * 3.1); }); }
  // toldo festoneado a rayas
  const aw = k.group((wx0 + wx1) / 2, wy1 + 0.08, hw, g); aw.rotation.x = 0.5; const n = 8, q = (wx1 - wx0 + 0.3) / n; for (let i = 0; i < n; i++) { const x = -(wx1 - wx0 + 0.3) / 2 + (i + 0.5) * q, cc = i % 2 ? 0xffffff : 0xd6262e; k.box(q + 0.004, 0.035, 0.72, cc, x, 0, 0.36, 0.004, aw); const f = k.cyl(q / 2, q / 2, 0.035, cc, x, 0, 0.72, aw, 16); f.scale.z = 0.55; }
  k.box(wx1 - wx0 + 0.2, 0.06, 0.36, CHROME, (wx0 + wx1) / 2, wy0 - 0.04, hw + 0.16, 0.015, g); [-1.3, 0.45].forEach((x) => { k.cyl(0.045, 0.05, 0.17, 0xd6262e, x, wy0 + 0.075, hw + 0.17, g, 12); k.cyl(0.045, 0.05, 0.17, 0xf0b52a, x + 0.13, wy0 + 0.075, hw + 0.17, g, 12); }); k.box(0.2, 0.09, 0.14, 0xf6f6f2, -0.1, wy0 + 0.035, hw + 0.17, 0.02, g); k.ball(0.09, 0xe0a050, 0.12, wy0 + 0.05, hw + 0.17, g).scale.y = 0.6;
  // cabina, morro, luces, parachoques, franja, puerta y techo
  cut(k, g, [[2.5, 0.42, 0.05], [3.62, 0.42, 0.08], [3.66, 1.18, 0.12], [3.24, 1.3, 0.1], [2.98, 2.24, 0.14], [2.5, 2.4, 0.05]], W - 0.24, c, 0, 0, 0, 0.09); [hw - 0.115, -(hw - 0.115)].forEach((z) => { const s = Math.sign(z), sh = new THREE.ShapeGeometry(softShape([[2.68, 1.36, 0.05], [3.12, 1.36, 0.05], [2.9, 2.1, 0.08], [2.68, 2.1, 0.05]])); const f = k.mesh(sh, INK, 0, 0, z + s * 0.004, 0, g) as THREE.Mesh, gl = k.mesh(new THREE.ShapeGeometry(softShape([[2.715, 1.395, 0.04], [3.07, 1.395, 0.04], [2.875, 2.065, 0.07], [2.715, 2.065, 0.04]])), 0x86c5ea, 0, 0, z + s * 0.009, 0, g) as THREE.Mesh; if (s < 0) [f, gl].forEach((m) => { m.material = sided(m.material, THREE.BackSide); }); });
  const ws = k.box(0.03, 0.78, W - 0.5, 0x86c5ea, 3.13, 1.78, 0, 0.03, g); ws.rotation.z = 0.265; [-1, 1].forEach((s) => { const r = k.cyl(0.14, 0.15, 0.06, CHROME, 3.66, 0.86, s * 0.78, g, 20); r.rotation.z = -PI / 2; const l = k.ball(0.11, 0xfff4c2, 3.69, 0.86, s * 0.78, g); l.scale.x = 0.4; l.material = A.T(0xfff4c2, 0.35); k.box(0.05, 0.3, 0.14, 0xe0242c, -2.71, 0.9, s * 0.9, 0.02, g); }); k.box(0.04, 0.24, 0.9, 0x24252b, 3.655, 0.84, 0, 0.02, g); [-0.06, 0.03].forEach((y) => k.box(0.03, 0.03, 0.82, CHROME, 3.68, 0.84 + y, 0, 0.006, g)); [3.68, -2.74].forEach((x) => k.box(0.16, 0.18, W - 0.1, CHROME, x, 0.48, 0, 0.05, g));
  k.box(5.1, 0.14, 0.02, 0xd6262e, -0.05, 1.12, hw - 0.095, 0.004, g); k.box(5.1, 0.14, 0.02, 0xd6262e, -0.05, 1.12, -hw + 0.0, 0.004, g); k.box(0.62, 1.5, 0.02, d, 1.7, 1.3, hw - 0.096, 0.03, g); k.box(0.06, 0.16, 0.05, CHROME, 1.5, 1.3, hw - 0.07, 0.015, g);
  k.box(0.7, 0.18, 0.6, STEEL, -1.7, 2.95, -0.2, 0.03, g); k.cyl(0.12, 0.12, 0.3, STEEL, 0.3, 3.0, -0.3, g, 14); k.cyl(0.19, 0.19, 0.05, CHROME, 0.3, 3.17, -0.3, g, 14);
  const tx = String(o.text ?? ""), m = o.menu ?? (tx ? [/\$/.test(tx) ? tx : `${tx.split(" ").slice(0, 2).join(" ")} $8`, "COMBO $12"] : ["TACOS $5", "FRIES $4"]); tag(A, k, g, m, 0.46, 0.6, "#20222b", "#ffe9a0", 1.12, 1.86, hw - 0.085); if (o.text) tag(A, k, g, [o.text], 2.6, 0.36, "#d6262e", "#ffffff", 0.2, 2.64, hw - 0.085);
  [[-1.75, 1], [-1.75, -1], [2.95, 1], [2.95, -1]].forEach(([x, s]) => { const a = k.cyl(0.52, 0.52, 0.06, 0x24252b, x, 0.46, s * (hw - 0.14), g, 24); a.rotation.x = PI / 2; wheelAt(k, g, x, 0.42, s * (hw - 0.12), 0.42, 0.3); });
}
/** Autobús de gira: carrocería redondeada, lunas grandes con reflejo, bodegas, puerta, retrovisores de oreja y banda de color. */
export function tourBus(A: O, k: O, g: O, o: O) {
  const c = hex(o.c, 0xd6262e), W = 2.5, hw = W / 2, F = 4, B = -4;
  cut(k, g, [[B, 0.42, 0.14], [F, 0.42, 0.14], [F + 0.06, 1.4, 0.2], [F - 0.28, 2.98, 0.34], [B, 2.98, 0.24]], W, c, 0, 0, 0, 0.12); k.box(7.4, 0.3, W - 0.4, 0x24252b, 0, 0.45, 0, 0.02, g);
  [1, -1].forEach((s) => { const z = s * (hw + 0.002), P = (pts: Rnd[], col: number, l: number) => { const m = k.mesh(new THREE.ShapeGeometry(softShape(pts)), col, 0, 0, z + s * l, 0, g) as THREE.Mesh; if (s < 0) m.material = sided(m.material, THREE.BackSide); };
    P([[B + 0.22, 1.78, 0.1], [F - 0.2, 1.78, 0.1], [F - 0.34, 2.72, 0.14], [B + 0.22, 2.72, 0.12]], INK, 0.004); for (let i = 0; i < 6; i++) { const x0 = B + 0.3 + i * 1.22, x1 = Math.min(F - 0.34, x0 + 1.12); P([[x0, 1.85, 0.06], [x1, 1.85, 0.06], [i === 5 ? x1 - 0.08 : x1, 2.65, 0.08], [x0, 2.65, 0.08]], 0x7fc0e6, 0.008); P([[x0 + 0.3, 1.87, 0.01], [x0 + 0.44, 1.87, 0.01], [x0 + 0.8, 2.63, 0.01], [x0 + 0.66, 2.63, 0.01]], 0xd9f1ff, 0.012); }
    P([[B + 0.05, 1.42, 0.02], [F, 1.42, 0.02], [F - 0.02, 1.6, 0.02], [B + 0.05, 1.6, 0.02]], hex(o.c2, 0xffd23a), 0.005); [-1.9, -0.5, 0.9].forEach((x) => { P([[x, 0.62, 0.05], [x + 1.24, 0.62, 0.05], [x + 1.24, 1.24, 0.05], [x, 1.24, 0.05]], tint(c, 0.72), 0.004); P([[x + 0.03, 0.65, 0.04], [x + 1.21, 0.65, 0.04], [x + 1.21, 1.21, 0.04], [x + 0.03, 1.21, 0.04]], tint(c, 0.93), 0.007); });
    pipe(k, g, [[F - 0.3, 2.7, s * (hw - 0.1)], [F + 0.18, 2.78, s * (hw + 0.1)], [F + 0.24, 2.45, s * (hw + 0.13)]], 0.035, INK); k.box(0.1, 0.42, 0.2, INK, F + 0.24, 2.22, s * (hw + 0.13), 0.04, g); });
  k.box(0.03, 1.18, W - 0.36, INK, F - 0.1, 2.1, 0, 0.05, g).rotation.z = 0.165; k.box(0.03, 1.08, W - 0.48, 0x7fc0e6, F - 0.08, 2.1, 0, 0.05, g).rotation.z = 0.165;
  [-1, 1].forEach((s) => { const l = k.ball(0.13, 0xfff4c2, F + 0.05, 0.98, s * 0.92, g); l.scale.x = 0.4; l.material = A.T(0xfff4c2, 0.35); k.box(0.05, 0.4, 0.16, 0xe0242c, B - 0.005, 1.1, s * 1.02, 0.02, g); }); [F + 0.05, B - 0.02].forEach((x) => k.box(0.16, 0.24, W - 0.06, 0x3a3c44, x, 0.56, 0, 0.06, g));
  [[-2.7, 1], [-2.7, -1], [2.75, 1], [2.75, -1]].forEach(([x, s]) => { const a = k.cyl(0.58, 0.58, 0.05, 0x24252b, x, 0.5, s * (hw - 0.015), g, 26); a.rotation.x = PI / 2; wheelAt(k, g, x, 0.46, s * (hw - 0.1), 0.46, 0.28); });
  if (o.text) tag(A, k, g, [o.text], 4.6, 0.42, "#" + c.toString(16).padStart(6, "0"), "#ffffff", -0.5, 1.11, hw + 0.018);
}
/** Tractor: capó con parrilla y faros, cabina con montantes y techo, guardabarros, ruedas con tacos y tubo de escape. */
export function tractor(A: O, k: O, g: O, o: O) {
  const c = hex(o.c, 0x3a9a4a); cut(k, g, [[-0.35, 0.72, 0.04], [1.3, 0.72, 0.06], [1.34, 1.32, 0.1], [0.2, 1.46, 0.12], [-0.35, 1.42, 0.04]], 0.72, c, 0, 0, 0, 0.07); k.box(1.7, 0.22, 0.4, 0x24252b, 0.3, 0.66, 0, 0.03, g);
  k.box(0.04, 0.44, 0.52, 0x24252b, 1.335, 1.02, 0, 0.02, g); [-0.14, -0.05, 0.04, 0.13].forEach((y) => k.box(0.03, 0.025, 0.46, CHROME, 1.36, 1.02 + y, 0, 0.005, g)); [-1, 1].forEach((s) => { const l = k.ball(0.075, 0xfff4c2, 1.34, 1.25, s * 0.24, g); l.scale.x = 0.5; l.material = A.T(0xfff4c2, 0.35); k.box(1.0, 0.05, 0.02, 0xffd23a, 0.6, 1.2, s * 0.362, 0.004, g); });
  // cabina: suelo, montantes, techo y asiento con volante
  const X0 = -1.05, X1 = -0.12; k.box(1.0, 0.1, 0.96, c, -0.58, 1.18, 0, 0.02, g); [[X0, 0.43], [X0, -0.43], [X1, 0.43], [X1, -0.43]].forEach(([x, z]) => rod(k, g, [x, 1.2, z], [x * 0.96, 2.32, z * 0.94], 0.035, INK)); cut(k, g, [[-1.2, 2.32, 0.04], [0.02, 2.32, 0.04], [-0.02, 2.46, 0.08], [-1.14, 2.46, 0.08]], 1.06, c, 0, 0, 0, 0.05);
  k.box(0.36, 0.1, 0.42, INK, -0.72, 1.5, 0, 0.03, g); k.box(0.1, 0.44, 0.42, INK, -0.92, 1.72, 0, 0.03, g); rod(k, g, [-0.3, 1.3, 0], [-0.42, 1.68, 0], 0.022, INK); const st = k.mesh(new THREE.TorusGeometry(0.15, 0.02, 8, 20), INK, -0.43, 1.7, 0, 0.015, g) as THREE.Mesh; st.rotation.set(0, PI / 2, 0); st.rotation.x = 0.5;
  pane(k, g, 0.84, 0.9, -0.59, 1.78, 0.42);
  [-1, 1].forEach((s) => { const z = s * 0.72, big = wheelAt(k, g, -0.62, 0.74, z, 0.74, 0.38, 0xffd23a); for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2, t = k.box(0.09, 0.4, 0.1, 0x2a2b31, Math.cos(a) * 0.745, 0, Math.sin(a) * 0.745, 0.01, big); t.rotation.set(0.28 * (i % 2 ? 1 : -1), -a, 0); } wheelAt(k, g, 0.95, 0.42, s * 0.6, 0.42, 0.24, 0xffd23a); const f = k.mesh(new THREE.TorusGeometry(0.84, 0.05, 8, 26, PI * 0.8), c, -0.62, 0.74, z, 0.02, g) as THREE.Mesh; f.rotation.z = 0.32; f.scale.z = 4.2; });
  rod(k, g, [0.72, 1.36, 0.2], [0.72, 1.98, 0.2], 0.045, STEEL); const cap = k.cyl(0.06, 0.05, 0.08, STEEL, 0.75, 2.02, 0.2, g, 10); cap.rotation.z = -0.4;
}
/** Excavadora: orugas con ruedas, contrapeso, cabina con lunas y brazo articulado con sus cilindros y cazo de dientes. */
export function excavator(k: O, g: O, o: O) {
  const Y = hex(o.c, 0xffb02a), D = 0x2a2b31; [-0.66, 0.66].forEach((z) => { cut(k, g, [[-1.35, 0.0, 0.26], [1.35, 0.0, 0.26], [1.35, 0.62, 0.3], [-1.35, 0.62, 0.3]], 0.42, D, 0, 0, z, 0.05); for (let i = 0; i < 5; i++) { const w = k.cyl(i % 4 ? 0.13 : 0.2, i % 4 ? 0.13 : 0.2, 0.46, 0x6a6e78, -1.05 + i * 0.525, i % 4 ? 0.2 : 0.31, z, g, 16); w.rotation.x = PI / 2; } for (let i = 0; i < 9; i++) k.box(0.1, 0.05, 0.44, 0x44474f, -1.12 + i * 0.28, 0.62, z, 0.01, g); });
  k.cyl(0.5, 0.56, 0.2, D, 0, 0.7, 0, g, 22); cut(k, g, [[-1.35, 0.82, 0.12], [0.75, 0.82, 0.06], [0.75, 1.3, 0.06], [-0.2, 1.42, 0.1], [-1.28, 1.52, 0.16]], 1.5, Y, 0, 0, 0, 0.08); k.box(0.06, 0.3, 1.0, D, -1.34, 1.14, 0, 0.02, g);
  cut(k, g, [[-0.25, 1.3, 0.04], [0.72, 1.3, 0.05], [0.82, 1.78, 0.06], [0.6, 2.42, 0.12], [-0.25, 2.42, 0.1]], 0.72, Y, 0, 0, 0.36, 0.06); k.mesh(new THREE.ShapeGeometry(softShape([[-0.14, 1.5, 0.05], [0.62, 1.5, 0.05], [0.7, 1.78, 0.05], [0.52, 2.3, 0.08], [-0.14, 2.3, 0.06]])), D, 0, 0, 0.724, 0, g); k.mesh(new THREE.ShapeGeometry(softShape([[-0.1, 1.54, 0.04], [0.59, 1.54, 0.04], [0.66, 1.78, 0.04], [0.49, 2.26, 0.07], [-0.1, 2.26, 0.05]])), 0x86c5ea, 0, 0, 0.729, 0, g); k.mesh(new THREE.ShapeGeometry(softShape([[0.0, 1.56, 0.01], [0.14, 1.56, 0.01], [0.36, 2.24, 0.01], [0.22, 2.24, 0.01]])), 0xd9f1ff, 0, 0, 0.733, 0, g);
  // brazo: pluma, balancín, cazo; todo unido por sus bulones
  const arm = k.group(0.62, 1.12, -0.34, g); cut(k, arm, [[0, -0.14, 0.08], [0.2, -0.12, 0.05], [1.0, 1.3, 0.2], [2.1, 1.42, 0.06], [2.1, 1.68, 0.08], [0.86, 1.62, 0.25], [-0.1, 0.12, 0.1]], 0.26, Y, 0, 0, 0, 0.03); cut(k, arm, [[1.95, 1.72, 0.08], [2.22, 1.78, 0.08], [2.62, 0.2, 0.06], [2.44, 0.12, 0.06]], 0.22, Y, 0, 0, 0, 0.03);
  rod(k, arm, [0.35, 0.05, 0], [1.05, 1.22, 0], 0.05, CHROME); rod(k, arm, [1.2, 1.72, 0], [2.02, 1.86, 0], 0.05, CHROME); rod(k, arm, [2.3, 1.2, 0.14], [2.66, 0.38, 0.14], 0.035, CHROME); [[0.02, 0], [2.08, 1.62], [2.52, 0.2]].forEach(([x, y]) => { const b = k.cyl(0.07, 0.07, 0.32, D, x, y, 0, arm, 14); b.rotation.x = PI / 2; });
  const bk = k.group(2.54, 0.16, 0, arm); cut(k, bk, [[-0.14, 0.12, 0.05], [0.2, 0.16, 0.05], [0.3, -0.16, 0.08], [0.16, -0.5, 0.14], [-0.2, -0.56, 0.1], [-0.44, -0.4, 0.03], [-0.3, -0.36, 0.06], [-0.06, -0.3, 0.12], [0.06, -0.1, 0.1]], 0.62, 0x6a6e78, 0, 0, 0, 0.03); [-0.22, -0.07, 0.08, 0.23].forEach((z) => { const t = k.mesh(new THREE.ConeGeometry(0.045, 0.16, 4), CHROME, -0.48, -0.42, z, 0.012, bk) as THREE.Mesh; t.rotation.z = PI / 2 + 0.3; });
}
/** Lancha: casco con proa afilada, franja, parabrisas, asientos y motor fueraborda. Va a lo largo de z, con la proa en +z. */
export function motorBoat(k: O, g: O, c: number, c2: number) {
  const L = 3.6, N = 18, M = 9, pos: number[] = [], idx: number[] = [], hull = (u: number) => ({ w: 0.7 * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, (u - 0.42) / 0.58), 2.2)), 0.75) + 0.001, sheer: 0.62 + 0.16 * Math.pow(u, 2.4), keel: 0.02 + 0.42 * Math.pow(Math.max(0, (u - 0.7) / 0.3), 2.2) });
  for (let i = 0; i <= N; i++) { const u = i / N, { w, sheer, keel } = hull(u), z = -L / 2 + L * u; for (let j = 0; j <= M; j++) { const v = j / M, a = (v - 0.5) * PI, s = Math.sin(a), f = Math.pow(Math.abs(s), 0.62) * Math.sign(s); pos.push(w * f, keel + (sheer - keel) * Math.pow(Math.abs(s), 2.4), z); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + 1, q = a + M + 1, d = q + 1; idx.push(a, b, q, b, d, q); } const c0 = pos.length / 3; for (let j = 0; j <= M; j++) pos.push(pos[j * 3], pos[j * 3 + 1], pos[j * 3 + 2]); for (let j = 1; j < M; j++) idx.push(c0, c0 + j + 1, c0 + j);
  const h = new THREE.BufferGeometry(); h.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); h.setIndex(idx); h.computeVertexNormals(); k.mesh(h, c, 0, 0, 0, 0.03, g);
  // cubierta: borda, bañera oscura y franja de color
  const deck = (k0: number, y: number, col: number, u0: number, u1: number, lift: number) => { const s = new THREE.Shape(), n = 16, w = (u: number) => Math.max(0.001, hull(u).w * k0); for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * (i / n), x = w(u), z = -L / 2 + L * u; if (!i) s.moveTo(x, -z); else s.lineTo(x, -z); } for (let i = n; i >= 0; i--) { const u = u0 + (u1 - u0) * (i / n); s.lineTo(-w(u), -(-L / 2 + L * u)); } s.closePath(); const q = new THREE.ShapeGeometry(s); q.rotateX(-PI / 2); const p = q.attributes.position; for (let i = 0; i < p.count; i++) { const u = (p.getZ(i) + L / 2) / L; p.setY(i, y + (hull(Math.min(1, Math.max(0, u))).sheer - 0.62) + lift); } q.computeVertexNormals(); return k.mesh(q, col, 0, 0, 0, 0, g); };
  deck(1.0, 0.615, tint(c, 0.94), 0, 1, 0); deck(0.8, 0.615, 0x6a4428, 0.05, 0.62, 0.006); [-1, 1].forEach((s) => { const pts: P3[] = []; for (let i = 0; i <= 12; i++) { const u = i / 12, q = hull(u); pts.push([s * (q.w + 0.012), q.sheer - 0.09, -L / 2 + L * u]); } pipe(k, g, pts, 0.045, c2, 0.02, 30, 0.012); const top = pts.map(([x, y, z]) => [x, y + 0.09, z] as P3); pipe(k, g, top.slice(0, 13), 0.03, CHROME, 0.03, 24, 0.012); });
  [[-0.32, -0.55], [0.32, -0.55]].forEach(([x, z]) => { k.box(0.44, 0.14, 0.42, 0xf4f0e6, x, 0.72, z, 0.05, g); k.box(0.44, 0.42, 0.12, c2, x, 0.94, z - 0.2, 0.05, g); }); k.box(1.0, 0.3, 0.16, tint(c, 0.94), 0, 0.74, 0.36, 0.05, g); const st = k.mesh(new THREE.TorusGeometry(0.13, 0.018, 8, 20), INK, 0.3, 0.92, 0.2, 0.012, g) as THREE.Mesh; st.rotation.x = -0.6;
  { const n = 10, pos: number[] = [], idx: number[] = []; for (let i = 0; i <= n; i++) { const a = -1.15 + (2.3 * i) / n, x = Math.sin(a), z = Math.cos(a); pos.push(x * 0.68, 0.8, z * 0.52 - 0.02, x * 0.6, 1.17, z * 0.46 - 0.14); } for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); const w = k.mesh(q, 0x8fd0f0, 0, 0, 0, 0, g) as THREE.Mesh; w.material = sided(w.material, THREE.DoubleSide);
    const top: P3[] = []; for (let i = 0; i <= n; i++) { const a = -1.15 + (2.3 * i) / n; top.push([Math.sin(a) * 0.6, 1.18, Math.cos(a) * 0.46 - 0.14]); } pipe(k, g, top, 0.02, CHROME); [-0.42, 0.42].forEach((a) => rod(k, g, [Math.sin(a) * 0.685, 0.8, Math.cos(a) * 0.525 - 0.02], [Math.sin(a) * 0.605, 1.18, Math.cos(a) * 0.465 - 0.14], 0.014, CHROME, 0.008)); }
  k.box(0.3, 0.4, 0.3, INK, 0, 0.86, -L / 2 - 0.12, 0.08, g); k.box(0.31, 0.08, 0.31, c2, 0, 0.92, -L / 2 - 0.12, 0.03, g); k.box(0.12, 0.6, 0.16, 0x3a3c44, 0, 0.42, -L / 2 - 0.12, 0.03, g);
}
/** Hidrodeslizador: plataforma con la proa levantada, asiento alto y hélice enorme dentro de su jaula. */
export function airboat(k: O, g: O) {
  cut(k, g, [[-2.0, 0.0, 0.04], [1.3, 0.0, 0.2], [2.05, 0.46, 0.03], [1.9, 0.52, 0.04], [1.25, 0.34, 0.2], [-2.0, 0.34, 0.03]], 2.0, 0xb4bac4, 0, 0, 0, 0.04); k.box(2.7, 0.03, 1.7, 0x5a606c, -0.45, 0.35, 0, 0.005, g); [-1, 1].forEach((s) => pipe(k, g, [[-1.9, 0.44, s * 0.94], [0.8, 0.44, s * 0.94], [1.9, 0.66, s * 0.8]], 0.03, 0xd6262e));
  [[0.75, 0.9], [-0.05, 1.18]].forEach(([x, y]) => { [-0.24, 0.24].forEach((z) => [-0.18, 0.18].forEach((d) => rod(k, g, [x + d, 0.34, z], [x + d * 0.8, y, z * 0.9], 0.025, STEEL))); k.box(0.5, 0.12, 0.66, 0x2a6ad6, x, y + 0.05, 0, 0.04, g); k.box(0.12, 0.46, 0.66, 0x2a6ad6, x - 0.22, y + 0.3, 0, 0.05, g); });
  k.box(0.5, 0.34, 0.4, 0x3a3c44, -0.95, 1.3, 0, 0.05, g); [-0.3, 0.3].forEach((z) => rod(k, g, [-0.95, 0.34, z], [-0.95, 1.2, z * 0.6], 0.035, STEEL)); [-1.22, -1.58].forEach((x) => { const r = k.mesh(new THREE.TorusGeometry(0.92, 0.03, 8, 34), 0xd0d5dd, x, 1.4, 0, 0.012, g) as THREE.Mesh; r.rotation.y = PI / 2; }); for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2; rod(k, g, [-1.22, 1.4 + Math.sin(a) * 0.92, Math.cos(a) * 0.92], [-1.58, 1.4 + Math.sin(a) * 0.92, Math.cos(a) * 0.92], 0.014, 0xd0d5dd, 0.008); if (i < 5) rod(k, g, [-1.22, 1.4 + Math.sin(a * 1) * 0.92, Math.cos(a) * 0.92], [-1.22, 1.4 - Math.sin(a) * 0.92, -Math.cos(a) * 0.92], 0.011, 0xd0d5dd, 0.006); } rod(k, g, [-1.4, 0.34, 0], [-1.4, 0.5, 0], 0.05, STEEL);
  const fan = k.group(-1.4, 1.4, 0, g); [0, 1, 2].forEach((i) => { const b = k.box(0.05, 1.62, 0.17, 0xf0a52a, 0, 0, 0, 0.02, fan); b.rotation.x = (i * PI) / 3; }); k.ball(0.11, INK, 0, 0, 0, fan); k.ups.push((t: number) => { fan.rotation.x = t * 18; }); [-0.35, 0.35].forEach((z) => k.box(0.42, 0.95, 0.04, 0xd6262e, -1.86, 1.38, z, 0.02, g));
}
/** Coche de carreras sobre la carrocería de Cars.ts: dorsal redondo, bandas, alerón, faldón y tubos de escape al lado. */
export function raceTrim(A: O, k: O, body: O, num: string, c2: number) {
  [0.88, -0.88].forEach((z) => { const s = Math.sign(z), d = k.cyl(0.29, 0.29, 0.03, 0xffffff, -0.12, 0.66, s * 0.905, body, 26); d.rotation.x = PI / 2; const l = k.mesh(new THREE.PlaneGeometry(0.42, 0.42), 0xffffff, -0.12, 0.66, s * 0.924, 0, body) as THREE.Mesh, art = painted(`num${num}`, 128, 128, (q) => { q.fillStyle = "#fff"; q.fillRect(0, 0, 128, 128); q.fillStyle = "#1d1d22"; q.textAlign = "center"; q.textBaseline = "middle"; q.font = `900 ${num.length > 1 ? 88 : 118}px Montserrat, Arial`; q.fillText(num, 64, 70); }); if (art) l.material = art; if (s < 0) l.rotation.y = PI; k.box(1.2, 0.07, 0.02, c2, 1.02, 0.86, s * 0.9, 0.005, body); k.box(0.9, 0.07, 0.02, c2, -1.1, 0.86, s * 0.9, 0.005, body); });
  k.box(0.42, 0.012, 1.0, c2, 1.55, 0.925, 0, 0.004, body).rotation.z = -0.085; [-0.5, 0.5].forEach((z) => k.box(0.05, 0.24, 0.05, INK, -1.86, 1.1, z, 0.01, body)); const sp = k.box(0.34, 0.045, 1.72, INK, -1.92, 1.23, 0, 0.012, body); sp.rotation.z = -0.12; k.box(0.12, 0.05, 1.86, INK, 2.2, 0.2, 0, 0.015, body);
}

/** Taxi amarillo inventado: la berlina de siempre con la cinta de cuadros, el piloto encendido en el techo y el número en la puerta. */
export function taxi(A: O, k: O, g: O) {
  const body = k.group(0, 0, 0, g), wheels = buildCar(k, g as THREE.Object3D, body, 0xffc21a, "sedan", { rim: 0xf0f0ea }), Y = roofOf("sedan"); void wheels;
  [-1, 1].forEach((s) => { const m = painted("taxi", 512, 32, (q) => { for (let i = 0; i < 32; i++) for (let j = 0; j < 2; j++) { q.fillStyle = (i + j) % 2 ? "#1d1d22" : "#fff"; q.fillRect(i * 16, j * 16, 16, 16); } });
    const b = k.mesh(new THREE.PlaneGeometry(2.0, 0.125), 0xffffff, -0.1, 0.83, s * 0.912, 0, body) as THREE.Mesh; if (m) b.material = m; if (s < 0) b.rotation.y = PI; const n = tag(A, k, body, ["7B42"], 0.44, 0.13, "#ffc21a", "#1d1d22", 0.32, 0.62, s * 0.912); if (s < 0) n.rotation.y = PI; });
  k.box(0.24, 0.04, 0.72, INK, -0.2, Y + 0.02, 0, 0.01, body); [-1, 1].forEach((s) => { const p = cut(k, body, [[-0.36, 0], [0.36, 0], [0.27, 0.2, 0.05], [-0.27, 0.2, 0.05]], 0.1, 0xfff6d8, -0.2, Y + 0.04, s * 0.055, 0.02, s > 0 ? 0.02 : 0); p.material = A.T(0xfff6d8, 0.35); const l = tag(A, k, body, ["TAXI"], 0.46, 0.15, "#fff6d8", "#1d1d22", -0.2, Y + 0.135, s * 0.112); if (s < 0) l.rotation.y = PI; });
}
/** Furgoneta de recogida de animales: caja blanca con franja verde, ventanas con rejas y una cara asomada, y luces ámbar en el techo. */
export function animalVan(A: O, k: O, g: O, text: string) {
  const body = k.group(0, 0, 0, g); buildCar(k, g as THREE.Object3D, body, 0xf6f6f2, "van"); const Y = roofOf("van");
  [-1, 1].forEach((s) => { k.box(3.4, 0.14, 0.012, 0x2a8a4a, -0.7, 0.98, s * 0.955, 0.004, body); const q = k.group(-1.62, 1.6, s * 0.925, body); q.rotation.x = -s * 0.075; k.box(1.1, 0.52, 0.03, 0x2a2d38, 0, 0, 0, 0.02, q); if (s > 0) { const c = k.ball(0.15, 0xc98a4a, 0.2, -0.06, 0.0, q) as THREE.Mesh; c.scale.z = 0.35; [-1, 1].forEach((e) => { const w = k.ball(0.04, 0xffffff, 0.2 + e * 0.055, 0.0, 0.05, q); w.scale.z = 0.4; k.ball(0.018, INK, 0.2 + e * 0.05, -0.01, 0.068, q); const r = k.ball(0.06, 0x8a5a2a, 0.2 + e * 0.13, 0.06, 0.02, q); r.scale.set(0.6, 1.2, 0.4); }); k.ball(0.03, INK, 0.2, -0.07, 0.066, q); }
    for (let i = 0; i < 6; i++) k.cyl(0.014, 0.014, 0.52, CHROME, -0.46 + i * 0.184, 0, s * 0.075, q, 8); const l = tag(A, k, body, [text], 1.72, 0.27, "#f6f6f2", "#2a8a4a", 0.05 - 0.75, 1.17, s * 0.962); if (s < 0) l.rotation.y = PI; });
  k.box(0.7, 0.05, 1.1, STEEL, 0.5, Y + 0.02, 0, 0.012, body); [-0.36, 0.36].forEach((z) => { const b = k.box(0.24, 0.12, 0.3, 0xffa02a, 0.5, Y + 0.1, z, 0.04, body) as THREE.Mesh; b.material = A.T(0xffa02a, 0.45); });
}

// ------------------------------------------------------------------------------------------------ comida, música, ocio
/** Barbacoa de gas abierta: tapa levantada con termómetro, parrilla con salchichas y hamburguesas, mandos, baldas, bombona y ruedas. */
export function grill(A: O, k: O, g: O) {
  const D = 0x2a2b31; [-0.4, 0.4].forEach((x) => [-0.18, 0.18].forEach((z) => k.box(0.05, 0.66, 0.05, 0x4a4e58, x, 0.36, z, 0.008, g))); k.box(0.88, 0.04, 0.44, 0x4a4e58, 0, 0.17, 0, 0.01, g); [-0.42, 0.42].forEach((x) => { const w = k.cyl(0.09, 0.09, 0.05, INK, x * 1.06, 0.09, 0.0, g, 16); w.rotation.z = PI / 2; });
  turn(k, g, [[0.001, 0], [0.11, 0], [0.13, 0.05], [0.13, 0.24], [0.06, 0.32], [0.05, 0.36], [0.001, 0.36]], 0xf2f2ee, -0.18, 0.19, 0, 18); k.cyl(0.05, 0.05, 0.05, GOLD, -0.18, 0.57, 0, g, 10);
  cut(k, g, [[-0.48, 0.66, 0.06], [0.48, 0.66, 0.06], [0.48, 0.92, 0.02], [-0.48, 0.92, 0.02]], 0.52, D, 0, 0, 0, 0.03); k.box(0.9, 0.13, 0.03, CHROME, 0, 0.77, 0.262, 0.01, g); [-0.28, -0.09, 0.1, 0.29].forEach((x) => { const q = k.cyl(0.036, 0.036, 0.04, D, x, 0.77, 0.29, g, 14); q.rotation.x = PI / 2; k.box(0.008, 0.03, 0.044, 0xffffff, x, 0.785, 0.29, 0.001, g); });
  k.box(0.88, 0.02, 0.44, 0x15161a, 0, 0.925, 0, 0.004, g); for (let i = 0; i < 9; i++) k.box(0.012, 0.014, 0.42, 0x8a909a, -0.4 + i * 0.1, 0.94, 0, 0.002, g);
  [[-0.3, 0.06], [-0.3, -0.08]].forEach(([x, z]) => { const s = k.mesh(new THREE.CapsuleGeometry(0.03, 0.17, 5, 10), 0xc0482a, x, 0.975, z, 0.02, g) as THREE.Mesh; s.rotation.set(0, 0.15, PI / 2); }); [[0.0, 0.08], [0.06, -0.1], [0.24, 0.07], [0.31, -0.1]].forEach(([x, z], i) => { k.cyl(0.066, 0.066, 0.035, 0x6a3a22, x, 0.967, z, g, 18); if (i % 2) k.box(0.115, 0.008, 0.115, 0xffc22a, x, 0.989, z, 0.002, g).rotation.y = 0.5; });
  const lid = k.group(0, 0.93, -0.25, g); lid.rotation.x = -1.02; const half = new THREE.CylinderGeometry(0.27, 0.27, 0.96, 22, 1, false, 0, PI); half.rotateZ(PI / 2); half.rotateX(PI / 2 * 0); k.mesh(half, 0xb0202a, 0, 0.0, 0.26, 0.03, lid).rotation.x = -PI / 2 * 0; k.box(0.6, 0.03, 0.03, CHROME, 0, 0.12, 0.54, 0.01, lid);
  [-1, 1].forEach((s) => k.box(0.34, 0.035, 0.42, 0xb07a48, s * 0.67, 0.87, 0, 0.01, g)); k.cyl(0.036, 0.04, 0.15, 0xd6262e, 0.62, 0.965, 0.05, g, 12); k.cyl(0.036, 0.04, 0.15, 0xf0b52a, 0.73, 0.965, -0.04, g, 12); k.cyl(0.13, 0.11, 0.02, 0xf6f6f2, -0.67, 0.9, 0, g, 18); [0, 1, 2].forEach((i) => k.ball(0.055, 0xe0a050, -0.72 + 0.06 * i, 0.93 + 0.015 * (i % 2), 0.02 - 0.05 * (i % 2), g).scale.y = 0.7); void A;
}
/** Ahumadero de Texas: barril con tapa, asa y termómetro, caja de fuego con puerta, chimenea y ruedas de carro. */
export function smoker(k: O, g: O) {
  const D = 0x34363e; [-0.62, 0.62].forEach((x) => { [-0.3, 0.3].forEach((z) => rod(k, g, [x, 0.0, z], [x * 0.92, 0.95, z * 0.5], 0.035, 0x4a4e58)); }); k.box(1.4, 0.035, 0.46, 0x8a5a34, 0, 0.32, 0, 0.01, g); [0, 1, 2, 3].forEach((i) => { const l = k.cyl(0.07, 0.07, 0.42, 0xa87444, -0.45 + i * 0.16, 0.41, 0, g, 12); l.rotation.x = PI / 2; });
  const b = turn(k, g, [[0.001, -1], [0.42, -0.99], [0.5, -0.95], [0.5, 0.95], [0.42, 0.99], [0.001, 1]], D, 0, 1.25, 0, 26); b.rotation.z = PI / 2; [-0.92, 0.0, 0.92].forEach((x) => { const r = k.mesh(new THREE.TorusGeometry(0.505, 0.02, 8, 30), 0x5a5e6a, x, 1.25, 0, 0, g) as THREE.Mesh; r.rotation.y = PI / 2; }); k.box(1.7, 0.03, 0.05, 0x5a5e6a, 0, 1.12, 0.488, 0.006, g);
  k.box(0.9, 0.04, 0.04, CHROME, 0, 1.36, 0.56, 0.012, g); [-0.4, 0.4].forEach((x) => rod(k, g, [x, 1.36, 0.46], [x, 1.36, 0.56], 0.014, CHROME)); const th = k.cyl(0.085, 0.085, 0.03, 0xffffff, 0.62, 1.52, 0.42, g, 18); th.rotation.x = PI / 2 - 0.55; const nd = k.box(0.012, 0.06, 0.01, 0xd6262e, 0.63, 1.535, 0.442, 0.002, g); nd.rotation.set(-0.55, 0, -0.7);
  k.box(0.72, 0.66, 0.7, D, 1.32, 0.98, 0, 0.03, g); k.box(0.42, 0.38, 0.03, 0x4a4e58, 1.32, 0.98, 0.355, 0.02, g); k.box(0.3, 0.12, 0.02, 0xff8a2a, 1.32, 0.9, 0.374, 0.006, g); k.box(0.05, 0.16, 0.05, CHROME, 1.47, 1.02, 0.39, 0.012, g); turn(k, g, [[0.09, 0], [0.09, 1.2], [0.15, 1.24], [0.15, 1.3], [0.08, 1.3]], D, -0.72, 1.62, 0, 16); [0.62].forEach((x) => [-1, 1].forEach((s) => { const w = k.mesh(new THREE.TorusGeometry(0.24, 0.03, 8, 24), 0x6a3a1e, x, 0.27, s * 0.38, 0.015, g) as THREE.Mesh; void w; for (let i = 0; i < 4; i++) { const a = (i / 4) * PI; rod(k, g, [x + Math.cos(a) * 0.23, 0.27 + Math.sin(a) * 0.23, s * 0.38], [x - Math.cos(a) * 0.23, 0.27 - Math.sin(a) * 0.23, s * 0.38], 0.014, 0x6a3a1e, 0.008); } }));
}
/** Mesa de DJ: frente con barras de luz, dos platos con su brazo, mezclador, portátil y auriculares. */
export function djBooth(A: O, k: O, g: O, text: string) {
  cut(k, g, [[-1.3, 0, 0.03], [1.3, 0, 0.03], [1.38, 1.02, 0.04], [-1.38, 1.02, 0.04]], 0.86, 0x23252e, 0, 0, 0, 0.04); k.box(2.86, 0.06, 0.96, 0x3a3e4a, 0, 1.05, 0, 0.02, g);
  const col = [0xff3ad0, 0x3ad0ff, 0xffd23a, 0x6aff6a]; for (let i = 0; i < 17; i++) { const x = -1.18 + i * 0.1475; if (Math.abs(x) < 0.62) continue; const b = k.box(0.075, 0.1, 0.02, col[i % 4], x, 0.12, 0.436, 0.01, g); b.material = A.T(col[i % 4], 0.8); b.castShadow = false; k.ups.push((t: number) => { const h = 1 + 6.2 * Math.abs(Math.sin(t * (2.1 + (i % 5) * 0.37) + i * 1.3)) * (0.5 + 0.5 * Math.abs(Math.sin(t * 5.2 + i))); b.scale.y = h; b.position.y = 0.07 + 0.05 * h; }); }
  const l = tag(A, k, g, [text], 1.2, 0.62, "#14101c", "#3ad0ff", 0, 0.54, 0.445, true); k.focus = l;
  [-0.82, 0.82].forEach((x) => { k.box(0.62, 0.07, 0.56, 0xc4cad4, x, 1.115, 0, 0.02, g); const p = k.cyl(0.235, 0.235, 0.03, INK, x - 0.03, 1.165, 0, g, 30); [0.19, 0.14].forEach((r) => { const q = k.mesh(new THREE.TorusGeometry(r, 0.004, 5, 30), 0x4a4e5a, 0, 0.017, 0, 0, p) as THREE.Mesh; q.rotation.x = PI / 2; }); const lab = k.cyl(0.075, 0.075, 0.034, x < 0 ? 0xff5a3a : 0xffd23a, 0, 0, 0, p, 18); k.box(0.05, 0.036, 0.012, 0xffffff, 0.035, 0, 0, 0.002, lab); k.ups.push((t: number) => { p.rotation.y = -t * 3.5; }); rod(k, g, [x + 0.25, 1.19, -0.2], [x + 0.13, 1.19, 0.1], 0.012, CHROME); k.cyl(0.035, 0.035, 0.06, STEEL, x + 0.25, 1.17, -0.2, g, 12); });
  k.box(0.52, 0.1, 0.54, 0x2f323c, 0, 1.13, 0.02, 0.02, g); for (let i = 0; i < 4; i++) { k.box(0.012, 0.01, 0.2, 0xffffff, -0.17 + i * 0.113, 1.185, 0.14, 0.001, g); k.box(0.045, 0.03, 0.025, col[i], -0.17 + i * 0.113, 1.195, 0.1 + 0.03 * ((i * 3) % 4), 0.004, g); [0, 1].forEach((j) => k.cyl(0.018, 0.018, 0.03, 0xe8eaee, -0.17 + i * 0.113, 1.195, -0.06 - j * 0.08, g, 10)); }
  k.box(0.46, 0.02, 0.3, 0xc4cad4, 0.02, 1.27, -0.26, 0.005, g).rotation.x = 0; [-0.18, 0.2].forEach((x) => k.box(0.02, 0.1, 0.2, STEEL, x, 1.21, -0.26, 0.004, g)); const sc = k.box(0.46, 0.3, 0.018, 0xc4cad4, 0.02, 1.42, -0.12, 0.01, g); sc.rotation.x = 0.18; k.ball(0.035, 0xffffff, 0.02, 1.43, -0.105, g).scale.z = 0.3;
}
/** Bola de espejos con sus teselas. */
export function mirrorBall(k: O, g: O, r: number) {
  const m = painted("disco", 256, 128, (c) => { c.fillStyle = "#6f7788"; c.fillRect(0, 0, 256, 128); const T = ["#ffffff", "#dfe6f2", "#b7c2d6", "#9fdcff", "#ffd7f4", "#fff3b8", "#8c97ab"]; for (let j = 0; j < 12; j++) for (let i = 0; i < 24; i++) { c.fillStyle = T[(i * 7 + j * 11 + ((i * j) % 5)) % 7]; c.fillRect(i * 10.667 + 0.8, j * 10.667 + 0.8, 9.1, 9.1); } });
  const b = k.mesh(new THREE.SphereGeometry(r, 24, 14), 0xd8dce4, 0, 0, 0, 0.03, g) as THREE.Mesh; if (m) { (m as THREE.MeshStandardMaterial).emissive = new THREE.Color(0x334055); b.material = m; } k.cyl(r * 0.16, r * 0.16, r * 0.16, STEEL, 0, r * 1.03, 0, g, 14); return b;
}
/** Corazón de verdad (hinchado), en vez de dos bolas y un cono. */
export const heartGeo = () => memo("heart", () => { const s = new THREE.Shape(); s.moveTo(0, -0.4); s.bezierCurveTo(-0.16, -0.24, -0.42, -0.06, -0.42, 0.15); s.bezierCurveTo(-0.42, 0.36, -0.13, 0.42, 0, 0.2); s.bezierCurveTo(0.13, 0.42, 0.42, 0.36, 0.42, 0.15); s.bezierCurveTo(0.42, -0.06, 0.16, -0.24, 0, -0.4); const g = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.11, bevelOffset: -0.11, bevelSegments: 7, curveSegments: 22 }); g.translate(0, 0, -0.03); return g; });
/** Lápida: arco redondeado, «R.I.P.», grieta, base y unas flores. */
export function gravestone(A: O, k: O, g: O, o: O, seed: number) {
  const c = hex(o.c, [0xb4b4b0, 0xa2a6ac, 0xbcb6a8][seed % 3]); cut(k, g, [[-0.31, 0.08, 0.02], [0.31, 0.08, 0.02], [0.31, 0.72, 0.2], [0, 0.98, 0.34], [-0.31, 0.72, 0.2]], 0.16, c, 0, 0, 0, 0.03); k.box(0.76, 0.12, 0.3, tint(c, 0.82), 0, 0.06, 0, 0.02, g);
  tag(A, k, g, o.text ? [].concat(o.text) : ["R.I.P."], 0.42, 0.18, "#" + c.toString(16).padStart(6, "0"), "#4a4c52", 0, 0.62, 0.084); [0.44, 0.36].forEach((y, i) => k.box(i ? 0.22 : 0.32, 0.018, 0.006, 0x6a6c72, 0, y, 0.082, 0.002, g)); if (seed % 2) { [[0.2, 0.84, 0.2, 0.74], [0.2, 0.74, 0.14, 0.7], [0.14, 0.7, 0.17, 0.6]].forEach(([a, b, x, y]) => rod(k, g, [a, b, 0.08], [x, y, 0.082], 0.006, 0x5a5c62, 0)); }
  if (seed % 3 !== 1) { [[-0.2, 0xff6a9a], [-0.12, 0xffffff], [-0.27, 0xffd23a]].forEach(([x, q], i) => { rod(k, g, [-0.2, 0.12, 0.13], [x, 0.26 + 0.03 * i, 0.17], 0.007, 0x4a9a3a, 0); k.ball(0.032, q, x, 0.28 + 0.03 * i, 0.17, g); }); }
}
/** Amplificador: rejilla de tela, panel con mandos, asa y cantoneras. */
export function amp(k: O, g: O, s: number) {
  const H = 0.96 * s; k.box(0.7, H, 0.42, 0x2c2e38, 0, H / 2 + 0.03, 0, 0.03, g); [-0.28, 0.28].forEach((x) => [-0.14, 0.14].forEach((z) => k.box(0.06, 0.04, 0.06, INK, x, 0.02, z, 0.01, g)));
  const cloth = painted("amp", 64, 64, (c) => { c.fillStyle = "#8a8f9c"; c.fillRect(0, 0, 64, 64); c.strokeStyle = "#6a6f7c"; c.lineWidth = 2; for (let i = -64; i < 64; i += 8) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 64, 64); c.stroke(); c.beginPath(); c.moveTo(i + 64, 0); c.lineTo(i, 64); c.stroke(); } }); k.box(0.6, H * 0.68, 0.02, CHROME, 0, H * 0.4 + 0.03, 0.212, 0.02, g); const f = k.box(0.56, H * 0.64, 0.02, 0x8a8f9c, 0, H * 0.4 + 0.03, 0.22, 0.015, g) as THREE.Mesh; if (cloth) f.material = cloth;
  k.box(0.6, H * 0.14, 0.02, GOLD, 0, H * 0.86 + 0.03, 0.213, 0.01, g); [-0.21, -0.12, -0.03, 0.06, 0.15].forEach((x) => { const q = k.cyl(0.026, 0.026, 0.03, INK, x, H * 0.86 + 0.03, 0.235, g, 12); q.rotation.x = PI / 2; k.box(0.006, 0.022, 0.034, 0xffffff, x, H * 0.86 + 0.042, 0.235, 0.001, g); }); k.ball(0.018, 0xff3a3a, 0.24, H * 0.86 + 0.03, 0.23, g); k.box(0.16, 0.05, 0.01, 0xffffff, -0.17, H * 0.67 + 0.03, 0.235, 0.004, g);
  pipe(k, g, [[-0.13, H + 0.03, 0], [-0.1, H + 0.08, 0], [0.1, H + 0.08, 0], [0.13, H + 0.03, 0]], 0.018, INK);
}
/** Estuche de gira: panel mate, cantoneras cromadas con bolas, cierres de mariposa, asa hundida y ruedas. */
export function roadCase(k: O, g: O, y: number, wheels: boolean, c: number) {
  const W = 1.2, H = 0.72, D = 0.7, y0 = y + (wheels ? 0.1 : 0.01), cy = y0 + H / 2; k.box(W - 0.02, H - 0.02, D - 0.02, c, 0, cy, 0, 0.02, g);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { k.box(0.055, 0.055, D, CHROME, sx * (W / 2 - 0.02), cy + sy * (H / 2 - 0.02), 0, 0.01, g); k.box(W, 0.055, 0.055, CHROME, 0, cy + sy * (H / 2 - 0.02), sx * (D / 2 - 0.02), 0.01, g); k.box(0.055, H, 0.055, CHROME, sx * (W / 2 - 0.02), cy, sy * (D / 2 - 0.02), 0.01, g); for (const sz of [-1, 1]) k.ball(0.052, 0xe4e8ee, sx * (W / 2 - 0.02), cy + sy * (H / 2 - 0.02), sz * (D / 2 - 0.02), g); }
  k.box(W - 0.08, 0.02, 0.02, 0x9aa0ac, 0, cy + 0.12, D / 2 - 0.002, 0.004, g); [-0.34, 0.34].forEach((x) => { k.box(0.13, 0.13, 0.025, CHROME, x, cy + 0.12, D / 2, 0.012, g); k.box(0.05, 0.075, 0.03, STEEL, x, cy + 0.12, D / 2 + 0.01, 0.008, g); }); k.box(0.24, 0.11, 0.02, CHROME, 0, cy - 0.08, D / 2, 0.012, g); k.box(0.18, 0.06, 0.025, INK, 0, cy - 0.08, D / 2 + 0.004, 0.01, g); if (wheels) [-0.45, 0.45].forEach((x) => [-0.24, 0.24].forEach((z) => caster(k, g, x, 0, z, 0.045)));
}
/** Jaulas de la perrera / tienda de animales: hueco oscuro con barrotes y, en unas sí y otras no, un perro o un gato que mira. */
export function cages(k: O, g: O, n: number) {
  for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.85, y = r * 0.8, W = 0.8, H = 0.75, D = 0.68; k.box(W - 0.04, H - 0.04, 0.03, 0x8a94a8, x, y + H / 2, -D / 2 + 0.03, 0.006, g); [-1, 1].forEach((s) => k.box(0.03, H, D, 0xb4bac4, x + s * (W / 2 - 0.015), y + H / 2, 0, 0.006, g)); [0.02, H - 0.02].forEach((h) => { k.box(W, 0.04, D, 0xb4bac4, x, y + h, 0, 0.008, g).castShadow = false; }); k.box(W - 0.08, 0.05, D - 0.1, [0x5ac0e8, 0xf0a0c0, 0xf0d060][(i + r) % 3], x, y + 0.06, 0, 0.02, g);
    if ((i + r) % 2 === 0) { const c = [0xd89a58, 0xf6f2ea, 0x5a4030][(i + 2 * r) % 3], p = k.group(x, y + 0.08, 0.02, g), cat = (i + r) % 4 === 0; const b = k.ball(0.15, c, 0, 0.14, -0.04, p); b.scale.set(0.95, 1.1, 0.9); const h = k.group(0, 0.36, 0.06, p); h.scale.setScalar(1.3); k.ball(0.125, c, 0, 0, 0, h); [-1, 1].forEach((s) => { if (cat) { const e = k.mesh(new THREE.ConeGeometry(0.05, 0.1, 4), c, s * 0.075, 0.115, 0, 0.018, h) as THREE.Mesh; e.rotation.z = -s * 0.25; } else { const e = k.ball(0.05, tint(c, 0.62), s * 0.12, 0.02, 0, h); e.scale.set(0.55, 1.5, 0.8); } }); const sn = k.ball(0.055, 0xfff4e4, 0, -0.035, 0.1, h); sn.scale.set(1.15, 0.8, 0.8); k.ball(0.02, INK, 0, -0.012, 0.142, h); eyes(k, h, 0, 0.035, 0.1, 0.028, 0.048); [-0.07, 0.07].forEach((d) => k.ball(0.04, c, d, 0.02, 0.1, p)); k.ups.push((t: number) => { h.rotation.y = 0.35 * Math.sin(t * 0.9 + i * 2 + r); h.rotation.z = 0.12 * Math.sin(t * 1.4 + i); }); }
    for (let b = 0; b <= 6; b++) k.mesh(memo(`bar${H}`, () => new THREE.CylinderGeometry(0.011, 0.011, H - 0.06, 7)), 0xe4e8ee, x - W / 2 + 0.06 + (b * (W - 0.12)) / 6, y + H / 2, D / 2 - 0.01, 0, g).castShadow = false; [0.25, 0.5].forEach((h) => k.box(W - 0.06, 0.016, 0.016, 0xd8dde4, x, y + h, D / 2 - 0.01, 0.003, g)); k.box(0.09, 0.09, 0.03, GOLD, x + W / 2 - 0.12, y + 0.38, D / 2 + 0.004, 0.01, g); }
}
/** Tostadora cromada con rebanadas. */
export function toaster(k: O, g: O, y: number, toast: boolean) {
  cut(k, g, [[-0.17, y + 0.02, 0.03], [0.17, y + 0.02, 0.03], [0.17, y + 0.23, 0.07], [-0.17, y + 0.23, 0.07]], 0.2, 0xd0d5dd, 0, 0, 0, 0.03); k.box(0.36, 0.03, 0.22, INK, 0, y + 0.015, 0, 0.008, g); [-0.045, 0.045].forEach((z) => k.box(0.25, 0.012, 0.028, INK, 0, y + 0.228, z, 0.002, g)); k.box(0.02, 0.12, 0.016, INK, 0.172, y + 0.13, 0, 0.003, g); k.box(0.04, 0.025, 0.06, 0xd6262e, 0.185, y + 0.16, 0, 0.006, g); const d = k.cyl(0.024, 0.024, 0.02, INK, 0.08, y + 0.07, 0.104, g, 14); d.rotation.x = PI / 2; k.box(0.2, 0.016, 0.006, 0x9aa0ac, -0.03, y + 0.16, 0.1, 0.002, g);
  if (toast) [-0.045, 0.045].forEach((z, i) => { const b: Rnd[] = [[-0.09, 0, 0.012], [0.09, 0, 0.012], [0.085, 0.1, 0.02], [0.1, 0.15, 0.035], [0, 0.17, 0.06], [-0.1, 0.15, 0.035], [-0.085, 0.1, 0.02]]; const t = cut(k, g, b, 0.026, 0xb87838, 0, y + 0.19 + 0.01 * i, z, 0.006, 0.02); const c = cut(k, g, b, 0.028, 0xe8b468, 0, y + 0.2 + 0.01 * i, z, 0.004, 0); c.scale.set(0.82, 0.84, 1.02); void t; });
}
/** Nevera de playa: tapa blanca, franja, asa que se abate y cierre. */
export function coolerBox(k: O, g: O, c: number) {
  cut(k, g, [[-0.33, 0, 0.04], [0.33, 0, 0.04], [0.36, 0.36, 0.02], [-0.36, 0.36, 0.02]], 0.42, c, 0, 0, 0, 0.035); k.box(0.66, 0.09, 0.012, 0xf6f6f2, 0, 0.2, 0.208, 0.01, g); cut(k, g, [[-0.375, 0.36, 0.01], [0.375, 0.36, 0.01], [0.34, 0.47, 0.05], [-0.34, 0.47, 0.05]], 0.46, 0xf6f6f2, 0, 0, 0, 0.03); k.box(0.09, 0.09, 0.025, tint(c, 0.7), 0, 0.36, 0.228, 0.01, g); [-1, 1].forEach((s) => { const q = k.cyl(0.03, 0.03, 0.03, 0xf6f6f2, s * 0.365, 0.33, 0, g, 12); q.rotation.z = PI / 2; }); pipe(k, g, [[-0.385, 0.33, 0], [-0.4, 0.42, 0.1], [-0.36, 0.46, 0.235], [0, 0.47, 0.25], [0.36, 0.46, 0.235], [0.4, 0.42, 0.1], [0.385, 0.33, 0]], 0.014, 0xd8dce2);
}
/** Papelera de parque: chapa acanalada, aro y tapa de campana con su boca. */
export function trashCan(k: O, g: O, c: number, open: boolean) {
  turn(k, g, [[0.001, 0.02], [0.23, 0.02], [0.24, 0.05], [0.285, 0.84], [0.001, 0.84]], c, 0, 0, 0, 24); for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2 + 0.13, q = k.box(0.045, 0.62, 0.018, tint(c, 0.78), Math.sin(a) * 0.263, 0.45, Math.cos(a) * 0.263, 0.006, g); q.rotation.order = "YXZ"; q.rotation.set(0.058, a, 0); } [0.09, 0.82].forEach((y, i) => k.cyl(i ? 0.298 : 0.255, i ? 0.294 : 0.25, 0.05, tint(c, 1.22), 0, y, 0, g, 24));
  if (open) { k.cyl(0.262, 0.262, 0.012, 0x1a1b20, 0, 0.85, 0, g, 22); k.ball(0.07, 0xf6f6f2, 0.08, 0.88, 0.05, g).scale.y = 0.8; k.cyl(0.035, 0.03, 0.13, 0xd6262e, -0.08, 0.91, 0.02, g, 10).rotation.z = 0.4; k.ball(0.05, 0xffd23a, 0.0, 0.88, -0.1, g); }
  else { turn(k, g, [[0.3, 0], [0.305, 0.03], [0.27, 0.12], [0.16, 0.2], [0.001, 0.22]], tint(c, 0.86), 0, 0.845, 0, 24); const m = k.box(0.26, 0.1, 0.05, 0x1a1b20, 0, 0.93, 0.262, 0.03, g); m.rotation.x = -0.35; }
}
/** Paloma posada, que mira a un lado y a otro a saltitos de cabeza. */
export function pigeon(k: O, g: O, x: number, y: number, z: number) {
  const p = k.group(x, y, z, g); k.ball(0.075, 0x9aa4b4, 0, 0.07, 0, p).scale.set(1.35, 0.9, 0.85); k.ball(0.045, 0x7a8498, 0.09, 0.15, 0, p); const bk = k.mesh(new THREE.ConeGeometry(0.014, 0.04, 6), 0xf0a52a, 0.145, 0.148, 0, 0.006, p) as THREE.Mesh; bk.rotation.z = -PI / 2; k.ball(0.01, INK, 0.105, 0.16, 0.036, p); const tl = k.box(0.1, 0.02, 0.06, 0x7a8498, -0.12, 0.08, 0, 0.006, p); tl.rotation.z = -0.2; k.ups.push((t: number) => { p.rotation.y = still() < 1 ? 0 : 0.8 * Math.sin(Math.floor(t * 0.9) * 2.1); }); acts(k, p, { nose: "x", temper: "bird", k: 1.25 });
}
/** La misma textura en gris: si no, el rojo de los cuadros y de los mofletes se cuela en el bronce. */
const grey = (t: THREE.Texture): THREE.Texture => { const im = t.image as HTMLCanvasElement | undefined; if (!im?.width || !im.height) return t; const cv = document.createElement("canvas"); cv.width = im.width; cv.height = im.height; const c = cv.getContext("2d")!; c.filter = "grayscale(1)"; c.drawImage(im, 0, 0);
  const n = new THREE.CanvasTexture(cv); n.colorSpace = t.colorSpace; n.wrapS = t.wrapS; n.wrapT = t.wrapT; n.repeat.copy(t.repeat); n.offset.copy(t.offset); n.flipY = t.flipY; n.anisotropy = t.anisotropy; return n; };
/** DE BRONCE (24-12-2026, «YOU GET A STATUE» y la estatua era un oso de bolas que no se parecía a él): el personaje de verdad, con su cara y su ropa, pasado a
 *  un solo metal. Lo claro y lo oscuro se conservan (pelo, chaqueta, botas se distinguen) y las texturas (la cara, los cuadros) se tiñen. */
export function bronze(root: THREE.Object3D, c: number) {
  const m0 = new THREE.Color(c), lo = m0.clone().multiplyScalar(0.42), hi = m0.clone().lerp(new THREE.Color(0xfff0cc), 0.5), memoM = new Map<THREE.Material, THREE.Material>();
  root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const one = (x: THREE.Material) => { const q = x as THREE.MeshToonMaterial; if (!q.color || x.side === THREE.BackSide) return x; let n = memoM.get(x) as THREE.MeshToonMaterial | undefined;
    if (!n) { n = q.clone(); const L = 0.3 * q.color.r + 0.59 * q.color.g + 0.11 * q.color.b, u = Math.pow(Math.min(1, L), 0.55); if (q.map) { n.color.copy(m0).lerp(hi, 0.45); n.map = grey(q.map); } else n.color.copy(lo).lerp(u < 0.5 ? m0 : hi, u < 0.5 ? u * 2 : u * 2 - 1).lerp(m0, 0.35); if (n.emissive) n.emissive.setScalar(0); memoM.set(x, n); } return n; };
    m.material = Array.isArray(m.material) ? m.material.map(one) : one(m.material); });
}
/** Pedestal de piedra con placa; devuelve la altura de los pies. */
export function pedestal(A: O, k: O, g: O, text?: string | string[], w = 1.4, h = 0.95) {
  const S = 0xd8d4cc; k.box(w * 1.22, 0.18, w * 1.22, tint(S, 0.88), 0, 0.09, 0, 0.02, g); k.box(w, h, w, S, 0, 0.18 + h / 2 - 0.01, 0, 0.03, g); k.box(w * 1.14, 0.16, w * 1.14, tint(S, 0.94), 0, 0.24 + h, 0, 0.03, g);
  const T = text ? (Array.isArray(text) ? text : [text]) : null; if (T) { k.box(w * 0.92, 0.2 + 0.26 * T.length, 0.03, 0x7a5a2a, 0, 0.18 + h / 2, w / 2 + 0.005, 0.02, g); tag(A, k, g, T, w * 0.86, 0.14 + 0.26 * T.length, "#c8963a", "#3a2a12", 0, 0.18 + h / 2, w / 2 + 0.026); }
  return 0.32 + h;
}
/** Estatua de la plaza: prócer de bronce con casaca y tricornio, brazo en alto, y una paloma en la cabeza. Pedestal de piedra con placa. */
export function statue(A: O, k: O, g: O, c: number, text?: string) {
  const S = 0xd8d4cc, d = tint(c, 0.8); k.box(1.7, 0.18, 1.7, tint(S, 0.88), 0, 0.09, 0, 0.02, g); k.box(1.4, 0.95, 1.4, S, 0, 0.65, 0, 0.03, g); k.box(1.6, 0.16, 1.6, tint(S, 0.94), 0, 1.2, 0, 0.03, g); k.box(0.9, 0.42, 0.03, 0x7a5a2a, 0, 0.66, 0.705, 0.02, g); if (text) tag(A, k, g, [text], 0.8, 0.3, "#c8963a", "#3a2a12", 0, 0.66, 0.724); else [0.74, 0.66, 0.58].forEach((y, i) => k.box(0.6 - 0.1 * i, 0.026, 0.01, 0xe8c878, 0, y, 0.722, 0.003, g));
  const y = 1.28; [-1, 1].forEach((s) => { turn(k, g, [[0.075, 0.08], [0.08, 0.35], [0.105, 0.7], [0.12, 0.78]], c, s * 0.12, y, s * 0.04, 14); k.box(0.16, 0.1, 0.3, d, s * 0.13, y + 0.05, s * 0.04 + 0.05, 0.04, g); });
  turn(k, g, [[0.3, 0.5], [0.27, 0.72], [0.2, 0.92], [0.24, 1.2], [0.23, 1.36], [0.1, 1.46]], c, 0, y, 0, 24).scale.z = 0.78; cut(k, g, [[-0.05, 0.55, 0.01], [0.05, 0.55, 0.01], [0.09, 1.36, 0.02], [-0.09, 1.36, 0.02]], 0.05, tint(c, 1.18), 0, y, 0.185, 0.01, 0); [0.7, 0.85, 1.0, 1.15].forEach((h) => k.ball(0.018, d, 0.0, y + h, 0.215, g));
  const arm = (s: number, pts: P3[]) => { pipe(k, g, pts, 0.075, c, 0.055, 14); k.ball(0.07, tint(c, 1.1), pts[pts.length - 1][0], pts[pts.length - 1][1], pts[pts.length - 1][2], g); void s; }; arm(1, [[0.22, y + 1.32, 0], [0.42, y + 1.5, 0.05], [0.58, y + 1.86, 0.1]]); arm(-1, [[-0.22, y + 1.32, 0], [-0.4, y + 1.1, 0.02], [-0.26, y + 0.92, 0.16]]); const sc = k.cyl(0.035, 0.035, 0.34, tint(c, 1.15), 0.6, y + 1.94, 0.1, g, 12); sc.rotation.z = 1.1;
  k.ball(0.2, c, 0, y + 1.64, 0.01, g).scale.set(0.95, 1.08, 1); k.ball(0.045, c, 0, y + 1.62, 0.21, g); [-1, 1].forEach((s) => { k.box(0.07, 0.022, 0.03, d, s * 0.075, y + 1.72, 0.18, 0.006, g); k.ball(0.03, d, s * 0.072, y + 1.67, 0.178, g).scale.z = 0.4; k.ball(0.06, d, s * 0.18, y + 1.56, -0.03, g); }); k.box(0.1, 0.02, 0.02, d, 0, y + 1.54, 0.185, 0.005, g);
  const hat = new THREE.Shape(); [0, 1, 2].forEach((i) => { const a = PI / 2 + (i * 2 * PI) / 3 + PI, x = Math.cos(a) * 0.36, z = Math.sin(a) * 0.36, b = a + PI / 3, mx = Math.cos(b) * 0.13, mz = Math.sin(b) * 0.13; if (!i) hat.moveTo(x, z); else hat.lineTo(x, z); const n = a + (2 * PI) / 3; hat.quadraticCurveTo(mx, mz, Math.cos(n) * 0.36, Math.sin(n) * 0.36); }); const hg = new THREE.ExtrudeGeometry(hat, { depth: 0.07, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.02, bevelSegments: 2 }); hg.rotateX(-PI / 2); k.mesh(hg, d, 0, y + 1.77, 0, 0.025, g); k.ball(0.15, d, 0, y + 1.86, 0, g).scale.y = 0.6;
  pigeon(k, g, 0.02, y + 1.94, 0);
}
/** Bizcocho de frutas volador: pan de molde tostado, glaseado que chorrea y fruta escarchada. */
export function fruitCake(k: O, g: O) {
  cut(k, g, [[-0.27, -0.17, 0.04], [0.27, -0.17, 0.04], [0.32, 0.08, 0.06], [0.2, 0.17, 0.1], [-0.2, 0.17, 0.1], [-0.32, 0.08, 0.06]], 0.4, 0x9a5a28, 0, 0, 0, 0.05); cut(k, g, [[-0.31, 0.06, 0.03], [-0.2, 0.0, 0.03], [-0.1, 0.08, 0.03], [0.02, -0.04, 0.03], [0.12, 0.07, 0.03], [0.22, 0.01, 0.03], [0.31, 0.07, 0.03], [0.21, 0.19, 0.1], [-0.21, 0.19, 0.1]], 0.42, 0xfff6e8, 0, 0, 0, 0.05);
  [[-0.2, 0xd6262e, 0.06], [-0.07, 0x3ab04a, -0.07], [0.05, 0xd6262e, 0.08], [0.16, 0xffc22a, -0.03], [-0.13, 0xffc22a, 0.14]].forEach(([x, c, z]) => k.ball(0.055, c, x, 0.2, z, g)); [[-0.18, -0.08], [0.02, -0.12], [0.2, -0.07]].forEach(([x, y], i) => k.ball(0.03, [0xd6262e, 0x3ab04a, 0xffc22a][i], x, y, 0.2, g));
}
/** Tienda de campaña canadiense: dos faldones, puerta abierta con la solapa recogida, vientos y piquetas. */
export function aTent(k: O, g: O, c: number, w: number, h: number, d: number) {
  cut(k, g, [[-w / 2, 0, 0.03], [w / 2, 0, 0.03], [0, h, 0.05]], d, c, 0, 0, 0, 0.03); const F = (pts: Rnd[], col: number, l: number) => k.mesh(new THREE.ShapeGeometry(softShape(pts)), col, 0, 0, d / 2 + l, 0, g); F([[-w * 0.27, 0.01, 0.01], [w * 0.27, 0.01, 0.01], [0, h * 0.8, 0.02]], 0x2a2430, 0.004); F([[w * 0.04, 0.01, 0.01], [w * 0.3, 0.01, 0.01], [0.0, h * 0.82, 0.01]], tint(c, 0.8), 0.012); F([[-w * 0.3, 0.01, 0.01], [-w * 0.2, 0.01, 0.01], [0.0, h * 0.82, 0.01]], tint(c, 0.8), 0.01);
  [-1, 1].forEach((s) => { rod(k, g, [0, h - 0.03, s * d / 2], [0, 0.03, s * (d / 2 + h * 0.5)], 0.01, 0xf2ecdc, 0.006); k.box(0.04, 0.12, 0.04, WOOD, 0, 0.05, s * (d / 2 + h * 0.5), 0.006, g); [-1, 1].forEach((q) => k.ball(0.03, STEEL, q * w / 2, 0.03, s * d * 0.42, g)); }); k.box(w * 0.44, 0.09, d * 0.5, 0x3a7ad6, 0, 0.045, d * 0.12, 0.03, g);
}
/** Piano de pared: teclado blanco y negro de verdad, atril con partitura, pedales y tapa. */
export function piano(k: O, g: O, c: number) {
  k.box(1.5, 1.2, 0.36, c, 0, 0.62, -0.12, 0.02, g); k.box(1.58, 0.05, 0.44, tint(c, 1.5) || 0x3a3c46, 0, 1.24, -0.12, 0.015, g); k.box(1.5, 0.12, 0.34, c, 0, 0.68, 0.2, 0.015, g); [-0.7, 0.7].forEach((x) => { k.box(0.1, 0.62, 0.1, c, x, 0.31, 0.3, 0.02, g); k.box(0.09, 0.14, 0.36, c, x, 0.78, 0.2, 0.02, g); });
  k.box(1.3, 0.035, 0.22, 0xfaf8f0, 0, 0.755, 0.25, 0.004, g); for (let i = 1; i < 21; i++) k.box(0.004, 0.037, 0.22, 0x6a6c74, -0.65 + i * 0.0619, 0.756, 0.25, 0, g); for (let i = 0; i < 20; i++) if (![2, 6].includes(i % 7)) k.box(0.034, 0.05, 0.13, INK, -0.65 + (i + 1) * 0.0619, 0.78, 0.205, 0.006, g);
  k.box(0.7, 0.02, 0.08, tint(c, 1.6) || 0x4a4c56, 0, 0.93, 0.1, 0.005, g); [-0.14, 0.14].forEach((x) => { const s = k.box(0.26, 0.3, 0.008, 0xfffdf4, x, 1.08, 0.095, 0.003, g); s.rotation.x = -0.12; for (let i = 0; i < 4; i++) k.box(0.2, 0.005, 0.004, 0x3a3c46, x, 1.0 + i * 0.055, 0.106 - i * 0.006, 0, g); [-0.06, 0.02, 0.07].forEach((q, i) => k.ball(0.012, INK, x + q, 1.03 + i * 0.05, 0.104 - i * 0.006, g)); }); [-0.08, 0, 0.08].forEach((x) => k.box(0.04, 0.02, 0.12, GOLD, x, 0.07, 0.12, 0.005, g)); [-0.45, 0.45].forEach((x) => k.box(0.5, 0.42, 0.02, tint(c, 1.7) || 0x3f414c, x, 0.36, 0.066, 0.02, g));
}
/** Puerta: marco, dos cuarterones, bisagras y pomo de latón. */
export function panelDoor(k: O, g: O, c: number) {
  [-0.54, 0.54].forEach((x) => k.box(0.12, 2.2, 0.14, 0xf0ebe0, x, 1.1, 0, 0.012, g)); k.box(1.24, 0.13, 0.16, 0xf0ebe0, 0, 2.2, 0, 0.015, g); k.box(0.98, 2.12, 0.07, c, 0, 1.07, 0.01, 0.012, g); [[1.55, 0.86], [0.55, 0.72]].forEach(([y, h]) => { k.box(0.72, h, 0.02, tint(c, 0.74), 0, y, 0.045, 0.02, g); k.box(0.64, h - 0.08, 0.02, tint(c, 1.14), 0, y, 0.052, 0.03, g); }); k.cyl(0.05, 0.05, 0.02, GOLD, 0.39, 1.03, 0.055, g, 16).rotation.x = PI / 2; k.ball(0.045, GOLD, 0.39, 1.03, 0.095, g); markKnob(k, g as unknown as THREE.Object3D, 0.39, 1.03, 0.095); [1.75, 0.35].forEach((y) => k.box(0.04, 0.14, 0.03, STEEL, -0.485, y, 0.05, 0.006, g));
}
/** Marco de los neones: tablero oscuro, tubo de color encendido alrededor con sus portatubos y el cable que sube. */
export function neonFrame(A: O, k: O, g: O, w: number, h: number, bg: number, fg: number) {
  const W = w / 2 + 0.07, H = h / 2 + 0.07, r = Math.min(0.12, H * 0.6), pts: P3[] = []; const arc = (cx: number, cy: number, a: number) => { for (let i = 0; i <= 5; i++) { const q = a + (i / 5) * (PI / 2); pts.push([cx + Math.cos(q) * r, cy + Math.sin(q) * r, 0.03]); } }; arc(W - r, H - r, 0); arc(-W + r, H - r, PI / 2); arc(-W + r, -H + r, PI); arc(W - r, -H + r, 1.5 * PI);
  const back = k.mesh(slab(softShape([[-W - 0.03, -H - 0.03, r + 0.03], [W + 0.03, -H - 0.03, r + 0.03], [W + 0.03, H + 0.03, r + 0.03], [-W - 0.03, H + 0.03, r + 0.03]]), 0.06, 0.015), bg, 0, 0, -0.045, 0.02, g) as THREE.Mesh; back.castShadow = false;
  const cv = new THREE.CatmullRomCurve3(pts.map(V), true, "catmullrom", 0.35), t = k.mesh(new THREE.TubeGeometry(cv, 72, 0.02, 7, true), fg, 0, 0, 0, 0, g) as THREE.Mesh; t.material = A.T(fg, 0.9); t.castShadow = false;
  [-1, 1].forEach((s) => k.box(0.05, 0.05, 0.04, CHROME, s * W * 0.55, H, 0.02, 0.01, g)); if (!has("clean_frame")) pipe(k, g, [[W * 0.7, H + 0.02, -0.03], [W * 0.74, H + 0.14, -0.05], [W * 0.7, H + 0.34, -0.06]], 0.01, INK, 0.01, 10, 0);
}
