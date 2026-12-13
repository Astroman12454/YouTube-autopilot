// Decorados de la familia AIRE (2-12-2026): cabina de pasaje, avión en vuelo, pista, terminal, zona del accidente y sala radar.
// Cada uno acepta la variante (`v.lay` cambia la distribución) y se ve bien en vertical 9:16.
import * as THREE from "three";
import { InvSky, Kit, M, Det, LocVar, BuildOut, airliner, ground, skyBg, sunLights, paintedPanel, vehicle, beacon, radarScreen, fadeAt } from "./invkit";

export interface Flags { alert?: boolean; lost?: number }
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const SHIRTS = [0x2b3a55, 0x7a2b2b, 0x3d5a3a, 0x555555, 0x8a6a2a, 0x4b6fa8, 0x6a3d7a, 0xb8b0a0];

/** Cabina de pasajeros vista desde el pasillo. lay: 0 normal · 1 máscaras de oxígeno · 2 humo y luces de emergencia · 3 de noche con persianas */
export function buildCabin(k: Kit, sky: InvSky, p: Flags, v: LocVar): BuildOut {
  const s = k.s; s.background = new THREE.Color(0x0d1016); s.fog = new THREE.Fog(0x0d1016, 8, 20);
  const wall = M(0xe6e2d8), seatC = M([0x23395d, 0x5a2a2a, 0x2e4a3a, 0x3a3a46][v.lay % 4]);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 24), M(0x3b3f4a)); fl.rotation.x = -Math.PI / 2; fl.position.z = -6; fl.receiveShadow = true; k.add(fl);
  k.box(0.7, 0.01, 24, M(0x6b2a2a), 0, 0.01, -6);   // alfombra del pasillo
  for (const sx of [-1, 1]) {
    k.box(0.1, 2.6, 24, wall, sx * 1.8, 1.3, -6);
    const sun = k.skyTex(sky, false);
    for (let r = 0; r < 12; r++) {
      const z = 1 - r * 1.0;
      if (v.lay !== 3 || r % 3 === 0) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.42), new THREE.MeshBasicMaterial({ map: sun, toneMapped: false })); w.material.userData.keep = true; w.position.set(sx * 1.74, 1.45, z - 0.3); w.rotation.y = -sx * Math.PI / 2; k.add(w); }
      for (let c = 0; c < 3; c++) {
        const x = sx * (0.55 + c * 0.42);
        k.box(0.4, 0.12, 0.45, seatC, x, 0.5, z); k.box(0.4, 0.75, 0.1, seatC, x, 0.92, z + 0.2);
        if (k.r() < 0.7 && r > 0) { const hd = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), M([0xe2b48c, 0xc68e5e, 0x8d5a3b, 0xf0cfae][Math.floor(k.r() * 4)])); hd.material.userData.keep = true; hd.position.set(x, 1.25, z + 0.05); k.add(hd);
          const hr = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), M([0x2a1a12, 0x6b4a2a, 0x111111, 0xb08a50][Math.floor(k.r() * 4)])); hr.material.userData.keep = true; hr.position.copy(hd.position); hr.rotation.x = 0.4; k.add(hr); }
        if (v.lay === 1) { const tube = k.box(0.01, 0.5, 0.01, M(0xdddddd), x, 1.75, z - 0.1); tube.material = M(0xdddddd); const mask = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.08, 8), M(0xf5e27a)); mask.position.set(x, 1.48, z - 0.1); k.add(mask); }
      }
    }
    k.box(0.9, 0.45, 24, M(0xd8d4ca), sx * 1.3, 2.25, -6);   // maleteros
  }
  k.box(3.6, 0.1, 24, M(0xcfcac0), 0, 2.6, -6);
  const att = k.person({ x: 0, z: -4.5, ry: 0, shirt: 0x1f2f5a, pants: 0x1f2f5a, hair: 0x2a1a12, face: true });   // tripulante de cabina mirando hacia atrás
  att.scale.setScalar(0.95);
  s.add(new THREE.HemisphereLight(0xfff2dd, 0x22252e, v.lay >= 2 ? 0.25 : 0.9));
  const strips: THREE.PointLight[] = [];
  for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(v.lay >= 2 ? 0xff5a40 : 0xfff0d0, v.lay >= 2 ? 3 : 6, 5, 1.6); l.position.set(0, 2.4, -i * 3); s.add(l); strips.push(l); }
  const ex = new THREE.PointLight(0x4dff7a, 2, 3, 1.6); ex.position.set(0, 2.3, -11); s.add(ex);
  return { pos: V(0.25, 1.95, 3.2), look: V(0, 1.3, -6), bounds: { x: [-0.55, 0.55], y: [1.3, 2.3] }, area: [V(0, 1.4, -4), V(3, 2.4, 12)],
    details: [[0.55, 1.5, 0.2, 1.0, 1.2, -1.5], [-0.3, 1.7, -2.5, 0, 1.6, -4.6], [0.0, 2.2, 1.2, -1.2, 1.4, -3]] as Det[],
    update: (t) => { const a = p.alert || v.lay >= 2; strips.forEach((l, i) => { l.intensity = a ? 2 + 2.5 * Math.max(0, Math.sin(t * 7 + i)) : 6; }); } };
}

