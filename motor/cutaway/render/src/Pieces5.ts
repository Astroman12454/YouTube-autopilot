/** PIEZAS DEL REPASO PLANO A PLANO DE LOS 12 VÍDEOS DEL 25-12-2026 (Luis, 24-12 23:53: «sigue mejorando los vídeos hasta que queden lo más perfectos
 *  posibles»). Lo que la voz contaba y no se veía: «nine screws left» con un solo tornillo, «the sun comes up» sin sol, «you rebuild the whole
 *  house» delante de una casa ya hecha, «you unwrapped» sin papel roto… Mismas reglas que Pieces4.ts: de frente es +z, medidas reales y todo
 *  lo que se mueve es función pura del tiempo o del beat (`BEAT.bt`). */
import * as THREE from "three";
import { slab, softShape } from "./Cars";
import { puff, puffScale } from "./FxShapes";
import { BEAT } from "./Beat";
import { HAMMER_HIT, HAMMER_HZ } from "./Gestures";
import { bow } from "./Pieces3";
import { bigScrew, rubbleHouse } from "./Pieces4";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
type P3 = [number, number, number];
type Rnd = [number, number, number?];
const INK = 0x1d1d22, WOOD = 0x9a6a3c, CREAM = 0xfff6e4, RED = 0xd6262e, GOLD = 0xffc83a, PI = Math.PI;
const rnd = (n: number) => { const x = Math.sin(n * 91.3458 + 47.17) * 47453.5453; return x - Math.floor(x); };
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x: number) => { const u = cl(x); return u * u * (3 - 2 * u); };
/** Entra de golpe pasándose un poco (0→1). */
const pop = (x: number) => { const u = Math.max(0, x); return u >= 1.6 ? 1 : 1 - Math.exp(-u * 4.2) * Math.cos(u * 5.2); };
const cut = (k: O, g: O, pts: Rnd[], depth: number, c: number, x = 0, y = 0, z = 0, bevel = 0.02, line = 0.02) => k.mesh(slab(softShape(pts), depth, Math.min(bevel, depth * 0.45)), c, x, y, z, line, g) as THREE.Mesh;
const see = (m: O, op: number) => { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = op; m.material.depthWrite = false; m.castShadow = false; return m; };
const flat = (c: number, op = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: op < 1, opacity: op, depthWrite: op >= 1, toneMapped: false, fog: false });
/** Construye piezas del kit (que se cuelgan de la escena) dentro de un grupo propio. */
export const inside = (k: O, g: O, make: () => void) => { const real = k.s, s = k.group(0, 0, 0, g); k.s = s; try { make(); } finally { k.s = real; } s.traverse((q: O) => { if (q.userData.kind === "house") q.userData.kind = "building"; }); return s; };   // mientras se levanta o se cae no mide lo que una casa
/** Nubes de polvo que salen de un golpe en `t0`. */
const dust = (k: O, g: O, n: number, t0: () => number[], w: number, h: number, z: number, r = 0.5) => { const P = [...Array(n)].map((_, i) => { const m = puff(g, i, r, [0xf2e4ca, 0xe6d3b0, 0xfbf1de][i % 3], 0.35); return m; });
  k.ups.push(() => { const ts = t0(), last = ts.filter((t) => BEAT.bt >= t).pop(), b = last === undefined ? 9 : (BEAT.bt - last) / 0.85; P.forEach((m, i) => { const a = (i / n) * PI * 2, u = b * (0.8 + 0.5 * rnd(i + 2)); m.visible = u > 0 && u < 1; m.position.set(Math.cos(a) * w * (0.5 + 0.7 * cl(u)), 0.2 + h * cl(u) * (0.3 + 0.7 * rnd(i)), z + Math.sin(a) * 0.7); m.rotation.z = 0.3 * (rnd(i) - 0.5) + 0.4 * u; m.scale.setScalar(Math.max(0.01, 1.25 * puffScale(u) * (0.7 + 0.5 * rnd(i + 5)))); }); }); };

// ------------------------------------------------------------------------------------------------ el tornillo que sobra
/** `n` tornillos gigantes que van cayendo uno a uno: hasta tres, en fila; más, en pirámide (4-3-2…), que es como se cuentan de un vistazo
 *  (en filas, los de atrás quedaban tapados y donde decía «nine» se veían cuatro). */
