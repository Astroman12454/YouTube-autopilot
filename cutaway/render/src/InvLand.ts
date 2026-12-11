// Decorados de la familia TIERRA (2-12-2026): puente de carretera, tren, presa, sala de control de una central, refinería,
// montaña, cueva inundada y bosque. Junto a mine y drillsite (Inv3D.tsx).
import * as THREE from "three";
import { InvSky, Kit, M, Det, LocVar, BuildOut, ground, skyBg, sunLights, paintedPanel, vehicle, beacon, flakes } from "./invkit";
import type { Flags } from "./InvAir";
import { seaMesh } from "./InvSea";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const CARS = [0xc8231b, 0x1f4fa8, 0xf2f2f2, 0x2a2a2a, 0xd9a21a, 0x3a6a3a];

function trees(k: Kit, n: number, area: [number, number, number, number], color = 0x2a4a2a, snow = false) {
  for (let i = 0; i < n; i++) { const x = area[0] + k.r() * (area[1] - area[0]), z = area[2] + k.r() * (area[3] - area[2]); const h = 2.5 + k.r() * 2.5;
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.7 + k.r() * 0.5, h, 6), M(color)); c.position.set(x, h / 2 + 0.4, z); c.castShadow = true; k.add(c);
    if (snow) { const cap = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.8, 6), M(0xf4f7fb)); cap.position.set(x, h + 0.1, z); k.add(cap); }
    k.box(0.15, 0.5, 0.15, M(0x4a3020), x, 0.25, z); }
}

/** Puente de carretera sobre un río, con un tramo hundido y coches. lay: 0 de día intacto · 1 hundido · 2 de noche hundido · 3 tráfico denso */
export function buildRoadbridge(k: Kit, sky: InvSky, p: Flags, v: LocVar): BuildOut {
  const s = k.s; skyBg(k, sky, 20, 100);
  const { update: seaUp } = seaMesh(k, 0x3a5a5a, 120, 0.05);
  for (const sx of [-1, 1]) { const bank = k.box(40, 2, 60, M(0x4a5a3a), sx * 34, 0.6, 0); void bank; }
  trees(k, 30, [-40, -16, -30, 20]); trees(k, 30, [16, 40, -30, 20]);
  const broken = v.lay !== 0 && v.lay !== 3;
  const deck = M(0x8a8a86), steel = M([0x3a6a8a, 0x8a5a2a, 0x5a5a5a, 0x2a4a6a][v.lay % 4]);
  const segs: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) { const x = -14 + i * 5.6; const seg = k.box(5.5, 0.4, 3.2, deck, x, 4.2, 0); segs.push(seg);
    for (const sz of [-1.6, 1.6]) { const tr = k.box(5.5, 1.2, 0.12, steel, x, 5.0, sz); if (broken && (i === 2 || i === 3)) { tr.position.y = 2.2 - i * 0.2; tr.rotation.z = i === 2 ? -0.35 : 0.4; } } }
  if (broken) { segs[2].position.set(-2.8, 1.8, 0); segs[2].rotation.z = -0.4; segs[3].position.set(2.8, 1.2, 0); segs[3].rotation.z = 0.35; }
  for (let i = 0; i < 5; i++) k.box(0.9, 4.4, 0.9, M(0x7a7a76), -16.8 + i * 5.6 + 2.8, 2.0, 0);
  const cars: THREE.Group[] = [];
  for (let i = 0; i < (v.lay === 3 ? 10 : 5); i++) { const c = vehicle(k, CARS[i % 6], 1.2, 0.55, 0.65); c.position.set(-15 + i * (v.lay === 3 ? 2.6 : 5.5), 4.4, i % 2 ? 0.7 : -0.7); cars.push(c); }
  if (broken) { cars[2].position.set(-2.5, 2.2, 0.4); cars[2].rotation.z = -0.4; }
  const beacons: ((t: number, ph?: number) => void)[] = [];
  if (broken) for (let i = 0; i < 2; i++) { const tr = vehicle(k, 0xc8231b, 2, 0.9, 0.9); tr.position.set(-12 - i * 3, 4.4, 0); beacons.push(beacon(k, 0xff2a1a, tr.position.x, 5.5, 0)); }
  sunLights(k, sky);
  return { pos: V(16, 12, 26), look: V(-1, 3, 0), area: [V(0, 6, 0), V(40, 14, 30)],
    details: [[-1, 4, 6, -2.5, 2.2, 0.4], [-14, 6, 5, -13, 4.5, 0], [6, 1.2, 8, 0, 2, 0]] as Det[],
    update: (t) => { seaUp(t); beacons.forEach((b, i) => b(t, i)); if (!broken) cars.forEach((c, i) => { c.position.x = -15 + ((i * (v.lay === 3 ? 2.6 : 5.5) + t * (i % 2 ? 3 : -3) + 60) % 30); }); } };
}

