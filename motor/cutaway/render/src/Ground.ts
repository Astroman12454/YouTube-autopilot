import * as THREE from "three";
import { has } from "./upgrades";
import { ROOM_M, WALL_M, drawnFloor, drawnWall, wallStyle } from "./RoomPaint";

/** Suelos con detalle (Luis, 20-12-2026: «escenarios mucho más detallados y realistas»): el suelo de los exteriores era un plano de un
 *  solo color. Ahora lleva una textura que se repite cada 12 m y solo aclara u oscurece el color del sitio (no lo cambia): hierba con
 *  rodales y briznas, losas de hormigón con juntas, grietas y manchas, arena con ondas, nieve con ventisqueros, tierra con piedrecitas.
 *  El tipo sale del color (`groundKind`). Una textura por tipo, compartida por todos los sitios. */
export type GroundKind = "grass" | "paved" | "sand" | "snow" | "dirt";
type GroundTex = GroundKind | "asphalt" | "lawn" | "meadow";
export const GROUND_TILE_M = 12, GROUND_K = 4;
export const groundKind = (c: number): GroundKind => {
  const r = ((c >> 16) & 255) / 255, g = ((c >> 8) & 255) / 255, b = (c & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx - mn;
  if (mn > 0.8 && b >= r - 0.02) return "snow";   // blanco frío: una terraza color crema (la villa con piscina) salía con pisadas en la nieve
  if (g >= r && g > b && sat > 0.12) return "grass";
  if (sat < 0.12) return "paved";
  if (r > g && g > b) return mx > 0.72 ? "sand" : "dirt";
  return "paved";
};
/** Verde de dibujo (25-12-2026): con la luz y el tono finales, los céspedes de verde puro (golf, fútbol, muelle) salían de neón. Se llevan hacia el verde amarillento de la granja, sin pasarse de vivos. */
export const softGreen = (c: number): number => { if (!has("cel_look")) return c; const k = new THREE.Color(c), q = { h: 0, s: 0, l: 0 }; k.getHSL(q, THREE.SRGBColorSpace); const d = q.h * 360; return d < 97 || d > 150 || q.s < 0.3 ? c : k.setHSL((97 + (d - 97) * 0.35) / 360, Math.min(q.s, 0.43), q.l, THREE.SRGBColorSpace).getHex(THREE.SRGBColorSpace); };
/** SUELO LIMPIO (`clean_frame`, 26-12-2026, Luis: «que se vean tan limpias… que parezca hecho por un estudio»). Las grietas, las manchas, la gravilla y las briznas a cientos hacían del suelo lo más
 *  sucio de la imagen, y ocupa el 40 %. Como en cualquier serie: color liso y cuatro trazos con intención (unas matas sueltas, unas ondas en la arena, las juntas de las losas). El asfalto, liso. */
type Mark = (pts: [number, number][], w: number, style: string) => void; type Dot = (x: number, y: number, rx: number, ry: number, rot: number, style: string) => void;
function tidyGround(kind: GroundTex, S: number, R: () => number, line: Mark, blob: Dot, rect: (x: number, y: number, w: number, h: number, style: string) => void, poly: (pts: [number, number][], style: string) => void = () => {}) {
  const arc = (x: number, y: number, w: number, h: number): [number, number][] => [0, 0.17, 0.33, 0.5, 0.67, 0.83, 1].map((u) => [x + w * u, y - h * 4 * u * (1 - u)]), at = (n: number, fn: (x: number, y: number, i: number) => void) => { for (let i = 0; i < n * n; i++) fn(((i % n) + 0.15 + 0.7 * R()) * S / n, (Math.floor(i / n) + 0.15 + 0.7 * R()) * S / n, i); };   // repartidos: ni montones ni calvas
  // CÉSPED SEGADO (31-12-2026): franjas de dos verdes en diagonal, para que se vayan hacia el fondo; y el campo, con manchas grandes de borde ondulado
  if (kind === "lawn") for (let i = 0; i < 8; i++) { const w = S / 8, x = i * w; poly([[x, 0], [x + w / 2, 0], [x + w / 2 + S / 2, S], [x + S / 2, S]], "rgba(8,70,8,.055)"); }
  if (kind === "meadow") at(3, (x, y, i) => { const n = 11, r = 34 + 26 * R(), q: [number, number][] = []; for (let j = 0; j < n * 6; j++) { const a = (j / (n * 6)) * Math.PI * 2, k = 1 + 0.12 * Math.abs(Math.sin((n * a) / 2)); q.push([x + Math.cos(a) * r * 1.7 * k, y + Math.sin(a) * r * k]); } poly(q, i % 2 ? "rgba(8,70,8,.05)" : "rgba(255,255,190,.13)"); });
  if (kind === "grass") at(6, (x, y) => { const k = 0.8 + 0.5 * R(); for (const [d, h, b] of [[-3.4, 5, -2.2], [0, 7.4, 0.3], [3.4, 5.2, 2.4]]) line([[x + d * k, y], [x + (d + b * 0.4) * k, y - h * 0.55 * k], [x + (d + b) * k, y - h * k]], 1.5, "rgba(10,60,10,.2)"); });
  else if (kind === "paved") { const q = S / 4; for (let i = 0; i < 4; i++) { rect(i * q - 1, 0, 2, S, "rgba(20,22,40,.17)"); rect(0, i * q - 1, S, 2, "rgba(20,22,40,.17)"); } }
  else if (kind === "sand") at(4, (x, y, i) => { const w = 46 + 34 * R(); line(arc(x, y, w, 3.2), 1.6, "rgba(110,70,10,.13)"); if (i % 2) line(arc(x + w * 0.3, y + 7, w * 0.55, 2.2), 1.3, "rgba(110,70,10,.1)"); });
  else if (kind === "snow") at(3, (x, y) => { const w = 60 + 50 * R(); line(arc(x, y, w, 6), 2.2, "rgba(90,120,190,.16)"); });
  else if (kind === "dirt") at(4, (x, y, i) => { if (i % 3) line(arc(x, y, 18 + 16 * R(), 1.6), 1.4, "rgba(40,20,0,.16)"); else { const r = 2.6 + 2 * R(); blob(x, y, r * 1.25, r * 0.8, 0, "rgba(40,20,0,.22)"); blob(x - r * 0.12, y - r * 0.2, r, r * 0.55, 0, "rgba(255,255,255,.3)"); } });
}
const cache = new Map<GroundTex, THREE.Texture>();
export function groundTexture(kind: GroundTex): THREE.Texture | null {
  if (cache.has(kind)) return cache.get(kind)!;
  // NÍTIDO (24-12-2026): 512 puntos para 12 m eran 43 por metro y el vídeo enseña 400: juntas y grietas salían borrosas y dentadas en primer término
  const S = 512, K = GROUND_K, cv = document.createElement("canvas"); cv.width = cv.height = S * K; const c = cv.getContext("2d")!;
  if (typeof c.ellipse !== "function") return null;   // lienzo mínimo de las pruebas en Node
  c.scale?.(K, K);
  let seed = { grass: 11, paved: 23, sand: 37, snow: 41, dirt: 53, asphalt: 61, lawn: 11, meadow: 17 }[kind];
  const R = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  // todo se pinta 9 veces desplazado para que la textura case en los bordes al repetirse
  const wrap = (fn: (ox: number, oy: number) => void) => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) fn(ox, oy); };
  const blob = (x: number, y: number, rx: number, ry: number, rot: number, style: string) => wrap((ox, oy) => { c.fillStyle = style; c.beginPath(); c.ellipse(x + ox, y + oy, rx, ry, rot, 0, Math.PI * 2); c.fill(); });
  const line = (pts: [number, number][], w: number, style: string) => wrap((ox, oy) => { c.strokeStyle = style; c.lineWidth = w; c.lineCap = "round"; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x + ox, y + oy) : c.moveTo(x + ox, y + oy))); c.stroke(); });
  c.fillStyle = "#e9e9e9"; c.fillRect(0, 0, S, S);   // gris claro: multiplica el color del sitio sin apagarlo (el material lo compensa)
  if (has("clean_frame")) tidyGround(kind, S, R, line, blob, (x, y, w, h, style) => { c.fillStyle = style; c.fillRect(x, y, w, h); }, (pts, style) => wrap((ox, oy) => { c.fillStyle = style; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x + ox, y + oy) : c.moveTo(x + ox, y + oy))); c.fill(); }));
  else if (kind === "grass") {
    for (let i = 0; i < 46; i++) blob(R() * S, R() * S, 30 + R() * 70, 18 + R() * 40, R() * 3, R() < 0.55 ? "rgba(0,0,0,.055)" : "rgba(255,255,255,.10)");   // rodales
    for (let i = 0; i < 900; i++) { const x = R() * S, y = R() * S, h = 3 + R() * 5; line([[x, y], [x + (R() - 0.5) * 3, y - h]], 1.2, R() < 0.6 ? "rgba(0,0,0,.13)" : "rgba(255,255,255,.16)"); }   // briznas
    for (let i = 0; i < 14; i++) blob(R() * S, R() * S, 5 + R() * 9, 3 + R() * 5, R() * 3, "rgba(60,40,10,.10)");   // calvas de tierra
  } else if (kind === "paved") {
    const N = 4, q = S / N;   // losas de 3 m
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { c.fillStyle = `rgba(${R() < 0.5 ? "0,0,0" : "255,255,255"},${(0.02 + R() * 0.05).toFixed(3)})`; c.fillRect(i * q, j * q, q, q); }
    c.fillStyle = "rgba(0,0,0,.20)"; for (let i = 0; i < N; i++) { c.fillRect(i * q - 1, 0, 2.5, S); c.fillRect(0, i * q - 1, S, 2.5); }   // juntas
    c.fillStyle = "rgba(255,255,255,.12)"; for (let i = 0; i < N; i++) { c.fillRect(i * q + 1.5, 0, 1.2, S); c.fillRect(0, i * q + 1.5, S, 1.2); }
    for (let i = 0; i < 7; i++) { let x = R() * S, y = R() * S; const pts: [number, number][] = [[x, y]]; for (let k = 0; k < 5; k++) { x += (R() - 0.5) * 46; y += 8 + R() * 26; pts.push([x, y]); } line(pts, 1.1, "rgba(0,0,0,.24)"); }   // grietas
    for (let i = 0; i < 26; i++) { const x = R() * S, y = R() * S, r = 4 + R() * 9, dk = R() < 0.6; for (let k = 0; k < 4; k++) blob(x + (R() - 0.5) * r * 1.6, y + (R() - 0.5) * r * 1.2, r * (0.4 + R() * 0.6), r * (0.3 + R() * 0.45), R() * 3, dk ? "rgba(0,0,0,.028)" : "rgba(255,255,255,.04)"); }   // manchas pequeñas e irregulares (los óvalos grandes parecían agujeros)
    for (let i = 0; i < 420; i++) blob(R() * S, R() * S, 0.35 + R() * 0.75, 0.3 + R() * 0.45, R() * 3, R() < 0.7 ? "rgba(0,0,0,.13)" : "rgba(255,255,255,.16)");   // gravilla
  } else if (kind === "sand") {
    for (let i = 0; i < 26; i++) { const y = (i / 26) * S + R() * 8, a = 4 + R() * 6, p = R() * 6; const pts: [number, number][] = []; for (let x = -20; x <= S + 20; x += 16) pts.push([x, y + Math.sin(x * 0.035 + p) * a]); const lo = R() < 0.5; line(pts, 0.8 + R() * 1.2, lo ? "rgba(90,60,10,.055)" : "rgba(255,255,255,.14)"); if (lo) line(pts.map(([x, q]) => [x, q + 1.3] as [number, number]), 1, "rgba(255,255,255,.12)"); }   // ondas del viento, finas y con su brillo
    for (let i = 0; i < 380; i++) blob(R() * S, R() * S, 0.4 + R() * 0.7, 0.3 + R() * 0.5, R() * 3, `rgba(60,30,0,${(0.08 + R() * 0.12).toFixed(2)})`);
    for (let i = 0; i < 10; i++) blob(R() * S, R() * S, 3 + R() * 4, 2 + R() * 3, R() * 3, "rgba(0,0,0,.14)");   // piedrecitas
  } else if (kind === "snow") {
    for (let i = 0; i < 30; i++) blob(R() * S, R() * S, 40 + R() * 80, 12 + R() * 26, (R() - 0.5) * 0.5, R() < 0.6 ? "rgba(90,120,180,.07)" : "rgba(255,255,255,.14)");   // ventisqueros
    for (let i = 0; i < 160; i++) { c.fillStyle = "rgba(255,255,255,.5)"; c.fillRect(R() * S, R() * S, 1.4, 1.4); }   // brillos
  } else {
    for (let i = 0; i < 40; i++) blob(R() * S, R() * S, 24 + R() * 60, 14 + R() * 34, R() * 3, R() < 0.6 ? "rgba(0,0,0,.06)" : "rgba(255,255,255,.08)");
    for (let i = 0; i < 60; i++) blob(R() * S, R() * S, 2 + R() * 5, 1.5 + R() * 3.5, R() * 3, R() < 0.5 ? "rgba(0,0,0,.16)" : "rgba(255,255,255,.14)");   // piedrecitas
    for (let i = 0; i < 9; i++) { const y = R() * S; line([[-10, y], [S * 0.5, y + (R() - 0.5) * 30], [S + 10, y]], 3, "rgba(0,0,0,.05)"); }   // rodadas
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; cache.set(kind, t); return t;
}
/** SUELO GRANDE EN CUADRÍCULA (26-12-2026). El suelo de los exteriores era UN cuadrado de 1.200 m: visto a ras, sus cuatro esquinas caen a cinco puntos del horizonte y el dibujo por software
 *  las redondea a 1/16 de punto; de ahí a los pies del protagonista ese redondeo son ±1 cm, y el asfalto va 8 mm por encima. Resultado, en el vídeo real de la línea recta: detrás de su cara el
 *  asfalto y la hierba se turnaban (11 cambios en un segundo). Con trozos de 15 m cerca de la cámara el error se queda en 1 mm. Misma imagen, mismo material, 400 triángulos.
 *  Y también DENTRO (26-12-2026, tarde): el suelo del supermercado del carrito salía torcido en UN fotograma (segundo 7,67: baldosas y sombra en diagonal). Era un trozo de 15 m con la cámara encima:
 *  lo que queda detrás de la cámara se recorta, y a veces ese recorte cae mal. Con trozos de 2 m junto a los personajes, el que tiene la cámara encima queda fuera de la pantalla. */