export function screwRow(k: O, g: O, o: O) {
  const n = o.n ?? 9, s0 = o.s ?? (n <= 3 ? 1.75 : 1.12), dx = o.dx ?? (n <= 3 ? 0.62 : 0.36), hh = 0.47 * s0; const slots: [number, number, number][] = [];
  if (n <= 3) for (let i = 0; i < n; i++) slots.push([(i - (n - 1) / 2) * dx, 0, 0]); else { let left = n, w = 1; while ((w * (w + 1)) / 2 < n) w++; for (let r = 0; left > 0; r++) { const c = Math.min(left, w - r); for (let i = 0; i < c; i++) slots.push([(i - (c - 1) / 2) * dx, r * hh, -0.02 * r]); left -= c; } }
  slots.forEach(([x, y, z], i) => { const q = k.group(x, y, z, g), b = bigScrew(k, q, 0, 0.3 * s0, 0, s0); b.rotation.z = (n <= 3 ? 0.24 : 0.07) * (rnd(i + 3) - 0.5); b.rotation.y = rnd(i) * 2; const t0 = (o.t0 ?? 0.1) + 0.075 * i;
    k.ups.push((t: number) => { const u = cl((BEAT.bt - t0) / 0.2), f = o.still ? 1 : u * u; q.visible = o.still || BEAT.bt >= t0; q.position.x = x + (n > 3 ? 0.012 * (y / hh) * Math.sin(t * 5.1) : 0); q.position.y = y + 1.9 * (1 - f) + (f >= 1 && !o.still ? 0.09 * Math.abs(Math.sin((BEAT.bt - t0 - 0.2) * 16)) * Math.exp(-(BEAT.bt - t0 - 0.2) * 7) : 0); }); });
}
/** El sol que sale por detrás de las colinas, con sus rayos. */
export function sunrise(k: O, g: O, o: O) {
  const r = o.r ?? 15, q = k.group(0, 0, 0, g); [[1.95, 0xffe9a0, 0.28], [1.42, 0xffdf78, 0.45]].forEach(([s, c, op], i) => { const h = new THREE.Mesh(new THREE.CircleGeometry(r * s, 40), flat(c, op)); h.position.z = -1 - i * 0.3; h.userData.air = true; q.add(h); });
  const R = k.group(0, 0, -0.5, q); for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2, sh = new THREE.Shape(); sh.moveTo(-r * 0.09, r * 1.12); sh.lineTo(r * 0.09, r * 1.12); sh.lineTo(0, r * (i % 2 ? 1.62 : 1.9)); const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), flat(0xffb52a)); m.rotation.z = a; m.userData.air = true; R.add(m); }
  const d = new THREE.Mesh(new THREE.CircleGeometry(r, 48), flat(0xffc21f)); d.userData.air = true; q.add(d); const e = new THREE.Mesh(new THREE.CircleGeometry(r * 0.8, 44), flat(0xffd84a)); e.position.set(-r * 0.06, r * 0.07, 0.4); e.userData.air = true; q.add(e);
  k.ups.push((t: number) => { const u = o.up ? 1 : sm((BEAT.bt + 0.1) / 1.25); q.position.y = (o.y0 ?? -8) + ((o.y ?? 26) - (o.y0 ?? -8)) * u; R.rotation.z = t * 0.25; });
}
/** La casa aguanta, cruje… y se cae entera (`at` = cuándo). `make` cuelga la casa entera del kit. */
export function houseFall(k: O, g: O, o: O, make: () => void) {
  const at = o.at ?? 0.75, h = inside(k, g, make), pile = k.group(0, 0, o.pz ?? 1.6, g); h.position.z = o.hz ?? -1.6; rubbleHouse(k, pile, { ...o, dust: false });
  const L = [...Array(12)].map((_, i) => { const b = k.box(1.0 + 0.5 * rnd(i), 0.1, 0.26, [0xf2e2c4, 0xe4cfa6, 0x8a3a2a][i % 3], 0, 0, 0, 0.01, g); b.userData.air = true; return b; });
  k.ups.push((t: number) => { const b = BEAT.bt, w = cl((b - 0.15) / (at - 0.15)), u = cl((b - at) / 0.3); h.visible = u < 1; h.rotation.z = 0.022 * w * Math.sin(t * 46) + 0.1 * u; h.position.x = 0.05 * w * Math.sin(t * 57); h.scale.set(1 + 0.12 * u, Math.max(0.03, 1 - u * u), 1); pile.visible = b >= at + 0.12; pile.scale.setScalar(0.75 + 0.25 * pop((b - at - 0.12) / 0.28));
    L.forEach((m, i) => { const v = (b - at) / 0.75, a = (i / 12) * PI * 2 + 0.3; m.visible = v > 0 && v < 1; m.position.set(Math.cos(a) * (0.8 + 3.2 * v), 0.8 + 1.6 * rnd(i) + 4.2 * v - 6.2 * v * v, 0.6 + Math.sin(a) * 1.0 * v); m.rotation.set(v * 9 * rnd(i + 2), v * 7, v * 8 * (rnd(i) - 0.3)); }); });
  dust(k, g, 16, () => [at, at + 0.16], 2.6, 1.9, (o.pz ?? 1.6) + 0.5, 0.75);
}
/** Los golpes de martillo que suben la casa: uno por tercio (Gestures.hammer los da en los mismos instantes). */
export const BUILD_HITS = [0, 1, 2].map((n) => (n + HAMMER_HIT) / HAMMER_HZ);
/** La casa se levanta a martillazos: tres golpes, tres tirones, y las tablas vuelan del suelo a su sitio. */
export function houseBuild(k: O, g: O, o: O, make: () => void) {
  const h = inside(k, g, make), W = o.w ?? 3.4, H = o.h ?? 3.6; const L = [...Array(18)].map((_, i) => { const b = k.box(1.2 + 0.7 * rnd(i), 0.13, 0.32, [0xf2e2c4, 0xe4cfa6, 0xc0342a, 0xffffff][i % 4], 0, 0, 0, 0.01, g); b.userData.air = true; return b; });
  k.ups.push(() => { const b = BEAT.bt, n = BUILD_HITS.filter((t) => b >= t), i = n.length, last = i ? n[i - 1] : 0, f = i === 0 ? 0 : (i - 1 + pop((b - last) / 0.26)) / 3; h.visible = i > 0; h.scale.set(1 + (i ? 0.05 * Math.exp(-(b - last) * 9) : 0), Math.max(0.03, f), 1);
    L.forEach((m, j) => { const t0 = BUILD_HITS[j % 3] - 0.34, v = (b - t0) / 0.36, a = rnd(j) * PI * 2, x0 = Math.cos(a) * (W + 1.5), z0 = 1.6 + Math.sin(a) * 1.4, y1 = H * ((j % 3) + 0.5) / 3; m.visible = v > -0.6 && v < 1; const w = sm(v); m.position.set(x0 * (1 - w) + (rnd(j + 4) - 0.5) * W * w, 0.1 + (y1 - 0.1) * w + 1.6 * Math.sin(PI * cl(v)), z0 * (1 - w) + 0.4 * w); m.rotation.set(0.1 + 7 * w * rnd(j), rnd(j) * 3 * (1 - w), 6 * w * (1 - w)); }); });
  dust(k, g, 14, () => BUILD_HITS, W * 0.72, 1.3, 1.4, 0.62);
}

