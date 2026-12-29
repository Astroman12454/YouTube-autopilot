/** LAS SEIS PRUEBAS DEL 30-12-2026: papá y el termostato, «ya casi estoy», ¿dónde cenamos?, la contraseña, el gato encima y la bolsa de bolsas. Claves (`key` de Pieces24): un número o [[cuándo, valor]…]. Metros; de frente es +z. */
import * as THREE from "three";
import { BEAT, when } from "./Beat";
import { flat } from "./Pieces15";
import { paint } from "./Pieces18";
import { key } from "./Pieces24";
import { rnd } from "./Pieces4";
import { cut, pipe, rod, tint, turn } from "./Pieces7";
import { drawn, inked } from "./Props28";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
const PI = Math.PI, INK = 0x1d1d22, WHITE = 0xffffff, GOLD = 0xffc23a, CREAM = 0xfbf7ec, STEEL = 0xc2cad6, FONT = "Montserrat, Arial";
const cl = (v: number) => Math.min(1, Math.max(0, v)), sm = (v: number) => { const u = cl(v); return u * u * (3 - 2 * u); };
const num = (c: any, d: number) => (c === undefined ? d : typeof c === "string" ? parseInt(c.replace("#", ""), 16) : c);
const css = (n: number) => "#" + n.toString(16).padStart(6, "0");
const since = (v: any, d = 0) => BEAT.bt - when(v, d);
type P3 = [number, number, number];

