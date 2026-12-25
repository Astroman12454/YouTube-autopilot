/** SU MANO CON EL MÓVIL, DE CERCA (25-12-2026, repaso del episodio del móvil perdido con el aspecto de serie: era una placa negra con cilindros por dedos y, de noche, ni brillaba).
 *  Un plano de detalle que vale para medio guion: la pantalla dice lo que cuenta la frase. Móvil redondeado con su marco, pantalla con luz propia, cuatro dedos que lo rodean por un lado, el
 *  pulgar por delante y la manga de quien lo lleva. De frente es +z; el centro del móvil es el origen.
 *  `screen`: `flash` (linterna encendida) · `dead` (sin batería) · `chat` (`msgs`: hasta tres, los de la otra persona y, con «>» delante, los suyos) · `call` (`text`: quién llama) ·
 *  `text` (`text`: una o dos líneas grandes; `bg`, el color).
 *  Dos maneras: la pieza `phone_hand` de un sitio (con `insert`) y el campo del beat `"phone": {…}`, que vale en cualquier sitio y está vivo (`phoneBeat`): la mano sube, los mensajes
 *  llegan uno a uno (los tres puntos antes de los del otro, el pulgar tecleando antes de los suyos), la llamada vibra, la batería se muere a la vista y la linterna se enciende. */
import * as THREE from "three";
import { drawPortrait } from "./Avatar";
import { canvasTex, fill, oval, slab, stroke, type C2 } from "./WallArt";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
export type PhoneScreen = "flash" | "dead" | "chat" | "call" | "text";
export interface PhoneSay { screen?: PhoneScreen; text?: string; msgs?: string[]; bg?: string; at?: number[] }
const PI = Math.PI, W = 420, H = 840, INK = "#141a33";
const words = (c: C2, s: string, x: number, y: number, px: number, col: string, max: number, ink = "", align: CanvasTextAlign = "center") => {
  c.textAlign = align; c.textBaseline = "middle"; let f = px; c.font = `900 ${f}px Montserrat, Arial`; const w = c.measureText(s).width; if (w > max) { f = Math.floor((f * max) / w); c.font = `900 ${f}px Montserrat, Arial`; }
  if (ink) { c.lineJoin = "round"; c.lineWidth = f * 0.24; c.strokeStyle = ink; c.strokeText(s, x, y); } c.fillStyle = col; c.fillText(s, x, y);
};
/** Parte un texto en dos líneas parecidas. */
export function halves(s: string): string[] { const w = s.trim().split(/\s+/); if (w.length < 2 || s.length < 9) return [s]; let best = 1, d = 1e9; for (let i = 1; i < w.length; i++) { const q = Math.abs(w.slice(0, i).join(" ").length - w.slice(i).join(" ").length); if (q < d) { d = q; best = i; } } return [w.slice(0, best).join(" "), w.slice(best).join(" ")]; }

interface Bubble { x: number; y: number; w: number; h: number; mine: boolean; t: string[] }
export function bubbles(msgs?: string[]): Bubble[] { let y = 176; return (msgs?.length ? msgs : ["WHERE ARE YOU", ">5 MIN AWAY"]).slice(0, 3).map((m) => { const mine = m.startsWith(">"), t = halves(m.replace(/^>/, "").trim().toUpperCase()), h = 46 + t.length * 58, w = 300, q = { x: mine ? W - w - 22 : 22, y, w, h, mine, t }; y += h + 30; return q; }); }
function bubble(c: C2, q: Bubble) { slab(c, 0, 0, q.w, q.h, 28, q.mine ? "#3ccf6a" : "#ffffff", 9); q.t.forEach((s, i) => words(c, s, q.w / 2, 52 + i * 58, 48, q.mine ? "#ffffff" : INK, q.w - 40, q.mine ? "#17803a" : "")); }

