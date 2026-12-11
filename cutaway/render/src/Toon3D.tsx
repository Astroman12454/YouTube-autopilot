// Escenarios 3D de dibujos animados para el humor (Luis, 11-12-2026: «el personaje en 2D y los paisajes y objetos en 3D de dibujos»).
// Three.js con sombreado «toon» (3 tonos planos), contorno negro por casco invertido y sombras arrojadas. El cielo es el SVG de
// El cielo de ComedySets queda detrás de este lienzo transparente. El encuadre se calcula a partir de t.
import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const W = 1080, H = 1920, Q = 0.5;
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ------------------------------------------------------------------ material toon + contorno
let GRAD: THREE.DataTexture | null = null;
const grad = () => {
  if (!GRAD) { GRAD = new THREE.DataTexture(new Uint8Array([110, 110, 110, 255, 190, 190, 190, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat); GRAD.minFilter = GRAD.magFilter = THREE.NearestFilter; GRAD.needsUpdate = true; }
  return GRAD;
};
const mats = new Map<string, THREE.Material>();
const T = (c: number, emissive = 0) => { const k = `${c}-${emissive}`; if (!mats.has(k)) mats.set(k, new THREE.MeshToonMaterial({ color: c, gradientMap: grad(), emissive: emissive ? c : 0x000000, emissiveIntensity: emissive })); return mats.get(k)!; };
const OUTS = new Map<number, THREE.Material>();
const OUT = (w: number) => {
  if (!OUTS.has(w)) {
    const m = new THREE.MeshBasicMaterial({ color: 0x1d1d22, side: THREE.BackSide });
    m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <begin_vertex>", `vec3 transformed = position + normal * ${w.toFixed(4)};`); };
    OUTS.set(w, m);
  }
  return OUTS.get(w)!;
};

class Kit {
  s = new THREE.Scene();
  ups: ((t: number) => void)[] = [];
  mesh(g: THREE.BufferGeometry, c: number, x: number, y: number, z: number, line = 0.035, parent: THREE.Object3D = this.s, em = 0) {
    const m = new THREE.Mesh(g, T(c, em)); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    if (line > 0) m.add(new THREE.Mesh(g, OUT(line)));
    parent.add(m); return m;
  }
  box(w: number, h: number, d: number, c: number, x: number, y: number, z: number, r = 0.08, p?: THREE.Object3D) { return this.mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), c, x, y, z, 0.035, p); }
  ball(r: number, c: number, x: number, y: number, z: number, p?: THREE.Object3D) { return this.mesh(new THREE.SphereGeometry(r, 24, 16), c, x, y, z, 0.035, p); }
  cyl(r1: number, r2: number, h: number, c: number, x: number, y: number, z: number, p?: THREE.Object3D, seg = 20) { return this.mesh(new THREE.CylinderGeometry(r1, r2, h, seg), c, x, y, z, 0.03, p); }
  /** Construye `fn` dentro de un grupo escalado `f` (posiciones incluidas): así los decorados se hacen a tamaño real y se alejan solos. */
  zone(f: number, fn: () => void) {
    const real = this.s, G = new THREE.Group(); real.add(G); this.s = G as unknown as THREE.Scene;
    try { fn(); } finally { this.s = real; } G.scale.setScalar(f); G.userData.zone = true; return G;
  }
  group(x = 0, y = 0, z = 0, p: THREE.Object3D = this.s) { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; }
  ground(c: number, y = 0, w = 400, d = 400, z = -60) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), T(c)); m.rotation.x = -Math.PI / 2; m.position.set(0, y, z); m.receiveShadow = true; m.userData.plane = true; this.s.add(m); return m; }
  light(sun = 0xfff1d6, amb = 0xbcd6ff, gnd = 0x6a7a4a, x = 6, y = 10, z = 6, k = 2.2) {
    this.s.add(new THREE.HemisphereLight(amb, gnd, 1.3));
    const d = new THREE.DirectionalLight(sun, k); d.position.set(x, y, z); d.castShadow = true; d.shadow.mapSize.set(1024, 1024);
    const c = d.shadow.camera; c.left = -14; c.right = 14; c.top = 14; c.bottom = -14; c.near = 1; c.far = 50; d.shadow.bias = -0.0008; d.shadow.radius = 2;
    this.s.add(d);
  }
  // ---- piezas de dibujos
  tree(x: number, z: number, s = 1, c = 0x4caf50, i = 0) {
    const g = this.group(x, 0, z); g.scale.setScalar(s); g.userData.kind = "tree";
    this.cyl(0.14, 0.2, 1.2, 0x8a5a32, 0, 0.6, 0, g);
    const top = this.group(0, 1.2, 0, g);
    this.ball(0.75, c, 0, 0.55, 0, top); this.ball(0.55, c, -0.5, 0.25, 0.1, top); this.ball(0.55, c, 0.5, 0.3, -0.05, top); this.ball(0.45, c, 0.05, 1.05, 0, top);
    this.ups.push((t) => { top.rotation.z = 0.04 * Math.sin(t * 1.4 + i); top.rotation.x = 0.02 * Math.sin(t * 1.1 + i); });
    return g;
  }
  pine(x: number, z: number, s = 1, c = 0x2e8b4a, i = 0) {
    const g = this.group(x, 0, z); g.scale.setScalar(s); g.userData.kind = "tree";
    this.cyl(0.12, 0.16, 0.8, 0x7a4a2a, 0, 0.4, 0, g);
    const top = this.group(0, 0.6, 0, g);
    [0, 1, 2].forEach((k) => this.mesh(new THREE.ConeGeometry(0.9 - k * 0.22, 1.1, 10), c, 0, 0.5 + k * 0.62, 0, 0.035, top));
    this.ups.push((t) => { top.rotation.z = 0.03 * Math.sin(t * 1.3 + i); });
  }
  house(x: number, z: number, wall: number, roof: number, ry = 0, s = 1, chimney = false) {
    const g = this.group(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); g.userData.kind = "house";
    this.box(2.6, 1.8, 2.2, wall, 0, 0.9, 0, 0.1, g);
    const shape = new THREE.Shape(); shape.moveTo(-1.55, 0); shape.lineTo(0, 1.25); shape.lineTo(1.55, 0); shape.lineTo(-1.55, 0);
    const rg = new THREE.ExtrudeGeometry(shape, { depth: 2.6, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 }); rg.translate(0, 0, -1.3);
    this.mesh(rg, roof, 0, 1.8, 0, 0.03, g);
    this.box(0.5, 0.9, 0.08, 0x8a4a2a, 0.0, 0.45, 1.12, 0.04, g);
    [-0.8, 0.8].forEach((wx) => { this.box(0.55, 0.5, 0.06, 0x9fd8ff, wx, 1.1, 1.12, 0.04, g); this.box(0.7, 0.08, 0.14, 0xffffff, wx, 0.82, 1.14, 0.03, g); });
    this.box(1.6, 0.12, 0.7, 0xd8d0c0, 0, 0.06, 1.45, 0.04, g);
    if (chimney) this.box(0.36, 0.9, 0.36, 0xa04a3a, 0.8, 2.6, -0.3, 0.05, g);
    return g;
  }
  car(c: number, x: number, z: number, ry = 0, truck = false) {
    const g = this.group(x, 0, z); g.rotation.y = ry;
    const body = this.group(0, 0, 0, g);
    // escala real (norma común): turismo 4,3 × 1,8 × 1,45 m; pick-up 5,2 × 1,9 × 1,9 m
    g.userData.kind = "car";
    if (truck) { this.box(1.9, 1.3, 1.9, c, 1.4, 1.05, 0, 0.2, body); this.box(3.2, 0.75, 1.9, c, -1.05, 0.78, 0, 0.12, body); this.box(1.0, 0.5, 1.92, 0x9fd8ff, 1.55, 1.38, 0, 0.08, body); }
    else { this.box(4.3, 0.7, 1.8, c, 0, 0.62, 0, 0.25, body); this.box(2.3, 0.58, 1.6, c, -0.2, 1.16, 0, 0.25, body); this.box(2.32, 0.4, 1.62, 0x9fd8ff, -0.2, 1.18, 0, 0.1, body); }
    const wheels: THREE.Object3D[] = [];
    const wx0 = truck ? 1.6 : 1.35;
    [[-wx0, 0.85], [wx0, 0.85], [-wx0, -0.85], [wx0, -0.85]].forEach(([wx, wz]) => { const w = this.cyl(0.36, 0.36, 0.26, 0x2a2a2e, wx, 0.36, wz, g, 16); w.rotation.x = Math.PI / 2; wheels.push(w); });
    return { g, body, wheels };
  }
  fence(x0: number, x1: number, z: number) { for (let x = x0; x <= x1; x += 0.45) this.box(0.14, 0.7, 0.06, 0xffffff, x, 0.35, z, 0.03); this.box(x1 - x0 + 0.3, 0.08, 0.05, 0xffffff, (x0 + x1) / 2, 0.5, z + 0.04, 0.02); }
  flag(x: number, z: number, h = 3) {
    this.cyl(0.04, 0.05, h, 0xb8bcc4, x, h / 2, z); this.ball(0.08, 0xf2c84a, x, h + 0.05, z);
    const geo = new THREE.PlaneGeometry(1.2, 0.7, 16, 6); const base = geo.attributes.position.array.slice() as Float32Array;
    const cvs = document.createElement("canvas"); cvs.width = 128; cvs.height = 72; const c = cvs.getContext("2d")!;
    for (let i = 0; i < 7; i++) { c.fillStyle = i % 2 ? "#fff" : "#d6262e"; c.fillRect(0, i * 72 / 7, 128, 72 / 7 + 1); }
    c.fillStyle = "#2a3f8a"; c.fillRect(0, 0, 54, 40); c.fillStyle = "#fff"; for (let i = 0; i < 12; i++) c.fillRect(6 + (i % 4) * 12, 6 + Math.floor(i / 4) * 12, 4, 4);
    const tex = new THREE.CanvasTexture(cvs); tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ map: tex, gradientMap: grad(), side: THREE.DoubleSide })); m.position.set(x + 0.6, h - 0.4, z); m.castShadow = true; this.s.add(m);
    this.ups.push((t) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const bx = base[i * 3]; const k = (bx + 0.6) / 1.2; p.setZ(i, 0.16 * k * Math.sin(t * 5 - bx * 4)); p.setY(i, base[i * 3 + 1] - 0.05 * k * k); } p.needsUpdate = true; geo.computeVertexNormals(); });
  }
  fire(x: number, z: number, s = 1, i = 0) {
    const g = this.group(x, 0, z); g.scale.setScalar(s);
    const drop = (r: number, h: number) => new THREE.LatheGeometry([...Array(13)].map((_, j) => { const u = j / 12; return new THREE.Vector2(r * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.25)), 0.9) * (1 - u * 0.75) + 0.001, h * u); }), 14);
    const a = this.mesh(drop(0.5, 1.5), 0xff5a14, 0, 0, 0, 0.035, g, 0.75);
    const b = this.mesh(drop(0.3, 0.95), 0xffd23a, 0, 0, 0.18, 0.0, g, 0.9);
    const c2 = this.mesh(drop(0.28, 0.9), 0xff8a1a, 0.42, 0, -0.1, 0.03, g, 0.8);
    this.ups.push((t) => { const k = 1 + 0.22 * Math.sin(t * 13 + i * 2) + 0.1 * Math.sin(t * 29 + i); a.scale.set(1 + 0.08 * Math.sin(t * 17 + i), k, 1); b.scale.set(1, 2 - k, 1); c2.scale.set(1, 0.8 + 0.3 * Math.sin(t * 11 + i * 3), 1); a.rotation.z = 0.12 * Math.sin(t * 7 + i); c2.rotation.z = -0.2 + 0.1 * Math.sin(t * 9 + i); });
    return g;
  }
  smoke(x: number, y: number, z: number, c = 0x8a8a8a, i = 0) {
    const puffs = [0, 1, 2, 3, 4].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), new THREE.MeshToonMaterial({ color: c, gradientMap: grad(), transparent: true })); m.userData.air = true; this.s.add(m); return m; });
    this.ups.push((t) => puffs.forEach((m, k) => { const p = (t * 0.25 + k / 5 + i * 0.13) % 1; m.position.set(x + 1.2 * p, y + 3.2 * p, z); m.scale.setScalar(0.4 + 1.3 * p); (m.material as THREE.MeshToonMaterial).opacity = 0.85 * (1 - p); }));
  }
}

