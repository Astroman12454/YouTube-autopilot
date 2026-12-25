import * as THREE from "three";
import { softMaterial } from "./Cel";
import { has } from "./upgrades";

/** Nubes de serie de dibujos (24-12-2026): cúmulos planos de base recta, blancos, con una media luna de sombra azulada por debajo y sin línea. Las de antes
 *  eran un mismo bulto gris con la panza celeste, como una ballena. Tres siluetas, catorce nubes, tres llamadas de dibujo. */
function toonCloud(seed: number, white: THREE.Color, shade: THREE.Color) {
  const R = (i: number, k = 0) => { const v = Math.sin(seed * 91.7 + i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }, pos: number[] = [], col: number[] = [], idx: number[] = [];
  const discs = [...Array(6)].map((_, i) => { const u = (i / 5) * 2 - 1; return [u * 0.88 + 0.06 * (R(i) - 0.5), 0.05 * (1 - u * u), 0.15 + 0.14 * (1 - u * u) + 0.05 * R(i, 1)]; });   // la hilera de abajo, más gorda en medio
  for (let i = 0; i < 4; i++) discs.push([-0.44 + 0.29 * i + 0.12 * (R(i, 2) - 0.5), 0.17 + 0.17 * R(i, 3) * (i === 1 || i === 2 ? 1.3 : 0.6), 0.2 + 0.11 * R(i, 4)]);   // los copetes
  const put = (k: number, dy: number, floor: number, z: number, c: THREE.Color) => discs.forEach(([x, y, r]) => { const n = 26, at = pos.length / 3; for (let j = 0; j <= n; j++) { const a = (j / n) * Math.PI * 2, q = j === n ? 0 : 1; pos.push(x + q * r * k * Math.cos(a), Math.max(floor, y + dy + q * r * k * Math.sin(a)), z); col.push(c.r, c.g, c.b); if (j < n) idx.push(at + n, at + j, at + ((j + 1) % n)); } });
  put(1, 0, -0.13, 0, shade); put(0.87, 0.045, -0.055, 0.05, white);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}
function toonClouds(sky: THREE.Color, zenith: THREE.Color) {
  const root = new THREE.Group(); root.userData.decor = true; root.userData.air = true; const white = new THREE.Color(0xffffff).lerp(sky, 0.06), shade = new THREE.Color(0xffffff).lerp(sky.clone().lerp(zenith, 0.45), 0.58), m = softMaterial(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));
  [3, 11, 24].forEach((seed, k) => { const mine = [...Array(14)].map((_, i) => i).filter((i) => i % 3 === k), im = new THREE.InstancedMesh(toonCloud(seed, white, shade), m, mine.length); im.userData.decor = true; im.userData.air = true;
    mine.forEach((i, j) => { const a = ((i + 0.46) * 2 * Math.PI) / 14, r = i % 2 ? 146 : 168, s = 13 + ((i * 3) % 8) * 1.2, M = new THREE.Matrix4().makeRotationY(-a); M.scale(new THREE.Vector3(i % 4 === 1 ? -s : s, s * 0.78, 8)); M.setPosition(Math.sin(a) * r, 23 + ((i * 7) % 14), -Math.cos(a) * r); im.setMatrixAt(j, M); }); root.add(im); });
  return root;
}
/** Nubes del kit a 146–168 metros. Cada nube es una superficie cerrada y el
 * anillo entero se dibuja en una sola llamada. El color queda en los vértices. */
export function cloudRing(top: string, bottom: string) {
  const zenith = new THREE.Color(top), sky = new THREE.Color(bottom);
  // Mantener las paletas nocturnas y de madrugada sin nubes blancas.
  if (zenith.r + zenith.g + zenith.b < 0.26 || sky.r + sky.g + sky.b < 0.5) return;
  if (has("cel_look")) return toonClouds(sky, zenith);
  const g = new THREE.SphereGeometry(1, 36, 16);
  const position = g.getAttribute("position");
  const colors = new THREE.Float32BufferAttribute(new Float32Array(position.count * 3), 3);
  const shade = sky.clone().lerp(zenith, 0.36);
  const highlight = new THREE.Color(0xfffcf4).lerp(sky, 0.12);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i);
    const crest = 0.72 + 0.24 * Math.cos(9*x+0.7) + 0.12 * Math.cos(4*x-0.6);
    position.setY(i, y > 0 ? y * crest : y * 0.32);
    const color = shade.clone().lerp(highlight, THREE.MathUtils.smoothstep(y + 0.2 * x, -0.8, 0.6));
    colors.setXYZ(i, color.r, color.g, color.b);
  }
  g.setAttribute("color", colors);
  const clouds = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({vertexColors:true, fog:false}), 14);
  clouds.userData.decor = true;
  clouds.userData.air = true;
  for (let i = 0; i < clouds.count; i++) {
    const a = (i + 0.46) * 2 * Math.PI / clouds.count;
    const r = i % 2 ? 146 : 168;
    const m = new THREE.Matrix4().makeRotationY(-a);
    m.scale(new THREE.Vector3(14 + (i*3 % 8), 5 + i%4, 8));
    m.setPosition(Math.sin(a)*r, 23 + (i*7 % 14), -Math.cos(a)*r);
    clouds.setMatrixAt(i, m);
  }
  return clouds;
}

