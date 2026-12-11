// Decorados de la familia MAR (2-12-2026): sala de máquinas, pasillo inundado, balsa salvavidas, helicóptero de rescate,
// puerto y sala de radio. Junto a ocean, freighter, bridge y seabed (Inv3D.tsx).
import * as THREE from "three";
import { InvSky, Kit, M, Det, LocVar, BuildOut, ground, skyBg, sunLights, paintedPanel, beacon } from "./invkit";
import type { Flags } from "./InvAir";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Mar animado reutilizable (malla con olas). */
export function seaMesh(k: Kit, color: number, size = 90, amp = 0.15) {
  const geo = new THREE.PlaneGeometry(size, size, 60, 60); geo.rotateX(-Math.PI / 2); k.disposables.push(geo);
  const sea = new THREE.Mesh(geo, M(color, { roughness: 0.35, metalness: 0.15 })); sea.receiveShadow = true; k.add(sea);
  const base = (geo.attributes.position.array as Float32Array).slice(); const arr = geo.attributes.position.array as Float32Array;
  const h = (x: number, z: number, t: number) => amp * (Math.sin(x * 0.45 + t * 1.2) + 0.7 * Math.sin(z * 0.6 - t * 0.9) + 0.3 * Math.sin((x + z) * 1.3 + t * 2));
  return { sea, h, update: (t: number) => { for (let i = 0; i < arr.length; i += 3) arr[i + 1] = base[i + 1] + h(base[i], base[i + 2], t); geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); } };
}

/** Sala de máquinas: motores, tuberías, manómetros y un mecánico. lay: 0 normal · 1 vapor · 2 agua entrando · 3 luz de emergencia */
export function buildEngineroom(k: Kit, _sky: InvSky, p: Flags, v: LocVar): BuildOut {
  const s = k.s; s.background = new THREE.Color(0x07080b); s.fog = new THREE.Fog(0x07080b, 7, 18);
  k.room(0x3a3d40, 0x2a2e33, -5);
  for (let i = 0; i < 12; i++) k.box(0.02, 0.02, 10, M(0x50555b), -2 + i * 0.35, 0.01, -1);   // rejilla
  const green = M(0x3d5a4a), grey = M(0x6a6f76);
  for (const sx of [-1, 1]) {
    const eng = k.box(1.6, 1.6, 4.2, green, sx * 1.9, 0.8, -2.2);
    for (let c = 0; c < 4; c++) k.box(0.5, 0.5, 0.5, grey, sx * 1.9, 1.85, -3.8 + c * 1.05);
  }
  for (let i = 0; i < 5; i++) { const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 12, 8), M([0xb84a2a, 0x8a8f96, 0xc8a02a][i % 3])); pipe.rotation.x = Math.PI / 2; pipe.position.set(-2.4 + i * 1.2, 3.2 + (i % 2) * 0.3, -1); k.add(pipe); }
  const gauges = paintedPanel(k, 2.4, 1.0, 512, 214, (g, W, H) => { g.fillStyle = "#1a1c20"; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 4; i++) { g.fillStyle = "#e8e4d8"; g.beginPath(); g.arc(64 + i * 128, 107, 50, 0, 7); g.fill(); g.strokeStyle = i === 2 ? "#d62828" : "#111"; g.lineWidth = 6; g.beginPath(); g.moveTo(64 + i * 128, 107); g.lineTo(64 + i * 128 + 36 * Math.cos(-0.5 - i), 107 + 36 * Math.sin(-0.5 - i)); g.stroke(); } });
  gauges.position.set(0, 2.1, -4.85); k.add(gauges);
  k.person({ x: 0.2, z: -2.8, ry: 0.4, shirt: 0x2a4a7a, pants: 0x2a4a7a, hardhat: true, cap: 0xf2f2f2, face: true });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(10, 12), M(0x1d3a4a, { transparent: true, opacity: 0.8, roughness: 0.2 })); water.rotation.x = -Math.PI / 2; water.visible = v.lay === 2; k.add(water);
  const steam: THREE.Mesh[] = []; const stm = M(0xdfe5ea, { transparent: true, opacity: 0.35 });
  if (v.lay === 1) for (let i = 0; i < 24; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 0), stm); k.add(m); steam.push(m); }
  s.add(new THREE.HemisphereLight(0x8a9aaa, 0x0a0a0a, 0.4));
  const lamps: THREE.PointLight[] = [];
  for (let i = 0; i < 3; i++) { const l = new THREE.PointLight(v.lay === 3 ? 0xff4a30 : 0xffd9a0, 7, 7, 1.5); l.position.set(0, 3.6, -i * 2); l.castShadow = i === 0; s.add(l); lamps.push(l); }
  return { pos: V(0.4, 2.3, 4.2), look: V(0, 1.4, -3), bounds: { x: [-0.9, 0.9], y: [0.8, 3.0] }, area: [V(0, 2, -2), V(5, 4, 8)],
    details: [[0.2, 2.0, -2.6, 0, 2.1, -4.8], [-0.4, 1.9, -1.3, 0.2, 1.9, -2.8], [0.6, 1.2, 0.5, -1.9, 1.2, -2.5]] as Det[],
    update: (t) => { water.position.y = 0.05 + (v.lay === 2 ? 0.35 + 0.25 * Math.min(1, t / 8) : 0) + 0.02 * Math.sin(t * 2);
      lamps.forEach((l, i) => { l.intensity = (p.alert || v.lay === 3) ? 3 + 4 * Math.max(0, Math.sin(t * 6 + i)) : 7; });
      steam.forEach((m, i) => { const d = (i / steam.length + t * 0.3) % 1; m.position.set(-1.4 + (i % 4) * 0.9, 3.1 - d * 1.5, -1 - (i % 3)); m.scale.setScalar(0.5 + d * 2); }); } };
}