type Built = { s: THREE.Scene; cam: THREE.PerspectiveCamera; ups: ((t: number) => void)[]; base: THREE.Vector3; look: THREE.Vector3; name: string };

// ------------------------------------------------------------------ cámara y normas comunes de tamaño (cutaway/engine/world_rules.py)
// Una sola definición de cámara por escenario: la usan el render 3D y la colocación del personaje 2D, así Earl está DENTRO del mundo:
// pisa el suelo a la profundidad `stand` y mide lo que mide una persona (1,8 m) junto a casas y coches de tamaño real.
type CamDef = { pos: [number, number, number]; look: [number, number, number]; fov: number; stand: number; orbit?: number };
const CAMS: Record<string, CamDef> = {
  toon_suburb: { pos: [0, 3.0, 11], look: [0, 2.1, 0], fov: 42, stand: 1.1 },
  toon_river: { pos: [0, 4.2, 11.5], look: [0, 1.6, -3], fov: 42, stand: 0.2 },
  toon_nursery: { pos: [0, 2.6, 8.5], look: [0, 1.7, -1.5], fov: 44, stand: 0.6, orbit: 0.9 },
  toon_corn: { pos: [0, 3.2, 11], look: [0, 2.0, -2], fov: 42, stand: 0.0 },
  toon_cornroad: { pos: [0, 3.2, 11], look: [0, 2.0, -2], fov: 42, stand: 1.4 },
  toon_driveway: { pos: [0, 3.0, 11], look: [-1, 2.1, 0], fov: 42, stand: 1.1 },
  toon_locked: { pos: [0, 3.0, 11], look: [-1, 2.1, 0], fov: 42, stand: 1.1, orbit: 1.0 },
  toon_airport: { pos: [0, 3.0, 11], look: [0, 2.0, -2], fov: 42, stand: 0.6 },
  toon_whitehouse: { pos: [0, 3.5, 26], look: [0, 6, -36], fov: 42, stand: 0.0 },
  toon_launch: { pos: [0, 4, 16], look: [0, 12, -26], fov: 48, stand: 0.6 },
  toon_liftoff: { pos: [0, 4, 16], look: [0, 16, -26], fov: 50, stand: 0.6, orbit: 1.0 },
  toon_living: { pos: [0, 2.6, 8.5], look: [0, 1.6, -1.5], fov: 44, stand: 0.6, orbit: 0.9 },
  toon_highway: { pos: [0, 2.8, 10], look: [0, 1.8, -4], fov: 42, stand: 1.0, orbit: 1.2 },
  toon_forest: { pos: [0, 3.0, 11], look: [0, 2.2, -3], fov: 42, stand: 1.0 },
};
/** Dirección del sol de cada escenario (la misma que su k.light): el personaje 2D se sombrea y proyecta sombra igual que el 3D. */
const SUN: Record<string, [number, number, number]> = {
  toon_suburb: [6, 10, 6], toon_river: [-6, 9, 5], toon_nursery: [3, 9, 7], toon_corn: [-5, 10, 6], toon_airport: [6, 10, 6],
  toon_driveway: [6, 10, 6], toon_locked: [6, 10, 6], toon_cornroad: [-5, 10, 6],
  toon_whitehouse: [6, 10, 6], toon_launch: [-6, 8, 6], toon_liftoff: [-6, 8, 6], toon_living: [4, 9, 6], toon_highway: [6, 10, 6], toon_forest: [4, 10, 4],
};
export const sunOf = (name: string) => SUN[name] ?? SUN.toon_suburb;
export const PERSON_M = 1.8, MAX_PERSON_FRAC = 0.25;   // = world_rules.py: persona de 1,8 m y nunca más de 1/4 del alto de pantalla
const camDef = (name: string) => CAMS[name] ?? CAMS.toon_suburb;
// Plano por beat (norma de ritmo: composición nueva cada ≤ 4,5 s): cada cambio de titular mueve la cámara a otro sitio a la misma
// distancia (de lado o más baja), así Earl sigue al 33 % y el fondo cambia de verdad. [desplazamiento x, desvío de la mirada x, altura]
const SHOTS: [number, number, number][] = [[0, 0, 0], [3.2, 1.0, 0], [-3.2, -1.0, 0], [1.6, 0.4, -0.5]];
function poseCamera(c: THREE.PerspectiveCamera, d: CamDef, t: number, dy = 0, shot = 0) {
  const [sx, lx, sy] = SHOTS[((shot % SHOTS.length) + SHOTS.length) % SHOTS.length];
  c.fov = d.fov; c.aspect = W / H; c.near = 0.1; c.far = 200;
  c.position.set(d.pos[0] + sx + (d.orbit ?? 2.2) * 0.5 * Math.sin(t * 0.35), Math.max(0.6, d.pos[1] + dy + sy) + 0.15 * Math.sin(t * 0.5), d.pos[2] - 1.2 * Math.min(1, t / 5));
  c.lookAt(new THREE.Vector3(d.look[0] + lx, d.look[1] + dy + sy * 0.5, d.look[2])); c.updateProjectionMatrix(); c.updateMatrixWorld();
}
/** Personaje más grande (Luis, 11-12-2026: «lo veo muy pequeño»): se acerca a la cámara (sigue midiendo 1,8 m junto a casas y coches)
 *  y la cámara baja o sube para que sus pies sigan en y ≈ FEET_Y (encima de los subtítulos). Devuelve profundidad y ajuste de altura. */