/** El avión en vuelo visto desde fuera, sobre nubes o terreno. lay: 0 mar de nubes · 1 campo y ríos · 2 montañas · 3 océano */
export function buildInflight(k: Kit, sky: InvSky, p: Flags, v: LocVar): BuildOut {
  const s = k.s; skyBg(k, sky, 25, 120);
  if (v.lay === 0) { const cm = M(sky === "night" ? 0x4a5570 : sky === "dusk" ? 0xe7b49a : 0xf2f4f8); cm.userData.keep = true; for (let i = 0; i < 90; i++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(2 + k.r() * 3, 1), cm); c.scale.y = 0.35; c.position.set((k.r() - 0.5) * 120, -7 - k.r() * 3, 20 - k.r() * 130); k.add(c); } }
  else { const g = ground(k, [0, 0x4f6b3a, 0x6d6a5e, 0x1d4a66][v.lay], 400); g.position.y = -30;
    if (v.lay === 1) for (let i = 0; i < 40; i++) k.box(6 + k.r() * 10, 0.1, 6 + k.r() * 10, M([0x6b8a43, 0x8a7a43, 0x4a6a35][i % 3]), (k.r() - 0.5) * 160, -29.9, -k.r() * 160);
    if (v.lay === 2) for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(6 + k.r() * 10, 8 + k.r() * 16, 5), M(0x6a6560)); m.position.set((k.r() - 0.5) * 180, -24, -20 - k.r() * 160); k.add(m);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(2.5, 4, 5), M(0xf2f2f2)); cap.position.set(m.position.x, m.position.y + 6, m.position.z); k.add(cap); } }
  sunLights(k, sky, false);
  const plane = airliner(k); plane.rotation.y = 0.5;
  const trail: THREE.Mesh[] = []; const sm = M(0x3a3a3e, { transparent: true, opacity: 0.6 });
  for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.25, 0), sm); k.add(m); trail.push(m); }
  const fire = new THREE.PointLight(0xff7a2a, 0, 5, 1.5); s.add(fire); fire.userData.keep = true;
  return { pos: V(-11, 4.5, 9.5), look: V(1, 0, -0.5), area: [V(0, 2, 0), V(30, 12, 30)],
    details: [[-3, 1.2, 5.5, 0.6, -0.4, 1.5], [9, 3, 9, 0, 0, 0], [-4, 9, -6, 0, 0, 0]] as Det[],
    update: (t) => {
      const bank = 0.12 * Math.sin(t * 0.6); plane.rotation.x = bank; plane.position.y = 0.25 * Math.sin(t * 0.8); plane.position.x = 0;
      const smoking = !!p.alert || p.lost !== undefined;
      trail.forEach((m, i) => { const d = ((i / trail.length + t * 0.4) % 1); m.visible = smoking; m.position.set(0.7 - Math.cos(0.5) * d * 9, -0.5 + 0.4 * d, 1.5 + Math.sin(0.5) * d * 9 * 0.3); m.scale.setScalar(0.6 + d * 3); });
      fire.position.set(0.7, -0.5, 1.5); fire.intensity = smoking ? 6 + 3 * Math.sin(t * 20) : 0;
      if (p.lost !== undefined) { const f = 1 - fadeAt(t, p.lost); plane.rotation.z = -0.5 * f; plane.position.y -= 3 * f; }
    } };
}