/** Pasillo bajo cubierta inclinado, con el agua subiendo y una linterna. */
export function buildCorridor(k: Kit, _sky: InvSky, p: Flags, v: LocVar): BuildOut {
  const s = k.s; s.background = new THREE.Color(0x040507); s.fog = new THREE.Fog(0x040507, 4, 14);
  const g = new THREE.Group(); k.add(g); g.rotation.z = [0.1, -0.12, 0.14, 0.05][v.lay % 4];
  const wall = M([0xd8d4c4, 0xa8b4b8, 0xc4b494, 0x8a9a8a][v.lay % 4]);
  const fl = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 16), M(0x4a4a48)); fl.position.set(0, 0, -6); g.add(fl);
  for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.5, 16), wall); w.position.set(sx * 1.1, 1.25, -6); g.add(w);
    for (let i = 0; i < 4; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.9, 0.8), M(0x5a4a3a)); d.position.set(sx * 1.05, 0.95, -1.5 - i * 3.2); g.add(d);
      const port = new THREE.Mesh(new THREE.CircleGeometry(0.12, 12), M(0x10202a)); port.position.set(sx * 1.02, 1.5, -1.5 - i * 3.2); port.rotation.y = -sx * Math.PI / 2; g.add(port); } }
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 16), wall); ceil.position.set(0, 2.5, -6); g.add(ceil);
  for (let i = 0; i < 5; i++) { const pp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 16, 6), M(0x7a7f86)); pp.rotation.x = Math.PI / 2; pp.position.set(-0.7 + i * 0.25, 2.35, -6); g.add(pp); }
  const water = new THREE.Mesh(new THREE.PlaneGeometry(4, 18), M(0x163242, { transparent: true, opacity: 0.85, roughness: 0.15, metalness: 0.2 })); water.rotation.x = -Math.PI / 2; water.position.z = -6; k.add(water);
  const sailor = k.person({ x: 0, z: -4.5, ry: 0, shirt: 0xd9a21a, pants: 0x2a2a3a, face: true }); sailor.rotation.z = -g.rotation.z;
  s.add(new THREE.HemisphereLight(0x5a6a7a, 0x020304, 0.25));
  const torch = new THREE.SpotLight(0xfff2d0, 40, 14, 0.35, 0.5, 1.2); torch.position.set(0.3, 1.6, -4.2); torch.target.position.set(0, 0.8, 2); s.add(torch, torch.target);
  const emerg: THREE.PointLight[] = [];
  for (let i = 0; i < 3; i++) { const l = new THREE.PointLight(0xff3a20, 3, 5, 1.6); l.position.set(0, 2.2, -1 - i * 4); s.add(l); emerg.push(l); }
  return { pos: V(0, 1.6, 2.6), look: V(0, 1.2, -6), bounds: { x: [-0.6, 0.6], y: [0.9, 2.1] }, area: [V(0, 1.2, -5), V(2, 2.4, 12)],
    details: [[0.3, 1.5, -2.2, 0, 1.6, -4.5], [-0.5, 0.8, -1, 0, 0.4, -5], [0.4, 1.9, -1.5, -1, 1.5, -4.7]] as Det[],
    update: (t) => { water.position.y = 0.15 + 0.5 * Math.min(1, t / 10) + 0.04 * Math.sin(t * 1.6); torch.target.position.x = 0.8 * Math.sin(t * 0.9);
      emerg.forEach((l, i) => { l.intensity = 1.5 + 2.5 * Math.max(0, Math.sin(t * 5 + i * 1.7)) * (p.alert === false ? 0.5 : 1); }); } };
}