export const FEET_Y = 1480;
const FIT = new Map<string, { Z: number; dy: number }>();
function fitPerson(name: string, frac: number) {
  const key = `${name}|${frac}`; const hit = FIT.get(key); if (hit) return hit;
  const d = camDef(name); let Z = d.stand, dy = 0;
  for (let it = 0; it < 4; it++) {
    poseCamera(PCAM, d, 0, dy);
    const hAt = (z: number) => toScreen(new THREE.Vector3(0, 0, z)).y - toScreen(new THREE.Vector3(0, PERSON_M, z)).y;
    let lo = d.stand, hi = d.pos[2] - 2.5;
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (hAt(m) < frac * H) lo = m; else hi = m; }
    Z = lo;
    let a = 0.6 - d.pos[1], b = 3;   // cámara nunca por debajo de 0,6 m
    for (let i = 0; i < 30; i++) { const m = (a + b) / 2; poseCamera(PCAM, d, 0, m); if (toScreen(new THREE.Vector3(0, 0, Z)).y < FEET_Y) a = m; else b = m; }
    dy = a;
  }
  const r = { Z, dy }; FIT.set(key, r); return r;
}
const PCAM = new THREE.PerspectiveCamera();
const toScreen = (v: THREE.Vector3) => { const p = v.clone().project(PCAM); return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H }; };
/** Dónde y de qué tamaño se dibuja una persona 2D en el escenario 3D: `fx` = posición horizontal pedida (0–1 del ancho, en el plano de partida).
 *  Devuelve pies en pantalla (x, y) y alto en píxeles de 1,8 m, limitado a 1/4 de la pantalla. */
export function personWorld(name: string, fx: number, frac?: number, t = 0, shot = 0) {
  const d = camDef(name), f = frac ? fitPerson(name, frac) : { Z: d.stand, dy: 0 };
  poseCamera(PCAM, d, 0, f.dy);
  let a = toScreen(new THREE.Vector3(0, 0, f.Z)).x, b = toScreen(new THREE.Vector3(1, 0, f.Z)).x;
  let X = (fx * W - a) / (b - a);
  // nunca fuera del encuadre aunque la cámara gire (misma regla que el 2D): el cuerpo entero dentro de la pantalla
  poseCamera(PCAM, d, t, f.dy, shot);
  a = toScreen(new THREE.Vector3(0, 0, f.Z)).x; b = toScreen(new THREE.Vector3(1, 0, f.Z)).x;
  const h = toScreen(new THREE.Vector3(X, 0, f.Z)).y - toScreen(new THREE.Vector3(X, PERSON_M, f.Z)).y, m = 0.32 * h + 40;
  const sx = a + X * (b - a); if (sx < m) X = (m - a) / (b - a); else if (sx > W - m) X = (W - m - a) / (b - a);
  return { X, Z: f.Z };
}

export function personOnSet(name: string, t: number, fx: number, frac?: number, shot = 0): { x: number; y: number; h: number } {
  const d = camDef(name);
  const f = frac ? fitPerson(name, frac) : { Z: d.stand, dy: 0 }, Z = f.Z;
  poseCamera(PCAM, d, 0, f.dy);
  const a = toScreen(new THREE.Vector3(0, 0, Z)).x, b = toScreen(new THREE.Vector3(1, 0, Z)).x;
  const X = (fx * W - a) / (b - a);   // x del mundo que en el plano de partida cae en fx
  poseCamera(PCAM, d, t, f.dy, shot);
  const feet = toScreen(new THREE.Vector3(X, 0, Z)), head = toScreen(new THREE.Vector3(X, PERSON_M, Z));
  const h = Math.min(feet.y - head.y, (frac ?? MAX_PERSON_FRAC) * H);
  // nunca sale del encuadre cuando la cámara gira: su cuerpo (≈ 0,45 × alto de ancho) cabe siempre en pantalla
  const m = 0.32 * h + 40;
  return { x: Math.min(W - m, Math.max(m, feet.x)), y: feet.y, h };
}

function camera(k: Kit, name: string): Built {
  const cam = new THREE.PerspectiveCamera(42, W / H, 0.1, 200);
  const d = camDef(name);
  // Norma común: todo lo que se apoya toca el suelo. Cada pieza suelta del escenario debe tener su punto más bajo en y ≈ 0
  // (las que van sobre otra cosa o vuelan se marcan con userData.air). Si no, el render se para aquí con el nombre del escenario.
  k.s.updateMatrixWorld(true);
  // Apoyo: toca el suelo (y ≈ 0), o toca algo que ya está apoyado (tejado sobre la casa, tablero sobre los pilares, camión sobre el puente).
  const items = k.s.children.flatMap((o) => (o.userData.zone ? o.children : [o])).filter((o) => (o instanceof THREE.Mesh || o instanceof THREE.Group) && !o.userData.air && !o.userData.plane)
    .map((o) => ({ o, b: new THREE.Box3().setFromObject(o), ok: false })).filter((x) => !x.b.isEmpty());
  items.forEach((x) => { x.ok = x.b.min.y <= 0.03; });
  for (let changed = true; changed;) {
    changed = false;
    for (const x of items) if (!x.ok && items.some((y) => y.ok && y.b.clone().expandByScalar(0.03).intersectsBox(x.b))) { x.ok = true; changed = true; }
  }
  // Norma común (escala real): cada pieza marcada mide lo que mide de verdad junto a una persona de 1,8 m (si no, el render se para).
  const REAL: Record<string, [number, number]> = { car: [1.2, 2.2], house: [4.5, 12], tree: [3.5, 30] };
  k.s.traverse((o) => { const r = REAL[o.userData.kind as string]; if (!r) return; const h = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()).y;
    if (h < r[0] || h > r[1]) throw new Error(`${name}: ${o.userData.kind} de ${h.toFixed(2)} m de alto (real: ${r[0]}–${r[1]} m)`); });
  const loose = items.filter((x) => !x.ok);
  if (loose.length) throw new Error(`${name}: ${loose.length} objeto(s) flotando, p. ej. a ${loose[0].b.min.y.toFixed(2)} m del suelo en x=${loose[0].b.min.x.toFixed(1)}`);
  // El personaje 2D se dibuja encima del 3D: nada puede quedar delante de él (si no, una valla le «atravesaría»).
  let front = items.find((x) => x.b.max.z > d.stand - 0.25 && x.b.min.x < 3.5 && x.b.max.x > -3.5 && x.b.max.y > 0.05);
  // también en movimiento (11-12-2026: un coche de la carretera pasó por delante de Earl): se simulan 40 s del escenario
  if (!front && k.ups.length) {
    for (let tt = 0; tt <= 40 && !front; tt += 0.5) {
      k.ups.forEach((u) => u(tt)); k.s.updateMatrixWorld(true);
      front = items.map((x) => ({ ...x, b: new THREE.Box3().setFromObject(x.o) })).find((x) => !x.b.isEmpty() && x.b.max.z > d.stand - 0.25 && x.b.min.x < 3.5 && x.b.max.x > -3.5 && x.b.max.y > 0.05 && x.b.min.y < 2.5);
    }
    k.ups.forEach((u) => u(0)); k.s.updateMatrixWorld(true);
  }
  if (front) throw new Error(`${name}: hay un objeto delante del personaje (z ${front.b.max.z.toFixed(2)} ≥ ${d.stand} − 0,25 en x ${front.b.min.x.toFixed(1)}…${front.b.max.x.toFixed(1)})`);
  return { s: k.s, cam, ups: k.ups, base: new THREE.Vector3(...d.pos), look: new THREE.Vector3(...d.look), name } as Built;
}

