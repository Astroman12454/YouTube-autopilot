/** SUELOS Y PAREDES DE INTERIOR, DIBUJADOS (25-12-2026, Luis: «cómo se ven los suelos… todo eso»). Eran texturas de foto pequeñas (motas de dos píxeles, juntas finas) estiradas cuatro veces:
 *  al lado de unos personajes con línea limpia, el suelo salía borroso y el friso de la pared, a 100 puntos por metro, como desenfocado. Ahora se dibujan como en el fondo de una serie:
 *  tablas anchas con su canto y su clavo, unas pocas vetas que se afinan en las puntas y algún nudo; baldosas con dos brillos en diagonal; moqueta con rayitas sueltas; y la pared, según
 *  el sitio: papel de rayas o de rombos en una casa, ladrillos sueltos en un bar o un garaje, franja pintada en una clínica o un colegio. Todo aclara u oscurece el color del sitio, sin tapar
 *  su paleta, y a 512 puntos por metro: lo que mide el personaje en pantalla. */
import * as THREE from "three";
import { has } from "./upgrades";

export const ROOM_M = 4, WALL_M = 5;   // metros que cubre cada textura (la pared, hasta esa altura; por encima, lisa)
export type DrawnFloor = "wood" | "tile" | "lino" | "carpet";
export type WallStyle = "plain" | "stripes" | "diamonds" | "bricks" | "band";
type C = CanvasRenderingContext2D;
const S = 2048, made = new Map<string, THREE.Texture | null>();
function sheet(key: string, w: number, h: number, draw: (c: C, R: () => number) => void): THREE.Texture | null {
  if (made.has(key)) return made.get(key)!; const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const c = cv.getContext("2d")!; if (typeof c.ellipse !== "function") return null;
  let seed = [...key].reduce((a, q) => (a * 31 + q.charCodeAt(0)) >>> 0, 7); const R = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  c.fillStyle = "#e9e9e9"; c.fillRect(0, 0, w, h); c.lineCap = "round"; draw(c, R);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; made.set(key, t); return t;
}
/** Veta: un trazo que nace fino, engorda en medio y vuelve a afinarse, como hecho con pincel. */
function grain(c: C, x0: number, x1: number, y: number, bend: number, w: number) {
  const xm = (x0 + x1) / 2; c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo(xm, y + bend - w, x1, y); c.quadraticCurveTo(xm, y + bend + w, x0, y); c.fill();
}
function wood(c: C, R: () => number) {
  const n = 12, q = S / n;
  for (let i = 0; i < n; i++) { const y = i * q, x0 = R() * S; let x = x0; const end = x0 + S;
    while (x < end - 1) { let L = 560 + R() * 620; if (end - x - L < 380) L = end - x; const dark = R() < 0.55, tone = `rgba(${dark ? "50,22,0" : "255,246,226"},${(0.03 + R() * (dark ? 0.1 : 0.12)).toFixed(3)})`, knot = R() < 0.3 ? 0.25 + 0.5 * R() : 0, ky = y + q * (0.38 + 0.24 * R()), veins = [...Array(2 + Math.floor(R() * 2))].map((_, k) => [R(), R(), R(), k]);
      for (const o of [0, -S]) { const X = x + o; if (X > S || X + L < 0) continue; c.fillStyle = tone; c.fillRect(X, y, L, q);
        c.fillStyle = "rgba(58,26,4,.15)"; veins.forEach(([a, b, d, k]) => { const vy = y + q * (0.24 + 0.25 * k + 0.1 * a), u0 = X + L * (0.06 + 0.4 * b), u1 = u0 + L * (0.22 + 0.3 * d); grain(c, u0, Math.min(X + L - 26, u1), vy, (a - 0.5) * 16, 3 + 2.5 * d); });
        if (knot) { const kx = X + L * knot; c.fillStyle = "rgba(58,26,4,.26)"; c.beginPath(); c.ellipse(kx, ky, 17, 10, 0, 0, 7); c.fill(); c.strokeStyle = "rgba(58,26,4,.15)"; c.lineWidth = 4.5; c.beginPath(); c.ellipse(kx, ky, 34, 20, 0, 0.5, 5.6); c.stroke(); }
        c.fillStyle = "rgba(46,18,2,.42)"; c.fillRect(X - 3, y, 6, q); c.fillStyle = "rgba(255,244,222,.16)"; c.fillRect(X + 3, y, 4, q);
        c.fillStyle = "rgba(46,18,2,.34)"; for (const s of [24, -24]) for (const v of [0.24, 0.76]) { c.beginPath(); c.arc(X + s, y + q * v, 4.6, 0, 7); c.fill(); } }
      x += L; }
    c.fillStyle = "rgba(46,18,2,.46)"; c.fillRect(0, y - 3.5, S, 7); if (!i) c.fillRect(0, S - 3.5, S, 3.5); c.fillStyle = "rgba(255,244,222,.2)"; c.fillRect(0, y + 3.5, S, 4); }
}
function tile(c: C, R: () => number) {
  const n = 8, q = S / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = i * q, y = j * q, d = R(); c.fillStyle = d < 0.5 ? `rgba(30,44,70,${(0.015 + 0.05 * R()).toFixed(3)})` : `rgba(255,255,255,${(0.05 + 0.2 * R()).toFixed(3)})`; c.fillRect(x, y, q, q);
    c.fillStyle = "rgba(255,255,255,.42)"; c.fillRect(x + 12, y + 12, q - 24, 5); c.fillRect(x + 12, y + 12, 5, q - 24); c.fillStyle = "rgba(30,44,70,.07)"; c.fillRect(x + 12, y + q - 17, q - 24, 5); c.fillRect(x + q - 17, y + 12, 5, q - 24);
    if (R() < 0.24) { c.fillStyle = "rgba(255,255,255,.5)"; const u = x + q * 0.3 + q * 0.2 * R(), v = y + q * 0.68; for (const [o, w] of [[0, 15], [30, 6]]) { c.beginPath(); c.moveTo(u + o, v); c.lineTo(u + o + w, v); c.lineTo(u + o + w + 74, v - 92); c.lineTo(u + o + 74, v - 92); c.fill(); } }
    if (R() < 0.05) { c.strokeStyle = "rgba(30,44,70,.24)"; c.lineWidth = 3.5; c.beginPath(); c.moveTo(x + 8, y + q * 0.3); c.lineTo(x + q * 0.24, y + q * 0.42); c.lineTo(x + q * 0.34, y + q * 0.36); c.lineTo(x + q * 0.52, y + q * 0.55); c.stroke(); } }
  c.fillStyle = "rgba(34,46,72,.26)"; for (let i = 0; i <= n; i++) { c.fillRect(i * q - 4, 0, 8, S); c.fillRect(0, i * q - 4, S, 8); }
}
function lino(c: C, R: () => number) {
  const n = 4, q = S / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = i * q, y = j * q; c.fillStyle = (i + j) % 2 ? "rgba(20,26,48,.055)" : "rgba(255,255,255,.12)"; c.fillRect(x, y, q, q);
    if (R() < 0.35) { c.fillStyle = "rgba(255,255,255,.26)"; const u = x + q * (0.2 + 0.4 * R()), v = y + q * 0.72; for (const [o, w] of [[0, 22], [44, 8]]) { c.beginPath(); c.moveTo(u + o, v); c.lineTo(u + o + w, v); c.lineTo(u + o + w + 120, v - 150); c.lineTo(u + o + 120, v - 150); c.fill(); } } }
  c.strokeStyle = "rgba(20,26,48,.13)"; c.lineWidth = 6; for (let i = 0; i < 9; i++) { const x = 120 + R() * (S - 240), y = 120 + R() * (S - 240), a = R() * 6; c.beginPath(); c.arc(x, y, 30 + 34 * R(), a, a + 0.9); c.stroke(); }   // roces de suelas
  c.fillStyle = "rgba(20,26,48,.2)"; for (let i = 0; i <= n; i++) { c.fillRect(i * q - 3, 0, 6, S); c.fillRect(0, i * q - 3, S, 6); } c.fillStyle = "rgba(255,255,255,.26)"; for (let i = 0; i < n; i++) { c.fillRect(i * q + 3, 0, 4, S); c.fillRect(0, i * q + 3, S, 4); }
}
function carpet(c: C, R: () => number) {
  c.lineWidth = 5; for (let i = 0; i < 420; i++) { const x = R() * S, y = R() * S, w = 9 + 9 * R(), up = R() < 0.4; c.strokeStyle = up ? "rgba(255,255,255,.17)" : "rgba(10,6,30,.13)"; for (const ox of [0, x > S - 30 ? -S : x < 30 ? S : 0]) { c.beginPath(); c.moveTo(x + ox - w, y - 3); c.quadraticCurveTo(x + ox, y + 8, x + ox + w, y - 3); c.stroke(); if (!ox) continue; } }
}
const FLOORS: Record<DrawnFloor, (c: C, R: () => number) => void> = { wood, tile, lino, carpet };
/** Los mismos, EN LIMPIO (`clean_frame`, 26-12-2026): tablas lisas con su junta y alguna veta suelta; baldosas con la línea de la junta y nada más; linóleo a cuadros suaves; moqueta lisa. */
const TIDY: typeof FLOORS = {
  wood: (c, R) => { const n = 10, q = S / n; for (let i = 0; i < n; i++) { const y = i * q, x0 = R() * S, end = x0 + S; let x = x0; while (x < end - 1) { let L = 760 + R() * 520; if (end - x - L < 420) L = end - x; const d = R(), a = R(), b = R(); for (const o of [0, -S]) { const X = x + o; if (X > S || X + L < 0) continue; c.fillStyle = d < 0.5 ? `rgba(50,22,0,${(0.02 + 0.07 * d).toFixed(3)})` : `rgba(255,246,226,${(0.02 + 0.08 * (d - 0.5)).toFixed(3)})`; c.fillRect(X, y, L, q);
      if (d > 0.35 && d < 0.8) { c.fillStyle = "rgba(58,26,4,.13)"; const u = X + L * (0.12 + 0.3 * a); grain(c, u, u + L * (0.25 + 0.2 * b), y + q * (0.34 + 0.3 * b), (a - 0.5) * 12, 4); } c.fillStyle = "rgba(46,18,2,.3)"; c.fillRect(X - 3, y, 6, q); } x += L; } }
    c.fillStyle = "rgba(46,18,2,.3)"; for (let i = 0; i <= n; i++) c.fillRect(0, i * q - 3, S, 6); },
  tile: (c) => { const n = 6, q = S / n; c.fillStyle = "rgba(34,46,72,.2)"; for (let i = 0; i <= n; i++) { c.fillRect(i * q - 3.5, 0, 7, S); c.fillRect(0, i * q - 3.5, S, 7); } },
  lino: (c) => { const n = 4, q = S / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.fillStyle = (i + j) % 2 ? "rgba(20,26,48,.05)" : "rgba(255,255,255,.1)"; c.fillRect(i * q, j * q, q, q); } },
  carpet: (c, R) => { c.lineWidth = 6; c.strokeStyle = "rgba(10,6,30,.1)"; for (let i = 0; i < 36; i++) { const x = ((i % 6) + 0.2 + 0.6 * R()) * S / 6, y = (Math.floor(i / 6) + 0.2 + 0.6 * R()) * S / 6; c.beginPath(); c.moveTo(x - 17, y - 5); c.quadraticCurveTo(x, y + 11, x + 17, y - 5); c.stroke(); } },
};
export const drawnFloor = (kind: DrawnFloor) => (has("clean_frame") ? sheet(`suelo-limpio-${kind}`, S, S, TIDY[kind]) : sheet(`suelo-${kind}`, S, S, FLOORS[kind]));

