/** LO QUE CRUZA EL CIELO (26-12-2026, repaso de los 12 vídeos del día: en casi todos los cielos de día iba el mismo globo a rayas, en el mismo sitio). Ahora hay siete: el globo (solo o con
 *  otro pequeño detrás), un dirigible, una avioneta con su pancarta a franjas, una cometa, un parapente, un avión muy alto con su estela y una bandada de patos. A cada sitio de cada vídeo le
 *  toca uno o ninguno (Town.deal), pequeño, lejos y entre el borde de arriba y el titular del plano que se ve: como el sol y la luna, se coloca con la cámara del principio de cada plano
 *  (`userData.guest`, que llama Toon3D). Función pura del tiempo. */
import * as THREE from "three";
import { slab, softShape } from "./Cars";
import { deal } from "./Town";

type O = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const PI = Math.PI, WHITE = 0xfdfaf2, INK = 0x2a2430, pick = <V,>(L: V[], s: number): V => L[((Math.floor(s) % L.length) + L.length) % L.length];
const tint = (c: number, k: number) => { const f = (s: number) => Math.max(0, Math.min(255, Math.round(((c >> s) & 255) * k))); return (f(16) << 16) | (f(8) << 8) | f(0); };
const PAIRS: [number, number][] = [[0xe0402e, 0xfff4dc], [0x3a86e0, 0xffd23a], [0xf0803a, 0x7a4ab0], [0x2fa86a, 0xfff4dc], [0xe85a9a, 0x5ac8e8], [0x7a4ab0, 0xffd23a]];
const cut = (k: O, g: O, p: [number, number, number?][], d: number, c: number, x = 0, y = 0, z = 0) => k.mesh(slab(softShape(p), d, Math.min(0.02, d * 0.4)), c, x, y, z, 0.01, g) as THREE.Mesh;
/** Dónde va: entre el borde de arriba y el titular, a un lado, a la distancia `Z`. */
function spot(cam: THREE.PerspectiveCamera, side: number, Z: number, u = 0.6, v = 0.76): THREE.Vector3 { const d = new THREE.Vector3(side * u, v, 0.5).unproject(cam).sub(cam.position); return cam.position.clone().addScaledVector(d, (Z - cam.position.z) / d.z); }
type Move = (t: number, at: THREE.Vector3) => void;
const sky = (k: O) => { const g = k.group(0, 0, 0); g.userData.air = true; g.userData.decor = true; return g; }, drift = (t: number, seed: number) => Math.sin(t * 0.1 + seed * 1.7);   // va tan despacio que no se le ve dar la vuelta

/** Globo aerostático a rayas, muy despacio. `s`: tamaño. */
function balloon(k: O, seed: number, side: number, s = 1): Move {
  const g = sky(k), b = k.group(0, 0, 0, g), P = pick(PAIRS, seed), n = 10, R = 1.25; b.scale.setScalar(s);
  for (let i = 0; i < n; i++) { const geo = new THREE.SphereGeometry(R, 5, 18, (i / n) * PI * 2, (PI * 2) / n + 0.01, 0, PI * 0.9), p = geo.attributes.position; for (let j = 0; j < p.count; j++) if (p.getY(j) < 0) { const u = -p.getY(j) / R, q = 1 - 0.34 * u * u; p.setX(j, p.getX(j) * q); p.setZ(j, p.getZ(j) * q); p.setY(j, p.getY(j) * 1.28); } geo.computeVertexNormals(); k.mesh(geo, P[i % 2], 0, 0, 0, 0, b); }
  k.cyl(0.36, 0.34, 0.16, P[0], 0, -1.62, 0, b, 16); for (const a of [-1, 1]) for (const z of [-1, 1]) k.cyl(0.014, 0.014, 0.62, 0x3a2a20, a * 0.2, -1.98, z * 0.2, b, 6); k.box(0.52, 0.36, 0.52, 0xa8703a, 0, -2.42, 0, 0.05, b); k.box(0.58, 0.07, 0.58, 0x6a4226, 0, -2.25, 0, 0.02, b);
  return (t, at) => { g.position.set(at.x + 1.3 * s * drift(t, seed), at.y + 0.22 * s * Math.sin(t * 0.5 + seed), at.z); b.rotation.z = 0.05 * Math.sin(t * 0.7 + seed); b.rotation.y = 0.12 * t; };
}
/** Va y vuelve a entrar: cruza `L` metros a `v` y, cuando sale, empieza otra vez. Al principio del vídeo ya está a la vista. */
const cross = (t: number, v: number, L: number, from: number) => (((from + v * t) % L) + L) % L - L / 2;