// ------------------------------------------------------------------ escenarios
function suburb(v: "" | "driveway" | "locked" = ""): Built {
  const k = new Kit(); k.light();
  k.ground(0x7cc95a);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(80, 5.2), T(0x55585f)); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, -3.3); road.receiveShadow = true; road.userData.plane = true; k.s.add(road);
  for (let x = -20; x < 20; x += 2) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.12), T(0xffffff)); l.rotation.x = -Math.PI / 2; l.position.set(x, 0.02, -3.3); l.userData.plane = true; k.s.add(l); }
  const walk = new THREE.Mesh(new THREE.PlaneGeometry(80, 0.7), T(0xd8d4cc)); walk.rotation.x = -Math.PI / 2; walk.position.set(0, 0.015, -0.35); walk.receiveShadow = true; walk.userData.plane = true; k.s.add(walk);
  k.zone(2.2, () => {   // casas y árboles a tamaño real (puerta de 2 m)
  k.house(-3.8, -6.5, 0xf3e3c3, 0xc0392b, 0.25, 1, true); k.house(0.2, -7.2, 0xcfe3f5, 0x3f5a85, 0, 1.15); k.house(4.3, -6.5, 0xf6d0d6, 0x7a4a3a, -0.25);
  k.house(-9, -9, 0xe8f0c8, 0x8a3a2a, 0.3, 0.9); k.house(9, -9, 0xf0e0b0, 0x2a5a4a, -0.3, 0.9);
  [[-6.2, -5.2, 1.1], [2.3, -5.6, 0.9], [6.6, -5.0, 1.2], [-1.7, -9.5, 1.3], [7.5, -11, 1.4], [-7.5, -11, 1.4]].forEach(([x, z, s], i) => k.tree(x, z, s, [0x4caf50, 0x43a047, 0x5cbf5a][i % 3], i));
  });
  if (v) {   // entrada de casa con el coche eléctrico de Earl (vídeo del coche que solo va a Ohio)
    k.fence(1.6, 8, 0.2);
    flat(k, 0xbdb8ae, 3.4, 3.6, -1.4, 0.018, -1.6);
    const ev = k.car(0xf4f4f4, -1.4, -1.9, 0.12);
    k.box(2.0, 0.05, 1.5, 0x1d1d22, -0.2, 1.47, 0, 0.02, ev.body);   // techo de cristal negro
    const lights = [0.8, -0.8].map((z) => k.box(0.06, 0.14, 0.4, 0xffffff, 2.16, 0.75, z, 0.02, ev.body));
    k.ups.push((t) => lights.forEach((l) => { const on = v === "driveway" ? Math.sin(t * 5) > 0 : true; l.material = T(on ? 0x9ad6ff : 0xdddddd, on ? 0.9 : 0); }));
    if (v === "locked") {
      k.ups.push((t) => { ev.body.rotation.z = 0.035 * Math.sin(t * 22); ev.body.rotation.x = 0.03 * Math.sin(t * 17); });   // la música a todo volumen lo hace temblar
      const notes = [...Array(6)].map((_, i) => { const g = k.group(0, 0, 0); g.userData.air = true;
        k.ball(0.12, 0x1d1d22, 0, 0, 0, g).scale.set(1.2, 0.9, 0.6); k.box(0.03, 0.45, 0.03, 0x1d1d22, 0.12, 0.22, 0, 0.01, g); if (i % 2) k.box(0.22, 0.05, 0.03, 0x1d1d22, 0.22, 0.44, 0, 0.01, g); return g; });
      k.ups.push((t) => notes.forEach((g, i) => { const p = (t * 0.6 + i / 6) % 1; g.position.set(-1.4 + (i - 2.5) * 0.5 + 0.4 * Math.sin(t * 3 + i), 1.6 + 3 * p, -1.9); g.rotation.z = 0.4 * Math.sin(t * 4 + i); g.scale.setScalar(p < 0.1 ? p * 10 : 1); }));
    }
  } else k.fence(-6, 6, 0.2);
  k.flag(-4.2, -0.2, 2.6);
  const mb = k.group(4.6, 0, 0.6); k.cyl(0.05, 0.05, 1.0, 0x8a5a32, 0, 0.5, 0, mb); k.box(0.5, 0.36, 0.3, 0x3a4a9a, 0, 1.1, 0, 0.14, mb);
  const cars = [k.car(0xe74c3c, 0, -4.5, 0), k.car(0x2e86de, 0, -2.1, Math.PI, true), k.car(0xf1c40f, 0, -4.5, 0)];
  k.ups.push((t) => cars.forEach((c, i) => { const span = 60, dir = i === 1 ? -1 : 1; const p = ((t * 6 + i * 20) % span) - span / 2; c.g.position.x = dir * p; c.body.position.y = 0.02 * Math.sin(t * 18 + i); c.wheels.forEach((w) => (w.rotation.y = t * 9 * dir)); }));
  return camera(k, v === "locked" ? "toon_locked" : v ? "toon_driveway" : "toon_suburb");
}

function river(): Built {
  const k = new Kit(); k.light(0xffe2b0, 0xd8c8a8, 0x5a4a2a, -6, 9, 5, 2.0);
  k.ground(0xa08c5c);
  // río ancho entre la orilla de Earl (z > -0.5) y la de las fábricas (z < -9)
  const water = new THREE.Mesh(new THREE.PlaneGeometry(80, 8.5, 60, 10), T(0x4a6a5e)); water.rotation.x = -Math.PI / 2; water.position.set(0, 0.14, -4.8); water.receiveShadow = true; water.userData.plane = true; k.s.add(water);
  const wb = water.geometry.attributes.position.array.slice() as Float32Array;
  k.ups.push((t) => { const p = water.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.06 * Math.sin(t * 2 + wb[i * 3] * 0.8 + wb[i * 3 + 1])); p.needsUpdate = true; });
  // manchas de aceite y llamas sobre el agua
  [...Array(9)].forEach((_, i) => { const x = -7 + i * 1.75 + 0.6 * rnd(i), z = -1.8 - rnd(i + 4) * 5.5; const o = new THREE.Mesh(new THREE.CircleGeometry(0.9, 18), T(0x2a2a3a)); o.rotation.x = -Math.PI / 2; o.position.set(x, 0.22, z); o.userData.plane = true; k.s.add(o); k.fire(x, z, 0.9 + 0.8 * rnd(i + 8), i); });
  k.box(40, 0.4, 0.6, 0x8a7a4a, 0, 0.1, -0.4, 0.1);   // borde de la orilla
  // fábricas al otro lado, más lejos
  const B = -16, BY = 2.6;
  k.zone(2.5, () => {   // fábricas y puente a tamaño real
  [[-6, -13, 0x9a6a5a], [-0.5, -14.5, 0x8a6a62], [5.5, -13, 0xa07a62]].forEach(([x, z, c], i) => {
    const X = x as number, Z = z as number;
    k.box(4, 2.8, 2.4, c as number, X, 1.4, Z, 0.1);
    k.box(4.2, 0.4, 2.6, 0x6a4a3a, X, 2.95, Z, 0.08);
    [0, 1, 2].forEach((w) => k.box(0.6, 0.5, 0.06, Math.sin(i + w) > 0 ? 0xffd86b : 0xc9b28a, X - 1.2 + w * 1.2, 1.6, Z + 1.22, 0.04));
    k.cyl(0.4, 0.5, 6, 0x6a5048, X + 1.4, 3, Z - 0.4);
    [4.6, 5.3].forEach((y) => k.cyl(0.52, 0.52, 0.22, 0xd6262e, X + 1.4, y, Z - 0.4));
    k.smoke(X + 1.4, 6.1, Z - 0.4, 0x55555a, i);
  });
  // puente de celosía al fondo
  k.box(60, 0.3, 1.2, 0x5a5e66, 0, BY, B, 0.05);
  for (let x = -24; x < 24; x += 1.4) { const b = k.box(0.12, 1.6, 0.12, 0x5a5e66, x, BY + 0.85, B, 0.03); b.rotation.z = (Math.round(x / 1.4) % 2 ? 1 : -1) * 0.6; }
  k.box(60, 0.14, 1.0, 0x5a5e66, 0, BY + 1.6, B, 0.03);
  [-7, 0, 7].forEach((x) => k.box(0.7, BY, 0.7, 0x6a6e76, x, BY / 2, B, 0.06));
  });
  const truck = k.car(0xf1c40f, 0, B * 2.5, 0, true); truck.g.position.y = BY * 2.5 + 0.38; truck.g.userData.air = true;   // sobre el tablero (zona ×2,5)
  k.ups.push((t) => { truck.g.position.x = ((t * 6) % 80) - 40; truck.wheels.forEach((w) => (w.rotation.y = t * 8)); });
  [0, 1].forEach((i) => { const b = k.box(0.8, 0.28, 0.55, 0x9a7a4a, 0, 0.12, -3 - i * 2, 0.08); k.ups.push((t) => { b.position.x = ((t * 0.7 + i * 7) % 18) - 9; b.rotation.y = 0.3 * Math.sin(t + i); b.rotation.z = 0.1 * Math.sin(t * 2 + i); }); });
  [[-6.4, 0.2, 2.0], [6.2, -0.2, 2.3]].forEach(([x, z, s], i) => k.tree(x, z, s, 0x6a8a3a, i));
  return camera(k, "toon_river");
}


