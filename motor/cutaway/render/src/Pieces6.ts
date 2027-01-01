/** PIEZAS DE LAS ACCIONES NARRADAS REDIBUJADAS (25-12-2026, hoja de las 111 escenas con el acabado de serie). El estrado del juez era una tabla marrón, la canasta un
 *  cartel con un rectángulo rojo, el banco de pesas cuatro listones negros, la mesa de la cita una vela gigante… Mismo sitio, mismas medidas y mismas opciones: cambia
 *  el dibujo. Reglas de Pieces.ts: de frente es +z, medidas reales, y lo que se mueve es función pura del tiempo (`k.ups`). */
import * as THREE from "three";
import { slab, softShape } from "./Cars";
import { bedTuck } from "./Pieces8";
import { has } from "./upgrades";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
type P3 = [number, number, number];
type Rnd = [number, number, number?];
const INK = 0x1d1d22, CHROME = 0xc9ced6, STEEL = 0x8f959f, WHITE = 0xf6f6f2, RED = 0xd6262e, GOLD = 0xf2c84a, PI = Math.PI;
const tint = (c: number, k: number) => { const f = (s: number) => Math.max(0, Math.min(255, Math.round(((c >> s) & 255) * k))); return (f(16) << 16) | (f(8) << 8) | f(0); };
const V = (p: number[]) => new THREE.Vector3(p[0], p[1], p[2]);
const cut = (k: O, g: O, pts: Rnd[], depth: number, c: number, x = 0, y = 0, z = 0, bevel = 0.02, line = 0.03) => k.mesh(slab(softShape(pts), depth, Math.min(bevel, depth * 0.45)), c, x, y, z, line, g) as THREE.Mesh;
const turn = (k: O, g: O, pts: [number, number][], c: number, x = 0, y = 0, z = 0, seg = 24, line = 0.03) => k.mesh(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(Math.max(0.0005, r), h)), seg), c, x, y, z, line, g) as THREE.Mesh;
const pipe = (k: O, g: O, pts: P3[], r: number, c: number, seg = 20, line = 0.02) => k.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V), false, "catmullrom", 0.5), seg, r, 9, false), c, 0, 0, 0, line, g) as THREE.Mesh;
const rod = (k: O, g: O, a: P3, b: P3, r: number, c: number, line = 0.015) => { const A = V(a), B = V(b), d = B.clone().sub(A), m = k.mesh(new THREE.CylinderGeometry(r, r, d.length(), 12), c, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2, line, g) as THREE.Mesh; m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; };
const tag = (A: O, k: O, g: O, text: string[], w: number, h: number, bg: string, fg: string, x: number, y: number, z: number, glow = false) => { const l = A.label(k, text, w, h, bg, fg, 0, 0, 0, 0, glow) as THREE.Mesh; if (!l) return l; l.removeFromParent(); l.position.set(x, y, z); g.add(l); return l; };
/** Mantel redondo que cae con sus pliegues: el vuelo ondula más cuanto más abajo. */
export function drape(r: number, h: number, folds: number, amp: number, over = 0.05): THREE.BufferGeometry {
  const seg = folds * 8, rows = 7, pos: number[] = [], idx: number[] = []; for (let j = 0; j <= rows; j++) { const v = j / rows; for (let i = 0; i < seg; i++) { const a = (i / seg) * PI * 2, w = Math.sin(a * folds), q = r + over * v + amp * v * w; pos.push(Math.cos(a) * q, -h * v, Math.sin(a) * q); } }
  const top = pos.length / 3; pos.push(0, 0.004, 0); for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + ((i + 1) % seg), c = a + seg, d = b + seg; idx.push(a, b, c, b, d, c); } for (let i = 0; i < seg; i++) idx.push(top, (i + 1) % seg, i);
  const low = pos.length / 3; pos.push(0, -h, 0); const L = rows * seg; for (let i = 0; i < seg; i++) idx.push(low, L + i, L + ((i + 1) % seg));
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(idx); const n = g.toNonIndexed(); n.computeVertexNormals(); g.computeVertexNormals(); return g;
}
const flame = (k: O, g: O, x: number, y: number, z: number, s: number) => { const f = k.group(x, y, z, g), a = turn(k, f, [[0.001, -0.02], [0.022, 0.0], [0.028, 0.02], [0.02, 0.05], [0.008, 0.085], [0.001, 0.11]], 0xff9a2a, 0, 0, 0, 14, 0.012); a.castShadow = false; turn(k, f, [[0.001, -0.004], [0.013, 0.008], [0.014, 0.022], [0.001, 0.056]], 0xfff0a0, 0, 0, 0.018, 12, 0).castShadow = false; f.scale.setScalar(s); k.ups?.push((t: number) => { f.scale.set(s * (1 + 0.06 * Math.sin(t * 13 + x)), s * (1 + 0.12 * Math.sin(t * 9 + x * 3)), s); f.rotation.z = 0.08 * Math.sin(t * 6.3 + x); }); return f; };
/** Flor de cinco pétalos mirando hacia fuera. */
function bloom(k: O, g: O, x: number, y: number, z: number, r: number, c: number, tilt = 0, spin = 0) { const f = k.group(x, y, z, g); f.rotation.set(tilt, spin, 0, "YXZ"); for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2 + 0.3, p = k.mesh(new THREE.SphereGeometry(1, 12, 8), c, Math.cos(a) * r * 0.62, 0, Math.sin(a) * r * 0.62, 0.01, f) as THREE.Mesh; p.scale.set(r * 0.52, r * 0.24, r * 0.42); p.rotation.y = -a; } const m = k.mesh(new THREE.SphereGeometry(r * 0.32, 12, 8), 0xffd23a, 0, r * 0.13, 0, 0.008, f) as THREE.Mesh; m.scale.y = 0.6; return f; }

