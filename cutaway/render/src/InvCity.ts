// Decorados de la familia CIUDAD (2-12-2026): calle, edificio derrumbado, atrio de hotel, rascacielos en llamas, metro,
// hospital, maqueta de la ciudad, sala de juicio y plató de noticias.
import * as THREE from "three";
import { InvSky, Kit, M, Det, LocVar, BuildOut, ground, skyBg, sunLights, paintedPanel, vehicle, beacon, flakes } from "./invkit";
import type { Flags } from "./InvAir";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const SHIRTS = [0x2b3a55, 0x7a2b2b, 0x3d5a3a, 0x555555, 0x8a6a2a, 0x4b6fa8, 0x6a3d7a, 0xb8b0a0];
const CARS = [0xc8231b, 0x1f4fa8, 0xf2f2f2, 0x2a2a2a, 0xd9a21a, 0x3a6a3a];

function windowsTex(k: Kit, base: string, lit: number) {
  const { tx } = k.canvasTex(64, 128, (g) => { g.fillStyle = base; g.fillRect(0, 0, 64, 128); for (let y = 4; y < 128; y += 10) for (let x = 4; x < 64; x += 12) { g.fillStyle = k.r() < lit ? "#ffe2a0" : "#2a3038"; g.fillRect(x, y, 8, 6); } });
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping; return tx;
}
function building(k: Kit, x: number, z: number, w: number, h: number, d: number, tx: THREE.Texture, col: number) {
  const t = tx.clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, w / 2), Math.max(1, h / 4)); k.disposables.push(t);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ map: t, color: col, roughness: 0.9 })); m.position.set(x, h / 2, z); m.castShadow = m.receiveShadow = true; return k.add(m);
}

/** Calle de ciudad con edificios, coches, semáforos y emergencias. lay: 0 normal · 1 evacuación · 2 inundada · 3 noche con sirenas */
export function buildStreet(k: Kit, sky: InvSky, p: Flags, v: LocVar): BuildOut {
  const s = k.s; skyBg(k, sky, 20, 90);
  ground(k, 0x3a3a3e, 200);
  k.box(8, 0.02, 120, M(0x2a2a2e), 0, 0.02, -30); for (let i = 0; i < 30; i++) k.box(0.15, 0.03, 1.5, M(0xe8d24a), 0, 0.04, 10 - i * 4);
  for (const sx of [-1, 1]) k.box(3, 0.2, 120, M(0x7a7a76), sx * 5.5, 0.1, -30);
  const tx = windowsTex(k, "#6a6e76", sky === "night" ? 0.45 : 0.15);
  for (const sx of [-1, 1]) for (let i = 0; i < 10; i++) building(k, sx * (10 + k.r() * 2), 4 - i * 9, 6 + k.r() * 3, 10 + k.r() * 22, 7, tx, [0xc8c0b0, 0xa8b0b8, 0xb89a80, 0x9a9aa0][(i + v.lay) % 4]);
  const cars: THREE.Group[] = [];
  for (let i = 0; i < 8; i++) { const c = vehicle(k, CARS[i % 6], 1.9, 0.75, 0.9); c.position.set(i % 2 ? 1.8 : -1.8, 0, 2 - i * 5); c.rotation.y = i % 2 ? 0 : Math.PI; cars.push(c); }
  const beacons: ((t: number, ph?: number) => void)[] = [];
  if (v.lay !== 0) for (let i = 0; i < 3; i++) { const e = vehicle(k, i === 1 ? 0xf2f2f2 : 0xc8231b, 2.3, 1.1, 1.0); e.position.set(-2.5 + i * 2.4, 0, -6 - i * 2); e.rotation.y = 0.3; beacons.push(beacon(k, i % 2 ? 0x2a6aff : 0xff2a1a, e.position.x, 1.35, e.position.z)); }
  const crowd = v.lay === 1 ? 14 : 5;
  for (let i = 0; i < crowd; i++) k.person({ x: (i % 2 ? 5 : -5) + (k.r() - 0.5) * 2, z: 3 - i * 1.3, ry: (i % 2 ? 1 : -1) * 0.3 + (v.lay === 1 ? 0 : Math.PI), shirt: SHIRTS[i % SHIRTS.length] });
  const flood = new THREE.Mesh(new THREE.PlaneGeometry(30, 120), M(0x5a5a4a, { transparent: true, opacity: 0.85, roughness: 0.1 })); flood.rotation.x = -Math.PI / 2; flood.position.set(0, 0.45, -30); flood.visible = v.lay === 2; k.add(flood);
  sunLights(k, sky);
  return { pos: V(2.5, 3.2, 12), look: V(-0.5, 2.0, -8), area: [V(0, 5, -6), V(20, 10, 30)],
    details: [[-3.5, 1.6, -1, -2.5, 1.2, -6], [4.5, 1.7, 4, 5, 1.6, -2], [0, 14, 6, 0, 4, -20]] as Det[],
    update: (t) => { beacons.forEach((b, i) => b(t, i)); if (v.lay === 0) cars.forEach((c, i) => { c.position.z = 2 - i * 5 + ((t * (i % 2 ? 4 : -4)) % 10); }); } };
}