/** Vía de tren con un convoy (descarrilado en lay 1 y 2). lay 3: túnel/andén nocturno. */
export function buildRail(k: Kit, sky: InvSky, p: Flags, v: LocVar): BuildOut {
  const s = k.s; skyBg(k, sky, 18, 90);
  ground(k, [0x5a6a3a, 0x6a5a3a, 0x8a8a7a, 0x3a3a30][v.lay % 4], 160);
  k.box(4, 0.3, 120, M(0x7a7266), 0, 0.15, -30);
  for (let i = 0; i < 80; i++) k.box(2.6, 0.1, 0.25, M(0x4a3626), 0, 0.33, 20 - i * 1.0);
  for (const sx of [-0.7, 0.7]) k.box(0.08, 0.12, 120, M(0x9a9a9a), sx, 0.42, -30);
  for (let i = 0; i < 12; i++) { k.box(0.15, 6, 0.15, M(0x5a5a5a), 3, 3, 12 - i * 9); k.box(3, 0.08, 0.08, M(0x5a5a5a), 1.6, 5.8, 12 - i * 9); }
  trees(k, 40, [-30, -6, -60, -4]); trees(k, 40, [9, 30, -60, -4]);
  const off = v.lay === 1 || v.lay === 2;
  const col = [0xc8231b, 0x2a4a8a, 0xd9d9d9, 0x3a6a3a][v.lay % 4];
  const cars: THREE.Group[] = [];
  for (let i = 0; i < 5; i++) { const g = new THREE.Group(); k.add(g); const b = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 8.5), M(col)); b.position.y = 1.9; b.castShadow = true; g.add(b);
    const win = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.6, 7.5), M(0x1b2a3a, { roughness: 0.2 })); win.position.y = 2.4; g.add(win);
    const st = new THREE.Mesh(new THREE.BoxGeometry(2.66, 0.25, 8.5), M(0xf2f2f2)); st.position.y = 1.5; g.add(st);
    g.position.set(0, 0, -i * 9); if (off && i > 0) { g.position.x = (i % 2 ? 1 : -1) * (1.5 + i * 0.6); g.rotation.y = (i % 2 ? 1 : -1) * (0.3 + i * 0.15); g.rotation.z = (i % 2 ? 1 : -1) * (i > 2 ? 1.3 : 0.25); g.position.y = i > 2 ? 0.4 : 0; }
    cars.push(g); }
  const beacons: ((t: number, ph?: number) => void)[] = [];
  if (off) { for (let i = 0; i < 2; i++) { const tr = vehicle(k, i ? 0xf2f2f2 : 0xc8231b, 2, 0.9, 0.9); tr.position.set(-5, 0, 2 - i * 4); tr.rotation.y = 0.3; beacons.push(beacon(k, i ? 0x2a6aff : 0xff2a1a, -5, 1.1, 2 - i * 4)); }
    for (let i = 0; i < 4; i++) k.person({ x: -3.5 + (i % 2) * 0.8, z: -1 - i * 1.5, ry: 1.2, shirt: 0xd9a21a, hardhat: true }); }
  const head = new THREE.SpotLight(0xfff2d0, sky === "night" ? 40 : 0, 40, 0.3, 0.5, 1); head.position.set(0, 2, 4.4); head.target.position.set(0, 0, 30); head.userData.keep = true; s.add(head, head.target);
  sunLights(k, sky);
  return { pos: V(7, 5, 14), look: V(0, 1.6, -6), area: [V(0, 5, -5), V(30, 12, 40)],
    details: [[2.4, 2.6, 6, 0, 2.2, 2], [-6, 2, -8, 0, 1.5, -18], [0, 9, -2, 0, 0, -12]] as Det[],
    update: (t) => { beacons.forEach((b, i) => b(t, i)); if (!off) cars.forEach((c, i) => { c.position.z = -i * 9 + ((t * 6) % 9) - 4; }); } };
}