// ------------------------------------------------------------------------------------------------ la cita
/** Mesa para dos: mantel hasta el suelo, dos platos con su cena, copas, una vela y una rosa. */
export function dinnerTable(k: O, g: O) {
  k.mesh(drape(0.44, 0.74, 9, 0.035), WHITE, 0, 0.78, 0, 0.02, g); k.mesh(drape(0.445, 0.2, 9, 0.012, 0.012), RED, 0, 0.787, 0, 0.014, g);
  [-0.23, 0.23].forEach((x, i) => { turn(k, g, [[0.001, 0], [0.08, 0], [0.135, 0.016], [0.13, 0.022], [0.08, 0.01], [0.001, 0.01]], 0xffffff, x, 0.795, 0.08, 26, 0.012); const m = k.mesh(new THREE.SphereGeometry(0.07, 18, 10), i ? 0xb5562a : 0xe0a24a, x, 0.82, 0.08, 0.014, g) as THREE.Mesh; m.scale.set(1.1, 0.5, 0.8); [-0.05, 0.05].forEach((d) => k.ball(0.022, 0x4aa83a, x + d, 0.818, 0.135, g));
    turn(k, g, [[0.001, 0], [0.036, 0], [0.036, 0.006], [0.006, 0.012], [0.006, 0.085], [0.034, 0.12], [0.044, 0.17], [0.038, 0.2], [0.034, 0.2], [0.001, 0.13]], 0xdff0fa, x * 1.35, 0.795, -0.12, 18, 0.012); turn(k, g, [[0.001, 0.098], [0.034, 0.12], [0.043, 0.155], [0.001, 0.157]], 0x9a1a3a, x * 1.35, 0.7965, -0.12, 18, 0); });
  turn(k, g, [[0.001, 0], [0.06, 0], [0.062, 0.014], [0.018, 0.024], [0.018, 0.06], [0.034, 0.075], [0.03, 0.085], [0.001, 0.085]], GOLD, 0, 0.795, 0, 20, 0.012); k.cyl(0.02, 0.022, 0.2, 0xfff6e0, 0, 0.98, 0, g, 14); flame(k, g, 0, 1.1, 0, 0.85);
  const v = k.group(0.02, 0.795, 0.2, g); turn(k, v, [[0.001, 0], [0.028, 0], [0.034, 0.03], [0.014, 0.07], [0.018, 0.09], [0.001, 0.085]], 0x5fb4e6, 0, 0, 0, 16, 0.01); pipe(k, v, [[0, 0.08, 0], [0.008, 0.14, 0], [0, 0.2, 0.004]], 0.006, 0x2e8b3a, 8, 0.006); const r = k.mesh(new THREE.SphereGeometry(0.032, 14, 10), RED, 0, 0.215, 0.004, 0.01, v) as THREE.Mesh; r.scale.y = 0.85;
}