// ------------------------------------------------------------------ más escenarios (11-12-2026: todo el humor en 3D de dibujos)
/** Cartel o pantalla con texto: plano con textura de lienzo (se apoya en la pieza que lo sostiene). */
function label(k: Kit, text: string[], w: number, h: number, bg: string, fg: string, x: number, y: number, z: number, ry = 0, glow = false) {
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = Math.round(512 * h / w); const c = cv.getContext("2d")!;
  c.fillStyle = bg; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = fg; c.textAlign = "center"; c.textBaseline = "middle";
  text.forEach((t, i) => { const fs = Math.min(cv.height / (text.length + 0.4), 900 / Math.max(4, t.length)); c.font = `900 ${fs}px Montserrat, Arial`; c.fillText(t, cv.width / 2, cv.height * (i + 0.5 + 0.2 * (text.length > 1 ? (i ? -0.1 : 0.1) : 0)) / text.length); });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glow ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }) : new THREE.MeshToonMaterial({ map: tex, gradientMap: grad() }));
  m.position.set(x, y, z); m.rotation.y = ry; k.s.add(m); return m;
}
const flat = (k: Kit, c: number, w: number, d: number, x: number, y: number, z: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), T(c)); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; m.userData.plane = true; k.s.add(m); return m; };

/** Paritorio: suelo de baldosa, pared con ventana (el río ardiendo fuera), cuna, monitor de latidos, fluorescente. */
function nursery(): Built {
  const k = new Kit(); k.light(0xffffff, 0xe8f4f0, 0xb8c8c0, 3, 9, 7, 1.6);
  flat(k, 0xe6e0d4, 40, 30, 0, 0, -6);
  for (let i = -10; i <= 10; i++) { const l = flat(k, 0xd2cabc, 0.04, 30, i * 0.9, 0.005, -6); l.receiveShadow = false; }
  k.box(14, 10, 0.3, 0xcfe6e0, 0, 5, -3.2, 0.05);                       // pared del fondo
  k.box(14, 0.3, 0.32, 0xa8c8c0, 0, 0.15, -3.0, 0.05);                    // zócalo
  [-5.5, 5.5].forEach((x) => k.box(0.3, 10, 8, 0xc4ddd6, x, 5, 0.8, 0.05));   // paredes laterales
  // ventana con el río ardiendo detrás
  k.box(2.8, 2.0, 0.2, 0x9a8a7a, 2.2, 2.6, -3.0, 0.06);
  label(k, [""], 2.4, 1.6, "#9fbcd2", "#000", 2.2, 2.6, -2.88);
  k.box(2.4, 0.5, 0.05, 0x6a6a3e, 2.2, 1.95, -2.86, 0.02);
  [1.4, 1.9, 2.4, 2.9].forEach((x, i) => { k.fire(x, -2.82, 0.32, i).position.y = 2.2; });
  [1.5, 2.6].forEach((x) => k.box(0.3, 0.6, 0.04, 0x6a5a5a, x, 2.75, -2.87, 0.02));
  k.box(0.08, 1.6, 0.06, 0x9a8a7a, 2.2, 2.6, -2.84, 0.02); k.box(2.4, 0.08, 0.06, 0x9a8a7a, 2.2, 2.6, -2.84, 0.02);
  // cuna con su cartel
  const crib = k.group(1.7, 0, -1.4);
  [[-0.7, -0.4], [0.7, -0.4], [-0.7, 0.4], [0.7, 0.4]].forEach(([x, z]) => k.cyl(0.04, 0.04, 0.9, 0xb8bcc4, x, 0.45, z, crib));
  k.box(1.5, 0.35, 0.9, 0xeaf6ff, 0, 0.95, 0, 0.04, crib); k.box(1.4, 0.12, 0.8, 0xbfe0ff, 0, 0.84, 0, 0.04, crib);
  for (let x = -0.65; x <= 0.65; x += 0.13) k.box(0.03, 0.4, 0.03, 0xffffff, x, 1.25, 0.44, 0.01, crib);
  k.box(1.5, 0.05, 0.05, 0xffffff, 0, 1.45, 0.44, 0.02, crib);
  label(k, ["BABY: EARL"], 0.8, 0.22, "#ffffff", "#d6262e", 1.7, 1.2, -0.94);
  // monitor de latidos con su pantalla viva
  const mon = k.group(-2.6, 0, -1.6); k.cyl(0.05, 0.05, 1.5, 0x9aa0a8, 0, 0.75, 0, mon); k.cyl(0.35, 0.35, 0.05, 0x9aa0a8, 0, 0.03, 0, mon); k.box(0.8, 0.6, 0.3, 0x2a2e36, 0, 1.75, 0, 0.06, mon);
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 160; const g2 = cv.getContext("2d")!; const tex = new THREE.CanvasTexture(cv);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.44), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.set(-2.6, 1.75, -1.44); k.s.add(scr);
  k.ups.push((t) => { g2.fillStyle = "#0b1a12"; g2.fillRect(0, 0, 256, 160); g2.strokeStyle = "#3aff7a"; g2.lineWidth = 6; g2.beginPath();
    for (let x = 0; x <= 256; x += 4) { const p = ((x / 256) * 3 + t * 1.6) % 1; const y = 90 - (p > 0.45 && p < 0.5 ? 60 : p > 0.5 && p < 0.55 ? -30 : 0); x ? g2.lineTo(x, y) : g2.moveTo(x, y); }
    g2.stroke(); g2.fillStyle = "#3aff7a"; g2.font = "900 34px Montserrat, Arial"; g2.fillText(String(118 + Math.round(6 * Math.sin(t))), 170, 40); tex.needsUpdate = true; });
  // fluorescente pegado a la pared del fondo, arriba
  k.box(3.2, 0.16, 0.3, 0xffffff, -0.6, 4.6, -2.9, 0.05);
  return camera(k, "toon_nursery");
}