export function screenTex(kind: PhoneScreen, o: { text?: string; msgs?: string[]; bg?: string; empty?: boolean; coon?: boolean }): THREE.Texture {
  const up = (s: string) => s.toUpperCase();
  return canvasTex(`movil-${o.coon ? "m" : ""}${kind}-${o.text ?? ""}-${o.empty ? "vacio" : (o.msgs ?? []).join("|")}-${o.bg ?? ""}`, W, H, (c) => {
    const bar = (col: string) => { words(c, "3:12", 58, 40, 30, col, 90); c.fillStyle = col; [0, 1, 2, 3].forEach((i) => c.fillRect(300 + i * 11, 50 - 6 * (i + 1), 7, 6 * (i + 1))); c.lineWidth = 4; c.strokeStyle = col; c.strokeRect(354, 28, 34, 20); c.fillRect(390, 34, 4, 8); c.fillRect(358, 32, 16, 12); };
    if (kind === "dead") { c.fillStyle = "#07080c"; c.fillRect(0, 0, W, H); c.strokeStyle = "#ff3b3b"; c.lineWidth = 16; c.lineJoin = "round"; c.strokeRect(110, 330, 180, 96); c.fillStyle = "#ff3b3b"; c.fillRect(298, 356, 18, 44); c.fillRect(126, 346, 26, 64); words(c, "0%", W / 2, 500, 84, "#ff3b3b", 300); return; }
    if (kind === "flash") { c.fillStyle = "#1d2a4a"; c.fillRect(0, 0, W, H); c.fillStyle = "#263762"; c.beginPath(); c.arc(W / 2, 300, 190, 0, 7); c.fill(); c.fillStyle = "#34497f"; c.beginPath(); c.arc(W / 2, 300, 138, 0, 7); c.fill(); bar("#ffffff");
      for (let i = 0; i < 9; i++) { const a = -PI + (i * PI) / 8; stroke(c, [[W / 2 + Math.cos(a) * 92, 262 + Math.sin(a) * 92], [W / 2 + Math.cos(a) * 128, 262 + Math.sin(a) * 128]], "#ffe27a", 14); }
      slab(c, W / 2 - 62, 262, 124, 46, 14, "#ffe27a", 10); c.beginPath(); c.moveTo(W / 2 - 46, 308); c.lineTo(W / 2 + 46, 308); c.lineTo(W / 2 + 32, 344); c.lineTo(W / 2 + 32, 420); c.lineTo(W / 2 - 32, 420); c.lineTo(W / 2 - 32, 344); c.closePath(); fill(c, "#f2f5ff", 10); slab(c, W / 2 - 10, 352, 20, 34, 8, "#ff6a4a", 6);   // la linterna, dibujada
      words(c, "FLASHLIGHT", W / 2, 530, 46, "#ffffff", 340); slab(c, W / 2 - 104, 584, 208, 92, 44, "#3ccf6a", 10); oval(c, W / 2 + 56, 630, 34, 34, "#ffffff", 8); words(c, "ON", W / 2 - 30, 632, 50, "#ffffff", 110, INK); return; }
    if (kind === "call") { c.fillStyle = "#2a3f74"; c.fillRect(0, 0, W, H); c.fillStyle = "#35508f"; c.beginPath(); c.arc(W / 2, 270, 170, 0, 7); c.fill(); bar("#ffffff"); drawPortrait(c, o.text ?? "MOM", W / 2, 268, 118, o.coon, 11);
      words(c, up(o.text ?? "MOM"), W / 2, 458, 86, "#ffffff", 350, INK); words(c, "CALLING…", W / 2, 540, 40, "#c9d6ff", 300);
      [[116, "#e23b30", 1], [304, "#3ccf6a", 0]].forEach(([x, col, off]) => { oval(c, x as number, 690, 62, 62, col as string, 11); c.save(); c.translate(x as number, 690); c.rotate(off ? 2.36 : 0.0); c.beginPath(); c.moveTo(-30, -20); c.quadraticCurveTo(-34, 24, 18, 32); c.lineTo(32, 16); c.lineTo(14, 4); c.lineTo(4, 12); c.quadraticCurveTo(-10, 4, -12, -8); c.lineTo(-2, -16); c.lineTo(-14, -34); c.closePath(); fill(c, "#ffffff", 0); c.restore(); }); return; }
    if (kind === "chat") { c.fillStyle = "#e9f1fb"; c.fillRect(0, 0, W, H); c.fillStyle = "#2f7fe0"; c.fillRect(0, 0, W, 144); bar("#ffffff"); drawPortrait(c, o.text ?? "MOM", 62, 96, 40, o.coon, 5); words(c, up(o.text ?? "MOM"), 116, 98, 42, "#ffffff", 270, "", "left");
      if (!o.empty) bubbles(o.msgs).forEach((q) => { c.save(); c.translate(q.x, q.y); bubble(c, q); c.restore(); }); return; }
    c.fillStyle = o.bg ?? "#ffc62e"; c.fillRect(0, 0, W, H); bar(INK); if (o.empty) return; const t = halves(up(o.text ?? "SOLD")), px = t.length > 1 ? 104 : 128; t.forEach((s, i) => words(c, s, W / 2, H * 0.47 + (i - (t.length - 1) / 2) * px * 1.12, px, "#ffffff", 360, INK));
  });
}