/** Presa: muro de hormigón, embalse lleno, compuertas y valle abajo. lay 1–2: agua saltando por encima / brecha. */
export function buildDam(k: Kit, sky: InvSky, p: Flags, v: LocVar): BuildOut {
  const s = k.s; skyBg(k, sky, 25, 130);
  ground(k, 0x4a5a3a, 200).position.y = -8;
  const res = seaMesh(k, 0x2a4a5a, 100, 0.05); res.sea.position.set(0, 6.5, -55);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(46, 15, 4), M(0xb0aca0)); wall.position.set(0, -0.5, -6); wall.castShadow = true; k.add(wall);
  k.box(46, 0.8, 5, M(0x8a867a), 0, 7.4, -6);
  for (let i = 0; i < 5; i++) k.box(2, 3, 0.4, M(0x4a5560), -12 + i * 6, 4, -3.9);
  for (const sx of [-1, 1]) { const hill = new THREE.Mesh(new THREE.ConeGeometry(30, 26, 6), M(0x5a6a4a)); hill.position.set(sx * 44, -2, -12); k.add(hill); }
  trees(k, 40, [-40, 40, 0, 40]);
  for (let i = 0; i < 4; i++) { const h = k.box(1.6, 1.4, 1.6, M([0xe8e2d0, 0xc8a07a][i % 2]), -14 + i * 9, -7.3, 18 + (i % 2) * 6); void h; }
  const falls: THREE.Mesh[] = []; const wm = M(0xdfeef5, { transparent: true, opacity: 0.85 });
  const nF = v.lay === 1 ? 50 : v.lay === 2 ? 70 : 18;
  for (let i = 0; i < nF; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), wm); k.add(m); falls.push(m); }
  sunLights(k, sky);
  return { pos: V(30, 14, 55), look: V(0, 1, -6), area: [V(0, 4, 0), V(50, 20, 50)],
    details: [[-6, 8.5, -1, -6, 7.4, -6], [4, -5, 12, 0, -2, -4], [20, 14, 10, 0, 4, -20]] as Det[],
    update: (t) => { res.update(t);
      falls.forEach((m, i) => { const d = (i / falls.length + t * 0.5) % 1; const lane = v.lay === 2 ? (i % 6) * 0.9 - 2.5 : -12 + (i % 5) * 6;
        m.position.set(lane + Math.sin(i) * 0.3, 7.5 - d * 15, -3.6 + d * (v.lay ? 6 : 2)); m.scale.setScalar(0.6 + d * (v.lay ? 2.5 : 1)); }); } };
}