export function groundGrid(w: number, d: number): THREE.PlaneGeometry {
  if (Math.max(w, d) <= 3) return new THREE.PlaneGeometry(w, d);
  const cuts = (L: number) => { const h = L / 2, q = [2, 4, 6, 8, 10, 12, 15, 30, 45, 60, 120, 300].filter((v) => v < h - 0.5); return [-h, ...q.map((v) => -v).reverse(), 0, ...q, h]; };
  const X = cuts(w), Y = cuts(d).reverse(), g = new THREE.PlaneGeometry(w, d, X.length - 1, Y.length - 1), p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let j = 0, n = 0; j < Y.length; j++) for (let i = 0; i < X.length; i++, n++) { p.setXY(n, X[i], Y[j]); uv.setXY(n, X[i] / w + 0.5, Y[j] / d + 0.5); }
  return g;
}
/** Material del suelo: el color del sitio × la textura de su tipo (el 1,12 compensa el gris claro de base para no oscurecer el sitio). */
export function groundMaterial(base: THREE.MeshStandardMaterial, color: number, raw: number, w: number, d: number, as?: GroundTex) {
  const g0 = groundKind(raw), lum = ((raw >> 16) & 255) * 0.3 + ((raw >> 8) & 255) * 0.6 + (raw & 255) * 0.1, tex = groundTexture(as ?? (g0 === "paved" && lum < 150 && has("clean_frame") ? "asphalt" : g0)); if (!tex) return null;   // en pantalla limpia, lo gris oscuro es asfalto: liso, sin losas
  const m = base.clone(); m.color.set(color).multiplyScalar(1.12); const t = tex.clone(); t.needsUpdate = true; t.repeat.set(w / GROUND_TILE_M, d / GROUND_TILE_M); m.map = t; return m;
}