// ------------------------------------------------------------------------------------------------ el regalo que ya conocías
/** Regalo recién abierto: caja con papel de seda, tapa a un lado y papel roto por el suelo. */
export function openGift(k: O, g: O, o: O) {
  const c = o.c ?? RED, d = 0xb51d26; k.box(0.62, 0.42, 0.5, c, 0, 0.21, 0, 0.02, g); k.box(0.54, 0.02, 0.42, 0x7a141a, 0, 0.425, 0, 0.004, g); k.box(0.1, 0.424, 0.51, GOLD, 0, 0.21, 0, 0.006, g);
  [[-0.17, 0.05, 0.3], [0.02, -0.04, -0.15], [0.18, 0.06, -0.4], [-0.03, 0.12, 0.6]].forEach(([x, z, a], i) => { const m = cut(k, g, [[-0.14, 0], [0.13, 0], [0.17, 0.2], [0.03, 0.13], [-0.03, 0.27], [-0.1, 0.12], [-0.19, 0.19]], 0.02, 0xffffff, x, 0.4, z, 0.004, 0.01); m.rotation.y = a; m.rotation.z = 0.1 * (i - 1.5); });
  const l = k.group(0.62, 0.16, 0.12, g); l.rotation.set(0.1, -0.5, -0.95); k.box(0.68, 0.12, 0.56, d, 0, 0, 0, 0.02, l); k.box(0.11, 0.125, 0.57, GOLD, 0, 0, 0, 0.006, l); bow(k, l, 0, 0.07, 0, 0.42, GOLD);
  [[-0.7, 0.35, 0.5, 0.4], [0.35, 0.62, -0.7, 0.34], [-0.25, 0.75, 1.9, 0.3], [1.05, 0.5, 0.2, 0.36], [-1.05, -0.1, 2.6, 0.28]].forEach(([x, z, a, s], i) => { const m = cut(k, g, [[-1, -0.5], [-0.3, -0.72], [0.1, -0.42], [0.9, -0.6], [0.7, 0.1], [1.05, 0.5], [0.2, 0.42], [-0.2, 0.75], [-0.55, 0.3], [-1.1, 0.35]].map(([p, q]) => [p * s * 0.5, q * s * 0.5]) as Rnd[], 0.02, i % 2 ? c : 0x2a8a5a, x, 0.03, z, 0.004, 0.01); m.rotation.set(-PI / 2 + 0.12 * (rnd(i) - 0.5), 0, a); });
}
/** Mesa de envolver: rollo de papel, tijeras, celo y la caja, que se envuelve sola en cuanto le echa las manos (`at`). */
export function wrapTable(k: O, g: O, o: O) {
  const at = o.at ?? 0.6, y = 0.8; k.box(1.35, 0.06, 0.72, WOOD, 0, y - 0.03, 0, 0.02, g); [[-0.6, -0.28], [0.6, -0.28], [-0.6, 0.28], [0.6, 0.28]].forEach(([x, z]) => k.box(0.07, y - 0.06, 0.07, 0x7a4e2c, x, (y - 0.06) / 2, z, 0.01, g));
  k.box(0.92, 0.012, 0.5, 0x2a8a5a, 0.02, y + 0.006, 0.02, 0.004, g); const r = k.cyl(0.055, 0.055, 0.62, 0x2a8a5a, 0.55, y + 0.06, 0.0, g, 18); r.rotation.x = PI / 2; const r2 = k.cyl(0.02, 0.02, 0.66, CREAM, 0.55, y + 0.06, 0.0, g, 12); r2.rotation.x = PI / 2;
  const tp = k.mesh(new THREE.TorusGeometry(0.06, 0.026, 10, 24), 0xbfe6fa, -0.52, y + 0.03, 0.2, 0.006, g); tp.rotation.x = PI / 2; [-1, 1].forEach((s) => { const b = k.box(0.024, 0.01, 0.2, 0xb8bec8, 0.3, y + 0.022, 0.27, 0.003, g); b.rotation.y = 1.2 + s * 0.16; const h = k.mesh(new THREE.TorusGeometry(0.035, 0.01, 8, 16), RED, 0.42 + s * 0.02, y + 0.022, 0.29 + s * 0.045, 0.004, g); h.rotation.x = PI / 2; });
  const b0 = k.group(-0.06, y, -0.02, g); k.box(0.5, 0.36, 0.38, 0xc89a5e, 0, 0.18, 0, 0.012, b0); const b1 = k.group(-0.06, y, -0.02, g); k.box(0.52, 0.38, 0.4, RED, 0, 0.19, 0, 0.018, b1); k.box(0.09, 0.385, 0.41, GOLD, 0, 0.19, 0, 0.006, b1); k.box(0.53, 0.385, 0.09, GOLD, 0, 0.19, 0, 0.006, b1); [[-0.15, 0.1], [0.16, 0.27], [-0.14, 0.29], [0.15, 0.09]].forEach(([x, yy]) => k.ball(0.022, 0xffffff, x, yy, 0.2, b1).scale.set(1, 1, 0.4));
  const lz = k.group(0, 0.38, 0, b1); bow(k, lz, 0, 0, 0.03, 0.5, GOLD); const S = [...Array(7)].map((_, i) => { const m = cut(k, g, [[-0.09, -0.06], [0.07, -0.09], [0.1, 0.05], [-0.02, 0.1]], 0.012, i % 2 ? RED : 0x2a8a5a, 0, 0, 0, 0.003, 0.006); m.userData.air = true; return m; });
  k.ups.push(() => { const b = BEAT.bt, u = pop((b - at) / 0.22); b0.visible = b < at; b0.rotation.y = 0.12 * Math.sin(b * 21) * (b < at ? 1 : 0); b1.visible = b >= at; b1.scale.set(0.8 + 0.2 * u, 0.6 + 0.4 * u, 0.8 + 0.2 * u); lz.scale.setScalar(Math.max(0.01, pop((b - at - 0.2) / 0.22)));
    S.forEach((m, i) => { const v = ((b * 1.9 + i / 7) % 1), a = i * 2.1; m.visible = b < at + 0.35; m.position.set(-0.06 + Math.cos(a) * 0.65 * v, y + 0.2 + 1.5 * v * (1 - v) + 0.1, Math.sin(a) * 0.4 * v + 0.1); m.rotation.set(v * 8, v * 5, a); }); });
}