/** Balsa salvavidas con supervivientes en mar abierto. lay: 0 calma · 1 olas grandes · 2 bengala · 3 barco de rescate llegando */
export function buildLiferaft(k: Kit, sky: InvSky, _p: Flags, v: LocVar): BuildOut {
  const s = k.s; skyBg(k, sky, 18, 80);
  const { h, update: seaUp } = seaMesh(k, sky === "day" ? 0x2a6a8a : 0x0f2a44, 120, v.lay === 1 ? 0.45 : 0.15);
  const raft = new THREE.Group(); k.add(raft);
  const tube = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.28, 10, 24), M(0xff6a1a)); tube.rotation.x = Math.PI / 2; raft.add(tube);
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(1.3, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.32), M(0xff7a2a)); canopy.position.y = 0.2; canopy.visible = v.lay % 2 === 0; raft.add(canopy);
  for (let i = 0; i < 4; i++) { const pr = k.person({ x: Math.cos(i * 1.6) * 0.6, z: Math.sin(i * 1.6) * 0.6, ry: i * 1.6 + Math.PI, shirt: [0xd9a21a, 0x2b3a55, 0x7a2b2b, 0x555555][i], seated: true, face: true }); raft.remove(pr); raft.add(pr); pr.scale.setScalar(0.8); pr.position.y = -0.35; }
  let flare: THREE.PointLight | null = null; const flareM = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff3020, toneMapped: false }));
  if (v.lay === 2) { flare = new THREE.PointLight(0xff3020, 12, 16, 1.4); flare.userData.keep = true; s.add(flare); k.add(flareM); }
  const ship = new THREE.Group(); if (v.lay === 3) { k.add(ship); const hull = new THREE.Mesh(new THREE.BoxGeometry(10, 2, 2.6), M(0xf2f2f2)); hull.position.y = 0.8; ship.add(hull); const band = new THREE.Mesh(new THREE.BoxGeometry(10.1, 0.4, 2.65), M(0xc8231b)); band.position.y = 1.2; ship.add(band); const sup = new THREE.Mesh(new THREE.BoxGeometry(3, 2, 2.2), M(0xffffff)); sup.position.set(-2, 2.8, 0); ship.add(sup); ship.position.set(-8, 0, -22); ship.rotation.y = 0.5; }
  sunLights(k, sky);
  return { pos: V(3.2, 2.6, 5.5), look: V(0, 0.3, 0), area: [V(0, 3, 0), V(20, 8, 20)],
    details: [[1.2, 1.0, 1.8, 0, 0.4, 0], [-3.5, 0.6, 3, 0, 0.5, 0], [0.5, 6, 2, 0, 0, 0]] as Det[],
    update: (t) => { seaUp(t); raft.position.y = h(0, 0, t) + 0.1; raft.rotation.x = 0.12 * Math.sin(t * 1.1); raft.rotation.z = 0.1 * Math.sin(t * 0.8 + 1);
      if (flare) { const y = 1 + ((t * 3) % 12); flare.position.set(0.5, y, -0.5); flareM.position.copy(flare.position); }
      if (v.lay === 3) ship.position.z = -22 + Math.min(8, t * 0.8); } };
}