/** Interiores (20-12-2026): las salas del kit sin acabado propio tenían la pared del fondo y el suelo de un color liso. Suelo según su
 *  color (madera en tonos marrones, baldosa en claros, linóleo en grises, moqueta en colores) y pared con pintura con matices, zócalo
 *  y friso de madera. Igual que fuera, la textura solo aclara u oscurece el color del sitio. */
export type FloorKind = "wood" | "tile" | "lino" | "carpet";
export const floorKind = (c: number): FloorKind => {
  const r = ((c >> 16) & 255) / 255, g = ((c >> 8) & 255) / 255, b = (c & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx - mn;
  if (r >= g && g >= b && sat > 0.14 && mx < 0.9) return "wood";
  if (sat > 0.18) return "carpet";
  return mx > 0.78 ? "tile" : "lino";
};
const icache = new Map<string, THREE.Texture>();
function paint(key: string, W: number, H: number, draw: (c: CanvasRenderingContext2D, R: () => number) => void): THREE.Texture | null {
  if (icache.has(key)) return icache.get(key)!;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d")!;
  if (typeof c.ellipse !== "function") return null;
  let seed = [...key].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 9);
  const R = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  c.fillStyle = "#e9e9e9"; c.fillRect(0, 0, W, H); draw(c, R);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; icache.set(key, t); return t;
}
/** Textura de suelo de interior, una baldosa de 4 m que se repite. */
export function floorTexture(kind: FloorKind) {
  return paint(`floor-${kind}`, 512, 512, (c, R) => {
    const S = 512;
    if (kind === "wood") {   // tablas de 0,2 m con vetas y testas al tresbolillo
      const n = 20, q = S / n;
      for (let i = 0; i < n; i++) {
        // cada fila empieza en un punto distinto y da la vuelta entera: cortándose todas en el borde de la textura, a los pies de él salía una raya de lado a lado cada 4 m
        const x0 = R() * S, end = x0 + S; let x = x0; while (x < end - 1) { let L = 140 + R() * 220; if (end - x - L < 90) L = end - x; const tone = `rgba(${R() < 0.5 ? "0,0,0" : "255,255,255"},${(0.03 + R() * 0.07).toFixed(3)})`;
          for (const o of [0, -S]) { c.fillStyle = tone; c.fillRect(x + o, i * q, L, q); c.fillStyle = "rgba(0,0,0,.22)"; c.fillRect(x + o, i * q, 1.5, q); } x += L; }
        c.fillStyle = "rgba(0,0,0,.2)"; c.fillRect(0, i * q, S, 1.4);
        for (let k = 0; k < 3; k++) { c.strokeStyle = "rgba(60,30,0,.08)"; c.lineWidth = 1; c.beginPath(); const y = i * q + 4 + R() * (q - 8); c.moveTo(0, y); for (let x2 = 0; x2 <= S; x2 += 32) c.lineTo(x2, y + Math.sin(x2 * 0.02 + R()) * 2); c.stroke(); }
      }
    } else if (kind === "tile") {   // baldosas de 0,5 m con junta clara y algo de brillo
      const n = 8, q = S / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.fillStyle = `rgba(${R() < 0.5 ? "0,0,0" : "255,255,255"},${(0.02 + R() * 0.05).toFixed(3)})`; c.fillRect(i * q, j * q, q, q);
        c.fillStyle = "rgba(255,255,255,.10)"; c.fillRect(i * q + 6, j * q + 6, q * 0.45, 3); }
      c.fillStyle = "rgba(0,0,0,.16)"; for (let i = 0; i <= n; i++) { c.fillRect(i * q - 1.5, 0, 3, S); c.fillRect(0, i * q - 1.5, S, 3); }
    } else if (kind === "lino") {   // linóleo: losetas grandes con motas y marcas de uso
      const n = 4, q = S / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.fillStyle = `rgba(${(i + j) % 2 ? "0,0,0" : "255,255,255"},0.04)`; c.fillRect(i * q, j * q, q, q); }
      for (let i = 0; i < 1400; i++) { c.fillStyle = R() < 0.5 ? "rgba(0,0,0,.10)" : "rgba(255,255,255,.18)"; c.fillRect(R() * S, R() * S, 2, 2); }
      c.fillStyle = "rgba(0,0,0,.12)"; for (let i = 0; i <= n; i++) { c.fillRect(i * q - 1, 0, 2, S); c.fillRect(0, i * q - 1, S, 2); }
    } else {   // moqueta: fibra fina y un dibujo suave de rombos
      for (let i = 0; i < 5000; i++) { c.fillStyle = R() < 0.5 ? "rgba(0,0,0,.07)" : "rgba(255,255,255,.09)"; c.fillRect(R() * S, R() * S, 1.5, 1.5); }
      c.strokeStyle = "rgba(0,0,0,.06)"; c.lineWidth = 3; for (let i = -S; i < 2 * S; i += 64) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + S, S); c.stroke(); c.beginPath(); c.moveTo(i, S); c.lineTo(i + S, 0); c.stroke(); }
    }
  });
}
/** Pared: pintura con matices (sin rayas que distraigan) y, abajo, friso de madera de 1 m con su moldura y rodapié. La textura cubre la
 *  altura entera de la pared (`wallH` m) una sola vez; en horizontal se repite cada 4 m. */