// ------------------------------------------------------------------------------------------------ deporte
/** Canasta: poste acolchado, tablero blanco con su cuadro, aro naranja y red. `k.focus`: el aro (el plano de detalle lo enseña de cerca). */
export function hoop(k: O, g: O) {
  k.box(0.2, 1.7, 0.2, 0x2a5ad0, 0, 0.87, 0, 0.05, g); k.box(0.5, 0.05, 0.5, 0x4a4e58, 0, 0.025, 0, 0.012, g); pipe(k, g, [[0, 1.6, 0], [0, 2.6, 0], [0, 2.98, 0.14], [0, 3.1, 0.62]], 0.07, 0x5a5e6a, 22, 0.02); rod(k, g, [0, 2.3, 0.02], [0, 3.4, 0.64], 0.03, 0x5a5e6a);
  const b = k.group(0, 3.32, 0.72, g); cut(k, b, [[-0.9, -0.5, 0.1], [0.9, -0.5, 0.1], [0.9, 0.52, 0.2], [-0.9, 0.52, 0.2]], 0.06, WHITE, 0, 0, 0, 0.015, 0.03);
  const frame = (w: number, h: number, t: number, c: number, y: number) => { [-1, 1].forEach((s) => { k.box(t, h, 0.014, c, s * (w / 2 - t / 2), y, 0.036, 0.003, b); k.box(w, t, 0.014, c, 0, y + s * (h / 2 - t / 2), 0.036, 0.003, b); }); }; frame(1.66, 0.88, 0.045, 0x2a5ad0, 0.01); frame(0.62, 0.46, 0.05, RED, -0.15);
  k.box(0.2, 0.12, 0.12, 0xff6a1a, 0, -0.27, 0.08, 0.02, b); const y = -0.27, z = 0.36, ring = k.mesh(new THREE.TorusGeometry(0.235, 0.022, 10, 34), 0xff6a1a, 0, y, z, 0.014, b) as THREE.Mesh; ring.rotation.x = PI / 2;
  const net = k.group(0, y, z, b), N = 10, R = (v: number) => 0.225 - 0.09 * v + 0.02 * Math.sin(v * 9), P = (i: number, v: number): P3 => { const a = (i / N) * PI * 2; return [Math.cos(a) * R(v), -0.4 * v, Math.sin(a) * R(v)]; };
  for (let i = 0; i < N; i++) [1, -1].forEach((s) => pipe(k, net, [0, 1, 2, 3, 4].map((j) => P(i + s * j * 0.5, j / 4)), 0.007, 0xffffff, 10, 0)); [0.5, 1].forEach((v) => { const q = k.mesh(new THREE.TorusGeometry(R(v), 0.007, 6, 28), 0xffffff, 0, -0.4 * v, 0, 0, net) as THREE.Mesh; q.rotation.x = PI / 2; }); k.focus = b;
}
/** Disco de pesas con su llanta. */
const plate = (k: O, g: O, x: number, y: number, z: number, r: number, c: number, w = 0.05) => { const p = turn(k, g, [[0.03, -w / 2], [r * 0.94, -w / 2], [r, -w / 3], [r, w / 3], [r * 0.94, w / 2], [r * 0.72, w / 2], [r * 0.68, w / 4], [r * 0.4, w / 4], [r * 0.34, w / 2], [0.03, w / 2]], c, x, y, z, 28, 0.02); p.rotation.z = -PI / 2; return p; };
/** Jaula de sentadillas: montantes con agujeros, soportes y barra con discos de colores. */
export function squatRack(k: O, g: O) {
  const F = 0x2c2f3a; [-0.6, 0.6].forEach((x) => { [-0.5, 0.42].forEach((z) => { k.box(0.09, 2.26, 0.09, F, x, 1.13, z, 0.015, g); if (z > 0) for (let i = 0; i < 9; i++) { const h = k.cyl(0.014, 0.014, 0.012, 0xaab0ba, x, 0.7 + i * 0.16, z + 0.047, g, 8); h.rotation.x = PI / 2; } }); k.box(0.1, 0.09, 1.14, F, x, 0.05, -0.03, 0.02, g); k.box(0.08, 0.08, 0.98, RED, x, 2.2, -0.04, 0.02, g); k.box(0.07, 0.05, 0.86, 0xf2b02a, x, 0.86, -0.04, 0.012, g); k.box(0.12, 0.1, 0.07, 0xf2b02a, x, 1.335, 0.49, 0.015, g); });
  k.box(1.28, 0.1, 0.09, F, 0, 2.2, 0.42, 0.02, g); k.box(1.28, 0.1, 0.09, F, 0, 2.2, -0.5, 0.02, g); k.box(0.5, 0.13, 0.02, 0xf4f4f2, 0, 2.2, 0.472, 0.01, g); k.box(0.34, 0.05, 0.022, RED, 0, 2.2, 0.478, 0.008, g);
  rod(k, g, [-1.02, 1.41, 0.5], [1.02, 1.41, 0.5], 0.02, CHROME, 0.01); [-1, 1].forEach((s) => { plate(k, g, s * 0.8, 1.41, 0.5, 0.235, RED, 0.06); plate(k, g, s * 0.865, 1.41, 0.5, 0.2, 0x2a6ad6, 0.05); plate(k, g, s * 0.915, 1.41, 0.5, 0.14, 0xf2b02a, 0.04); k.cyl(0.032, 0.032, 0.05, CHROME, s * 0.965, 1.41, 0.5, g, 12).rotation.z = PI / 2; });
}
/** Mancuernero: dos baldas inclinadas con mancuernas de colores, de menor a mayor. */
export function dumbbellRack(k: O, g: O) {
  const F = 0x2c2f3a; [-0.72, 0.72].forEach((x) => { cut(k, g, [[-0.25, 0, 0.03], [0.25, 0, 0.03], [0.25, 0.1, 0.03], [0.02, 0.92, 0.04], [-0.12, 0.92, 0.04], [-0.2, 0.1, 0.03]], 0.06, F, x, 0, 0, 0.012, 0.02).rotation.y = -PI / 2; });
  const C = [0x3ab8c8, 0x3a9a4a, 0xf2b02a, 0xf07a2a, RED, 0x7a3ac8]; [[0.42, 0.1], [0.78, -0.04]].forEach(([y, z], r) => { const sh = k.box(1.46, 0.05, 0.28, 0x4a4e5c, 0, y, z, 0.012, g); sh.rotation.x = 0.22; k.box(1.46, 0.07, 0.03, F, 0, y - 0.01, z + 0.15, 0.008, g);
    for (let i = 0; i < 6; i++) { const s = 0.72 + 0.09 * i + 0.1 * (1 - r), x = -0.6 + i * 0.24, d = k.group(x, y + 0.085 * s, z + 0.02, g); d.rotation.x = 0.22; const h = k.cyl(0.018, 0.018, 0.2, CHROME, 0, 0, 0, d, 10); h.rotation.x = PI / 2; [-1, 1].forEach((q) => { const w = turn(k, d, [[0.001, -0.032 * s], [0.052 * s, -0.032 * s], [0.062 * s, -0.018 * s], [0.062 * s, 0.018 * s], [0.052 * s, 0.032 * s], [0.001, 0.032 * s]], C[(i + r * 2) % 6], 0, 0, q * 0.085, 14, 0.012); w.rotation.x = PI / 2; }); } });
}

