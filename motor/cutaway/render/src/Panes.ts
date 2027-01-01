/** LO QUE SE VE POR LAS VENTANAS QUE TRAEN LAS PIEZAS, LA PUERTA DE LUZ, LA CORONA DE AGUA Y LA TIERRA DE UN GLOBO (31-12-2026, repaso de las 358 piezas que más salen).
 *  Las ventanas de las habitaciones ya enseñaban un sitio de verdad (Outlook.ts); las que van dentro de una pieza —la cocina inundada, la del sol que se pone, la que se abre de golpe— seguían con un rectángulo azul, una franja verde y un círculo. */
import * as THREE from "three";
import { BEAT, when } from "./Beat";
import { dropGeo } from "./FxShapes";
import type { Hour, Scene } from "./Outlook";
import { rnd } from "./Pieces4";
import { halo } from "./Pieces14";
import { drawn } from "./Props28";
import { streetView, viewCrop } from "./WallLife";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
const PI = Math.PI;
/** La vista de fuera, de `w` × `h`, en su hueco y sin estirar: `hour` a qué hora, `scene` qué sitio y `seed` cuál de sus seis repartos. */
export function pane(g: O, w: number, h: number, x: number, y: number, z: number, hour: Hour = "day", scene: Scene = "suburb", seed = 0): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv, { v0, dv } = viewCrop(w, h), du = Math.min(1, (dv * w) / h); for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + (uv.getX(i) - 0.5) * du, v0 + uv.getY(i) * dv);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: streetView(hour, false, scene, seed), toneMapped: false })); m.position.set(x, y, z); m.userData.noInk = m.userData.decor = true; m.castShadow = false; g.add(m); return m;
}
/** El hueco de una puerta por el que entra una luz enorme: rayos que llegan hasta el marco y se turnan, el resplandor alrededor y la luz tirada en el suelo. Eran diez pétalos dando vueltas: una margarita. */
export function doorLight(k: O, g: O, w: number, h: number) {
  const rays = (ph: number, z: number, wash: boolean) => drawn(g, w, h, 0, h / 2, z, (c, W, H) => { const X = W / 2, Y = H * 0.52, L = W + H; c.clearRect(0, 0, W, H); if (wash) { const G = c.createRadialGradient(X, Y, 0, X, Y, H * 0.62); G.addColorStop(0, "#ffffff"); G.addColorStop(0.4, "#fff4c8"); G.addColorStop(1, "#ffdf86"); c.fillStyle = G; c.fillRect(0, 0, W, H); }
    c.fillStyle = wash ? "rgba(255,255,255,.5)" : "rgba(255,255,255,.72)"; for (let i = 0; i < 12; i++) { const a = ph + (i * PI) / 6, q = 0.1 + 0.05 * (i % 2); c.beginPath(); c.moveTo(X, Y); c.lineTo(X + L * Math.cos(a - q), Y + L * Math.sin(a - q)); c.lineTo(X + L * Math.cos(a + q), Y + L * Math.sin(a + q)); c.fill(); }
    if (!wash) return; const G = c.createRadialGradient(X, Y, 0, X, Y, W * 0.5); G.addColorStop(0, "rgba(255,255,255,1)"); G.addColorStop(0.5, "rgba(255,255,255,.7)"); G.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = G; c.fillRect(0, 0, W, H); });
  rays(0.1, 0.02, true); const B = rays(0.1 + PI / 12, 0.024, false); halo(g, 0xffe7a0, w * 1.35, 0, h * 0.55, 0.008, 0.55);
  const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w * 0.95, 1.7], [-w * 0.95, 1.7]].map(([a, b]) => new THREE.Vector2(a, -b))), f = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: 0xfff0b8, transparent: true, opacity: 0.42, depthWrite: false, toneMapped: false })); f.rotation.x = -PI / 2; f.position.set(0, 0.014, 0.12); Object.assign(f.userData, { noInk: true, decor: true, plane: true, halo: true }); g.add(f);
  k.ups.push((t: number) => { const u = 0.5 + 0.5 * Math.sin(t * 2.3); (B.material as THREE.Material).opacity = u; (f.material as THREE.Material).opacity = 0.36 + 0.1 * u; });
}
/** CORONA DE AGUA de quien cae: lenguas acabadas en punta que se abren y caen, gotas y el anillo que corre por la superficie. Eran dieciséis huevos azules. */
export function waterCrown(k: O, g: O, o: O) {
  const n = 17, C = [0x7ad0f8, 0xd8f4ff, 0xa6e2fb], S = [...Array(n)].map((_, i) => { const a = (i / n) * PI * 2 + 0.2, q = k.group(0, 0, 0, g), m = k.mesh(dropGeo(), C[i % 3], 0, 0, 0, 0.012, q) as THREE.Mesh; m.scale.set(0.24 + 0.2 * rnd(i + 9), 1, 0.3); return { q, a: a + 0.18 * (rnd(i + 5) - 0.5), h: 0.55 + 0.95 * rnd(i + 3) }; });
  const D = [...Array(16)].map((_, i) => { const q = k.group(0, 0, 0, g), m = k.mesh(dropGeo(), C[(i + 1) % 3], 0, -0.07, 0, 0.008, q) as THREE.Mesh, s = 0.13 + 0.09 * rnd(i); m.scale.set(s, s * 1.25, s); return { q, a: PI * (0.08 + 0.84 * rnd(i * 3)), v: 1.5 + 1.5 * rnd(i * 7), z: 0.5 * Math.sin(i) }; });
  const R = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 56), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, toneMapped: false })); m.rotation.x = -PI / 2; m.position.y = 0.07; m.userData.noInk = m.userData.decor = true; g.add(m); return m; });
  k.ups.push(() => { const u = BEAT.bt - when(o.at, 0.4), v = Math.max(0, u); g.scale.setScalar(o.s ?? 1); S.forEach(({ q, a, h: H }) => { const h = Math.max(0, 1.9 * v - 2.6 * v * v) * 2.1 * H, r = 0.32 + 0.95 * v; q.visible = u > 0 && h > 0.03; q.position.set(Math.cos(a) * r, 0.03, Math.sin(a) * r * 0.5); q.scale.set(0.8 + 0.5 * Math.min(1, h), Math.max(0.01, h), 1); q.rotation.z = -Math.cos(a) * (0.35 + 0.35 * v); });
    D.forEach(({ q, a, v: s, z }) => { const vx = Math.cos(a) * s, vy = 2.4 + Math.sin(a) * 1.4 - 9.2 * v; q.visible = u > 0.03 && u < 0.95; q.position.set(vx * v, 0.2 + (2.4 + Math.sin(a) * 1.4) * v - 4.6 * v * v, z); q.rotation.z = Math.atan2(vx, -vy) + PI; });
    R.forEach((m, i) => { const w = v - 0.16 * i, p = Math.min(1, w / 1.1); m.visible = u > 0 && w > 0 && p < 1; m.scale.set(0.4 + 2.2 * p, 0.2 + 1.1 * p, 1); (m.material as THREE.Material).opacity = 0.85 * (1 - p); }); });
}
/** UNA TIERRA sobre una bola de radio `R`, centrada en +z: la costa clara, el verde y dentro uno más claro. Se curva con la bola; eran seis bolas aplastadas que asomaban como un balón de fútbol. */
export function landPatch(k: O, g: O, R: number, s: number, n: number) {
  const rim = (a: number) => s * (1 + 0.24 * Math.sin(2 * a + n) + 0.15 * Math.sin(3 * a + 2.1 * n) + 0.07 * Math.sin(5 * a + 0.7 * n));
  ([[1.13, 0x86cdf6, 0.006], [1, 0x57b04a, 0.012], [0.78, 0x74c75f, 0.017]] as const).forEach(([f, c, up], j) => { const N = 64, M = 9, P: number[] = [], I: number[] = []; for (let i = 0; i <= M; i++) for (let q = 0; q < N; q++) { const a = (q / N) * PI * 2, d = ((rim(a) * f * (i / M)) / R) * (j === 2 ? 1 + 0.06 * Math.sin(4 * a + n) : 1), r = R + up; P.push(r * Math.sin(d) * Math.cos(a), r * Math.sin(d) * Math.sin(a), r * Math.cos(d)); }
    for (let i = 0; i < M; i++) for (let q = 0; q < N; q++) { const a = i * N + q, b = i * N + ((q + 1) % N); I.push(a, a + N, b, b, a + N, b + N); } const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); geo.computeVertexNormals(); const m = k.mesh(geo, c, 0, 0, 0, 0, g) as THREE.Mesh; m.castShadow = false; });
}
/** UNA VENTANA DE LA CALLE VISTA DESDE FUERA: cristal con su reflejo, cortinas a los lados y, según `i`, una planta, un gato, una lámpara o una persiana a medias; `lit`, encendida. Eran rectángulos de un color. */
export function housePane(g: O, w: number, h: number, x: number, y: number, z: number, i: number, lit = false): THREE.Mesh {
  const CLOTH = [["#e8776a", "#c95a50"], ["#f4ead2", "#dccfae"], ["#7fb8a8", "#5f9a8a"], ["#e9b64a", "#cc9632"], ["#a88bd0", "#8a6cb6"]], [A, B] = CLOTH[(i * 7 + 3) % 5];
  return drawn(g, w, h, x, y, z, (c, W, H) => { const G = c.createLinearGradient(0, 0, 0, H); (lit ? ["#ffe9a8", "#ffd27a"] : ["#7fc0ea", "#bfe4f7"]).forEach((q, j) => G.addColorStop(j, q)); c.fillStyle = G; c.fillRect(0, 0, W, H); c.fillStyle = lit ? "rgba(214,140,60,.28)" : "rgba(40,84,130,.2)"; c.fillRect(0, H * 0.72, W, H * 0.28);
    const k = (i * 5 + 1) % 4, ink = lit ? "rgba(120,70,40,.78)" : "rgba(38,70,104,.72)"; c.fillStyle = ink; c.strokeStyle = ink;
    if (k === 0) { c.fillStyle = "#b8653f"; c.beginPath(); c.moveTo(W * 0.42, H * 0.84); c.lineTo(W * 0.62, H * 0.84); c.lineTo(W * 0.59, H); c.lineTo(W * 0.45, H); c.fill(); c.fillStyle = "#4f9d55"; [-0.9, -0.45, 0, 0.45, 0.9].forEach((a) => { c.save(); c.translate(W * 0.52, H * 0.85); c.rotate(a); c.beginPath(); c.ellipse(0, -H * 0.13, W * 0.05, H * 0.14, 0, 0, 7); c.fill(); c.restore(); }); }
    else if (k === 1) { c.beginPath(); c.ellipse(W * 0.52, H * 0.9, W * 0.13, H * 0.13, 0, 0, 7); c.fill(); c.beginPath(); c.arc(W * 0.52, H * 0.74, W * 0.085, 0, 7); c.fill(); [-1, 1].forEach((d) => { c.beginPath(); c.moveTo(W * (0.52 + d * 0.085), H * 0.72); c.lineTo(W * (0.52 + d * 0.07), H * 0.64); c.lineTo(W * (0.52 + d * 0.015), H * 0.69); c.fill(); }); }
    else if (k === 2) { c.fillStyle = lit ? "#fff6d0" : "#e6d9b4"; c.beginPath(); c.moveTo(W * 0.42, H * 0.62); c.lineTo(W * 0.62, H * 0.62); c.lineTo(W * 0.68, H * 0.8); c.lineTo(W * 0.36, H * 0.8); c.fill(); c.fillStyle = "#8a5a34"; c.fillRect(W * 0.505, H * 0.8, W * 0.03, H * 0.2); }
    else { c.fillStyle = lit ? "#f0c987" : "#e9eef4"; c.fillRect(0, 0, W, H * 0.4); c.strokeStyle = "rgba(60,70,90,.3)"; c.lineWidth = H * 0.01; for (let q = 1; q < 6; q++) { c.beginPath(); c.moveTo(0, (H * 0.4 * q) / 6); c.lineTo(W, (H * 0.4 * q) / 6); c.stroke(); } }
    [-1, 1].forEach((d) => { const X = (u: number) => (d < 0 ? u * W : W - u * W); c.fillStyle = A; c.beginPath(); c.moveTo(X(0), 0); c.lineTo(X(0.42), 0); c.quadraticCurveTo(X(0.36), H * 0.42, X(0.13), H * 0.66); c.lineTo(X(0.17), H); c.lineTo(X(0), H); c.fill(); c.strokeStyle = B; c.lineWidth = W * 0.02; [0.11, 0.24].forEach((u) => { c.beginPath(); c.moveTo(X(u), 0); c.quadraticCurveTo(X(u * 0.9), H * 0.42, X(0.03 + u * 0.32), H * 0.66); c.stroke(); }); });
    c.fillStyle = "rgba(255,255,255,.26)"; c.beginPath(); c.moveTo(W * 0.16, 0); c.lineTo(W * 0.42, 0); c.lineTo(W * 0.08, H); c.lineTo(0, H); c.lineTo(0, H * 0.46); c.fill(); });
}