export function wallTexture(wallH: number) {
  return paint(`wall-${wallH}`, 512, 1024, (c, R) => {
    const W = 512, H = 1024, py = H / wallH;   // píxeles por metro
    // pintura lisa (24-12-2026): los sesenta óvalos de «matices», de hasta dos metros, se leían como hojas o sombras gigantes en la pared
    const y0 = H - 1.0 * py;   // friso hasta 1 m
    c.fillStyle = "rgba(60,35,10,.30)"; c.fillRect(0, y0, W, H - y0);
    for (let x = 0; x < W; x += W / 8) { c.fillStyle = "rgba(0,0,0,.18)"; c.fillRect(x, y0, 2, H - y0); c.fillStyle = "rgba(255,255,255,.10)"; c.fillRect(x + 3, y0, 1.5, H - y0); }
    c.fillStyle = "rgba(0,0,0,.30)"; c.fillRect(0, y0 - 6, W, 4); c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(0, y0 - 10, W, 4);   // moldura
    c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(0, H - 0.12 * py, W, 0.12 * py);   // rodapié
  });
}
/** Con el acabado de serie, los dibujados (RoomPaint.ts). */
const roomFloor = (kind: FloorKind) => (has("cel_look") ? drawnFloor(kind) : floorTexture(kind));
/** Tarima en un suelo al aire libre (cubierta de un barco, muelle, paseo de madera): llevaba la textura de tierra. */
export function deckFloor(floor: THREE.Mesh, w: number, d: number) {
  const ft = roomFloor("wood"), base = floor.material as THREE.MeshStandardMaterial; if (!ft || !base.isMeshStandardMaterial) return;
  const m = base.clone(), t = ft.clone(); t.needsUpdate = true; t.repeat.set(w / 4, d / 4); m.map = t; floor.material = m;
}
/** Aplica el acabado de interior a la pared del fondo y al suelo (copias del material, para no tocar el color compartido). */
/** Solo la pared: las salas con su propio suelo de tablas o de cuadros se quedaban con la del fondo lisa del todo (25-12-2026). */
export function finishWall(back: THREE.Mesh, wallW: number, wallH: number, about: string) {
  const t = drawnWall(wallStyle(about, [...about].reduce((a, c) => a + c.charCodeAt(0), 0))); if (!t) return false; const m = (back.material as THREE.MeshStandardMaterial).clone(); m.color.multiplyScalar(1.1); const w = t.clone(); w.needsUpdate = true; w.repeat.set(wallW / ROOM_M, wallH / WALL_M); m.map = w; back.material = m; return true;
}
export function finishPlainRoom(back: THREE.Mesh, floor: THREE.Mesh, rawFloor: number, wallW: number, wallH: number, floorW: number, floorD: number, about = "") {
  const CL = has("cel_look"), ft = roomFloor(floorKind(rawFloor)), wt = CL ? drawnWall(wallStyle(about, [...about].reduce((a, c) => a + c.charCodeAt(0), 0))) : wallTexture(wallH); if (!ft || !wt) return false;
  const base = floor.material as THREE.MeshStandardMaterial, fm = base.clone(); if (!base.map) fm.color.multiplyScalar(1.12); const f2 = ft.clone(); f2.needsUpdate = true; f2.repeat.set(floorW / 4, floorD / 4); fm.map = f2; floor.material = fm;   // el color ya viene apagado (mute) del material del sitio
  const wm = (back.material as THREE.MeshStandardMaterial).clone(); wm.color.multiplyScalar(1.1); const w2 = wt.clone(); w2.needsUpdate = true; w2.repeat.set(wallW / 4, CL ? wallH / WALL_M : 1); wm.map = w2; back.material = wm;
  return true;
}