// ------------------------------------------------------------------------------------------------ la cita
/** Mesa alta para dos: mantel hasta media altura, vela, dos platos y (si se pide) el taco en llamas o el vaso de agua. */
export function dateTable(k: O, g: O, o: O) {
  const y = 0.98, r = o.r ?? 0.36; k.cyl(0.04, 0.05, y, 0x3a2a24, 0, y / 2, 0, g, 14); k.cyl(0.24, 0.27, 0.05, 0x3a2a24, 0, 0.025, 0, g, 24); k.cyl(r, r, 0.045, 0xffffff, 0, y - 0.02, 0, g, 34);
  const pts: THREE.Vector2[] = [new THREE.Vector2(r + 0.005, 0), new THREE.Vector2(r + 0.02, -0.12), new THREE.Vector2(r + 0.07, -0.34)]; const cl2 = k.mesh(new THREE.LatheGeometry(pts, 40), 0xffffff, 0, y, 0, 0.012, g) as THREE.Mesh; (cl2.material as THREE.Material) = (cl2.material as THREE.Material).clone(); (cl2.material as THREE.Material).side = THREE.DoubleSide;
  const p = cl2.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), h = -p.getY(i) / 0.34, w = 1 + 0.09 * h * Math.sin(a * 9); p.setX(i, p.getX(i) * w); p.setZ(i, p.getZ(i) * w); } cl2.geometry.computeVertexNormals();
  const vase = k.group(0.0, y, -0.12, g); k.cyl(0.03, 0.04, 0.12, 0xd6262e, 0, 0.06, 0, vase, 14); k.cyl(0.018, 0.018, 0.14, CREAM, 0, 0.17, 0, vase, 12); const f = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.022, 0.022], [0.026, 0.045], [0.012, 0.085], [0, 0.115]].map(([q, h]) => new THREE.Vector2(Math.max(0.0005, q), h)), 14), flat(0xffb52e)); f.position.y = 0.245; vase.add(f); k.ups.push((t: number) => { f.scale.set(1 + 0.1 * Math.sin(t * 13), 1 + 0.16 * Math.sin(t * 17 + 1), 1); });
  const plate = (x: number) => { const q = k.group(x, y + 0.008, 0.1, g); k.mesh(new THREE.LatheGeometry([[0, 0], [0.08, 0], [0.125, 0.018], [0.125, 0.026], [0.075, 0.01], [0, 0.01]].map(([a, b]) => new THREE.Vector2(Math.max(0.0005, a), b)), 28), 0xf4f7fb, 0, 0, 0, 0.006, q); return q; }; if (o.plates !== false) { plate(-0.18); plate(0.18); }
  if (o.water) { const w = k.group(0.2, y, -0.06, g); see(k.cyl(0.042, 0.034, 0.15, 0xbfe6fa, 0, 0.075, 0, w, 18), 0.6); k.cyl(0.036, 0.032, 0.1, 0x7fc4ea, 0, 0.056, 0, w, 16); }
}

