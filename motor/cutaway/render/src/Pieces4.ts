/** PIEZAS DE LOS VÍDEOS DEL 25-12-2026 (guiones de Claude con la construcción de los virales de esta semana: una metedura de pata cotidiana y
 *  arreglos cada vez más bestias). Cada frase nombra una cosa y esa cosa se ve: la vela con diecinueve nombres, la bici a la que le sobra un
 *  tornillo, la cafetería que se mueve al empujar la puerta, el gato que tira la luna… Reglas de Pieces.ts: de frente es +z, medidas reales,
 *  y lo que se mueve es función pura del tiempo (`k.ups`) o del beat (`BEAT.bt`). */
import * as THREE from "three";
import { puff } from "./FxShapes";
import { slab, softShape } from "./Cars";
import { BEAT } from "./Beat";
import { bow } from "./Pieces3";
import { taco as tacoHand } from "./HandProps";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
type P3 = [number, number, number];
type Rnd = [number, number, number?];
const INK = 0x1d1d22, CHROME = 0xc9ced6, STEEL = 0x8f959f, WOOD = 0x9a6a3c, GLASS = 0x7fc4ea, CREAM = 0xfff6e4, RED = 0xd6262e, GOLD = 0xffc83a;
const PI = Math.PI;
const tint = (c: number, k: number) => { const f = (s: number) => Math.max(0, Math.min(255, Math.round(((c >> s) & 255) * k))); return (f(16) << 16) | (f(8) << 8) | f(0); };
const V = (p: number[]) => new THREE.Vector3(p[0], p[1], p[2]);
const rnd = (n: number) => { const x = Math.sin(n * 91.3458 + 47.17) * 47453.5453; return x - Math.floor(x); };
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x: number) => { const u = cl(x); return u * u * (3 - 2 * u); };
const cut = (k: O, g: O, pts: Rnd[], depth: number, c: number, x = 0, y = 0, z = 0, bevel = 0.02, line = 0.03) => k.mesh(slab(softShape(pts), depth, Math.min(bevel, depth * 0.45)), c, x, y, z, line, g) as THREE.Mesh;
const turn = (k: O, g: O, pts: [number, number][], c: number, x = 0, y = 0, z = 0, seg = 24, line = 0.03) => k.mesh(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(Math.max(0.0005, r), h)), seg), c, x, y, z, line, g) as THREE.Mesh;
const rod = (k: O, g: O, a: P3, b: P3, r: number, c: number, line = 0.015) => { const A = V(a), B = V(b), d = B.clone().sub(A), m = k.mesh(new THREE.CylinderGeometry(r, r, d.length(), 10), c, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2, line, g) as THREE.Mesh; m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; };
const pipe = (k: O, g: O, pts: P3[], r: number, c: number, seg = 20, line = 0.02) => k.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V), false, "catmullrom", 0.5), seg, r, 9, false), c, 0, 0, 0, line, g) as THREE.Mesh;
const disc = (k: O, g: O, r: number, h: number, c: number, x: number, y: number, z: number, seg = 28, line = 0.02) => { const m = k.mesh(new THREE.CylinderGeometry(r, r, h, seg), c, x, y, z, line, g) as THREE.Mesh; m.rotation.x = PI / 2; return m; };
const ring = (k: O, g: O, r: number, t: number, c: number, x: number, y: number, z: number, line = 0.012) => k.mesh(new THREE.TorusGeometry(r, t, 9, 30), c, x, y, z, line, g) as THREE.Mesh;
const tag = (A: O, k: O, g: O, text: string[], w: number, h: number, bg: string, fg: string, x: number, y: number, z: number, glow = false) => { const l = A.label(k, text, w, h, bg, fg, 0, 0, 0, 0, glow) as THREE.Mesh; if (!l) return l; l.removeFromParent(); l.position.set(x, y, z); g.add(l); return l; };
const lit = (A: O, m: O, c: number, e: number) => { m.material = A.T(c, e); return m; };
const see = (m: O, op: number) => { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = op; m.material.depthWrite = false; m.castShadow = false; return m; };
const focus = (k: O, g: O, o: O, y: number, dist: number, z = 0.2) => { if (!o.focus) return; const f = k.group(o.fx ?? 0, o.fy ?? y, z, g); f.userData.dist = o.fd ?? dist; k.focus = f; };
const eyes = (k: O, g: O, x: number, y: number, z: number, d: number, r: number, look = 0) => [-1, 1].map((s) => { const w = k.ball(r, 0xffffff, x + s * d, y, z, g); w.scale.set(1, 1.15, 0.5); return k.ball(r * 0.45, INK, x + s * d + look * r * 0.4, y - r * 0.05, z + r * 0.5, g); });
/** Rueda de bici mirando a +z: goma, llanta, radios y buje. */
const wheel = (k: O, g: O, r: number, x: number, y: number, z: number) => { const w = k.group(x, y, z, g); ring(k, w, r, r * 0.13, INK, 0, 0, 0); ring(k, w, r * 0.86, r * 0.035, CHROME, 0, 0, 0, 0); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI; rod(k, w, [Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86, 0], [-Math.cos(a) * r * 0.86, -Math.sin(a) * r * 0.86, 0], r * 0.018, CHROME, 0); } disc(k, w, r * 0.12, r * 0.24, STEEL, 0, 0, 0, 14, 0); return w; };

// ------------------------------------------------------------------------------------------------ la vela que ha dado la vuelta al mundo
/** Culo de la vela de cerca: diecinueve nombres, casi todos tachados. */
export function candleNames(A: O, k: O, g: O, o: O) {
  const y = 1.25, q = k.group(0, y, 0, g); disc(k, q, 0.78, 0.3, 0x8a2f5a, 0, 0, -0.06, 48); disc(k, q, 0.72, 0.06, CREAM, 0, 0, 0.1, 48, 0); ring(k, q, 0.75, 0.035, GOLD, 0, 0, 0.11, 0);
  const names: string[] = o.names ?? ["TO: ROSIE", "TO: THE DENTIST", "TO: MAILMAN", "TO: ASTRONAUT"];
  names.forEach((n, i) => { const yy = 0.4 - i * 0.2, w = Math.min(1.18, 0.2 + n.length * 0.075); tag(A, k, q, [n], w, 0.17, "#fff6e4", ["#2a4ad6", "#1d1d22", "#1d6a3a", "#8a2ad6"][i % 4], 0, yy, 0.135); const s = k.box(w * 0.98, 0.022, 0.012, RED, 0, yy, 0.15, 0.003, q); s.rotation.z = [0.05, -0.06, 0.04, -0.03][i % 4]; });
  tag(A, k, q, [o.more ?? "+ 15 MORE"], 0.92, 0.2, "#fff6e4", "#d6262e", 0, -0.43, 0.135); focus(k, g, { fy: y + 0.2, ...o }, y, 5.3, 0.1);
}
/** Vela en su sitio con la llama y un olor que se ve. */
export function stinkCandle(A: O, k: O, g: O, o: O) {
  const s = o.s ?? 1, q = k.group(0, 0, 0, g); q.scale.setScalar(s); k.cyl(0.5, 0.42, 0.62, 0x6a4a2e, 0, 0.31, 0, q, 24); k.cyl(0.56, 0.56, 0.05, 0x8a6238, 0, 0.64, 0, q, 28);
  turn(k, q, [[0, 0], [0.2, 0], [0.22, 0.03], [0.22, 0.42], [0.2, 0.45], [0.17, 0.42], [0, 0.41]], 0xe86aa6, 0, 0.67, 0, 28); k.box(0.28, 0.17, 0.02, CREAM, 0, 0.88, 0.215, 0.01, q); rod(k, q, [0, 1.08, 0], [0, 1.17, 0], 0.012, INK, 0);
  const f = lit(A, turn(k, q, [[0, 0], [0.045, 0.05], [0.05, 0.1], [0.025, 0.18], [0, 0.25]], 0xffb02a, 0, 1.14, 0, 14, 0), 0xffb02a, 1.0);
  const W = [0, 1, 2, 3, 4, 5].map((i) => { const m = puff(q, i, 0.1, 0xa9d650); m.castShadow = false; m.userData.i = i; return m; });
  // `lit` = segundo del beat en que prende (25-12-2026: «so you light it» salía ya encendida); el humo verde espera un poco más
  k.ups.push((t: number) => { const b = o.lit === undefined ? 9 : BEAT.bt - o.lit, on = b >= 0, fl = 1 + 1.6 * Math.exp(-Math.max(0, b) * 7); f.visible = on; f.scale.set((1 + 0.12 * Math.sin(t * 13)) * fl, (1 + 0.18 * Math.sin(t * 17 + 1)) * fl, 1); f.rotation.z = 0.12 * Math.sin(t * 5); W.forEach((m, i) => { m.visible = b > 0.35; const u = (t * 0.32 + i / 6) % 1; m.position.set(0.32 * Math.sin(u * 7 + i * 2), 1.4 + 1.15 * u, 0.05 * Math.cos(i)); m.scale.setScalar(Math.max(0.01, 1.5 * Math.sin(PI * u))); }); });
  focus(k, g, o, 1.0 * s, 3.2 * s);
}