/** Fondo lejano (Luis, 20-12-2026: «escenarios, fondos, cielo… mucho más detallados y realistas»): detrás de cada exterior, tres capas
 *  de lejanía a 150–220 m que se van aclarando hacia el color del horizonte (perspectiva aérea): colinas con línea de árboles, mesetas
 *  de desierto o un perfil de ciudad con azoteas. A escala real (colinas de 6–18 m, edificios de 4–9 plantas), en 360° y una llamada
 *  de dibujo por capa. `kind` sale del nombre y la descripción del sitio (`farKind`). */
export type FarKind = "hills" | "city" | "desert" | "sea" | "none";
export const farKind = (text: string): FarKind => {
  const t = text.toLowerCase();
  if (/\b(space|moon|planet|heaven|cloud|underwater|pixel|arcade|void|volcano|lair\b|launch|laundry|openocean|open ocean)/.test(t)) return "none";
  if (/\b(lake|campsite|fishing dock|pond)/.test(t)) return "hills";
  if (/\b(beach|cruise|boardwalk|seaside|harbor)/.test(t)) return "sea";   // veleros e islotes en el horizonte (24-12-2026)
  if (/\b(sea|ocean|boats?|ship|island|pier)\b/.test(t)) return "none";
  if (/\b(floor \d|ring in)/.test(t)) return "none";   // muy por encima de la ciudad, o sitio de fantasía
  if (/\b(desert|rodeo|canyon|western|mesa|route|cactus|ranch|texas)/.test(t)) return "desert";
  if (/(suburb|neighbou?rhood|\blawn|driveway|residential|village|\bcabin|north pole|\bfarm|\bbarn|\bwoods|forest|backyard|front yard|small town|\btown\b)/.test(t) && !/\b(downtown|skyline|times square)/.test(t)) return "hills";   // barrio o campo: lomas con casitas, no rascacielos
  if (/\b(city|street|downtown|times|vegas|hollywood|mall|parking|rooftop|gas|station|stadium|arena|nascar|airport|highway|drive|plaza|avenue|subway|skyline|store|market|diner|motel|hospital|office|bank|court)/.test(t)) return "city";
  return /\bsky\b/.test(t) ? "none" : "hills";
};
const rnd = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
export function farBackdrop(kind: FarKind, ground: THREE.ColorRepresentation, horizon: THREE.ColorRepresentation, seed = 1) {
  if (kind === "none") return null;
  const hz = new THREE.Color(horizon), land = new THREE.Color(ground), root = new THREE.Group(), R = rnd(seed * 7919 + 17), dark = hz.r + hz.g + hz.b < 0.5;
  root.userData.decor = true; root.userData.air = true; root.userData.paisaje = true; root.userData.noche = dark;   // Atmos le da la luz de la hora: de noche, silueta azul con las ventanas encendidas
  if (dark) { hz.set(0xc4d8f0); if (land.r + land.g + land.b < 0.3) land.lerp(new THREE.Color(0x7cc95a), 0.5); }   // sitio siempre de noche: se pinta de día y se tiñe
  const snow = land.r > 0.72 && land.b >= land.r - 0.03;
  const layer = () => new Land(hz, R);
  const add = (L: Land, r: number) => { const g = L.geo(); root.add(L.mesh(g, r), L.depth(g)); if (L.lit.I.length) root.add(L.lit.mesh(L.lit.geo(), r - 1, true)); };
  if (kind === "sea") { const L = layer(); seaDetail(L); add(L, 196); landTint(root, dark ? "night" : "day"); return root; }
  [[150, 0.3, 1.0], [185, 0.56, 1.25], [220, 0.76, 1.6]].forEach(([r, air, tall], li) => {
    const L = layer();
    if (kind === "city") cityLayer(L, r, air, tall, li); else if (kind === "desert") mesaLayer(L, r, air, li); else hillLayer(L, kind, r, air, tall, li, snow, land);
    add(L, r);
  });
  landTint(root, dark ? "night" : "day");
  return root;
}
/** Luz del paisaje según la hora y el tiempo: multiplica lo pintado; de noche se encienden las ventanas (malla aparte, solo visible entonces). */
export const LAND_TINT = { day: 0xffffff, night: 0x3a4c86, sunset: 0xdba6b6, rain: 0x9ea9b6, storm: 0x5e6878, snow: 0xdce6f2 };
export function landTint(root: THREE.Object3D, mode: keyof typeof LAND_TINT) {
  root.children.forEach((o) => { const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial; if (o.userData.fondo) return; if (o.userData.luces) o.visible = mode === "night" || mode === "storm"; else m.color.setHex(LAND_TINT[mode]); });
}
/** PAISAJE PINTADO (24-12-2026, vídeo real de Alaska: «YOU LAND» eran tres manchas pálidas y nieve). Las capas de lejanía llevan lo que
 *  habría de verdad: lomas con su línea de tinta, arboledas y casitas, abetos nevados con las ventanas encendidas, mesetas con sus vetas y
 *  cactus, edificios de colores con ventanas, depósitos y antenas, veleros e islotes en el mar. Colores apagados por la distancia para no
 *  estorbar al titular. Cada capa es UNA malla de triángulos pintados: una llamada de dibujo. */