// ------------------------------------------------------------------------------------------------ la fiesta de las pegatinas
/** «HELLO my name is…» pegado en el pecho de alguien, grande para que se lea en el móvil. */
export function chestTag(A: O, k: O, g: O, o: O) {
  const q = k.group(o.tx ?? 0.02, o.ty ?? 0.87, o.tz ?? 0.33, g); q.rotation.set(-0.08, 0, 0.05); q.scale.setScalar(o.ts ?? 1); k.box(0.5, 0.33, 0.02, RED, 0, 0, 0, 0.035, q); k.box(0.46, 0.19, 0.008, 0xffffff, 0, -0.045, 0.012, 0.01, q);
  const l = (text: string, w: number, h: number, bg: string, fg: string, y: number) => { const m = A.label(k, [text], w, h, bg, fg, 0, 0, 0, 0) as THREE.Mesh; if (!m) return; m.removeFromParent(); m.position.set(0, y, 0.02); q.add(m); };
  l("HELLO", 0.3, 0.08, "#d6262e", "#ffffff", 0.105); l(String(o.name ?? "TONY"), 0.42, 0.16, "#ffffff", "#1d1d22", -0.045);
}

// ------------------------------------------------------------------------------------------------ la cafetería con vistas
/** Ventanal con el mar: cielo, sol, olas que brillan, un velero que pasa y una palmera. */
export function oceanWindow(k: O, g: O, o: O) {
  const w = o.w ?? 3.0, h = o.h ?? 1.9, y = o.y ?? 1.75, q = k.group(0, y, 0, g), pl = (ww: number, hh: number, c: number, x: number, yy: number, z: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(ww, hh), flat(c)); m.position.set(x, yy, z); m.userData.air = true; q.add(m); return m; };
  pl(w, h, 0x8fdcff, 0, 0, 0); pl(w, h * 0.16, 0xc9f1ff, 0, -h * 0.02, 0.004); pl(w, h * 0.4, 0x1f86d8, 0, -h * 0.3, 0.008); pl(w, h * 0.1, 0xf6dfa6, 0, -h * 0.45, 0.012);
  const sun = new THREE.Mesh(new THREE.CircleGeometry(h * 0.13, 30), flat(0xffe066)); sun.position.set(w * 0.3, h * 0.29, 0.006); q.add(sun); [[-0.28, 0.3, 0.2], [0.02, 0.22, 0.15]].forEach(([x, yy, r]) => [-1, 0, 1].forEach((i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(h * r * (i ? 0.32 : 0.48), 20), flat(0xffffff)); m.position.set(w * x + i * h * r * 0.5, h * yy - (i ? h * 0.012 : 0), 0.007); q.add(m); }));
  const G = [...Array(9)].map((_, i) => { const m = pl(w * (0.05 + 0.05 * rnd(i)), h * 0.012, 0x9fe0ff, 0, 0, 0.011); m.userData.i = i; return m; }); const bt = k.group(0, -h * 0.1, 0.014, q);
  const tri = (pts: [number, number][], c: number, z: number) => { const s = new THREE.Shape(); pts.forEach(([x, yy], i) => (i ? s.lineTo(x * h, yy * h) : s.moveTo(x * h, yy * h))); const m = new THREE.Mesh(new THREE.ShapeGeometry(s), flat(c)); m.position.z = z; bt.add(m); }; tri([[-0.13, 0], [0.13, 0], [0.09, -0.05], [-0.09, -0.05]], 0xd6262e, 0.001); tri([[0.005, 0.01], [0.005, 0.27], [0.11, 0.01]], 0xffffff, 0.001); tri([[-0.01, 0.01], [-0.01, 0.22], [-0.09, 0.01]], 0xf2f2f2, 0.001);
  k.box(w + 0.18, 0.1, 0.1, CREAM, 0, h / 2 + 0.05, 0.03, 0.02, q); k.box(w + 0.3, 0.12, 0.2, CREAM, 0, -h / 2 - 0.05, 0.06, 0.02, q); [-1, 1].forEach((s) => k.box(0.1, h + 0.1, 0.1, CREAM, s * (w / 2 + 0.04), 0, 0.03, 0.02, q)); [-w / 6, w / 6].forEach((x) => k.box(0.045, h, 0.05, CREAM, x, 0, 0.03, 0.008, q));
  k.ups.push((t: number) => { G.forEach((m, i) => { m.position.set(((rnd(i + 3) - 0.5) * 0.9 + 0.02 * Math.sin(t * 1.3 + i)) * w, -h * (0.14 + 0.24 * rnd(i + 7)), 0.011); m.scale.x = 0.7 + 0.5 * Math.sin(t * 2.4 + i * 1.9); }); bt.position.x = -w * 0.22 + ((t * 0.09) % 1) * w * 0.4; bt.rotation.z = 0.05 * Math.sin(t * 1.8); });
}
/** Cartel de inmobiliaria con el precio en grande. */
export function saleSign(A: O, k: O, g: O, o: O) {
  k.box(0.1, 1.95, 0.1, 0xffffff, 0, 0.97, -0.05, 0.015, g); k.box(1.36, 0.96, 0.06, 0xffffff, 0, 1.3, 0.02, 0.03, g); k.box(1.28, 0.4, 0.02, RED, 0, 1.53, 0.055, 0.02, g); const l = (text: string, w: number, h: number, bg: string, fg: string, y: number) => { const m = A.label(k, [text], w, h, bg, fg, 0, 0, 0, 0) as THREE.Mesh; if (!m) return; m.removeFromParent(); m.position.set(0, y, 0.075); g.add(m); };
  l(o.head ?? "FOR SALE", 1.16, 0.32, "#d6262e", "#ffffff", 1.53); l(o.text ?? "$9,000,000", 1.2, 0.36, "#ffffff", "#1d6a3a", 1.09);
}