// ------------------------------------------------------------------------------------------------ juicio, discurso, premio
/** Atril: cuerpo con paneles y moldura, tablero inclinado con papeles y dos micros de cuello de ganso. */
export function podium(A: O, k: O, g: O, c: number, text?: string, bg?: string) {
  cut(k, g, [[-0.33, 0.06, 0.02], [0.33, 0.06, 0.02], [0.36, 1.1, 0.02], [-0.36, 1.1, 0.02]], 0.46, c, 0, 0, 0, 0.02, 0.03); k.box(0.78, 0.09, 0.54, tint(c, 0.72), 0, 0.045, 0, 0.02, g); k.box(0.78, 0.055, 0.54, tint(c, 0.72), 0, 1.1, 0, 0.018, g);
  const top = k.box(0.82, 0.06, 0.52, tint(c, 1.18), 0, 1.185, -0.01, 0.018, g); top.rotation.x = 0.17; const pp = k.box(0.3, 0.008, 0.24, 0xffffff, 0, 1.225, -0.05, 0.003, g); pp.rotation.x = 0.17; k.box(0.8, 0.05, 0.035, tint(c, 0.72), 0, 1.165, 0.245, 0.012, g);
  if (text) { const q = has("clean_frame") ? k.group(0, 0, 0, g) : g; if (q !== g) q.userData.tag = true;   /* placa y marco, juntos: enteros o fuera («…ASS OF '26» cortado por el borde, 27-12-2026) */ k.box(0.64, 0.25, 0.02, GOLD, 0, 0.8, 0.236, 0.02, q); tag(A, k, q, [text], 0.58, 0.19, bg ?? "#1d3a6a", "#ffffff", 0, 0.8, 0.249); } else k.box(0.5, 0.36, 0.02, tint(c, 1.12), 0, 0.78, 0.236, 0.03, g); k.box(0.5, 0.3, 0.02, tint(c, 0.84), 0, 0.34, 0.236, 0.03, g); k.box(0.42, 0.22, 0.02, tint(c, 1.1), 0, 0.34, 0.243, 0.025, g);
  // un solo micro, a un lado y por debajo de la cara, con su espuma: los dos cuellos de ganso que se juntaban en medio parecían el asa de un bolso, y delante de la boca (1-1-2027)
  pipe(k, g, [[0.27, 1.2, -0.06], [0.285, 1.3, -0.08], [0.25, 1.37, -0.09], [0.185, 1.375, -0.1]], 0.012, INK, 20, 0.008); k.cyl(0.03, 0.036, 0.022, 0x3a3d48, 0.27, 1.215, -0.06, g, 18); const mc = k.mesh(new THREE.CapsuleGeometry(0.036, 0.04, 8, 18), 0x4a4f60, 0.15, 1.368, -0.106, 0.012, g) as THREE.Mesh; mc.rotation.set(0.25, 0, PI / 2 - 0.16); const ring = k.cyl(0.027, 0.027, 0.018, 0xc2c9d6, 0.192, 1.375, -0.1, g, 16); ring.rotation.z = PI / 2;
  const gl = k.cyl(0.036, 0.03, 0.1, 0xbfe6f6, -0.27, 1.26, -0.04, g, 20); gl.rotation.x = 0.17;
}
/** Estrado del juez: frente con cuarterones, moldura, balanza dorada, placa con su nombre, taco del mazo y sillón de respaldo alto. */
export function judgeBench(A: O, k: O, g: O, w: number, c: number, text?: string) {
  k.box(w, 0.4, 1.6, tint(c, 0.62), 0, 0.2, -0.3, 0.02, g); k.box(w, 1.44, 0.12, c, 0, 0.76, 0.45, 0.02, g); k.box(w + 0.06, 0.14, 0.17, tint(c, 0.7), 0, 0.07, 0.46, 0.02, g); k.box(w + 0.12, 0.09, 0.56, tint(c, 1.28), 0, 1.525, 0.28, 0.025, g); k.box(w + 0.06, 0.05, 0.46, tint(c, 0.8), 0, 1.46, 0.3, 0.012, g);
  const n = Math.max(3, Math.round(w / 0.8) | 1), q = w / n; for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * q; if (i !== (n - 1) / 2) { k.box(q - 0.16, 1.0, 0.02, tint(c, 0.76), x, 0.8, 0.514, 0.03, g); k.box(q - 0.26, 0.9, 0.02, tint(c, 1.14), x, 0.8, 0.522, 0.03, g); } if (i) k.box(0.07, 1.26, 0.045, tint(c, 1.2), -w / 2 + i * q, 0.8, 0.52, 0.015, g); }
  const e = k.group(0, 0.86, 0.52, g), d = turn(k, e, [[0.001, -0.02], [0.3, -0.02], [0.33, 0.0], [0.3, 0.02], [0.27, 0.012], [0.001, 0.012]], GOLD, 0, 0, 0, 36, 0.02); d.rotation.x = PI / 2; const f = k.cyl(0.265, 0.265, 0.01, 0x23407a, 0, 0, 0.014, e, 34); f.rotation.x = PI / 2;
  rod(k, e, [0, -0.17, 0.03], [0, 0.17, 0.03], 0.014, GOLD, 0.008); rod(k, e, [-0.15, 0.11, 0.03], [0.15, 0.11, 0.03], 0.011, GOLD, 0.008); k.box(0.14, 0.03, 0.02, GOLD, 0, -0.175, 0.03, 0.008, e); [-0.14, 0.14].forEach((x) => { [-0.04, 0.04].forEach((a) => rod(k, e, [x, 0.11, 0.03], [x + a, -0.01, 0.03], 0.004, GOLD, 0)); cut(k, e, [[-0.055, 0, 0.004], [0.055, 0, 0.004], [0.035, -0.035, 0.02], [-0.035, -0.035, 0.02]], 0.02, GOLD, x, -0.01, 0.03, 0.005, 0.008); });
  k.cyl(0.085, 0.095, 0.045, 0x7a4422, w * 0.24, 1.59, 0.3, g, 22); const np = k.group(-w * 0.24, 1.62, 0.44, g); cut(k, np, [[-0.2, -0.05, 0.01], [0.2, -0.05, 0.01], [0.2, 0.05, 0.02], [-0.2, 0.05, 0.02]], 0.05, GOLD, 0, 0, 0, 0.01, 0.014); tag(A, k, np, ["JUDGE"], 0.34, 0.08, "#23262f", "#ffd97a", 0, 0, 0.028);
  const ch = k.group(0, 0.4, -0.62, g); cut(k, ch, [[-0.36, 0.3, 0.06], [0.36, 0.3, 0.06], [0.4, 1.5, 0.16], [0, 1.62, 0.2], [-0.4, 1.5, 0.16]], 0.07, 0x4a2414, 0, 0, -0.15, 0.02, 0.03);   /* la madera del respaldo rozaba la pared: salía un garabato alrededor del sillón rojo (26-12-2026) */ cut(k, ch, [[-0.27, 0.45, 0.05], [0.27, 0.45, 0.05], [0.31, 1.42, 0.13], [0, 1.52, 0.16], [-0.31, 1.42, 0.13]], 0.08, 0xa82a2a, 0, 0, -0.13, 0.035, 0.015); [[-0.13, 0.8], [0.13, 0.8], [0, 1.02], [-0.15, 1.22], [0.15, 1.22]].forEach(([x, y]) => k.ball(0.018, GOLD, x, y, -0.085, ch)); k.box(0.66, 0.14, 0.6, 0xa82a2a, 0, 0.44, 0.08, 0.05, ch); k.cyl(0.04, 0.05, 0.4, INK, 0, 0.2, 0.05, ch, 12);
  if (text) tag(A, k, g, [text], 1.5, 0.24, "#23262f", "#ffd97a", 0, 1.27, 0.545);
}