/** Pista y plataforma con bomberos. lay: 0 avión parado y camiones · 1 avión fuera de pista · 2 espuma y humo · 3 aproximación nocturna */
export function buildRunway(k: Kit, sky: InvSky, p: Flags, v: LocVar): BuildOut {
  const s = k.s; skyBg(k, sky, 20, 90);
  ground(k, sky === "night" ? 0x1c2418 : 0x55633f, 200);
  k.box(6, 0.02, 160, M(0x2e3036), 0, 0.01, -40);
  for (let i = 0; i < 30; i++) k.box(0.2, 0.03, 2.5, M(0xeeeeee), 0, 0.02, 20 - i * 6);
  const edge: THREE.PointLight[] = [];
  for (let i = 0; i < 22; i++) for (const sx of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), new THREE.MeshBasicMaterial({ color: i < 3 ? 0x5dff8a : 0xfff1c2, toneMapped: false })); b.material.userData.keep = true; b.position.set(sx * 3.2, 0.1, 10 - i * 4); k.add(b); }
  const plane = airliner(k); plane.position.set(v.lay === 1 ? 5 : 0.6, 0.65, -8); plane.rotation.y = v.lay === 1 ? 1.2 : Math.PI / 2 + 0.15; plane.scale.setScalar(1.3);
  if (v.lay === 1) plane.rotation.z = 0.12;
  const beacons: ((t: number, ph?: number) => void)[] = [];
  const nT = v.lay === 3 ? 0 : 3;
  for (let i = 0; i < nT; i++) { const tr = vehicle(k, 0xc8231b, 2.2, 1.0, 1.0); tr.position.set(-3.5 + i * 2.6, 0, -2 - (i % 2) * 2.5); tr.rotation.y = 0.4 - i * 0.35; beacons.push(beacon(k, i % 2 ? 0xff2a1a : 0x2a6aff, tr.position.x, 1.25, tr.position.z)); }
  for (let i = 0; i < (v.lay === 3 ? 0 : 4); i++) k.person({ x: -1.5 + i * 1.1, z: -4.5 - (i % 2) * 0.8, ry: Math.PI * 0.9, shirt: 0xd9a21a, pants: 0x2a2a2a, hardhat: true, cap: 0xf2f2f2 });
  // terminal y torre al fondo
  k.box(30, 4, 4, M(0x8a8f99), -6, 2, -60); const tw = k.box(1.6, 12, 1.6, M(0x9aa0aa), 14, 6, -55); tw.castShadow = false; k.box(3, 1.6, 3, M(0x2a3a4a), 14, 12.6, -55);
  sunLights(k, sky);
  const foam: THREE.Mesh[] = [];
  if (v.lay === 2) { const fm = M(0xf4f6f8); for (let i = 0; i < 60; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3 + k.r() * 0.4, 0), fm); m.position.set(-1 + (k.r() - 0.5) * 7, 0.15 + k.r() * 0.4, -8 + (k.r() - 0.5) * 4); k.add(m); foam.push(m); } }
  return { pos: V(-7.5, 4.6, 10), look: V(0, 1.2, -6), area: [V(0, 4, -6), V(30, 10, 30)],
    details: [[-1.5, 1.6, 2.6, -1.5, 1.2, -2], [4.5, 1.2, -1, 0.6, 1.4, -8], [0, 0.5, 6, 0, 0.3, -20]] as Det[],
    update: (t) => { beacons.forEach((b, i) => b(t, i * 1.3)); foam.forEach((m, i) => m.position.y = 0.2 + 0.05 * Math.sin(t * 2 + i)); void edge; } };
}