/** Edificio derrumbado: escombros, rescatistas, perro, grúa. lay: 0 de día · 1 noche con focos · 2 polvo · 3 lluvia */
export function buildRubble(k: Kit, sky: InvSky, _p: Flags, v: LocVar): BuildOut {
  const s = k.s; skyBg(k, sky, 15, 70);
  ground(k, 0x5a564e, 140);
  const tx = windowsTex(k, "#8a8680", 0.05);
  building(k, -9, -10, 6, 20, 7, tx, 0xb8b0a0); building(k, 9, -11, 7, 16, 7, tx, 0xa8a8a0);
  const conc = M(0x9a968c), steel = M(0x6a4a3a);
  for (let i = 0; i < 26; i++) { const sl = k.box(2 + k.r() * 3, 0.3, 2 + k.r() * 3, conc, (k.r() - 0.5) * 9, 0.2 + k.r() * 3.2, -6 + (k.r() - 0.5) * 8); sl.rotation.set((k.r() - 0.5) * 0.8, k.r() * 3, (k.r() - 0.5) * 0.8); }
  for (let i = 0; i < 12; i++) { const r = k.box(0.12, 3 + k.r() * 3, 0.12, steel, (k.r() - 0.5) * 8, 2, -6 + (k.r() - 0.5) * 6); r.rotation.set(k.r() - 0.5, 0, k.r() - 0.5); }
  const resc: THREE.Group[] = [];
  for (let i = 0; i < 6; i++) resc.push(k.person({ x: -3 + i * 1.3, y: 0.8 + (i % 3) * 0.6, z: -3 - (i % 2) * 2, ry: Math.PI + (k.r() - 0.5), shirt: [0xd9a21a, 0xd65a1a][i % 2], hardhat: true, cap: [0xf2f2f2, 0xd62828][i % 2] }));
  const dog = new THREE.Group(); k.add(dog); const db = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.4, 4, 8), M(0x3a2a1a)); db.rotation.z = Math.PI / 2; db.position.y = 0.35; dog.add(db); const dh = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), M(0x3a2a1a)); dh.position.set(0.32, 0.5, 0); dog.add(dh); dog.position.set(1, 1.2, -1.8);
  // grúa
  k.box(0.4, 14, 0.4, M(0xd9a21a), 6, 7, -2); const arm = k.box(12, 0.4, 0.4, M(0xd9a21a), 1, 14, -2); void arm;
  const flood: THREE.SpotLight[] = [];
  if (v.lay === 1) for (const sx of [-1, 1]) { const f = new THREE.SpotLight(0xf2f6ff, 80, 30, 0.5, 0.5, 1.2); f.position.set(sx * 8, 7, 6); f.target.position.set(0, 1, -6); f.userData.keep = true; s.add(f, f.target); flood.push(f); }
  const dust = v.lay === 2 ? flakes(k, "dust", V(0, 3, -5), V(16, 6, 12)) : () => undefined;
  sunLights(k, sky);
  return { pos: V(5, 5, 10), look: V(-0.5, 1.8, -5), area: [V(0, 4, -4), V(20, 8, 20)],
    details: [[1.8, 1.8, 0.8, 1, 1.2, -1.8], [-4.5, 3, -0.5, -2, 1.6, -4], [6, 9, 4, 0, 2, -6]] as Det[],
    update: (t) => { dust(t); resc.forEach((r, i) => { r.rotation.x = 0.15 + 0.12 * Math.sin(t * 3 + i); }); dog.position.x = 1 + 0.3 * Math.sin(t * 1.5); } };
}