// ------------------------------------------------------------------------------------------------ buzón y pantalla partida
/** Buzón americano de verdad: caja con el techo redondo, banderita y puerta; con `open`, la puerta caída y las cartas asomando. De frente (la puerta) es +z. */
export function mailbox(k: O, g: O, o: O) {
  const c = o.c as number, s = o.s ?? 1, q = k.group(0, 0, 0, g); q.scale.setScalar(s); k.box(0.11, 1.0, 0.11, 0x8a5a30, 0, 0.5, 0, 0.015, q); k.box(0.34, 0.05, 0.44, 0x6a4020, 0, 0.98, 0, 0.012, q);
  const arch = (w: number, h: number): Rnd[] => { const P: Rnd[] = [[-w / 2, 0, 0.02], [w / 2, 0, 0.02]]; for (let i = 0; i <= 8; i++) { const a = (i / 8) * PI; P.push([Math.cos(a) * (w / 2), h - w / 2 + Math.sin(a) * (w / 2), 0.001]); } return P; };
  cut(k, q, arch(0.36, 0.42), 0.62, c, 0, 1.0, 0); const dark = new THREE.Color(c).multiplyScalar(0.72).getHex(), front = k.group(0, 1.0, 0.33, q);
  if (o.open) { cut(k, q, arch(0.31, 0.37), 0.03, 0x2a2420, 0, 1.025, 0.315); front.rotation.x = 1.9; [[-0.05, 0xffffff, 0.12], [0.03, 0xffe9a0, 0.02], [0.08, 0xf4f4f2, -0.09]].forEach(([x, w, r], i) => { const l = k.box(0.24, 0.16, 0.015, w, x, 1.13 + 0.05 * i, 0.36 + 0.03 * i, 0.004, q); l.rotation.set(-0.35, 0, r); k.box(0.05, 0.05, 0.004, RED, x + 0.075, 1.17 + 0.05 * i, 0.374 + 0.03 * i, 0.001, q); }); }
  cut(k, front, arch(0.38, 0.44), 0.035, dark, 0, 0, 0); k.box(0.07, 0.035, 0.03, 0xffc83a, 0, 0.3, 0.03, 0.008, front);
  const fl = k.group(0.2, 1.14, 0.06, q); fl.rotation.x = o.open ? 0 : -1.2; k.box(0.025, 0.3, 0.035, 0xffc83a, 0, 0.13, 0, 0.004, fl); k.box(0.028, 0.12, 0.17, 0xffc83a, 0, 0.25, 0.07, 0.006, fl);
}
/** DOS SITIOS EN UN PLANO (llamada de teléfono, «mientras tanto»): de x = 0 a la derecha, la pared y el suelo son los de otro sitio, y entre los dos una tira
 *  blanca del techo al suelo, como el hueco entre dos viñetas. Sin él, dos que hablan por teléfono parecían estar en la misma habitación. */
export function splitRoom(k: O, g: O, o: O) {
  const W = 7, H = o.h ?? 4.2, D = o.d ?? 9, gut = o.gut ?? 0.085, deco = (m: O) => { m.userData.decor = true; m.castShadow = false; return m; };
  deco(k.box(W, H, 0.05, o.wall, W / 2, H / 2, 0, 0, g)); deco(k.box(W, 0.016, D, o.floor, W / 2, 0.012, D / 2, 0, g)); deco(k.box(W, 0.14, 0.05, new THREE.Color(o.wall).multiplyScalar(0.7).getHex(), W / 2, 0.07, 0.03, 0.01, g)); deco(k.box(W, 0.9, 0.03, new THREE.Color(o.wall).multiplyScalar(0.84).getHex(), W / 2, 0.45, 0.02, 0, g));
  deco(k.box(gut, H, 0.02, 0xffffff, 0, H / 2, 0.06, 0, g)); deco(k.box(gut, 0.012, D, 0xffffff, 0, 0.026, D / 2, 0, g));
}

// ------------------------------------------------------------------------------------------------ cuatrocientas abuelas
/** MAR DE ABUELAS («By dinner, four hundred.»): con treinta figurantes detrás de él se contaban seis. Cada una es una sola matriz para todas sus mallas
 *  (vestido, cabeza, moño, gafas, cacharro), en filas que suben como una ladera para que las del fondo asomen por encima de las de delante. */