/** Sala de control de una central: paneles con luces, operadores y alarmas. lay cambia el panel grande. */
export function buildPlant(k: Kit, _sky: InvSky, p: Flags, v: LocVar): BuildOut {
  const s = k.s; s.background = new THREE.Color(0x07080a); s.fog = new THREE.Fog(0x07080a, 9, 20);
  k.room(0x8a8a82, [0xb8b4a0, 0x9aa8a0, 0xa0a8b8, 0xb4a890][v.lay % 4], -4.5);
  const lights: { tx: THREE.CanvasTexture; g: CanvasRenderingContext2D }[] = [];
  for (let i = 0; i < 3; i++) {
    const pan = k.box(3.0, 2.2, 0.6, M([0x6a7a6a, 0x7a7a8a, 0x8a7a6a, 0x5a6a7a][v.lay % 4]), -3.1 + i * 3.1, 1.6, -4.0); void pan;
    const { tx, g } = k.canvasTex(384, 280, () => undefined); lights.push({ tx, g });
    const m = new THREE.MeshBasicMaterial({ map: tx, toneMapped: false }); m.userData.keep = true; const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.0), m); pl.position.set(-3.1 + i * 3.1, 1.6, -3.69); k.add(pl);
  }
  const mimic = paintedPanel(k, 8, 1.2, 1280, 192, (g, W, H) => { g.fillStyle = "#2a3a3a"; g.fillRect(0, 0, W, H); g.strokeStyle = "#e8e2d0"; g.lineWidth = 6; g.beginPath(); g.moveTo(40, 100); for (let x = 40; x < W; x += 160) { g.lineTo(x, 100); g.strokeRect(x, 60, 60, 80); } g.stroke(); g.fillStyle = "#ffd23a"; g.font = "bold 40px monospace"; g.fillText(["REACTOR 4", "UNIT 2 · COOLANT", "TURBINE HALL", "CORE COOLING"][v.lay % 4], 40, 44); });
  mimic.position.set(0, 3.4, -4.3); k.add(mimic);
  k.box(6, 0.1, 1.2, M(0x5a5a56), 0, 1.0, -1.8);
  for (let i = 0; i < 3; i++) k.person({ x: -2 + i * 2, z: i === 1 ? -2.8 : -1.0, ry: i === 1 ? 0.3 : Math.PI, shirt: 0xf2f2f2, pants: 0x3a3a46, seated: i !== 1, face: i === 1 });
  s.add(new THREE.HemisphereLight(0xe8e8e0, 0x2a2a26, 0.7));
  const top = new THREE.SpotLight(0xf2f6ff, 25, 12, 0.9, 0.6, 1.4); top.position.set(0, 5, 0); top.target.position.set(0, 1, -2.5); top.castShadow = true; s.add(top, top.target);
  const red = new THREE.PointLight(0xff3b30, 0, 10, 1.4); red.position.set(0, 3.5, -2); red.userData.keep = true; s.add(red);
  return { pos: V(2.2, 2.6, 4.2), look: V(-0.4, 1.9, -3.5), bounds: { x: [-3.5, 3.5], y: [1.0, 3.6] }, area: [V(0, 2, -1.5), V(8, 4, 6)],
    details: [[-1.6, 2.0, -1.4, -3.1, 1.6, -3.7], [0.8, 2.2, -0.8, 0, 2.0, -2.8], [0, 3.2, -1.6, 0, 3.4, -4.3]] as Det[],
    update: (t) => { lights.forEach(({ tx, g }, i) => { g.fillStyle = "#1a1c1c"; g.fillRect(0, 0, 384, 280);
        for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) { const on = ((r * 8 + c + i * 5) * 7 + Math.floor(t * (p.alert ? 6 : 1.5))) % 5 === 0; g.fillStyle = on ? ((r + c) % 3 === 0 ? "#ff3b30" : "#ffd23a") : "#3a3a36"; g.fillRect(14 + c * 46, 14 + r * 44, 32, 28); }
        tx.needsUpdate = true; });
      red.intensity = p.alert ? 3 + 3 * Math.max(0, Math.sin(t * 6)) : 0; } };
}