/** Terminal: ventanales con aviones, filas de asientos, panel de salidas y gente mirando. lay cambia el panel y la gente. */
export function buildTerminal(k: Kit, sky: InvSky, p: Flags, v: LocVar): BuildOut {
  const s = k.s; s.background = new THREE.Color(0x10141c); s.fog = null;
  k.room(0x9a958a, 0x3a3f4a, -6);
  k.window(sky, 0, 3.0, -6, 16, 4.8, sky !== "day");
  const pl = airliner(k); pl.position.set(-3, 1.4, -14); pl.rotation.y = 0.3; pl.scale.setScalar(1.4);
  ground(k, 0x5a5d62, 120).position.set(0, -0.02, -40);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const x = -3 + i * 0.6, z = 0.5 - r * 1.4; k.box(0.5, 0.08, 0.5, M(0x3a4a6a), x, 0.5, z); k.box(0.5, 0.5, 0.08, M(0x3a4a6a), x, 0.75, z + 0.22); }
  const status = ["DELAYED", "CANCELLED", "SEE AGENT", "ON TIME"];
  const board = paintedPanel(k, 3.2, 1.8, 1024, 576, (g, W, H) => {
    g.fillStyle = "#0b0e14"; g.fillRect(0, 0, W, H); g.fillStyle = "#ffd23a"; g.font = "bold 44px monospace"; g.fillText("DEPARTURES", 30, 60);
    for (let i = 0; i < 7; i++) { const st = status[(i + v.lay) % 4]; g.fillStyle = "#e8e8e8"; g.font = "bold 34px monospace"; g.fillText(`${["BOS", "LGA", "ORD", "CLT", "DEN", "SEA", "MIA"][i]}  ${10 + i}:${(i * 7) % 6}5`, 30, 130 + i * 62);
      g.fillStyle = st === "ON TIME" ? "#5dff8a" : "#ff4a3a"; g.fillText(st, 600, 130 + i * 62); }
  });
  board.position.set(3.2, 3.4, -2.5); board.rotation.y = -0.5; k.add(board); k.box(3.35, 1.95, 0.1, M(0x111318), 3.23, 3.4, -2.56).rotation.y = -0.5;
  const crowd = 5 + v.lay;
  for (let i = 0; i < crowd; i++) k.person({ x: -4 + i * 1.0 + k.r() * 0.3, z: -3.6 - k.r() * 1.2, ry: Math.PI + (k.r() - 0.5) * 0.6, shirt: SHIRTS[i % SHIRTS.length], hair: [0x2a1a12, 0x6b4a2a, 0x111111, 0xb08a50][i % 4] });
  s.add(new THREE.HemisphereLight(0xf2f0ea, 0x2a2620, 0.9));
  const key = new THREE.DirectionalLight(0xfff0dd, sky === "day" ? 2 : 0.6); key.position.set(0, 8, -10); key.castShadow = true; s.add(key);
  for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xfff0d0, 6, 8, 1.6); l.position.set(-6 + i * 4, 5, 0); s.add(l); }
  return { pos: V(2.5, 2.6, 6.5), look: V(-1, 2.2, -5), area: [V(0, 2, -2), V(14, 5, 8)],
    details: [[1.4, 3.3, 0.2, 3.2, 3.4, -2.5], [-2, 1.8, -0.8, -2, 1.7, -4], [0.5, 2.0, 1.5, -3, 1.6, -14]] as Det[],
    update: () => undefined };
}