// ------------------------------------------------------------------------------------------------ la bici a la que le sobra un tornillo
/** Bici infantil de perfil, con ruedines y lazo. */
export function kidBike(k: O, g: O, o: O) {
  const s = o.s ?? 1, q = k.group(0, 0, 0, g); q.scale.setScalar(s); const c = 0xe0342e;
  if (o.apart) {   // desmontada por el suelo; con `at`, entera hasta ese segundo y entonces se desarma en pedazos (25-12-2026, «so you take it apart»)
    const P: { h: O; a: number[]; b: number[]; d: number; j: number }[] = [], part = (a: number[], b: number[], d: number, j: number, make: (h: O) => void) => { const h = k.group(b[0], b[1], b[2], q); h.rotation.set(b[3], b[4], b[5]); make(h); P.push({ h, a, b, d, j }); };
    const F = -PI / 2; [[-0.46, -0.72, 0.18], [0.5, 1.0, 0.42]].forEach(([x0, x1, z1], i) => part([x0, 0.3, 0, 0, 0, 0], [x1, 0.07, z1, F, 0, 0.6 * i], 0.05 * i, 0.45 + 0.15 * i, (h) => { wheel(k, h, 0.3, 0, 0, 0); }));
    part([0, 0, 0, 0, 0, 0], [0.12, 0.06, 0.98, F, 0, 0.22], 0, 0.22, (h) => { ([[[-0.46, 0.3, 0], [-0.16, 0.68, 0]], [[-0.46, 0.3, 0], [-0.02, 0.32, 0]], [[-0.02, 0.32, 0], [-0.16, 0.68, 0]], [[-0.02, 0.32, 0], [0.36, 0.76, 0]], [[-0.16, 0.68, 0], [0.36, 0.76, 0]]] as P3[][]).forEach(([a, b]) => rod(k, h, a, b, 0.036, c)); disc(k, h, 0.1, 0.03, 0xffd23a, -0.02, 0.32, 0.05); });
    part([0, 0, 0, 0, 0, 0], [0.62, 0.05, 0.62, F, 0, -0.9], 0.08, 0.7, (h) => { rod(k, h, [0.34, 0.74, 0], [0.5, 0.3, 0], 0.03, CHROME); rod(k, h, [0.36, 0.76, 0], [0.32, 0.96, 0], 0.024, CHROME); pipe(k, h, [[0.22, 1.02, 0.24], [0.32, 0.98, 0.08], [0.32, 0.98, -0.08], [0.22, 1.02, -0.24]], 0.022, CHROME); [-0.24, 0.24].forEach((z) => k.ball(0.045, 0xffd23a, 0.2, 1.03, z, h)); });
    part([-0.2, 0.83, 0, 0, 0, 0], [-0.28, 0.08, -0.12, 0, 0.7, 0], 0.03, 0.9, (h) => { const st = k.ball(0.14, INK, 0, 0, 0, h); st.scale.set(1.35, 0.45, 0.85); });
    for (let i = 0; i < 9; i++) { const a = i * 2.4; part([0.05 + 0.04 * i, 0.45 + 0.05 * (i % 4), 0, 0, 0, 0], [0.15 + Math.cos(a) * (0.3 + 0.08 * i), 0.03, 0.35 + Math.sin(a) * (0.12 + 0.05 * i), 0, a, 0], 0.012 * i, 0.5 + 0.1 * (i % 4), (h) => { disc(k, h, 0.045, 0.03, i % 2 ? CHROME : GOLD, 0, 0, 0, 6, 0.01).rotation.x = 0; }); }
    if (o.at !== undefined) k.ups.push((t: number) => { const u0 = BEAT.bt - o.at; P.forEach(({ h, a, b, d, j }, i) => { const u = cl((u0 - d) / 0.5), v = u * u * (3 - 2 * u), bo = u0 - d > 0.5 ? 0.07 * Math.abs(Math.sin((u0 - d - 0.5) * 13)) * Math.exp(-(u0 - d - 0.5) * 7) : 0, sh = u0 < 0 && u0 > -0.35 ? 0.02 * Math.sin(t * 55 + i) : 0;
      h.visible = i < 5 || u > 0; h.position.set(a[0] + (b[0] - a[0]) * v + sh, a[1] + (b[1] - a[1]) * v + 4 * j * u * (1 - u) + bo, a[2] + (b[2] - a[2]) * v); h.rotation.set(a[3] + (b[3] - a[3]) * v, a[4] + (b[4] - a[4]) * v, a[5] + (b[5] - a[5]) * v); }); });
    return;
  }
  const A0: P3 = [-0.46, 0.3, 0], B0: P3 = [0.5, 0.3, 0], S: P3 = [-0.16, 0.68, 0], H: P3 = [0.36, 0.76, 0], C0: P3 = [-0.02, 0.32, 0]; const w1 = wheel(k, q, 0.3, A0[0], A0[1], 0), w2 = wheel(k, q, 0.3, B0[0], B0[1], 0);
  [[A0, S], [A0, C0], [C0, S], [C0, H], [S, H]].forEach(([a, b]) => rod(k, q, a as P3, b as P3, 0.034, c)); rod(k, q, [H[0] - 0.02, H[1] - 0.02, 0], B0, 0.03, CHROME); rod(k, q, H, [0.32, 0.96, 0], 0.024, CHROME); pipe(k, q, [[0.22, 1.02, 0.24], [0.32, 0.98, 0.08], [0.32, 0.98, -0.08], [0.22, 1.02, -0.24]], 0.022, CHROME); [-0.24, 0.24].forEach((z) => k.ball(0.045, 0xffd23a, 0.2, 1.03, z, q));
  rod(k, q, S, [-0.19, 0.8, 0], 0.022, CHROME); const st = k.ball(0.14, INK, -0.2, 0.83, 0, q); st.scale.set(1.35, 0.45, 0.85); disc(k, q, 0.1, 0.03, 0xffd23a, C0[0], C0[1], 0.05); [0.2, -0.2].forEach((z) => { const r = wheel(k, q, 0.11, A0[0], 0.12, z); rod(k, q, [A0[0], 0.3, z * 0.4], [A0[0], 0.12, z], 0.014, CHROME, 0); void r; });
  if (o.bow !== false) bow(k, q, 0.36, 0.74, 0.12, 0.42, GOLD); k.ups.push((t: number) => { w1.rotation.z = w2.rotation.z = -0.4 * Math.sin(t * 0.9); });
}
/** Lo que sale al volver a montarla: una tumbona con ruedas de bici… o un helicóptero. */
export function bikeThing(k: O, g: O, o: O) {
  const q = k.group(0, 0, 0, g), c = 0xe0342e;
  if (o.of === "chair") {
    [-0.42, 0.42].forEach((x) => { wheel(k, q, 0.3, x, 0.32, 0.36); wheel(k, q, 0.3, x, 0.32, -0.36); }); [-0.36, 0.36].forEach((x) => { rod(k, q, [x, 0.5, 0.42], [x, 0.5, -0.3], 0.034, c); rod(k, q, [x, 0.5, -0.3], [x, 1.25, -0.6], 0.034, c); }); for (let i = 0; i < 5; i++) { k.box(0.74, 0.03, 0.12, i % 2 ? 0xffffff : 0x2a9ad6, 0, 0.52, 0.34 - i * 0.15, 0.01, q); const b = k.box(0.74, 0.13, 0.03, i % 2 ? 0xffffff : 0x2a9ad6, 0, 0.62 + i * 0.15, -0.35 - i * 0.055, 0.01, q); b.rotation.x = -0.36; }
    pipe(k, q, [[-0.5, 1.4, -0.45], [-0.2, 1.34, -0.62], [0.2, 1.34, -0.62], [0.5, 1.4, -0.45]], 0.024, CHROME); [-0.5, 0.5].forEach((x) => k.ball(0.05, 0xffd23a, x, 1.41, -0.44, q)); return;
  }
  const h = k.group(0, 0.42, 0, q), bd = k.ball(0.55, c, 0, 0.42, 0, h); bd.scale.set(1.15, 0.85, 0.9); const gl = k.ball(0.42, GLASS, 0.34, 0.5, 0.12, h); gl.scale.set(0.9, 0.8, 0.9); rod(k, h, [-0.5, 0.5, 0], [-1.55, 0.72, 0], 0.07, c); const tr = wheel(k, h, 0.26, -1.55, 0.76, 0.1); [0.36, -0.36].forEach((z) => { rod(k, h, [-0.5, -0.18, z], [0.6, -0.18, z], 0.035, CHROME); [-0.28, 0.32].forEach((x) => rod(k, h, [x, -0.18, z], [x, 0.12, z * 0.6], 0.025, CHROME)); });
  pipe(k, h, [[0.7, 0.62, 0.3], [0.78, 0.6, 0.1], [0.78, 0.6, -0.1], [0.7, 0.62, -0.3]], 0.024, CHROME); rod(k, h, [0, 0.85, 0], [0, 1.12, 0], 0.05, CHROME); const rt = k.group(0, 1.14, 0, h); [0, 1].forEach((i) => { const b = k.box(2.9, 0.03, 0.17, i ? 0xffd23a : INK, 0, 0, 0, 0.01, rt); b.rotation.y = i * PI / 2; b.userData.air = true; }); bow(k, h, 0.1, 0.72, 0.45, 0.4, GOLD);
  k.ups.push((t: number) => { rt.rotation.y = t * 17; tr.rotation.z = t * 15; h.position.y = 0.42 + 0.14 * Math.sin(t * 2.3) + 0.35 * sm(BEAT.bt / 0.8); h.rotation.z = 0.06 * Math.sin(t * 1.7); });
}
/** La casa en el suelo: tablas, tejado caído, la puerta en pie y polvo. */
/** Váter de loza: pie, taza, asiento con la tapa levantada, cisterna y su manecilla. Mira a +z. */
export function toilet(k: O, g: O) {
  const W = 0xf8f8f6; turn(k, g, [[0, 0], [0.15, 0], [0.14, 0.05], [0.11, 0.14], [0.15, 0.24], [0.21, 0.32], [0.225, 0.39], [0.2, 0.4], [0.16, 0.36], [0, 0.3]], W, 0, 0, 0.04, 26, 0.015).scale.z = 1.18;
  const st = ring(k, g, 0.2, 0.032, 0xffffff, 0, 0.415, 0.04); st.rotation.x = PI / 2; st.scale.set(1, 1.18, 0.7); const lid = disc(k, g, 0.215, 0.03, 0xffffff, 0, 0.62, -0.2, 28, 0.012); lid.scale.set(1, 1, 1.1); lid.rotation.x = PI / 2 - 0.16;
  k.box(0.46, 0.38, 0.18, W, 0, 0.62, -0.33, 0.04, g); k.box(0.5, 0.05, 0.22, 0xffffff, 0, 0.83, -0.33, 0.018, g); k.box(0.09, 0.025, 0.02, CHROME, -0.13, 0.73, -0.23, 0.006, g);
}
export function rubbleHouse(k: O, g: O, o: O) {
  const cs = [0xf2e2c4, 0xe4cfa6, 0xd8b98a, 0x8a5a34, 0xb0764a, 0x8a3a2a]; for (let i = 0; i < 34; i++) { const a = i * 2.4, r = 0.45 + 2.3 * Math.sqrt(rnd(i)), h = 0.95 * (1 - r / 3.1), b = k.box(0.9 + 0.9 * rnd(i + 9), 0.09, 0.24, cs[i % 6], Math.cos(a) * r, 0.08 + h * rnd(i + 4), Math.sin(a) * r * 0.42, 0.01, g); b.rotation.set(0.7 * (rnd(i + 2) - 0.5), rnd(i) * 3, 0.9 * (rnd(i + 7) - 0.5)); }
  const rf = k.group(-1.35, 0.35, -0.5, g); rf.rotation.set(0.1, 0.35, 0.5); k.box(2.3, 0.1, 1.5, 0x8a3a2a, 0, 0, 0, 0.02, rf); for (let i = 0; i < 4; i++) k.box(2.32, 0.05, 0.06, 0x6a2a1e, 0, 0.06, -0.55 + i * 0.37, 0.01, rf);
  const d = k.group(1.35, 0, -0.5, g); d.rotation.z = 0.05; k.box(1.0, 2.0, 0.12, CREAM, 0, 1.0, 0, 0.02, d); k.box(0.78, 1.8, 0.1, 0x2a7ab0, 0, 0.92, 0.05, 0.02, d); k.ball(0.05, GOLD, 0.3, 0.95, 0.13, d); if (o.door !== undefined) k.ups.push((t: number) => { const u = BEAT.bt - o.door, v = cl(u / 0.5), b = u > 0.5 ? 0.06 * Math.abs(Math.sin((u - 0.5) * 14)) * Math.exp(-(u - 0.5) * 7) : 0; d.rotation.x = 1.42 * (v * v - b); d.rotation.z = 0.05 + (u < 0 && u > -0.25 ? 0.025 * Math.sin(t * 46) : 0); d.position.y = 0.16 * v; }); if (o.plunger !== false) { const tb = k.group(-0.1, 0.62, -0.85, g); tb.rotation.set(0.04, -0.35, 0.1); toilet(k, tb); }
  { const ch = k.group(-2.05, 0.42, 0.1, g); ch.rotation.set(0.1, 0.3, -0.55); k.box(0.56, 0.7, 0.46, 0xb0503a, 0, 0, 0, 0.012, ch); for (let r = 0; r < 4; r++) for (let q = 0; q < 2; q++) k.box(0.24, 0.13, 0.02, r + q & 1 ? 0xc4654a : 0x9a4230, -0.13 + 0.27 * q + (r & 1 ? 0.03 : -0.03), -0.26 + 0.17 * r, 0.235, 0.004, ch); k.box(0.66, 0.1, 0.56, 0xd8d0c4, 0, 0.4, 0, 0.012, ch); }   // un trozo de chimenea
  { const w = k.group(0.55, 0.36, 0.72, g); w.rotation.set(-0.5, 0.2, 0.28); k.box(0.7, 0.62, 0.03, 0x9fd4ee, 0, 0, 0, 0.004, w); for (const s of [-1, 1]) { k.box(0.07, 0.76, 0.07, CREAM, s * 0.36, 0, 0, 0.012, w); k.box(0.78, 0.07, 0.07, CREAM, 0, s * 0.345, 0, 0.012, w); } k.box(0.045, 0.66, 0.05, CREAM, 0, 0, 0.005, 0.008, w); k.box(0.7, 0.045, 0.05, CREAM, 0, 0, 0.005, 0.008, w); }   // y una ventana entera
  if (o.dust === false) return; const P = [...Array(9)].map((_, i) => { const m = puff(g, i, 0.3, 0xefe4d0); m.userData.i = i; m.castShadow = false; return m; }); k.ups.push(() => { const u = cl(BEAT.bt / 1.1); P.forEach((m, i) => { const a = i * 0.7; m.visible = u < 1; m.position.set(Math.cos(a) * (0.6 + 2.0 * u), 0.3 + 0.8 * u * rnd(i), 0.6 + 0.3 * Math.sin(a)); m.scale.setScalar(Math.max(0.01, 1.7 * (1 - u))); }); });
}
/** Caja de cartón de la bici con la hermana pequeña dentro (el actor lo pone el kit) y su cara impresa. */
export function bikeBox(A: O, k: O, g: O, o: O) {
  const c = 0xc89a5e, d = tint(c, 0.8); [[0, 0.36, 1.25, 0.72, 0.05], [0, -0.36, 1.25, 0.72, 0.05]].forEach(([x, z, w, h, t]) => k.box(w, h, t, c, x, 0.36, z, 0.01, g)); [-0.6, 0.6].forEach((x) => k.box(0.05, 0.72, 0.72, d, x, 0.36, 0, 0.01, g)); [-1, 1].forEach((s) => { const f = k.box(0.42, 0.03, 0.7, c, s * 0.79, 0.68, 0, 0.005, g); f.rotation.z = s * -0.45; }); const fl = k.box(1.22, 0.03, 0.36, c, 0, 0.66, 0.52, 0.005, g); fl.rotation.x = 0.55;
  tag(A, k, g, ["BIKE"], 0.62, 0.26, "#c89a5e", "#8a2a1a", 0, 0.36, 0.39); k.box(1.26, 0.07, 0.052, 0xe8dcc0, 0, 0.12, 0.36, 0.004, g);
}
export function boxNote(A: O, k: O, g: O, o: O) {
  const y = 1.2, c = 0xc89a5e, q = k.group(0, y, 0, g); q.scale.setScalar(o.s ?? 1); k.box(1.7, 1.45, 0.3, c, 0, 0, -0.1, 0.02, q); k.box(1.72, 0.12, 0.31, 0xe8dcc0, 0, 0.5, -0.1, 0.005, q); tag(A, k, q, ["BIKE"], 0.9, 0.3, "#c89a5e", "#8a2a1a", -0.28, 0.24, 0.06); k.box(1.32, 0.5, 0.012, 0xffd23a, 0, -0.27, 0.056, 0.01, q); tag(A, k, q, o.text ?? ["1 EXTRA SCREW", "INCLUDED"], 1.24, 0.43, "#ffd23a", "#1d1d22", 0, -0.27, 0.07); bigScrew(k, q, 0.6, 0.26, 0.16, 0.8); focus(k, g, { fy: y + 0.3 * (o.s ?? 1), ...o }, y, 4.6 * (o.s ?? 1), 0.1);
}
/** Tornillo grande con su cabeza de estrella y su rosca. */
export function bigScrew(k: O, g: O, x: number, y: number, z: number, s: number) {
  const q = k.group(x, y, z, g); q.scale.setScalar(s); q.rotation.z = 0.5; turn(k, q, [[0, 0.2], [0.1, 0.2], [0.13, 0.16], [0.12, 0.1], [0.045, 0.06], [0.045, -0.2], [0, -0.3]], 0xd2d7de, 0, 0, 0, 22, 0.012); for (let i = 0; i < 7; i++) { const r = ring(k, q, 0.05 - (i > 5 ? 0.012 : 0), 0.011, 0x9aa2ae, 0, 0.03 - i * 0.04, 0, 0); r.rotation.x = PI / 2 + 0.16; } return q;
}