/** Refinería o planta química: torres, tanques, tuberías y una llamarada o explosión (lay 1–2). */
export function buildRefinery(k: Kit, sky: InvSky, p: Flags, v: LocVar): BuildOut {
  const s = k.s; skyBg(k, sky, 25, 120);
  ground(k, 0x5a5a52, 200);
  const steel = M(0x9aa0a6), white = M(0xe8e8e2);
  for (let i = 0; i < 4; i++) { const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.0, 12 + i * 2, 12), steel); tw.position.set(-8 + i * 3, 6 + i, -10 - (i % 2) * 3); tw.castShadow = true; k.add(tw);
    for (let r = 0; r < 4; r++) k.box(2.4, 0.1, 2.4, M(0xd9a21a), tw.position.x, 3 + r * 3, tw.position.z); }
  for (let i = 0; i < 5; i++) { const tk = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 4, 20), white); tk.position.set(6 + (i % 3) * 7, 2, -4 - Math.floor(i / 3) * 8); tk.castShadow = true; k.add(tk); }
  for (let i = 0; i < 6; i++) { const pp = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 30, 8), M([0x9aa0a6, 0xc8a02a, 0x6a6a6a][i % 3])); pp.rotation.z = Math.PI / 2; pp.position.set(0, 1 + i * 0.5, 2 + (i % 2) * 0.6); k.add(pp); }
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 20, 10), M(0xc8231b)); stack.position.set(-14, 10, -16); k.add(stack);
  const fireM = new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.9, toneMapped: false }); fireM.userData.keep = true;
  const balls: THREE.Mesh[] = []; const big = v.lay === 1 || v.lay === 2;
  for (let i = 0; i < (big ? 40 : 8); i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), fireM); k.add(m); balls.push(m); }
  const smokeU = big ? flakes(k, "smoke", V(-3, 10, -10), V(10, 20, 10)) : () => undefined;
  const fire = new THREE.PointLight(0xff7a2a, big ? 60 : 10, 50, 1.2); fire.position.set(big ? -4 : -14, big ? 4 : 21, big ? -9 : -16); fire.userData.keep = true; s.add(fire);
  for (let i = 0; i < 3; i++) k.person({ x: 2 + i * 1.2, z: 8 + (i % 2), ry: Math.PI + 0.4, shirt: 0xd9a21a, hardhat: true, cap: 0xf2f2f2 });
  sunLights(k, sky);
  return { pos: V(16, 8, 32), look: V(-3, 6, -8), area: [V(0, 6, -5), V(40, 14, 40)],
    details: [[-6, 4, 0, -8, 7, -10], [3, 1.8, 11, 2.5, 1.6, 8], [-10, 20, 0, -14, 20, -16]] as Det[],
    update: (t) => { smokeU(t); fire.intensity = (big ? 60 : 10) * (0.8 + 0.3 * Math.sin(t * 11));
      balls.forEach((m, i) => { const d = (i / balls.length + t * 0.35) % 1;
        if (big) { const a = i * 2.4; m.position.set(-4 + Math.cos(a) * d * 4, 3 + d * 12, -9 + Math.sin(a) * d * 3); m.scale.setScalar(0.6 + d * 1.6); fireM.color.setHSL(0.08 - d * 0.06, 1, 0.55 - d * 0.25); }
        else { m.position.set(-14 + Math.sin(t * 3 + i) * 0.3, 20.5 + d * 2, -16); m.scale.setScalar(0.5 * (1 - d) + 0.2); } }); } };
}

/** Montaña nevada con cordada, tiendas y una ladera. lay: 0 campamento · 1 tormenta · 2 grieta · 3 avalancha */
export function buildMountain(k: Kit, sky: InvSky, _p: Flags, v: LocVar): BuildOut {
  const s = k.s; skyBg(k, sky, 20, 120);
  const snow = M(0xf2f5f8), rock = M(0x5a5a60);
  const slope = new THREE.Mesh(new THREE.PlaneGeometry(80, 80, 30, 30), snow); slope.rotation.x = -Math.PI / 2 + 0.25; slope.receiveShadow = true; k.add(slope);
  const pa = slope.geometry.attributes.position.array as Float32Array; for (let i = 0; i < pa.length; i += 3) pa[i + 2] += Math.sin(pa[i] * 0.3) * 0.6 + Math.cos(pa[i + 1] * 0.25) * 0.8; slope.geometry.computeVertexNormals();
  for (let i = 0; i < 9; i++) { const pk = new THREE.Mesh(new THREE.ConeGeometry(8 + k.r() * 8, 20 + k.r() * 20, 5), rock); pk.position.set(-40 + i * 10, 6, -45 - k.r() * 15); k.add(pk);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(5, 10, 5), snow); cap.position.set(pk.position.x, pk.position.y + 12, pk.position.z); k.add(cap); }
  for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8 + k.r(), 0), rock); r.position.set((k.r() - 0.5) * 16, 0.3 + k.r(), -k.r() * 12); k.add(r); }
  const climbers: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) { const c = k.person({ x: -2 + i * 1.3, y: 0.3 + i * 0.32, z: -2 - i * 1.3, ry: Math.PI + 0.4, shirt: [0xd62828, 0xd9a21a, 0x1f4fa8, 0x2a7a3a][i], hardhat: true, cap: 0x222222 }); climbers.push(c); }
  if (v.lay === 0) for (let i = 0; i < 3; i++) { const t2 = new THREE.Mesh(new THREE.ConeGeometry(1, 1.2, 4), M([0xff7a1a, 0xd9c21a, 0xd62828][i])); t2.position.set(3 + i * 2, 0.9, 1 - i); t2.rotation.y = Math.PI / 4; k.add(t2); }
  const crev = new THREE.Mesh(new THREE.BoxGeometry(6, 0.3, 0.8), M(0x1a2a4a)); crev.position.set(0, 0.1, -1); crev.visible = v.lay === 2; k.add(crev);
  const av: THREE.Mesh[] = []; if (v.lay === 3) for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1 + k.r(), 0), snow); k.add(m); av.push(m); }
  const wx = v.lay === 1 ? flakes(k, "snow", V(0, 4, -3), V(20, 10, 16)) : () => undefined;
  sunLights(k, sky);
  return { pos: V(5, 4, 9), look: V(-0.5, 1.4, -4), area: [V(0, 5, -4), V(24, 12, 24)],
    details: [[1.8, 2.2, 0, 0.6, 1.6, -3.3], [-4, 1.2, 2, -1, 1.2, -2.5], [0, 12, 10, 0, 6, -40]] as Det[],
    update: (t) => { wx(t); climbers.forEach((c, i) => { c.rotation.z = 0.04 * Math.sin(t * 2 + i); });
      av.forEach((m, i) => { const d = (i / av.length * 0.6 + t * 0.12) % 1; m.position.set(-8 + (i % 8) * 2.2, 14 - d * 14, -25 + d * 22); }); } };
}