/** TERMOSTATO de pared, grande: `a` grados y, desde `at`, `b` (salta con un golpe y se enciende en naranja). */
export function thermoBig(k: O, g: O, o: O) {
  const q = k.group(0, 0, 0, g), W = 0.92, H = 0.66; k.box(W + 0.12, H + 0.12, 0.05, 0xd8d2c4, 0, 0, -0.03, 0.06, q); k.box(W, H, 0.12, CREAM, 0, 0, 0.03, 0.07, q);
  const face = (t: string, bg: string, fg: string) => drawn(q, W * 0.66, H * 0.66, -0.09, 0.03, 0.094, (c, w, h) => { c.fillStyle = bg; c.beginPath(); c.roundRect(0, 0, w, h, h * 0.12); c.fill(); c.fillStyle = fg; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `900 ${h * 0.74}px ${FONT}`; c.fillText(t + "°", w * 0.53, h * 0.55, w * 0.9); });
  const hot = (v: number, w: number) => (v > w ? ["#ffb04a", "#6a1a08"] : ["#bfe3f2", "#1d3a5a"]) as [string, string], a = +(o.a ?? 62), b = +(o.b ?? 63), A = face(String(a), ...hot(a, b)), B = face(String(b), ...hot(b, a)); [-1, 1].forEach((s) => cut(k, q, [[-0.05, -0.035, 0.01], [0.05, -0.035, 0.01], [0, 0.05, 0.01]], 0.03, s > 0 ? 0xe0503a : 0x3a7ad0, 0.34, s * 0.12 + 0.03, 0.09, 0.006, 0.01).rotation.z = s > 0 ? 0 : PI);
  k.ups.push(() => { const u = o.at === undefined ? -1 : since(o.at); A.visible = u < 0; B.visible = u >= 0; q.scale.setScalar(u >= 0 && u < 0.3 ? 1 + 0.14 * Math.sin((u / 0.3) * PI) : 1); });
}
/** HUELLAS que salen en la pared al echarles polvo: óvalos con sus surcos. `at` cuándo empiezan a verse. */
export function wallPrints(k: O, g: O, o: O) {
  const P = [[-0.5, 0.25], [-0.2, -0.2], [0.24, 0.3], [0.52, -0.12], [0.02, 0.05]]; P.forEach(([x, y], i) => { const m = drawn(g, 0.26, 0.34, x, y, 0.01, (c, w, h) => { c.strokeStyle = "#2a2d44"; c.lineWidth = w * 0.055; for (let r = 1; r < 6; r++) { c.beginPath(); c.ellipse(w / 2, h / 2 + r * 1.5, (w * 0.085) * r, (h * 0.092) * r, 0, r % 2 ? 0.4 : 0, PI * 2 - (r % 2 ? 0 : 0.5)); c.stroke(); } }); m.rotation.z = (rnd(i * 7) - 0.5) * 0.7; k.ups.push(() => { const u = since(o.at ?? 0) - i * 0.12; m.visible = u > 0; m.scale.setScalar(Math.min(1, 0.4 + u * 4)); }); });
}
/** JERSÉIS PUESTOS UNO ENCIMA DE OTRO: rosquillas de punto alrededor del cuerpo, de la cadera a la barbilla, con mangas gordas a los lados. `n` cuántos (clave). La cabeza queda fuera por arriba. */
export function sweaterPile(k: O, g: O, o: O) {
  const C = [0xd6303a, 0x2f7ad0, 0xf2b830, 0x3f9a5a, 0xe87ab0, 0x7a4ab0, 0xf28a3a, 0x2aa6a0, 0xfbf7ec], S: O[] = [];
  C.forEach((c, i) => { const q = k.group(0, 0, 0, g), y = 0.42 + i * 0.082, r = 0.3 + 0.2 * Math.sin(((i + 1.6) / 10) * PI); const m = k.mesh(new THREE.TorusGeometry(r, 0.105, 18, 44), c, 0, y, 0, 0.018, q); m.rotation.x = PI / 2; m.scale.set(1, 0.86, 1); for (let j = 0; j < 12; j++) { const a = (j / 12) * PI + 0.13; const d = paint(k.ball(0.022, tint(c, j % 2 ? 1.35 : 0.72), Math.cos(a) * (r + 0.1), y, Math.sin(a) * (r + 0.1) * 0.86, q)); d.scale.z = 0.5; }
    [-1, 1].forEach((s) => { const b = k.mesh(new THREE.TorusGeometry(0.1 + 0.012 * (i % 3), 0.06, 14, 26), c, s * (0.62 + 0.012 * i), 0.96 - i * 0.05, 0.1, 0.014, q); b.rotation.set(PI / 2, 0, 0); }); S.push(q); });
  k.ups.push(() => { const n = key(o.n, 9); S.forEach((q, i) => { const v = cl(n - i); q.visible = v > 0.02; q.position.y = (1 - sm(v)) * 0.8; q.scale.setScalar(0.7 + 0.3 * sm(v)); }); });
}
/** BARBA QUE CRECE hasta el suelo: mechones largos desde la barbilla (y = 0). `len` (clave, metros), `c` color. */
export function longBeard(k: O, g: O, o: O) {
  const c = num(o.c, 0xe9e6de), q = k.group(0, 0, 0, g), H: O[] = []; for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.05, L = 1 - Math.abs(i - 4) * 0.1, zz = 0.05 - 0.02 * Math.abs(i - 4); const m = pipe(k, q, [[x * 1.05, 0.04, zz - 0.05], [x * 1.25, -0.3 * L, zz + 0.04], [x * 1.1, -0.62 * L, zz + 0.03], [x * 0.55 + 0.02 * (i % 2 ? 1 : -1), -L, zz]], 0.058, i % 2 ? c : tint(c, 0.93), 22, 0.014); H.push(m); k.ball(0.058, c, x * 0.55 + 0.02 * (i % 2 ? 1 : -1), -L, zz, q); }
  k.ups.push((t: number) => { const l = Math.max(0.02, key(o.len, 1)); q.scale.set(Math.min(1.15, 0.7 + l * 0.45), l, 1); q.rotation.z = 0.02 * Math.sin(t * 1.3); q.visible = l > 0.05; });
}
/** ENCUESTA DEL GRUPO en un móvil enorme: la pregunta y las barras, que se empatan. `at` cuándo suben. */
export function pollPhone(k: O, g: O, o: O) {
  const W = 1.5, H = 2.35, A = (o.a ?? ["PIZZA", "TACOS", "SUSHI", "IDK"]) as string[]; k.box(W, H, 0.12, INK, 0, 0, 0, 0.14, g);
  drawn(g, W - 0.12, H - 0.12, 0, 0, 0.064, (c, w, h) => { c.fillStyle = "#eef4ff"; c.beginPath(); c.roundRect(0, 0, w, h, w * 0.08); c.fill(); c.fillStyle = "#2f6fd0"; c.beginPath(); c.roundRect(0, 0, w, h * 0.23, [w * 0.08, w * 0.08, 0, 0]); c.fill(); c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `900 ${h * 0.062}px ${FONT}`; (o.q ?? ["WHERE DO", "WE EAT?"]).forEach((s: string, i: number) => c.fillText(s, w / 2, h * (0.08 + i * 0.075), w * 0.9)); });
  A.forEach((s, i) => { const y = 0.42 - i * 0.4; k.box(1.18, 0.3, 0.03, WHITE, 0, y, 0.08, 0.06, g); const b = k.group(-0.57, y, 0.1, g), m = k.box(1.14, 0.26, 0.02, [0xf2b830, 0x7ac86a, 0xf28a9a, 0xb0b6c4][i % 4], 0.57, 0, 0, 0.05, b); void m; inked(g, [s], 0.66, 0.16, -0.2, y, 0.125, "#1d1d22"); inked(g, ["3"], 0.16, 0.16, 0.46, y, 0.125, "#1d1d22"); k.ups.push(() => { const u = sm((since(o.at ?? 0) - i * 0.12) / 0.4); b.scale.x = Math.max(0.03, u * 0.55); }); });
}
/** SALA DEL CONGRESO (inventada): pared con columnas, bandera de tenedor y cuchillo, tribuna alta y tablón de votos `a`–`b` que cuenta. */
export function voteHall(k: O, g: O, o: O) {
  k.box(7.4, 5.2, 0.1, 0x2f4a86, 0, 2.6, -0.4, 0.02, g); [-2.1, -1.15, 1.15, 2.1].forEach((x) => { k.cyl(0.17, 0.19, 3.9, CREAM, x, 1.95, -0.16, g, 26); k.box(0.52, 0.16, 0.44, CREAM, x, 3.94, -0.16, 0.03, g); k.box(0.52, 0.14, 0.44, CREAM, x, 0.07, -0.16, 0.03, g); }); k.box(5.4, 0.3, 0.5, CREAM, 0, 4.17, -0.16, 0.03, g);
  if (o.board !== 0) { const B = k.group(0, o.by ?? 2.98, 0.0, g); k.box(1.72, 0.94, 0.1, INK, 0, 0, 0, 0.05, B); inked(B, [String(o.t ?? "DINNER")], 1.2, 0.2, 0, 0.3, 0.056, "#ffd23a"); inked(B, ["YES     NO"], 1.3, 0.12, 0, 0.1, 0.056, "#ffffff"); const N = [...Array(7)].map((_, i) => inked(B, [`${i}  -  ${i}`], 1.3, 0.38, 0, -0.18, 0.056, "#7aff9a")); k.ups.push(() => { const v = Math.round(key(o.n, 6)); N.forEach((m, i) => { (m as O).visible = i === v; }); }); }
  if (o.desk !== 0) { k.box(2.5, 1.0, 0.5, 0x7a4326, 0, 0.5, 0.55, 0.05, g); k.box(2.66, 0.09, 0.62, 0x9a5a34, 0, 1.04, 0.55, 0.03, g); cut(k, g, [[-0.24, -0.24, 0.24], [0.24, -0.24, 0.24], [0.24, 0.24, 0.24], [-0.24, 0.24, 0.24]], 0.04, GOLD, 0, 0.56, 0.82, 0.01, 0.014); [-0.07, 0.07].forEach((x) => rod(k, g, [x, 0.42, 0.87], [x, 0.7, 0.87], 0.016, 0x7a4326)); [-0.11, -0.07, -0.03].forEach((x) => rod(k, g, [x, 0.65, 0.87], [x, 0.74, 0.87], 0.009, 0x7a4326)); }
}
/** PANTALLA DE LA CONTRASEÑA: cuadro con puntos que se escriben y, desde `at`, el aviso rojo (o verde con `ok`). `t` título, `err` el texto del aviso, `dots`. */
export function passScreen(k: O, g: O, o: O) { g.scale.setScalar(o.s ?? 1);
  const W = 2.05, H = 1.62; k.box(W + 0.14, H + 0.14, 0.1, 0x3a4150, 0, 0, -0.02, 0.07, g); k.box(0.5, 0.42, 0.08, 0x3a4150, 0, -H / 2 - 0.2, -0.06, 0.03, g); k.box(1.0, 0.06, 0.5, 0x3a4150, 0, -H / 2 - 0.42, 0.05, 0.03, g);
  drawn(g, W, H, 0, 0, 0.034, (c, w, h) => { c.fillStyle = "#e6eefb"; c.fillRect(0, 0, w, h); c.fillStyle = "#2a4a9a"; c.fillRect(0, 0, w, h * 0.17); c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `900 ${h * 0.095}px ${FONT}`; c.fillText(String(o.bank ?? "BANK OF TRASH"), w / 2, h * 0.09, w * 0.9); c.fillStyle = "#1d1d22"; c.font = `900 ${h * 0.1}px ${FONT}`; (o.t ? (Array.isArray(o.t) ? o.t : [o.t]) : ["PASSWORD"]).forEach((s: string, i: number) => c.fillText(s, w / 2, h * (0.3 + i * 0.11), w * 0.92)); });
  k.box(1.6, 0.3, 0.03, WHITE, 0, -0.13, 0.045, 0.05, g); const n = o.dots ?? 8, D = o.word ? [] : [...Array(n)].map((_, i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.052, 24), flat(INK)); m.position.set((i - (n - 1) / 2) * Math.min(0.165, 1.45 / n), -0.13, 0.066); m.userData.noInk = true; g.add(m); return m; }); if (o.word) inked(g, [String(o.word)], 1.4, 0.2, 0, -0.13, 0.066, "#1d1d22");
  const E = k.group(0, -0.52, 0.06, g), c0 = o.ok ? 0x3aa85a : 0xd6303a; k.box(1.72, 0.32, 0.05, c0, 0, 0, 0, 0.06, E); inked(E, Array.isArray(o.err) ? o.err : [String(o.err ?? "WRONG")], 1.56, 0.26, 0, 0, 0.03, "#ffffff");
  k.ups.push(() => { const b = BEAT.bt; D.forEach((m, i) => { m.visible = b > (o.type ?? 0) + i * 0.055; }); const u = o.at === undefined ? 9 : since(o.at); E.visible = u > 0; E.scale.setScalar(u < 0.24 ? 0.6 + 0.5 * Math.sin((cl(u / 0.24)) * PI * 0.62) : 1); g.children[0] && (E.position.x = u > 0 && u < 0.4 && !o.ok ? 0.05 * Math.sin(u * 60) * (1 - u / 0.4) : 0); });
}
/** GATO HECHO UNA ROSCA que respira dormido. `eye` (clave 0–1) abre los ojos; `up` (clave) se pone de pie; `c` color. Un metro = tamaño de verdad: ~0,5 de ancho. */
export function catLoaf(k: O, g: O, o: O) {
  const c = num(o.c, 0xf2a04a), d = tint(c, 0.78), q = k.group(0, 0, 0, g); q.scale.setScalar(o.s ?? 1); const B = k.group(0, 0, 0, q), b = k.ball(0.25, c, 0, 0.16, 0, B); b.scale.set(1.12, 0.68, 0.86); [-0.13, 0, 0.13].forEach((x) => { const s = pipe(k, B, [[x, 0.27, 0.13], [x * 1.05, 0.335, 0], [x, 0.27, -0.14]], 0.02, d, 12, 0.003); paint(s); }); const T = pipe(k, B, [[0.2, 0.1, -0.04], [0.35, 0.09, 0.06], [0.4, 0.22, 0.12], [0.32, 0.31, 0.16], [0.26, 0.25, 0.18]], 0.036, c, 30, 0.012); void T; k.ball(0.038, d, 0.26, 0.25, 0.18, B);
  const L = [-0.13, 0.13].map((x) => { const l = k.group(x, 0.06, 0.14, q); k.cyl(0.035, 0.04, 0.24, c, 0, -0.02, 0, l, 16); k.ball(0.05, WHITE, 0, -0.14, 0.02, l).scale.y = 0.6; l.visible = false; return l; });
  const H = k.group(-0.19, 0.22, 0.15, q), h = k.ball(0.145, c, 0, 0, 0, H); h.scale.set(1.12, 0.94, 0.92); [-1, 1].forEach((s) => { const e = cut(k, H, [[-0.055, -0.02, 0.008], [0.055, -0.02, 0.008], [0.012 * s, 0.1, 0.014]], 0.035, c, s * 0.092, 0.105, -0.01, 0.008, 0.012); e.rotation.z = -s * 0.22; paint(cut(k, H, [[-0.028, -0.008, 0.004], [0.028, -0.008, 0.004], [0.008 * s, 0.055, 0.006]], 0.01, 0xf7b8b0, s * 0.092, 0.112, 0.022, 0.002, 0)).rotation.z = -s * 0.22; }); k.ball(0.06, WHITE, 0, -0.045, 0.108, H).scale.set(1.2, 0.72, 0.7); paint(k.ball(0.018, 0xe8788a, 0, -0.018, 0.155, H)); [-1, 1].forEach((s) => [0, 1].forEach((j) => rod(k, H, [s * 0.05, -0.04 - j * 0.02, 0.14], [s * 0.19, -0.025 - j * 0.04, 0.12], 0.0035, INK, 0)));
  const shut = [-1, 1].map((s) => paint(pipe(k, H, [[s * 0.09 - 0.032, 0.026, 0.124], [s * 0.09, 0.01, 0.134], [s * 0.09 + 0.032, 0.026, 0.12]], 0.007, INK, 10, 0))), open = [-1, 1].map((s) => { const e = k.group(s * 0.066, 0.028, 0.122, H); paint(k.ball(0.036, 0xc8f06a, 0, 0, 0, e)).scale.z = 0.5; paint(k.ball(0.02, INK, 0, 0, 0.014, e)).scale.set(0.55, 1.4, 0.5); return e; });
  k.ups.push((t: number) => { const e = key(o.eye, 0), u = sm(key(o.up, 0)), one = o.one; shut.forEach((m, i) => { (m as O).visible = e < 0.3 || (one && i === 0); }); open.forEach((m, i) => { m.visible = e >= 0.3 && !(one && i === 0); m.scale.y = Math.max(0.1, e); }); const r = 1 + 0.035 * Math.sin(t * 2.1) * (1 - u); B.scale.set(1 - 0.12 * u, r + 0.12 * u, 1); B.position.y = 0.17 * u; H.position.set(-0.19 - 0.05 * u, 0.22 + 0.24 * u, 0.15); H.rotation.z = 0.2 * (1 - u) + 0.02 * Math.sin(t * 2.1); L.forEach((l) => { l.visible = u > 0.1; l.position.y = 0.06 + 0.1 * u; }); });
}
/** FUEGO DE SALÓN: llamas dibujadas en fila, de dos capas. `on` (clave 0–1), `w` ancho. */
export function roomFire(k: O, g: O, o: O) {
  const W = o.w ?? 2, n = Math.max(3, Math.round(W / 0.3)), F = [...Array(n)].map((_, i) => { const q = k.group(-W / 2 + (i + 0.5) * (W / n), 0, (rnd(i * 5) - 0.5) * 0.24, g), h = (0.66 + 0.3 * rnd(i * 3 + 1)) * (o.h ?? 1), f = (s: number, c: number, z: number) => { const m = cut(k, q, [[-0.24 * s, 0, 0.08], [0.24 * s, 0, 0.08], [0.29 * s, 0.34 * h * s, 0.1], [0.05 * s, h * s, 0.03], [-0.09 * s, 0.56 * h * s, 0.05], [-0.28 * s, 0.38 * h * s, 0.09]], 0.05, c, 0, 0, z, 0.012, s === 1 ? 0.016 : 0); return m; }; f(1, 0xf2602a, 0); paint(f(0.62, 0xffc23a, 0.11)); return q; });
  k.ups.push((t: number) => { const v = key(o.on, 1); F.forEach((q, i) => { q.visible = v > 0.03; q.scale.set(1, Math.max(0.05, v) * (0.86 + 0.2 * Math.sin(t * 9 + i * 2.1)), 1); q.rotation.z = 0.08 * Math.sin(t * 7 + i); }); });
}
/** UNA BOLSA DE PLÁSTICO de la compra, arrugada, con sus dos asas y su letra. `t` texto, `c` color, `face` con cara y brazos. Mide 0,42 × 0,5. */
export function bagOne(k: O, g: O, o: O) {
  const c = num(o.c, WHITE), q = k.group(0, 0, 0, g); q.scale.setScalar(o.s ?? 1); const f = num(o.f, 0xd6303a); cut(k, q, [[-0.18, 0, 0.05], [0.18, 0, 0.05], [0.22, 0.2, 0.05], [0.2, 0.36, 0.03], [-0.2, 0.36, 0.03], [-0.22, 0.2, 0.05]], 0.2, c, 0, 0, -0.1, 0.06, 0.016); [-1, 1].forEach((s) => pipe(k, q, [[s * 0.18, 0.33, 0], [s * 0.17, 0.5, 0], [s * 0.1, 0.54, 0], [s * 0.05, 0.48, 0], [s * 0.05, 0.34, 0]], 0.022, c, 20, 0.01));
  if (o.t !== 0) inked(q, Array.isArray(o.t) ? o.t : [String(o.t ?? "THANK YOU")], 0.32, 0.12, 0, o.face ? 0.08 : 0.19, 0.108, css(f)); if (o.face) { [-1, 1].forEach((s) => { paint(k.ball(0.04, WHITE, s * 0.065, 0.24, 0.1, q)).scale.z = 0.4; paint(k.ball(0.02, INK, s * 0.06, 0.24, 0.12, q)).scale.z = 0.4; rod(k, q, [s * 0.2, 0.2, 0.03], [s * 0.32, 0.12 + (o.wave && s > 0 ? 0.24 : 0), 0.08], 0.016, c); }); paint(pipe(k, q, [[-0.045, 0.17, 0.112], [0, 0.15, 0.116], [0.045, 0.17, 0.112]], 0.007, INK, 10, 0)); }
  k.ups.push((t: number) => { q.rotation.z = (o.rz ?? 0) + (o.face ? 0.05 : 0.015) * Math.sin(t * (o.face ? 3.2 : 1.6) + (o.ph ?? 0)); });
}
/** ARMARIO DE DEBAJO DEL FREGADERO con la bolsa de bolsas dentro: `open` (clave) abre las dos puertas; `bulge` (clave) hincha la bolsa; `shut` igual que cerrar. */
export function bagCabinet(k: O, g: O, o: O) {
  const C = 0x6aa6b8, W = 1.9, H = 0.98; k.box(W + 0.5, 0.09, 0.78, 0xf2ead8, 0, H + 0.06, 0, 0.02, g); k.box(W + 0.4, 0.1, 0.6, tint(C, 0.7), 0, 0.05, -0.03, 0.02, g); k.box(W + 0.4, H, 0.05, tint(C, 0.45), 0, H / 2 + 0.05, -0.3, 0.01, g); [-1, 1].forEach((s) => k.box(0.2, H, 0.64, C, s * (W / 2 + 0.1), H / 2 + 0.05, 0, 0.02, g)); cut(k, g, [[-0.34, 0, 0.05], [0.34, 0, 0.05], [0.34, 0.06, 0.03], [-0.34, 0.06, 0.03]], 0.4, STEEL, 0, H + 0.08, -0.2, 0.012, 0.012); pipe(k, g, [[0, H + 0.12, -0.24], [0, H + 0.5, -0.24], [0, H + 0.56, -0.1], [0, H + 0.46, 0.0]], 0.032, STEEL, 24, 0.012);
  const B = k.group(0, 0.12, -0.02, g); bagOne(k, B, { s: 1.75, t: ["BAG OF", "BAGS"], c: 0xfbf7ec }); [[-0.24, 0.6, 0xf2b830], [0.04, 0.68, 0xe87ab0], [0.26, 0.58, 0x7ac86a], [-0.08, 0.6, 0x8fc8f0]].forEach(([x, y, c], i) => { const m = k.ball(0.13, c, x, y, 0.02 + 0.03 * (i % 2), B); m.scale.set(1.15, 0.85, 0.7); });
  const D = [-1, 1].map((s) => { const h = k.group((s * W) / 2, H / 2 + 0.05, 0.32, g); k.box(W / 2 - 0.015, H - 0.05, 0.05, C, (-s * W) / 4, 0, 0, 0.02, h); k.box(W / 2 - 0.22, H - 0.26, 0.02, tint(C, 1.12), (-s * W) / 4, 0, 0.03, 0.02, h); k.ball(0.035, GOLD, -s * (W / 2 - 0.12), 0.1, 0.05, h); return [h, s] as const; });
  k.ups.push((t: number) => { const u = sm(key(o.open, 1)), b = key(o.bulge, 0); D.forEach(([h, s]) => { h.rotation.y = s * u * 1.95; }); B.scale.setScalar((0.96 + 0.03 * Math.sin(t * 2)) * (1 + 0.1 * b)); });
}
/** BOLSAS QUE SALEN UNA DE OTRA, en cadena, de abajo arriba. `n` (clave) cuántas van fuera; `to` hacia dónde va la fila [x, y]. */
export function bagChain(k: O, g: O, o: O) {
  const C = [WHITE, 0xffe08a, 0xf7b0c8, 0xa8e0b0, 0xa8d4f7, 0xffc89a, 0xd8b8f0], T = o.to ?? [0, 1.7], N = o.max ?? 6, Q = [...Array(N)].map((_, i) => { const q = k.group((T[0] * i) / N, (T[1] * i) / N, 0.03 * i, g); bagOne(k, q, { c: C[i % 7], s: 0.98 - 0.075 * i, t: i % 2 ? "BAG" : "THANK YOU", ph: i, f: [0xd6303a, 0x2f6fd0, 0x3a8a4a][i % 3], rz: (i % 2 ? 1 : -1) * 0.07 }); return q; });
  k.ups.push(() => { const n = key(o.n, N); Q.forEach((q, i) => { const v = sm(n - i); q.visible = v > 0.02; q.scale.setScalar(Math.max(0.02, v)); q.position.y = ((T[1] * i) / N) * (0.5 + 0.5 * v); }); });
}
/** EL MUNDO DE DENTRO: paredes de plástico en bóveda, montañas de bolsas y, con `town`, el pueblo de casas-bolsa con ventanas encendidas. */
export function bagWorld(k: O, g: O, o: O) {
  const P = [0xf7f3ea, 0xffe6a8, 0xf9c8d8, 0xc4e8c8, 0xc0def6, 0xffd4ae]; for (let i = 0; i < 9; i++) { const a = (i / 8) * PI, q = k.group(Math.cos(a) * 2.45, 1.0 + Math.sin(a) * 3.0, -3.0 - 0.1 * (i % 2), g); q.rotation.z = (a - PI / 2) * 0.7; bagOne(k, q, { c: P[i % 6], s: 2.1, t: i % 2 ? 0 : "THANK YOU", ph: i }); } k.box(9, 6.4, 0.05, 0xffe9c0, 0, 3, -4.1, 0, g);
  const M: [number, number, number][] = o.town ? [[-2.5, -2.9, 0.9], [2.6, -3.0, 1]] : [[-1.9, -2.2, 1], [1.8, -2.4, 1.1], [0.2, -3.2, 1.25]]; M.forEach(([x, z, s], j) => { for (let i = 0; i < 9; i++) { const r = Math.floor(i / 4), q = k.group(x + (((i % 4) - 1.5) * 0.42 + r * 0.2) * s, r * 0.33 * s, z + 0.12 * (i % 3), g); q.rotation.y = (rnd(i + j * 9) - 0.5) * 0.7; bagOne(k, q, { c: P[(i + j) % 6], s: 1.05 * s, t: i % 3 ? 0 : "THANK YOU", ph: i }); } });
  if (o.town) ([[-1.25, -2.3, 1.0, 0], [0.05, -2.75, 1.35, 1], [1.3, -2.25, 1.05, 2]] as const).forEach(([x, z, s, i]) => { const q = k.group(x, 0, z, g); q.scale.setScalar(s); bagOne(k, q, { c: P[i + 1], s: 2.5, t: 0, ph: i }); const d = k.group(0, 0, 0.27, q); k.box(0.24, 0.42, 0.04, 0x9a5a34, 0, 0.21, 0, 0.05, d); k.ball(0.02, GOLD, 0.07, 0.2, 0.03, d); [-0.3, 0.3].forEach((w) => { k.box(0.19, 0.19, 0.03, 0xffd86a, w, 0.5, 0, 0.02, d); rod(k, d, [w, 0.41, 0.02], [w, 0.59, 0.02], 0.009, INK, 0); rod(k, d, [w - 0.09, 0.5, 0.02], [w + 0.09, 0.5, 0.02], 0.009, INK, 0); }); inked(d, [["BANK", "BAGEL", "SCHOOL"][i]], 0.46, 0.14, 0, 0.74, 0.02, "#b0302a"); });
}
/** LA BOLSA BUENA: de cartón satinado, con asas de cordón, lazo y papel de seda; brilla. */
export function goodBag(k: O, g: O, o: O) {
  const s = o.s ?? 1, q = k.group(0, 0, 0, g); q.scale.setScalar(s); k.box(0.44, 0.52, 0.2, num(o.c, 0x1f8a80), 0, 0.26, 0, 0.012, q); k.box(0.45, 0.05, 0.21, GOLD, 0, 0.44, 0, 0.008, q); inked(q, ["FANCY"], 0.34, 0.12, 0, 0.24, 0.105, "#ffd86a"); [-0.09, 0.09].forEach((z) => pipe(k, q, [[-0.12, 0.5, z], [-0.11, 0.68, z], [0, 0.74, z], [0.11, 0.68, z], [0.12, 0.5, z]], 0.013, GOLD, 24, 0.006)); [-0.14, -0.04, 0.07, 0.15].forEach((x, i) => { const m = cut(k, q, [[-0.07, 0, 0.01], [0.07, 0, 0.01], [0.03, 0.17, 0.01], [-0.04, 0.13, 0.01]], 0.02, i % 2 ? WHITE : 0xfbd8e4, x, 0.49, 0.02 * (i - 1.5), 0.004, 0.008); m.rotation.z = (i - 1.5) * 0.14; });
  const S = [[-0.36, 0.62], [0.38, 0.5], [0.33, 0.1], [-0.37, 0.16]].map(([x, y]) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.055, 4), flat(0xfff0a8)); m.position.set(x, y, 0.12); m.userData.noInk = true; q.add(m); return m; }); k.ups.push((t: number) => S.forEach((m, i) => { m.scale.setScalar(0.3 + 0.9 * Math.abs(Math.sin(t * 3 + i * 1.4))); m.rotation.z = t; }));
}
/** PARED DE MEDIR SOSPECHOSOS: rayas con su altura en pies. */
export function heightWall(k: O, g: O, o: O) { void o; k.box(7.4, 5.4, 0.06, 0xdfe3ea, 0, 2.7, -0.05, 0.01, g); for (let i = 0; i < 9; i++) { const y = 0.3 + i * 0.3; const m = k.box(7.2, i % 2 ? 0.016 : 0.032, 0.012, 0x4a5262, 0, y, 0.0, 0, g); paint(m); if (i > 2 && i % 2 === 0) [-1.12, 1.12].forEach((x) => inked(g, [`${i - 1} FT`], 0.36, 0.16, x, y + 0.11, 0.012, "#4a5262")); } }
/** CAJA FUERTE con el TERMOSTATO dentro, alumbrado. `shut` (clave): 1 cerrada, 0 abierta. */
export function safeBig(k: O, g: O, o: O) {
  const W = 1.7, H = 1.75, C = 0x3a4660; k.box(W + 0.2, 0.14, 1.0, 0x2a3040, 0, 0.07, 0, 0.03, g); k.box(W, H, 0.1, tint(C, 0.7), 0, H / 2 + 0.14, -0.42, 0.02, g); [-1, 1].forEach((s) => k.box(0.16, H, 0.92, C, s * (W / 2 - 0.08), H / 2 + 0.14, 0, 0.03, g)); k.box(W, 0.16, 0.92, C, 0, H + 0.06, 0, 0.03, g); k.box(W, 0.16, 0.92, C, 0, 0.22, 0, 0.03, g); k.box(W - 0.34, H - 0.34, 0.03, 0xffe2a4, 0, H / 2 + 0.14, -0.35, 0.02, g);
  thermoBig(k, k.group(0, H / 2 + 0.16, -0.26, g), { a: o.a ?? 62, b: 63 }); const D = k.group(-W / 2 + 0.02, H / 2 + 0.14, 0.48, g); k.box(W - 0.04, H - 0.04, 0.14, tint(C, 1.18), W / 2 - 0.02, 0, 0, 0.04, D); k.box(W - 0.34, H - 0.34, 0.03, tint(C, 1.36), W / 2 - 0.02, 0, 0.075, 0.03, D); const R = k.mesh(new THREE.TorusGeometry(0.2, 0.035, 14, 36), GOLD, W / 2, -0.02, 0.17, 0.014, D); [0, 1, 2].forEach((i) => { const a = (i / 3) * PI; rod(k, R, [Math.cos(a) * 0.27, Math.sin(a) * 0.27, 0], [-Math.cos(a) * 0.27, -Math.sin(a) * 0.27, 0], 0.024, GOLD); }); inked(D, ["DAD ONLY"], 0.9, 0.2, W / 2, 0.45, 0.095, "#ffd86a");
  k.ups.push(() => { const u = 1 - sm(key(o.shut, 1)); D.rotation.y = -u * 2.0; R.rotation.z = -u * 4; });
}
/** PUERTA ABIERTA DE LA QUE SALE LUZ: marco blanco, resplandor y rayos que giran despacio detrás de quien sale. */
export function glowDoor(k: O, g: O, o: O) {
  void o; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.7), flat(0xfff2c0)); m.position.set(0, 1.35, 0); m.userData.noInk = true; g.add(m); const R = k.group(0, 1.35, 0.03, g); for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2, s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(Math.cos(a) * 0.74, Math.sin(a) * 0.74); s.lineTo(Math.cos(a + 0.3) * 0.74, Math.sin(a + 0.3) * 0.74); const r = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: 0xffd86a, toneMapped: false, fog: false, side: THREE.DoubleSide })); r.userData.noInk = true; R.add(r); }
  [-1, 1].forEach((s) => k.box(0.16, 2.84, 0.18, WHITE, s * 0.82, 1.42, 0.06, 0.02, g)); k.box(1.8, 0.17, 0.18, WHITE, 0, 2.78, 0.06, 0.02, g); k.ups.push((t: number) => { R.rotation.z = t * 0.35; });
}
/** LA PANTALLA DE LAS TRES DE LA MAÑANA: `at` verde CORRECT!, `at2` rojo: la contraseña ha caducado. */
export function passFlip(k: O, g: O, o: O) { const A = k.group(0, 0, 0, g), B = k.group(0, 0, 0, g); passScreen(k, A, { type: 0, dots: 8, at: o.at, ok: true, err: "CORRECT!" }); passScreen(k, B, { type: -2, dots: 8, at: o.at2, err: "PASSWORD EXPIRED" }); k.ups.push(() => { const u = since(o.at2) >= 0; A.visible = !u; B.visible = u; }); }
void turn; void css; export type { P3 };