/** Atrio de hotel con pasarelas colgantes y gente (tipo Hyatt Regency). lay 1–2: pasarelas caídas y escombros. */
export function buildAtrium(k: Kit, sky: InvSky, p: Flags, v: LocVar): BuildOut {
  const s = k.s; s.background = new THREE.Color(0x0e1014); s.fog = new THREE.Fog(0x0e1014, 14, 34);
  k.room([0x9a8a76, 0x8a8a8a, 0x7a6a5a, 0xa89a86][v.lay % 4], 0xd8d0c0, -12);
  for (const sx of [-1, 1]) for (let f = 0; f < 4; f++) { k.box(0.4, 0.3, 24, M(0xd8d0c0), sx * 7, 3 + f * 3, -2); for (let i = 0; i < 6; i++) k.box(0.05, 0.9, 0.05, M(0x8a8a8a), sx * 6.8, 3.6 + f * 3, -10 + i * 3); }
  const sky2 = new THREE.Mesh(new THREE.PlaneGeometry(14, 22), new THREE.MeshBasicMaterial({ map: k.skyTex(sky, false), toneMapped: false })); sky2.rotation.x = Math.PI / 2; sky2.position.set(0, 14, -2); k.add(sky2);
  const fallen = v.lay === 1 || v.lay === 2;
  for (const [y, z] of [[4.2, -4], [7.6, -4]] as number[][]) {
    const w = k.box(13.5, 0.3, 1.8, M(0xb8a890), 0, fallen ? 0.3 + (y > 5 ? 0.35 : 0) : y, z); if (fallen) w.rotation.z = y > 5 ? 0.04 : -0.03;
    for (const sz of [-0.85, 0.85]) k.box(13.5, 0.8, 0.06, M(0xa89880), 0, (fallen ? 0.7 + (y > 5 ? 0.35 : 0) : y + 0.5), z + sz);
    for (let i = 0; i < 4; i++) { const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, fallen ? 3 : 14 - y, 6), M(0x6a6a6a)); rod.position.set(-5 + i * 3.4, fallen ? 13 - 1.5 : (14 + y) / 2, z); k.add(rod); }
  }
  const crowd = fallen ? 8 : 18;
  for (let i = 0; i < crowd; i++) k.person({ x: (k.r() - 0.5) * 11, z: -8 + k.r() * 10, ry: k.r() * 6, shirt: SHIRTS[i % SHIRTS.length], face: k.r() < 0.4 });
  if (!fallen) for (let i = 0; i < 6; i++) k.person({ x: -5 + i * 2, y: 4.35, z: -4, ry: k.r() * 6, shirt: SHIRTS[(i + 3) % SHIRTS.length] });
  s.add(new THREE.HemisphereLight(0xfff2dd, 0x2a2420, 0.8));
  for (let i = 0; i < 3; i++) { const l = new THREE.PointLight(0xffe0b0, 12, 14, 1.4); l.position.set(-4 + i * 4, 10, -2); l.castShadow = i === 1; s.add(l); }
  const bc = fallen ? [beacon(k, 0xff2a1a, -5, 2.5, 3), beacon(k, 0x2a6aff, 5, 2.5, 3)] : [];
  return { pos: V(3, 3.2, 10), look: V(-0.5, 4, -4), bounds: { x: [-6, 6], y: [1, 12] }, area: [V(0, 6, -2), V(13, 12, 22)],
    details: [[-2, 5, 0, 0, 4.2, -4], [2.5, 1.7, 2, 0, 1.2, -4], [0, 11, 4, 0, 4, -4]] as Det[],
    update: (t) => { bc.forEach((b, i) => b(t, i)); void p; } };
}