/** Helicóptero de rescate sobre el mar con el cable bajando a un nadador. */
export function buildHelo(k: Kit, sky: InvSky, _p: Flags, v: LocVar): BuildOut {
  const s = k.s; skyBg(k, sky, 18, 80);
  const { update: seaUp } = seaMesh(k, sky === "day" ? 0x2a6a8a : 0x0f2a44, 120, 0.3);
  const hc = new THREE.Group(); k.add(hc); hc.position.set(0, 7, -2);
  const col = [0xd8661a, 0xc8231b, 0xf2f2f2, 0x2a3a5a][v.lay % 4];
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.8, 2.2, 6, 12), M(col)); body.rotation.z = Math.PI / 2; hc.add(body);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.3, 3, 8), M(col)); tail.rotation.z = Math.PI / 2; tail.position.x = -2.8; hc.add(tail);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, 0.08), M(col)); fin.position.set(-4.2, 0.4, 0); hc.add(fin);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 8, 0, Math.PI), M(0x1b2a3a, { roughness: 0.15 })); glass.position.x = 1.3; glass.rotation.y = -Math.PI / 2; hc.add(glass);
  const rotor = new THREE.Group(); rotor.position.y = 1.0; hc.add(rotor);
  for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.04, 0.22), M(0x222222)); b.rotation.y = (i * Math.PI) / 4; rotor.add(b); }
  for (const sz of [-0.6, 0.6]) k.box(2.2, 0.06, 0.06, M(0x222222), 0, -0.95, sz, hc);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 4), M(0x111111)); k.add(cable);
  const swimmer = k.person({ x: 0.3, z: -2, ry: 0.5, shirt: 0xd9a21a, face: true }); swimmer.scale.setScalar(0.8);
  const spot = new THREE.SpotLight(0xfff6e0, sky === "night" ? 60 : 0, 20, 0.35, 0.5, 1.2); spot.userData.keep = true; s.add(spot, spot.target);
  const spray: THREE.Mesh[] = []; const sm = M(0xe8eef2, { transparent: true, opacity: 0.6 });
  for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 0), sm); k.add(m); spray.push(m); }
  sunLights(k, sky);
  const blink = beacon(k, 0xff2a1a, 0, 0, 0);
  return { pos: V(9, 5, 15), look: V(0, 4.3, -2), area: [V(0, 4, -2), V(24, 10, 24)],
    details: [[1.6, 1.2, 1.5, 0.3, 0.4, -2], [2.5, 6.5, 2, 0, 7, -2], [-4, 0.8, 4, 0, 4, -2]] as Det[],
    update: (t) => { seaUp(t); rotor.rotation.y = t * 22; hc.position.y = 7 + 0.15 * Math.sin(t * 1.3); hc.rotation.z = 0.04 * Math.sin(t);
      const len = 3 + 2.5 * Math.min(1, t / 6); swimmer.position.set(0.3, Math.max(-0.6, 6.6 - len - 1.2), -2);
      cable.scale.y = len; cable.position.set(0.3, 6.1 - len / 2, -2);
      spot.position.set(0.8, 6.2, -2); spot.target.position.set(0.3, 0, -2);
      spray.forEach((m, i) => { const a = i * 2.4 + t * 3; const r = 1.5 + ((i * 0.37 + t) % 3); m.position.set(Math.cos(a) * r, 0.2 + 0.2 * Math.sin(t * 5 + i), -2 + Math.sin(a) * r); });
      blink(t); } };
}