// ------------------------------------------------------------------------------------------------ la cafetería que se empuja
/** Cafetería entera en esquina: la puerta de cristal pone PULL. `slide` = se desliza echando polvo; `open` = se abre tirando. */
export function cafe(A: O, k: O, g: O, o: O) {
  const q = k.group(0, 0, 0, g), W = 2.6, H = 3.1, D = 2.0, f = D / 2, c = o.c ? parseInt(String(o.c).replace("#", ""), 16) : 0xb8553e, dk = tint(c, 0.72), gr = 0x2a7a4a; k.box(W, H, D, c, 0, H / 2, 0, 0.03, q); k.box(W + 0.24, 0.2, D + 0.24, dk, 0, H + 0.05, 0, 0.03, q); k.box(W + 0.03, 0.3, D + 0.03, dk, 0, 0.15, 0, 0.02, q);
  for (let i = 0; i < 12; i++) k.box(0.26, 0.09, 0.02, i % 2 ? tint(c, 1.16) : dk, -1.1 + ((i * 0.83) % 2.2), 2.25 + 0.15 * (i % 5), f + 0.004, 0.006, q); for (let i = 0; i < 7; i++) k.box(0.02, 0.09, 0.26, i % 2 ? tint(c, 1.16) : dk, -W / 2 - 0.004, 0.6 + 0.33 * i, -0.6 + ((i * 0.47) % 1.2), 0.006, q);
  // el rótulo va a la altura de la cabeza, al lado: más arriba lo tapa el titular
  k.box(1.36, 0.42, 0.1, 0x3a2414, 0.5, 1.84, f + 0.08, 0.05, q); tag(A, k, q, [o.name ?? "COFFEE"], 1.24, 0.33, "#3a2414", "#ffe2a0", 0.5, 1.84, f + 0.14);
  const n = 5, sw = 1.4 / n; for (let i = 0; i < n; i++) { const x = -0.2 + (i + 0.5) * sw, cc = i % 2 ? 0xffffff : gr; const a = k.box(sw + 0.004, 0.04, 0.34, cc, x, 1.52, f + 0.16, 0.004, q); a.rotation.x = 0.45; const e = k.cyl(sw / 2, sw / 2, 0.04, cc, x, 1.45, f + 0.31, q, 14); e.rotation.x = PI / 2; }
  k.box(1.4, 0.92, 0.06, CREAM, 0.5, 0.88, f + 0.02, 0.02, q); k.box(1.28, 0.8, 0.05, GLASS, 0.5, 0.88, f + 0.04, 0.01, q); [-0.3, 0.2].forEach((x, i) => cut(k, q, [[x - 0.2, -0.32], [x - 0.09 + i * 0.05, -0.32], [x + 0.17, 0.32], [x + 0.06 - i * 0.05, 0.32]], 0.01, 0xe6f7ff, 0.5, 0.88, f + 0.07, 0.002, 0)); [0.15, 0.5, 0.85].forEach((x) => { turn(k, q, [[0, 0], [0.07, 0], [0.09, 0.13], [0, 0.13]], 0xffffff, x, 0.5, f + 0.08, 16, 0.01); });
  const dx = -0.74, dw = 0.92, dh = 1.76; k.box(dw + 0.16, dh + 0.14, 0.08, CREAM, dx, dh / 2 + 0.04, f + 0.02, 0.02, q); k.box(dw, dh, 0.05, o.open ? 0xffe2a8 : 0x2a3440, dx, dh / 2, f + 0.05, 0.01, q);
  const lf = k.group(dx + dw / 2, 0, f + 0.1, q), L = k.group(-dw / 2, 0, 0, lf); [-1, 1].forEach((s) => k.box(0.1, dh, 0.07, gr, s * (dw / 2 - 0.05), dh / 2, 0, 0.01, L)); [0.09, dh - 0.07].forEach((y) => k.box(dw, 0.16, 0.07, gr, 0, y, 0, 0.01, L)); see(k.box(dw - 0.18, dh - 0.3, 0.02, 0xbfe6fa, 0, dh / 2, 0, 0.004, L), 0.45); rod(k, L, [-0.32, 0.6, 0.1], [-0.32, 0.95, 0.1], 0.028, GOLD); k.box(0.78, 0.4, 0.04, RED, 0, 1.36, 0.05, 0.03, L); tag(A, k, L, ["PULL"], 0.7, 0.33, "#d6262e", "#ffffff", 0, 1.36, 0.08);
  const P = [...Array(o.slide ? 9 : 0)].map((_, i) => { const m = puff(q, i, 0.24, [0xe9dcc2, 0xdccbaa, 0xf0e6d2][i % 3]); m.userData.i = i; return m; });   // polvareda: menos nubes, más grandes y de color tierra (pequeñas y blancas parecían palomitas)
  k.ups.push((t: number) => { lf.rotation.y = o.open ? 1.35 * sm((BEAT.bt - (o.at ?? 0.25)) / 0.5) : 0; const s = !!o.slide; q.position.y = s ? 0.014 * Math.abs(Math.sin(t * 27)) : 0; q.rotation.z = s ? 0.007 * Math.sin(t * 31) : 0; if (o.push) L.position.x = -dw / 2 + 0.008 * Math.sin(t * 40);
    P.forEach((m, i) => { m.visible = s; const u = (t * 1.25 + i / 9) % 1; m.position.set(-W / 2 + ((i * 0.37) % 1) * W - 0.75 * u, 0.02 + 0.24 * u, f + 0.1 + 0.3 * u); m.rotation.z = 0.5 * Math.sin(i * 2.3) + 0.8 * u; const k0 = Math.max(0.01, 1.3 * Math.sin(PI * Math.pow(u, 0.7))); m.scale.set(k0 * 1.25, k0 * 0.85, k0); }); });
}
/** Excavadora de empuje: orugas, cabina, chimenea que echa humo y la pala delante (+x). */
export function bulldozer(k: O, g: O) {
  const q = k.group(0, 0, 0, g), y = 0xf2b01e, d = 0xc88a10; [-0.55, 0.55].forEach((z) => { const t = k.box(2.0, 0.55, 0.38, INK, -0.1, 0.3, z, 0.24, q); void t; for (let i = 0; i < 4; i++) disc(k, q, 0.17, 0.06, STEEL, -0.8 + i * 0.47, 0.3, z + 0.2, 16, 0.01); }); k.box(1.6, 0.5, 0.86, y, -0.05, 0.78, 0, 0.08, q); k.box(0.8, 0.42, 0.78, y, 0.38, 1.12, 0, 0.08, q); for (let i = 0; i < 4; i++) k.box(0.02, 0.26, 0.5, d, 0.79, 1.1, 0, 0.004, q).position.x = 0.785 + 0.001 * i; k.box(0.82, 0.86, 0.8, d, -0.5, 1.4, 0, 0.06, q); k.box(0.6, 0.5, 0.82, GLASS, -0.48, 1.48, 0, 0.03, q); k.box(0.96, 0.08, 0.94, y, -0.5, 1.87, 0, 0.03, q);
  k.cyl(0.05, 0.05, 0.5, INK, 0.45, 1.55, 0.2, q, 12); [-0.36, 0.36].forEach((z) => rod(k, q, [0.2, 0.5, z * 1.5], [1.18, 0.4, z * 1.2], 0.06, d)); const b = k.box(0.16, 0.95, 1.75, STEEL, 1.28, 0.5, 0, 0.05, q); b.rotation.z = -0.12; k.box(0.2, 0.12, 1.77, CHROME, 1.33, 0.09, 0, 0.02, q);
  const S = [0, 1, 2, 3].map((i) => { const m = puff(q, i, 0.17, 0x6a6e76, 0.12); m.userData.i = i; return m; }); k.ups.push((t: number) => { q.position.y = 0.012 * Math.abs(Math.sin(t * 33)); S.forEach((m, i) => { const u = (t * 1.1 + i / 4) % 1; m.position.set(0.45 - 0.7 * u, 1.85 + 0.85 * u, 0.2); m.rotation.z = i + 1.2 * u; m.scale.setScalar(Math.max(0.01, (0.4 + 1.6 * u * (1 - u * 0.6)) * Math.min(1, (1 - u) / 0.2))); }); });
}
/** Decorado que pasa: `n` cosas del kit repetidas que se mueven a `v` m/s hacia −x (parece que lo que se mueve es él). */
export function scroller(k: O, g: O, o: O, make: (i: number) => void) {
  const n = o.n ?? 5, gap = o.gap ?? 5, L = n * gap, real = k.s, subs: O[] = []; for (let i = 0; i < n; i++) { const s = k.group(0, 0, 0, g); k.s = s; try { make(i); } finally { k.s = real; } subs.push(s); }
  k.ups.push(() => subs.forEach((s, i) => { s.position.x = ((((i * gap - (o.v ?? 3) * BEAT.bt) % L) + L) % L) - L / 2; }));
}

// ------------------------------------------------------------------------------------------------ picante
/** El plato: fideos al rojo vivo con guindillas y llamas. */
export function lavaPlate(A: O, k: O, g: O, o: O) {
  const y = o.y ?? 0.95, q = k.group(0, y, 0, g); q.scale.setScalar(o.s ?? 1); turn(k, q, [[0, 0], [0.3, 0], [0.56, 0.09], [0.58, 0.12], [0.5, 0.1], [0, 0.05]], 0xffffff, 0, 0, 0, 36); const tq = k.group(0, 0.3, 0.02, q); tq.rotation.y = -PI / 2 + 0.12; tq.scale.setScalar(4.4); const T0 = k.group(0, 0, 0, tq), T1 = o.bite ? k.group(0, 0, 0, tq) : null; tacoHand(k, T0); if (T1) { tacoHand(k, T1, true); T1.visible = false; } for (let i = 0; i < 7; i++) { const b = lit(A, k.ball(0.05 + 0.02 * rnd(i), 0xff4a12, -0.42 + i * 0.14, 0.09, 0.27, q), 0xff4a12, 0.7); b.scale.y = 0.45; }
  [[-0.34, 0.5, 0.06, 0.7], [0.36, 0.5, 0.06, -0.7], [0.02, 0.66, 0.04, 0.1]].forEach(([x, yy, z, r], n) => { const p = k.group(x, yy, z, q); p.rotation.z = r; if (n === 1 && T1) k.ups.push(() => { const b = BEAT.bt >= o.bite; T0.visible = !b; T1.visible = b; p.visible = !b; });   // el mordisco se lleva también la guindilla
    const b = turn(k, p, [[0, -0.2], [0.03, -0.12], [0.055, 0], [0.05, 0.08], [0, 0.1]], RED, 0, 0, 0, 14, 0.014); void b; pipe(k, p, [[0, 0.09, 0], [0.01, 0.14, 0], [0.05, 0.18, 0]], 0.014, 0x2a8a3a); });
  const F = [...Array(8)].map((_, i) => { const f = lit(A, turn(k, q, [[0, 0], [0.07, 0.06], [0.08, 0.14], [0.04, 0.28], [0, 0.4]], i % 2 ? 0xffb02a : 0xff5a1a, 0, 0, 0, 12, 0), i % 2 ? 0xffb02a : 0xff5a1a, 1.0); f.userData.i = i; f.userData.air = true; f.castShadow = false; return f; }); k.ups.push((t: number) => F.forEach((f, i) => { const a = i / 8 * PI * 2; f.position.set(-0.36 + i * 0.103, 0.2 + 0.36 * Math.sin((i + 0.5) / 8 * PI), -0.1); f.scale.set(1, 0.75 + 0.4 * Math.abs(Math.sin(t * 9 + i * 1.7)), 1); f.rotation.z = 0.15 * Math.sin(t * 7 + i); })); focus(k, g, o, y + 0.6, 3.4, 0.1);
}
/** Fogón industrial con la olla en llamas. */
export function fireStove(A: O, k: O, g: O) {
  k.box(1.5, 0.92, 0.8, 0xb8bec8, 0, 0.46, 0, 0.03, g); k.box(1.3, 0.5, 0.03, 0x2a2e38, 0, 0.42, 0.4, 0.02, g); rod(k, g, [-0.55, 0.72, 0.45], [0.55, 0.72, 0.45], 0.025, CHROME); [-0.5, -0.2, 0.2, 0.5].forEach((x) => disc(k, g, 0.045, 0.04, RED, x, 0.84, 0.41, 14, 0.01)); k.box(1.5, 0.05, 0.8, INK, 0, 0.94, 0, 0.01, g); turn(k, g, [[0, 0], [0.36, 0], [0.38, 0.04], [0.38, 0.5], [0.42, 0.52], [0.36, 0.52], [0.36, 0.44], [0, 0.44]], STEEL, 0, 0.97, 0, 30); [-0.42, 0.42].forEach((x) => { const r = ring(k, g, 0.08, 0.02, INK, x, 1.36, 0); void r; }); lit(A, k.cyl(0.35, 0.35, 0.03, 0xff5a12, 0, 1.43, 0, g, 30), 0xff5a12, 0.9);
  const F = [...Array(9)].map((_, i) => { const c = i % 2 ? 0xffb02a : 0xff5a1a, f = lit(A, turn(k, g, [[0, 0], [0.1, 0.09], [0.12, 0.22], [0.06, 0.45], [0, 0.68]], c, 0, 0, 0, 12, 0), c, 1.0); f.userData.air = true; f.castShadow = false; return f; }); k.ups.push((t: number) => F.forEach((f, i) => { const a = i / 9 * PI * 2; f.position.set(Math.cos(a) * 0.2, 1.42, Math.sin(a) * 0.2); f.scale.set(1, 0.7 + 0.5 * Math.abs(Math.sin(t * 8 + i * 1.9)), 1); f.rotation.z = 0.18 * Math.sin(t * 6 + i); }));
}
/** Tubo que acaba en SU boca (pajita, manguera): los primeros puntos son de la pieza; el final, su boca de verdad en cada fotograma, entrando por delante de la
 *  mejilla. Antes acababa en un punto fijo y quedaba detrás de la cabeza: no se veía que estuviera bebiendo (25-12-2026). */