/** Rascacielos en llamas visto desde la calle o desde otro edificio, con humo. lay cambia altura del fuego y punto de vista. */
export function buildHighrise(k: Kit, sky: InvSky, _p: Flags, v: LocVar): BuildOut {
  const s = k.s; skyBg(k, sky, 30, 160);
  ground(k, 0x3a3a3e, 300);
  const tx = windowsTex(k, "#5a6470", sky === "night" ? 0.5 : 0.1);
  const tower = building(k, 0, -14, 8, 60, 8, tx, 0xb0b8c4);
  for (let i = 0; i < 24; i++) building(k, (k.r() - 0.5) * 80, -30 - k.r() * 50, 5 + k.r() * 6, 10 + k.r() * 30, 6, tx, [0xa8a8a0, 0xb89a80, 0x9aa0a8][i % 3]);
  for (let i = 0; i < 6; i++) building(k, (i % 2 ? 1 : -1) * (14 + (i >> 1) * 7), 4 - (i >> 1) * 6, 6, 8 + k.r() * 12, 6, tx, 0x9a9a96);
  const fireY = [44, 30, 52, 20][v.lay % 4];
  const fm = new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.9, toneMapped: false }); fm.userData.keep = true;
  const flames: THREE.Mesh[] = []; for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 0), fm); k.add(m); flames.push(m); }
  const smoke = flakes(k, "smoke", V(4, fireY + 14, -14), V(10, 28, 10));
  const fire = new THREE.PointLight(0xff7a2a, 80, 40, 1.2); fire.position.set(0, fireY, -9.5); fire.userData.keep = true; s.add(fire);
  const beacons: ((t: number, ph?: number) => void)[] = [];
  for (let i = 0; i < 4; i++) { const e = vehicle(k, 0xc8231b, 2.4, 1.1, 1.0); e.position.set(-6 + i * 4, 0, -6 + (i % 2)); beacons.push(beacon(k, i % 2 ? 0x2a6aff : 0xff2a1a, e.position.x, 1.35, e.position.z)); }
  for (let i = 0; i < 8; i++) k.person({ x: -6 + i * 1.6, z: 6 + (i % 2), ry: Math.PI, shirt: SHIRTS[i % SHIRTS.length] });
  sunLights(k, sky);
  void tower;
  const low = v.lay % 2 === 0;
  return { pos: low ? V(18, 8, 52) : V(30, fireY - 3, 42), look: V(0, low ? fireY * 0.6 : fireY, -12), area: [V(0, 20, -6), V(40, 40, 40)],
    details: [[5, fireY + 1, 2, 0, fireY, -10], [-3, 2, 12, -2, 1.5, -5], [0, 1.8, 9, 0, fireY * 0.8, -12]] as Det[],
    update: (t) => { smoke(t); beacons.forEach((b, i) => b(t, i)); fire.intensity = 70 + 25 * Math.sin(t * 9);
      flames.forEach((m, i) => { const a = i / flames.length; m.position.set(-3.6 + (i % 8) * 1.05, fireY - 1 + Math.floor(i / 8) * 0.8 + 0.4 * Math.sin(t * 7 + i), -9.8); m.scale.setScalar(0.7 + 0.5 * Math.sin(t * 10 + a * 20)); }); } };
}