/** Zona del accidente: restos del fuselaje en el terreno, humo y equipos de rescate. lay: 0 campo · 1 bosque · 2 nieve · 3 ladera de noche */
export function buildCrashsite(k: Kit, sky: InvSky, p: Flags, v: LocVar): BuildOut {
  const s = k.s; skyBg(k, sky, 14, 70);
  ground(k, [0x5f6b3a, 0x3a4a2a, 0xe8ecf0, 0x2a2a24][v.lay], 160);
  const white = M(0xdfe3e8), dark = M(0x2a2a2e);
  // fuselaje partido en tres trozos
  for (const [x, z, ry, len] of [[0, -4, 0.3, 3.2], [3.4, -6, -0.4, 2.4], [-3.2, -7, 1.2, 1.6]] as number[][]) {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, len, 14, 1, true), white); f.material.side = THREE.DoubleSide; f.rotation.set(0, ry, Math.PI / 2); f.position.set(x, 0.6, z); f.castShadow = true; k.add(f);
    const burn = new THREE.Mesh(new THREE.CylinderGeometry(0.77, 0.77, 0.4, 14, 1, true), dark); burn.material.side = THREE.DoubleSide; burn.rotation.copy(f.rotation); burn.position.set(x + Math.cos(ry) * len / 2, 0.6, z - Math.sin(ry) * len / 2); k.add(burn);
  }
  const fin = k.box(1.6, 2.0, 0.12, white, -3.6, 1.2, -6.5); fin.rotation.set(0, 1.1, 0.4);
  for (let i = 0; i < 40; i++) { const d = k.box(0.2 + k.r() * 0.5, 0.05, 0.2 + k.r() * 0.5, k.r() < 0.5 ? white : dark, (k.r() - 0.5) * 12, 0.05, -2 - k.r() * 9); d.rotation.y = k.r() * 6; }
  if (v.lay === 1) for (let i = 0; i < 40; i++) { const tr = new THREE.Mesh(new THREE.ConeGeometry(0.9, 3.5, 6), M(0x2a4a2a)); const x = (k.r() - 0.5) * 30; if (Math.abs(x) < 6) continue; tr.position.set(x, 1.75, -4 - k.r() * 20); k.add(tr); }
  const beacons: ((t: number, ph?: number) => void)[] = [];
  for (let i = 0; i < 2; i++) { const tr = vehicle(k, i ? 0xf2f2f2 : 0xc8231b, 2.0, 1.0, 0.95); tr.position.set(-5 + i * 9.5, 0, 0.5); tr.rotation.y = i ? -0.6 : 0.6; beacons.push(beacon(k, i ? 0x2a6aff : 0xff2a1a, tr.position.x, 1.25, tr.position.z)); }
  for (let i = 0; i < 5; i++) k.person({ x: (i % 2 ? 4.2 : -4.6) + (i >> 1) * 0.7, z: -2.5 - (i >> 1) * 1.4, ry: Math.PI + (k.r() - 0.5), shirt: 0xd9a21a, hardhat: true, cap: i % 2 ? 0xc8231b : 0xffc21a });
  const smoke: THREE.Mesh[] = []; const sm = M(0x2c2c30, { transparent: true, opacity: 0.55 });
  for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 0), sm); k.add(m); smoke.push(m); }
  sunLights(k, sky);
  const fire = new THREE.PointLight(0xff7a2a, 8, 10, 1.5); fire.position.set(0.5, 1.2, -4.5); fire.userData.keep = true; s.add(fire);
  return { pos: V(3.5, 5.2, 8.5), look: V(-0.3, 0.8, -5), area: [V(0, 3, -4), V(24, 8, 20)],
    details: [[1.6, 1.2, -1.2, 0, 0.7, -4.2], [-1, 1.8, 1.8, -2.5, 1.3, -1], [-6, 2.2, -1, -3.6, 1.2, -6.5]] as Det[],
    update: (t) => { beacons.forEach((b, i) => b(t, i)); fire.intensity = 7 + 3 * Math.sin(t * 13) + 2 * Math.sin(t * 7.3);
      smoke.forEach((m, i) => { const d = (i / smoke.length + t * 0.12) % 1; m.position.set(0.4 + d * 2.5 + Math.sin(i) * 0.6, 0.8 + d * 9, -4.5 - d * 2); m.scale.setScalar(0.6 + d * 3.2); }); } };
}