const toMouth = (k: O, g: O, pts: P3[], rest: P3[], r: number, c: number, bend: P3, seg = 34) => {
  const m = pipe(k, g, [...pts, ...rest], r, c, seg); let last = "";
  k.ups.push(Object.assign(() => { const M = BEAT.mouth; if (!M) return; g.updateWorldMatrix(true, false); const q = g.worldToLocal(new THREE.Vector3(M.x, M.y, M.z)), key = [q.x, q.y, q.z].map((v) => v.toFixed(3)).join(); if (key === last) return; last = key;
    const P = [...pts, [q.x + bend[0], q.y + bend[1], q.z + bend[2]] as P3, [q.x, q.y, q.z] as P3].map(V); m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, false, "catmullrom", 0.5), seg, r, 9, false); m.geometry.attributes.position.needsUpdate = true; }, { near: true }));
  return m;
};
/** Pecera que se vacía por la pajita: el agua baja durante el beat y los peces se quedan mirando. */
export function strawTank(A: O, k: O, g: O, o: O) {
  k.box(1.5, 0.7, 0.62, 0x6a4a2e, 0, 0.35, 0, 0.03, g); const w = 1.4, h = 0.85, d = 0.52, y0 = 0.72; k.box(w, 0.05, d, INK, 0, y0, 0, 0.01, g); [-1, 1].forEach((s) => [-1, 1].forEach((z) => k.box(0.03, h, 0.03, INK, s * w / 2, y0 + h / 2, z * d / 2, 0.005, g))); k.box(w + 0.04, 0.05, d + 0.04, INK, 0, y0 + h, 0, 0.01, g); const wt = lit(A, k.box(w - 0.04, 1, d - 0.04, 0x3aa8e8, 0, 0, 0, 0.005, g), 0x3aa8e8, 0.25); see(wt, 0.72); k.box(w - 0.04, 0.08, d - 0.04, 0xe8c87a, 0, y0 + 0.06, 0, 0.01, g); [[-0.45, 0x3aa85a], [0.4, 0x2a8a4a]].forEach(([x, c]) => pipe(k, g, [[x, y0 + 0.08, 0], [x + 0.05, y0 + 0.25, 0], [x - 0.04, y0 + 0.42, 0]], 0.03, c));
  const fs = [[-0.3, 0xff8a1e], [0.12, 0xffd23a], [0.42, 0xff5a8a]].map(([x, c]) => { const f = k.group(x, 0, 0.12, g); k.ball(0.11, c, 0, 0, 0, f).scale.set(1.35, 0.95, 0.6); const tl = cut(k, f, [[-0.1, 0], [-0.24, 0.1], [-0.2, 0], [-0.24, -0.1]], 0.03, tint(c, 0.85)); void tl; k.ball(0.035, 0xffffff, 0.07, 0.03, 0.06, f); k.ball(0.017, INK, 0.08, 0.03, 0.09, f); f.userData.x = x; return f; });
  toMouth(k, g, [[-0.2, y0 + 0.12, 0.1], [-0.36, y0 + h + 0.02, 0.16], [-0.5, y0 + h + 0.06, 0.42]], [[-0.72, y0 + h + 0.2, 0.24], [-0.95, y0 + h - 0.02, 0.34]], 0.038, RED, [0.3, 0.07, 0.2]);
  k.ups.push((t: number) => { const u = o.full ? 0 : sm((BEAT.bt - 0.1) / 1.1), l = 0.72 * (1 - u) + 0.05; wt.scale.y = l; wt.position.y = y0 + 0.05 + l / 2; fs.forEach((f, i) => { f.position.y = y0 + 0.16 + Math.max(0.0, (l - 0.1) * (0.35 + 0.2 * i)); f.rotation.z = u > 0.9 ? 0.5 * Math.sin(t * 16 + i) : 0.1 * Math.sin(t * 3 + i); f.position.x = f.userData.x + 0.05 * Math.sin(t * 1.4 + i * 2) * (1 - u); }); });
}
/** Camión de bomberos de perfil, con escalera y una manguera que le llega a él a la boca. */
export function fireTruck(A: O, k: O, g: O, o: O) {
  const c = 0xd6262e; k.box(4.0, 1.25, 1.6, c, 0.4, 1.08, 0, 0.06, g); k.box(1.25, 1.75, 1.62, c, -1.9, 1.32, 0, 0.12, g); k.box(0.9, 0.62, 1.64, GLASS, -2.0, 1.78, 0, 0.04, g); k.box(5.3, 0.16, 1.66, 0xffffff, -0.05, 0.86, 0, 0.02, g); [-1.85, 0.2, 1.7].forEach((x) => [0.78, -0.78].forEach((z) => { disc(k, g, 0.44, 0.28, INK, x, 0.45, z, 26); disc(k, g, 0.2, 0.3, CHROME, x, 0.45, z, 18, 0.01); })); [0, 1, 2].forEach((i) => k.box(0.84, 0.62, 0.03, CHROME, -0.55 + i * 0.98, 1.3, 0.81, 0.02, g)); tag(A, k, g, ["FIRE DEPT"], 1.35, 0.28, "#d6262e", "#ffffff", 0.45, 1.79 - 0.23, 0.835);
  const ld = k.group(0.5, 1.95, 0.1, g); [-0.2, 0.2].forEach((z) => k.box(3.6, 0.07, 0.07, 0xe8eaee, 0, 0, z, 0.01, ld)); for (let i = 0; i < 9; i++) k.box(0.05, 0.05, 0.42, 0xc8ccd4, -1.65 + i * 0.41, 0, 0, 0.01, ld); ld.rotation.z = 0.05; const l1 = k.box(0.3, 0.16, 0.5, 0xff3b30, -1.95, 2.28, 0.2, 0.04, g), l2 = k.box(0.3, 0.16, 0.5, 0x2a6aff, -1.62, 2.28, 0.2, 0.04, g);
  if (o.hose !== false && !o.hose) toMouth(k, g, [[-1.2, 0.9, 0.85], [-1.4, 0.34, 1.35], [-1.85, 0.5, 2.0]], [[-2.05, 1.05, 2.05], [-2.42, 1.2, 2.2]], 0.078, 0xffd23a, [0.34, -0.16, 0.26]);
  const hs = o.hose ? pipe(k, g, o.hose, 0.075, 0xffd23a, 34) : null; k.ups.push((t: number) => { const on = Math.sin(t * 11) > 0; l1.scale.setScalar(on ? 1.15 : 0.9); l2.scale.setScalar(on ? 0.9 : 1.15); if (hs) hs.scale.z = 1 + 0.04 * Math.sin(t * 19); });
}
/** El lago seco: fondo agrietado, barca tumbada, muelle en alto y peces dando saltos con cara de pocos amigos. */
export function dryLake(A: O, k: O, g: O) {
  const m = k.cyl(4.6, 4.6, 0.02, 0x9a7a52, 0, 0.012, 0, g, 60); m.scale.z = 0.62; m.userData.decor = true; const m2 = k.cyl(4.1, 4.1, 0.02, 0x836443, 0, 0.018, 0.1, g, 60); m2.scale.z = 0.6; m2.userData.decor = true; for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.6 + 3.0 * rnd(i), b = k.box(0.5 + 0.6 * rnd(i + 3), 0.012, 0.035, 0x5a4028, Math.cos(a) * r, 0.035, Math.sin(a) * r * 0.55, 0.002, g); b.rotation.y = rnd(i + 5) * 3; b.userData.decor = true; }
  const F = [[-1.35, 0.55, 0x4a9ad6], [1.25, 0.75, 0xf08a3a], [0.75, -0.55, 0x6ab85a], [-0.6, -0.8, 0xd65a8a]].map(([x, z, c], i) => { const f = k.group(x, 0.14, z, g); const b = k.group(0, 0, 0, f); k.ball(0.22, c, 0, 0, 0, b).scale.set(1.5, 0.8, 0.55); cut(k, b, [[-0.26, 0], [-0.5, 0.17], [-0.42, 0], [-0.5, -0.17]], 0.05, tint(c, 0.82)); k.ball(0.075, 0xffffff, 0.17, 0.05, 0.1, b); k.ball(0.036, INK, 0.18, 0.05, 0.16, b); const br = k.box(0.23, 0.055, 0.03, INK, 0.16, 0.145, 0.14, 0.006, b); br.rotation.z = -0.5; const mo = k.mesh(new THREE.TorusGeometry(0.06, 0.016, 7, 14, PI), 0x7a1a1a, 0.27, -0.09, 0.1, 0, b); mo.rotation.z = -0.15; b.scale.setScalar(1.35); f.userData.i = i; f.userData.b = b; return f; });
  { const p = k.group(1.35, 0, 0.35, g); p.rotation.y = -0.25; k.box(0.1, 1.15, 0.1, WOOD, 0, 0.57, 0, 0.02, p); k.box(1.0, 0.44, 0.08, 0x8a5a2e, 0, 1.2, 0.03, 0.04, p); tag(A, k, p, ["LAKE"], 0.86, 0.32, "#8a5a2e", "#fff3dc", 0, 1.2, 0.08); }
  k.ups.push((t: number) => F.forEach((f, i) => { const u = (t * 1.5 + i * 0.37) % 1; f.position.y = 0.2 + 0.6 * 4 * u * (1 - u); f.userData.b.rotation.z = 0.45 * Math.sin(t * 13 + i); }));
}
/** Llamarada que le sale de la boca hacia `dir`. Va con `near: 0`. */
export function fireBreath(A: O, k: O, g: O, o: O) {
  // llamarada de dragón: tres capas de nubes, roja, naranja y amarilla, cada una más corta y más fina que la de detrás. Las de un mismo color van a la misma
  // distancia, así que se funden en una sola silueta con su línea (eran veintidós bolas de colores: parecía una guirnalda)
  const d = o.dir ?? 1, y = o.y ?? 1.28, L = [[12, 0xff4a16, 1, 1, 0], [11, 0xff9a1f, 0.68, 0.9, 0.09], [9, 0xffe066, 0.38, 0.74, 0.18]].map(([n, c, w, reach, z]) => ({ w, reach, z, m: [...Array(n)].map((_, i) => puff(g, i + Math.round(z * 100), 0.5, c, 0.7)) }));
  k.ups.push(Object.assign((t: number) => { const on = sm((BEAT.bt - 0.12) / 0.2), M = BEAT.mouth, X = M ? M.x - g.position.x : d * 0.22, Y = M ? M.y : y, Z = M ? M.z - g.position.z + 0.06 : 0.3; L.forEach((l) => l.m.forEach((m, i) => { const u = (t * 1.5 + i / l.m.length) % 1, x = u * l.reach, r = (0.075 + 0.47 * Math.pow(u, 0.85)) * l.w * (1 - Math.pow(cl((u - 0.8) / 0.2), 2)); m.visible = on > 0.02;
    m.position.set(X + d * 2.6 * x * on, Y + 0.13 * x * Math.sin(i * 2.4 + t * 5) + 0.12 * x, Z + l.z * (0.4 + 0.6 * u)); m.rotation.z = 0.8 * Math.sin(i * 3.1) + t * 1.2 * (i % 2 ? 1 : -1); m.scale.setScalar(Math.max(0.01, 2 * r * on)); })); }, { near: true })); void A;
}