/** Andén o vagón de metro. lay: 0 andén · 1 humo en el túnel · 2 tren detenido con luz de emergencia · 3 vagón por dentro */
export function buildSubway(k: Kit, _sky: InvSky, p: Flags, v: LocVar): BuildOut {
  const s = k.s; s.background = new THREE.Color(0x050608); s.fog = new THREE.Fog(0x050608, 8, 30);
  const tile = M([0xe8e2d0, 0xb8c8c0, 0xd8c8a0, 0xc0c4cc][v.lay % 4]);
  k.box(5, 1.1, 40, M(0x7a7670), -3.5, 0.55, -12); k.box(0.3, 0.02, 40, M(0xe8d24a), -1.15, 1.12, -12);
  k.box(0.2, 6, 40, tile, -6, 3, -12); k.box(0.2, 6, 40, tile, 4.5, 3, -12); k.box(11, 0.2, 40, tile, -0.7, 6, -12);
  for (let i = 0; i < 8; i++) k.box(0.4, 5, 0.4, M(0x3a6a8a), -3, 3.6, -i * 5);
  const train = new THREE.Group(); k.add(train);
  for (let i = 0; i < 3; i++) { const car = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3, 12), M([0xc0c4cc, 0x8a9aaa, 0xd8d8d8, 0xb8b0a0][v.lay % 4])); car.position.set(1.4, 1.8, -6 - i * 12.5); train.add(car);
    for (let w = 0; w < 4; w++) { const win = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, 1.6), new THREE.MeshBasicMaterial({ color: 0xffeec0, toneMapped: false })); win.material.userData.keep = true; win.position.set(-0.01, 2.3, -6 - i * 12.5 - 4.5 + w * 3); train.add(win); } }
  train.visible = v.lay !== 1;
  for (let i = 0; i < 9; i++) k.person({ x: -4.5 + (i % 3) * 0.9, y: 1.1, z: -2 - i * 2.2, ry: Math.PI / 2 + (k.r() - 0.5), shirt: SHIRTS[i % SHIRTS.length], face: k.r() < 0.5 });
  const sm = v.lay === 1 ? flakes(k, "smoke", V(1, 3, -14), V(6, 5, 20)) : () => undefined;
  s.add(new THREE.HemisphereLight(0xfff6e0, 0x101010, 0.6));
  const lamps: THREE.PointLight[] = [];
  for (let i = 0; i < 5; i++) { const l = new THREE.PointLight(v.lay === 2 ? 0xff4a30 : 0xf2f6ff, 8, 9, 1.5); l.position.set(-2, 5.5, 2 - i * 6); s.add(l); lamps.push(l); }
  return { pos: V(-3.5, 2.8, 8), look: V(-1, 2, -10), bounds: { x: [-5.5, 0], y: [1.8, 5] }, area: [V(-1, 3, -10), V(9, 5, 24)],
    details: [[-2.5, 2.3, 0, -4.5, 2, -2], [-0.3, 2.2, 1.5, 1.4, 2.2, -6], [-5, 3.5, -4, -1, 1.5, -14]] as Det[],
    update: (t) => { sm(t); if (v.lay === 0) train.position.z = Math.max(-8, 30 - t * 9); lamps.forEach((l, i) => { if (v.lay === 2 || p.alert) l.intensity = 2 + 5 * Math.max(0, Math.sin(t * 5 + i)); }); } };
}