type V2 = [number, number];
class Land {
  P: number[] = []; C: number[] = []; I: number[] = []; n = 0; lit: Land;
  constructor(public hz: THREE.Color, public R: () => number, own = true) { this.lit = own ? new Land(hz, R, false) : this; }
  /** Ventana que de noche se enciende: va también en la malla de luces, un pelo por delante. */
  window(a: number, r: number, x0: number, y0: number, x1: number, y1: number, c: THREE.Color, on: boolean) { this.quad(a, r, x0, y0, x1, y1, c); if (on) { this.lit.n = this.n; this.lit.quad(a, r - 0.002, x0, y0, x1, y1, GLOW[this.lit.I.length / 6 % 3 | 0]); } }
  col(c: number | THREE.Color, air: number) { return new THREE.Color(c as number).lerp(this.hz, air); }
  /** Polígono convexo a la distancia `r` y el ángulo `a` (x, y en metros). Cada uno queda 4 mm por delante del anterior: se tapan por orden. */
  poly(a: number, r: number, pts: V2[], c: THREE.Color | THREE.Color[]) {
    const n = this.P.length / 3, rr = r - 0.004 * this.n++;
    pts.forEach(([x, y], i) => { const q = a + x / r, k = Array.isArray(c) ? c[i] : c; this.P.push(Math.sin(q) * rr, y, -Math.cos(q) * rr); this.C.push(k.r, k.g, k.b); });
    for (let i = 1; i + 1 < pts.length; i++) this.I.push(n, n + i, n + i + 1);
  }
  /** Franja entre dos perfiles (la silueta de una loma y su base, o su línea de tinta). */
  strip(a: number, r: number, xs: number[], lo: number[], hi: number[], cl: (i: number) => THREE.Color, ch: (i: number) => THREE.Color) {
    const n = this.P.length / 3, rr = r - 0.004 * this.n++;
    xs.forEach((x, i) => { const q = a + x / r, A = cl(i), B = ch(i); this.P.push(Math.sin(q) * rr, lo[i], -Math.cos(q) * rr, Math.sin(q) * rr, hi[i], -Math.cos(q) * rr); this.C.push(A.r, A.g, A.b, B.r, B.g, B.b); });
    for (let i = 0; i + 1 < xs.length; i++) { const k = n + 2 * i; this.I.push(k, k + 2, k + 3, k, k + 3, k + 1); }
  }
  quad(a: number, r: number, x0: number, y0: number, x1: number, y1: number, c: THREE.Color) { this.poly(a, r, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], c); }
  disc(a: number, r: number, x: number, y: number, rad: number, c: THREE.Color, sy = 1) { this.poly(a, r, Array.from({ length: 18 }, (_, i) => [x + Math.cos((i / 18) * 6.283) * rad, y + Math.sin((i / 18) * 6.283) * rad * sy] as V2), c); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(this.C, 3)); g.setIndex(this.I); return g; }
  /** PINTADO POR ORDEN (25-12-2026): a 150 m la profundidad no distingue 4 mm, y dentro de la copa de cada árbol lejano (y en casas y ventanas) la imagen peleaba y salían garabatos que
   *  bailaban con la cámara. Ahora cada capa se pinta encima de la anterior, de la más lejana a la más cercana, sin mirar la profundidad entre sus piezas… */
  mesh(g: THREE.BufferGeometry, r: number, luces = false) {
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide, depthWrite: false })); m.userData.decor = true; m.userData.air = true; m.userData.luces = luces; m.renderOrder = -1 - r / 1000; return m;
  }
  /** …y luego deja apuntado lo lejos que está, para que el cielo y la calima de la distancia sepan que ahí hay tierra. */
  depth(g: THREE.BufferGeometry) { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, fog: false, side: THREE.DoubleSide })); m.userData.decor = true; m.userData.air = true; m.userData.fondo = true; m.renderOrder = -0.9; return m; }
}
const WHITE = new THREE.Color(0xffffff), GLOW = [0xffcf6a, 0xffe09a, 0xffb84e].map((c) => new THREE.Color(c));
function roundTree(L: Land, a: number, r: number, y: number, h: number, c: THREE.Color, tr: THREE.Color) {
  const d = c.clone().multiplyScalar(0.84), l = c.clone().lerp(WHITE, 0.16);
  L.poly(a, r, [[-0.06 * h, y - 0.3], [0.06 * h, y - 0.3], [0.05 * h, y + 0.45 * h], [-0.05 * h, y + 0.45 * h]], tr);
  L.disc(a, r, -0.2 * h, y + 0.5 * h, 0.24 * h, d); L.disc(a, r, 0.2 * h, y + 0.52 * h, 0.24 * h, d); L.disc(a, r, 0, y + 0.66 * h, 0.32 * h, c); L.disc(a, r, -0.08 * h, y + 0.76 * h, 0.16 * h, l);
}
function pineTree(L: Land, a: number, r: number, y: number, h: number, c: THREE.Color, snow: THREE.Color | null) {
  [[0.3, 0.05, 0.5], [0.24, 0.32, 0.42], [0.17, 0.58, 0.42]].forEach(([hw, y0, t]) => {
    L.poly(a, r, [[-hw * h, y + y0 * h], [hw * h, y + y0 * h], [0, y + (y0 + t) * h]], [c, c.clone().multiplyScalar(0.8), c]);
    if (snow) L.poly(a, r, [[-hw * h * 0.5, y + (y0 + t * 0.5) * h], [-hw * h * 0.16, y + (y0 + t * 0.42) * h], [hw * h * 0.12, y + (y0 + t * 0.52) * h], [hw * h * 0.5, y + (y0 + t * 0.5) * h], [0, y + (y0 + t) * h]], snow);
  });
}
function farHouse(L: Land, a: number, r: number, y: number, s: number, wall: THREE.Color, roof: THREE.Color, win: THREE.Color, side: number) {
  const q = (x0: number, y0: number, x1: number, y1: number, c: THREE.Color) => L.quad(a, r, x0 * s * side, y + y0 * s, x1 * s * side, y + y1 * s, c), dk = wall.clone().multiplyScalar(0.84), rd = roof.clone().multiplyScalar(0.8);
  q(0.95, 0.7, 1.12, 1.45, rd); q(0.6, -0.2, 1.5, 0.6, dk);   // fachada larga en sombra y chimenea: casa en tres cuartos
  L.poly(a, r, [[0.5 * s * side, y + 0.58 * s], [1.62 * s * side, y + 0.58 * s], [1.36 * s * side, y + 1.2 * s], [0, y + 1.2 * s]], rd);
  q(-0.62, -0.2, 0.62, 0.62, wall); L.poly(a, r, [[-0.62 * s, y + 0.62 * s], [0.62 * s, y + 0.62 * s], [0, y + 1.14 * s]], wall);
  [-1, 1].forEach((k) => L.poly(a, r, [[0.8 * k * s, y + 0.5 * s], [0.7 * k * s, y + 0.42 * s], [0, y + 1.02 * s], [0, y + 1.22 * s]], roof));
  q(-0.13, -0.2, 0.13, 0.3, rd); [[-0.5, -0.24], [0.24, 0.5], [0.85, 1.2]].forEach(([x0, x1]) => L.window(a, r, x0 * s * side, y + 0.1 * s, x1 * s * side, y + 0.4 * s, win, true));
}
function cactusFar(L: Land, a: number, r: number, y: number, h: number, c: THREE.Color) {
  const b = (x0: number, y0: number, x1: number, y1: number) => L.poly(a, r, [[x0 * h, y + y0 * h], [x1 * h, y + y0 * h], [x1 * h, y + y1 * h], [((x0 + x1) / 2) * h, y + (y1 + 0.07) * h], [x0 * h, y + y1 * h]], c);
  b(-0.1, 0, 0.1, 1); b(-0.36, 0.34, -0.1, 0.46); b(-0.36, 0.34, -0.22, 0.74); b(0.1, 0.5, 0.36, 0.62); b(0.22, 0.5, 0.36, 0.86);
}
/** EL DESIERTO DE LAS PELÍCULAS (25-12-2026): las mesetas se solapaban unas con otras y detrás del cactus se veía una pared pálida a rayas. Ahora son cerros sueltos de roca roja, con
 *  cielo entre ellos: mesetas anchas, torres y agujas, con su cara en sombra, sus vetas, sus grietas y la falda de piedras al pie; delante, dunas con cactus. */