// ------------------------------------------------------------------------------------------------ la puerta que no se puede soltar
/** Tienda de barrio con la hoja de cristal abierta hacia él. */
export function heldDoor(A: O, k: O, g: O, o: O) {
  const W = 3.6, H = 3.0, c = 0x3a8aa0, dk = tint(c, 0.7); const q = k.group(0, 0, 0, g); k.box(W, H, 1.6, c, 0, H / 2, -0.8, 0.03, q); k.box(W + 0.2, 0.18, 1.8, dk, 0, H + 0.04, -0.8, 0.03, q); k.box(1.42, 0.62, 0.1, 0xffd23a, 0.85, 1.62, 0.05, 0.05, q); tag(A, k, q, ["MINI", "MART"], 1.3, 0.54, "#ffd23a", "#1d1d22", 0.85, 1.62, 0.11);
  const dx = -0.55, dw = 1.0, dh = 1.95; k.box(dw + 0.18, dh + 0.14, 0.08, CREAM, dx, dh / 2 + 0.04, 0.02, 0.02, q); lit(A, k.box(dw, dh, 0.05, 0xffe9b8, dx, dh / 2, 0.05, 0.01, q), 0xffe9b8, 0.35); [0.45, 0.95, 1.4].forEach((y, j) => { k.box(0.8, 0.04, 0.03, 0x8a6238, dx, y, 0.085, 0.004, q); for (let i = 0; i < 5; i++) k.box(0.11, 0.2, 0.03, [RED, 0x2a8a4a, 0x2a6ad6, GOLD, 0xff7ab4][(i + j * 2) % 5], dx - 0.3 + i * 0.15, y + 0.13, 0.09, 0.02, q); });
  k.box(1.42, 0.86, 0.06, CREAM, 0.85, 0.78, 0.02, 0.02, q); k.box(1.3, 0.74, 0.05, GLASS, 0.85, 0.78, 0.04, 0.01, q); tag(A, k, q, ["OPEN"], 0.6, 0.23, "#1d1d22", "#ff5a4a", 0.85, 0.92, 0.075, true);
  const lf = k.group(dx - dw / 2, 0, 0.1, q); lf.rotation.y = -(o.a ?? 1.25); const L = k.group(dw / 2, 0, 0, lf); [-1, 1].forEach((s) => k.box(0.09, dh, 0.06, CHROME, s * (dw / 2 - 0.045), dh / 2, 0, 0.01, L)); [0.07, dh - 0.06].forEach((y) => k.box(dw, 0.13, 0.06, CHROME, 0, y, 0, 0.01, L)); see(k.box(dw - 0.16, dh - 0.25, 0.02, 0xbfe6fa, 0, dh / 2, 0, 0.004, L), 0.4); rod(k, L, [0.45, 0.72, 0.1], [0.45, 1.24, 0.1], 0.028, INK); [0.76, 1.2].forEach((y) => rod(k, L, [0.45, y, 0.02], [0.45, y, 0.1], 0.02, INK));   // el tirador, donde tiene la mano (estaba a un palmo, cruzado en el antebrazo)
  if (o.shut !== undefined) k.ups.push(() => { const b = BEAT.bt - o.shut, u = cl(b / 0.28); lf.rotation.y = -(o.a ?? 1.25) * (1 - u * u) - (u >= 1 ? 0.07 * Math.exp(-(b - 0.28) * 9) * Math.abs(Math.sin((b - 0.28) * 26)) : 0); q.rotation.z = u >= 1 ? 0.006 * Math.exp(-(b - 0.28) * 8) * Math.sin(b * 60) : 0; });   // la suelta por fin: portazo
}
/** Hojas, ventisca o lo que sea que pasa el tiempo: calendario que no hace falta… el nido en la cabeza es un sombrero (Hats: `nest`). */

// ------------------------------------------------------------------------------------------------ el vecino sin nombre
export function letterCard(A: O, k: O, g: O, o: O) {
  const y = 1.25, q = k.group(0, y, 0, g); q.rotation.z = -0.05; k.box(1.75, 1.08, 0.05, 0xfdf6e6, 0, 0, 0, 0.02, q); [[-0.875, 0.54], [0.875, 0.54]].forEach(([x, yy]) => rod(k, q, [x, yy, 0.03], [0, 0.02, 0.03], 0.008, 0xd8c8a8, 0)); k.box(0.3, 0.36, 0.02, RED, 0.66, 0.3, 0.04, 0.02, q); k.ball(0.09, CREAM, 0.66, 0.3, 0.055, q).scale.z = 0.3; tag(A, k, q, o.text ?? ["CURRENT", "RESIDENT"], 1.15, 0.52, "#fdf6e6", "#1d1d22", -0.12, -0.18, 0.045); focus(k, g, { fy: y + 0.25, ...o }, y, 4.6, 0.1);
}
/** Cartera abierta: a un lado los dos en la foto (los pone el kit con `actor`), al otro las tarjetas. */
export function walletPhoto(k: O, g: O, o: O) {
  const y = 1.2, q = k.group(0, y, 0, g); [-1, 1].forEach((s) => { const h = k.box(0.98, 1.16, 0.08, 0x7a4a26, s * 0.5, 0, -0.04, 0.05, q); h.rotation.y = s * -0.1; }); k.box(0.05, 1.12, 0.06, 0x5a3418, 0, 0, -0.02, 0.02, q); k.box(0.8, 0.96, 0.02, 0xffffff, -0.5, 0, 0.03, 0.01, q); k.box(0.7, 0.82, 0.02, 0x8ad0f0, -0.5, 0.03, 0.045, 0.01, q); k.box(0.7, 0.2, 0.021, 0x6ab84a, -0.5, -0.28, 0.046, 0.01, q); [0x2a6ad6, 0xffc83a, 0x2a9a5a].forEach((c, i) => k.box(0.78, 0.34, 0.02, c, 0.5, 0.28 - i * 0.24, 0.02 + i * 0.012, 0.03, q)); k.box(0.7, 0.18, 0.012, 0x9ad07a, 0.5, 0.6, -0.02, 0.01, q); focus(k, g, { fy: y + 0.3, ...o }, y, 5.0, 0.1); return q;
}
export function nameSticker(A: O, k: O, g: O, o: O) {
  const y = 1.25, q = k.group(0, y, 0, g); q.rotation.z = 0.04; k.box(1.7, 1.16, 0.05, RED, 0, 0, 0, 0.1, q); tag(A, k, q, ["HELLO"], 1.0, 0.24, "#d6262e", "#ffffff", 0, 0.4, 0.035); tag(A, k, q, ["my name is"], 0.7, 0.13, "#d6262e", "#ffffff", 0, 0.23, 0.036); k.box(1.56, 0.56, 0.012, 0xffffff, 0, -0.15, 0.028, 0.02, q); tag(A, k, q, o.text ?? ["YOU KNOW ME"], 1.42, 0.42, "#ffffff", "#2a4ad6", 0, -0.15, 0.04); focus(k, g, { fy: y + 0.28, ...o }, y, 4.6, 0.1);
}

// ------------------------------------------------------------------------------------------------ apagar y encender el planeta
/** Enchufe del tamaño de una casa: `pull` = sale durante el beat con chispas; `out` = ya fuera; `push` = vuelve a entrar. */
export function megaPlug(A: O, k: O, g: O, o: O) {
  const q0 = k.group(0, 0, 0, g); q0.rotation.y = o.ry ?? 0.42; q0.scale.setScalar(0.74); g = q0; const PL = 0xf4f4ee;
  const w = k.group(1.0, 0, 0, g); k.box(0.3, 2.5, 1.9, 0xd6262e, 0, 1.3, 0, 0.1, w); k.box(0.1, 2.1, 1.5, 0xffffff, -0.16, 1.3, 0, 0.06, w); [0.34, -0.34].forEach((z) => k.box(0.06, 0.5, 0.14, INK, -0.2, 1.3, z, 0.01, w)); lit(A, k.ball(0.08, 0x3ada5a, -0.2, 2.0, 0.45, w), 0x3ada5a, 0.9);
  const p = k.group(0, 1.3, 0, g); k.box(0.62, 1.15, 1.15, PL, -0.3, 0, 0, 0.16, p); k.box(0.63, 0.12, 1.17, 0xff8a2a, -0.3, -0.42, 0, 0.03, p); k.box(0.3, 0.8, 0.8, 0xff8a2a, -0.72, 0, 0, 0.12, p); [0.34, -0.34].forEach((z) => k.box(0.42, 0.42, 0.09, GOLD, 0.2, 0, z, 0.01, p)); tag(A, k, p, ["EARTH"], 0.56, 0.3, "#1d4a8a", "#ffffff", -0.3, 0.1, 0.59); pipe(k, p, [[-0.85, 0, 0], [-1.4, -0.1, 0.05], [-1.9, -0.75, 0.0], [-2.6, -1.18, -0.3], [-4.4, -1.2, -1.2]], 0.13, 0xff8a2a, 30);
  const Z = [...Array(8)].map(() => { const m = lit(A, k.box(0.05, 0.34, 0.05, 0xffe45a, 0, 0, 0, 0.005, g), 0xffe45a, 1.0); m.userData.air = true; m.castShadow = false; return m; });
  k.ups.push((t: number) => { const u = sm((BEAT.bt - 0.35) / 0.35), x = o.out ? 1 : o.push ? 1 - u : o.pull ? u : 0; p.position.x = 0.62 - 0.66 * x + (o.pull && BEAT.bt < 0.35 ? 0.03 * Math.sin(t * 50) : 0); const sp = (o.pull || o.push) && BEAT.bt > 0.35 && BEAT.bt < 1.1; Z.forEach((m, i) => { m.visible = sp; const a = i / 8 * PI * 2, r = 0.35 + 0.9 * cl((BEAT.bt - 0.35) / 0.5); m.position.set(0.72 + 0.12 * Math.cos(a), 1.3 + Math.sin(a) * r, 0.45 + Math.cos(a) * r * 0.6); m.rotation.z = a; }); });
}
/** El planeta con las ciudades encendidas: se apaga o se enciende durante el beat. */
export function earthLights(A: O, k: O, g: O, o: O) {
  const y = o.y ?? 1.75, r = o.r ?? 1.15, q = k.group(0, y, 0, g), sea = A.T(0x2f7fd0, 0.22).clone(); (k.ball(r, 0x2f7fd0, 0, 0, 0, q) as THREE.Mesh).material = sea; const land = A.T(0x4aa85a, 0.22).clone();
  // continentes: casquetes de verdad sobre la esfera (antes eran bolas metidas dentro y no se veía ninguno)
  const blob = (lon: number, lat: number, sx: number, sy: number) => { const m = k.mesh(new THREE.SphereGeometry(1, 20, 14), 0x4aa85a, 0, 0, 0, 0, q) as THREE.Mesh, n = V([Math.sin(lon) * Math.cos(lat), Math.sin(lat), Math.cos(lon) * Math.cos(lat)]); m.position.copy(n.clone().multiplyScalar(r * 0.985)); m.scale.set(sx * r, sy * r, 0.05 * r); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n); m.material = land; m.castShadow = false; };
  const AM: [number, number, number, number][] = [[-0.55, 0.62, 0.36, 0.26], [-0.32, 0.42, 0.26, 0.22], [-0.78, 0.85, 0.3, 0.14], [-0.3, 0.16, 0.09, 0.13], [-0.12, -0.12, 0.2, 0.18], [-0.05, -0.38, 0.15, 0.26], [0.72, 0.55, 0.22, 0.14], [0.78, 0.12, 0.26, 0.2], [0.86, -0.22, 0.16, 0.26], [0.2, 1.0, 0.16, 0.1]]; AM.forEach((c) => blob(...c)); const ice = k.ball(0.34 * r, 0xf4faff, 0, r * 0.9, 0.12, q); ice.scale.set(1, 0.32, 1); ice.castShadow = false;
  const halo = k.mesh(new THREE.TorusGeometry(r * 1.03, 0.035, 10, 60), 0x9ad6ff, 0, 0, 0, 0, g) as THREE.Mesh; halo.position.y = y; halo.material = A.T(0x9ad6ff, 0.8); halo.castShadow = false;
  const L = AM.flatMap(([lon, lat, sx, sy], j) => [...Array(j < 6 ? 7 : 5)].map((_, i) => { const a = i * 2.4 + j, u = Math.sqrt((i + 0.5) / 7), lo = lon + Math.cos(a) * u * sx * 0.8, la = lat + Math.sin(a) * u * sy * 0.8, m = k.ball(0.022 + 0.014 * rnd(i + j * 9), 0xffe27a, Math.sin(lo) * Math.cos(la) * r * 1.05, Math.sin(la) * r * 1.05, Math.cos(lo) * Math.cos(la) * r * 1.05, q); m.castShadow = false; m.material = A.T(0xffe27a, 1.0); m.userData.i = i + j * 7; return m; }));
  [...Array(26)].forEach((_, i) => { const m = lit(A, k.ball(0.018 + 0.016 * rnd(i + 40), 0xffffff, (rnd(i + 2) - 0.5) * 5.6, 0.1 + 5.2 * rnd(i + 17), -2.2, g), 0xffffff, 1); m.castShadow = false; m.userData.air = true; });
  k.ups.push((t: number) => { q.rotation.y = 0.1 * Math.sin(t * 0.5) + 0.12; L.forEach((m) => { const at = 0.2 + 0.4 * rnd(m.userData.i + 8), on = o.on ? BEAT.bt > at : BEAT.bt < at; m.visible = on; m.scale.setScalar(on && o.on ? 1 + 1.2 * Math.exp(-(BEAT.bt - at) * 6) : 1); }); const d = o.on ? sm((BEAT.bt - 0.2) / 0.5) : 1 - sm((BEAT.bt - 0.3) / 0.4); sea.color.setHex(0x2f7fd0).multiplyScalar(0.16 + 0.84 * d); land.color.setHex(0x4aa85a).multiplyScalar(0.16 + 0.84 * d); [sea, land].forEach((m) => { if (m.emissive) m.emissiveIntensity = 0.22 * d; }); }); focus(k, g, o, y + 0.35, 6.6, 0.3);
}
/** Porche o calle llena de aparatos estropeados en una carretilla. */
export function brokenStuff(A: O, k: O, g: O) {
  k.box(0.7, 0.46, 0.5, 0xd8dce4, -0.45, 0.24, 0.1, 0.05, g); [-0.14, 0.14].forEach((x) => k.box(0.2, 0.04, 0.3, INK, -0.45 + x, 0.47, 0.1, 0.01, g)); k.box(0.9, 0.62, 0.4, INK, 0.42, 0.32, 0, 0.04, g); k.box(0.62, 0.44, 0.02, 0x6a7a8a, 0.34, 0.34, 0.21, 0.02, g); k.box(0.62, 0.5, 0.45, 0xe8e4d8, -0.35, 0.74, -0.05, 0.04, g); disc(k, g, 0.14, 0.02, 0x3a4050, -0.42, 0.74, 0.19); k.box(0.5, 0.36, 0.4, 0xc86a4a, 0.42, 0.82, -0.02, 0.06, g); tag(A, k, g, ["BROKEN"], 0.6, 0.2, "#ffffff", "#d6262e", 0.05, 1.12, 0.22);
}