/** Maizal: hileras de maíz que se mecen, granero rojo, silo, molino que gira y tractor lejos. */
function corn(follow = false): Built {
  const k = new Kit(); k.light(0xfff0c8, 0xcfe6ff, 0x8a6a3a, -5, 10, 6, 2.1);
  k.ground(0xb08c4e);
  const stalk = (x: number, z: number, i: number) => {
    const g = k.group(x, 0, z); const top = k.group(0, 0, 0, g);
    k.cyl(0.04, 0.06, 2.2, 0x6a8a2a, 0, 1.1, 0, top);
    [0.8, 1.3].forEach((y, j) => { const l = k.box(0.6, 0.05, 0.14, 0x7aa03a, (j ? -0.25 : 0.25), y, 0, 0.02, top); l.rotation.z = j ? 0.5 : -0.5; });
    k.mesh(new THREE.CapsuleGeometry(0.07, 0.3, 4, 8), 0xf2c84a, 0.09, 1.5, 0.05, 0.02, top);
    k.ups.push((t) => { top.rotation.z = 0.06 * Math.sin(t * 2 - x * 0.4 + i); });
  };
  let i = 0;
  for (let z = -1.6; z > -9; z -= 1.1) for (let x = -7; x <= 7; x += 1.0) { if (Math.abs(x - 3.4) < 1.5 && z < -4.5) continue; stalk(x + 0.3 * rnd(i), z, i++); }
  // granero y silo a la derecha
  k.zone(2.2, () => {   // granero, silo, molino y tractor a tamaño real
  const barn = k.group(3.6, 0, -7);
  k.box(3, 2.4, 2.6, 0xb8322a, 0, 1.2, 0, 0.08, barn);
  const sh = new THREE.Shape(); sh.moveTo(-1.7, 0); sh.lineTo(0, 1.3); sh.lineTo(1.7, 0); sh.lineTo(-1.7, 0);
  const rg = new THREE.ExtrudeGeometry(sh, { depth: 2.8, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }); rg.translate(0, 0, -1.4); k.mesh(rg, 0x8a2a22, 0, 2.4, 0, 0.03, barn);
  k.box(1.1, 1.4, 0.08, 0xffffff, 0, 0.7, 1.32, 0.03, barn);
  k.cyl(0.8, 0.8, 4.2, 0xc8ccd2, 2.4, 2.1, -0.2, barn); k.mesh(new THREE.SphereGeometry(0.82, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0x9aa0a8, 2.4, 4.2, -0.2, 0.03, barn);
  // molino
  const mill = k.group(-4.5, 0, -6);
  k.cyl(0.1, 0.22, 4.4, 0x8a8e96, 0, 2.2, 0, mill);
  const rot = k.group(0, 4.4, 0.25, mill);
  for (let b = 0; b < 8; b++) { const bl = k.box(0.9, 0.18, 0.04, 0xd8dce2, 0.5, 0, 0, 0.02, k.group(0, 0, 0, rot)); bl.parent!.rotation.z = (b / 8) * Math.PI * 2; }
  k.ball(0.14, 0x2a2a2e, 0, 0, 0.05, rot);
  k.ups.push((t) => { rot.rotation.z = t * 2; });
  // tractor lejos
  const tr = k.group(0, 0, -11); k.box(1.4, 0.7, 1.0, 0x3a8a3a, 0, 0.9, 0, 0.12, tr); k.box(0.7, 0.7, 0.9, 0x3a8a3a, -0.4, 1.6, 0, 0.1, tr);
  [[-0.5, 0.55, 0.55], [0.6, 0.35, 0.35]].forEach(([x, r]) => { [-0.55, 0.55].forEach((z) => { const w = k.cyl(r, r, 0.25, 0x2a2a2e, x, r, z, tr, 14); w.rotation.x = Math.PI / 2; }); });
  k.ups.push((t) => { tr.position.x = ((t * 1.2) % 24) - 12; });
  });
  if (follow) {   // el coche eléctrico de Earl le sigue despacio por el camino del maizal
    flat(k, 0x9a7a4a, 400, 2.4, 0, 0.015, -0.4);
    const ev = k.car(0xf4f4f4, -8, -0.4, 0); k.box(2.0, 0.05, 1.5, 0x1d1d22, -0.2, 1.47, 0, 0.02, ev.body);
    k.ups.push((t) => { ev.g.position.x = -4.6 + Math.min(t, 6) * 0.9; ev.wheels.forEach((w) => (w.rotation.y = Math.min(t, 6) * 3)); });
  }
  return camera(k, follow ? "toon_cornroad" : "toon_corn");
}

/** Aeropuerto: pista, terminal acristalada, torre con radar que gira y un avión que despega. */
function airport(): Built {
  const k = new Kit(); k.light();
  k.ground(0x8fbf6a);
  flat(k, 0x55585f, 80, 5, 0, 0.01, -3.5);
  for (let x = -20; x < 20; x += 3) flat(k, 0xffffff, 1.6, 0.18, x, 0.02, -3.5);
  flat(k, 0x6a6e76, 80, 2.4, 0, 0.012, -0.4);
  // terminal
  k.zone(3, () => {   // terminal y torre a tamaño real
  k.box(16, 2.6, 2.6, 0xdde2e8, 0, 1.3, -9, 0.08);
  k.box(16.4, 0.3, 3.0, 0xc8ccd2, 0, 2.75, -9, 0.06);
  for (let x = -7; x <= 7; x += 1.4) k.box(1.1, 1.2, 0.06, 0x8fcff8, x, 1.4, -7.68, 0.03);
  label(k, ["CLEVELAND · DEPARTURES"], 6, 0.5, "#dde2e8", "#1d1d22", 0, 2.35, -7.68);
  // torre de control
  const tw = k.group(6.5, 0, -10); k.cyl(0.5, 0.6, 6, 0xc8ccd2, 0, 3, 0, tw); k.cyl(1.3, 1.0, 1.0, 0x8fcff8, 0, 6.5, 0, tw); k.cyl(1.4, 1.4, 0.2, 0x5a5e66, 0, 7.1, 0, tw);
  const rad = k.group(0, 7.3, 0, tw); k.box(1.4, 0.3, 0.1, 0xe8e8e8, 0, 0.2, 0, 0.05, rad); k.cyl(0.05, 0.05, 0.3, 0x5a5e66, 0, 0, 0, rad);
  k.ups.push((t) => { rad.rotation.y = t * 2.5; });
  });
  // avión que despega (vuela de verdad: air)
  k.zone(7, () => {   // avión de pasajeros a tamaño real (~35 m)
  const pl = k.group(0, 0, -5); pl.userData.air = true;
  k.mesh(new THREE.CapsuleGeometry(0.5, 4.5, 6, 14), 0xffffff, 0, 0, 0, 0.035, pl).rotation.z = Math.PI / 2;
  k.box(1.4, 0.08, 6, 0x2a6ad6, -0.2, -0.1, 0, 0.04, pl); k.box(0.8, 1.2, 0.08, 0x2a6ad6, -2.4, 0.7, 0, 0.04, pl); k.box(0.6, 0.06, 2, 0x2a6ad6, -2.4, 0.1, 0, 0.03, pl);
  for (let x = -1.6; x <= 1.8; x += 0.45) k.ball(0.09, 0x9ad6ff, x, 0.15, 0.48, pl);
  k.ups.push((t) => { const p = (t * 0.16) % 1; pl.position.set(-14 + 30 * p, 0.6 + Math.max(0, p - 0.35) * 14, -5 - 4 * p); pl.rotation.z = p > 0.35 ? 0.18 : 0; });
  });
  // tractor de equipajes
  const bt = k.car(0xf1c40f, 0, -1.4, 0, true); bt.g.scale.setScalar(0.8);
  k.ups.push((t) => { bt.g.position.x = ((t * 2.2) % 26) - 13; bt.wheels.forEach((w) => (w.rotation.y = t * 7)); });
  // luces de pista
  const lights = [...Array(14)].map((_, i) => k.cyl(0.08, 0.1, 0.15, 0x2a6a3a, -13 + i * 2, 0.075, -1.8));
  k.ups.push((t) => lights.forEach((l, i) => { l.material = T(Math.sin(t * 6 - i) > 0.3 ? 0x3aff7a : 0x2a6a3a, Math.sin(t * 6 - i) > 0.3 ? 0.8 : 0); }));
  return camera(k, "toon_airport");
}

/** Casa Blanca: edificio con columnas y frontón, fuente con agua, césped y valla negra (detrás del personaje). */
function whitehouse(): Built {
  const k = new Kit(); k.light();
  k.ground(0x74c456);
  k.zone(4, () => {   // Casa Blanca a tamaño real (~50 m de fachada)
  const wh = k.group(0, 0, -9);
  k.box(14, 4.2, 4, 0xfbfbf6, 0, 2.1, 0, 0.08, wh); k.box(14.4, 0.4, 4.3, 0xeeeee6, 0, 4.4, 0, 0.06, wh);
  k.box(5, 0.5, 2.2, 0xfbfbf6, 0, 0.25, 2.6, 0.06, wh);
  for (let i = 0; i < 6; i++) k.cyl(0.24, 0.26, 3.7, 0xffffff, -2 + i * 0.8, 2.35, 3.1, wh, 16);
  k.box(5.2, 0.4, 2.4, 0xfbfbf6, 0, 4.4, 2.6, 0.06, wh);
  const sh = new THREE.Shape(); sh.moveTo(-2.7, 0); sh.lineTo(0, 1.2); sh.lineTo(2.7, 0); sh.lineTo(-2.7, 0);
  const pg = new THREE.ExtrudeGeometry(sh, { depth: 0.5, bevelEnabled: false }); k.mesh(pg, 0xfbfbf6, 0, 4.6, 3.3, 0.03, wh);
  [-6, -4.8, 4.8, 6].forEach((x) => [1.2, 2.9].forEach((y) => k.box(0.6, 0.9, 0.06, 0x8fcff8, x, y, 2.02, 0.03, wh)));
  k.box(0.8, 1.6, 0.06, 0x7a4a2a, 0, 1.3, 1.98, 0.03, wh);
  k.flag(0.6, -9.6, 7.2);
  [-9, -6.5, 6.5, 9].forEach((x, i) => k.tree(x, -7.5, 1.3, 0x3f8a3a, i));
  });
  // fuente
  const f = k.group(-3.2, 0, -3); k.cyl(1.4, 1.5, 0.4, 0xe8e8e8, 0, 0.2, 0, f); k.cyl(1.2, 1.2, 0.05, 0x7ac8f0, 0, 0.41, 0, f); k.cyl(0.12, 0.16, 1.1, 0xe8e8e8, 0, 0.75, 0, f);
  const drops = [...Array(6)].map(() => { const d = k.ball(0.07, 0xbfe6ff, 0, 0, 0); d.userData.air = true; return d; });
  k.ups.push((t) => drops.forEach((d, i) => { const p = (t * 1.2 + i / 6) % 1, a = (i / 6) * Math.PI * 2; d.position.set(-3.2 + Math.cos(a) * 0.9 * p, 1.3 + 1.2 * p - 2.2 * p * p, -3 + Math.sin(a) * 0.9 * p); }));
  // valla negra entre la fuente y el personaje
  for (let x = -12; x <= 12; x += 0.35) { k.box(0.06, 1.4, 0.06, 0x1d1d22, x, 0.7, -1.2, 0.01); k.mesh(new THREE.ConeGeometry(0.06, 0.15, 6), 0xc8a24a, x, 1.47, -1.2, 0); }
  k.box(24.5, 0.08, 0.06, 0x1d1d22, 0, 1.25, -1.2, 0.01); k.box(24.5, 0.08, 0.06, 0x1d1d22, 0, 0.25, -1.2, 0.01);
  return camera(k, "toon_whitehouse");
}

/** Plataforma de lanzamiento junto al mar: torre roja de servicio, foco, vapor y luz que parpadea. */
function launch(liftoff = false): Built {
  const k = new Kit(); k.light(0xffe2c0, 0xbfd8ff, 0x9a8a6a, -6, 8, 6, 2.0);
  k.ground(0xd0c0a0);
  k.zone(4, () => {   // torre de lanzamiento y cohete a tamaño real
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(80, 20, 40, 8), T(0x3fa9e6)); sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.03, -24); sea.userData.plane = true; k.s.add(sea);
  const sb = sea.geometry.attributes.position.array.slice() as Float32Array;
  k.ups.push((t) => { const p = sea.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.08 * Math.sin(t * 1.8 + sb[i * 3] * 0.6 + sb[i * 3 + 1])); p.needsUpdate = true; });
  k.box(9, 0.6, 7, 0x8a8e96, 0.6, 0.3, -7, 0.06);
  const tw = k.group(1.6, 0.6, -8);
  for (let y = 0; y < 10; y += 1.0) { k.box(1.2, 1.0, 1.2, 0xd6262e, 0, y + 0.5, 0, 0.03, tw); }
  [3, 6, 8.5].forEach((y) => k.box(2.2, 0.15, 0.5, 0x5a5e66, -1.6, y, 0, 0.03, tw));
  const beacon = k.ball(0.2, 0x7a1a1a, 0, 10.2, 0, tw);
  k.ups.push((t) => { beacon.material = T(Math.sin(t * 4) > 0 ? 0xff3a3a : 0x7a1a1a, Math.sin(t * 4) > 0 ? 0.9 : 0); });
  const lamp = k.group(-4.5, 0, -4); k.cyl(0.08, 0.1, 4.5, 0x8a8e96, 0, 2.25, 0, lamp); k.box(1.0, 0.4, 0.4, 0xe8e8e8, 0, 4.6, 0.1, 0.05, lamp);
  k.smoke(1.8, 0.8, -6, 0xffffff, 0); k.smoke(1.0, 0.8, -6.5, 0xffffff, 2);
  rocket(k, -0.8, 0.6, -6.6, liftoff);
  });
  return camera(k, liftoff ? "toon_liftoff" : "toon_launch");
}

