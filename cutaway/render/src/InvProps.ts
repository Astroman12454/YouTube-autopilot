// Biblioteca de piezas 3D low-poly (2-12-2026) para montar escenarios desde datos (scenarios/*.json, ver InvCompose.ts).
// Cada pieza se construye en el origen, mirando hacia +z (hacia la cámara por defecto), y devuelve un Group.
// Opciones comunes: c (color principal), c2 (secundario), w/h/d (medidas), n (cantidad), text, lit (luces encendidas).
import * as THREE from "three";
import { Kit, M, airliner } from "./invkit";

export type O = Record<string, any>;   // eslint-disable-line @typescript-eslint/no-explicit-any
type P = (k: Kit, g: THREE.Group, o: O) => ((t: number) => void) | void;

const mesh = (g: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const e = new THREE.Mesh(geo, m); e.position.set(x, y, z); e.castShadow = e.receiveShadow = true; g.add(e); return e; };
const bx = (g: THREE.Object3D, w: number, h: number, d: number, c: number | THREE.Material, x = 0, y = 0, z = 0) => mesh(g, new THREE.BoxGeometry(w, h, d), typeof c === "number" ? M(c) : c, x, y, z);
const cy = (g: THREE.Object3D, r1: number, r2: number, h: number, c: number | THREE.Material, x = 0, y = 0, z = 0, seg = 12) => mesh(g, new THREE.CylinderGeometry(r1, r2, h, seg), typeof c === "number" ? M(c) : c, x, y, z);
const glow = (c: number) => { const m = new THREE.MeshBasicMaterial({ color: c, toneMapped: false }); m.userData.keep = true; return m; };
const keep = (g: THREE.Object3D) => g.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) m.userData.keep = true; });
const canvasPlane = (k: Kit, g: THREE.Object3D, w: number, h: number, px: number, py: number, draw: (x: CanvasRenderingContext2D, W: number, H: number) => void) => {
  const { tx, g: cx } = k.canvasTex(px, py, (x) => draw(x, px, py)); const m = new THREE.MeshBasicMaterial({ map: tx, toneMapped: false }); m.userData.keep = true;
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); g.add(pl); return { pl, tx, cx };
};
function wheels(g: THREE.Object3D, len: number, w: number, r = 0.17) { for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const e = cy(g, r, r, 0.12, 0x111111, sx * len * 0.32, r, sz * w * 0.5, 10); e.rotation.x = Math.PI / 2; } }