/** Cueva inundada con buzos, cuerda guía y linternas (rescates tipo Tham Luang). */
export function buildCave(k: Kit, _sky: InvSky, p: Flags, v: LocVar): BuildOut {
  const s = k.s; s.background = new THREE.Color(0x020304); s.fog = new THREE.Fog(0x020304, 6, 20);
  const rock = M([0x4a4038, 0x3a3a3e, 0x5a4a3a, 0x3a3226][v.lay % 4]);
  for (let i = 0; i < 70; i++) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6 + k.r() * 0.9, 0), rock); const a = k.r() * Math.PI; const z = 0.5 - k.r() * 18;
    r.position.set(Math.cos(a) * (2.6 + k.r() * 0.8), Math.sin(a) * (2.6 + k.r() * 0.6) + 0.2, z); r.rotation.set(k.r() * 3, k.r() * 3, 0); k.add(r); }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 30), rock); floor.rotation.x = -Math.PI / 2; floor.position.z = -6; k.add(floor);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(10, 30), M(0x2a4a3a, { transparent: true, opacity: 0.8, roughness: 0.1 })); water.rotation.x = -Math.PI / 2; water.position.set(0, [0.5, 1.3, 0.9, 0.3][v.lay % 4], -6); k.add(water);
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 24, 4), M(0xffd23a)); line.rotation.x = Math.PI / 2; line.position.set(0.8, 1.4, -6); k.add(line);
  const divers: THREE.Group[] = []; const torches: THREE.SpotLight[] = [];
  for (let i = 0; i < 2 + (v.lay % 2); i++) { const d = k.person({ x: -0.5 + i * 0.9, y: water.position.y - 0.9, z: -3 - i * 2.5, ry: Math.PI, shirt: 0x111418, pants: 0x111418, hardhat: true, cap: 0xf2f2f2 }); divers.push(d);
    const tank = k.box(0.35, 0.6, 0.25, M(0xd9a21a), 0, 1.5, -0.25, d); void tank;
    const tl = new THREE.SpotLight(0xf2f6ff, 30, 12, 0.35, 0.5, 1.3); tl.userData.keep = true; s.add(tl, tl.target); torches.push(tl); }
  if (v.lay === 3) for (let i = 0; i < 5; i++) k.person({ x: -1.5 + i * 0.7, y: 0.3, z: -10, ry: 0, shirt: [0xd62828, 0x2a2a2a, 0xd9a21a, 0x1f4fa8, 0xf2f2f2][i], seated: true, face: true }).scale.setScalar(0.75);
  s.add(new THREE.HemisphereLight(0x6a8aa0, 0x0a0a0a, 0.55)); const fillC = new THREE.PointLight(0x9ac0d0, 8, 10, 1.4); fillC.position.set(0, 2.2, 1); s.add(fillC);
  return { pos: V(0.5, 2.0, 3.5), look: V(0, 1.0, -6), bounds: { x: [-1.4, 1.4], y: [0.8, 2.6] }, area: [V(0, 1.5, -5), V(5, 3, 14)],
    details: [[0.6, 1.6, -0.5, -0.5, 1.2, -3], [-0.6, 1.0, -5, 0.3, 1.0, -10], [1, 2.2, 0, 0.8, 1.4, -5]] as Det[],
    update: (t) => { water.position.y += 0; divers.forEach((d, i) => { d.position.z = -3 - i * 2.5 - Math.min(3, t * 0.3); d.position.y = water.position.y - 0.9 + 0.05 * Math.sin(t * 2 + i);
        torches[i].position.set(d.position.x, d.position.y + 1.6, d.position.z - 0.3); torches[i].target.position.set(d.position.x + Math.sin(t + i) * 1.5, 1, d.position.z - 8); });
      void p; } };
}