export function grannySea(A: O, k: O, g: O, o: O) {
  const rows = o.rows ?? 17, w0 = o.w ?? 4.6, gap = o.gap ?? 0.66, dz = o.dz ?? 0.86, up = o.up ?? 0.125; type Q = { x: number; y: number; z: number; ry: number; s: number; ph: number; i: number }; const L: Q[] = []; let n = 0;
  for (let j = 0; j < rows; j++) { const w = w0 + j * 1.0; for (let x = -w / 2 + (j % 2) * gap * 0.5; x <= w / 2; x += gap, n++) L.push({ x: x + 0.14 * (rnd(n) - 0.5), y: Math.max(0, j - 1) * up, z: -j * dz + 0.18 * (rnd(n + 3) - 0.5), ry: 0.5 * (rnd(n + 5) - 0.5) - x * 0.03, s: 0.9 + 0.18 * rnd(n + 7), ph: rnd(n + 9) * 6.28, i: n }); }
  const geo = (make: (q: THREE.Group) => void) => { const q = new THREE.Group(); make(q); q.updateMatrixWorld(true); const P: number[] = [], N: number[] = []; q.traverse((m: O) => { if (!m.isMesh) return; const e = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrixWorld); P.push(...e.attributes.position.array); N.push(...e.attributes.normal.array); }); const b = new THREE.BufferGeometry(); b.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); b.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); return b; };
  const put = (q: THREE.Group, e: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sc: P3 = [1, 1, 1]) => { const m = new THREE.Mesh(e); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(...sc); q.add(m); }, lathe = (P: Rnd[], seg = 14) => new THREE.LatheGeometry(P.map(([x, y]) => new THREE.Vector2(x, y)), seg), ball = (r: number, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
  const DRESS = [0x8a4ac8, 0xe8508a, 0x2a8ab8, 0x3a9a5a, 0xd6483a, 0xf0a82a, 0x5a5aa8, 0xc86aa8], SKIN = [0xf6d0b4, 0xf0c09a, 0xc68a5a, 0x8a5a3a, 0xf4c8a8, 0x6a432a], GREY = [0xf2f2f4, 0xe2e4ea, 0xd6d2da, 0xfaf6ee];
  const inst = (e: THREE.BufferGeometry, pick: (q: Q) => number, only?: (q: Q) => boolean) => { const M = only ? L.filter(only) : L, m = new THREE.InstancedMesh(e, A.T(0xffffff), M.length), c = new THREE.Color(); M.forEach((q, i) => m.setColorAt(i, c.setHex(pick(q)))); m.castShadow = m.receiveShadow = false; m.frustumCulled = false; g.add(m); return { m, M }; };
  const arm = (q: THREE.Group, sd: number, high: boolean, r: number, hand: boolean) => { const a = high ? 2.45 : 0.32, L1 = 0.42, x = sd * 0.2, y = 1.02, hx = x + sd * L1 * Math.sin(a), hy = y - L1 * Math.cos(a); if (hand) put(q, ball(0.062, 8, 6), hx, hy, 0.07); else put(q, new THREE.CylinderGeometry(r * 0.85, r, L1, 8), (x + hx) / 2, (y + hy) / 2, 0.05, 0, 0, sd * a); };
  const parts = [
    inst(geo((q) => { put(q, lathe([[0.001, 0.05], [0.3, 0.06], [0.28, 0.3], [0.21, 0.7], [0.19, 0.95], [0.13, 1.1], [0.001, 1.14]]), 0, 0, 0, 0, 0, 0, [1, 1, 0.82]); arm(q, 1, true, 0.062, false); arm(q, -1, false, 0.062, false); }), (q) => DRESS[q.i % DRESS.length]),
    inst(geo((q) => { put(q, ball(0.235, 16, 12), 0, 1.36, 0, 0, 0, 0, [1, 1.04, 0.94]); put(q, ball(0.04, 8, 6), 0, 1.33, 0.225); arm(q, 1, true, 0, true); arm(q, -1, false, 0, true); }), (q) => SKIN[Math.floor(rnd(q.i + 21) * SKIN.length)]),
    inst(geo((q) => { put(q, new THREE.SphereGeometry(0.255, 16, 9, 0, PI * 2, 0, PI * 0.54), 0, 1.385, -0.03, -0.42); put(q, ball(0.1, 10, 8), 0, 1.68, -0.05); }), (q) => GREY[q.i % GREY.length]),
    inst(geo((q) => [-1, 1].forEach((sd) => put(q, ball(0.05, 8, 6), sd * 0.085, 1.4, 0.195, 0, 0, 0, [1, 1.15, 0.5]))), () => 0xffffff),
    inst(geo((q) => { [-1, 1].forEach((sd) => { put(q, ball(0.02, 6, 5), sd * 0.082, 1.395, 0.222); put(q, new THREE.TorusGeometry(0.066, 0.011, 5, 14), sd * 0.086, 1.395, 0.212); }); put(q, new THREE.BoxGeometry(0.05, 0.012, 0.012), 0, 1.4, 0.222); }), () => 0x1d1d22),
    inst(geo((q) => put(q, ball(0.045, 8, 6), 0, 1.245, 0.2, 0, 0, 0, [1.25, 0.8, 0.5])), () => 0x8a2a2a),
    inst(geo((q) => { put(q, new THREE.BoxGeometry(0.3, 0.2, 0.17), 0.47, 1.45, 0.08); }), (q) => [0xf4f4f2, 0xd6262e, 0x2ab8b8][q.i % 3], (q) => q.i % 3 === 0),
    inst(geo((q) => { put(q, new THREE.BoxGeometry(0.36, 0.28, 0.2), 0.47, 1.48, 0.06); }), () => 0x3a3e48, (q) => q.i % 3 === 1),
    inst(geo((q) => { put(q, new THREE.BoxGeometry(0.27, 0.19, 0.02), 0.47, 1.49, 0.17); }), () => 0x8ad0f0, (q) => q.i % 3 === 1),
    inst(geo((q) => { put(q, new THREE.BoxGeometry(0.07, 0.3, 0.045), 0.47, 1.5, 0.08, 0, 0, -0.2); }), () => 0x2a2a30, (q) => q.i % 3 === 2)];
  const D = new THREE.Object3D(); g.userData.crowdN = L.length;
  const pose = (t: number) => { parts.forEach(({ m, M }) => { M.forEach((q, i) => { const hop = Math.max(0, Math.sin(t * 6.1 + q.ph)); D.position.set(q.x, q.y + 0.07 * hop, q.z); D.rotation.set(0, q.ry, 0.06 * Math.sin(t * 3.05 + q.ph)); D.scale.setScalar(q.s); D.updateMatrix(); m.setMatrixAt(i, D.matrix); }); m.instanceMatrix.needsUpdate = true; }); }; pose(0); parts.forEach(({ m }) => { m.computeBoundingBox(); m.computeBoundingSphere(); }); k.ups.push(pose);
}