/** Hospital: pasillo de urgencias con camillas, monitores y personal. lay cambia colores y si llegan heridos. */
export function buildHospital(k: Kit, _sky: InvSky, p: Flags, v: LocVar): BuildOut {
  const s = k.s; s.background = new THREE.Color(0x0c0f12); s.fog = new THREE.Fog(0x0c0f12, 10, 26);
  k.room([0xb8c4c0, 0xc8c0b0, 0xa8b8c8, 0xc0c8b8][v.lay % 4], [0xe8eef0, 0xd8e8e0, 0xe8e0d0, 0xdce4ec][v.lay % 4], -10);
  for (const sx of [-1, 1]) k.box(0.2, 4, 24, M(0xe8eef0), sx * 3.2, 2, -2);
  const beds: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) { const g = new THREE.Group(); k.add(g); const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.15, 2), M(0xf2f4f6)); b.position.y = 0.85; g.add(b);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 2.05), M(0x9aa0a6)); fr.position.y = 0.75; g.add(fr); for (const sx of [-0.4, 0.4]) for (const sz of [-0.9, 0.9]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.75, 0.05), M(0x9aa0a6)); l.position.set(sx, 0.37, sz); g.add(l); }
    const pat = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 1.1, 4, 8), M(0x8ab0d0)); pat.rotation.x = Math.PI / 2; pat.position.set(0, 1.1, 0.1); g.add(pat);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), M(0xe2b48c)); hd.material.userData.keep = true; hd.position.set(0, 1.12, -0.85); g.add(hd);
    g.position.set(i % 2 ? 2 : -2, 0, -1 - Math.floor(i / 2) * 4.5); g.rotation.y = i % 2 ? 0.1 : -0.1; beds.push(g); }
  const mons: { tx: THREE.CanvasTexture; g: CanvasRenderingContext2D }[] = [];
  for (let i = 0; i < 2; i++) { const { tx, g } = k.canvasTex(256, 160, () => undefined); mons.push({ tx, g }); const m = new THREE.MeshBasicMaterial({ map: tx, toneMapped: false }); m.userData.keep = true; k.monitor(i ? 2.9 : -2.9, 1.9, -1.5, i ? -1.2 : 1.2, m, 0.8, 0.55); }
  for (let i = 0; i < 4; i++) k.person({ x: -1 + i * 0.7, z: -2.6 - (i % 2) * 2, ry: (k.r() - 0.5) * 2 + Math.PI * (i % 2), shirt: [0x3a8a8a, 0x2a6a9a, 0xf2f2f2, 0x6a9a6a][(i + v.lay) % 4], pants: 0x3a8a8a, face: true });
  s.add(new THREE.HemisphereLight(0xf2f8ff, 0x303438, 0.9));
  for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xf2f8ff, 7, 8, 1.5); l.position.set(0, 3.8, 1 - i * 3.5); l.castShadow = i === 1; s.add(l); }
  const red = new THREE.PointLight(0xff3b30, 0, 8, 1.5); red.position.set(0, 3.6, -3); red.userData.keep = true; s.add(red);
  return { pos: V(1.2, 2.6, 5.5), look: V(-0.3, 1.3, -4), bounds: { x: [-2.6, 2.6], y: [1.2, 3.6] }, area: [V(0, 2, -3), V(6, 4, 12)],
    details: [[-1.2, 1.7, 0.6, -2, 1.1, -1], [2.2, 2.2, -0.2, 2.9, 1.9, -1.5], [0.3, 1.9, -0.8, -0.3, 1.7, -2.6]] as Det[],
    update: (t) => { mons.forEach(({ tx, g }, i) => { g.fillStyle = "#020a06"; g.fillRect(0, 0, 256, 160); g.strokeStyle = "#5dff8a"; g.lineWidth = 3; g.beginPath();
        for (let x = 0; x < 256; x += 3) { const ph = ((x + t * 120 + i * 50) % 90); g.lineTo(x, 80 - (ph > 40 && ph < 46 ? 55 : ph > 46 && ph < 50 ? -25 : 0)); } g.stroke(); g.fillStyle = "#5dff8a"; g.font = "bold 28px monospace"; g.fillText(String(72 + i * 19), 190, 40); tx.needsUpdate = true; });
      red.intensity = p.alert ? 2 + 2 * Math.max(0, Math.sin(t * 6)) : 0; } };
}

/** Maqueta 3D de la ciudad vista desde arriba, con la zona del suceso marcada en rojo (mapa del caso). */
export function buildCitymap(k: Kit, sky: InvSky, _p: Flags, v: LocVar): BuildOut {
  const s = k.s; s.background = new THREE.Color([0x0a0d14, 0x101418, 0xd8dde4, 0x0d1016][v.lay % 4]); s.fog = new THREE.Fog(s.background as THREE.Color, 30, 90);
  ground(k, [0x1a1f28, 0x22262c, 0xe8eaec, 0x18202a][v.lay % 4], 200);
  const river = k.box(200, 0.05, 6, M([0x14304a, 0x1a3a5a, 0x9ac0d8, 0x123048][v.lay % 4]), 0, 0.02, 10); river.rotation.y = 0.3;
  const blk = M([0x3a4250, 0x4a4e56, 0xf2f2f2, 0x2a3442][v.lay % 4]);
  for (let gx = -8; gx <= 8; gx++) for (let gz = -10; gz <= 4; gz++) { if (k.r() < 0.15) continue; const h = 0.5 + k.r() * k.r() * 8; const b = k.box(1.6, h, 1.6, blk, gx * 2.4, h / 2, gz * 2.4); b.castShadow = true; }
  const hot = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.1, 32), new THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.55, toneMapped: false })); hot.material.userData.keep = true; hot.position.set(1.2, 0.1, -6); k.add(hot);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.08, 6, 40), new THREE.MeshBasicMaterial({ color: 0xff3b30, toneMapped: false })); ring.material.userData.keep = true; ring.rotation.x = Math.PI / 2; ring.position.set(1.2, 0.2, -6); k.add(ring);
  const pin = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 12), new THREE.MeshBasicMaterial({ color: 0xff3b30, toneMapped: false })); pin.material.userData.keep = true; pin.rotation.x = Math.PI; k.add(pin);
  s.add(new THREE.HemisphereLight(0xbcd0ff, 0x101010, 0.7));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(-10, 20, 10); sun.castShadow = true; sun.shadow.camera.left = sun.shadow.camera.bottom = -30; sun.shadow.camera.right = sun.shadow.camera.top = 30; s.add(sun);
  void sky;
  return { pos: V(6, 22, 12), look: V(1, 0, -6), area: [V(0, 6, -4), V(40, 12, 40)],
    details: [[3, 7, -1, 1.2, 0, -6], [-14, 10, 8, -2, 0, -6], [1.2, 30, -5.9, 1.2, 0, -6]] as Det[],
    update: (t) => { const sc = 1 + 0.25 * Math.sin(t * 3); ring.scale.set(sc, sc, sc); pin.position.set(1.2, 2.2 + 0.4 * Math.abs(Math.sin(t * 2.5)), -6); } };
}