// ------------------------------------------------------------------------------------------------ comer, curarse
/** Mesa del concurso: mantel con sus pliegues, cenefa de estrellas y bandejas de perritos. */
export function contestTable(A: O, k: O, g: O, w: number, text?: string) {
  k.box(w, 0.06, 0.9, WHITE, 0, 1.0, 0, 0.012, g); const n = Math.round(w / 0.32); for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * (w / n); cut(k, g, [[-w / n / 2 + 0.004, 0.14, 0.02], [w / n / 2 - 0.004, 0.14, 0.02], [w / n / 2 - 0.012, 0.98, 0.01], [-w / n / 2 + 0.012, 0.98, 0.01]], 0.07, i % 2 ? 0x2450c8 : 0x2a5ae0, x, 0, 0.44, 0.03, 0.012); }
  k.box(w + 0.02, 0.15, 0.03, RED, 0, 0.93, 0.488, 0.008, g); k.box(w + 0.02, 0.035, 0.034, 0xffffff, 0, 0.85, 0.488, 0.006, g); [-1, 1].forEach((s) => k.box(0.04, 0.86, 0.86, 0x2450c8, s * (w / 2 - 0.02), 0.55, 0, 0.01, g)); [-1, 0, 1].forEach((s) => [-0.36, 0.3].forEach((z) => { rod(k, g, [s * (w / 2 - 0.14), 0.02, z], [s * (w / 2 - 0.14), 0.98, z], 0.025, STEEL); k.cyl(0.035, 0.04, 0.03, INK, s * (w / 2 - 0.14), 0.015, z, g, 12); }));
  const m = Math.floor(w / 0.9); for (let i = 0; i < m; i++) { const x = -w / 2 + (i + 0.5) * (w / m), t = k.group(x, 1.035, 0.16, g); k.box(0.62, 0.025, 0.3, CHROME, 0, 0, 0, 0.012, t); for (let j = 0; j < 4; j++) { const d = k.group(-0.21 + j * 0.14, 0.045, 0, t); d.rotation.y = PI / 2; hotdog(k, d); } k.cyl(0.045, 0.036, 0.13, RED, 0.38, 0.05, -0.02, t, 14); }
  if (text) tag(A, k, g, [text], Math.min(w * 0.7, 2.6), 0.4, "#ffffff", "#d6262e", 0, 0.5, 0.495);
}
/** Perrito caliente tumbado a lo largo de x. */
export function hotdog(k: O, g: O) { [-1, 1].forEach((s) => { const b = k.mesh(new THREE.CapsuleGeometry(0.034, 0.17, 6, 14), 0xe8a850, 0, 0.0, s * 0.026, 0.012, g) as THREE.Mesh; b.rotation.z = PI / 2; }); const s = k.mesh(new THREE.CapsuleGeometry(0.024, 0.21, 6, 14), 0xc0482a, 0, 0.026, 0, 0.01, g) as THREE.Mesh; s.rotation.z = PI / 2; pipe(k, g, [-0.09, -0.06, -0.03, 0, 0.03, 0.06, 0.09].map((x, i) => [x, 0.053, i % 2 ? 0.012 : -0.012] as P3), 0.006, 0xffd23a, 22, 0); }
/** Cama de hospital: colchón, manta remetida, almohada, barandillas, ruedas, gotero y monitor con su latido. */
export function hospBed(A: O, k: O, g: O, c: number) {
  k.box(0.9, 0.08, 2.0, 0xb8c0cc, 0, 0.52, 0, 0.02, g); [[-0.4, -0.88], [0.4, -0.88], [-0.4, 0.88], [0.4, 0.88]].forEach(([x, z]) => { rod(k, g, [x, 0.12, z], [x * 0.8, 0.5, z * 0.78], 0.025, STEEL); const w = k.cyl(0.07, 0.07, 0.04, 0x2a2b31, x, 0.07, z, g, 16); w.rotation.z = PI / 2; k.cyl(0.03, 0.03, 0.044, CHROME, x, 0.07, z, g, 10).rotation.z = PI / 2; });
  k.box(0.94, 0.18, 1.98, 0xfafcff, 0, 0.65, 0, 0.07, g); k.box(0.98, 0.17, 1.24, c, 0, 0.7, 0.4, 0.06, g); k.box(0.985, 0.05, 0.2, 0xffffff, 0, 0.785, -0.18, 0.02, g); const p = k.box(0.62, 0.16, 0.38, 0xffffff, 0, 0.82, -0.72, 0.07, g); p.rotation.x = 0.16;
  cut(k, g, [[-0.5, 0.44, 0.03], [0.5, 0.44, 0.03], [0.5, 1.16, 0.12], [-0.5, 1.16, 0.12]], 0.07, 0xd8b48a, 0, 0, -1.03, 0.02, 0.025); cut(k, g, [[-0.5, 0.36, 0.03], [0.5, 0.36, 0.03], [0.5, 0.82, 0.1], [-0.5, 0.82, 0.1]], 0.06, 0xd8b48a, 0, 0, 1.03, 0.02, 0.025);
  [-1, 1].forEach((s) => { const y = 0.98; pipe(k, g, [[s * 0.5, 0.72, -0.3], [s * 0.5, y, -0.26], [s * 0.5, y + 0.01, 0.1], [s * 0.5, y, 0.46], [s * 0.5, 0.72, 0.5]], 0.018, CHROME, 22, 0.012); [-0.08, 0.1, 0.28].forEach((z) => rod(k, g, [s * 0.5, 0.74, z], [s * 0.5, y, z], 0.01, CHROME, 0.008)); });
  const iv = k.group(-0.74, 0, -0.7, g); [0, 1, 2, 3].forEach((i) => rod(k, iv, [0, 0.07, 0], [0.2 * Math.cos(i * PI / 2 + 0.6), 0.03, 0.2 * Math.sin(i * PI / 2 + 0.6)], 0.014, STEEL)); rod(k, iv, [0, 0.05, 0], [0, 1.92, 0], 0.014, CHROME); rod(k, iv, [-0.12, 1.9, 0], [0.12, 1.9, 0], 0.01, CHROME); cut(k, iv, [[-0.07, -0.13, 0.03], [0.07, -0.13, 0.03], [0.07, 0.11, 0.03], [-0.07, 0.11, 0.03]], 0.05, 0xdaf1ff, 0.1, 1.74, 0.02, 0.018, 0.016); k.box(0.12, 0.11, 0.055, 0x8fd0f4, 0.1, 1.68, 0.02, 0.02, iv); k.box(0.07, 0.05, 0.004, 0xffffff, 0.1, 1.77, 0.05, 0.002, iv); pipe(k, iv, [[0.1, 1.6, 0.02], [0.16, 1.3, 0.1], [0.34, 1.0, 0.16], [0.44, 0.86, 0.3]], 0.006, 0xbfe6ff, 18, 0.006);
  const mo = k.group(0.76, 0, -0.78, g); monitor(A, k, mo, 1.5);
  bedTuck(k, g, 0.98, c, 0.785, -0.82);
}
/** Monitor de constantes en su pie, con el latido que corre por la pantalla. */
export function monitor(A: O, k: O, g: O, y: number) {
  [0, 1, 2, 3].forEach((i) => rod(k, g, [0, 0.07, 0], [0.2 * Math.cos(i * PI / 2 + 0.8), 0.03, 0.2 * Math.sin(i * PI / 2 + 0.8)], 0.016, STEEL)); rod(k, g, [0, 0.05, 0], [0, y - 0.15, 0], 0.018, STEEL); k.box(0.46, 0.36, 0.12, 0xe4e8ee, 0, y, 0, 0.04, g); k.box(0.39, 0.29, 0.012, 0x10202a, 0, y, 0.06, 0.015, g);
  const beat: P3[] = [[-0.17, 0, 0], [-0.1, 0, 0], [-0.075, 0.02, 0], [-0.05, 0, 0], [-0.03, -0.03, 0], [-0.005, 0.1, 0], [0.02, -0.05, 0], [0.04, 0, 0], [0.09, 0, 0], [0.11, 0.018, 0], [0.13, 0, 0], [0.17, 0, 0]]; const L = k.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(beat.map(V), false, "catmullrom", 0.1), 60, 0.007, 5, false), 0x4aff8a, 0, y + 0.02, 0.07, 0, g) as THREE.Mesh; L.material = A.T(0x4aff8a, 0.9); L.castShadow = false;
  const dot = k.ball(0.014, 0xeafff2, 0, y + 0.02, 0.074, g) as THREE.Mesh; dot.material = A.T(0xeafff2, 1); dot.castShadow = false; const X = beat.map((p) => p[0]), Y = beat.map((p) => p[1]); k.ups?.push((t: number) => { const u = -0.17 + 0.34 * ((t * 0.9) % 1); let i = 1; while (i < X.length - 1 && X[i] < u) i++; const f = (u - X[i - 1]) / (X[i] - X[i - 1]); dot.position.set(u, y + 0.02 + Y[i - 1] + (Y[i] - Y[i - 1]) * f, 0.074); });
  [0x4aff8a, 0xffd23a, 0x5ac8ff].forEach((c, i) => { const b = k.box(0.05, 0.022, 0.006, c, -0.12 + i * 0.075, y - 0.105, 0.068, 0.002, g); b.material = A.T(c, 0.8); });
}
/** Radiografía en su caja de luz: calavera, costillas, columna y pelvis. */
export function xray(A: O, k: O, g: O) {
  [-0.5, 0.5].forEach((x) => { rod(k, g, [x, 0.03, -0.02], [x, 1.35, -0.02], 0.026, STEEL); rod(k, g, [x, 0.04, -0.2], [x, 0.04, 0.2], 0.024, STEEL); }); k.box(1.3, 0.94, 0.09, 0xd8dee8, 0, 1.75, 0, 0.04, g); const s = k.box(1.16, 0.8, 0.012, 0x17314e, 0, 1.75, 0.045, 0.02, g); s.material = A.T(0x17314e, 0.25);
  const B = 0xe6f4ff, b = k.group(0, 1.75, 0.056, g), glow = (m: THREE.Mesh) => { m.material = A.T(B, 0.55); m.castShadow = false; return m; }, bone = (p: P3[], r: number) => glow(pipe(k, b, p, r, B, 14, 0));
  const sk = glow(k.mesh(new THREE.SphereGeometry(0.105, 20, 14), B, 0, 0.26, 0, 0, b) as THREE.Mesh); sk.scale.set(1, 1.05, 0.12); glow(k.box(0.11, 0.07, 0.016, B, 0, 0.165, 0, 0.012, b)); [-0.04, 0.04].forEach((x) => { const e = k.ball(0.028, 0x17314e, x, 0.255, 0.012, b) as THREE.Mesh; e.scale.z = 0.2; e.castShadow = false; });
  for (let i = 0; i < 7; i++) glow(k.box(0.042, 0.042, 0.016, B, 0, 0.095 - i * 0.056, 0, 0.012, b)); for (let i = 0; i < 4; i++) [-1, 1].forEach((q) => bone([[q * 0.02, 0.07 - i * 0.06, 0], [q * (0.11 + 0.015 * i), 0.075 - i * 0.06, 0], [q * (0.15 + 0.014 * i), 0.03 - i * 0.06, 0], [q * (0.09 + 0.012 * i), -0.005 - i * 0.06, 0]], 0.0095)); [-1, 1].forEach((q) => { bone([[q * 0.02, 0.1, 0], [q * 0.17, 0.115, 0]], 0.011); bone([[q * 0.19, 0.1, 0], [q * 0.25, -0.05, 0], [q * 0.24, -0.2, 0]], 0.013); }); const pv = glow(cut(k, b, [[-0.13, 0.04, 0.03], [0.13, 0.04, 0.03], [0.07, -0.06, 0.03], [-0.07, -0.06, 0.03]], 0.014, B, 0, -0.32, 0, 0.005, 0)); void pv;
}