export function phoneInHand(k: O, g: O, o: PhoneSay & { hand: number; sleeve: number; coon?: boolean; live?: boolean }) {
  const kind = o.screen ?? "flash", T = (c: number, q: number) => new THREE.Color(c).multiplyScalar(q).getHex(), cap = (r: number, L: number, x: number, y: number, z: number, rz: number, c = o.hand, rx = 0) => { const m = k.mesh(new THREE.CapsuleGeometry(r, L, 8, 18), c, x, y, z, 0.02, g) as THREE.Mesh; m.rotation.set(rx, 0, rz); return m; };
  // la mano por detrás: palma y muñeca con su manga
  const palm = k.ball(0.2, o.hand, 0.03, -0.24, -0.12, g) as THREE.Mesh; palm.scale.set(1.12, 1.18, 0.62); cap(0.115, 0.2, 0.01, -0.5, -0.12, 0); const lathe = (pts: [number, number][], c: number) => { const m = k.mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 30), c, 0, 0, -0.12, 0, g) as THREE.Mesh; m.rotation.z = 0.03; return m; };
  lathe([[0.182, -0.67], [0.192, -0.655], [0.192, -0.565], [0.182, -0.55], [0.13, -0.545]], T(o.sleeve, 1.14)); lathe([[0.25, -1.4], [0.212, -1.0], [0.182, -0.72], [0.176, -0.65]], o.sleeve);
  // el móvil
  k.box(0.46, 0.9, 0.06, 0x2a3146, 0, 0.06, 0, 0.055, g); k.box(0.006, 0.12, 0.03, 0x8a92a4, 0.232, 0.26, 0, 0.003, g); k.box(0.425, 0.865, 0.012, 0x0d1019, 0, 0.06, 0.027, 0.045, g);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.39, 0.78), new THREE.MeshBasicMaterial({ map: screenTex(kind, { ...o, empty: o.live }), toneMapped: false })); scr.position.set(0, 0.06, 0.036); scr.userData.plane = scr.userData.noInk = true; g.add(scr); k.box(0.09, 0.014, 0.004, 0x3a4258, 0, 0.472, 0.035, 0.002, g);
  // cuatro dedos por el canto derecho y el pulgar por delante, a la izquierda
  [-0.235, -0.125, -0.015, 0.09].forEach((y, i) => { const m = cap(0.05 - 0.004 * (i === 0 ? 1 : 0), 0.075, 0.262 - 0.01 * Math.abs(i - 1.5), y, 0.03, PI / 2 + 0.1 - 0.05 * i); m.scale.z = 0.9; const n = k.ball(0.026, 0xffe3d2, 0.204 - 0.01 * Math.abs(i - 1.5), y + 0.004 * i, 0.071, g) as THREE.Mesh; n.scale.set(1, 0.85, 0.35); n.userData.noInk = true; if (new THREE.Color(o.hand).getHSL({ h: 0, s: 0, l: 0 }).l < 0.35) n.visible = false; });   // las uñas, solo en una mano clara
  const thumb = k.group(-0.25, -0.31, 0.045, g) as THREE.Group; thumb.add(cap(0.06, 0.2, -0.004, 0.11, 0, -0.1)); k.ball(0.092, o.hand, -0.232, -0.33, -0.03, g).scale.set(0.9, 1.15, 1);
  let L: THREE.Group | null = null; if (kind === "flash") {   // el foco, arriba: brillo redondo y rayos planos que laten
    const L0 = L = k.group(0.15, 0.53, 0.02, g) as THREE.Group, glow = (geo: THREE.BufferGeometry, op: number, c = 0xfff3c0) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.5), transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.userData.noInk = m.userData.air = true; L0.add(m); return m; };
    const lamp = k.ball(0.036, 0xffffff, 0, 0, 0.02, L0) as THREE.Mesh; lamp.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.3, 1.9), toneMapped: false }); [0.09, 0.16, 0.27].forEach((r, i) => { glow(new THREE.CircleGeometry(r, 40), [0.5, 0.26, 0.14][i]).position.z = 0.03 - i * 0.004; });
    const rays = new THREE.Group(); L0.add(rays); for (let i = 0; i < 12; i++) { const s = new THREE.Shape(), a = 0.018, r0 = 0.1, r1 = i % 2 ? 0.3 : 0.42; s.moveTo(-a, r0); s.lineTo(a, r0); s.lineTo(0, r1); s.closePath(); const m = glow(new THREE.ShapeGeometry(s), 0.55); m.rotation.z = (i / 12) * PI * 2; rays.add(m); } rays.position.z = 0.02;
    k.ups.push((t: number) => { rays.rotation.z = 0.12 * Math.sin(t * 1.7); rays.scale.setScalar(1 + 0.05 * Math.sin(t * 9)); });
  }
  return { scr, thumb, lamp: L };
}