/** Sala de juicio: estrado, juez, banquillo, público y jurado. */
export function buildCourtroom(k: Kit, _sky: InvSky, _p: Flags, v: LocVar): BuildOut {
  const s = k.s; s.background = new THREE.Color(0x0b0907); s.fog = new THREE.Fog(0x0b0907, 10, 22);
  const wood = M([0x6a4426, 0x5a3a22, 0x7a5434, 0x4a3020][v.lay % 4]);
  k.room(0x4a3a2a, [0xd8ccb4, 0xc8c0b0, 0xb8a890, 0xcfc4ac][v.lay % 4], -6);
  k.box(4.4, 1.6, 1.2, wood, 0, 0.8, -4.6); k.box(4.8, 0.12, 1.4, wood, 0, 1.66, -4.6);
  k.box(1.4, 2.4, 0.15, wood, 0, 2.6, -5.85);
  const seal = new THREE.Mesh(new THREE.CircleGeometry(0.7, 24), M(0xc8a24a)); seal.position.set(0, 3.9, -5.88); k.add(seal);
  k.person({ x: 0, y: 0.5, z: -5.1, ry: 0, shirt: 0x111111, pants: 0x111111, hair: 0x9a9a9a, seated: true, face: true });
  for (const sx of [-1.6, 1.6]) { k.box(1.8, 0.85, 0.8, wood, sx, 0.42, -1.6); k.person({ x: sx - 0.4, z: -1.0, ry: Math.PI, shirt: sx < 0 ? 0x1d1f26 : 0x2a3a5a, seated: true }); k.person({ x: sx + 0.4, z: -1.0, ry: Math.PI, shirt: 0x3a3a3a, seated: true }); }
  for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) k.person({ x: 3.6 + r * 0.8, y: r * 0.3, z: -4.4 + i * 0.7, ry: -Math.PI / 2, shirt: SHIRTS[(i + r * 3) % SHIRTS.length], seated: true, face: true });
  for (let r = 0; r < 2; r++) { k.box(6, 0.8, 0.5, wood, -0.6, 0.4, 1.2 + r * 1.3); for (let i = 0; i < 5; i++) k.person({ x: -3 + i * 1.2, z: 1.7 + r * 1.3, ry: Math.PI, shirt: SHIRTS[(i + r) % SHIRTS.length], seated: true }); }
  s.add(new THREE.HemisphereLight(0xfff0d8, 0x1a1208, 0.6));
  const key = new THREE.SpotLight(0xffe8c8, 35, 12, 0.6, 0.6, 1.4); key.position.set(0, 6, 0); key.target.position.set(0, 1.5, -4.5); key.castShadow = true; s.add(key, key.target);
  return { pos: V(-1.5, 3.0, 6.5), look: V(0.3, 2.0, -4), bounds: { x: [-4, 4], y: [1.2, 4.2] }, area: [V(0, 2.5, -1), V(9, 5, 10)],
    details: [[0.2, 2.6, -2.6, 0, 2.3, -5.1], [2, 1.8, -2.5, 3.9, 1.6, -3], [-2.4, 1.8, 0.4, -2, 1.5, -1]] as Det[],
    update: () => undefined };
}