/** Cohete de dibujos «BYE OHIO». Con `fly`, despega: sube acelerando con su llama y una nube de vapor abajo. */
function rocket(k: Kit, x: number, y: number, z: number, fly: boolean) {
  const r = k.group(x, y - 0.15, z); if (fly) r.userData.air = true;   // la base del cohete apoyada en la plataforma
  k.mesh(new THREE.CapsuleGeometry(0.55, 3.2, 8, 20), 0xf4f4f4, 0, 2.3, 0, 0.035, r);
  k.mesh(new THREE.ConeGeometry(0.56, 1.1, 20), 0xd6262e, 0, 4.6, 0, 0.035, r);
  k.cyl(0.57, 0.57, 0.3, 0x2a3f8a, 0, 1.4, 0, r);
  [0, 1, 2].forEach((i) => { const f = k.box(0.1, 0.9, 0.7, 0xd6262e, 0, 0.75, 0, 0.03, k.group(0, 0, 0, r)); f.parent!.rotation.y = (i / 3) * Math.PI * 2; f.position.x = 0.55; });
  k.ball(0.22, 0x9ad6ff, 0, 3.4, 0.5, r).scale.z = 0.3;
  label(k, ["BYE", "OHIO"], 0.7, 0.6, "#f4f4f4", "#d6262e", x, y + 2.5, z + 0.56).userData.air = true;
  if (!fly) return;
  const flame = k.mesh(new THREE.ConeGeometry(0.45, 1.6, 14), 0xff8a1a, 0, -0.3, 0, 0.03, r, 0.9); flame.rotation.x = Math.PI;
  const lab = k.s.children[k.s.children.length - 1];
  k.ups.push((t) => { const h = Math.max(0, t - 0.6); r.position.y = y - 0.15 + 4 * h * h; lab.position.y = y + 2.5 + 4 * h * h; flame.scale.set(1, 1 + 0.3 * Math.sin(t * 30), 1); });
  k.smoke(x, y + 0.2, z + 0.6, 0xffffff, 1); k.smoke(x - 0.8, y + 0.2, z + 0.4, 0xffffff, 3); k.smoke(x + 0.8, y + 0.2, z + 0.4, 0xffffff, 4);
}