// ------------------------------------------------------------------------------------------------ despedidas y flores
/** Jarrón de pie con un ramo de flores de verdad. */
export function flowerStand(k: O, g: O) {
  turn(k, g, [[0.001, 0], [0.15, 0], [0.16, 0.03], [0.1, 0.06], [0.09, 0.3], [0.13, 0.42], [0.19, 0.52], [0.2, 0.55], [0.17, 0.55], [0.001, 0.5]], 0xf4f0e6, 0, 0, 0, 26, 0.025); const r = k.mesh(new THREE.TorusGeometry(0.1, 0.014, 8, 26), GOLD, 0, 0.08, 0, 0.006, g) as THREE.Mesh; r.rotation.x = PI / 2;
  for (let i = 0; i < 9; i++) { const a = i * 0.7, l = k.mesh(new THREE.SphereGeometry(1, 10, 8), i % 2 ? 0x2e8b3a : 0x4aa84a, Math.cos(a) * 0.2, 0.62 + 0.03 * (i % 3), Math.sin(a) * 0.2, 0.012, g) as THREE.Mesh; l.scale.set(0.11, 0.03, 0.05); l.rotation.set(0, -a, 0.35); }
  const C = [0xff7aa8, 0xffffff, 0xff3a6a, 0xffd0e4, 0xc88aff]; [[0, 0.86, 0.02, 0.1], [-0.13, 0.78, 0.07, 0.09], [0.13, 0.79, 0.06, 0.09], [-0.05, 0.73, 0.16, 0.09], [0.08, 0.71, 0.16, 0.085], [-0.17, 0.68, 0.1, 0.075], [0.18, 0.68, 0.11, 0.075], [-0.1, 0.82, -0.09, 0.085], [0.1, 0.83, -0.08, 0.085]].forEach(([x, y, z, s], i) => bloom(k, g, x, y, z, s, C[i % 5], 0.5 + z * 3.4, Math.atan2(x, z + 0.12)));
}
/** Ataúd: tapa de dos aguas, molduras, asas doradas, cojín y corona de flores encima, sobre dos caballetes con paño. */
export function coffin(k: O, g0: O) {   // 27-12-2026: 28 cm más bajo; el cura solo asomaba los ojos por encima de las flores
  const LOW = 0.28, g = k.group(0, -LOW, 0, g0), W = 0x7a4422; [-0.62, 0.62].forEach((x) => { cut(k, g, [[-0.4, LOW, 0.02], [0.4, LOW, 0.02], [0.34, 0.58, 0.03], [-0.34, 0.58, 0.03]], 0.5, 0x2c2f3a, x, 0, 0, 0.03, 0.025); });
  cut(k, g, [[-0.96, 0.6, 0.05], [0.96, 0.6, 0.05], [1.05, 1.04, 0.05], [-1.05, 1.04, 0.05]], 0.7, W, 0, 0, 0, 0.04, 0.035); k.box(2.16, 0.055, 0.78, tint(W, 1.35), 0, 1.05, 0, 0.02, g); k.box(1.98, 0.05, 0.74, tint(W, 0.7), 0, 0.62, 0, 0.015, g); cut(k, g, [[-0.36, 0, 0.03], [0.36, 0, 0.03], [0.24, 0.13, 0.05], [-0.24, 0.13, 0.05]], 2.04, tint(W, 1.12), 0, 1.075, 0, 0.03, 0.03).rotation.y = PI / 2;
  [-0.68, 0, 0.68].forEach((x) => { [-0.13, 0.13].forEach((d) => k.ball(0.032, GOLD, x + d, 0.84, 0.375, g)); pipe(k, g, [[x - 0.13, 0.84, 0.38], [x - 0.1, 0.78, 0.42], [x + 0.1, 0.78, 0.42], [x + 0.13, 0.84, 0.38]], 0.018, GOLD, 16, 0.01); });
  const C = [0xffffff, 0xff7aa8, 0xffffff, 0xff3a6a, 0xffd0e4]; for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; bloom(k, g, Math.cos(a) * 0.36, 1.23 + 0.02 * (i % 2), Math.sin(a) * 0.16, 0.085, C[i % 5], 0.25, a); } for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 + 0.2, l = k.mesh(new THREE.SphereGeometry(1, 10, 8), 0x2e8b3a, Math.cos(a) * 0.46, 1.215, Math.sin(a) * 0.23, 0.01, g) as THREE.Mesh; l.scale.set(0.1, 0.02, 0.045); l.rotation.y = -a; }
}
/** Caja registradora: cuerpo inclinado, teclado de colores, cajón y pantalla girada hacia el cliente. */
export function register(A: O, k: O, g: O) {
  cut(k, g, [[-0.19, 0, 0.02], [0.19, 0, 0.02], [0.19, 0.12, 0.02], [-0.12, 0.24, 0.03], [-0.19, 0.24, 0.03]], 0.42, 0x3a3e4a, 0, 0, 0, 0.02, 0.025).rotation.y = -PI / 2; k.box(0.4, 0.085, 0.02, 0x565b6a, 0, 0.055, 0.195, 0.01, g); k.box(0.1, 0.016, 0.02, CHROME, 0, 0.06, 0.208, 0.004, g);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { const b = k.box(0.045, 0.018, 0.04, r === 2 && i === 4 ? 0x3ad06a : i === 4 ? RED : 0xf4f4f2, -0.13 + i * 0.065, 0.152 + r * 0.026, 0.125 - r * 0.066, 0.006, g); b.rotation.x = 0.37; }
  rod(k, g, [0, 0.2, -0.13], [0, 0.36, -0.13], 0.02, STEEL); k.box(0.34, 0.2, 0.05, INK, 0, 0.44, -0.12, 0.025, g); const s = k.box(0.29, 0.15, 0.01, 0x7af0a8, 0, 0.44, -0.092, 0.01, g); s.material = A.T(0x7af0a8, 0.8); k.focus = s;
}
/** Barra de vida del jefe final, con su nombre y un marco de videojuego. */
export function hpSign(A: O, k: O, g: O, text: string) {
  [-1.1, 1.1].forEach((x) => { k.box(0.11, 2.95, 0.11, 0x343846, x, 1.475, 0, 0.02, g); k.box(0.3, 0.07, 0.3, 0x343846, x, 0.035, 0, 0.02, g); }); cut(k, g, [[-1.26, -0.36, 0.08], [1.26, -0.36, 0.08], [1.26, 0.36, 0.08], [-1.26, 0.36, 0.08]], 0.12, 0x23262f, 0, 3.12, 0, 0.03, 0.035); cut(k, g, [[-1.19, -0.29, 0.06], [1.19, -0.29, 0.06], [1.19, 0.29, 0.06], [-1.19, 0.29, 0.06]], 0.02, GOLD, 0, 3.12, 0.062, 0.006, 0.01); cut(k, g, [[-1.15, -0.25, 0.05], [1.15, -0.25, 0.05], [1.15, 0.25, 0.05], [-1.15, 0.25, 0.05]], 0.02, 0x14161e, 0, 3.12, 0.07, 0.006, 0);
  tag(A, k, g, [text], 1.5, 0.24, "#14161e", "#ffd23a", 0, 3.23, 0.084, true); k.box(1.98, 0.17, 0.02, 0x3a3f4e, 0, 2.99, 0.084, 0.04, g); for (let i = 0; i < 10; i++) { const c = i < 6 ? 0x3ae84a : i < 8 ? 0xffb02a : 0x5a1a22, b = k.box(0.168, 0.115, 0.03, c, -0.86 + i * 0.191, 2.99, 0.096, 0.015, g); b.material = A.T(c, i < 8 ? 0.7 : 0.1); }
}
/** Butaca de avión para quien viaja sentado. `userData.back` no: no se estira como la silla de madera. */
export function planeSeat(T: (c: number, e?: number) => THREE.Material): THREE.Group {
  const g = new THREE.Group(); g.userData.air = true; g.name = "butaca"; const add = (geo: THREE.BufferGeometry, c: number, x: number, y: number, z: number) => { const m = new THREE.Mesh(geo, T(c)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; }, C = 0x2f5cc0, R = (w: number, h: number, r: number): Rnd[] => [[-w / 2, 0, r], [w / 2, 0, r], [w / 2, h, r], [-w / 2, h, r]];
  add(slab(softShape(R(0.56, 0.15, 0.05)), 0.54, 0.03), C, 0, 0.33, 0.02); add(slab(softShape([[-0.28, 0, 0.05], [0.28, 0, 0.05], [0.27, 0.78, 0.1], [-0.27, 0.78, 0.1]]), 0.13, 0.04), C, 0, 0.42, -0.29).rotation.x = -0.1; add(slab(softShape(R(0.4, 0.2, 0.06)), 0.05, 0.015), 0xf4f4f2, 0, 0.98, -0.27).rotation.x = -0.1; add(slab(softShape(R(0.42, 0.3, 0.05)), 0.03, 0.01), 0x2448a0, 0, 0.6, -0.225).rotation.x = -0.1;
  [-1, 1].forEach((s) => { add(slab(softShape(R(0.46, 0.06, 0.025)), 0.075, 0.02), 0x3a3f4e, s * 0.325, 0.6, 0.0).rotation.y = PI / 2; add(slab(softShape(R(0.4, 0.3, 0.05)), 0.05, 0.015), 0x565c6e, s * 0.325, 0.31, 0.0).rotation.y = PI / 2; }); add(slab(softShape(R(0.5, 0.33, 0.02)), 0.3, 0.02), 0x565c6e, 0, 0, 0.0); return g;
}