/** Plató de noticias: presentadora, pantalla grande con «BREAKING NEWS», cámaras. lay cambia colores y titular. */
export function buildNewsroom(k: Kit, _sky: InvSky, _p: Flags, v: LocVar): BuildOut {
  const s = k.s; s.background = new THREE.Color(0x05070c); s.fog = new THREE.Fog(0x05070c, 10, 22);
  const accent = ["#c8231b", "#1f4fa8", "#d98a1a", "#2a7a5a"][v.lay % 4];
  k.room(0x1a1c22, 0x0d1220, -5);
  const { tx, g } = k.canvasTex(768, 432, () => undefined);
  const wallM = new THREE.MeshBasicMaterial({ map: tx, toneMapped: false }); wallM.userData.keep = true;
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.36), wallM); wall.position.set(0, 2.9, -4.85); k.add(wall);
  const draw = (t: number) => { g.fillStyle = "#0a1428"; g.fillRect(0, 0, 768, 432); g.fillStyle = "#1a2a4a"; for (let i = 0; i < 10; i++) g.fillRect(((i * 97 + t * 60) % 900) - 100, 40 + i * 30, 160, 14);
    g.fillStyle = accent; g.fillRect(0, 300, 768, 80); g.fillStyle = "#fff"; g.font = "bold 46px Arial"; g.textAlign = "center"; g.fillText("BREAKING NEWS", 384, 356); g.textAlign = "left";
    g.fillStyle = "#111"; g.fillRect(0, 380, 768, 52); g.fillStyle = "#fff"; g.font = "bold 30px Arial"; g.fillText("LIVE  ·  DEVELOPING STORY  ·  LIVE  ·  DEVELOPING STORY", 24 - ((t * 80) % 300), 416); tx.needsUpdate = true; };
  draw(0);
  const desk = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 1.0, 32, 1, false, Math.PI * 0.75, Math.PI * 0.5), M(0xe8eaee)); desk.position.set(0, 0.5, -1.4); k.add(desk);
  k.box(3.6, 0.08, 1.2, M(0x22262e), 0, 1.04, -2.6);
  k.person({ x: -0.6, z: -3.2, ry: 0, shirt: [0x7a1a2a, 0x1d2a4a, 0x2a2a2a, 0x3a5a7a][v.lay % 4], seated: true, face: true, hair: 0x3b2416 });
  k.person({ x: 0.7, z: -3.2, ry: -0.2, shirt: 0x1d1f26, seated: true, face: true, hair: 0x2a1a12 });
  for (const sx of [-2.4, 2.4]) { const cam = k.box(0.4, 0.4, 0.8, M(0x15171d), sx, 1.7, 2); cam.rotation.y = sx > 0 ? 0.35 : -0.35; k.box(0.1, 1.5, 0.1, M(0x15171d), sx, 0.75, 2); }
  s.add(new THREE.HemisphereLight(0x8aa0d0, 0x05070c, 0.5));
  const key = new THREE.SpotLight(0xfff3e0, 45, 12, 0.6, 0.5, 1.3); key.position.set(0, 5, 2.5); key.target.position.set(0, 1.5, -3); key.castShadow = true; s.add(key, key.target);
  const rim = new THREE.PointLight(parseInt(accent.slice(1), 16), 10, 8, 1.4); rim.position.set(0, 3, -4); s.add(rim);
  return { pos: V(1.6, 2.4, 5), look: V(0, 2.0, -3.5), bounds: { x: [-3.5, 3.5], y: [1.0, 4] }, area: [V(0, 2.5, -1), V(8, 5, 8)],
    details: [[-0.4, 1.9, -1.2, -0.6, 1.8, -3.2], [0, 2.9, -1.5, 0, 2.9, -4.85], [-2.9, 2.1, 3.2, -2.4, 1.7, 2]] as Det[],
    update: (t) => draw(t) };
}