/** Cuándo llega cada mensaje dentro del plano: el último, con un segundo para leerlo (igual que `engine/phone.py`, que es quien lo apunta y le pone el sonido). */
export const msgTimes = (n: number, shot: number): number[] => Array.from({ length: n }, (_, j) => 0.2 + j * Math.min(0.95, Math.max(0.25, (shot - 1.2) / Math.max(1, n - 1))));
const back = (u: number) => { const q = Math.min(1, Math.max(0, u)) - 1; return 1 + 2.4 * q * q * q + 1.4 * q * q; }, SX = 0.39 / W;

/** La mano con el móvil de un beat (`"phone": {…}`), viva. `focus` es a lo que mira la cámara del plano de detalle. */
export function phoneBeat(k: O, say: PhoneSay, look: { hand: number; sleeve: number; coon?: boolean }) {
  const kind = say.screen ?? "chat", g = k.group(0, 0, 0) as THREE.Group; g.userData.air = true; const h = k.group(0, 0, 0, g) as THREE.Group, P = phoneInHand(k, h, { ...say, screen: kind, ...look, live: true });
  const focus = k.group(0, 0.17, 0, g) as THREE.Group; focus.userData.dist = 2.6;   // el móvil entero, por debajo del titular
  const card = (tex: THREE.Texture, w: number, H1: number, z: number, px = 0, py = 0) => { const p = new THREE.Group(), geo = new THREE.PlaneGeometry(w, H1); geo.translate(-px * w, -py * H1, 0); const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false })); m.userData.plane = m.userData.noInk = true; m.renderOrder = 3; p.position.z = z; p.add(m); h.add(p); return p; };
  const pops: { p: THREE.Group; at: number; dots?: THREE.Group; mine?: boolean }[] = [];
  if (kind === "chat") bubbles(say.msgs).forEach((q, j, all) => {
    const at = (say.at ?? msgTimes(all.length, 2.2))[j] ?? 0.2, w = q.w + 12, hh = q.h + 12, tex = canvasTex(`movil-msg-${q.mine}-${q.t.join("|")}`, w, hh, (c) => { c.clearRect(0, 0, w, hh); c.translate(6, 6); bubble(c, q); });
    const p = card(tex, w * SX, hh * SX, 0.0375 + j * 0.0004, q.mine ? 0.5 : -0.5, 0.5); p.position.x = (q.mine ? q.x + q.w + 6 : q.x - 6) * SX - 0.195; p.position.y = 0.06 + 0.39 - (q.y - 6) * SX;
    const one: (typeof pops)[number] = { p, at, mine: q.mine }; if (!q.mine) { const d = card(canvasTex("movil-puntos", 140, 88, (c) => { c.clearRect(0, 0, 140, 88); slab(c, 6, 6, 128, 76, 28, "#ffffff", 8); [38, 70, 102].forEach((x) => oval(c, x, 44, 9, 9, "#8b95ab", 0)); }), 140 * SX, 88 * SX, 0.0373, -0.5, 0.5); d.position.x = (q.x - 6) * SX - 0.195; d.position.y = p.position.y; one.dots = d; } pops.push(one); });
  if (kind === "text") { const t = halves((say.text ?? "SOLD").toUpperCase()), px = t.length > 1 ? 104 : 128; pops.push({ p: card(canvasTex(`movil-grito-${t.join("|")}`, W, 330, (c) => { c.clearRect(0, 0, W, 330); t.forEach((s, i) => words(c, s, W / 2, 165 + (i - (t.length - 1) / 2) * px * 1.12, px, "#ffffff", 372, INK)); }), W * SX, 330 * SX, 0.038), at: 0.16 }); pops[0].p.position.y = 0.09; }
  // suena: arcos a los lados que van y vienen
  const arcs: THREE.Mesh[] = []; if (kind === "call") for (const sd of [-1, 1]) for (let i = 0; i < 2; i++) { const m = k.mesh(new THREE.TorusGeometry(0.14 + 0.1 * i, 0.017, 10, 26, 1.1), 0xffd23a, 0, 0, 0, 0, h) as THREE.Mesh; m.position.set(sd * (0.2 + 0.03 * i), 0.38, 0); m.rotation.z = (sd > 0 ? 0 : PI) - 0.55; arcs.push(m); }
  // sin batería: la pantalla de bloqueo se apaga de golpe y queda el icono parpadeando
  let last: THREE.Group | null = null; if (kind === "dead") last = card(canvasTex("movil-bloqueo", W, H, (c) => { c.fillStyle = "#35508f"; c.fillRect(0, 0, W, H); c.fillStyle = "#5273c4"; c.beginPath(); c.arc(W / 2, H * 0.78, 300, 0, 7); c.fill(); words(c, "3:12", W / 2, 230, 150, "#ffffff", 360, INK); words(c, "1%", W / 2, 350, 74, "#ff5a4a", 200, INK); }), 0.39, 0.78, 0.0385);
  if (last) last.position.y = 0.06;
  return { g, focus, update: (bt: number, t: number) => {
    const up = back(bt / 0.3), ring = kind === "call" && bt % 1.15 < 0.72 ? Math.sin(t * 58) : 0;
    h.position.set(0.014 * ring + 0.006 * Math.sin(t * 1.3), -0.42 * (1 - up) + 0.008 * Math.sin(t * 1.9), 0); h.rotation.set(-0.08, 0, 0.05 + 0.2 * (1 - up) + 0.05 * ring + 0.012 * Math.sin(t * 1.1));
    let tap = 0; for (const q of pops) { const u = (bt - q.at) / 0.2, s = u <= 0 ? 0 : back(u); q.p.visible = u > 0; q.p.scale.set(s, s, 1); if (q.dots) { const w = q.at - bt; q.dots.visible = w > 0 && w < 0.42 && q.at > 0.4; q.dots.scale.setScalar(1 + 0.06 * Math.sin(t * 16)); } if (q.mine) { const w = q.at - bt; if (w > -0.08 && w < 0.5) tap = Math.min(1, (0.5 - w) / 0.12) * (w < 0 ? 1 + w / 0.08 : 1); } }
    P.thumb.rotation.z = -0.8 * tap; P.thumb.position.z = 0.045 + tap * (0.02 + 0.016 * Math.sin(t * 34));
    arcs.forEach((m, i) => { const w = (t * 3.4 + (i % 2) * 0.5) % 1; m.visible = ring !== 0; m.scale.setScalar(0.9 + 0.25 * w); });
    if (last) { const u = (bt - 0.42) / 0.13; last.visible = u < 1; last.scale.set(1, u > 0 ? Math.max(0.02, 1 - u) : 1, 1); P.scr.visible = u < 1.6 || bt % 0.7 < 0.45; }
    if (P.lamp) { const u = (bt - 0.24) / 0.22; P.lamp.visible = u > 0; P.lamp.scale.setScalar(Math.max(0.01, back(u))); }
  } };
}