// ------------------------------------------------------------------------------------------------ el gato y las cosas que tira
const PUSH: Record<string, (A: O, k: O, g: O) => number> = {
  glass: (A, k, g) => { see(turn(k, g, [[0, 0], [0.12, 0], [0.15, 0.36], [0.135, 0.36], [0.11, 0.03], [0, 0.03]], 0xbfe6fa, 0, 0, 0, 26, 0.014), 0.6); k.cyl(0.125, 0.112, 0.2, 0x4ab4ec, 0, 0.14, 0, g, 22); return 0.15; },
  vase: (A, k, g) => { turn(k, g, [[0, 0], [0.12, 0], [0.2, 0.14], [0.17, 0.3], [0.09, 0.4], [0.12, 0.46], [0, 0.44]], 0x3a6ad0, 0, 0, 0, 28); ring(k, g, 0.19, 0.012, 0xffffff, 0, 0.17, 0, 0).rotation.x = PI / 2; [[-0.07, 0.72, 0xff6a9a], [0.08, 0.78, 0xffd23a], [0, 0.88, 0xff5a4a]].forEach(([x, y, c]) => { rod(k, g, [0, 0.42, 0], [x, y, 0], 0.012, 0x3a9a4a, 0); [0, 1, 2, 3, 4].forEach((i) => k.ball(0.045, c, x + 0.06 * Math.cos(i * 1.26), y + 0.06 * Math.sin(i * 1.26), 0.01, g)); k.ball(0.035, 0xffe27a, x, y, 0.04, g); }); return 0.2; },
  tv: (A, k, g) => { k.box(1.25, 0.76, 0.1, INK, 0, 0.52, 0, 0.03, g); lit(A, k.box(1.13, 0.64, 0.02, 0x3a9ad6, 0, 0.52, 0.055, 0.01, g), 0x3a9ad6, 0.5); k.box(0.5, 0.05, 0.3, INK, 0, 0.03, 0, 0.02, g); k.box(0.1, 0.14, 0.06, INK, 0, 0.1, 0, 0.01, g); k.ball(0.1, 0xffd23a, 0.3, 0.68, 0.06, g).scale.z = 0.2; return 0.62; },
  tower: (A, k, g) => { [[1.25, 2.1, 0xd8c8a0], [0.95, 1.2, 0xe4d6b2], [0.62, 0.8, 0xf0e4c4]].reduce((y, [w, h, c]) => { k.box(w, h, w * 0.8, c, 0, y + h / 2, 0, 0.03, g); const n = Math.round(w / 0.22), m = Math.round(h / 0.26); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if ((i * 3 + j * 5) % 4) k.box(0.1, 0.14, 0.02, (i + j) % 3 ? 0x4a6a8a : 0xffe08a, -w / 2 + (i + 0.5) * (w / n), y + (j + 0.5) * (h / m), w * 0.4 + 0.005, 0.004, g); return y + h; }, 0); k.cyl(0, 0.14, 0.8, CHROME, 0, 4.5, 0, g, 12); return 0.65; },
  car: (A, k, g) => { k.box(1.9, 0.42, 0.95, 0x2a6ad6, 0, 0.42, 0, 0.14, g); k.box(1.05, 0.42, 0.85, 0x2a6ad6, -0.08, 0.78, 0, 0.14, g); [0.44, -0.44].forEach((z) => k.box(0.9, 0.28, 0.02, GLASS, -0.08, 0.8, z, 0.05, g)); k.box(0.02, 0.28, 0.7, GLASS, 0.46, 0.8, 0, 0.05, g); [-0.58, 0.58].forEach((x) => [0.44, -0.44].forEach((z) => { disc(k, g, 0.22, 0.16, INK, x, 0.22, z, 22); disc(k, g, 0.1, 0.18, CHROME, x, 0.22, z, 14, 0); })); lit(A, k.box(0.03, 0.12, 0.2, 0xffe9a0, 0.96, 0.46, 0.3, 0.02, g), 0xffe9a0, 0.6); k.box(1.92, 0.06, 0.02, 0xffffff, 0, 0.42, 0.48, 0.004, g); return 0.95; },
  none: () => 0.2,   // la cornisa sola, con la gata encima
  moon: (A, k, g) => { const m = lit(A, k.ball(0.85, 0xfff2c0, 0, 0.85, 0, g), 0xfff2c0, 0.55); void m; [[-0.3, 1.1, 0.72, 0.17], [0.32, 0.72, 0.72, 0.22], [-0.12, 0.5, 0.75, 0.12], [0.18, 1.28, 0.66, 0.1]].forEach(([x, y, z, r]) => { const c = k.ball(r, 0xe0cf94, x, y, z, g); c.scale.z = 0.25; c.castShadow = false; }); return 0.85; },
};
/** El gato junto al borde con algo delante: levanta la pata, te mira y lo empuja (cae durante el beat). `of` = glass | vase | tv | tower | moon;
 *  `hold` = todavía no: la pata encima y la mirada. El gato de verdad lo pone el kit (`actor`), aquí va la mesa, la cosa y la pata. */
export function catPush(A: O, k: O, g: O, o: O) {
  const of = String(o.of ?? "glass"), top = o.top ?? 0.86, w = o.w ?? 1.5; if (o.table !== false) { k.box(w, 0.09, 0.8, 0xa8703a, 0, top - 0.045, 0, 0.02, g); [-1, 1].forEach((s) => [-1, 1].forEach((z) => k.box(0.08, top - 0.09, 0.08, 0x8a5a2e, s * (w / 2 - 0.1), (top - 0.09) / 2, z * 0.3, 0.01, g))); }
  if (o.ledge) { k.box(w + 0.1, top - 0.1, 0.7, 0x5a5e74, 0, (top - 0.1) / 2, 0, 0.02, g); for (let i = 0; i < 8; i++) k.box(0.42, 0.02, 0.01, 0x44485c, -w / 2 + 0.25 + ((i * 0.61) % (w - 0.4)), 0.14 + 0.17 * (i % 4), 0.355, 0.002, g); }
  const q = k.group(0, top, 0.02, g); q.scale.setScalar(o.s ?? 1); const r = PUSH[of](A, k, q) * (o.s ?? 1), e = w / 2, x0 = o.x0 ?? e - r - 0.06, t0 = o.t0 ?? 0.55; const B = [...Array(9)].map((_, i) => { const m = k.box(0.12 * (o.s ?? 1), 0.1 * (o.s ?? 1), 0.03, [0xbfe6fa, 0xffffff, 0x4ab4ec][i % 3], 0, 0, 0, 0.01, g); m.userData.air = true; return m; });
  if (o.tape) { [-0.16, 0.16].forEach((d) => { const b = k.box(0.09, 0.02, 0.86, 0xb4bac4, x0 + d * 0.9, top + 0.012, 0, 0.004, g); b.rotation.y = d * 0.5; }); [0.1, 0.24].forEach((y) => { const c = k.cyl(0.215 * (o.s ?? 1), 0.215 * (o.s ?? 1), 0.055, 0xc6ccd5, x0, top + y, 0.02, g, 24); c.userData.tape = true; }); [-0.5, 0.05].forEach((x, i) => { k.box(0.22, 0.05, 0.3, i ? 0xffc83a : RED, x * w * 0.6 + 0.15, top + 0.03, 0.12, 0.02, g); k.box(0.34, 0.02, 0.07, 0xb4bac4, x * w * 0.6 + 0.15, top + 0.062, 0.12, 0.004, g); }); }
  if (o.tip) { const y0 = g.position.y; k.ups.push(() => { const u = sm((BEAT.bt - t0) / 0.55); g.rotation.z = -1.35 * u * u; g.position.y = y0 + (w / 2) * Math.sin(Math.abs(g.rotation.z)) * 0.98; }); }
  if (o.roll || o.topple) { k.ups.push((t: number) => { const u = Math.max(0, BEAT.bt - t0); q.visible = true; B.forEach((b) => (b.visible = false)); if (o.roll) { q.position.set(0.15 + 0.35 * sm(u / 0.3) + 2.1 * u * u, -0.0, 0.02); q.rotation.z = -0.03 * Math.min(1, u * 3); } else { const v = cl(u / 1.25); q.position.set(o.x0 ?? 0, 0.012 * Math.sin(t * 40) * (u > 0 && v < 1 ? 1 : 0), 0.02); q.rotation.z = -1.42 * v * v; } }); if (o.roll) return focus(k, g, o, 0.9, 4, 0.2); return; }
  k.ups.push((t: number) => { const u = o.hold ? 0 : BEAT.bt - t0, push = sm(u / 0.35), fall = Math.max(0, u - 0.3), H = o.drop ?? top, tf = Math.sqrt((2 * H) / 9.8) * (o.slow ?? 1), v = tf > 0 ? cl(fall / tf) : 0; q.position.set(x0 + push * (e - x0 + r * 0.55) + 0.14 * v, top - H * v * v, 0.02); q.rotation.z = (o.hold ? 0.05 * Math.sin(t * 5) : 0) - 1.5 * v - 0.12 * push; q.visible = v < 1; B.forEach((m, i) => { const s = fall - tf; m.visible = s > 0 && !o.hold; const a = -0.3 + i * 0.45, sp = 1.2 + 0.5 * rnd(i); m.position.set(e + 0.14 + r * 0.55 + Math.cos(a) * sp * Math.min(s, 0.5), Math.max(0.05, 0.1 + Math.sin(a) * sp * 1.4 * s - 4.9 * s * s) + top - H, 0.2 + 0.4 * Math.sin(i * 2.3) * Math.min(1, s * 2)); m.rotation.set(s * 5 + i, i, s * 4); }); }); focus(k, g, o, top + 0.35, 3.2, 0.2);
}
/** Gato grande con forma de gato de verdad visto de perfil, para la ciudad: la pata llega al rascacielos. */
export function cityCat(A: O, k: O, g: O, o: O) {
  const m = k.group(0, 0, 0, g), c = 0xf0943a, l = 0xfff0dc, d = 0xc86a1e; m.scale.setScalar(o.s ?? 1); const by = k.ball(1.0, c, 0, 1.05, -0.2, m); by.scale.set(0.95, 1.12, 0.85); k.ball(0.62, l, 0.12, 0.95, 0.35, m).scale.set(0.8, 1.15, 0.6); [-0.42, 0.42].forEach((x) => k.ball(0.32, l, x, 0.2, 0.6, m).scale.set(1, 0.6, 1.3)); const h = k.group(0.05, 2.35, 0.05, m); k.ball(0.78, c, 0, 0, 0, h).scale.set(1.14, 0.94, 0.92);
  [-1, 1].forEach((s) => { const e = k.cyl(0, 0.3, 0.58, c, s * 0.5, 0.72, 0, h, 4); e.rotation.z = -s * 0.28; const i = k.cyl(0, 0.17, 0.36, 0xf4a8a0, s * 0.5, 0.68, 0.12, h, 4); i.rotation.z = -s * 0.28; k.ball(0.24, l, s * 0.2, -0.24, 0.58, h).scale.set(1, 0.75, 0.7); [-0.08, 0.04].forEach((q) => { const w = k.box(0.6, 0.016, 0.016, 0xffffff, s * 0.62, -0.24 + q, 0.62, 0.003, h); w.rotation.z = s * q * 1.6; }); }); [-0.2, 0, 0.2].forEach((q) => { const s = k.box(0.09, 0.32, 0.04, d, q, 0.56 - Math.abs(q) * 0.3, 0.52, 0.03, h); s.rotation.x = -0.5; });
  [-1, 1].forEach((s) => { const w = k.ball(0.22, 0xd8f05a, s * 0.3, 0.1, 0.58, h); w.scale.set(1.05, 1.05, 0.5); const p = k.ball(0.12, 0x14140f, s * 0.3, 0.1, 0.69, h); p.scale.set(0.55, 1.2, 0.35); const lid = k.box(0.5, 0.13, 0.12, c, s * 0.3, 0.29, 0.64, 0.05, h); lid.rotation.z = s * -0.1; }); k.ball(0.075, 0xe8706a, 0, -0.12, 0.76, h).scale.set(1.2, 0.8, 0.8);
  const arm = k.group(0.62, 1.35, 0.35, m); const up = k.cyl(0.24, 0.2, 1.15, c, 0, -0.5, 0, arm, 18); void up; k.ball(0.27, l, 0, -1.08, 0.05, arm).scale.set(1.05, 0.85, 1.15); const tl = k.group(-0.75, 0.4, -0.5, m); pipe(k, tl, [[0, 0, 0], [-0.55, 0.05, 0], [-0.95, 0.55, 0], [-0.8, 1.15, 0]], 0.17, c, 24, 0.03); [-1, 1].forEach((s) => void s);
  k.ups.push((t: number) => { const u = o.calm ? 0 : sm((BEAT.bt - 0.1) / 0.4), p = o.hold || o.calm ? 0 : sm((BEAT.bt - (o.t0 ?? 0.55)) / 0.35); arm.rotation.z = u * (1.35 + 0.35 * p); h.rotation.z = 0.05 * Math.sin(t * 1.2); h.rotation.y = 0.1 * Math.sin(t * 0.8); tl.rotation.z = 0.16 * Math.sin(t * 1.9); }); if (o.focus) focus(k, g, o, 2.2 * (o.s ?? 1), 6.5 * (o.s ?? 1), 0.6);
}