/** Dirigible: panza a franjas, cuatro aletas y su barquilla. */
function blimp(k: O, seed: number, side: number): Move {
  const g = sky(k), b = k.group(0, 0, 0, g), [c, c2] = pick(PAIRS, seed), prof = (x: number) => 0.78 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / 2.15, 2.4)), 0.62), cuts = [-2.15, -1.35, -0.9, 0.9, 1.35, 2.15], cols = [c, WHITE, c2 === WHITE ? tint(c, 1.15) : c2, WHITE, c];
  for (let i = 0; i < 5; i++) { const pts = [...Array(9)].map((_, j) => { const x = cuts[i] + ((cuts[i + 1] - cuts[i]) * j) / 8; return new THREE.Vector2(Math.max(0.001, prof(x)), x); }), m = k.mesh(new THREE.LatheGeometry(pts, 26), cols[i], 0, 0, 0, 0, b) as THREE.Mesh; m.rotation.z = -PI / 2; }
  for (let i = 0; i < 4; i++) { const f = k.group(-1.5, 0, 0, b); f.rotation.x = (i * PI) / 2 + PI / 4; cut(k, f, [[-0.42, 0.4], [-0.5, 1.0, 0.08], [0.0, 0.95, 0.08], [0.36, 0.5]], 0.06, c); }
  k.box(0.9, 0.26, 0.34, tint(c, 0.72), 0.15, -0.86, 0, 0.1, b); for (const x of [-0.12, 0.12, 0.36]) k.box(0.15, 0.11, 0.36, 0xcfeeff, x, -0.83, 0, 0.02, b);
  b.rotation.y = side < 0 ? -0.25 : PI + 0.25; return (t, at) => { g.position.set(at.x + 1.6 * drift(t, seed), at.y + 0.14 * Math.sin(t * 0.55 + seed), at.z); b.rotation.z = 0.03 * Math.sin(t * 0.6 + seed); };
}
/** Avioneta con hélice que arrastra una pancarta a franjas, sin texto (el titular manda). */
function banner(k: O, seed: number, side: number): Move {
  const g = sky(k), p = k.group(0, 0, 0, g), [c] = pick(PAIRS, seed), d = seed % 2 ? 1 : -1; g.scale.set(d * 0.92, 0.92, 0.92);
  const body = k.mesh(new THREE.LatheGeometry([[0.001, 0.8], [0.17, 0.72], [0.23, 0.35], [0.2, -0.2], [0.09, -0.85], [0.001, -0.95]].reverse().map(([r, y]) => new THREE.Vector2(r, y)), 18), c, 0, 0, 0, 0, p) as THREE.Mesh; body.rotation.z = -PI / 2;
  k.box(0.44, 0.05, 2.0, tint(c, 0.86), 0.2, 0.18, 0, 0.02, p); k.box(0.24, 0.04, 0.72, tint(c, 0.86), -0.8, 0.06, 0, 0.015, p); cut(k, p, [[-0.98, 0.04], [-1.0, 0.4, 0.06], [-0.78, 0.4, 0.06], [-0.62, 0.06]], 0.05, tint(c, 0.86)); k.box(0.3, 0.18, 0.26, 0xcfeeff, 0.18, 0.2, 0, 0.06, p);
  for (const z of [-0.18, 0.18]) { k.cyl(0.075, 0.075, 0.05, INK, 0.32, -0.36, z, p, 14).rotation.x = PI / 2; k.cyl(0.018, 0.018, 0.2, 0x8a8f98, 0.32, -0.26, z, p, 6); } const hx = k.group(0.86, 0, 0, p); k.box(0.03, 0.74, 0.07, INK, 0, 0, 0, 0.01, hx); k.ball(0.06, WHITE, 0.03, 0, 0, hx);
  k.cyl(0.01, 0.01, 0.8, INK, -1.34, 0, 0, p, 6).rotation.z = PI / 2; const n = 9, W = 0.46, S = [...Array(n)].map((_, i) => { const q = k.group(-1.74 - i * W, 0, 0, p); k.box(W + 0.02, 0.66, 0.03, i % 2 ? c : WHITE, -W / 2, 0, 0, 0.006, q); return q; });
  return (t, at) => { g.position.set(at.x + d * cross(t, 0.95, 26, 13 + 3 * side * d + (seed % 5)), at.y + 0.1 * Math.sin(t * 0.9 + seed), at.z); hx.rotation.x = t * 41; S.forEach((q, i) => { q.position.y = 0.055 * (i / 3) * Math.sin(t * 4.2 - i * 0.8); q.rotation.z = 0.11 * Math.cos(t * 4.2 - i * 0.8) * Math.min(1, i / 2); }); };
}
/** Cometa de rombo con su cola de lazos y el hilo que baja hasta detrás de las casas. */
function kite(k: O, seed: number, side: number): Move {
  const g = sky(k), q = k.group(0, 0, 0, g), [c, c2] = pick(PAIRS, seed), s = 0.62; q.scale.setScalar(s);
  for (const [a, b, col] of [[1, 1, c], [-1, 1, c2], [1, -1.5, c2], [-1, -1.5, c]] as const) cut(k, q, [[0, 0], [a * 0.72, 0], [0, b * 0.8]], 0.02, col); k.cyl(0.02, 0.02, 2.0, 0x8a5a34, 0, -0.2, 0.03, q, 6); k.cyl(0.02, 0.02, 1.44, 0x8a5a34, 0, 0, 0.03, q, 6).rotation.z = PI / 2;
  const T = [...Array(5)].map((_, i) => { const b = k.group(0, -1.5 - i * 0.42, 0, q); for (const d of [-1, 1]) cut(k, b, [[0, 0], [d * 0.18, 0.1, 0.02], [d * 0.18, -0.1, 0.02]], 0.02, i % 2 ? c2 : c); return b; }), L = 34, line = k.cyl(0.012, 0.012, L, WHITE, 0, -L / 2, 0, g, 5); line.castShadow = false;
  return (t, at) => { const w = 0.9 * Math.sin(t * 0.8 + seed), h = 0.35 * Math.sin(t * 1.3 + seed * 2); g.position.set(at.x + w * 0.5, at.y + h, at.z); q.rotation.z = 0.28 * Math.sin(t * 1.1 + seed) - side * 0.2; T.forEach((b, i) => { b.position.x = 0.16 * (i + 1) * 0.6 * Math.sin(t * 3.1 - i * 0.7); }); line.rotation.z = side * 0.22 - 0.05 * Math.sin(t * 0.8 + seed); line.position.set(Math.sin(line.rotation.z) * L * 0.5, -Math.cos(line.rotation.z) * L * 0.5, 0); };
}
/** Parapente: la vela de gajos, sus cordinos y quien cuelga, que se balancea. */
function glider(k: O, seed: number, side: number): Move {
  const g = sky(k), q = k.group(0, 0, 0, g), [c, c2] = pick(PAIRS, seed), n = 9, R = 1.55; for (let i = 0; i < n; i++) { const a = -0.92 + (1.84 * (i + 0.5)) / n, m = k.box((1.84 * R) / n + 0.03, 0.13, 0.62, i % 2 ? c2 : c, Math.sin(a) * R, Math.cos(a) * R * 0.72 - 0.4, 0, 0.05, q); m.rotation.z = -a * 0.8; if (i % 2 === 0) { const x0 = Math.sin(a) * R, y0 = Math.cos(a) * R * 0.72 - 0.46, len = Math.hypot(x0, y0 + 0.95), l = k.cyl(0.008, 0.008, len, 0x5a606c, x0 / 2, (y0 - 0.95) / 2, 0, q, 4); l.rotation.z = Math.atan2(x0, y0 + 0.95) * -1; l.castShadow = false; } }
  const p = k.group(0, -1.02, 0, q); k.ball(0.115, 0xe8b48a, 0, 0.13, 0, p); k.ball(0.125, c, 0, 0.17, -0.01, p).scale.y = 0.75; k.box(0.2, 0.3, 0.17, 0x34466a, 0, -0.1, 0, 0.06, p); for (const s of [-1, 1]) { k.cyl(0.035, 0.03, 0.3, 0x34466a, s * 0.06, -0.26, 0.1, p, 8).rotation.x = -1.0; k.cyl(0.028, 0.026, 0.28, 0x34466a, s * 0.13, 0.08, 0, p, 8).rotation.z = s * 0.4; }
  return (t, at) => { const w = 0.16 * Math.sin(t * 0.9 + seed); q.rotation.z = w; g.position.set(at.x + 1.4 * drift(t, seed) + 0.35 * Math.sin(t * 0.45 + seed), at.y + 0.16 * Math.sin(t * 0.7 + seed), at.z); p.rotation.z = -0.5 * w; };
}
/** Avión muy alto: la silueta blanca y su estela, que se ensancha y se borra. */
function jet(k: O, seed: number, side: number): Move {
  const g = sky(k), d = seed % 2 ? 1 : -1; g.rotation.z = d * 0.2; const q = k.group(0, 0, 0, g); q.scale.set(d * 0.8, 0.8, 0.8); const b = k.mesh(new THREE.LatheGeometry([[0.001, -0.95], [0.08, -0.85], [0.12, -0.2], [0.12, 0.5], [0.06, 0.8], [0.001, 0.86]].map(([r, y]) => new THREE.Vector2(r, y)), 14), WHITE, 0, 0, 0, 0, q) as THREE.Mesh; b.rotation.z = -PI / 2;
  cut(k, q, [[0.2, 0], [-0.3, -0.72, 0.04], [-0.46, -0.72, 0.04], [-0.1, 0]], 0.03, 0xdde6f0, 0, 0, 0.05); cut(k, q, [[0.2, 0], [-0.12, 0.42, 0.04], [-0.26, 0.42, 0.04], [-0.1, 0]], 0.03, 0xcfd9e6, 0, 0, -0.08); cut(k, q, [[-0.62, 0.06], [-0.92, 0.4, 0.03], [-1.0, 0.4, 0.03], [-0.86, 0.05]], 0.03, pick(PAIRS, seed)[0]);
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false, fog: false, vertexColors: true, toneMapped: false }), L = 15, pos: number[] = [], col: number[] = [], idx: number[] = [], N = 24; for (const y0 of [-0.09, 0.09]) { const at0 = pos.length / 3; for (let i = 0; i <= N; i++) { const u = i / N, w = 0.045 + 0.16 * u, x = -1.05 - L * u, y = y0 + 0.02 * Math.sin(u * 19) + y0 * 1.6 * u, a = Math.pow(1 - u, 1.4); pos.push(x, y - w, 0, x, y + w, 0); col.push(1, 1, 1, a, 1, 1, 1, a); if (i < N) idx.push(at0 + 2 * i, at0 + 2 * i + 1, at0 + 2 * i + 2, at0 + 2 * i + 1, at0 + 2 * i + 3, at0 + 2 * i + 2, at0 + 2 * i, at0 + 2 * i + 2, at0 + 2 * i + 1, at0 + 2 * i + 1, at0 + 2 * i + 2, at0 + 2 * i + 3); } }
  const tg = new THREE.BufferGeometry(); tg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); tg.setAttribute("color", new THREE.Float32BufferAttribute(col, 4)); tg.setIndex(idx); const tr = new THREE.Mesh(tg, m); tr.userData.noInk = true; q.add(tr);
  return (t, at) => { const u = cross(t, 0.5, 22, 13 + 2 * side * d); g.position.set(at.x + d * u * 0.98, at.y + 0.2 * u, at.z); };
}
/** Bandada en uve: siete patos que aletean cada uno a su aire. */
function flock(k: O, seed: number, side: number): Move {
  const g = sky(k), d = seed % 2 ? 1 : -1, W: { a: O; b: O; q: O; i: number }[] = []; for (let i = 0; i < 7; i++) { const r = Math.ceil(i / 2), s = i % 2 ? 1 : -1, q = k.group(-d * r * 0.95, s * r * 0.36, 0, g); q.scale.set(d * 0.66, 0.66, 0.66); k.ball(0.2, 0x6a5a4a, 0, 0, 0, q).scale.set(1.7, 0.75, 0.75); k.ball(0.1, 0x2f7a54, 0.42, 0.1, 0, q); k.box(0.14, 0.05, 0.08, 0xf0a02a, 0.55, 0.08, 0, 0.02, q); k.box(0.07, 0.1, 0.12, WHITE, 0.31, 0.06, 0, 0.02, q); const wing = (z: number) => { const h = k.group(0.02, 0.06, 0, q); cut(k, h, [[0.16, 0], [0.02, 0.62, 0.06], [-0.2, 0.56, 0.05], [-0.18, 0]], 0.03, z > 0 ? 0x8a7a66 : 0x74664f, 0, 0, z); return h; }; W.push({ a: wing(0.05), b: wing(-0.05), q, i }); }
  return (t, at) => { g.position.set(at.x + d * cross(t, 0.8, 22, 12 + 2 * side * d), at.y + 0.18 * Math.sin(t * 0.7 + seed), at.z); W.forEach(({ a, b, q, i }) => { const f = 0.95 * Math.sin(t * 9 + i * 1.7); a.rotation.x = f; b.rotation.x = -f; a.scale.y = 0.35 + 0.65 * Math.abs(Math.cos(t * 4.5 + i * 0.85)); b.scale.y = a.scale.y; q.position.y = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.36 + 0.05 * Math.sin(t * 9 + i * 1.7 + 1.5); }); };
}
export type SkyGuest = "globo" | "globos" | "dirigible" | "avioneta" | "cometa" | "parapente" | "avion" | "patos" | null;
/** Qué le toca a este sitio en este vídeo. `open`: césped, campo o playa (la cometa necesita sitio donde correr). Sin semilla, lo de antes: el globo en uno de cada cuatro. */
/** Los que cruzan y se van; los demás se quedan flotando en su sitio. */
export const PASSING = new Set(["avioneta", "avion", "patos"]);
export function skyGuest(seed: number, town: number, open: boolean): SkyGuest {
  if (!town) return seed % 4 === 1 ? "globo" : null; const all: SkyGuest[] = ["globo", "dirigible", "avioneta", open ? "cometa" : "avion", "parapente", "avion", "patos", "globos", null, null, null, null, null]; return all[deal(all.length, 41)[seed % all.length]];
}
/** Dónde va cada uno en el plano: a qué distancia y a qué altura (0,68 es el borde de arriba del titular; a la derecha, más hacia el centro: el reloj ocupa la esquina). */
export function buildGuest(k: O, who: SkyGuest, seed: number, side: number, cam: THREE.PerspectiveCamera) {
  const L: [Move, number, number, number, boolean?][] = [], u = 0.6;   // el último dato: los que se quedan quietos en su lado, y si el sol está ahí se cambian al otro
  if (who === "globo") L.push([balloon(k, seed, side), -52, u, 0.85, true]); else if (who === "globos") L.push([balloon(k, seed, side), -52, u, 0.84, true], [balloon(k, seed + 2, side, 0.8), -78, u - 0.36, 0.88, true]);
  else if (who === "dirigible") L.push([blimp(k, seed, side), -56, u, 0.82, true]); else if (who === "avioneta") L.push([banner(k, seed, side), -44, 0.15, 0.82]); else if (who === "cometa") L.push([kite(k, seed, side), -30, u, 0.88, true]);
  else if (who === "parapente") L.push([glider(k, seed, side), -44, u, 0.83, true]); else if (who === "avion") L.push([jet(k, seed, side), -62, 0.1, 0.84]); else if (who === "patos") L.push([flock(k, seed, side), -40, 0.1, 0.83]);
  const place = (c: THREE.PerspectiveCamera, t: number, sun?: THREE.Vector3 | null) => { const su = sun ? sun.clone().multiplyScalar(200).add(c.position).project(c).x : 9, at = (s: number, a: number) => (s < 0 ? -a : a - 0.33); L.forEach(([go, Z, a, v, still]) => { const s = still && Math.abs(su - at(side, a)) < 0.42 && Math.abs(su - at(-side, a)) >= 0.42 ? -side : side, x = still ? at(s, a) : s * a; go(t, spot(c, Math.sign(x) || 1, Z, Math.abs(x), v)); }); };
  k.ups.push((t: number) => place(cam, t)); k.s.userData.guest = place;
}