/** Bosque o selva: árboles, claro con restos o refugio, superviviente. lay: 0 bosque · 1 selva · 2 bosque nevado · 3 incendio forestal */
export function buildForest(k: Kit, sky: InvSky, _p: Flags, v: LocVar): BuildOut {
  const s = k.s; skyBg(k, sky, 12, 60);
  ground(k, [0x3a4a2a, 0x2a4a22, 0xeef2f6, 0x3a3226][v.lay % 4], 120);
  trees(k, 120, [-30, 30, -40, -5], [0x2a4a2a, 0x1f5a2a, 0x2a3a2a, 0x2a2a22][v.lay % 4], v.lay === 2);
  if (v.lay === 1) for (let i = 0; i < 40; i++) { const lf = new THREE.Mesh(new THREE.ConeGeometry(1.2, 0.6, 5), M(0x2a7a3a)); lf.position.set((k.r() - 0.5) * 30, 0.4, -k.r() * 30); k.add(lf); }
  const fire = new THREE.PointLight(0xff7a2a, 8, 8, 1.6); fire.position.set(0.8, 0.6, -2.5); fire.userData.keep = true; s.add(fire);
  const logs = k.box(0.8, 0.15, 0.15, M(0x4a3020), 0.8, 0.1, -2.5); logs.rotation.y = 0.6;
  const shelter = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1.6, 4, 1, true), M(0x6a5a3a, { side: THREE.DoubleSide })); shelter.position.set(-1.4, 0.8, -3.5); shelter.rotation.y = Math.PI / 4; k.add(shelter);
  k.person({ x: 0, z: -2, ry: 0.3, shirt: [0x7a2b2b, 0x3d5a3a, 0x2b3a55, 0x555555][v.lay % 4], seated: true, face: true });
  const big = v.lay === 3; const flames: THREE.Mesh[] = []; const fm = new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.85, toneMapped: false }); fm.userData.keep = true;
  for (let i = 0; i < (big ? 60 : 6); i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(big ? 0.8 : 0.12, big ? 2.5 : 0.4, 5), fm); k.add(m); flames.push(m); }
  const sm = big ? flakes(k, "smoke", V(0, 6, -16), V(30, 12, 10)) : () => undefined;
  sunLights(k, sky);
  return { pos: V(2.8, 2.4, 5), look: V(-0.4, 1.0, -3), area: [V(0, 4, -4), V(20, 8, 20)],
    details: [[0.8, 1.1, -0.6, 0, 1.0, -2], [2, 0.6, -1, 0.8, 0.3, -2.5], [-3, 3, 1, -1.4, 0.8, -3.5]] as Det[],
    update: (t) => { sm(t); fire.intensity = 6 + 3 * Math.sin(t * 13) + 2 * Math.sin(t * 7);
      flames.forEach((m, i) => { if (big) { m.position.set(-14 + (i % 15) * 2, 1.2 + 0.3 * Math.sin(t * 8 + i), -10 - Math.floor(i / 15) * 3); m.scale.y = 0.8 + 0.4 * Math.sin(t * 9 + i); }
        else { m.position.set(0.8 + (i % 3 - 1) * 0.12, 0.35 + 0.05 * Math.sin(t * 12 + i), -2.5 + (i > 2 ? 0.1 : -0.1)); m.scale.y = 0.8 + 0.4 * Math.sin(t * 14 + i); } }); } };
}