export const PROPS: Record<string, P> = {
  // ---------------------------------------------------------------- básicos
  box: (k, g, o) => { bx(g, o.w ?? 1, o.h ?? 1, o.d ?? 1, o.c ?? 0x888888, 0, (o.h ?? 1) / 2, 0); },
  slab: (k, g, o) => { bx(g, o.w ?? 4, o.h ?? 0.1, o.d ?? 4, o.c ?? 0x666666, 0, (o.h ?? 0.1) / 2, 0); },
  cyl: (k, g, o) => { cy(g, o.r ?? 0.5, o.r2 ?? o.r ?? 0.5, o.h ?? 1, o.c ?? 0x888888, 0, (o.h ?? 1) / 2, 0, 16); },
  crate: (k, g, o) => { const s = o.s ?? 0.8; bx(g, s, s, s, o.c ?? 0x8a6a3a, 0, s / 2, 0); for (const y of [0.1, s - 0.1]) bx(g, s + 0.02, 0.06, s + 0.02, 0x5a4020, 0, y, 0); },
  barrel: (k, g, o) => { cy(g, 0.3, 0.3, 0.9, o.c ?? 0x2a5a8a, 0, 0.45, 0, 14); for (const y of [0.2, 0.7]) cy(g, 0.31, 0.31, 0.05, 0x222222, 0, y, 0, 14); },
  suitcase: (k, g, o) => { bx(g, 0.5, 0.7, 0.25, o.c ?? 0x2a2a3a, 0, 0.35, 0); bx(g, 0.2, 0.05, 0.05, 0x111111, 0, 0.73, 0); },
  table: (k, g, o) => { const w = o.w ?? 2, d = o.d ?? 1; bx(g, w, 0.08, d, o.c ?? 0x6a4a2a, 0, 0.95, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, 0.07, 0.95, 0.07, 0x3a2a1a, sx * (w / 2 - 0.1), 0.47, sz * (d / 2 - 0.1)); },
  chair: (k, g, o) => { bx(g, 0.5, 0.08, 0.5, o.c ?? 0x2a2e3a, 0, 0.5, 0); bx(g, 0.5, 0.6, 0.07, o.c ?? 0x2a2e3a, 0, 0.8, -0.22); bx(g, 0.05, 0.5, 0.05, 0x222222, 0, 0.25, 0); },
  chairs: (k, g, o) => { const n = o.n ?? 6, rows = o.rows ?? 1; for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.6, z = -r * 1.1; bx(g, 0.5, 0.08, 0.5, o.c ?? 0x3a4a6a, x, 0.48, z); bx(g, 0.5, 0.5, 0.07, o.c ?? 0x3a4a6a, x, 0.75, z - 0.22); } bx(g, (o.n ?? 6) * 0.6, 0.06, 0.1, 0x222222, 0, 0.25, 0); },
  shelf: (k, g, o) => { const w = o.w ?? 2, h = o.h ?? 2.2; for (const sx of [-1, 1]) bx(g, 0.06, h, 0.5, 0x5a5a5a, sx * w / 2, h / 2, 0); for (let i = 0; i < 5; i++) { bx(g, w, 0.04, 0.5, 0x6a6a6a, 0, 0.1 + i * (h / 4.6), 0); for (let j = 0; j < 4; j++) if (k.r() < 0.7) bx(g, 0.3 + k.r() * 0.2, 0.25, 0.35, [0xb89a6a, 0x8a6a4a, 0x5a6a8a, 0xc8c0a0][j], -w / 2 + 0.3 + j * w / 4, 0.25 + i * (h / 4.6), 0); } },
  locker: (k, g, o) => { const n = o.n ?? 4; for (let i = 0; i < n; i++) { bx(g, 0.45, 1.9, 0.45, o.c ?? 0x5a6a7a, (i - (n - 1) / 2) * 0.47, 0.95, 0); bx(g, 0.03, 0.15, 0.02, 0x222222, (i - (n - 1) / 2) * 0.47 + 0.15, 1.1, 0.23); } },
  door: (k, g, o) => { bx(g, 1.0, 2.1, 0.08, o.c ?? 0x6a5a4a, 0, 1.05, 0); bx(g, 1.2, 0.1, 0.12, 0x333333, 0, 2.15, 0); if (o.exit) { const s = bx(g, 0.5, 0.18, 0.04, glow(0x3aff6a), 0, 2.4, 0.05); void s; } },
  stairs: (k, g, o) => { const n = o.n ?? 8; for (let i = 0; i < n; i++) bx(g, o.w ?? 1.2, 0.18, 0.3, o.c ?? 0x7a7a7a, 0, 0.09 + i * 0.18, -i * 0.3); },
  railing: (k, g, o) => { const w = o.w ?? 4; bx(g, w, 0.05, 0.05, o.c ?? 0xd9a21a, 0, 1.0, 0); bx(g, w, 0.05, 0.05, o.c ?? 0xd9a21a, 0, 0.55, 0); for (let i = 0; i <= w; i++) bx(g, 0.05, 1.0, 0.05, o.c ?? 0xd9a21a, -w / 2 + i, 0.5, 0); },
  pillar: (k, g, o) => { bx(g, o.w ?? 0.5, o.h ?? 4, o.w ?? 0.5, o.c ?? 0x9a9a96, 0, (o.h ?? 4) / 2, 0); },
  fence: (k, g, o) => { const w = o.w ?? 6; for (let i = 0; i <= w / 2; i++) bx(g, 0.06, 1.6, 0.06, 0x7a7a7a, -w / 2 + i * 2, 0.8, 0); const m = M(0x9aa0a6, { transparent: true, opacity: 0.35 }); bx(g, w, 1.5, 0.02, m, 0, 0.8, 0); },
  cone: (k, g, o) => { mesh(g, new THREE.ConeGeometry(0.15, 0.45, 8), M(0xff6a1a), 0, 0.22, 0); bx(g, 0.35, 0.03, 0.35, 0x222222, 0, 0.015, 0); },
  barrier: (k, g, o) => { const w = o.w ?? 2; bx(g, w, 0.25, 0.08, 0xd62828, 0, 0.9, 0); bx(g, w, 0.25, 0.08, 0xf2f2f2, 0, 0.55, 0); for (const sx of [-1, 1]) bx(g, 0.08, 1, 0.4, 0x333333, sx * w / 2, 0.5, 0); },
  tape: (k, g, o) => { const w = o.w ?? 6; for (const sx of [-1, 1]) cy(g, 0.04, 0.04, 1, 0x333333, sx * w / 2, 0.5, 0); bx(g, w, 0.06, 0.01, 0xffd400, 0, 0.95, 0); },
  sandbags: (k, g, o) => { const w = o.w ?? 3; for (let r = 0; r < 3; r++) for (let i = 0; i < w / 0.5; i++) { const s = mesh(g, new THREE.CapsuleGeometry(0.14, 0.3, 4, 8), M(0xb8a070), -w / 2 + 0.25 + i * 0.5 + (r % 2) * 0.25, 0.14 + r * 0.26, 0); s.rotation.z = Math.PI / 2; } },
  // ---------------------------------------------------------------- pantallas y papeles
  screen: (k, g, o) => {
    const w = o.w ?? 1.6, h = o.h ?? 1.0; bx(g, w + 0.1, h + 0.1, 0.08, 0x111318, 0, (o.y ?? 1.6), -0.05);
    const kind = o.kind ?? "chart"; const col = o.color ?? "#5dff8a";
    const { pl, tx, cx } = canvasPlane(k, g, w, h, 320, 200, () => undefined); pl.position.set(0, o.y ?? 1.6, 0.0);
    return (t: number) => {
      cx.fillStyle = o.bg ?? "#06121a"; cx.fillRect(0, 0, 320, 200); cx.strokeStyle = col; cx.fillStyle = col; cx.lineWidth = 3;
      if (kind === "chart") { cx.beginPath(); for (let x = 0; x < 320; x += 6) cx.lineTo(x, 100 + 50 * Math.sin(x * 0.04 + t * 2) * Math.cos(x * 0.01)); cx.stroke(); }
      if (kind === "radar") { for (let r = 30; r < 100; r += 30) { cx.beginPath(); cx.arc(160, 100, r, 0, 7); cx.stroke(); } cx.beginPath(); cx.moveTo(160, 100); cx.lineTo(160 + 95 * Math.cos(t * 2), 100 + 95 * Math.sin(t * 2)); cx.stroke(); cx.fillRect(200, 70, 8, 8); }
      if (kind === "map") { cx.fillStyle = "#16324a"; cx.fillRect(0, 0, 320, 200); cx.fillStyle = "#2a5a3a"; cx.beginPath(); cx.moveTo(0, 60); cx.lineTo(140, 40); cx.lineTo(200, 120); cx.lineTo(80, 200); cx.lineTo(0, 200); cx.fill(); cx.fillStyle = "#ff3b30"; cx.beginPath(); cx.arc(150 + 10 * Math.sin(t), 110, 7 + 3 * Math.sin(t * 5), 0, 7); cx.fill(); }
      if (kind === "text") { cx.font = "bold 22px monospace"; for (let i = 0; i < 6; i++) cx.fillRect(16, 20 + i * 28, 80 + ((i * 71) % 200), 10); if (Math.floor(t * 2) % 2) cx.fillRect(16 + ((t * 30) % 250), 186, 10, 10); }
      if (kind === "alert") { cx.fillStyle = Math.floor(t * 3) % 2 ? "#ff2a1a" : "#3a0a0a"; cx.fillRect(0, 0, 320, 200); cx.fillStyle = "#fff"; cx.font = "bold 44px Arial"; cx.textAlign = "center"; cx.fillText(o.text ?? "ALERT", 160, 115); cx.textAlign = "left"; }
      if (kind === "ecg") { cx.beginPath(); for (let x = 0; x < 320; x += 3) { const ph = (x + t * 140) % 100; cx.lineTo(x, 110 - (ph > 45 && ph < 51 ? 70 : ph > 51 && ph < 55 ? -30 : 0)); } cx.stroke(); }
      if (kind === "cctv") { cx.fillStyle = "#2a2e2a"; cx.fillRect(0, 0, 320, 200); cx.fillStyle = "#4a4e4a"; cx.fillRect(40, 60, 240, 140); cx.fillStyle = "#8a8e8a"; cx.fillRect(60 + ((t * 20) % 180), 110, 18, 50); cx.fillStyle = "#fff"; cx.font = "14px monospace"; cx.fillText("CAM 04  REC", 10, 20); }
      if (kind === "news") { cx.fillStyle = "#14203a"; cx.fillRect(0, 0, 320, 200); cx.fillStyle = "#c8231b"; cx.fillRect(0, 140, 320, 34); cx.fillStyle = "#fff"; cx.font = "bold 20px Arial"; cx.fillText("BREAKING NEWS", 12, 164); }
      tx.needsUpdate = true;
    };
  },
  board: (k, g, o) => { const w = o.w ?? 3, h = o.h ?? 1.6; bx(g, w + 0.1, h + 0.1, 0.06, 0x111318, 0, o.y ?? 2.4, -0.04);
    const lines: string[] = o.lines ?? ["DEPARTURES"]; const { pl } = canvasPlane(k, g, w, h, 768, Math.round(768 * h / w), (x, W, H) => { x.fillStyle = o.bg ?? "#0b0e14"; x.fillRect(0, 0, W, H); x.font = `bold ${Math.round(H / (lines.length + 1.5))}px ${o.font ?? "monospace"}`; lines.forEach((l, i) => { x.fillStyle = i === 0 ? (o.head ?? "#ffd23a") : l.includes("CANCEL") || l.includes("DELAY") ? "#ff4a3a" : (o.fg ?? "#e8e8e8"); x.fillText(l, 24, (i + 1.1) * H / (lines.length + 0.6)); }); });
    pl.position.y = o.y ?? 2.4; },
  sign: (k, g, o) => { const w = o.w ?? 2.4, h = o.h ?? 0.6; const { pl } = canvasPlane(k, g, w, h, 512, Math.round(512 * h / w), (x, W, H) => { x.fillStyle = o.bg ?? "#1f4fa8"; x.fillRect(0, 0, W, H); x.fillStyle = o.fg ?? "#fff"; x.font = `bold ${Math.round(H * 0.55)}px Arial`; x.textAlign = "center"; x.fillText(o.text ?? "", W / 2, H * 0.72); }); pl.position.y = o.y ?? 2.5; },
  cork: (k, g, o) => { bx(g, 2.6, 1.6, 0.06, 0x9a6b3f, 0, o.y ?? 2.2, 0); for (let i = 0; i < 8; i++) { const p = bx(g, 0.42, 0.32, 0.01, i % 3 ? 0xeeeae0 : 0xf6e7a6, -1 + (i % 4) * 0.66, (o.y ?? 2.2) + 0.35 - Math.floor(i / 4) * 0.6, 0.04); p.rotation.z = (k.r() - 0.5) * 0.3; } },
  papers: (k, g, o) => { for (let i = 0; i < (o.n ?? 5); i++) { const p = bx(g, 0.3, 0.005, 0.4, 0xeeeae0, (k.r() - 0.5) * (o.w ?? 0.8), 0.003 + i * 0.004, (k.r() - 0.5) * 0.5); p.rotation.y = (k.r() - 0.5) * 1.2; } },
  laptop: (k, g, o) => { bx(g, 0.6, 0.03, 0.42, 0xb8bcc6, 0, 0.015, 0); const lid = bx(g, 0.6, 0.4, 0.02, 0xb8bcc6, 0, 0.22, -0.2); lid.rotation.x = -0.25; const s = bx(g, 0.54, 0.34, 0.005, glow(o.c ?? 0x3a6aa8), 0, 0.22, -0.185); s.rotation.x = -0.25; },
  phone: (k, g, o) => { bx(g, 0.2, 0.08, 0.25, o.c ?? 0x222222, 0, 0.04, 0); },
  mic: (k, g, o) => { cy(g, 0.02, 0.02, 0.4, 0x111111, 0, 0.2, 0); mesh(g, new THREE.SphereGeometry(0.05, 8, 6), M(o.c ?? 0x222222), 0, 0.42, 0); },
  podium: (k, g, o) => { bx(g, 0.8, 1.2, 0.5, o.c ?? 0x5a3d26, 0, 0.6, 0); bx(g, 0.9, 0.06, 0.6, 0x3c2a1b, 0, 1.22, 0); for (let i = 0; i < 5; i++) { const m = cy(g, 0.015, 0.015, 0.35, 0x111111, -0.2 + i * 0.1, 1.4, 0.15); m.rotation.x = 0.4; mesh(g, new THREE.SphereGeometry(0.045, 6, 6), M([0xc8231b, 0x1f4fa8, 0xffc21a, 0x111111, 0x2a7a3a][i]), -0.2 + i * 0.1, 1.56, 0.22); } },
  tripod: (k, g, o) => { bx(g, 0.35, 0.3, 0.6, 0x15171d, 0, 1.6, 0); for (const a of [0, 2.1, 4.2]) { const l = cy(g, 0.02, 0.02, 1.6, 0x15171d, Math.cos(a) * 0.2, 0.8, Math.sin(a) * 0.2, 6); l.rotation.set(Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2); } },
  flag: (k, g, o) => { cy(g, 0.03, 0.03, o.h ?? 2.4, 0xb8b8b8, 0, (o.h ?? 2.4) / 2, 0); const f = bx(g, 0.9, 0.55, 0.01, o.c ?? 0x1f4fa8, 0.47, (o.h ?? 2.4) - 0.3, 0); return (t: number) => { f.rotation.y = 0.15 * Math.sin(t * 3); }; },
  flowers: (k, g, o) => { for (let i = 0; i < (o.n ?? 14); i++) { const x = (k.r() - 0.5) * (o.w ?? 2), z = (k.r() - 0.5) * 0.6; cy(g, 0.01, 0.01, 0.35, 0x2a6a2a, x, 0.17, z, 4); mesh(g, new THREE.SphereGeometry(0.06, 6, 5), M([0xd62828, 0xf2f2f2, 0xffd23a, 0xd66aa8][i % 4]), x, 0.36, z); } },
  candles: (k, g, o) => { const fl: THREE.Mesh[] = []; for (let i = 0; i < (o.n ?? 10); i++) { const x = (k.r() - 0.5) * (o.w ?? 1.6), z = (k.r() - 0.5) * 0.4; cy(g, 0.04, 0.04, 0.15, 0xf2ead8, x, 0.075, z, 8); fl.push(mesh(g, new THREE.ConeGeometry(0.02, 0.06, 6), glow(0xffb040), x, 0.19, z)); }
    const l = new THREE.PointLight(0xffa040, 2.5, 3, 1.6); l.position.y = 0.4; l.userData.keep = true; g.add(l); return (t: number) => { fl.forEach((f, i) => f.scale.y = 0.8 + 0.3 * Math.sin(t * 13 + i)); l.intensity = 2.3 + 0.4 * Math.sin(t * 11); }; },
  photo: (k, g, o) => { bx(g, 0.5, 0.65, 0.03, 0x2a1a10, 0, 0.33, 0); bx(g, 0.4, 0.52, 0.01, 0x8a8478, 0, 0.35, 0.02); mesh(g, new THREE.SphereGeometry(0.09, 8, 6), M(0x5a5248), 0, 0.42, 0.03); },
  // ---------------------------------------------------------------- personas en grupo y mobiliario médico
  crowd: (k, g, o) => { const n = o.n ?? 8, w = o.w ?? 4, d = o.d ?? 2; const S = [0x2b3a55, 0x7a2b2b, 0x3d5a3a, 0x555555, 0x8a6a2a, 0x4b6fa8, 0x6a3d7a, 0xb8b0a0];
    for (let i = 0; i < n; i++) { const p = k.person({ x: 0, z: 0, ry: (o.ry ?? 0) + (k.r() - 0.5) * (o.spread ?? 0.8), shirt: o.shirt ?? S[i % S.length], hardhat: o.hardhat, cap: o.cap, face: o.face ?? k.r() < 0.5, seated: o.seated, hair: [0x2a1a12, 0x6b4a2a, 0x111111, 0xb08a50, 0x8a8a8a][i % 5] }); k.s.remove(p); g.add(p); p.position.set((k.r() - 0.5) * w, 0, (k.r() - 0.5) * d); } },
  stretcher: (k, g, o) => { bx(g, 0.7, 0.1, 1.9, 0xf2f2f2, 0, 0.85, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(g, 0.04, 0.8, 0.04, 0x9aa0a6, sx * 0.3, 0.4, sz * 0.85); if (o.patient !== false) { const p = mesh(g, new THREE.CapsuleGeometry(0.2, 1.1, 4, 8), M(o.c ?? 0xd8661a), 0, 1.08, 0.1); p.rotation.x = Math.PI / 2; const h = mesh(g, new THREE.SphereGeometry(0.15, 10, 8), M(0xe2b48c), 0, 1.1, -0.75); keep(h); } },
  bodybag: (k, g, o) => { const p = mesh(g, new THREE.CapsuleGeometry(0.22, 1.3, 4, 8), M(0x1a1a1e), 0, 0.2, 0); p.rotation.x = Math.PI / 2; },
  // ---------------------------------------------------------------- vehículos
  car: (k, g, o) => { const L = o.len ?? 1.9, W = 0.9; bx(g, L, 0.42, W, o.c ?? 0xc8231b, 0, 0.38, 0); bx(g, L * 0.55, 0.36, W * 0.92, o.c ?? 0xc8231b, -L * 0.06, 0.76, 0); bx(g, L * 0.56, 0.24, W * 0.94, M(0x1b2a3a, { roughness: 0.2 }), -L * 0.06, 0.78, 0); wheels(g, L, W); },
  truck: (k, g, o) => { const L = o.len ?? 4; bx(g, L * 0.7, 1.4, 1.2, o.c ?? 0xd8d8d8, -L * 0.15, 1.1, 0); bx(g, L * 0.28, 1.0, 1.2, o.c2 ?? 0x1f4fa8, L * 0.36, 0.9, 0); bx(g, 0.05, 0.4, 1.0, M(0x1b2a3a), L * 0.5, 1.15, 0); wheels(g, L, 1.2, 0.25); },
  firetruck: (k, g, o) => { const L = o.len ?? 3.6; bx(g, L, 1.2, 1.2, 0xc8231b, 0, 0.95, 0); bx(g, L * 0.3, 0.5, 1.15, M(0x1b2a3a), L * 0.3, 1.45, 0); bx(g, L * 0.6, 0.08, 0.3, 0xc0c0c0, -L * 0.1, 1.65, 0); bx(g, L * 0.95, 0.12, 1.22, 0xf2f2f2, 0, 0.7, 0); wheels(g, L, 1.2, 0.25); return beaconOn(g, [[L * 0.35, 1.75, 0.4, 0xff2a1a], [L * 0.35, 1.75, -0.4, 0x2a6aff]]); },
  ambulance: (k, g, o) => { const L = 2.8; bx(g, L * 0.68, 1.4, 1.2, 0xf2f2f2, -L * 0.15, 1.05, 0); bx(g, L * 0.3, 0.9, 1.15, 0xf2f2f2, L * 0.34, 0.8, 0); bx(g, L * 0.68, 0.15, 1.21, 0xd62828, -L * 0.15, 0.9, 0); bx(g, 0.05, 0.4, 1.0, M(0x1b2a3a), L * 0.5, 1.05, 0); wheels(g, L, 1.2, 0.22); return beaconOn(g, [[0, 1.85, 0.4, 0xff2a1a], [0, 1.85, -0.4, 0x2a6aff]]); },
  police: (k, g, o) => { PROPS.car(k, g, { c: 0xf2f2f2 }); bx(g, 0.9, 0.12, 0.92, 0x111111, 0.4, 0.45, 0); return beaconOn(g, [[-0.1, 1.0, 0.25, 0xff2a1a], [-0.1, 1.0, -0.25, 0x2a6aff]]); },
  bus: (k, g, o) => { const L = 6; bx(g, L, 2.0, 1.4, o.c ?? 0xd9a21a, 0, 1.3, 0); bx(g, L - 0.4, 0.6, 1.42, M(0x1b2a3a), 0, 1.75, 0); wheels(g, L, 1.4, 0.3); },
  tug: (k, g, o) => { bx(g, 1.6, 0.6, 1.0, o.c ?? 0xd9a21a, 0, 0.45, 0); bx(g, 0.6, 0.6, 0.9, M(0x1b2a3a), -0.3, 1.05, 0); wheels(g, 1.6, 1.0, 0.2); },
  forklift: (k, g, o) => { bx(g, 1.2, 0.8, 0.9, o.c ?? 0xd9a21a, 0, 0.55, 0); for (const sz of [-0.3, 0.3]) bx(g, 0.06, 2.2, 0.06, 0x333333, 0.65, 1.1, sz); for (const sz of [-0.2, 0.2]) bx(g, 0.9, 0.05, 0.1, 0x333333, 1.05, 0.15, sz); wheels(g, 1.2, 0.9, 0.2); },
  fueltruck: (k, g, o) => { const L = 4.2; const t = cy(g, 0.7, 0.7, L * 0.7, o.c ?? 0xe8e8e2, -L * 0.12, 1.2, 0, 16); t.rotation.z = Math.PI / 2; bx(g, L * 0.25, 1.0, 1.2, 0x1f4fa8, L * 0.38, 0.95, 0); wheels(g, L, 1.2, 0.25); },
  stairtruck: (k, g, o) => { bx(g, 2.4, 0.7, 1.2, o.c ?? 0xf2f2f2, 0, 0.55, 0); const s = new THREE.Group(); g.add(s); s.position.set(-0.4, 0.9, 0); s.rotation.z = -0.6; for (let i = 0; i < 9; i++) bx(s, 0.3, 0.06, 0.9, 0x8a8a8a, i * 0.3, i * 0.02, 0); bx(s, 2.8, 0.05, 0.05, 0xd9a21a, 1.3, 0.8, 0.45); wheels(g, 2.4, 1.2, 0.2); },
  // ---------------------------------------------------------------- aviones y helicópteros
  airliner: (k, g, o) => { const a = airliner(k, !!o.rear); k.s.remove(a); g.add(a); if (o.broken) { a.children.forEach((c, i) => { if (i > 8 && k.r() < 0.4) c.visible = false; }); a.rotation.z = 0.1; } },
  smallplane: (k, g, o) => { const c = o.c ?? 0xf2f2f2; const b = mesh(g, new THREE.CapsuleGeometry(0.28, 1.8, 6, 10), M(c), 0, 0.8, 0); b.rotation.z = Math.PI / 2; bx(g, 0.5, 0.05, 4.2, c, 0.15, 1.05, 0); bx(g, 0.4, 0.04, 1.4, c, -1.3, 0.85, 0); bx(g, 0.4, 0.6, 0.04, o.c2 ?? 0xc8231b, -1.35, 1.1, 0); const pr = bx(g, 0.03, 0.9, 0.08, 0x222222, 1.25, 0.8, 0); bx(g, 0.35, 0.22, 0.5, M(0x1b2a3a), 0.45, 1.05, 0);
    for (const sz of [-0.5, 0.5]) cy(g, 0.03, 0.03, 0.5, 0x222222, 0.3, 0.3, sz, 6); return (t: number) => { pr.rotation.x = t * 30; }; },
  fighter: (k, g, o) => { const c = o.c ?? 0x7a8088; const b = mesh(g, new THREE.ConeGeometry(0.35, 5, 10), M(c), 0, 0.9, 0); b.rotation.z = -Math.PI / 2; const w = mesh(g, new THREE.ConeGeometry(2.2, 2.4, 3), M(c), -0.6, 0.85, 0); w.rotation.set(Math.PI / 2, 0, -Math.PI / 2); w.scale.z = 0.05; bx(g, 0.8, 1.0, 0.05, c, -2.0, 1.4, 0); bx(g, 0.5, 0.2, 0.3, M(0x2a3a5a, { roughness: 0.1 }), 1.0, 1.15, 0); },
  helicopter: (k, g, o) => { const c = o.c ?? 0xd8661a; const b = mesh(g, new THREE.CapsuleGeometry(0.8, 2.0, 6, 12), M(c), 0, 1.4, 0); b.rotation.z = Math.PI / 2; const tl = cy(g, 0.15, 0.3, 3, c, -2.6, 1.5, 0, 8); tl.rotation.z = Math.PI / 2; bx(g, 0.5, 0.9, 0.08, c, -4.0, 1.9, 0);
    const gl = mesh(g, new THREE.SphereGeometry(0.72, 12, 8, 0, Math.PI), M(0x1b2a3a, { roughness: 0.15 }), 1.25, 1.45, 0); gl.rotation.y = -Math.PI / 2; for (const sz of [-0.6, 0.6]) bx(g, 2.2, 0.06, 0.06, 0x222222, 0, 0.35, sz);
    const r = new THREE.Group(); r.position.y = 2.4; g.add(r); for (let i = 0; i < 4; i++) { const bl = bx(r, 5.5, 0.04, 0.2, 0x222222); bl.rotation.y = (i * Math.PI) / 4; } return (t: number) => { r.rotation.y = t * (o.idle ? 2 : 20); }; },
  // ---------------------------------------------------------------- restos de avión
  fuselage: (k, g, o) => { const L = o.len ?? 3, m = M(o.c ?? 0xe6e8ec); m.side = THREE.DoubleSide; const f = mesh(g, new THREE.CylinderGeometry(0.75, 0.75, L, 16, 1, true, 0, o.arc ?? Math.PI * 2), m, 0, 0.75, 0); f.rotation.z = Math.PI / 2;
    for (let i = 0; i < Math.floor(L / 0.5); i++) bx(g, 0.18, 0.22, 0.02, 0x1b2a3a, -L / 2 + 0.3 + i * 0.5, 1.05, 0.74); const burn = cy(g, 0.77, 0.77, 0.3, 0x1a1a1a, L / 2, 0.75, 0, 16); burn.rotation.z = Math.PI / 2; },
  wing: (k, g, o) => { const w = bx(g, 1.4, 0.1, o.len ?? 4, o.c ?? 0xe6e8ec, 0, 0.3, 0); w.rotation.set(0.15, 0.3, 0.1); },
  tail: (k, g, o) => { const f = bx(g, 1.6, 2.0, 0.12, o.c ?? 0x2a4b8d, 0, 1.1, 0); f.rotation.z = 0.35; bx(g, 1.4, 0.08, 1.6, 0xe6e8ec, 0.2, 0.2, 0); },
  engine: (k, g, o) => { const e = cy(g, o.r ?? 0.6, (o.r ?? 0.6) * 0.85, o.len ?? 1.8, o.c ?? 0x9aa0a6, 0, o.r ?? 0.6, 0, 18); e.rotation.z = Math.PI / 2; const fan = cy(g, (o.r ?? 0.6) * 0.9, (o.r ?? 0.6) * 0.9, 0.05, 0x333333, (o.len ?? 1.8) / 2 + 0.01, o.r ?? 0.6, 0, 18); fan.rotation.z = Math.PI / 2;
    const bl = new THREE.Group(); bl.position.set((o.len ?? 1.8) / 2 + 0.03, o.r ?? 0.6, 0); g.add(bl); for (let i = 0; i < 8; i++) { const b = bx(bl, 0.02, (o.r ?? 0.6) * 0.8, 0.1, 0x8a8a8a, 0, 0, 0); b.rotation.x = (i * Math.PI) / 8; } return (t: number) => { bl.rotation.x = t * (o.spin ?? 0); }; },
  debris: (k, g, o) => { for (let i = 0; i < (o.n ?? 30); i++) { const d = bx(g, 0.15 + k.r() * 0.5, 0.04 + k.r() * 0.08, 0.15 + k.r() * 0.5, [o.c ?? 0xd8d8d8, 0x2a2a2a, 0x8a8a8a][i % 3], (k.r() - 0.5) * (o.w ?? 8), 0.04, (k.r() - 0.5) * (o.d ?? 6)); d.rotation.set(k.r() * 0.4, k.r() * 6, k.r() * 0.4); } },
  rubble: (k, g, o) => { for (let i = 0; i < (o.n ?? 20); i++) { const s = bx(g, 1 + k.r() * 2, 0.25, 1 + k.r() * 2, o.c ?? 0x9a968c, (k.r() - 0.5) * (o.w ?? 6), 0.2 + k.r() * (o.h ?? 2), (k.r() - 0.5) * (o.d ?? 5)); s.rotation.set((k.r() - 0.5) * 0.9, k.r() * 3, (k.r() - 0.5) * 0.9); } for (let i = 0; i < (o.n ?? 20) / 2; i++) { const r = cy(g, 0.04, 0.04, 2 + k.r() * 2, 0x6a4a3a, (k.r() - 0.5) * (o.w ?? 6), 1, (k.r() - 0.5) * (o.d ?? 5), 5); r.rotation.set(k.r() - 0.5, 0, k.r() - 0.5); } },
  blackbox: (k, g, o) => { bx(g, 0.5, 0.3, 0.35, 0xff6a1a, 0, 0.15, 0); cy(g, 0.12, 0.12, 0.25, 0xff6a1a, 0.15, 0.4, 0, 12); for (const x of [-0.2, 0.2]) bx(g, 0.06, 0.32, 0.37, 0xf2f2f2, x, 0.15, 0); },
  // ---------------------------------------------------------------- aeropuerto y señalización
  runway: (k, g, o) => { const L = o.len ?? 80, W = o.w ?? 6; bx(g, W, 0.02, L, 0x2e3036, 0, 0.01, -L / 2); for (let i = 0; i < L / 6; i++) bx(g, 0.2, 0.03, 2.5, 0xeeeeee, 0, 0.02, -2 - i * 6); for (let i = 0; i < 8; i++) bx(g, 0.35, 0.03, 4, 0xeeeeee, -W / 2 + 0.6 + i * (W - 1.2) / 7, 0.02, -3);
    for (let i = 0; i < L / 4; i++) for (const sx of [-1, 1]) mesh(g, new THREE.SphereGeometry(0.06, 6, 6), glow(o.lights ?? 0xfff1c2), sx * (W / 2 + 0.3), 0.1, -i * 4); },
  taxilights: (k, g, o) => { for (let i = 0; i < (o.n ?? 20); i++) mesh(g, new THREE.SphereGeometry(0.06, 6, 6), glow(i % 2 ? 0x2a6aff : 0x3aff6a), 0, 0.1, -i * 1.5); },
  windsock: (k, g, o) => { cy(g, 0.04, 0.04, 3, 0xd8d8d8, 0, 1.5, 0, 6); const s = mesh(g, new THREE.ConeGeometry(0.25, 1.4, 10, 1, true), M(0xff6a1a, { side: THREE.DoubleSide }), 0.7, 2.9, 0); s.rotation.z = Math.PI / 2; return (t: number) => { s.rotation.y = 0.2 * Math.sin(t * 2); }; },
  tower: (k, g, o) => { cy(g, 1.2, 1.6, o.h ?? 14, o.c ?? 0xb8b8b4, 0, (o.h ?? 14) / 2, 0, 12); cy(g, 2.4, 2.0, 1.8, M(0x1b2a3a, { roughness: 0.15 }), 0, (o.h ?? 14) + 0.9, 0, 10); cy(g, 2.6, 2.6, 0.3, 0x8a8a8a, 0, (o.h ?? 14) + 1.95, 0, 10); },
  radome: (k, g, o) => { cy(g, 0.6, 0.8, o.h ?? 6, 0x9a9a9a, 0, (o.h ?? 6) / 2, 0, 8); mesh(g, new THREE.SphereGeometry(1.8, 16, 12), M(0xf2f2f2), 0, (o.h ?? 6) + 1.4, 0); },
  antenna: (k, g, o) => { for (let i = 0; i < (o.n ?? 6); i++) { cy(g, 0.05, 0.05, 2.5, 0xb8b8b8, i * 1.2, 1.25, 0, 6); bx(g, 0.8, 0.05, 0.05, 0xd62828, i * 1.2, 2.4, 0); } },
  jetway: (k, g, o) => { const L = o.len ?? 8; bx(g, L, 2.4, 2.2, o.c ?? 0xc8ccd2, -L / 2, 4.2, 0); for (let i = 0; i < L / 1.2; i++) bx(g, 0.6, 0.8, 0.02, M(0x1b2a3a), -0.6 - i * 1.2, 4.6, 1.11); bx(g, 0.5, 3, 0.5, 0x7a7a7a, -L * 0.6, 1.5, 0); },
  conveyor: (k, g, o) => { const L = o.len ?? 6; bx(g, L, 0.6, 1.0, 0x5a5e66, 0, 0.3, 0); bx(g, L, 0.04, 0.9, 0x1a1a1e, 0, 0.62, 0); const bags: THREE.Mesh[] = []; for (let i = 0; i < 6; i++) bags.push(bx(g, 0.5, 0.3, 0.35, [0x2a2a3a, 0xc8231b, 0x1f4fa8, 0x3a3a3a, 0xd9a21a, 0x5a3a2a][i], 0, 0.8, 0));
    return (t: number) => { bags.forEach((b, i) => { b.position.x = -L / 2 + ((i * L / 6 + t * 0.6) % L); }); }; },
  // ---------------------------------------------------------------- barcos y agua
  boat: (k, g, o) => { const L = o.len ?? 4; bx(g, L, 0.8, 1.6, o.c ?? 0xf2f2f2, 0, 0.3, 0); const bow = mesh(g, new THREE.ConeGeometry(0.8, 1.2, 4), M(o.c ?? 0xf2f2f2), L / 2 + 0.5, 0.3, 0); bow.rotation.z = -Math.PI / 2; bow.scale.z = 0.95; bx(g, L * 0.35, 0.9, 1.3, o.c2 ?? 0xf2f2f2, -L * 0.15, 1.15, 0); bx(g, L * 0.36, 0.25, 1.32, M(0x1b2a3a), -L * 0.15, 1.35, 0); bx(g, L + 0.02, 0.12, 1.62, o.band ?? 0xc8231b, 0, 0.55, 0); },
  lifeboat: (k, g, o) => { const t = mesh(g, new THREE.TorusGeometry(1.0, 0.25, 10, 22), M(o.c ?? 0xff6a1a), 0, 0.15, 0); t.rotation.x = Math.PI / 2; },
  buoy: (k, g, o) => { cy(g, 0.35, 0.5, 0.8, o.c ?? 0xd62828, 0, 0.3, 0, 10); cy(g, 0.05, 0.05, 1.2, 0x333333, 0, 1.2, 0, 6); mesh(g, new THREE.SphereGeometry(0.1, 8, 6), glow(0xffd23a), 0, 1.85, 0); },
  pier: (k, g, o) => { const L = o.len ?? 10; bx(g, 2.4, 0.2, L, 0x7a5a3a, 0, 0.9, -L / 2); for (let i = 0; i < L / 2; i++) for (const sx of [-1, 1]) cy(g, 0.12, 0.12, 2, 0x4a3a2a, sx * 1.1, 0.2, -i * 2, 6); },
  ship: (k, g, o) => { const L = o.len ?? 14, W = o.w ?? 3; bx(g, L, 2.2, W, o.c ?? 0x2a2e3a, 0, 1.1, 0); bx(g, L, 0.3, W + 0.02, o.band ?? 0xc8231b, 0, 0.15, 0); const bow = mesh(g, new THREE.ConeGeometry(W * 0.5, 3, 4), M(o.c ?? 0x2a2e3a), L / 2 + 1.4, 1.1, 0); bow.rotation.z = -Math.PI / 2; bow.rotation.x = Math.PI / 4; bow.scale.set(1, 1, 0.75);
    const decks = o.decks ?? 2; for (let i = 0; i < decks; i++) { bx(g, L * (0.45 - i * 0.08), 1.0, W * 0.9, o.c2 ?? 0xf2f2f2, -L * 0.15, 2.7 + i * 1.0, 0); for (let j = 0; j < 8; j++) bx(g, 0.3, 0.3, 0.02, glow(o.lit ? 0xffe2a0 : 0x1b2a3a), -L * 0.15 - L * 0.2 + j * L * 0.06, 2.7 + i * 1.0, W * 0.45 + 0.01); }
    if (o.funnel !== false) cy(g, 0.5, 0.6, 2.2, o.fc ?? 0xd9a21a, -L * 0.2, 3.4 + decks, 0, 12); if (o.containers) for (let i = 0; i < 18; i++) bx(g, 1.6, 0.9, 0.9, [0xc8231b, 0x1f4fa8, 0x2a7a3a, 0xd98a1a, 0x7a7a7a][i % 5], L * 0.05 + (i % 6) * 1.7, 2.7 + Math.floor(i / 6) * 0.9, (i % 2 ? 0.5 : -0.5));
    if (o.boats) for (const sz of [-1, 1]) for (let i = 0; i < 4; i++) bx(g, 1.2, 0.5, 0.5, 0xff7a1a, -L * 0.3 + i * 1.6, 3.0, sz * (W / 2 + 0.3)); },
  rig: (k, g, o) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) cy(g, 0.5, 0.6, 14, 0xd9a21a, sx * 4, 7 - 6, sz * 4, 10); bx(g, 11, 0.8, 11, 0x6a6c70, 0, 8, 0); bx(g, 6, 3, 5, 0xe8e8e2, -1.5, 9.9, -1); bx(g, 3, 6, 3, 0xc8231b, 3, 11.4, 2); cy(g, 2.2, 2.2, 0.2, 0x3a3e46, 3.4, 8.5, -3, 16); const d = new THREE.Group(); g.add(d); d.position.set(-3.5, 8.4, 3); for (let i = 0; i < 8; i++) bx(d, 1.6 - i * 0.18, 1.2, 0.08, 0x9aa0a6, 0, i * 1.2, 0); },
  lighthouse: (k, g, o) => { cy(g, 1.1, 1.5, 10, 0xf2f2f2, 0, 5, 0, 14); for (const y of [2.5, 6]) cy(g, 1.35, 1.25, 1.2, 0xd62828, 0, y, 0, 14); cy(g, 1.0, 1.0, 1.4, M(0x1b2a3a, { roughness: 0.1 }), 0, 10.7, 0, 12); mesh(g, new THREE.ConeGeometry(1.2, 1.2, 12), M(0xd62828), 0, 12, 0);
    const beam = new THREE.SpotLight(0xfff6c8, 60, 60, 0.15, 0.4, 1); beam.position.set(0, 10.7, 0); beam.userData.keep = true; g.add(beam, beam.target); const bulb = mesh(g, new THREE.SphereGeometry(0.4, 10, 8), glow(0xfff6c8), 0, 10.7, 0); void bulb; return (t: number) => { beam.target.position.set(Math.cos(t * 1.2) * 20, 6, Math.sin(t * 1.2) * 20); }; },
  submarine: (k, g, o) => { const b = mesh(g, new THREE.CapsuleGeometry(1.0, 10, 8, 16), M(o.c ?? 0x2a2e33), 0, 0.4, 0); b.rotation.z = Math.PI / 2; bx(g, 2.2, 2.0, 0.9, o.c ?? 0x2a2e33, 1.5, 1.8, 0); for (const sz of [-1, 1]) bx(g, 1.2, 0.08, 1.6, o.c ?? 0x2a2e33, 1.5, 2.2, sz * 0.9); },
  iceberg: (k, g, o) => { for (let i = 0; i < (o.n ?? 1); i++) { const r = mesh(g, new THREE.DodecahedronGeometry((o.s ?? 3) * (0.6 + k.r() * 0.6), 0), M(0xe8f4fa, { roughness: 0.4 }), (o.n ?? 1) > 1 ? (k.r() - 0.5) * (o.w ?? 30) : 0, 0, (o.n ?? 1) > 1 ? (k.r() - 0.5) * (o.d ?? 20) : 0); r.scale.y = o.flat ? 0.15 : 0.8; r.rotation.y = k.r() * 3; } },
  oil: (k, g, o) => { const m = mesh(g, new THREE.CircleGeometry(o.r ?? 8, 24), M(0x0a0a0c, { roughness: 0.05, metalness: 0.4 }), 0, 0.12, 0); m.rotation.x = -Math.PI / 2; m.scale.x = 1.6; },
  bunk: (k, g, o) => { for (const y of [0.4, 1.4]) { bx(g, 2.0, 0.12, 0.9, 0x5a5a5e, 0, y, 0); bx(g, 1.9, 0.12, 0.8, o.c ?? 0xd8d4c8, 0, y + 0.12, 0); } for (const sx of [-1, 1]) bx(g, 0.06, 2.0, 0.9, 0x5a5a5e, sx, 1.0, 0); },
  porthole: (k, g, o) => { const r = mesh(g, new THREE.TorusGeometry(o.r ?? 0.3, 0.05, 6, 16), M(0x9aa0a6), 0, o.y ?? 1.6, 0); void r; const gl = mesh(g, new THREE.CircleGeometry(o.r ?? 0.3, 16), glow(o.c ?? 0x16324a), 0, o.y ?? 1.6, -0.01); void gl; },
  train: (k, g, o) => { const n = o.n ?? 3, c = o.c ?? 0xc8231b; for (let i = 0; i < n; i++) { const z = -i * 9; bx(g, 2.6, 2.8, 8.6, i === 0 ? (o.loco ?? c) : c, 0, 1.9, z); bx(g, 2.65, 0.7, 7.6, M(0x1b2a3a, { roughness: 0.2 }), 0, 2.5, z); bx(g, 2.66, 0.25, 8.6, o.c2 ?? 0xf2f2f2, 0, 1.4, z); for (const zz of [-3, 3]) bx(g, 2.2, 0.5, 1.4, 0x222222, 0, 0.35, z + zz); }
    bx(g, 2.4, 1.0, 0.1, M(0x1b2a3a, { roughness: 0.2 }), 0, 2.6, 4.31); if (o.lights !== false) { mesh(g, new THREE.SphereGeometry(0.15, 8, 6), glow(0xfff2d0), -0.8, 1.2, 4.32); mesh(g, new THREE.SphereGeometry(0.15, 8, 6), glow(0xfff2d0), 0.8, 1.2, 4.32); } },
  track: (k, g, o) => { const L = o.len ?? 60; bx(g, 3.2, 0.25, L, 0x7a7266, 0, 0.12, -L / 2 + 10); for (let i = 0; i < L; i++) bx(g, 2.6, 0.1, 0.25, 0x4a3626, 0, 0.3, 10 - i); for (const sx of [-0.7, 0.7]) bx(g, 0.08, 0.12, L, 0x9a9a9a, sx, 0.4, -L / 2 + 10); },
  coolingtower: (k, g, o) => { const h = o.h ?? 16; const pts: THREE.Vector2[] = []; for (let i = 0; i <= 10; i++) { const y = (i / 10) * h; const r = (o.r ?? 6) * (0.62 + 0.38 * Math.pow((y - h * 0.7) / (h * 0.7), 2)); pts.push(new THREE.Vector2(r, y)); }
    mesh(g, new THREE.LatheGeometry(pts, 24), M(o.c ?? 0xd8d4cc, { side: THREE.DoubleSide })); },
  headframe: (k, g, o) => { const h = o.h ?? 12; for (const sx of [-1.4, 1.4]) { const l = bx(g, 0.3, h, 0.3, o.c ?? 0x7a3a2a, sx, h / 2, 0); l.rotation.z = -sx * 0.06; } for (let i = 1; i < 5; i++) bx(g, 2.8 - i * 0.12, 0.2, 0.2, o.c ?? 0x7a3a2a, 0, (i * h) / 5, 0); const w = cy(g, 1.2, 1.2, 0.2, 0x333333, 0, h + 0.6, 0, 16); w.rotation.x = Math.PI / 2;
    const st = bx(g, 0.2, h * 0.9, 0.2, o.c ?? 0x7a3a2a, 0, h * 0.45, -2.6); st.rotation.x = 0.4; bx(g, 5, 3, 4, 0x8a8a86, 0, 1.5, -6); },
  missile: (k, g, o) => { cy(g, 0.6, 0.6, o.h ?? 10, o.c ?? 0xe8e8e8, 0, (o.h ?? 10) / 2, 0, 14); mesh(g, new THREE.ConeGeometry(0.6, 2, 14), M(o.c ?? 0xe8e8e8), 0, (o.h ?? 10) + 1, 0); for (let i = 0; i < 4; i++) { const f = bx(g, 0.05, 1.2, 0.8, 0x333333, 0, 0.6, 0); f.rotation.y = (i * Math.PI) / 2; f.position.set(Math.cos((i * Math.PI) / 2) * 0.7, 0.6, Math.sin((i * Math.PI) / 2) * 0.7); } },
  volcano: (k, g, o) => { const h = o.h ?? 30; mesh(g, new THREE.CylinderGeometry(4, h * 1.2, h, 10), M(o.c ?? 0x4a3a34), 0, h / 2, 0); const lava = mesh(g, new THREE.CylinderGeometry(3.8, 3.8, 0.4, 10), glow(0xff5a1a), 0, h + 0.1, 0); void lava;
    for (let i = 0; i < 6; i++) { const r = bx(g, 0.8, h * 0.6, 0.3, glow(0xff4a10), Math.cos(i) * h * 0.4, h * 0.45, Math.sin(i) * h * 0.4); r.rotation.set(0, -i, 0.6 * (i % 2 ? 1 : -1)); r.visible = !!o.flow && i < 3; } const l = new THREE.PointLight(0xff5a1a, 40, h * 2, 1.2); l.position.y = h + 2; l.userData.keep = true; g.add(l); },
  levers: (k, g, o) => { bx(g, o.w ?? 4, 0.9, 0.6, 0x5a4a3a, 0, 0.45, 0); for (let i = 0; i < (o.n ?? 12); i++) { const l = bx(g, 0.05, 0.9, 0.05, [0xd62828, 0x1f4fa8, 0x222222, 0xd9a21a][i % 4], -(o.w ?? 4) / 2 + 0.2 + i * ((o.w ?? 4) - 0.4) / ((o.n ?? 12) - 1), 1.2, 0); l.rotation.x = (i % 3) * 0.25 - 0.2; } },
  keypanel: (k, g, o) => { bx(g, 1.6, 1.0, 0.5, 0x6a6e66, 0, 1.0, 0); for (let i = 0; i < 12; i++) mesh(g, new THREE.SphereGeometry(0.035, 6, 6), glow([0xff3b30, 0x5dff8a, 0xffd23a][i % 3]), -0.6 + (i % 6) * 0.24, 1.3 - Math.floor(i / 6) * 0.15, 0.26); bx(g, 0.1, 0.1, 0.1, 0xc8a24a, 0.4, 0.9, 0.26); },
  // ---------------------------------------------------------------- cañones y supervivencia (Ralston, 2-12-2026)
  slotwall: (k, g, o) => {   // pared de arenisca por capas, con entrantes y salientes (cara hacia +x)
    const L = o.len ?? 16, H = o.h ?? 14; const cols = [0xc07a48, 0xb06a3c, 0xcf8a55, 0xa85e34, 0xd49a62];
    for (let y = 0; y < H; y += 0.5) for (let z = 0; z < L; z += 1.6) {
      const w = 0.6 + 0.35 * Math.sin(y * 0.9 + z * 0.7 + (o.seed ?? 0)) + 0.15 * Math.sin(y * 2.3 + z);
      bx(g, w, 0.52, 1.62, cols[Math.floor((y * 2 + Math.floor(z)) % cols.length)], -w / 2, y + 0.25, -z);
    } },
  chockstone: (k, g, o) => { const r = mesh(g, new THREE.DodecahedronGeometry(o.s ?? 0.6, 1), M(o.c ?? 0x8a5a38, { roughness: 1 }), 0, 0, 0); r.scale.set(1.15, 0.9, 1); r.rotation.set(0.4, 0.7, 0.2);
    for (let i = 0; i < 6; i++) mesh(g, new THREE.DodecahedronGeometry((o.s ?? 0.6) * 0.18, 0), M(0x7a4a2a), (k.r() - 0.5) * (o.s ?? 0.6) * 1.6, -(o.s ?? 0.6) * 0.7, (k.r() - 0.5) * (o.s ?? 0.6)); },
  fallingrock: (k, g, o) => { const r = mesh(g, new THREE.DodecahedronGeometry(o.s ?? 0.6, 1), M(0x8a5a38, { roughness: 1 }), 0, o.from ?? 3, 0); r.scale.set(1.15, 0.9, 1);
    const dust: THREE.Mesh[] = []; const dm = M(0xc8a070, { transparent: true, opacity: 0.5 }); for (let i = 0; i < 20; i++) dust.push(mesh(g, new THREE.IcosahedronGeometry(0.12, 0), dm));
    return (t0: number) => { const t = t0 % (o.period ?? 2.2); const d = Math.min(1, t / (o.dur ?? 0.7));   // en bucle: cae en cada plano que lo muestre r.position.y = (o.from ?? 3) * (1 - d * d); r.rotation.x = 0.4 + d * 1.5;
      dust.forEach((m, i) => { const q = Math.max(0, t - (o.dur ?? 0.7)); const a = i * 2.4; m.visible = q > 0; m.position.set(Math.cos(a) * q * 1.2, 0.2 + q * 0.6 + (i % 3) * 0.1, Math.sin(a) * q * 0.5); m.scale.setScalar(1 + q * 2); }); }; },
  carving: (k, g, o) => { const { pl } = canvasPlane(k, g, o.w ?? 1.4, o.h ?? 0.9, 512, 330, (x, W, H) => { x.fillStyle = o.bg ?? "#b8784a"; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(80,40,20,${0.08 + Math.random() * 0.1})`; x.fillRect(Math.random() * W, Math.random() * H, 3, 3); }
      x.strokeStyle = "#5a2e14"; x.lineWidth = 9; x.lineCap = "round"; x.font = "bold 130px serif"; x.strokeText(o.text ?? "ARON", 40, 170);
      x.fillStyle = "rgba(240,210,170,.35)"; x.fillText(o.text ?? "ARON", 44, 166);
      x.lineWidth = 6; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(60 + i * 90, 240); x.lineTo(110 + i * 90, 290); x.stroke(); } });
    pl.rotation.y = Math.PI / 2; },
  camcorder: (k, g, o) => { bx(g, 0.22, 0.12, 0.1, 0x222226, 0, 0, 0); const l = cy(g, 0.04, 0.045, 0.08, 0x111111, 0, 0, 0.08, 12); l.rotation.x = Math.PI / 2; bx(g, 0.1, 0.07, 0.01, glow(0x5a7a9a), -0.12, 0.02, 0.0).rotation.y = -0.8;
    const rec = mesh(g, new THREE.SphereGeometry(0.012, 6, 6), glow(0xff2020), 0.08, 0.05, 0.05); return (t: number) => { rec.visible = Math.floor(t * 2) % 2 === 0; }; },
  bottle: (k, g, o) => { const b = cy(g, 0.07, 0.07, 0.28, M(0x9ac8e8, { transparent: true, opacity: 0.45, roughness: 0.1 }), 0, 0.14, 0, 12); void b; cy(g, 0.065, 0.065, (o.level ?? 0.1) * 0.26, M(0x6aa8d8, { transparent: true, opacity: 0.7 }), 0, 0.01 + (o.level ?? 0.1) * 0.13, 0, 12); cy(g, 0.035, 0.035, 0.05, 0x1f4fa8, 0, 0.3, 0, 10); },
  multitool: (k, g, o) => { bx(g, 0.03, 0.02, 0.13, 0xb8bcc4, 0, 0, 0); const bl = bx(g, 0.015, 0.006, 0.06, 0xdcdfe4, 0, 0.004, 0.09); bl.rotation.y = 0.1; },
  rope: (k, g, o) => { const r = cy(g, 0.02, 0.02, o.len ?? 10, o.c ?? 0xd9a21a, 0, -(o.len ?? 10) / 2, 0, 6); void r; },
  jack: (k, g, o) => { bx(g, 0.3, 0.1, 0.3, 0xc8231b, 0, 0.05, 0); cy(g, 0.06, 0.06, o.h ?? 0.6, 0xb8bcc4, 0, 0.1 + (o.h ?? 0.6) / 2, 0, 10); bx(g, 0.08, 0.06, 0.5, 0x222222, 0.15, 0.1, 0.2).rotation.y = 0.4; },
  stars: (k, g, o) => { for (let i = 0; i < (o.n ?? 120); i++) mesh(g, new THREE.SphereGeometry(0.04 + k.r() * 0.04, 4, 3), glow(0xffffff), (k.r() - 0.5) * (o.w ?? 4), 0, (k.r() - 0.5) * (o.d ?? 20)); },
  // —— BA 5390 (3-12-2026): vuelo, cabina con el parabrisas reventado, tornillos ——
  clouds: (k, g, o) => { const m = M(o.c ?? 0xf2f4f8, { transparent: true, opacity: o.opacity ?? 0.85, roughness: 1 }); const ps: [THREE.Mesh, number][] = [];
    for (let i = 0; i < (o.n ?? 14); i++) { const c = mesh(g, new THREE.IcosahedronGeometry(1.2 + k.r() * 2.2, 1), m, (k.r() - 0.5) * (o.w ?? 60), (k.r() - 0.5) * (o.h ?? 6), (k.r() - 0.5) * (o.d ?? 40)); c.scale.set(1.8, 0.7, 1.2); c.castShadow = false; ps.push([c, c.position.x]); }
    const W = o.w ?? 60, v = o.speed ?? 6; return (t: number) => ps.forEach(([c, x0]) => { c.position.x = ((x0 + W / 2 - t * v) % W + W) % W - W / 2; }); },
  streaks: (k, g, o) => { const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: o.opacity ?? 0.5, depthWrite: false }); m.userData.keep = true; const ls: [THREE.Mesh, number][] = [];
    for (let i = 0; i < (o.n ?? 40); i++) { const l = mesh(g, new THREE.BoxGeometry(0.6 + k.r() * 1.4, 0.012, 0.012), m, k.r() * (o.w ?? 10), (k.r() - 0.5) * (o.h ?? 3), (k.r() - 0.5) * (o.d ?? 3)); l.castShadow = false; ls.push([l, l.position.x]); }
    const W = o.w ?? 10, v = o.speed ?? 14; return (t: number) => ls.forEach(([l, x0]) => { l.position.x = ((x0 - t * v) % W + W) % W - W / 2; }); },
  windowframe: (k, g, o) => {   // marco del parabrisas izquierdo sin cristal (o.glass=true: con cristal) y 90 tornillos alrededor
    const fm = M(o.c ?? 0x2a2e36), W = o.w ?? 0.9, H = o.h ?? 0.55; bx(g, W + 0.12, 0.06, 0.08, fm, 0, H / 2, 0); bx(g, W + 0.12, 0.06, 0.08, fm, 0, -H / 2, 0); bx(g, 0.06, H, 0.08, fm, W / 2, 0, 0); bx(g, 0.06, H, 0.08, fm, -W / 2, 0, 0);
    if (o.glass) { const gm = M(0x9ec8e8, { transparent: true, opacity: 0.35, metalness: 0.3 }); mesh(g, new THREE.BoxGeometry(W, H, 0.02), gm); }
    const bm = M(0xb8bcc4, { metalness: 0.8, roughness: 0.3 }); for (let i = 0; i < 30; i++) { const u = i / 30; const per = 2 * (W + H); let d = u * per; let x: number, y: number;
      if (d < W) { x = -W / 2 + d; y = H / 2 + 0.03; } else if ((d -= W) < H) { x = W / 2 + 0.03; y = H / 2 - d; } else if ((d -= H) < W) { x = W / 2 - d; y = -H / 2 - 0.03; } else { d -= W; x = -W / 2 - 0.03; y = -H / 2 + d; }
      const b = mesh(g, new THREE.CylinderGeometry(0.012, 0.012, 0.03, 6), bm, x, y, 0.05); b.rotation.x = Math.PI / 2; } },
  glassburst: (k, g, o) => {   // el cristal sale despedido hacia fuera (eje +z) en bucle; o.from = segundo en que revienta dentro del ciclo
    const gm = M(0xbfe0f4, { transparent: true, opacity: 0.7, metalness: 0.4 }); const sh: [THREE.Mesh, THREE.Vector3][] = [];
    for (let i = 0; i < (o.n ?? 26); i++) { const m = mesh(g, new THREE.TetrahedronGeometry(0.03 + k.r() * 0.06, 0), gm); sh.push([m, new THREE.Vector3((k.r() - 0.5) * 2, (k.r() - 0.2) * 1.6, 2 + k.r() * 3)]); }
    const P = o.period ?? 2.0, F = o.from ?? 0.2; return (t0: number) => { const t = Math.max(0, (t0 % P) - F);
      sh.forEach(([m, v], i) => { m.position.set(v.x * t, v.y * t - 0.5 * t * t * 0.4, v.z * t); m.rotation.set(t * 9 + i, t * 7, 0); m.visible = t0 % P >= F; }); }; },
  boltstray: (k, g, o) => {   // bandeja de tornillos: 84 demasiado finos (rojo) y 6 correctos, más el tornillo bueno de muestra
    bx(g, 1.4, 0.04, 0.8, 0x50565e, 0, 0.02, 0); const bad = M(0xd84a3a, { metalness: 0.6, roughness: 0.35 }), good = M(0xc8ccd4, { metalness: 0.8, roughness: 0.3 });
    for (let i = 0; i < 90; i++) { const r = Math.floor(i / 15), c = i % 15; const ok = i >= 84; const b = mesh(g, new THREE.CylinderGeometry(ok ? 0.016 : 0.011, ok ? 0.016 : 0.011, 0.09, 8), ok ? good : bad, -0.6 + c * 0.085, 0.06, -0.3 + r * 0.11);
      mesh(b, new THREE.CylinderGeometry(0.028, 0.028, 0.015, 8), ok ? good : bad, 0, 0.05, 0); } },
  lightshaft: (k, g, o) => { const m = new THREE.MeshBasicMaterial({ color: o.c ?? 0xffd9a0, transparent: true, opacity: o.opacity ?? 0.12, depthWrite: false, side: THREE.DoubleSide }); m.userData.keep = true;
    const c = mesh(g, new THREE.CylinderGeometry(o.r ?? 0.5, o.r2 ?? 1.1, o.h ?? 12, 12, 1, true), m, 0, -(o.h ?? 12) / 2, 0); c.castShadow = false; c.receiveShadow = false; },
  // ---------------------------------------------------------------- naturaleza y ciudad
  pine: (k, g, o) => { const n = o.n ?? 1; for (let i = 0; i < n; i++) { const x = n > 1 ? (k.r() - 0.5) * (o.w ?? 10) : 0, z = n > 1 ? (k.r() - 0.5) * (o.d ?? 10) : 0; const h = (o.h ?? 3) * (0.7 + k.r() * 0.6); mesh(g, new THREE.ConeGeometry(h * 0.28, h, 6), M(o.c ?? 0x2a4a2a), x, h / 2 + 0.3, z); cy(g, 0.1, 0.12, 0.6, 0x4a3020, x, 0.3, z, 5); if (o.snow) mesh(g, new THREE.ConeGeometry(h * 0.14, h * 0.3, 6), M(0xf4f7fb), x, h * 0.9 + 0.3, z); } },
  palm: (k, g, o) => { const n = o.n ?? 1; for (let i = 0; i < n; i++) { const x = n > 1 ? (k.r() - 0.5) * (o.w ?? 10) : 0, z = n > 1 ? (k.r() - 0.5) * (o.d ?? 10) : 0; const tr = cy(g, 0.12, 0.18, 4, 0x7a5a3a, x, 2, z, 6); tr.rotation.z = 0.1; for (let j = 0; j < 6; j++) { const l = bx(g, 1.8, 0.04, 0.4, 0x2a7a3a, x + Math.cos(j) * 0.8, 4, z + Math.sin(j) * 0.8); l.rotation.set(0, -j, -0.4); } } },
  bush: (k, g, o) => { for (let i = 0; i < (o.n ?? 6); i++) mesh(g, new THREE.IcosahedronGeometry(0.5 + k.r() * 0.6, 0), M(o.c ?? 0x2a6a2a), (k.r() - 0.5) * (o.w ?? 4), 0.4, (k.r() - 0.5) * (o.d ?? 4)); },
  rock: (k, g, o) => { for (let i = 0; i < (o.n ?? 1); i++) { const r = mesh(g, new THREE.DodecahedronGeometry((o.s ?? 1) * (0.6 + k.r() * 0.8), 0), M(o.c ?? 0x6a6560), (o.n ?? 1) > 1 ? (k.r() - 0.5) * (o.w ?? 6) : 0, (o.s ?? 1) * 0.4, (o.n ?? 1) > 1 ? (k.r() - 0.5) * (o.d ?? 6) : 0); r.rotation.set(k.r() * 3, k.r() * 3, 0); } },
  peak: (k, g, o) => { const h = o.h ?? 20; mesh(g, new THREE.ConeGeometry(h * 0.6, h, 5), M(o.c ?? 0x5a5a60), 0, h / 2, 0); if (o.snow !== false) mesh(g, new THREE.ConeGeometry(h * 0.25, h * 0.42, 5), M(0xf2f5f8), 0, h * 0.8, 0); },
  dune: (k, g, o) => { const d = mesh(g, new THREE.SphereGeometry(o.r ?? 6, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(o.c ?? 0xd8b878), 0, 0, 0); d.scale.y = 0.25; },
  water: (k, g, o) => { const geo = new THREE.PlaneGeometry(o.w ?? 60, o.d ?? 60, 40, 40); geo.rotateX(-Math.PI / 2); k.disposables.push(geo); const m = mesh(g, geo, M(o.c ?? 0x1f4a66, { roughness: 0.3, metalness: 0.15, transparent: (o.opacity ?? 1) < 1, opacity: o.opacity ?? 1 }), 0, 0, 0); m.castShadow = false;
    const a = geo.attributes.position.array as Float32Array; const b = a.slice(); const amp = o.amp ?? 0.12; return (t: number) => { for (let i = 0; i < a.length; i += 3) a[i + 1] = b[i + 1] + amp * (Math.sin(b[i] * 0.5 + t * 1.2) + 0.6 * Math.sin(b[i + 2] * 0.7 - t)); geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); }; },
  building: (k, g, o) => { const w = o.w ?? 5, h = o.h ?? 12, d = o.d ?? 5; const lit = o.lit ?? 0.2; const { tx } = k.canvasTex(64, 128, (x) => { x.fillStyle = o.base ?? "#7a7e86"; x.fillRect(0, 0, 64, 128); for (let y = 4; y < 128; y += 10) for (let xx = 4; xx < 64; xx += 12) { x.fillStyle = k.r() < lit ? "#ffe2a0" : "#2a3038"; x.fillRect(xx, y, 8, 6); } }); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(Math.max(1, w / 2), Math.max(1, h / 4));
    mesh(g, new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ map: tx, color: o.c ?? 0xc8c0b0, roughness: 0.9 }), 0, h / 2, 0); },
  city: (k, g, o) => { for (let i = 0; i < (o.n ?? 30); i++) { const s = new THREE.Group(); g.add(s); PROPS.building(k, s, { w: 3 + k.r() * 4, h: 6 + k.r() * (o.h ?? 30), d: 4, lit: o.lit ?? 0.3, c: [0xb8b0a0, 0xa8b0b8, 0x9a9aa0][i % 3] }); s.position.set((k.r() - 0.5) * (o.w ?? 80), 0, (k.r() - 0.5) * (o.d ?? 20)); } },
  house: (k, g, o) => { bx(g, o.w ?? 3, 2.2, o.d ?? 3, o.c ?? 0xe8e2d0, 0, 1.1, 0); const r = mesh(g, new THREE.ConeGeometry((o.w ?? 3) * 0.8, 1.4, 4), M(o.c2 ?? 0x8a3a2a), 0, 2.9, 0); r.rotation.y = Math.PI / 4; bx(g, 0.6, 1.2, 0.05, 0x5a3a2a, 0, 0.6, (o.d ?? 3) / 2); },
  crane: (k, g, o) => { const h = o.h ?? 14; bx(g, 0.5, h, 0.5, o.c ?? 0xd9a21a, 0, h / 2, 0); bx(g, o.len ?? 12, 0.4, 0.4, o.c ?? 0xd9a21a, (o.len ?? 12) / 2 - 3, h, 0); cy(g, 0.02, 0.02, h * 0.5, 0x222222, (o.len ?? 12) - 4, h * 0.75, 0, 4); },
  // Andes 571 (4-12-2026): caballo del arriero (patas que andan si walk), radio de transistores y alud que baja por la ladera
  horse: (k, g, o) => { const c = o.c ?? 0x6a4428; const b = mesh(g, new THREE.CapsuleGeometry(0.32, 1.0, 6, 10), M(c), 0, 1.15, 0); b.rotation.z = Math.PI / 2;
    const nk = mesh(g, new THREE.CapsuleGeometry(0.16, 0.5, 4, 8), M(c), 0.72, 1.55, 0); nk.rotation.z = -0.7; const hd = bx(g, 0.5, 0.2, 0.2, c, 1.0, 1.78, 0); hd.rotation.z = -0.5;
    bx(g, 0.1, 0.5, 0.08, 0x2a1a10, 0.62, 1.7, 0); const tl = bx(g, 0.08, 0.6, 0.08, 0x2a1a10, -0.78, 1.0, 0); tl.rotation.z = 0.35;
    const legs = [[0.45, 0.16], [0.45, -0.16], [-0.45, 0.16], [-0.45, -0.16]].map(([x, z]) => { const p = new THREE.Group(); p.position.set(x, 0.95, z); g.add(p); bx(p, 0.12, 0.95, 0.12, c, 0, -0.47, 0); return p; });
    return (t: number) => { if (!o.walk) return; legs.forEach((p, i) => { p.rotation.z = 0.35 * Math.sin(t * 4 + (i % 3 ? 0 : Math.PI)); }); }; },
  radio: (k, g, o) => { bx(g, 0.34, 0.2, 0.1, o.c ?? 0x2a2a2a, 0, 0.1, 0); bx(g, 0.14, 0.1, 0.01, 0xb8b0a0, -0.07, 0.11, 0.051); cy(g, 0.01, 0.01, 0.6, 0x9aa0a6, 0.13, 0.5, 0, 4);
    const led = bx(g, 0.03, 0.03, 0.01, glow(0xff4a2a), 0.11, 0.15, 0.051); return (t: number) => { led.visible = Math.sin(t * 6) > 0; }; },
  snowslide: (k, g, o) => { const n = o.n ?? 60, w = o.w ?? 10, L = o.len ?? 20, sp = o.speed ?? 6; const m = M(o.c ?? 0xf4f7fb);
    const bits = Array.from({ length: n }, () => ({ e: mesh(g, new THREE.DodecahedronGeometry(0.4 + k.r() * 0.9, 0), m), x: (k.r() - 0.5) * w, o: k.r() * L }));
    return (t: number) => { for (const b of bits) { const d = (b.o + t * sp) % L; b.e.position.set(b.x, Math.max(0, (L - d) * (o.slope ?? 0.5)), -L + d); b.e.rotation.set(t + b.o, t * 0.7, 0); } }; },
  tent: (k, g, o) => { const t = mesh(g, new THREE.ConeGeometry(o.s ?? 1.4, (o.s ?? 1.4) * 1.1, 4), M(o.c ?? 0xff7a1a), 0, (o.s ?? 1.4) * 0.55, 0); t.rotation.y = Math.PI / 4; },
  bigtent: (k, g, o) => { bx(g, o.w ?? 5, 2.4, o.d ?? 4, o.c ?? 0xf2f2f2, 0, 1.2, 0); const r = mesh(g, new THREE.CylinderGeometry(0.01, (o.w ?? 5) * 0.72, 1.2, 4), M(o.c ?? 0xf2f2f2), 0, 3.0, 0); r.rotation.y = Math.PI / 4; if (o.cross) { bx(g, 0.8, 0.2, 0.02, 0xd62828, 0, 1.8, (o.d ?? 4) / 2 + 0.01); bx(g, 0.2, 0.8, 0.02, 0xd62828, 0, 1.8, (o.d ?? 4) / 2 + 0.01); } },
  floodlight: (k, g, o) => { cy(g, 0.06, 0.06, 4, 0x444444, 0, 2, 0, 6); bx(g, 0.8, 0.5, 0.2, 0x222222, 0, 4.1, 0.1); bx(g, 0.7, 0.4, 0.02, glow(0xf2f6ff), 0, 4.1, 0.21); const l = new THREE.SpotLight(0xf2f6ff, o.i ?? 60, 30, 0.6, 0.5, 1.2); l.position.set(0, 4.1, 0.3); l.target.position.set(0, 0, o.reach ?? 8); l.userData.keep = true; g.add(l, l.target); },
  generator: (k, g, o) => { bx(g, 1.6, 1.0, 0.9, o.c ?? 0xd9a21a, 0, 0.6, 0); cy(g, 0.06, 0.06, 0.6, 0x333333, 0.5, 1.4, 0, 6); wheels(g, 1.6, 0.9, 0.15); },
  pipe: (k, g, o) => { const p = cy(g, o.r ?? 0.2, o.r ?? 0.2, o.len ?? 10, o.c ?? 0x8a8f96, 0, o.y ?? 0.4, 0, 10); p.rotation.z = Math.PI / 2; },
  tank: (k, g, o) => { cy(g, o.r ?? 3, o.r ?? 3, o.h ?? 4, o.c ?? 0xe8e8e2, 0, (o.h ?? 4) / 2, 0, 20); },
  smokestack: (k, g, o) => { cy(g, 0.5, 0.8, o.h ?? 18, o.c ?? 0xb8b4ac, 0, (o.h ?? 18) / 2, 0, 12); for (const y of [0.85, 0.92]) cy(g, 0.55, 0.55, 0.5, 0xd62828, 0, (o.h ?? 18) * y, 0, 12); },
  // ---------------------------------------------------------------- efectos
  fire: (k, g, o) => { const fm = new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.85, toneMapped: false }); fm.userData.keep = true; const f: THREE.Mesh[] = []; const s = o.s ?? 1;
    for (let i = 0; i < (o.n ?? 10); i++) f.push(mesh(g, new THREE.ConeGeometry(0.25 * s, 0.9 * s, 5), fm, (k.r() - 0.5) * (o.w ?? 1) , 0.4 * s, (k.r() - 0.5) * (o.d ?? 1)));
    const l = new THREE.PointLight(0xff7a2a, (o.i ?? 8) * s, 8 * s, 1.5); l.position.y = 0.8 * s; l.userData.keep = true; g.add(l);
    return (t: number) => { f.forEach((m, i) => { m.scale.y = 0.7 + 0.5 * Math.sin(t * 12 + i * 1.7); m.position.y = 0.4 * s * m.scale.y; }); l.intensity = (o.i ?? 8) * s * (0.8 + 0.3 * Math.sin(t * 11)); }; },
  smoke: (k, g, o) => { const sm = M(o.c ?? 0x2c2c30, { transparent: true, opacity: o.opacity ?? 0.5 }); const ps: THREE.Mesh[] = []; for (let i = 0; i < (o.n ?? 24); i++) ps.push(mesh(g, new THREE.IcosahedronGeometry(o.s ?? 0.6, 0), sm)); const H = o.h ?? 10;
    return (t: number) => { ps.forEach((m, i) => { const d = (i / ps.length + t * (o.speed ?? 0.1)) % 1; m.position.set(Math.sin(i * 2.3) * 0.5 + d * (o.drift ?? 2), d * H, Math.cos(i * 1.7) * 0.4); m.scale.setScalar(0.5 + d * (o.grow ?? 3)); }); }; },
  beacon: (k, g, o) => beaconOn(g, [[0, 0, 0, o.c ?? 0xff2a1a]]),
  lamp: (k, g, o) => { const l = new THREE.PointLight(o.c ?? 0xffe8c8, o.i ?? 8, o.dist ?? 8, 1.5); l.userData.keep = !!o.keep; l.castShadow = !!o.shadow; g.add(l); if (o.bulb !== false) mesh(g, new THREE.SphereGeometry(0.08, 8, 6), glow(o.c ?? 0xffe8c8)); if (o.blink) return (t: number) => { l.intensity = (o.i ?? 8) * Math.max(0, Math.sin(t * (o.blink ?? 6))); }; },
  spot: (k, g, o) => { const l = new THREE.SpotLight(o.c ?? 0xfff0dd, o.i ?? 30, o.dist ?? 14, o.angle ?? 0.6, 0.5, 1.3); l.castShadow = o.shadow !== false; l.target.position.set(o.tx ?? 0, o.ty ?? -5, o.tz ?? 0); g.add(l, l.target); },
};

function beaconOn(g: THREE.Group, list: [number, number, number, number][]) {
  const ls = list.map(([x, y, z, c]) => { const l = new THREE.PointLight(c, 0, 6, 1.6); l.position.set(x, y, z); l.userData.keep = true; g.add(l); const b = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), glow(c)); b.position.set(x, y, z); g.add(b); return l; });
  return (t: number) => ls.forEach((l, i) => { l.intensity = Math.max(0, Math.sin(t * 9 + i * Math.PI)) * 5; });
}

export const PROP_NAMES = Object.keys(PROPS);