/** Sala radar (centro de aproximación): filas de consolas, controladores y mapa en la pared. */
export function buildTracon(k: Kit, sky: InvSky, p: Flags, v: LocVar): BuildOut {
  const s = k.s; s.background = new THREE.Color(0x05070c); s.fog = new THREE.Fog(0x05070c, 9, 24);
  k.room(0x15181f, 0x101522, -7);
  const wallMap = paintedPanel(k, 9, 3.2, 1536, 546, (g, W, H) => {
    g.fillStyle = "#04121c"; g.fillRect(0, 0, W, H); g.strokeStyle = "rgba(80,200,255,.5)"; g.lineWidth = 3;
    for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(k.r() * W, k.r() * H); for (let j = 0; j < 5; j++) g.lineTo(k.r() * W, k.r() * H); g.stroke(); }
    for (let i = 0; i < 24; i++) { g.fillStyle = i === 7 ? "#ff3b30" : "#7dffb0"; g.fillRect(k.r() * W, k.r() * H, 10, 10); }
    g.fillStyle = "#7fd0ff"; g.font = "bold 40px monospace"; g.fillText(["SECTOR 2", "APPROACH", "EN ROUTE", "TRACON"][v.lay % 4], 30, 60);
  });
  wallMap.position.set(0, 3.6, -6.85); k.add(wallMap);
  const radars: ReturnType<typeof radarScreen>[] = [];
  for (let row = 0; row < 2; row++) for (let i = 0; i < 4; i++) {
    const x = -3.6 + i * 2.4, z = -1.8 - row * 2.8;
    k.box(2.0, 0.1, 1.0, M(0x2a2e3a), x, 1.0, z); k.box(2.0, 0.9, 0.08, M(0x20232d), x, 0.5, z + 0.48);
    const rs = radarScreen(k, !!p.alert && row === 0 && i === 1); radars.push(rs);
    const mon = k.monitor(x, 1.75, z - 0.35, 0, rs.mat, 1.2, 1.0); mon.rotation.x = -0.15;
    if (k.r() < 0.85) k.person({ x, z: z + 0.75, ry: Math.PI, shirt: SHIRTS[(row * 4 + i) % SHIRTS.length], seated: true, headset: true, hair: [0x2a1a12, 0x6b6b6b, 0x111111][i % 3] });
  }
  s.add(new THREE.HemisphereLight(0x3a5a8a, 0x05070c, 0.4));
  for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0x46ff9a, 3, 4, 1.6); l.position.set(-3.6 + i * 2.4, 1.9, -1.9); s.add(l); }
  const top = new THREE.SpotLight(0xbcd4ff, 18, 14, 0.8, 0.6, 1.4); top.position.set(0, 6, 2); top.target.position.set(0, 0.8, -3); top.castShadow = true; s.add(top, top.target);
  const red = new THREE.PointLight(0xff3b30, 0, 8, 1.6); red.position.set(0, 3, -2); red.userData.keep = true; s.add(red);
  return { pos: V(3.2, 3.0, 4.2), look: V(-0.8, 1.6, -3.2), area: [V(0, 2.5, -3), V(10, 5, 8)],
    details: [[-1.2, 1.9, -0.9, -1.2, 1.75, -2.2], [0, 3.4, -2.5, 0, 3.6, -6.8], [2, 1.6, -0.5, 1.2, 1.4, -1]] as Det[],
    update: (t) => { radars.forEach((r, i) => r.draw(-1 + t * 2.2 + i, fadeAt(t, i === 1 ? p.lost : undefined))); red.intensity = p.alert ? 2.5 + 2.5 * Math.max(0, Math.sin(t * 8)) : 0; } };
}
