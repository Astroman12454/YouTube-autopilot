// Piezas comunes de los decorados 3D (2-12-2026): Kit de construcción, azar con semilla, materiales y pantallas.
import * as THREE from "three";
import { figure, Pose, Mood } from "./InvFigure";
export type InvSky = "night" | "dusk" | "day" | "storm";
export function rng(seed: number) {   // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const hash = (s: string) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

export const M = (c: number, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.85, ...o });

export type View = { pos: THREE.Vector3; look: THREE.Vector3 };
export type Det = [number, number, number, number, number, number];
export interface Built { scene: THREE.Scene; camera: THREE.PerspectiveCamera; base: View; views: View[]; update: (t: number) => void; roll?: (t: number) => number;
  /** límites de la cámara en decorados cerrados (que nunca atraviese una pared) */ bounds?: { x: [number, number]; y: [number, number] }; dispose: () => void }

export class Kit {
  s: THREE.Scene; r: () => number; disposables: { dispose: () => void }[] = [];
  constructor(s: THREE.Scene, seed: number) { this.s = s; this.r = rng(seed); }
  add<T extends THREE.Object3D>(o: T, parent?: THREE.Object3D): T { (parent ?? this.s).add(o); return o; }
  box(w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, parent?: THREE.Object3D) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return this.add(b, parent);
  }
  canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
    const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!; draw(g);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; this.disposables.push(tx);
    return { tx, g, c };
  }
  /** Cielo pintado para ventanas y parabrisas. */
  skyTex(sky: InvSky, lights = true) {
    const r = this.r;
    return this.canvasTex(1024, 512, (g) => {
      const top = { night: "#050915", dusk: "#2a1f45", day: "#5d9bd8", storm: "#1a1f29" }[sky];
      const bot = { night: "#16264a", dusk: "#e07a4a", day: "#cfe6f7", storm: "#3a4150" }[sky];
      const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
      if (sky === "night") for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.9})`; const z = r() * 2.2; g.fillRect(r() * 1024, r() * 400, z, z); }
      if (sky === "day" || sky === "storm") for (let i = 0; i < 9; i++) { g.fillStyle = sky === "day" ? "rgba(255,255,255,.75)" : "rgba(20,24,32,.6)"; const x = r() * 1024, y = 60 + r() * 260; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + k * 26, y + Math.sin(k) * 10, 30 + r() * 20, 0, 7); g.fill(); } }
      if (lights) for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? "#ffb347" : "#7fd0ff"; g.fillRect(80 + i * 22, 470 - i * 1.2, 4, 3); }
    }).tx;
  }
  /** Persona redondeada (dibujo animado low-poly). `seated` = sentada; `face` = dibuja ojos (si mira a cámara). */
  /** Personaje articulado (InvFigure.ts). `pose`, `mood` y accesorios opcionales; se anima solo (tickers). */
  tickers: ((t: number) => void)[] = [];
  person(o: { x: number; y?: number; z: number; ry?: number; shirt: number; pants?: number; skin?: number; hair?: number; seated?: boolean; headset?: boolean; hardhat?: boolean; face?: boolean; cap?: number;
    pose?: Pose; mood?: Mood; backpack?: number; harness?: boolean; gloves?: number; headlamp?: boolean; hairStyle?: "short" | "long" | "bald"; helmet?: number; sling?: boolean; trappedArm?: boolean }) {
    const f = figure({ shirt: o.shirt, pants: o.pants, skin: o.skin, hair: o.hair, pose: o.pose ?? (o.seated ? "sit" : "stand"), mood: o.mood, headset: o.headset,
      helmet: o.helmet ?? (o.hardhat ? (o.cap ?? 0xffc21a) : undefined), backpack: o.backpack, harness: o.harness, gloves: o.gloves, headlamp: o.headlamp, hairStyle: o.hairStyle, sling: o.sling, trappedArm: o.trappedArm }, Math.floor(this.r() * 100));
    this.tickers.push(f.update);
    f.g.position.set(o.x, o.y ?? 0, o.z); f.g.rotation.y = o.ry ?? 0; return this.add(f.g);
  }
  room(floor: number, wall: number, depth = -4.5) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), M(floor)); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; this.add(f);
    for (let i = -10; i < 10; i++) this.box(0.02, 0.002, 30, M(floor - 0x070707 > 0 ? floor - 0x070707 : floor), i * 0.6, 0.001, 0);
    this.box(30, 8, 0.2, M(wall), 0, 4, depth);
  }
  window(sky: InvSky, x: number, y: number, z: number, w: number, h: number, lights = true) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: this.skyTex(sky, lights), toneMapped: false })); win.position.set(x, y, z + 0.12); this.add(win);
    const fm = M(0x0c111d); const n = Math.max(2, Math.round(w / 3));
    for (let i = 0; i <= n; i++) this.box(0.12, h, 0.15, fm, x - w / 2 + (w * i) / n, y, z + 0.2);
    this.box(w + 0.4, 0.16, 0.3, fm, x, y - h / 2, z + 0.2); this.box(w + 0.4, 0.16, 0.3, fm, x, y + h / 2, z + 0.2);
    return win;
  }
  monitor(x: number, y: number, z: number, ry: number, mat: THREE.Material, w = 1.5, h = 1.15) {
    const g = new THREE.Group();
    const fr = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.1), M(0x11141c)); fr.castShadow = true; g.add(fr);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.12, h - 0.12), mat); sc.position.z = 0.052; g.add(sc);
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.4, 0.12), M(0x11141c)); st.position.y = -h / 2 - 0.15; g.add(st);
    g.position.set(x, y, z); g.rotation.y = ry; return this.add(g);
  }
}

/** Pantalla de radar animada (barrido, estela que se apaga cuando `lost`). */
export function radarScreen(k: Kit, alertLabel: boolean) {
  const { tx, g } = k.canvasTex(512, 400, () => undefined);
  const draw = (a: number, fade: number) => {
    g.fillStyle = "#021a0c"; g.fillRect(0, 0, 512, 400);
    g.strokeStyle = "rgba(60,255,140,.35)"; g.lineWidth = 2;
    for (let rr = 40; rr < 200; rr += 40) { g.beginPath(); g.arc(256, 200, rr, 0, 7); g.stroke(); }
    g.beginPath(); g.moveTo(56, 200); g.lineTo(456, 200); g.moveTo(256, 0); g.lineTo(256, 400); g.stroke();
    const sw = g.createRadialGradient(256, 200, 0, 256, 200, 190); sw.addColorStop(0, "rgba(80,255,150,.55)"); sw.addColorStop(1, "rgba(80,255,150,0)");
    g.fillStyle = sw; g.beginPath(); g.moveTo(256, 200); g.arc(256, 200, 190, a - 0.65, a); g.fill();
    for (let i = 0; i < 7; i++) { g.fillStyle = `rgba(120,255,170,${Math.max(0, (1 - i * 0.13) * fade)})`; g.beginPath(); g.arc(150 + i * 22, 280 - i * 14, 6, 0, 7); g.fill(); }
    if (alertLabel) { g.strokeStyle = "#ff3b30"; g.lineWidth = 4; g.beginPath(); g.arc(300, 186, 26, 0, 7); g.stroke(); g.fillStyle = "#ff3b30"; g.font = "bold 30px monospace"; g.fillText("?", 334, 170); }
    g.fillStyle = "#7dffb0"; g.font = "bold 20px monospace"; g.fillText(fade < 0.5 ? "SQUAWK ----  ALT ----" : "TRACKING", 20, 385);
    tx.needsUpdate = true;
  };
  draw(0, 1);
  return { mat: new THREE.MeshBasicMaterial({ map: tx, toneMapped: false }), draw };
}

export function fadeAt(t: number, lost?: number) { return lost === undefined ? 1 : 1 - Math.min(1, Math.max(0, (t - lost) / 1.0)); }

export function rain(k: Kit, n: number, center: THREE.Vector3, size: THREE.Vector3) {
  const pos = new Float32Array(n * 6); const seeds: number[][] = [];
  for (let i = 0; i < n; i++) seeds.push([k.r(), k.r(), k.r()]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); k.disposables.push(geo);
  const mat = new THREE.LineBasicMaterial({ color: 0xaab8cc, transparent: true, opacity: 0.45 }); k.disposables.push(mat);
  k.add(new THREE.LineSegments(geo, mat));
  return (t: number) => {
    for (let i = 0; i < n; i++) { const [a, b, c] = seeds[i]; const y = center.y + size.y / 2 - (((t * 9 + c * size.y) % size.y));
      const x = center.x - size.x / 2 + a * size.x + (y - center.y) * 0.25, z = center.z - size.z / 2 + b * size.z;
      pos.set([x, y, z, x - 0.12, y + 0.55, z], i * 6); }
    geo.attributes.position.needsUpdate = true;
  };
}

/** Variante de un escenario (la genera cutaway/engine/locations.py; ver cutaway/render/src/locations.json). */
export interface LocVar { id: string; base: string; sky: InvSky; hue: number; lit: number; mood: "neutral" | "warm" | "cool" | "emergency" | "green";
  weather: "none" | "rain" | "snow" | "fog" | "smoke" | "dust"; ang: number; hgt: number; lay: number; seed: number }

const MOOD: Record<LocVar["mood"], number | null> = { neutral: null, warm: 0xffb070, cool: 0x7fb0ff, emergency: 0xff5a40, green: 0x8dffb8 };

/** Capa común de variación: tono y luminosidad de suelos/paredes/estructuras, color de las luces y clima. */
export function applyVariant(k: Kit, v: LocVar, center: THREE.Vector3, size: THREE.Vector3): (t: number) => void {
  const seen = new Set<THREE.Material>();
  k.s.traverse((o) => {
    const mm = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
    for (const m of Array.isArray(mm) ? mm : mm ? [mm] : []) {
      if (seen.has(m) || m.userData.keep || !(m instanceof THREE.MeshStandardMaterial)) continue; seen.add(m);
      m.color.offsetHSL(v.hue / 360, 0, v.lit);
    }
    const tint = MOOD[v.mood];
    if (tint !== null && (o as THREE.Light).isLight && !(o as THREE.Light).userData.keep) (o as THREE.Light).color.lerp(new THREE.Color(tint), 0.4);
  });
  if (k.s.background instanceof THREE.Color) k.s.background.offsetHSL(v.hue / 720, 0, v.lit * 0.5);
  if (v.weather === "rain") return rain(k, 260, center, size);
  if (v.weather === "fog") { const c = k.s.background instanceof THREE.Color ? k.s.background : new THREE.Color(0x777f8a); k.s.fog = new THREE.Fog(c, Math.max(4, size.z * 0.5), Math.max(16, size.z * 2.6)); return () => undefined; }
  if (v.weather === "snow" || v.weather === "smoke" || v.weather === "dust") return flakes(k, v.weather, center, size);
  return () => undefined;
}

/** Partículas: nieve que cae, humo que sube, polvo que flota. */
export function flakes(k: Kit, kind: "snow" | "smoke" | "dust", center: THREE.Vector3, size: THREE.Vector3) {
  const n = kind === "smoke" ? Math.round(Math.min(70, size.x * size.z * 0.25)) : 220;
  const col = { snow: 0xf4f7fb, smoke: 0x2c2c30, dust: 0xc9a77a }[kind];
  const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: kind === "smoke" ? 0.32 : kind === "dust" ? 0.45 : 0.8, depthWrite: false }); mat.userData.keep = true; k.disposables.push(mat);
  const geo = kind === "smoke" ? new THREE.IcosahedronGeometry(Math.min(0.5, size.y * 0.08), 0) : new THREE.SphereGeometry(kind === "dust" ? 0.015 : 0.03, 4, 3); k.disposables.push(geo);
  const im = new THREE.InstancedMesh(geo, mat, n); k.add(im);
  const sd: number[][] = []; for (let i = 0; i < n; i++) sd.push([k.r(), k.r(), k.r(), k.r()]);
  const o = new THREE.Object3D();
  return (t: number) => {
    for (let i = 0; i < n; i++) { const [a, b, c, d] = sd[i];
      let y: number;
      if (kind === "smoke") y = center.y - size.y / 2 + ((t * 0.6 + c * size.y) % size.y);
      else if (kind === "snow") y = center.y + size.y / 2 - ((t * 0.9 + c * size.y) % size.y);
      else y = center.y - size.y / 2 + c * size.y + 0.2 * Math.sin(t * 0.7 + d * 6);
      const x = center.x - size.x / 2 + a * size.x + 0.3 * Math.sin(t * 0.5 + d * 6), z = center.z - size.z / 2 + b * size.z;
      o.position.set(x, y, z); const sc = kind === "smoke" ? 0.6 + 1.6 * ((y - center.y + size.y / 2) / size.y) : 1; o.scale.setScalar(sc); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
    im.instanceMatrix.needsUpdate = true;
  };
}

/** Utilidades de los decorados nuevos */
export const pick = <T,>(k: Kit, a: T[]) => a[Math.floor(k.r() * a.length) % a.length];
export function ground(k: Kit, color: number, size = 80) { const f = new THREE.Mesh(new THREE.PlaneGeometry(size, size), M(color)); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; return k.add(f); }
export function skyBg(k: Kit, sky: InvSky, near = 18, far = 70) {
  const bg = { night: 0x070b16, dusk: 0x3a2a40, day: 0x9fbbd6, storm: 0x262b33 }[sky];
  k.s.background = new THREE.Color(bg); k.s.fog = new THREE.Fog(bg, near, far); return bg;
}
export function sunLights(k: Kit, sky: InvSky, castShadow = true) {
  const s = k.s;
  s.add(new THREE.HemisphereLight(sky === "day" ? 0xcfe3ff : 0x5a6f9a, 0x1a1510, sky === "day" ? 1.2 : 0.6));
  const sun = new THREE.DirectionalLight({ night: 0x8fa6ff, dusk: 0xffa060, day: 0xfff3dd, storm: 0xb0bccc }[sky], sky === "day" ? 2.4 : sky === "dusk" ? 1.8 : 0.9);
  sun.position.set(-8, 12, 6); sun.castShadow = castShadow; sun.shadow.camera.left = sun.shadow.camera.bottom = -15; sun.shadow.camera.right = sun.shadow.camera.top = 15; s.add(sun);
  return sun;
}
/** Panel con texto/gráfico pintado (tablón de salidas, pantalla de noticias, mapa…) */
export function paintedPanel(k: Kit, w: number, h: number, px: number, py: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void) {
  const { tx } = k.canvasTex(px, py, (g) => draw(g, px, py));
  const m = new THREE.MeshBasicMaterial({ map: tx, toneMapped: false }); m.userData.keep = true;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}
export function vehicle(k: Kit, color: number, len = 1.8, h = 0.7, w = 0.85, cab = true) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.BoxGeometry(len, h * 0.55, w), M(color)); b.position.y = h * 0.45; b.castShadow = true; g.add(b);
  if (cab) { const c = new THREE.Mesh(new THREE.BoxGeometry(len * 0.5, h * 0.45, w * 0.92), M(color)); c.position.set(-len * 0.08, h * 0.92, 0); c.castShadow = true; g.add(c);
    const gl = new THREE.Mesh(new THREE.BoxGeometry(len * 0.52, h * 0.3, w * 0.94), M(0x1b2a3a, { roughness: 0.2 })); gl.position.set(-len * 0.08, h * 0.95, 0); g.add(gl); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 10), M(0x111111)); wh.rotation.x = Math.PI / 2; wh.position.set(sx * len * 0.32, 0.17, sz * w * 0.5); g.add(wh); }
  return k.add(g);
}
export function beacon(k: Kit, color: number, x: number, y: number, z: number) {
  const l = new THREE.PointLight(color, 0, 6, 1.6); l.position.set(x, y, z); l.userData.keep = true; k.add(l);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), new THREE.MeshBasicMaterial({ color, toneMapped: false })); bulb.material.userData.keep = true; bulb.position.set(x, y, z); k.add(bulb);
  return (t: number, ph = 0) => { l.intensity = Math.max(0, Math.sin(t * 9 + ph)) * 4; };
}

export function airliner(k: Kit, rear = false) {   // rear: BAC One-Eleven (motores en la cola, cola en T)
  const g = new THREE.Group();
  const white = M(0xeef1f5), grey = M(0x8f99a6), blue = M(0x2a4b8d);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 7.2, 16), white); body.rotation.z = Math.PI / 2; body.castShadow = true; g.add(body);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), white); nose.rotation.z = -Math.PI / 2; nose.position.x = 3.6; nose.scale.set(1, 1.6, 1); g.add(nose);
  const tailc = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.4, 16), white); tailc.rotation.z = Math.PI / 2; tailc.position.x = -4.3; g.add(tailc);
  const belly = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.12, 0.6), grey); belly.position.y = -0.36; g.add(belly);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.08, 0.86), blue); stripe.position.y = -0.05; g.add(stripe);
  const cock = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.6), M(0x1d2735)); cock.position.set(3.75, 0.2, 0); g.add(cock);
  for (const sz of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 4.2), white); w.position.set(0.2, -0.2, sz * 2.3); w.rotation.y = sz * -0.35; w.castShadow = true; g.add(w);
    const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.9, 12), grey); eng.rotation.z = Math.PI / 2;
    eng.position.set(rear ? -2.7 : 0.7, rear ? 0.25 : -0.5, sz * (rear ? 0.72 : 1.5)); g.add(eng);
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 1.4), white); st.position.set(rear ? -4.05 : -3.9, rear ? 1.55 : 0.1, sz * 0.8); st.rotation.y = sz * -0.4; g.add(st);
  }
  const fin = new THREE.Mesh(new THREE.BoxGeometry(1.0, rear ? 1.6 : 1.4, 0.08), blue); fin.position.set(-3.8, rear ? 0.95 : 0.9, 0); fin.rotation.z = 0.45; g.add(fin);
  g.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) m.userData.keep = true; });   // la librea no cambia con la variante
  return k.add(g);
}

/** Lo que devuelve cada constructor de decorado. `area` = caja donde caen la lluvia, la nieve o el humo de la variante. */
export interface BuildOut { pos: THREE.Vector3; look: THREE.Vector3; update: (t: number) => void; roll?: (t: number) => number;
  bounds?: { x: [number, number]; y: [number, number] }; details?: Det[]; area?: [THREE.Vector3, THREE.Vector3] }

/** Motas de polvo que flotan y derivan delante de la cámara (movimiento local garantizado en sitios lisos). */
export function motes(k: Kit, center: THREE.Vector3, size: THREE.Vector3, color = 0xd8c8a8) {
  const n = 90; const r = Math.min(0.05, Math.max(0.025, size.x * 0.004));   // pequeñas: de cerca no deben tapar el plano
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthWrite: false }); mat.userData.keep = true; k.disposables.push(mat);
  const geo = new THREE.SphereGeometry(r, 5, 4); k.disposables.push(geo);
  const im = new THREE.InstancedMesh(geo, mat, n); k.add(im); const sd: number[][] = []; for (let i = 0; i < n; i++) sd.push([k.r(), k.r(), k.r(), k.r()]);
  const o = new THREE.Object3D();
  return (t: number) => { for (let i = 0; i < n; i++) { const [a, b, c, d] = sd[i];
      o.position.set(center.x - size.x / 2 + ((a * size.x + t * (0.25 + d * 0.5) * size.x * 0.08) % size.x), center.y - size.y / 2 + b * size.y + 0.15 * size.y * Math.sin(t * 0.8 + d * 6), center.z - size.z / 2 + c * size.z);
      o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.instanceMatrix.needsUpdate = true; };
}