/** Puerto: muelle, grúas, contenedores y un barco atracado. lay cambia colores, grúas y si hay humo o luces de emergencia. */
export function buildPort(k: Kit, sky: InvSky, p: Flags, v: LocVar): BuildOut {
  const s = k.s; skyBg(k, sky, 25, 110);
  const { update: seaUp } = seaMesh(k, sky === "day" ? 0x2f5a6a : 0x0d2232, 140, 0.08);
  k.box(60, 1.2, 14, M(0x6a6a66), -6, 0.5, 6);   // muelle
  const ccol = [0xc8231b, 0x1f4fa8, 0x2a7a3a, 0xd98a1a, 0x7a7a7a];
  for (let i = 0; i < 26; i++) k.box(2.4, 1.0, 1.0, M(ccol[(i + v.lay) % 5]), -26 + (i % 9) * 2.6, 1.6 + Math.floor(i / 9) * 1.02, 8 + (i % 2) * 1.1);
  for (let c = 0; c < 2 + (v.lay % 2); c++) { const x = -8 + c * 7; const cm = M([0xd9a21a, 0x2a5aa8, 0xc8231b][c % 3]);
    for (const sz of [3, 6]) k.box(0.5, 9, 0.5, cm, x, 5.5, sz); k.box(0.6, 0.6, 14, cm, x, 10, -1); k.box(1.2, 1.2, 1.2, M(0x333333), x, 9.2, -3); }
  const ship = new THREE.Group(); k.add(ship); ship.position.set(-2, 0, -4);
  const hull = new THREE.Mesh(new THREE.BoxGeometry(22, 3, 4.5), M([0x5a1d1a, 0x1d2a4a, 0x2a3a2a, 0x3a3a3a][v.lay % 4])); hull.position.y = 1.2; ship.add(hull);
  const sup = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 4), M(0xf2f2f2)); sup.position.set(-8, 4.6, 0); ship.add(sup);
  for (let i = 0; i < 12; i++) { const cc = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 1.0), M(ccol[i % 5])); cc.position.set(-4 + (i % 6) * 1.8, 3.2 + Math.floor(i / 6), -0.8 + (i % 2) * 1.6); ship.add(cc); }
  for (let i = 0; i < 4; i++) k.person({ x: -3 + i * 1.6, y: 1.1, z: 2.2 + (i % 2), ry: Math.PI + 0.3, shirt: 0xd9a21a, hardhat: true });
  const bc = [beacon(k, 0xff2a1a, 4, 2.2, 3), beacon(k, 0x2a6aff, 6, 2.2, 3.5)];
  sunLights(k, sky);
  return { pos: V(14, 10, 24), look: V(-2, 3, -3), area: [V(0, 5, 0), V(40, 12, 30)],
    details: [[2, 2.6, 6.5, -1, 2, 2.5], [-9, 11, 4, -8, 9, -3], [6, 1.6, 1, -2, 2, -4]] as Det[],
    update: (t) => { seaUp(t); ship.rotation.z = 0.01 * Math.sin(t * 0.7); bc.forEach((b, i) => (p.alert || v.lay === 3) && b(t, i)); } };
}

