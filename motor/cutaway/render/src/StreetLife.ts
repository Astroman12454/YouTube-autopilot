/** LA CALLE Y EL CAMPO, CON VIDA (25-12-2026, repaso de los fondos uno a uno). En un exterior se movían las nubes, los pájaros y las hojas; a la altura de los ojos no pasaba nada en todo el plano.
 *  Aquí está lo que pasa por detrás de los personajes en cualquier serie: coches por la calle del fondo, mariposas en el césped, una ardilla que cruza a saltitos, luciérnagas de noche y un globo que
 *  va despacio por el cielo. Todo lejos, pequeño y con su hueco: los coches solo van por un carril en el que no hay nada (se mide) y que se ve de verdad desde la cámara; nada pasa por delante de nadie.
 *  Función pura del tiempo. */
import * as THREE from "three";
import { anyCar, slab, softShape } from "./Cars";
type O = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const rnd = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const pick = <V,>(L: V[], s: number): V => L[((Math.floor(s) % L.length) + L.length) % L.length];
const STREET = /\b(street|downtown|city|town|parking|lot|gas station|storefronts?|shops?|road|highway|suburb|neighborhood|bus stop|mall|plaza|sidewalk|drive.?thru|curb|motel|diner|car ?wash|taxi|avenue|alley|block|crosswalk)\b/i;
const NEVER = /\b(moon|space|mars|orbit|war|battle|trench|desert|canyon|beach|ocean|sea|lake|island|pool|dock|pier|ship|cruise|boat|jungle|roof|rooftop|cloud|heaven|hell|arena|stadium|rodeo|field|court|castle|mountain|forest|woods|farm|barn|igloo|arctic|antarctica|underwater|pixel|mushroom|dream|runway|airport|festival|concert|parade|cemetery)\b/i;
const MEADOW = /\b(park|yard|garden|lawn|field|farm|picnic|meadow|suburb|neighborhood|golf|campground|camp|trail|countryside|orchard|porch|trailer|zoo|playground|cemetery|vineyard|ranch)\b/i;
const COLD = /snow|ski|ice\b|icy|winter|christmas|xmas|santa|blizzard|frozen|holiday/i, DARK = /\bnight|midnight|\b(1[12]|[1-5]) ?a\.?m\b|\bdark\b|moonlit|haunted|halloween/i;

