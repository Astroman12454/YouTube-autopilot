// Decorados comunes a todas las familias (2-12-2026): rueda de prensa y sala de crisis.
import * as THREE from "three";
import { InvSky, Kit, M, Det, LocVar, BuildOut, paintedPanel } from "./invkit";
import type { Flags } from "./InvAir";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const SHIRTS = [0x2b3a55, 0x7a2b2b, 0x3d5a3a, 0x555555, 0x8a6a2a, 0x4b6fa8, 0x6a3d7a, 0xb8b0a0];

/** Rueda de prensa: atril con micrófonos, fondo con rótulo, cámaras y periodistas de espaldas. lay cambia rótulo y luz. */
export function buildPress(k: Kit, _sky: InvSky, _p: Flags, v: LocVar): BuildOut {
  const s = k.s; s.background = new THREE.Color(0x0a0c12); s.fog = new THREE.Fog(0x0a0c12, 10, 22);
  k.room(0x2a2a30, [0x1d2a44, 0x3a1e22, 0x22302a, 0x2a2a2e][v.lay % 4], -4);
  const back = paintedPanel(k, 6, 2.2, 1200, 440, (g, W, H) => {
    g.fillStyle = ["#13254a", "#4a1a1e", "#1e3a2c", "#24262c"][v.lay % 4]; g.fillRect(0, 0, W, H);
    g.fillStyle = "rgba(255,255,255,.08)"; for (let i = 0; i < 12; i++) g.fillRect(i * 110, 0, 50, H);
    g.fillStyle = "#ffffff"; g.textAlign = "center"; const t2 = [["PRESS", "BRIEFING"], ["INVESTIGATION", "UPDATE"], ["EMERGENCY", "BRIEFING"], ["OFFICIAL", "STATEMENT"]][v.lay % 4];
    g.font = "bold 74px Arial"; g.fillText(t2[0], W / 2, H / 2 - 12); g.font = "bold 50px Arial"; g.fillText(t2[1], W / 2, H / 2 + 58);
  });
  back.scale.set(0.55, 0.85, 1); back.position.set(0, 2.7, -3.85); k.add(back);
  k.box(0.9, 1.25, 0.6, M(0x5a3d26), 0, 0.62, -2.6); k.box(1.0, 0.08, 0.7, M(0x3c2a1b), 0, 1.28, -2.6);
  for (let i = 0; i < 7; i++) { const mic = k.box(0.04, 0.4, 0.04, M(0x111111), -0.3 + i * 0.1, 1.5, -2.35); mic.rotation.x = 0.4; const head = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), M([0xc8231b, 0x1f4fa8, 0xffc21a, 0x111111][i % 4])); head.position.set(-0.3 + i * 0.1, 1.7, -2.25); k.add(head); }
  k.person({ x: 0, z: -3.1, ry: 0, shirt: 0x1d1f26, pants: 0x1d1f26, hair: v.lay % 2 ? 0x6b6b6b : 0x2a1a12, face: true });
  for (const sx of [-1.6, 1.6]) k.person({ x: sx, z: -3.3, ry: 0, shirt: 0x2a2f3a, pants: 0x2a2f3a, hair: 0x2a1a12, face: true });
  for (let i = 0; i < 9; i++) k.person({ x: -3 + (i % 5) * 1.5 + (i > 4 ? 0.7 : 0), z: 0.6 + (i > 4 ? 1.3 : 0), ry: Math.PI, shirt: SHIRTS[i % SHIRTS.length], seated: true });
  for (const sx of [-2.6, 2.6]) { const cam = k.box(0.35, 0.35, 0.7, M(0x15171d), sx, 1.9, 1.4); cam.rotation.y = sx > 0 ? 0.4 : -0.4; for (const a of [-0.2, 0.2]) { const leg = k.box(0.04, 1.8, 0.04, M(0x15171d), sx + a, 0.9, 1.4); leg.rotation.z = a; } }
  s.add(new THREE.HemisphereLight(0x9aa8c8, 0x0a0a0f, 0.5));
  const key = new THREE.SpotLight(0xfff3e0, 60, 14, 0.5, 0.5, 1.3); key.position.set(0, 5, 2); key.target.position.set(0, 1.5, -3); key.castShadow = true; s.add(key, key.target);
  const flashes: THREE.PointLight[] = [];
  for (let i = 0; i < 3; i++) { const f = new THREE.PointLight(0xffffff, 0, 8, 1.5); f.position.set(-2 + i * 2, 1.8, 1); f.userData.keep = true; s.add(f); flashes.push(f); }
  return { pos: V(1.2, 2.4, 5.5), look: V(0, 1.9, -3), area: [V(0, 2, -1), V(8, 4, 8)],
    details: [[0.3, 1.9, -1.2, 0, 1.9, -3.1], [-1.9, 2.1, 2.6, -2.6, 1.9, 1.4], [0, 2.6, -0.5, 0, 2.6, -3.85]] as Det[],
    update: (t) => { flashes.forEach((f, i) => { f.intensity = (t * 2.3 + i * 0.37) % 1.7 < 0.06 ? 30 : 0; }); } };
}