function mesaLayer(L: Land, r: number, air: number, li: number) {
  const { R } = L, base = new THREE.Color([0xc4512b, 0xcc6a3e, 0xb98a92][li]), full = 6.2832 * r, N = 120;
  const dune = (h: number, c: number, k: number, ph: number) => { const xs = Array.from({ length: N + 1 }, (_, i) => (i / N) * full), ys = xs.map((_, i) => h * (0.62 + 0.38 * Math.sin((i / N) * 6.2832 * k + ph) * Math.cos((i / N) * 6.2832 * (k - 4) + ph * 2))); const lo = L.col(new THREE.Color(c).multiplyScalar(0.9), air * 0.8), hi = L.col(c, air * 0.8), ln = L.col(new THREE.Color(c).multiplyScalar(0.68), air); L.strip(0, r, xs, xs.map(() => -2), ys, () => lo, () => hi); L.strip(0, r, xs, ys.map((y) => y - 0.05), ys.map((y) => y + 0.05), () => ln, () => ln); return (x: number) => ys[((Math.round((x / full) * N) % N) + N) % N]; };
  dune([3.2, 5.4, 7.6][li], [0xe8a860, 0xdf9a5c, 0xc79a8e][li], 13, 1 + li);
  if (li === 2) { for (let a = 0; a < 6.2; a += (34 + 40 * R()) / r) { const w = 26 + 26 * R(), h = 11 + 6 * R(), c = L.col(base, air), d = L.col(base.clone().multiplyScalar(0.86), air); L.poly(a, r, [[-w, 0], [-0.8 * w, 0.7 * h], [-0.3 * w, h], [0.42 * w, 0.94 * h], [0.86 * w, 0.52 * h], [w, 0]], c); L.poly(a, r, [[0.1 * w, 0], [0.24 * w, 0.95 * h], [0.42 * w, 0.94 * h], [0.86 * w, 0.52 * h], [w, 0]], d); } return; }   // sierra al fondo
  for (let a = R() * 0.3; a < 6.283 - 0.1;) {
    const u = R(), kind = u < 0.45 ? 0 : u < 0.8 ? 1 : 2, big = li ? 1.25 : 1, w = [15 + 9 * R(), 7 + 3 * R(), 3.4 + 1.2 * R()][kind] * big, h = [10 + 5 * R(), 15 + 6 * R(), 13 + 6 * R()][kind] * big, foot = 0.3 + 0.08 * R();   // meseta, torre, aguja
    const c = base.clone().multiplyScalar(0.94 + 0.14 * R()), sun = L.col(c, air), dim = L.col(c.clone().multiplyScalar(0.72), air), lt = L.col(c.clone().lerp(new THREE.Color(0xffc890), 0.42), air), dk = L.col(c.clone().multiplyScalar(0.8), air), ink = L.col(c.clone().multiplyScalar(0.42), air), tal = L.col(c.clone().lerp(new THREE.Color(0xe8a860), 0.45), air), tald = L.col(c.clone().lerp(new THREE.Color(0xc07a44), 0.5).multiplyScalar(0.86), air);
    const top: V2[] = kind === 0 ? [[-0.7 * w, h * 0.9], [-0.44 * w, h * 0.92], [-0.42 * w, h], [0.3 * w, h * 1.01], [0.33 * w, h * 0.93], [0.7 * w, h * 0.9]] : kind === 1 ? [[-0.6 * w, h * 0.95], [-0.2 * w, h], [0.24 * w, h * 0.98], [0.28 * w, h * 0.9], [0.6 * w, h * 0.88]] : [[-0.42 * w, h * 0.93], [-0.1 * w, h], [0.16 * w, h * 0.97], [0.42 * w, h * 0.84]];
    const L0 = top[0][0] - 0.04 * w, R0 = top[top.length - 1][0] + 0.05 * w, y0 = foot * h, edge = (x: number) => { let i = 0; while (i < top.length - 2 && x > top[i + 1][0]) i++; const [p, q] = [top[i], top[i + 1]]; return p[1] + (q[1] - p[1]) * clamp01((x - p[0]) / (q[0] - p[0])); };
L.poly(a, r, [[-w * 1.06 - 0.14, -1], [w * 1.08 + 0.14, -1], [R0 + 0.12, y0 + 0.12], [L0 - 0.12, y0 + 0.12]], ink); for (let i = 0; i + 1 < top.length; i++) { const l = i ? 0 : 0.12, q = i + 2 < top.length ? 0 : 0.12; L.poly(a, r, [[(i ? top[i][0] : L0) - l, y0], [(q ? R0 : top[i + 1][0]) + q, y0], [top[i + 1][0] + q, top[i + 1][1] + 0.13], [top[i][0] - l, top[i][1] + 0.13]], ink); }   // la línea: la misma figura, un pelo mayor
    for (let i = 0; i + 1 < top.length; i++) L.poly(a, r, [[i ? top[i][0] : L0, y0], [i + 2 < top.length ? top[i + 1][0] : R0, y0], top[i + 1], top[i]], sun);
    [0.86, 0.72, 0.57, 0.44].forEach((q, j) => { const y = y0 + (h * 0.9 - y0) * q, t = h * (j % 2 ? 0.05 : 0.034), x0 = lerp(L0, top[0][0], q), x1 = lerp(R0, top[top.length - 1][0], q), m = lerp(x0, x1, 0.3 + 0.4 * R()); L.poly(a, r, [[x0, y], [m, y + t * 0.35], [m, y + t * 1.2], [x0, y + t]], j % 2 ? dk : lt); L.poly(a, r, [[m, y + t * 0.35], [x1, y - t * 0.2], [x1, y + t * 0.75], [m, y + t * 1.2]], j % 2 ? dk : lt); });   // vetas
    const sx = lerp(L0, R0, 0.62), sh: V2[] = [[sx - 0.05 * w, y0], [R0, y0], ...top.filter(([x]) => x > sx + 0.02 * w).reverse(), [sx + 0.02 * w, edge(sx + 0.02 * w)]]; for (let i = 1; i + 1 < sh.length; i++) L.poly(a, r, [sh[0], sh[i], sh[i + 1]], dim);   // la cara que no mira al sol
    [0.2, 0.42, 0.8].forEach((q, j) => { const x = lerp(L0, R0, q + 0.06 * (R() - 0.5)), y1 = edge(x) - h * (0.05 + 0.2 * R()), n = 0.028 * w + 0.06; if (kind < 2 || j === 1) L.poly(a, r, [[x - n, y0], [x + n, y0], [x + n * 0.3, y1], [x - n * 0.2, y1]], j === 2 ? ink : dim); });   // grietas
    L.poly(a, r, [[-w * 1.06, -1], [w * 1.08, -1], [R0, y0], [lerp(L0, R0, 0.5), y0 + 0.05 * h], [L0, y0]], tal); L.poly(a, r, [[0.2 * w, -1], [w * 1.08, -1], [R0, y0], [lerp(L0, R0, 0.6), y0 + 0.02 * h]], tald);   // la falda de piedras
    for (let i = 0; i < 5; i++) L.disc(a, r, (R() * 1.7 - 0.8) * w, 0.2 + R() * y0 * 0.5, 0.3 + 0.45 * R(), dk, 0.6);
    a += (w * (li ? 2.3 : 2.9) + (li ? 10 : 16) + 26 * R()) / r;
  }
  const at = dune([1.9, 3.0][li], [0xf0b86c, 0xe6a764][li], 17, 4 + li);
  if (li === 0) for (let i = 0; i < 46; i++) { const x = R() * full, k = R(), y = at(x) * (0.25 + 0.6 * R()) - 0.4; if (k < 0.55) cactusFar(L, x / r, r, y, 2 + 2.8 * k, L.col(0x4f8a4a, 0.2)); else L.disc(x / r, r, 0, y + 0.4, 0.5 + 1.1 * (k - 0.55), L.col(k < 0.8 ? 0xb0683c : 0x7f9450, 0.2), 0.62); }
}
const clamp01 = (v: number) => Math.min(1, Math.max(0, v)), lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Lomas que se solapan alrededor, cada una con su luz, su línea de tinta y lo que le crece encima; las capas de detrás, más claras y sin detalle. */
function hillLayer(L: Land, kind: FarKind, r: number, air: number, tall: number, li: number, snow: boolean, land: THREE.Color) {
  const { R } = L, dry = !snow && land.r > land.g;
  const base = snow ? new THREE.Color(0xb4cae6) : dry ? new THREE.Color(0x8aa04a) : land.clone().lerp(new THREE.Color(0x3f8a4a), 0.62);
  const mounds: { a: number; w: number; h: number; k: number }[] = [];
  for (let a = R() * 0.2; a < 6.283 - 0.04;) { const w = (20 + R() * 26) * Math.sqrt(tall); mounds.push({ a, w, h: (4.5 + R() * 6.5) * tall, k: R() }); a += (w * (0.95 + R() * 0.55)) / r; }
  const order = mounds.map((m, i) => ({ ...m, i })).sort((p, q) => q.h - p.h);   // las altas, detrás
  for (const m of order) {
    const c = base.clone().multiplyScalar(0.93 + 0.14 * m.k); if (!snow) c.offsetHSL((m.k - 0.5) * 0.035, 0, 0);
    const lo = L.col(c.clone().multiplyScalar(0.84), air), hi = L.col(c.clone().lerp(WHITE, snow ? 0.5 : 0.14), air), ink = L.col(c.clone().multiplyScalar(snow ? 0.62 : 0.55), air * 1.1);
    const bushy = kind === "hills" && !snow && li < 2 && m.k > 0.45, N = bushy ? 90 : 22;
    const xs = Array.from({ length: N + 1 }, (_, i) => (i / N * 2 - 1) * m.w), crest = (x: number) => m.h * Math.pow(Math.max(0, Math.cos((x / m.w) * Math.PI / 2)), 0.85) - 1, ys = xs.map((x) => crest(x) + (bushy ? 1.05 * tall * Math.abs(Math.sin(x * 0.72 / tall + m.k * 9)) * Math.min(1, crest(x) / 2 + 0.5) : 0));
    const fade = (i: number, q: THREE.Color) => q.clone().multiplyScalar(1.03 - 0.1 * (xs[i] / m.w + 1) / 2);   // la luz viene de la izquierda
    L.strip(m.a, r, xs, xs.map(() => -2), ys, (i) => fade(i, lo), (i) => fade(i, hi));
    L.strip(m.a, r, xs, ys.map((y) => y - 0.05), ys.map((y) => y + 0.05), () => ink, () => ink);
    if (li > 0) { if (li === 1 || snow) for (let i = 0; i < 3 + 4 * m.k; i++) { const x = (R() * 1.7 - 0.85) * m.w, y = crest(x) - 0.4 - R() * 1.6; if (y > 0) { if (snow || R() < 0.4) pineTree(L, m.a + x / r, r, y, 3 + 3 * R(), L.col(snow ? 0x3f7a68 : 0x3f8a54, air), snow ? L.col(0xffffff, 0.1) : null); else roundTree(L, m.a + x / r, r, y, 3 + 2.4 * R(), L.col(0x57994e, air), L.col(0x6a4a34, air)); } } continue; }
    const n = Math.round(m.w / 3.1), spots = Array.from({ length: n }, () => ({ x: (R() * 1.76 - 0.88) * m.w, u: Math.pow(R(), 0.8) * 0.94, k: R(), q: R() })).sort((p, q) => q.u - p.u);
    const trunk = L.col(0x6a4a34, 0.26), white = L.col(0xffffff, 0.06), win = L.col(snow ? 0xffd060 : 0xc8e8f8, 0.06);
    for (const { x, u, k, q } of spots) { const y = crest(x) * u - 0.5; if (y < -0.4) continue; const a = m.a + x / r;
      if (k > 0.9 && u < 0.62) farHouse(L, a, r, y + 0.5, 2.6 + 1.2 * q, L.col([0xf2e2c4, 0xd0604c, 0xa8c4e0, 0xe8cc78][Math.floor(q * 997) % 4], 0.2), snow ? white : L.col([0x9a3f2c, 0x4a5a80, 0x6a4a3c][Math.floor(q * 771) % 3], 0.22), win, q < 0.5 ? 1 : -1);
      else if (snow || k < 0.3) pineTree(L, a, r, y, 3 + 4.4 * q, L.col(snow ? 0x2f6e58 : 0x2f7e4c, 0.22 + 0.12 * u), snow ? white : null);
      else roundTree(L, a, r, y, 2.8 + 3 * q, L.col([0x3f8f4a, 0x5aa64e, 0x2f7e4c, 0x86ac3e][Math.floor(k * 97) % 4], 0.22 + 0.14 * u), trunk); }
  }
}
/** Perfil de ciudad: edificios de colores apagados con cornisa, ventanas (alguna encendida), depósitos, antenas y toldos en los bajos. */
function cityLayer(L: Land, r: number, air: number, tall: number, li: number) {
  const { R } = L; let a = R() * 0.1; const PAL = [0x8a9cc4, 0xc48a72, 0xd0b48c, 0x94a8b0, 0xb48ea0, 0x7f90b8, 0xc8a07a];
  while (a < 6.283) {
    const W = 7 + R() * 14, h = (li === 0 ? 7 : 9) + R() * R() * 15 * tall, gap = R() < 0.25 ? 2 + R() * 6 : 0, am = a + W / 2 / r, u = R();
    const raw = new THREE.Color(PAL[Math.floor(R() * PAL.length)]).lerp(new THREE.Color(0x5a6a94), li * 0.4), c = L.col(raw, air), dk = L.col(raw.clone().multiplyScalar(0.66), air), lt = L.col(raw.clone().lerp(WHITE, 0.3), air), ink = L.col(raw.clone().multiplyScalar(0.45), air * 1.15);
    const x0 = -W / 2, x1 = W / 2;
    if (u < 0.3) { L.quad(am, r, x0 + W * 0.3, h, x0 + W * 0.7, h + 1.5 + R() * 2.5, dk); }   // casetón
    else if (u < 0.5 && li < 2) { const x = (R() - 0.5) * W * 0.5; [-0.7, 0.7].forEach((k) => L.quad(am, r, x + k - 0.12, h, x + k + 0.12, h + 1.5, ink)); L.quad(am, r, x - 1.1, h + 1.4, x + 1.1, h + 3.4, L.col(0x9a6a4c, air)); L.poly(am, r, [[x - 1.3, h + 3.4], [x + 1.3, h + 3.4], [x, h + 4.6]], ink); }   // depósito de agua
    else if (u < 0.65) { const x = (R() - 0.5) * W * 0.6; L.quad(am, r, x - 0.09, h, x + 0.09, h + 4, ink); L.quad(am, r, x - 0.8, h + 2.6, x + 0.8, h + 2.75, ink); L.quad(am, r, x - 0.5, h + 3.4, x + 0.5, h + 3.55, ink); }   // antena
    L.quad(am, r, x0 - 0.13, -2, x1 + 0.13, h + 0.13, ink); L.quad(am, r, x0, -2, x1, h, c); L.quad(am, r, x1 - Math.min(2.2, W * 0.18), -2, x1, h, L.col(raw.clone().multiplyScalar(0.84), air)); L.quad(am, r, x0 - 0.25, h - 0.55, x1 + 0.25, h, lt);
    if (li < 2) { const n = Math.floor((W - 1.4) / 2.5), rows = Math.floor((h - 3.6) / 2.4), lit = L.col(0xffe9a8, air * 0.6), glass = L.col(0xbcd8ec, air);
      for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) { const x = (i - (n - 1) / 2) * 2.5, y = 3.4 + j * 2.4, k = R(); L.window(am, r, x - 0.6, y, x + 0.6, y + 1.35, k < 0.14 ? lit : k < 0.72 ? dk : glass, k < 0.5); if (li === 0) L.quad(am, r, x - 0.72, y - 0.14, x + 0.72, y, lt); }
      if (li === 0 && R() < 0.6) { const s = L.col([0xd6424a, 0x3f8f5a, 0x3a72b8, 0xe0a030][Math.floor(R() * 4)], air * 0.8); L.window(am, r, x0 + 0.8, 0, x1 - 0.8, 1.9, L.col(0xd4e6f0, air), true); L.poly(am, r, [[x0 + 0.4, 1.8], [x1 - 0.4, 1.8], [x1 - 0.9, 2.8], [x0 + 0.9, 2.8]], s); } }
    a += (W + gap) / r;
  }
}
/** Horizonte de mar: veleros, algún barco grande e islotes con palmeras. */
function seaDetail(L: Land) {
  const { R } = L, r = 148, sea = L.col(0x3a98d8, 0.34), deep = L.col(0x2f86c8, 0.2), foam = L.col(0xffffff, 0.12);
  L.strip(0, 196, Array.from({ length: 97 }, (_, i) => (i / 96) * 6.2832 * 196), Array(97).fill(-3), Array(97).fill(1.25), () => deep, () => sea);   // el mar llega al horizonte por todos los lados
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283 + R() * 0.16, u = R();
    if (u < 0.56) { const s = 1.6 + R() * 1.6, sail = L.col([0xffffff, 0xff8a6a, 0xffe08a, 0x9ad0ff][Math.floor(R() * 4)], 0.1), hull = L.col([0xb8402a, 0x2a5a9a, 0x3a3a44][Math.floor(R() * 3)], 0.2);
      L.quad(a, r, -0.03 * s, 0.6, 0.03 * s, 3.2 * s, hull); L.poly(a, r, [[0.08 * s, 0.95], [0.95 * s, 0.95], [0.08 * s, 3.1 * s]], sail); L.poly(a, r, [[-0.08 * s, 0.95], [-0.7 * s, 0.95], [-0.08 * s, 2.6 * s]], sail.clone().multiplyScalar(0.9)); L.poly(a, r, [[-0.6 * s, 0], [0.7 * s, 0], [1.05 * s, 0.75], [-0.9 * s, 0.75]], hull); L.quad(a, r, -1.1 * s, -0.12, 1.2 * s, 0.1, foam); }
    else if (u < 0.66) { const w = 6.5, hull = L.col(0x3a4a6a, 0.24), top = L.col(0xf4f4f0, 0.14); L.quad(a, r, -w * 0.5, 1.6, w * 0.45, 2.9, top); L.quad(a, r, -w * 0.3, 2.9, w * 0.2, 3.9, top); L.quad(a, r, -w * 0.08, 3.9, w * 0.08, 5.2, L.col(0xd6424a, 0.2)); L.poly(a, r, [[-w * 0.86, 0], [w * 0.8, 0], [w, 1.7], [-w, 1.7]], hull); for (let k = 0; k < 6; k++) L.window(a, r, -w * 0.44 + k * 0.95, 2.05, -w * 0.44 + k * 0.95 + 0.45, 2.5, hull, true); L.quad(a, r, -w, -0.12, w, 0.12, foam); }
    else if (u < 0.86) { const w = 6 + R() * 7, sand = L.col(0xf0dca0, 0.16), gr = L.col(0x4a9a5a, 0.22), tr = L.col(0x8a6a4a, 0.2); L.poly(a, r, [[-w, -0.1], [w, -0.1], [w * 0.6, 0.8], [0, 1.3], [-w * 0.6, 0.8]], sand);
      [-0.35, 0.1, 0.4].forEach((q, k) => { const x = q * w, h = 3.4 + k * 0.7; L.poly(a, r, [[x - 0.15, 0.7], [x + 0.15, 0.7], [x + 0.55, h], [x + 0.35, h]], tr); for (let f = 0; f < 6; f++) { const an = -0.2 + f * 0.7; L.poly(a, r, [[x + 0.45, h], [x + 0.45 + Math.cos(an) * 0.9, h + Math.sin(an) * 0.6 + 0.45], [x + 0.45 + Math.cos(an) * 2, h + Math.sin(an) * 0.6 - 0.35]], gr); } }); }
  }
}