export type LifeInfo = { cars: number | null; butterflies: number; squirrel: boolean; balloon: boolean };
type Solid = { b: THREE.Box3 };
const solids = (s: THREE.Object3D): Solid[] => { const out: Solid[] = []; s.updateMatrixWorld(true); s.traverse((o) => { if (!o.userData.kind || o.userData.plane || o.userData.kind === "road") return; const b = new THREE.Box3().setFromObject(o); if (!b.isEmpty()) out.push({ b }); }); return out; };
/** m a cada lado del centro que el carril tiene libres: a 24 m de fondo se ven ±5,5, y algo más en los planos de lado. */
export const LANE_HALF = 11;
/** Carril libre de punta a punta (|x| < `half`) que además se ve entre lo que hay delante; el más cercano. */
export function freeLane(boxes: THREE.Box3[], eye: THREE.Vector3, half = LANE_HALF, zs = [-9.5, -10.5, -11.5, -12.5, -13.5, -14.5, -15.5, -17, -18.5, -20, -22, -24]): number | null {
  for (const z of zs) {
    const lane = new THREE.Box3(new THREE.Vector3(-half, 0.05, z - 2.4), new THREE.Vector3(half, 1.8, z + 2.4)); if (boxes.some((b) => b.intersectsBox(lane))) continue;
    const D = eye.z - z, w = 0.16 * D; let seen = 0; for (let i = 0; i < 15; i++) { const p = new THREE.Vector3(-w + (2 * w * (i + 0.5)) / 15, 0.75, z), ray = new THREE.Ray(eye, p.clone().sub(eye).normalize()), L = eye.distanceTo(p), hit = new THREE.Vector3(); if (!boxes.some((b) => { const h = ray.intersectBox(b, hit); return !!h && h.distanceTo(eye) < L - 0.4; })) seen++; }
    if (seen >= 5) return z;
  }
  return null;
}
/** Calzada con su bordillo y sus rayas, y los coches que pasan por los dos carriles. */
function road(A: O, k: O, z: number, seed: number, paved: boolean, night: boolean, half: number) {
  const flat = (w: number, d: number, c: number, y: number, zz: number, x = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), A.T(c)); m.rotation.x = -Math.PI / 2; m.position.set(x, y, zz); m.receiveShadow = true; m.userData.plane = true; m.userData.noInk = true; k.s.add(m); return m; };
  flat(130, 5.0, paved ? 0x565b68 : 0x5c616e, 0.012, z); for (const s of [-1, 1]) flat(130, 0.2, 0xe8e6da, 0.02, z + s * 2.2); for (let x = -40; x <= 40; x += 3) flat(1.6, 0.26, 0xf2c23a, 0.024, z, x);
  const C = [0xd6402e, 0x3a86e0, 0xf2b52e, 0xf4f2ec, 0x3aa86a, 0x8a5cd6, 0xf0803a, 0x4ac0c8], L = half + 2.5;
  for (let i = 0; i < 3; i++) {   // dos en un sentido y uno en el otro; los del mismo carril, a la misma velocidad y separados media vuelta: nadie alcanza a nadie. Fuera de cuadro no están
    const dir = i === 1 ? -1 : 1, v = dir > 0 ? 7.4 + 1.6 * rnd(seed) : 8 + 1.8 * rnd(seed + 9), P = (2 * L) / v + (dir > 0 ? 6.5 : 4.5), off = i === 2 ? P / 2 : i ? 2.6 + 2 * rnd(seed + 4) : 1.2 * rnd(seed + 2), truck = i === 2 && seed % 3 === 0, q = k.car(pick(C, seed + i * 3), 0, z - dir * 1.15, dir > 0 ? Math.PI : 0, truck, truck ? undefined : anyCar(seed + i)); q.g.name = "coche que pasa"; q.g.userData.passing = true;
    if (night) for (const s of [-1, 1]) { const l = k.ball(0.1, 0xfff2b8, -1.98, 0.62, s * 0.5, q.body); l.material = A.T(0xfff2b8, 0.95); }
    k.ups.push((t: number) => { const c = (((t + off) % P) + P) % P, u = c * v - L; q.g.visible = u < L; q.g.position.x = u < L ? dir * u : dir * (70 + 14 * i); q.body.position.y = 0.02 * Math.abs(Math.sin(t * 9 + i)); q.body.rotation.z = 0.008 * Math.sin(t * 7 + i * 2); q.wheels.forEach((w: THREE.Object3D) => { w.rotation.y = t * v * 3; }); });
  }
}
/** Mariposa: dos alas con su borde que aletean y un paseo en ochos alrededor de su sitio. */
function butterfly(k: O, x: number, y: number, z: number, c: number, s: number) {
  const g = k.group(x, y, z); g.userData.air = true; g.userData.noInk = true; k.box(0.012, 0.075, 0.012, 0x2a2430, 0, 0, 0, 0.004, g);
  const wing = (d: number) => { const h = k.group(0, 0, 0, g); k.mesh(slab(softShape([[0, -0.03], [d * 0.05, -0.085, 0.02], [d * 0.085, -0.045, 0.02], [d * 0.07, 0.0, 0.012], [d * 0.12, 0.075, 0.025], [d * 0.055, 0.095, 0.025], [0, 0.03]]), 0.006, 0.002), c, 0, 0, 0, 0.007, h); k.ball(0.014, 0xfffaf0, d * 0.072, 0.052, 0.006, h).scale.z = 0.3; return h; }, a = wing(-1), b = wing(1);
  k.ups.push((t: number) => { const f = 0.35 + 0.85 * Math.abs(Math.sin(t * 8.5 + s)); a.rotation.y = f; b.rotation.y = -f; g.position.set(x + 0.34 * Math.sin(t * 0.74 + s) + 0.1 * Math.sin(t * 2.3 + s), y + 0.2 * Math.sin(t * 1.3 + s * 2) + 0.05 * Math.sin(t * 5.1), z + 0.22 * Math.sin(t * 1.48 + s)); g.rotation.set(-0.35, 0.5 * Math.cos(t * 0.74 + s), -0.2 * Math.cos(t * 0.74 + s)); });
}
/** Ardilla que cruza a saltitos por el césped del fondo, se para a mitad de camino, mira y sigue. */
function squirrel(k: O, z: number, seed: number) {
  const g = k.group(0, 0, z); g.userData.air = true; g.userData.kind = "critter"; const b = k.group(0, 0, 0, g), br = 0xb8703a, lt = 0xf2d2a2, body = k.ball(0.13, br, 0, 0.17, 0, b); body.scale.set(1.45, 1, 0.9); const hd = k.group(0.19, 0.28, 0, b); k.ball(0.095, br, 0, 0, 0, hd).scale.x = 1.15; k.ball(0.045, lt, 0.07, -0.025, 0, hd); k.ball(0.016, 0x1c1726, 0.118, -0.01, 0, hd); for (const s of [-1, 1]) { k.ball(0.032, br, -0.03, 0.095, s * 0.045, hd); k.ball(0.017, 0x1c1726, 0.055, 0.03, s * 0.07, hd); }
  const tail = k.group(-0.17, 0.16, 0, b); k.mesh(slab(softShape([[0, 0], [-0.16, 0.05, 0.06], [-0.24, 0.3, 0.1], [-0.12, 0.46, 0.08], [0.04, 0.36, 0.05], [-0.04, 0.2, 0.04]]), 0.1, 0.04), br, 0, 0, -0.05, 0.016, tail); const legs = [-0.1, 0.1].map((x) => { const l = k.group(x, 0.1, 0, b); for (const s of [-1, 1]) k.ball(0.042, br, 0, -0.055, s * 0.06, l); return l; });
  const P = 8 + 3 * rnd(seed), T0 = 2.6, HALF = 4.6, dir = seed % 2 ? 1 : -1, stop = (rnd(seed + 3) - 0.5) * 3;
  k.ups.push((t: number) => { const c = (t + P * rnd(seed + 5)) % P, a = HALF + stop, v = (2 * HALF) / T0, t1 = a / v, u = c < t1 ? c * v : c < t1 + 1.5 ? a : a + (c - t1 - 1.5) * v, on = u < 2 * HALF && !(c >= t1 && c < t1 + 1.5), h = on ? Math.abs(Math.sin(c * 11)) : 0; g.visible = u < 2 * HALF; g.position.x = dir * (u - HALF); g.rotation.y = dir > 0 ? 0 : Math.PI;
    b.position.y = 0.2 * h; b.rotation.z = on ? 0.3 * Math.cos(c * 11) * Math.sign(Math.sin(c * 11)) : 0.34; tail.rotation.z = on ? -0.3 - 0.3 * h : 0.12 * Math.sin(c * 14); hd.rotation.y = on ? 0 : 0.9 * Math.sin(c * 4.2); hd.rotation.z = on ? 0 : -0.3; legs.forEach((l, i) => { l.rotation.z = on ? (i ? -1 : 1) * 0.9 * h : 0; }); });
}
/** Luciérnagas de noche: puntitos que se encienden y se apagan. */
function fireflies(A: O, k: O, seed: number) {
  for (let i = 0; i < 9; i++) { const x = (rnd(seed + i * 3) - 0.5) * 6.4, y = 0.5 + 1.3 * rnd(seed + i * 5), z = -2.2 - 4.5 * rnd(seed + i * 7), m = k.ball(0.03, 0xe8ff8a, x, y, z); m.material = A.T(0xe8ff8a, 1); m.castShadow = false; m.userData.air = true; m.userData.noInk = true;
    k.ups.push((t: number) => { const b = Math.max(0, Math.sin(t * 1.7 + i * 2.3)); m.scale.setScalar(0.25 + 0.95 * b * b); m.position.set(x + 0.3 * Math.sin(t * 0.6 + i), y + 0.18 * Math.sin(t * 0.9 + i * 2), z); }); }
}
/** Globo aerostático a rayas que cruza el cielo muy despacio, por encima del titular. */
function balloon(k: O, seed: number, side: number, cam: THREE.PerspectiveCamera) {
  const eye = cam.position, d = new THREE.Vector3(side * 0.6, 0.76, 0.5).unproject(cam).sub(eye), Z = -52, at = eye.clone().addScaledVector(d, (Z - eye.z) / d.z);   // entre el borde de arriba y el titular, a un lado
  const g = k.group(at.x, at.y, Z); g.userData.air = true; g.userData.decor = true; const b = k.group(0, 0, 0, g), P = pick([[0xe0402e, 0xfff4dc], [0x3a86e0, 0xffd23a], [0xf0803a, 0x7a4ab0], [0x2fa86a, 0xfff4dc]], seed), n = 10, R = 1.25;
  for (let i = 0; i < n; i++) { const geo = new THREE.SphereGeometry(R, 5, 18, (i / n) * Math.PI * 2, (Math.PI * 2) / n + 0.01, 0, Math.PI * 0.9), p = geo.attributes.position; for (let j = 0; j < p.count; j++) if (p.getY(j) < 0) { const u = -p.getY(j) / R, q = 1 - 0.34 * u * u; p.setX(j, p.getX(j) * q); p.setZ(j, p.getZ(j) * q); p.setY(j, p.getY(j) * 1.28); } geo.computeVertexNormals(); k.mesh(geo, P[i % 2], 0, 0, 0, i ? 0 : 0.0, b); }
  k.cyl(0.36, 0.34, 0.16, P[0], 0, -1.62, 0, b, 16); for (const s of [-1, 1]) for (const z of [-1, 1]) k.cyl(0.014, 0.014, 0.62, 0x3a2a20, s * 0.2, -1.98, z * 0.2, b, 6); k.box(0.52, 0.36, 0.52, 0xa8703a, 0, -2.42, 0, 0.05, b); k.box(0.58, 0.07, 0.58, 0x6a4226, 0, -2.25, 0, 0.02, b);
  k.ups.push((t: number) => { g.position.x = at.x - side * 0.12 * t; g.position.y = at.y + 0.22 * Math.sin(t * 0.5 + seed); b.rotation.z = 0.05 * Math.sin(t * 0.7 + seed); b.rotation.y = 0.12 * t; });
}
/** Pone en un exterior lo que le toca. `text` = nombre y descripción del sitio; `surface` = de qué es el suelo. */
export function streetLife(A: O, k: O, p: { name: string; desc?: string; life?: boolean }, text: string, surface: string, seed: number, cam: { pos: [number, number, number] | undefined; stand: number }, view?: THREE.PerspectiveCamera): LifeInfo {
  const out: LifeInfo = { cars: null, butterflies: 0, squirrel: false, balloon: false }; if (p.life === false || !k.s || !k.ups) return out;
  const night = DARK.test(text), cold = COLD.test(text) || surface === "snow", eye = new THREE.Vector3(cam.pos?.[0] ?? 0, cam.pos?.[1] ?? 2, cam.pos?.[2] ?? cam.stand + 8.4), S = solids(k.s), boxes = S.map((q) => q.b);
  if (STREET.test(text) && !NEVER.test(text)) { const z = freeLane(boxes, eye); if (z !== null) { road(A, k, z, seed, surface === "paved", night, LANE_HALF); out.cars = z; } }
  const green = surface === "grass" || surface === "path" || (surface === "dirt" && MEADOW.test(text));
  if (green && !cold) {
    if (night) fireflies(A, k, seed);
    else { const C = [0xff9a3a, 0x5aa8f0, 0xffd84a, 0xf07ab8]; for (let i = 0; i < 3; i++) { const s = i % 2 ? 1 : -1, x = s * (1.15 + 0.75 * rnd(seed + i * 3)), z = -1.6 - 1.7 * rnd(seed + i * 5); butterfly(k, x, 0.75 + 0.7 * rnd(seed + i * 7), z, pick(C, seed + i), i * 2.1 + (seed % 7)); out.butterflies++; }
      if (seed % 5 < 3 && MEADOW.test(text)) for (const z of [-4.2, -4.8, -5.4, -6.0, -3.6, -6.8, -7.6]) { const lane = new THREE.Box3(new THREE.Vector3(-5, 0.02, z - 0.3), new THREE.Vector3(5, 0.7, z + 0.3)); if (boxes.some((b) => b.intersectsBox(lane))) continue; squirrel(k, z, seed); out.squirrel = true; break; } }
  }
  if (!night && !cold && !/\b(rain|storm|hurricane|tornado|moon|space|mars|underwater|war|battle|heaven|hell|sunset|alien)\b/i.test(text) && seed % 4 === 1 && view) { balloon(k, seed >> 2, -1, view); out.balloon = true; }
  return out;
}