const CLINIC = /hospital|clinic|dentist|\bdoctor|\blab(oratory)?\b|school|classroom|\bdmv\b|waiting ?room|police|jail|prison|courthouse|locker|pharmacy|\bvet\b|airport|terminal|laundr/i, ROUGH = /\bbar\b|\bpub\b|tavern|garage|basement|\bgym\b|warehouse|\bloft\b|brewery|pizz|barber|tattoo|workshop|backstage|cellar|dive\b|boxing/i, HOME = /living ?room|bedroom|\bden\b|nursery|dining ?room|kitchen|hotel|\bhome\b|\bhouse\b|grandma|apartment|lounge|hallway|entry|mom'?s|parents|family|motel|cottage|cabin/i;
/** Qué pared le toca a cada sitio por lo que es. El mismo sitio, siempre la misma. */
export function wallStyle(about: string, seed: number): WallStyle {
  if (CLINIC.test(about)) return "band"; if (ROUGH.test(about)) return "bricks"; if (HOME.test(about)) return (["stripes", "diamonds", "plain"] as const)[Math.abs(seed) % 3]; return "plain";
}
export const drawnWall = (style: WallStyle) => { const t = sheet(`pared-${style}`, S, S, (c, R) => {
  const py = S / WALL_M, px = S / ROOM_M, Y = (m: number) => S - m * py, INK = "30,18,20";
  if (style === "stripes") { for (let i = 0; i < 16; i += 2) { c.fillStyle = "rgba(255,255,255,.1)"; c.fillRect(i * S / 16, 0, S / 16, Y(1)); c.fillStyle = `rgba(${INK},.05)`; c.fillRect(i * S / 16 - 3, 0, 5, Y(1)); c.fillRect((i + 1) * S / 16 - 2, 0, 5, Y(1)); } }
  else if (style === "diamonds") { for (let i = 0; i < 8; i++) for (let j = 0; j * 0.42 < WALL_M - 1.5; j++) { const x = (i + (j % 2) / 2 + 0.25) * S / 8, y = Y(1.32 + j * 0.42), r = 24; c.fillStyle = j % 2 ? "rgba(255,255,255,.15)" : `rgba(${INK},.07)`; for (const ox of [0, -S]) { c.beginPath(); c.moveTo(x + ox, y - r * 1.5); c.lineTo(x + ox + r, y); c.lineTo(x + ox, y + r * 1.5); c.lineTo(x + ox - r, y); c.fill(); } } }
  else if (style === "bricks") {   // unos cuantos ladrillos sueltos: el resto, liso, como en cualquier fondo de serie
    const bw = 0.42 * px, bh = 0.17 * py; for (let k = 0; k < 7; k++) { const cx = (k * 0.29 + 0.1 + 0.08 * R()) % 1 * S, cy = Y(0.75 + ((k * 0.61) % 1) * 3.4); [[0, 0], [1, 0], [0.5, 1], [1.5, 1], [0, 2]].forEach(([u, v], j) => { if (R() < 0.24) return; for (const ox of [0, -S]) { const x = cx + u * bw + ox, y = cy + v * bh; c.fillStyle = j % 2 ? `rgba(${INK},.09)` : "rgba(255,255,255,.1)"; c.beginPath(); c.roundRect?.(x + 5, y + 5, bw - 10, bh - 10, 7); c.fill(); c.strokeStyle = `rgba(${INK},.3)`; c.lineWidth = 5; c.stroke(); } }); } }
  const line = (m: number, h: number, a: number, white = false) => { c.fillStyle = white ? `rgba(255,255,255,${a})` : `rgba(${INK},${a})`; c.fillRect(0, Y(m), S, h * py); };
  if (style === "band") { line(1.18, 1.18, 0.13); line(1.24, 0.06, 0.3, true); line(1.18, 0.012, 0.3); line(1.36, 0.035, 0.16); }   // franja pintada y raya
  else if (style !== "bricks") {   // friso de madera: tablas con su canto, listón arriba
    line(1.0, 1.0, 0.24); const n = 16; for (let i = 0; i < n; i++) { c.fillStyle = `rgba(${INK},.24)`; c.fillRect(i * S / n - 2.5, Y(1), 5, py); c.fillStyle = "rgba(255,255,255,.13)"; c.fillRect(i * S / n + 2.5, Y(1), 4, py); }
    line(1.055, 0.055, 0.38, true); line(1.0, 0.03, 0.26); line(1.062, 0.009, 0.32); }
  line(0.15, 0.15, 0.3); line(0.165, 0.016, 0.34, true); line(0.15, 0.01, 0.36);   // rodapié con su filo
}); if (t) t.wrapT = THREE.ClampToEdgeWrapping; return t; };