/** Sala de radio del barco o de guardacostas: emisoras, micrófono, mapa de cartas y un operador. */
export function buildRadioroom(k: Kit, sky: InvSky, p: Flags, v: LocVar): BuildOut {
  const s = k.s; s.background = new THREE.Color(0x06070a); s.fog = new THREE.Fog(0x06070a, 7, 16);
  k.room(0x3a342a, [0x2e3a3a, 0x3a3226, 0x2a2e3a, 0x3a2a2a][v.lay % 4], -3.5);
  const port = k.window(sky, 2.2, 2.6, -3.5, 1.4, 1.1, false); port.scale.set(1, 1, 1);
  k.box(4, 0.1, 1.2, M(0x4a3a2a), -0.3, 1.0, -2.5);
  const dials: { tx: THREE.CanvasTexture; g: CanvasRenderingContext2D }[] = [];
  for (let i = 0; i < 3; i++) {
    k.box(1.1, 0.8, 0.6, M([0x4a4f3a, 0x3a3f46, 0x2a2e33][i]), -1.5 + i * 1.2, 1.45, -2.7);
    const { tx, g } = k.canvasTex(256, 128, () => undefined); dials.push({ tx, g });
    const m = new THREE.MeshBasicMaterial({ map: tx, toneMapped: false }); m.userData.keep = true;
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), m); pl.position.set(-1.5 + i * 1.2, 1.5, -2.39); k.add(pl);
  }
  const chart = paintedPanel(k, 2.4, 1.5, 512, 320, (g, W, H) => { g.fillStyle = "#cdd9c4"; g.fillRect(0, 0, W, H); g.fillStyle = "#9ab8c8"; g.fillRect(0, H * 0.45, W, H); g.strokeStyle = "#5a6a5a"; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(i * 44, 0); g.lineTo(i * 44, H); g.stroke(); } g.fillStyle = "#d62828"; g.beginPath(); g.arc(W * 0.6, H * 0.62, 9, 0, 7); g.fill(); });
  chart.position.set(-1.4, 2.9, -3.35); k.add(chart);
  const mic = k.box(0.08, 0.25, 0.08, M(0x111111), 0.4, 1.2, -2.2);
  k.person({ x: 0.2, z: -1.6, ry: Math.PI, shirt: [0x2b3a55, 0xf2f2f2, 0x3a3a3a, 0x2a4a3a][v.lay % 4], seated: true, headset: true });
  k.box(0.7, 0.08, 0.7, M(0x1f222b), 0.2, 0.6, -1.5);
  s.add(new THREE.HemisphereLight(0x7a8aa0, 0x0a0806, 0.35));
  const lamp = new THREE.SpotLight(0xffc98a, 30, 7, 0.7, 0.5, 1.4); lamp.position.set(0.5, 3.2, -1.5); lamp.target.position.set(-0.3, 1, -2.5); lamp.castShadow = true; s.add(lamp, lamp.target);
  const glow = new THREE.PointLight(0x7dffb0, 3, 3, 1.6); glow.position.set(-0.3, 1.6, -2.1); s.add(glow);
  const red = new THREE.PointLight(0xff3b30, 0, 5, 1.6); red.position.set(0, 2.6, -1.5); red.userData.keep = true; s.add(red);
  void mic;
  return { pos: V(1.6, 2.4, 2.4), look: V(-0.4, 1.6, -2.6), bounds: { x: [-2.5, 2.5], y: [1.0, 3.2] }, area: [V(0, 1.8, -1.5), V(5, 3.4, 4)],
    details: [[-0.4, 1.7, -1.2, -0.3, 1.5, -2.4], [0.9, 1.6, -0.6, 0.2, 1.7, -1.6], [-1.2, 2.6, -1.6, -1.4, 2.9, -3.35]] as Det[],
    update: (t) => { dials.forEach(({ tx, g }, i) => { g.fillStyle = "#0a1a10"; g.fillRect(0, 0, 256, 128); g.strokeStyle = "#5dff8a"; g.lineWidth = 3; g.beginPath(); for (let x = 0; x < 256; x += 6) g.lineTo(x, 64 + (20 + 15 * i) * Math.sin(x * 0.08 + t * (4 + i)) * Math.sin(t * 2 + i)); g.stroke(); tx.needsUpdate = true; });
      red.intensity = p.alert ? 2 + 2 * Math.max(0, Math.sin(t * 7)) : 0; } };
}

export { ground };