// ------------------------------------------------------------------------------------------------ mar, juicio y celda
/** Cubierta de un pesquero en plena tormenta: tablas, borda, nasas, foco y olas que suben y bajan detrás. */
export function shipDeck(A: O, k: O, g: O) {
  const q = k.group(0, 0, 0, g); const fl = k.box(6.4, 0.02, 4.4, 0x8a6238, 0, 0.0, 0.2, 0.004, q); fl.userData.decor = true; for (let i = 0; i < 11; i++) { const b = k.box(0.03, 0.012, 4.4, 0x5e4224, -3.0 + i * 0.6, 0.016, 0.2, 0.002, q); b.userData.decor = true; } [0.55, 0.95].forEach((y) => rod(k, q, [-3.2, y, -1.9], [3.2, y, -1.9], 0.04, 0xf4f4f2)); for (let i = 0; i < 7; i++) rod(k, q, [-3.0 + i, 0, -1.9], [-3.0 + i, 1.0, -1.9], 0.045, 0xf4f4f2); const rg = ring(k, q, 0.3, 0.09, 0xff6a2a, -0.05, 0.72, -1.8); void rg;
  const pot = (x: number, z: number, y = 0) => { const c = k.group(x, y, z, q); [[-0.45, -0.3], [0.45, -0.3], [-0.45, 0.3], [0.45, 0.3]].forEach(([a, b]) => k.box(0.05, 0.6, 0.05, 0xe0842a, a, 0.3, b, 0.01, c)); [0.03, 0.6].forEach((yy) => { [-0.3, 0.3].forEach((b) => k.box(0.95, 0.05, 0.05, 0xe0842a, 0, yy, b, 0.01, c)); [-0.45, 0.45].forEach((a) => k.box(0.05, 0.05, 0.62, 0xe0842a, a, yy, 0, 0.01, c)); }); for (let i = 1; i < 5; i++) { k.box(0.015, 0.56, 0.015, 0x3a4a5a, -0.45 + i * 0.18, 0.3, 0.3, 0.002, c); k.box(0.9, 0.015, 0.015, 0x3a4a5a, 0, i * 0.12, 0.3, 0.002, c); } crab(k, c, -0.05, 0.1, 0, 0.55); }; pot(-1.75, -1.2); pot(-1.65, -1.2, 0.64); pot(1.95, -1.25);
  const W = [-3.6, -5.4, -7.6].map((z, j) => { const m = k.group(0, 0, z, g); for (let i = 0; i < 11; i++) { const b = k.ball(1.0, [0x1d4a72, 0x265a86, 0x17405f][j], (i - 5) * 1.5, -0.25, 0, m); b.scale.set(1.15, 1.1 + 0.35 * ((i * 7 + j) % 3) * 0.5, 0.6); const f = k.ball(0.32, 0xeaf6ff, (i - 5) * 1.5 + 0.2, 0.72 + 0.17 * ((i * 7 + j) % 3), 0.2, m); f.scale.set(1.7, 0.35, 0.7); f.castShadow = false; } m.userData.air = true; return m; }); k.ups.push((t: number) => W.forEach((m, j) => { m.position.y = 0.15 * j + 0.45 * Math.sin(t * 1.5 + j * 1.4); m.position.x = 0.7 * Math.sin(t * 0.8 + j); }));
}
export function crab(k: O, g: O, x: number, y: number, z: number, s: number) {
  const q = k.group(x, y, z, g); q.scale.setScalar(s); const c = 0xe0482a; k.ball(0.26, c, 0, 0.16, 0, q).scale.set(1.35, 0.7, 0.9); eyes(k, q, 0, 0.42, 0.1, 0.09, 0.06); [-1, 1].forEach((d) => { rod(k, q, [d * 0.09, 0.28, 0.08], [d * 0.09, 0.4, 0.09], 0.014, c, 0); [0, 1, 2].forEach((i) => pipe(k, q, [[d * 0.28, 0.14, 0.1 - i * 0.12], [d * 0.45, 0.22, 0.12 - i * 0.14], [d * 0.55, 0.0, 0.14 - i * 0.16]], 0.025, tint(c, 0.85), 10, 0.01)); const a = k.group(d * 0.36, 0.24, 0.16, q); rod(k, a, [0, 0, 0], [d * 0.12, 0.14, 0.05], 0.035, c); const w = cut(k, a, [[0, 0], [d * 0.18, 0.02], [d * 0.22, 0.2], [d * 0.1, 0.13], [d * 0.04, 0.24], [-d * 0.05, 0.1]], 0.07, c, d * 0.1, 0.12, 0.05); w.userData.d = d; k.ups.push((t: number) => { a.rotation.z = d * 0.25 * Math.sin(t * 5 + d); }); }); return q;
}
/** Celda: reja al fondo con el pasillo, litera, retrete y rayas en la pared. */
export function cellBlock(k: O, g: O) {
  for (let i = 0; i < 13; i++) k.cyl(0.035, 0.035, 2.7, 0x5a6270, -1.75 + i * 0.29, 1.35, 0, g, 12); [0.12, 1.5, 2.65].forEach((y) => k.box(3.7, 0.09, 0.09, 0x4a5260, 0, y, 0, 0.01, g)); k.box(0.3, 0.34, 0.12, 0x3a424e, 0.75, 1.25, 0.06, 0.03, g); k.cyl(0.03, 0.03, 0.06, GOLD, 0.75, 1.28, 0.13, g, 10).rotation.x = PI / 2;
}
export function bunk(k: O, g: O) { [[-0.95, -0.4], [0.95, -0.4], [-0.95, 0.4], [0.95, 0.4]].forEach(([x, z]) => k.box(0.07, 1.75, 0.07, 0x5a6270, x, 0.875, z, 0.01, g)); [0.42, 1.35].forEach((y) => { k.box(1.95, 0.08, 0.85, 0x4a5260, 0, y, 0, 0.01, g); k.box(1.85, 0.16, 0.78, 0xd8d4c4, 0, y + 0.12, 0, 0.05, g); k.box(1.2, 0.06, 0.8, 0x7a8a9a, 0.3, y + 0.21, 0, 0.03, g); k.box(0.4, 0.13, 0.5, 0xffffff, -0.68, y + 0.25, 0, 0.06, g); }); }