/** Salón de Earl: papel pintado, ventana con el atardecer, sofá, tele que parpadea, lámpara y latas en la alfombra. */
function living(): Built {
  const k = new Kit(); k.light(0xffe0b0, 0xf0d8b0, 0x7a5a3a, 4, 9, 6, 1.6);
  flat(k, 0x8a6a4a, 40, 30, 0, 0, -6);
  k.box(14, 10, 0.3, 0xd8c49a, 0, 5, -3.2, 0.05); k.box(14, 0.4, 0.34, 0xa8884a, 0, 0.2, -3.0, 0.05);
  [-5.5, 5.5].forEach((x) => k.box(0.3, 10, 8, 0xcbb689, x, 5, 0.8, 0.05));
  k.box(2.4, 1.8, 0.2, 0x7a5a3a, -2.6, 2.7, -3.0, 0.06); label(k, [""], 2.1, 1.5, "#ff9a5a", "#000", -2.6, 2.7, -2.88);
  k.ball(0.35, 0xffe46b, -2.4, 2.8, -2.84).scale.z = 0.1;
  k.box(0.9, 0.7, 0.06, 0x7a5a3a, 1.2, 3.0, -3.02, 0.03); label(k, ["🦅"], 0.75, 0.55, "#8fd3ff", "#5a3a1a", 1.2, 3.0, -2.98);
  flat(k, 0xa83a2a, 4, 2.2, -0.8, 0.01, -0.6);
  // sofá
  const so = k.group(-2.4, 0, -2.0); k.box(3, 0.6, 1.1, 0x6a8a4a, 0, 0.3, 0, 0.18, so); k.box(3, 0.9, 0.35, 0x5a7a3a, 0, 1.0, -0.4, 0.15, so);
  [-1.55, 1.55].forEach((x) => k.box(0.35, 0.8, 1.1, 0x5a7a3a, x, 0.4, 0, 0.15, so));
  // tele con imagen que parpadea
  const tv = k.group(2.3, 0, -2.2); k.box(1.6, 0.6, 0.6, 0x3a3e46, 0, 0.3, 0, 0.05, tv); k.box(1.6, 1.2, 0.7, 0x5a5e66, 0, 1.2, 0, 0.1, tv);
  const tc = document.createElement("canvas"); tc.width = 256; tc.height = 180; const tg = tc.getContext("2d")!; const tt = new THREE.CanvasTexture(tc);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.9), new THREE.MeshBasicMaterial({ map: tt, toneMapped: false })); scr.position.set(2.3, 1.2, -1.84); k.s.add(scr);
  k.ups.push((t) => { const f = 0.7 + 0.3 * Math.sin(t * 9) * Math.sin(t * 2.3); tg.fillStyle = `rgb(${Math.round(150 * f)},${Math.round(200 * f)},${Math.round(240 * f)})`; tg.fillRect(0, 0, 256, 180);
    tg.fillStyle = "#d6262e"; tg.font = "900 30px Montserrat, Arial"; tg.textAlign = "center"; tg.fillText("MONSTER", 128, 80); tg.fillText("TRUCKS", 128, 116);
    tg.fillStyle = "rgba(255,255,255,.25)"; for (let i = 0; i < 6; i++) tg.fillRect(0, (i * 30 + t * 200) % 180, 256, 4); tt.needsUpdate = true; });
  // lámpara de pie y latas
  const lp = k.group(4.6, 0, -2.6); k.cyl(0.25, 0.3, 0.08, 0x1d1d22, 0, 0.04, 0, lp); k.cyl(0.03, 0.03, 2.6, 0x1d1d22, 0, 1.3, 0, lp); k.cyl(0.25, 0.4, 0.45, 0xf2e2a8, 0, 2.7, 0, lp);
  [[-0.3, 0], [0.1, 0.3]].forEach(([x, z]) => k.cyl(0.07, 0.07, 0.2, 0xc9d3dc, x + 1.6, 0.1, z - 1.0));
  const lying = k.cyl(0.07, 0.07, 0.2, 0xc9d3dc, 1.4, 0.07, -0.7); lying.rotation.z = Math.PI / 2;
  return camera(k, "toon_living");
}

/** Carretera hacia el horizonte con el cartel «WELCOME TO OHIO», postes de teléfono y coches que vienen de frente. */
function highway(): Built {
  const k = new Kit(); k.light();
  k.ground(0x80c25c);
  flat(k, 0x4a4e56, 4.2, 80, 0, 0.01, -30);
  for (let z = 4; z > -60; z -= 3) flat(k, 0xffd23a, 0.15, 1.3, 0, 0.02, z);
  [-2.05, 2.05].forEach((x) => flat(k, 0xffffff, 0.1, 80, x, 0.02, -30));
  k.zone(2, () => {   // postes y árboles a tamaño real
  for (let z = -2; z > -50; z -= 7) [-6, 6].forEach((x) => { k.cyl(0.08, 0.1, 4, 0x7a5a3a, x, 2, z); k.box(1.2, 0.1, 0.1, 0x7a5a3a, x, 3.6, z, 0.02); });
  [[-12, -30], [10, -26], [-8, -45], [14, -50]].forEach(([x, z], i) => k.tree(x, z, 1.6, 0x4caf50, i));
  });
  const sg = k.group(2.2, 0, -4); k.cyl(0.08, 0.08, 2.4, 0x8a8e96, -0.9, 1.2, 0, sg); k.cyl(0.08, 0.08, 2.4, 0x8a8e96, 0.9, 1.2, 0, sg);
  k.box(2.6, 1.6, 0.1, 0x2f7a3a, 0, 2.9, 0, 0.06, sg);
  label(k, ["WELCOME TO", "OHIO"], 2.4, 1.4, "#2f7a3a", "#ffffff", 2.2, 2.9, -3.94);
  const cars = [k.car(0xd6262e, 0.9, -20, -Math.PI / 2), k.car(0x2a6ad6, -0.9, -40, Math.PI / 2)];
  k.ups.push((t) => { cars[0].g.position.z = -60 + ((t * 7) % 54); cars[1].g.position.z = -6 - ((t * 6) % 54); /* nunca llegan a la altura del personaje */ cars.forEach((c) => c.wheels.forEach((w) => (w.rotation.y = t * 9))); });
  return camera(k, "toon_highway");
}

/** Bosque de pinos con varias filas, troncos caídos y hojas que caen. */
function forest(): Built {
  const k = new Kit(); k.light(0xfff4d8, 0xcfe8ff, 0x3f6a2a, 4, 10, 4, 2.0);
  k.ground(0x6aae4a);
  let i = 0;
  k.zone(2.2, () => {   // pinos a tamaño real
  for (let z = -4; z > -17; z -= 2.2) for (let x = -9; x <= 9; x += 2.4) { const xx = x + 1.2 * rnd(i) + (z % 2 ? 1 : 0); if (Math.abs(xx) < 1.6 && z > -6) { i++; continue; } k.pine(xx, z + rnd(i + 3), 1.4 + 0.8 * rnd(i + 5), [0x2e8b4a, 0x24963a, 0x3a7a4a][i % 3], i); i++; }
  });
  const log = k.cyl(0.3, 0.3, 2.4, 0x8a5a32, -2.6, 0.3, -1.6); log.rotation.z = Math.PI / 2;
  const sq = k.group(2.8, 0, -1.4); k.ball(0.22, 0xb8743a, 0, 0.22, 0, sq); k.ball(0.14, 0xb8743a, 0.18, 0.5, 0, sq); k.mesh(new THREE.CapsuleGeometry(0.1, 0.3, 4, 8), 0xa8642a, -0.25, 0.4, -0.05, 0.02, sq).rotation.z = 0.6;
  k.ups.push((t) => { sq.position.x = 2.8 + 0.3 * Math.sin(t * 3); });
  const leaves = [...Array(10)].map((_, j) => { const l = k.box(0.12, 0.02, 0.08, j % 2 ? 0xe8a03a : 0xc8642a, 0, 0, 0, 0.01); l.userData.air = true; return l; });
  k.ups.push((t) => leaves.forEach((l, j) => { const p = (t * 0.15 + rnd(j)) % 1; l.position.set(-5 + 10 * rnd(j + 2) + 0.6 * Math.sin(t * 2 + j), 6 - 6 * p, -2 - 4 * rnd(j + 7)); l.rotation.set(t * 3 + j, t * 2, j); }));
  return camera(k, "toon_forest");
}

const SETS: Record<string, () => Built> = { toon_suburb: () => suburb(), toon_driveway: () => suburb("driveway"), toon_locked: () => suburb("locked"), toon_cornroad: () => corn(true), toon_river: river, toon_nursery: nursery, toon_corn: () => corn(), toon_airport: airport,
  toon_whitehouse: whitehouse, toon_launch: () => launch(false), toon_liftoff: () => launch(true), toon_living: living, toon_highway: highway, toon_forest: forest };
export const TOON_SETS = Object.keys(SETS);


export type Person3D = { fx: number; pose: string; mood: string; prop?: string; bt: number; size?: number; face?: number };

export const Toon3D: React.FC<{ name: string; t: number; opacity?: number; size?: number; person?: Person3D | null; shot?: number }> = ({ name, t, opacity = 1, size, person, shot = 0 }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const rRef = useRef<THREE.WebGLRenderer | null>(null);
  const b = useMemo(() => (SETS[name] ?? suburb)(), [name]);
  useLayoutEffect(() => () => { rRef.current?.dispose(); rRef.current = null; }, []);
  useLayoutEffect(() => {
    if (!ref.current) return;
    if (!rRef.current) {
      const r = new THREE.WebGLRenderer({ canvas: ref.current, antialias: true, alpha: true, preserveDrawingBuffer: true });
      r.setSize(W * Q, H * Q, false); r.setPixelRatio(1); r.setClearColor(0x000000, 0); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; rRef.current = r;
    }
    if (person) throw new Error("Conecta el personaje 3D de ORYNAX antes de renderizar.");
    b.ups.forEach((u) => u(t));
    // cámara: deriva lateral lenta y acercamiento; el punto de mira no se mueve (el suelo bajo el narrador casi no se desliza)
    const c = b.cam; poseCamera(c, camDef(b.name), t, size ? fitPerson(b.name, size).dy : 0, shot);
    rRef.current.render(b.s, c);
  });
  return <canvas ref={ref} width={W * Q} height={H * Q} style={{ position: "absolute", inset: 0, width: W, height: H, opacity }} />;
};