/** EL ARMARIO DE LA ABUELA («in her closet»): barra con dos docenas de prendas colgadas, balda con sombrereras y zapatos en fila. Va detrás de él. */
export function closetRail(k: O, g: O, o: O) {
  const w = o.w ?? 4.4, y = o.y ?? 1.86, n = Math.round(w / 0.17), C = [0xd6483a, 0x3a7ad6, 0xf0b03a, 0x8a4ac8, 0x3a9a5a, 0xe87aa0, 0x2a8a9a, 0xf4ecd8, 0xc86a2a, 0x5a5aa8];
  const bar = k.cyl(0.028, 0.028, w, 0xc9ced8, 0, y, 0, g, 12); bar.rotation.z = PI / 2; k.box(w + 0.1, 0.06, 0.62, 0xb07a48, 0, y + 0.24, -0.02, 0.012, g); [-1, 1].forEach((s) => k.box(0.08, y + 0.27, 0.62, 0xb07a48, s * (w / 2 + 0.05), (y + 0.27) / 2, -0.02, 0.012, g));
  for (let i = 0; i < n; i++) { const x = -w / 2 + 0.12 + i * ((w - 0.24) / (n - 1)), L = 0.72 + 0.34 * rnd(i + 4), c = C[Math.floor(rnd(i + 1) * C.length)], q = k.group(x, y, 0.02 * (rnd(i + 8) - 0.5), g); q.rotation.y = 1.02 + 0.22 * (rnd(i + 6) - 0.5);   // colgadas casi de canto, como en un armario: se ve la manga y media delantera
    const hk = k.mesh(new THREE.TorusGeometry(0.035, 0.007, 5, 12, PI * 1.5), 0xc9ced8, 0, 0.0, 0, 0, q); hk.rotation.z = -0.4; cut(k, q, [[-0.2, -0.13, 0.03], [-0.05, -0.05, 0.02], [0.05, -0.05, 0.02], [0.2, -0.13, 0.03], [0.24 + 0.05 * rnd(i), -0.1 - L, 0.03], [-0.24 - 0.05 * rnd(i + 2), -0.1 - L, 0.03]], 0.09, c); cut(k, q, [[0.17, -0.12, 0.02], [0.24, -0.16, 0.02], [0.33, -0.62, 0.02], [0.23, -0.66, 0.02]], 0.08, new THREE.Color(c).multiplyScalar(0.86).getHex(), 0, 0, 0.01); if (i % 3 === 0) [0.3, 0.48, 0.66].forEach((d) => k.ball(0.016, 0xffe9a0, 0, -d, 0.055, q)); }
  [[-1.5, 0.42, 0.24, 0xe87aa0], [-0.95, 0.34, 0.2, 0x3a7ad6], [0.7, 0.44, 0.26, 0xf0b03a], [1.35, 0.36, 0.2, 0x3a9a5a]].forEach(([x, d, h, c]) => { k.cyl(d / 2, d / 2, h, c, x, y + 0.27 + h / 2, 0, g, 26); k.cyl(d / 2 + 0.02, d / 2 + 0.02, 0.06, 0xfff3dc, x, y + 0.27 + h, 0, g, 26); });
  for (let i = 0; i < 9; i++) { const x = -w / 2 + 0.3 + i * ((w - 0.6) / 8), c = C[(i * 3 + 1) % C.length]; [-0.07, 0.07].forEach((d) => { const m = k.ball(0.075, c, x + d, 0.06, 0.12, g); m.scale.set(0.8, 0.75, 1.7); k.box(0.06, 0.1, 0.05, c, x + d, 0.06, 0.02, 0.012, g); }); }
}