// ------------------------------------------------------------------------------------------------ la maleta con una libra de más
/** Mostrador de facturación con la báscula y su cifra en rojo (o en verde). */
export function checkinScale(A: O, k: O, g: O, o: O) {
  k.box(1.7, 1.05, 0.6, 0x2a5a9a, 0.55, 0.525, -0.35, 0.04, g); k.box(1.8, 0.06, 0.7, 0xf4f4f2, 0.55, 1.08, -0.35, 0.02, g); k.box(1.05, 0.16, 0.8, STEEL, -0.95, 0.08, 0.05, 0.03, g); k.box(0.95, 0.03, 0.7, INK, -0.95, 0.17, 0.05, 0.01, g); const dx = o.dx ?? -0.55; const sy = o.sy ?? 1.62; rod(k, g, [dx + 0.2, 0, -0.3], [dx + 0.2, sy - 0.12, -0.3], 0.035, STEEL); const bad = !o.ok; k.box(0.98, 0.46, 0.1, INK, dx, sy, -0.26, 0.03, g); tag(A, k, g, [o.text ?? "51 LB"], 0.86, 0.34, "#14141a", bad ? "#ff4a3a" : "#4aff7a", dx, sy, -0.2, true);
  if (o.bag !== false) suitcase(k, g, -0.95, 0.18, 0.05, 1, o.c ?? 0xe0842a); if (o.focus) { const f = k.group(-0.75, o.fy ?? 1.2, 0.1, g); f.userData.dist = o.fd ?? 3.3; k.focus = f; }
}
export function suitcase(k: O, g: O, x: number, y: number, z: number, s: number, c: number, open = false) {
  const q = k.group(x, y, z, g); q.scale.setScalar(s); if (open) { [-1, 1].forEach((d) => { const h = k.group(0, 0.07, d * 0.02, q); k.box(0.92, 0.14, 0.62, c, 0, 0, d * 0.32, 0.05, h); k.box(0.82, 0.04, 0.52, tint(c, 0.6), 0, 0.07, d * 0.32, 0.02, h); }); return q; }
  k.box(0.72, 0.95, 0.36, c, 0, 0.55, 0, 0.09, q); [-0.2, 0, 0.2].forEach((d) => k.box(0.04, 0.8, 0.38, tint(c, 0.82), d, 0.55, 0, 0.01, q)); [-0.26, 0.26].forEach((d) => k.ball(0.05, INK, d, 0.05, 0.12, q)); [-0.12, 0.12].forEach((d) => rod(k, q, [d, 1.0, -0.05], [d, 1.25, -0.05], 0.014, CHROME, 0)); k.box(0.3, 0.05, 0.05, INK, 0, 1.26, -0.05, 0.02, q); return q;
}
/** Bola de ropa puesta: jerséis, abrigos y pantalones hasta que él es redondo. Va como `ride` (Cartoon.buildRide la llama). */
export function clothesBall(g: THREE.Object3D, toon: (c: number, e?: number) => THREE.Material, big: boolean, arms = true) {
  const M = (geo: THREE.BufferGeometry, c: number, x: number, y: number, z: number) => { const m = new THREE.Mesh(geo, toon(c)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; }, R = big ? 0.78 : 0.56, y0 = big ? 0.8 : 0.72;
  M(new THREE.SphereGeometry(R, 36, 24), 0x2a6ad6, 0, y0, 0).scale.set(1, 0.93, 0.92); const cs = [RED, 0xffc83a, 0x2a9a5a, 0xff7ab4, 0x7a4ac0, 0xf4f4f2]; const n = big ? 6 : 4; for (let i = 0; i < n; i++) { const h = -0.72 + (1.44 * (i + 0.5)) / n, r = R * Math.sqrt(1 - h * h), t = M(new THREE.TorusGeometry(r * 0.965, R * 0.13, 12, 44), cs[i], 0, y0 + h * R * 0.93, 0); t.rotation.x = PI / 2 + 0.06 * Math.sin(i * 2); t.scale.y = 0.93; }
  if (arms) [-1, 1].forEach((s) => { const a = M(new THREE.CapsuleGeometry(R * 0.2, R * 0.42, 6, 14), cs[(s + 3) % 6], s * R * 1.02, y0 + R * 0.3, 0.05); a.rotation.z = s * 1.0; const b = M(new THREE.SphereGeometry(R * 0.17, 16, 12), 0xf2d23a, s * R * 1.38, y0 + R * 0.02, 0.07); void b; const f = M(new THREE.SphereGeometry(R * 0.22, 16, 10), INK, s * R * 0.36, 0.09, 0.16); f.scale.set(1, 0.6, 1.5); });
  const sc = M(new THREE.TorusGeometry(R * 0.42, R * 0.13, 12, 30), RED, 0, y0 + R * 0.86, 0.02); sc.rotation.x = PI / 2; const e1 = M(new THREE.BoxGeometry(R * 0.22, R * 0.62, 0.05), RED, R * 0.3, y0 + R * 0.5, R * 0.95); e1.rotation.set(-0.35, 0, 0.12); [0.3, -0.05, -0.4].forEach((q, i) => { const b = M(new THREE.SphereGeometry(0.035, 10, 8), 0xf4f4f2, 0, y0 + q * R, R * Math.sqrt(Math.max(0, 1 - q * q)) * 0.98 + 0.05); void b; void i; });
}
/** DESCAPOTABLE PEQUEÑO, de perfil (25-12-2026, «She puts you in her car»: iban los dos de pie delante de un coche aparcado). La bola va embutida
 *  detrás, abombando la puerta, y el costado tapa lo de abajo; quien conduce va aparte, como pieza `actor` con `near: 1.12`. Se hunde al sentarse. */
export function openCar(g: THREE.Object3D, toon: (c: number, e?: number) => THREE.Material) {
  const q = new THREE.Group(); g.add(q); const M = (geo: THREE.BufferGeometry, c: number, x: number, y: number, z: number, e = 0, to: THREE.Object3D = q) => { const m = new THREE.Mesh(geo, toon(c, e)); m.position.set(x, y, z); m.castShadow = true; to.add(m); return m; };
  const C = 0x57c7c0, D = 0x2f8f8a, arch: [number, number, number][] = [[-0.82, 0.3, 0.39], [1.8, 0.3, 0.39]], side: Rnd[] = [[-1.36, 0.22, 0.08], [2.34, 0.22, 0.08], [2.4, 0.66, 0.22], [1.64, 0.87, 0.08], [1.5, 0.8, 0.05], [-0.86, 0.8, 0.05], [-0.98, 0.93, 0.1], [-1.38, 0.86, 0.2]];
  const pan = slab(softShape(side, arch), 0.1, 0.04); [-0.83, 0.83].forEach((z) => M(pan, C, 0, 0, z));
  M(slab(softShape([[1.5, 0.34, 0.04], [2.32, 0.34, 0.04], [2.37, 0.66, 0.2], [1.64, 0.86, 0.08], [1.5, 0.86, 0.02]]), 1.62, 0.04), C, 0, 0, 0); M(slab(softShape([[-1.34, 0.34, 0.04], [-0.9, 0.34, 0.04], [-0.9, 0.92, 0.04], [-1.36, 0.85, 0.18]]), 1.62, 0.04), C, 0, 0, 0); M(new THREE.BoxGeometry(2.5, 0.08, 1.6), INK, 0.3, 0.3, 0);
  const bulge = M(new THREE.SphereGeometry(1, 28, 18), C, 0, 0.54, 0.84); bulge.scale.set(0.62, 0.23, 0.16);   // la puerta, abombada
  [0.66, 1.46].forEach((x) => M(new THREE.BoxGeometry(0.018, 0.46, 0.012), D, x, 0.55, 0.885)); M(new THREE.BoxGeometry(0.17, 0.035, 0.04), CHROME, 0.82, 0.68, 0.9); M(new THREE.BoxGeometry(3.4, 0.05, 0.012), 0xf6efe0, 0.5, 0.31, 0.885);
  const ws = M(new THREE.BoxGeometry(0.05, 0.56, 1.5), 0xbfe6ff, 1.52, 1.1, 0); ws.rotation.z = 0.42; const wm = (ws.material as THREE.Material).clone(); wm.transparent = true; wm.opacity = 0.35; wm.depthWrite = false; ws.material = wm; ws.castShadow = false;
  [-0.76, 0.76].forEach((z) => { const b = M(new THREE.BoxGeometry(0.06, 0.6, 0.05), CHROME, 1.52, 1.1, z); b.rotation.z = 0.42; }); const tb = M(new THREE.BoxGeometry(0.06, 0.06, 1.56), CHROME, 1.4, 1.36, 0); tb.rotation.z = 0.42;
  const sw = M(new THREE.TorusGeometry(0.17, 0.028, 10, 26), INK, 1.44, 1.0, 0.1); sw.rotation.set(0, PI / 2, 0); sw.rotation.x = 0; M(new THREE.SphereGeometry(0.11, 18, 14), 0xfff3b8, 2.33, 0.62, 0.66, 0.5); M(new THREE.BoxGeometry(0.06, 0.15, 0.14), 0xff4a3a, -1.38, 0.7, 0.72, 0.3); [-1.4, 2.42].forEach((x) => M(new THREE.BoxGeometry(0.1, 0.1, 1.7), CHROME, x, 0.32, 0));
  arch.forEach(([x]) => [-0.8, 0.8].forEach((z) => { const t = M(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 30), INK, x, 0.32, z, 0, g); t.rotation.x = PI / 2; const h = M(new THREE.CylinderGeometry(0.17, 0.17, 0.215, 24), 0xf6efe0, x, 0.32, z, 0, g); h.rotation.x = PI / 2; }));
  (g.userData as { spray?: () => void }).spray = () => { const b = Math.max(0, BEAT.bt), k = Math.exp(-b * 3.6) * Math.cos(b * 15); q.position.y = -0.07 * k + 0.006 * Math.sin(b * 41); q.scale.y = 1 - 0.05 * k; };   // se hunde y rebota al meterlo; luego, el motor en marcha
}
/** Arco detector de metales; `stuck` = lo lleva puesto (va con `near: 0`). */
export function metalGate(A: O, k: O, g: O, o: O) {
  const y = o.stuck ? 0.12 : 0, q = k.group(0, y, 0, g); q.rotation.z = o.stuck ? 0.08 : 0; [-0.78, 0.78].forEach((x) => { k.box(0.2, 2.1, 0.55, 0xd8dce4, x, 1.05, 0, 0.04, q); k.box(0.04, 1.8, 0.4, 0x3a424e, x * 0.86, 1.05, 0, 0.01, q); }); k.box(1.8, 0.34, 0.58, 0xd8dce4, 0, 2.2, 0, 0.05, q); const l = lit(A, k.box(0.62, 0.14, 0.03, 0xff3b30, 0, 2.2, 0.3, 0.02, q), 0xff3b30, 1); tag(A, k, q, ["BEEP"], 0.52, 0.13, "#ff3b30", "#ffffff", 0, 2.2, 0.32, true); k.ups.push((t: number) => { l.scale.set(1 + 0.12 * Math.sin(t * 20), 1, 1); if (o.stuck) q.rotation.z = 0.08 + 0.05 * Math.sin(t * 5); });
}
/** Lateral del avión con su puerta (pequeña) y la escalerilla. */
export function planeDoor(k: O, g: O) {
  const b = k.cyl(1.9, 1.9, 9, 0xf6f8fb, 0, 2.3, -1.3, g, 40); b.rotation.z = PI / 2; const s = k.box(9, 0.22, 0.06, 0x2a6ad6, 0, 1.62, 0.48, 0.01, g); s.rotation.x = 0.35; [-3.2, -2.4, 1.5, 2.3, 3.1].forEach((x) => { const w = k.box(0.36, 0.5, 0.05, 0x3a5a7a, x, 2.55, 0.58, 0.14, g); w.rotation.x = -0.12; }); k.box(1.02, 1.75, 0.12, 0x2a3440, -0.45, 2.15, 0.56, 0.12, g); ring(k, g, 0.05, 0.02, CHROME, 0.02, 2.1, 0.64); [0, 1, 2, 3].forEach((i) => k.box(1.25, 0.12, 0.34, i % 2 ? 0xb8bec8 : 0xd2d7de, -0.45, 0.24 + i * 0.27, 1.75 - i * 0.3, 0.02, g)); [-1.1, 0.2].forEach((x) => { rod(k, g, [x, 1.0, 1.85], [x, 2.05, 0.75], 0.03, GOLD); rod(k, g, [x, 0.0, 1.85], [x, 1.0, 1.85], 0.03, GOLD); });
}
/** Bodega del avión: costillas, red y maletas apiladas a los lados. */
export function cargoHold(k: O, g: O) {
  for (let i = 0; i < 4; i++) { const r = k.mesh(new THREE.TorusGeometry(2.55, 0.09, 8, 40, PI), 0x9aa4b2, 0, 0.0, -2.6 + i * 0.75, 0.02, g); void r; } const C = [0xe0842a, 0x2a6ad6, 0xd6262e, 0x2a9a5a, 0x7a4ac0, 0xffc83a]; [[-1.75, -1.3], [-1.3, -2.0], [1.75, -1.4], [1.35, -2.1], [-1.9, -0.6]].forEach(([x, z], i) => suitcase(k, g, x, 0, z, 0.95, C[i])); [[-1.6, -1.55, 1.05], [1.6, -1.7, 1.05]].forEach(([x, z, y], i) => { const s = suitcase(k, g, x, y, z, 0.7, C[i + 3]); s.rotation.z = i ? 0.2 : -0.15; });
}

// ------------------------------------------------------------------------------------------------ el autoservicio sin coche
/** Papelera de la que sale quien atiende (lo pone el kit con `actor`): el pedido se hace aquí. */
export function orderCan(A: O, k: O, g: O, o: O) {
  turn(k, g, [[0, 0], [0.42, 0], [0.5, 0.92], [0.54, 0.94], [0.54, 1.0], [0.44, 1.0], [0.44, 0.9], [0, 0.88]], 0x3a7a4a, 0, 0, 0, 30); [0.28, 0.6].forEach((y) => ring(k, g, 0.45 + y * 0.075, 0.022, 0x2a5a36, 0, y, 0, 0).rotation.x = PI / 2); const ly = o.ly ?? 0.52, lz = 0.42 + 0.087 * ly + 0.022; k.box(0.56, 0.28, 0.03, 0xffffff, 0, ly, lz, 0.02, g); tag(A, k, g, [o.text ?? "TRASH"], 0.5, 0.2, "#ffffff", o.text ? "#8a2a1a" : "#2a5a36", 0, ly, lz + 0.02); if (o.lid !== false) { const l = k.group(-0.62, 0.95, -0.12, g); l.rotation.z = 0.9; k.cyl(0.52, 0.56, 0.08, 0x2f6a3e, 0, 0, 0, l, 28); k.ball(0.07, 0x2a5a36, 0, 0.07, 0, l); } focus(k, g, o, 1.15, 3.6);
}
/** Casa con la ventana de la cocina abierta hacia él: repisa, cortinas y luz dentro; quien atiende lo pone el kit detrás. */
export function homeWindow(A: O, k: O, g: O, o: O) {
  const c = 0xf2d8a0, W = 4.4, H = 3.1; const wx = 0.0, wy = 1.62, w = 1.5, h = 1.25; k.box((W - w) / 2, H, 0.3, c, -(W + w) / 4 + wx, H / 2, 0, 0.02, g); k.box((W - w) / 2, H, 0.3, c, (W + w) / 4 + wx, H / 2, 0, 0.02, g); k.box(w, wy - h / 2, 0.3, c, wx, (wy - h / 2) / 2, 0, 0.02, g); k.box(w, H - wy - h / 2, 0.3, c, wx, (H + wy + h / 2) / 2, 0, 0.02, g); for (let i = 0; i < 7; i++) [-1, 1].forEach((s) => k.box((W - w) / 2, 0.02, 0.02, tint(c, 0.84), s * (W + w) / 4, 0.3 + i * 0.42, 0.155, 0.002, g));
  lit(A, k.box(w + 0.6, h + 0.6, 0.05, 0xffe2a0, wx, wy, -1.5, 0.01, g), 0xffe2a0, 0.4); [-1, 1].forEach((s) => { k.box(0.1, h + 0.2, 0.08, 0xffffff, wx + s * (w / 2 + 0.03), wy, 0.17, 0.01, g); const q = cut(k, g, [[0, 0], [s * 0.34, 0], [s * 0.12, -0.62], [0, -0.7]], 0.04, 0xd6453a, wx - s * (w / 2 - 0.02), wy + h / 2, 0.1); void q; }); [-1, 1].forEach((s) => k.box(w + 0.3, 0.1, s < 0 ? 0.42 : 0.1, 0xffffff, wx, wy + s * (h / 2 + 0.03), s < 0 ? 0.24 : 0.17, 0.02, g)); const r = k.box(W + 0.5, 0.12, 1.5, 0x8a3a2a, 0, H + 0.22, 0.2, 0.02, g); r.rotation.x = 0.4; if (o.sign) { const sg = k.group(0, 0.56, 0.24, g); k.box(2.1, 0.44, 0.08, RED, 0, 0, 0, 0.04, sg); tag(A, k, sg, [o.sign], 1.95, 0.36, "#d6262e", "#ffffff", 0, 0, 0.05); if (o.signT !== undefined) k.ups.push(() => { const u = (BEAT.bt - o.signT) * 3.2; sg.visible = u > 0; sg.scale.setScalar(Math.max(0.01, 1 - Math.exp(-u * 2.6) * Math.cos(u * 4.2))); sg.rotation.z = 0.16 * Math.exp(-Math.max(0, u) * 1.6) * Math.cos(u * 6); }); }
}