/** Sala de crisis: videowall con mapa y vídeo, mesa larga y responsables de pie. */
export function buildCrisis(k: Kit, _sky: InvSky, p: Flags, v: LocVar): BuildOut {
  const s = k.s; s.background = new THREE.Color(0x06080d); s.fog = new THREE.Fog(0x06080d, 10, 24);
  k.room(0x1a1d24, 0x12151c, -5);
  const tiles: { tx: THREE.CanvasTexture; g: CanvasRenderingContext2D; i: number }[] = [];
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
    const { tx, g } = k.canvasTex(320, 180, () => undefined);
    const m = new THREE.MeshBasicMaterial({ map: tx, toneMapped: false }); m.userData.keep = true;
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.07), m); pl.position.set(-2.9 + c * 1.95, 2.3 + r * 1.12, -4.85); k.add(pl); tiles.push({ tx, g, i: r * 4 + c });
  }
  const draw = (t: number) => tiles.forEach(({ tx, g, i }) => {
    const kind = (i + v.lay) % 4;
    g.fillStyle = ["#061a12", "#0b1526", "#1a0d0d", "#10131a"][kind]; g.fillRect(0, 0, 320, 180);
    if (kind === 0) { g.strokeStyle = "#3cff8c"; g.lineWidth = 2; g.beginPath(); for (let x = 0; x < 320; x += 8) g.lineTo(x, 90 + 40 * Math.sin(x * 0.05 + t * 2 + i)); g.stroke(); }
    if (kind === 1) { g.fillStyle = "#1d3a5a"; for (let j = 0; j < 6; j++) g.fillRect(20 + j * 48, 40 + ((j * 37) % 60), 36, 80); g.fillStyle = "#ff3b30"; g.beginPath(); g.arc(160 + 40 * Math.sin(t), 90, 8 + 3 * Math.sin(t * 6), 0, 7); g.fill(); }
    if (kind === 2) { g.fillStyle = "#ff3b30"; g.font = "bold 34px Arial"; g.fillText(Math.floor(t * 2) % 2 ? "ALERT" : "", 100, 100); g.fillStyle = "#552222"; g.fillRect(20, 130, 280, 16); g.fillStyle = "#ff6b5e"; g.fillRect(20, 130, (t * 40 + i * 30) % 280, 16); }
    if (kind === 3) { g.fillStyle = "#3a4a5a"; g.fillRect(30, 30, 260, 120); g.fillStyle = "#b8c4d0"; g.fillRect(30 + ((t * 30) % 220), 60, 40, 60); }
    tx.needsUpdate = true;
  });
  draw(0);
  k.box(5.5, 0.1, 1.6, M(0x2a2e3a), 0, 1.0, -1.5);
  for (let i = 0; i < 6; i++) k.person({ x: -2.2 + i * 0.9, z: i % 2 ? -0.4 : -2.6, ry: i % 2 ? Math.PI : 0, shirt: SHIRTS[(i + v.lay) % SHIRTS.length], seated: true, face: i % 2 === 0 });
  k.person({ x: 2.9, z: -3.2, ry: -0.6, shirt: 0x1d1f26, face: true });
  s.add(new THREE.HemisphereLight(0x4a6a9a, 0x06080d, 0.45));
  const wall = new THREE.PointLight(0x7fb0ff, 10, 8, 1.4); wall.position.set(0, 2.8, -3.6); s.add(wall);
  const top = new THREE.SpotLight(0xfff0dd, 22, 10, 0.7, 0.6, 1.4); top.position.set(0, 5, 0); top.target.position.set(0, 1, -1.5); top.castShadow = true; s.add(top, top.target);
  const red = new THREE.PointLight(0xff3b30, 0, 9, 1.5); red.position.set(0, 3.5, -1); red.userData.keep = true; s.add(red);
  return { pos: V(2.4, 2.8, 4.5), look: V(-0.4, 2.2, -4), area: [V(0, 2.5, -1.5), V(9, 5, 8)],
    details: [[-0.9, 2.9, -2.4, -0.9, 2.85, -4.85], [1.5, 1.7, 0.6, 0, 1.6, -2.6], [3.4, 2.2, -1.5, 2.9, 2.0, -3.2]] as Det[],
    update: (t) => { draw(t); red.intensity = p.alert ? 2 + 2 * Math.max(0, Math.sin(t * 7)) : 0; } };
}