/** Cielo pintado: degradado con una franja luminosa sobre el horizonte y nubes altas en pinceladas suaves (antes, un degradado liso). */
export function paintedSky(top: string, bottom: string, seed = 1) {
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 256; const c = cv.getContext("2d")!;
  const A = new THREE.Color(top), B = new THREE.Color(bottom), glow = B.clone().lerp(new THREE.Color(0xfff2d8), 0.35), R = rnd(seed * 104729 + 3);
  // degradado fila a fila (sin createLinearGradient: check_sets corre en Node con un lienzo mínimo)
  const stops: [number, THREE.Color][] = [[0, A.clone().multiplyScalar(0.88)], [0.43, A], [0.48, A.clone().lerp(B, 0.5)], [0.505, glow], [0.53, B], [1, B]];
  for (let y = 0; y < 256; y++) { const v = y / 255; let k = 0; while (k < stops.length - 2 && v > stops[k + 1][0]) k++;
    const [v0, c0] = stops[k], [v1, c1] = stops[k + 1]; c.fillStyle = `#${c0.clone().lerp(c1, Math.min(1, Math.max(0, (v - v0) / (v1 - v0)))).getHexString()}`; c.fillRect(0, y, 512, 1); }
  if (typeof c.ellipse === "function" && A.r + A.g + A.b > 0.26 && B.r + B.g + B.b > 0.5) {   // nubes altas solo de día
    const w = new THREE.Color(0xffffff).lerp(B, 0.15).getStyle();
    for (let i = 0; i < 16; i++) { const x = R() * 512, y = 74 + R() * 44, rx = 22 + R() * 50, ry = 1.2 + R() * 2.2;
      c.globalAlpha = 0.06 + R() * 0.09; c.fillStyle = w;
      for (let k = 0; k < 4; k++) { c.beginPath(); c.ellipse(x + (R() - 0.5) * rx, y + (R() - 0.5) * 5, rx * (0.5 + R() * 0.5), ry, -0.06, 0, Math.PI * 2); c.fill();
        if (x < 80) { c.beginPath(); c.ellipse(x + 512, y, rx, ry, -0.06, 0, Math.PI * 2); c.fill(); } } }   // costura: lo que cae en el borde se repite al otro lado
    c.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; return tex;
}
