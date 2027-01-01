import { lettered } from "./Letters";
import * as THREE from "three";
import { BEAT } from "./Beat";
import { broadLeaves, leafBall, bloom } from "./Garden";
import { PLACE, hardBox, seenArea, span, written, type Rect as Seen } from "./Rise";
import { VIEW, axisX, seen } from "./View";
import { sceneOf } from "./Outlook";
import { hourPanes, roomKind, roomText, SPOTS, streetView, viewCrop, type View } from "./WallLife";

/** EL DECORADO DE FONDO DE LOS SITIOS PUESTOS A MANO (30-12-2026, Luis: «hay que seguir mejorando los gráficos, escenarios y personajes y cómo se ven los vídeos»). Medido: de los 1.641 sitios con la cámara puesta a mano,
 *  mil llevaban una o dos piezas, y todos `"dress": false`. La fiesta mexicana era un prado con una valla en treinta y tres planos seguidos; el parque, un árbol cortado; el salón, un sofá y una pared. Aquí se llena lo de
 *  DETRÁS, según lo que es el sitio: casa, árboles, parrilla y mesa puesta en un patio; farolas, coches y tiendas en una calle; ventanal con cortinas, librería y lámpara en un salón. Reglas:
 *  1. Lo del guion manda: nada se le pone encima, ni delante, ni saliéndole de la cabeza a nadie, y lo que él ya trae no se repite.
 *  2. El mismo sitio de una historia lleva siempre lo mismo y en el mismo lado (`seedOf`), aunque cada plano sea un sitio distinto del kit.
 *  3. Un tono por debajo de lo que cuenta la historia (`soften`): menos vivo y hacia el horizonte según lo lejos que está. Los personajes se despegan solos.
 *  `"stage": false` en el sitio lo quita. */
type O = any; // eslint-disable-line @typescript-eslint/no-explicit-any
type Put = (A: O, k: O, x: number, z: number, ry: number, o: O) => void;
/** [pieza, u, z, giro, opciones]. */
type Item = [string, number, number, number?, O?];
const rnd = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const hash = (t: string) => [...t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

// ------------------------------------------------------------------ piezas propias
const WOODS = [0x8a5a34, 0xa8703e, 0x6e4630, 0xc89a62], CLOTHS = [0xd86a5a, 0x4f8fb8, 0xe8b04a, 0x6aa87a, 0xb87ab0, 0xe8e0d0];
/** VENTANAL con cortinas recogidas, galería y alféizar: `w`, `h`, `y` (centro), `hour`, `cloth`. */
export function bigWindow(k: O, g: O, o: O) {
  const W = o.w ?? 1.5, H = o.h ?? 1.35, y = o.y ?? 1.82, c = 0xf6f1e6, f = k.group(0, y, 0, g), cl = o.cloth ?? CLOTHS[0], dk = new THREE.Color(cl).multiplyScalar(0.84).getHex(); f.name = "ventana";
  const t = streetView((o.hour ?? "day") as View, !!o.snow, o.scene, o.seed).clone(), { v0, dv } = viewCrop(W, H); t.needsUpdate = true; t.repeat.set(1, dv); t.offset.set(0, v0); const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); m.position.z = 0.012; m.userData.plane = true; f.add(m); hourPanes(W, H, !!o.snow, o.scene, o.seed).forEach((q) => { q.position.z += 0.014; f.add(q); });   // de noche, al atardecer o lloviendo, lo que toque en ese plano
  for (const s of [-1, 1]) { k.box(0.09, H + 0.18, 0.08, c, s * (W / 2 + 0.035), 0, 0.03, 0.012, f); k.box(W + 0.16, 0.09, 0.08, c, 0, s * (H / 2 + 0.035), 0.03, 0.012, f); } k.box(0.05, H, 0.045, c, 0, 0, 0.03, 0.008, f); k.box(W, 0.045, 0.045, c, 0, H * 0.1, 0.03, 0.008, f); k.box(W + 0.36, 0.07, 0.22, c, 0, -H / 2 - 0.1, 0.09, 0.018, f);
  if (o.blind) {   // comisaría, clase, gimnasio: persiana a medio bajar, sin cortinas de casa
    const n = Math.max(4, Math.round((H * 0.42) / 0.085)), y1 = H / 2 - 0.02; k.box(W + 0.02, 0.09, 0.09, 0xdfe3e6, 0, y1 + 0.02, 0.09, 0.015, f); for (let i = 0; i < n; i++) k.box(W - 0.05, 0.05, 0.035, i % 2 ? 0xe9ecee : 0xdde2e6, 0, y1 - 0.07 - i * 0.085, 0.085, 0.008, f); k.box(W - 0.03, 0.045, 0.05, 0xcfd6db, 0, y1 - 0.07 - n * 0.085, 0.085, 0.012, f);
    [-1, 1].forEach((s) => k.cyl(0.007, 0.007, n * 0.085, 0xb8c0c6, s * W * 0.32, y1 - 0.06 - n * 0.0425, 0.11, f, 6)); k.cyl(0.008, 0.008, H * 0.7, 0xb8c0c6, W / 2 - 0.12, y1 - H * 0.37, 0.115, f, 6); k.ball(0.028, 0xcfd6db, W / 2 - 0.12, y1 - H * 0.73, 0.115, f); return; }
  const top = H / 2 + 0.2, L = H + 0.42; k.cyl(0.024, 0.024, W + 0.86, 0x8a5a34, 0, top, 0.15, f, 12).rotation.z = Math.PI / 2; for (const s of [-1, 1]) k.ball(0.05, 0x8a5a34, s * (W / 2 + 0.45), top, 0.15, f);
  // cada cortina, de una pieza: cae recta por fuera y se recoge en el abrazador, como un telón de dibujo
  for (const s of [-1, 1]) { const S = new THREE.Shape(), x0 = W / 2 + 0.36, x1 = W / 2 - 0.2, n = L * 0.6; S.moveTo(s * x0, top); S.lineTo(s * x1, top); S.bezierCurveTo(s * x1, top - n * 0.55, s * (x0 - 0.2), top - n * 0.7, s * (x0 - 0.13), top - n); S.lineTo(s * (x0 - 0.16), top - L); S.lineTo(s * x0, top - L); S.closePath();
    const q = new THREE.Mesh(new THREE.ExtrudeGeometry(S, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 2, curveSegments: 14 }), k.mat ? k.mat(cl) : new THREE.MeshStandardMaterial({ color: cl, roughness: 0.95 })); q.position.z = 0.1; q.castShadow = false; f.add(q);
    [0.3, 0.62].forEach((u) => { const a = new THREE.CatmullRomCurve3([[x1 + (x0 - x1) * u, top - 0.03], [x1 + (x0 - x1) * (u + 0.1), top - n * 0.45], [x0 - 0.12 + 0.05 * u, top - n * 0.92]].map(([a1, b1]) => new THREE.Vector3(s * a1, b1, 0.193))); const e = new THREE.Mesh(new THREE.TubeGeometry(a, 12, 0.011, 5), new THREE.MeshStandardMaterial({ color: dk, roughness: 1 })); f.add(e); });
    k.box(0.2, 0.06, 0.13, dk, s * (x0 - 0.075), top - n, 0.14, 0.02, f); }
}
/** CÓMODA con lámpara encendida, foto y libros. `wood`, `n` (cajones de alto). */
function dresser(k: O, g: O, o: O) {
  const c = o.wood ?? WOODS[0], d = new THREE.Color(c).multiplyScalar(0.86).getHex(), W = o.w ?? 1.25, H = 0.86; k.box(W, H, 0.46, c, 0, H / 2 + 0.06, 0, 0.03, g); k.box(W + 0.08, 0.05, 0.52, d, 0, H + 0.085, 0, 0.015, g); [-1, 1].forEach((s) => k.box(0.08, 0.1, 0.4, d, s * (W / 2 - 0.08), 0.05, 0, 0.01, g));
  for (let r = 0; r < 3; r++) for (const s of [-1, 1]) { k.box(W / 2 - 0.08, 0.22, 0.03, new THREE.Color(c).multiplyScalar(1.1).getHex(), s * W / 4, 0.23 + r * 0.265, 0.235, 0.012, g); k.ball(0.024, 0xe8c060, s * W / 4, 0.23 + r * 0.265, 0.265, g); }
  const y = H + 0.11; k.cyl(0.07, 0.09, 0.04, 0x5a4634, -W * 0.3, y + 0.02, 0, g, 20); k.ball(0.09, CLOTHS[(o.s ?? 0) % 5], -W * 0.3, y + 0.12, 0, g); k.cyl(0.11, 0.19, 0.24, 0xffe9b8, -W * 0.3, y + 0.34, 0, g, 26); k.box(0.24, 0.3, 0.03, 0xc89a3a, W * 0.08, y + 0.16, 0.02, 0.01, g); k.box(0.18, 0.24, 0.032, 0xbfe0ee, W * 0.08, y + 0.16, 0.024, 0.004, g); k.ball(0.045, 0xf0c0a0, W * 0.08, y + 0.17, 0.034, g).scale.z = 0.3; [0xd6483a, 0x3a7fc0, 0xe8b23a].forEach((q, i) => k.box(0.26 - i * 0.03, 0.05, 0.2, q, W * 0.33, y + 0.026 + i * 0.052, 0, 0.008, g));
}
/** ARMARIO de dos puertas con sus cajas encima. */
function wardrobe(k: O, g: O, o: O) {
  const c = o.wood ?? WOODS[1], d = new THREE.Color(c).multiplyScalar(0.84).getHex(), l = new THREE.Color(c).multiplyScalar(1.1).getHex(), W = 1.2, H = 2.05; k.box(W, H, 0.55, c, 0, H / 2 + 0.06, 0, 0.03, g); k.box(W + 0.12, 0.1, 0.62, d, 0, H + 0.1, 0, 0.02, g); k.box(W + 0.06, 0.1, 0.58, d, 0, 0.05, 0, 0.015, g);
  for (const s of [-1, 1]) { k.box(W / 2 - 0.06, H - 0.24, 0.04, l, s * W / 4, H / 2 + 0.08, 0.28, 0.015, g); [0.5, -0.42].forEach((y, i) => k.box(W / 2 - 0.2, i ? 0.66 : 0.84, 0.02, c, s * W / 4, H / 2 + 0.08 + y, 0.305, 0.02, g)); k.cyl(0.014, 0.014, 0.16, 0xe8c060, s * 0.05, H / 2 + 0.1, 0.33, g, 10); }
  k.box(0.5, 0.26, 0.36, 0xc8a878, -0.28, H + 0.28, 0, 0.02, g); k.box(0.42, 0.2, 0.34, CLOTHS[(o.s ?? 0) % 5], 0.28, H + 0.25, 0, 0.02, g); k.box(0.36, 0.14, 0.3, 0xe8dcc4, 0.26, H + 0.42, 0, 0.02, g);
}
/** MUEBLE BAJO con la tele apagada, altavoz y plantita (o jarrón y libros si no hay tele). */
function console_(k: O, g: O, o: O) {
  const c = o.wood ?? WOODS[2], d = new THREE.Color(c).multiplyScalar(0.86).getHex(), W = 1.7; k.box(W, 0.5, 0.44, c, 0, 0.35, 0, 0.03, g); k.box(W + 0.06, 0.05, 0.48, d, 0, 0.62, 0, 0.012, g); for (const s of [-1, 1]) { k.cyl(0.03, 0.022, 0.12, d, s * (W / 2 - 0.12), 0.05, 0.1, g, 10); k.box(W / 2 - 0.1, 0.36, 0.03, new THREE.Color(c).multiplyScalar(1.12).getHex(), s * W / 4, 0.35, 0.225, 0.015, g); k.ball(0.022, 0xe8c060, s * 0.09, 0.35, 0.25, g); }
  if (o.tv !== false) { k.box(1.22, 0.72, 0.07, 0x23242c, 0, 1.07, -0.02, 0.02, g); k.box(1.12, 0.62, 0.075, 0x3d4a62, 0, 1.08, -0.018, 0.008, g); const s = k.box(0.07, 0.56, 0.078, 0x5d6d88, -0.32, 1.08, -0.016, 0.002, g); s.rotation.z = -0.5; k.box(0.4, 0.05, 0.2, 0x23242c, 0, 0.67, 0, 0.01, g); }
  else { k.cyl(0.07, 0.11, 0.34, CLOTHS[(o.s ?? 1) % 5], -0.45, 0.82, 0, g, 24); [-0.1, 0, 0.1].forEach((q, i) => { k.cyl(0.008, 0.008, 0.36, 0x4a8a4a, -0.45 + q * 0.6, 1.14, 0, g, 6).rotation.z = -q * 2; bloom(k, 0.078, [0xff8fa8, 0xffd23a, 0xffffff][i], -0.45 + q * 1.5, 1.32 - Math.abs(q), 0.03, g, i); }); }
  k.cyl(0.08, 0.06, 0.12, 0xd8744a, 0.72, 0.71, 0.02, g, 18); [[-0.05, 0.82], [0.05, 0.84], [0, 0.89]].forEach(([x, y], i) => leafBall(k, 0.085, i === 2 ? 0x5fae62 : 0x44904e, 0.72 + x, y, 0.02 * i, g, i));
}
/** PLANTA ALTA (un ficus): maceta, tronco y copas. */
function ficus(k: O, g: O, o: O) {
  const s = o.s ?? 1, pot = CLOTHS[(o.v ?? 1) % 5]; k.cyl(0.21, 0.15, 0.34, pot, 0, 0.17, 0, g, 26); k.cyl(0.23, 0.23, 0.06, new THREE.Color(pot).multiplyScalar(0.88).getHex(), 0, 0.34, 0, g, 26); k.cyl(0.19, 0.19, 0.02, 0x5a3a24, 0, 0.365, 0, g, 24); const t = k.cyl(0.03, 0.045, 0.9, 0x8a5e3a, 0.02, 0.78, 0, g, 12); t.rotation.z = -0.05;
broadLeaves(k, g, { y0: 0.95, y1: 1.62, len: 0.5 * s, seed: Math.round(o.v ?? 1) * 5, c: 0x3f9158 });
}
/** ESTANTERÍA de bar: botellas y vasos en dos baldas con su luz. */
function bottleShelf(k: O, g: O, o: O) {
  const W = o.w ?? 1.7; [1.5, 2.02].forEach((y, r) => { k.box(W, 0.06, 0.26, 0x6e4630, 0, y, 0.12, 0.012, g); for (let i = 0; i < 9; i++) { const x = -W / 2 + 0.12 + (i * (W - 0.24)) / 8, c = [0x3f8a5a, 0x8a4a1c, 0xe8c25a, 0xc8485a, 0x5a8ab8, 0xd8d8c8][(i * 5 + r * 2 + (o.s ?? 0)) % 6], h = 0.2 + 0.07 * rnd(i * 3 + r); if (i % 4 === 3) { k.cyl(0.045, 0.035, 0.12, 0xdcebf2, x, y + 0.09, 0.13, g, 16); continue; } k.cyl(0.046, 0.046, h, c, x, y + 0.03 + h / 2, 0.13, g, 16); k.cyl(0.016, 0.03, 0.09, c, x, y + 0.07 + h, 0.13, g, 12); k.cyl(0.019, 0.019, 0.03, 0xf2e8d0, x, y + 0.13 + h, 0.13, g, 10); } });
}
const OWN: Record<string, (k: O, g: O, o: O) => void> = { big_window: bigWindow, dresser, wardrobe, console: console_, ficus, bottle_shelf: bottleShelf };

// ------------------------------------------------------------------ qué lleva cada sitio
const WALL = -3.045 /* la cara de la pared del fondo */, OUTDOORS: [RegExp, string][] = [
  [/space|\bmoon\b|orbit|planet|heaven|\bcloud|in the (?:air|sky)|sky ?div|flying|underwater|under the (?:sea|water)|bottom of|inside (?:a|the|his|her)|cemetery|graveyard|grave\b|\broof\b|\bhole|\bpit\b|volcano|dream|thought|imagin|map of|\bsplit\b/i, ""],
  [/snow|blizzard|north pole|\bice\b|ski\b/i, "snow"], [/beach|\bsand\b|shore|surf|island/i, "beach"], [/\blake\b|\bdock\b|river|fishing|canoe|\bboat|\bsea\b|ocean|\bship\b/i, ""], [/desert|cactus|canyon/i, "desert"], [/farm|barn|\bcow\b|ranch|field of|corn/i, "farm"], [/forest|woods|camp(?:ing|site|fire)?\b|mountain|\btent\b/i, "forest"],
  [/backyard|back yard|\byard\b|patio|barbecue|\bbbq\b|cookout|garden/i, "yard"], [/\bpark\b|picnic/i, "park"], [/parking|\blot\b|gas station|drive-?thr/i, "lot"], [/downtown|\bcity\b|sidewalk|avenue|plaza|square|crosswalk|taxi|\bbus\b/i, "city"], [/street|road|suburb|neighbou?rhood|porch|lawn|driveway|front door|house|mailbox|moving truck/i, "street"]];
/** Cada sitio, lo suyo, por orden de lo que más llena: pieza, dónde cae en la pantalla (de −1, el borde izquierdo, a 1), profundidad, giro y opciones. Dos o tres versiones; cada historia, la suya, y del derecho o del revés. */
const SETS: Record<string, Item[][]> = {
  yard: [[["porch_house", -0.72, -9.4], ["tree", 0.86, -6.4, 0, { s: 1.75 }], ["bunting", 0, -4.6], ["picnic", 0.7, -4.8, -0.25], ["grill", -0.74, -3.7, 0.3], ["swings", 0.42, -9.8], ["cooler", 0.78, -3.0, -0.3], ["hide_bush", -0.9, -5.6], ["kid_bike", 0.8, -3.4, 0.5], ["pine", 0.3, -13, 0, { s: 1.8 }]],
    [["cottage", 0.72, -9.0], ["tree", -0.88, -5.9, 0, { s: 1.7 }], ["bunting", 0, -4.4], ["food_spread", -0.66, -4.4, 0.2], ["grill", 0.74, -3.6, -0.3], ["slide", -0.38, -9.6], ["flower_row", 0.7, -6.0], ["cooler", -0.76, -2.9, 0.3], ["lounger", 0.86, -4.6, -0.5], ["pine", -0.25, -13, 0, { s: 1.8 }]],
    [["twin_houses", -0.5, -12], ["tree", 0.82, -6.0, 0, { s: 1.8 }], ["camper", 0.5, -10.5, 0.15], ["grill", 0.76, -3.7, -0.3], ["picnic", -0.7, -5.0, 0.2], ["hide_bush", 0.9, -5.0], ["sandbox", -0.7, -7.2], ["cooler", -0.8, -3.0, 0.3]]],
  park: [[["tree", -0.84, -5.2, 0, { s: 1.8 }], ["swings", 0.5, -10.5], ["tree", 0.88, -8.4, 0, { s: 2.0 }], ["lamp", 0.62, -4.9], ["picnic", -0.62, -7.4, 0.2], ["park_bench", 0.72, -3.8, -0.2], ["hide_bush", 0.86, -4.8], ["flower_row", -0.8, -4.2], ["trash_can", 0.85, -3.5], ["pine", 0.12, -14, 0, { s: 1.9 }]],
    [["tree", 0.84, -5.0, 0, { s: 1.8 }], ["slide", -0.5, -10.2], ["tree", -0.9, -8.2, 0, { s: 2.0 }], ["lamp", -0.62, -4.8], ["park_bench", -0.72, -3.7, 0.2], ["hide_bush", -0.88, -5.0], ["kid_bike", 0.76, -3.6, -0.5], ["flower_row", 0.76, -4.2], ["pine", -0.12, -14, 0, { s: 1.9 }]]],
  street: [[["porch_house", -0.74, -10.5], ["cottage", 0.78, -11], ["tree", 0.2, -9.4, 0, { s: 1.8 }], ["lamp", 0.72, -5.4], ["park_car", -0.82, -6.0], ["mailbox", 0.7, -3.6], ["hydrant", -0.72, -3.4], ["trash_can", 0.84, -4.4], ["hide_bush", -0.3, -8.6]],
    [["cottage", -0.74, -10.0], ["porch_house", 0.8, -11.4], ["tree", -0.18, -9.0, 0, { s: 1.8 }], ["street_sign", -0.72, -4.6], ["park_car", 0.82, -5.8], ["mailbox", -0.7, -3.5], ["kid_bike", 0.76, -3.6, -0.4], ["lamp", 0.88, -7.0], ["hide_bush", 0.3, -8.4]],
    [["twin_houses", 0.5, -12.5], ["tree", -0.84, -6.4, 0, { s: 1.8 }], ["porch_house", -0.7, -12.5], ["lamp", -0.62, -5.4], ["park_car", 0.8, -6.2], ["mailbox", 0.72, -3.6], ["hydrant", 0.8, -4.6], ["trash_can", -0.84, -3.8]]],
  city: [[["storefront", -0.66, -7.8], ["storefront", 0.76, -8.2, 0, { v: 2 }], ["lamp", 0.62, -4.8], ["hydrant", -0.74, -3.6], ["trash_can", 0.82, -3.9], ["street_sign", -0.6, -5.2], ["park_car", 0.8, -5.6]],
    [["storefront", 0.68, -7.8, 0, { v: 1 }], ["hotel_front", -0.72, -12], ["lamp", -0.62, -4.8], ["park_car", 0.82, -5.4], ["hydrant", 0.72, -3.6], ["street_sign", -0.8, -5.4], ["trash_can", -0.8, -3.8]]],
  lot: [[["storefront", 0.62, -11.5, 0, { v: 3 }], ["park_car", -0.76, -5.6], ["lamp", 0.62, -6.4], ["tree", -0.86, -10.5, 0, { s: 1.8 }], ["park_car", 0.86, -8.0], ["dumpster", -0.3, -11], ["trash_can", 0.8, -4.6]], [["storefront", -0.62, -11.5, 0, { v: 4 }], ["park_car", 0.76, -5.8], ["lamp", -0.62, -6.6], ["tree", 0.86, -10.8, 0, { s: 1.8 }], ["park_car", -0.86, -8.2], ["street_sign", 0.62, -4.8]]],
  beach: [[["palm", -0.72, -8.5, 0, { s: 1.15 }], ["umbrella", 0.7, -4.4], ["lounger", 0.74, -3.9, -0.4], ["palm", 0.84, -12, 0, { s: 1.25 }], ["lifeguard", 0.3, -10], ["sandcastle", -0.74, -3.4], ["cooler", 0.86, -3.4, -0.4]], [["palm", 0.72, -8.5, 0, { s: 1.15 }], ["umbrella", -0.7, -4.4], ["lounger", -0.74, -3.9, 0.4], ["palm", -0.84, -12, 0, { s: 1.25 }], ["lifeguard", -0.3, -10.2], ["sandcastle", 0.74, -3.5]]],
  desert: [[["cactus", -0.78, -4.8, 0, { s: 1.3 }], ["rock", 0.76, -5.2], ["cactus", 0.6, -9, 0, { s: 1.6 }], ["rock", -0.6, -8.6], ["tumbleweed", 0.7, -3.6]], [["cactus", 0.78, -5.0, 0, { s: 1.3 }], ["rock", -0.74, -5.0], ["cactus", -0.6, -9.2, 0, { s: 1.6 }], ["tumbleweed", -0.7, -3.6]]],
  farm: [[["barn", 0.66, -11], ["fence", -0.6, -6.2], ["hay", -0.76, -4.4], ["tree", -0.86, -8.8, 0, { s: 1.8 }], ["scarecrow", 0.7, -5.6]], [["barn", -0.66, -11], ["fence", 0.6, -6.2], ["hay", 0.76, -4.3], ["tree", 0.86, -8.6, 0, { s: 1.8 }], ["scarecrow", -0.7, -5.8]]],
  forest: [[["pine", -0.8, -5.0, 0, { s: 1.8 }], ["pine", 0.84, -6.2, 0, { s: 2.0 }], ["pine", -0.4, -9.4, 0, { s: 1.9 }], ["pine", 0.5, -10.4, 0, { s: 2.0 }], ["tent", -0.6, -7.6], ["rock", 0.78, -4.2], ["pine", 0.05, -13, 0, { s: 2.1 }]], [["pine", 0.8, -5.0, 0, { s: 1.8 }], ["pine", -0.84, -6.4, 0, { s: 2.0 }], ["tree", 0.4, -9.6, 0, { s: 1.9 }], ["pine", -0.5, -10.8, 0, { s: 2.0 }], ["camper", 0.5, -8.6], ["rock", -0.78, -4.0]]],
  snow: [[["pine", -0.8, -5.0, 0, { s: 1.7 }], ["cottage", 0.7, -9.6], ["snowman", 0.72, -4.6], ["pine", -0.6, -9.4, 0, { s: 1.9 }], ["snow_pile", -0.74, -3.9], ["pine", 0.1, -12, 0, { s: 1.9 }]], [["pine", 0.8, -5.0, 0, { s: 1.7 }], ["cottage", -0.7, -9.6], ["snowman", -0.72, -4.6], ["pine", 0.6, -9.4, 0, { s: 1.9 }], ["snow_pile", 0.74, -3.9]]],
  living: [[["big_window", 0.56, WALL], ["bookshelf", -0.68, -2.86, 0, { w: 1.2 }], ["lamp", 0.88, -2.45], ["ficus", -0.92, -2.5]], [["big_window", -0.56, WALL], ["fireplace", 0.66, -2.9, 0, { chimney: true }], ["lamp", -0.9, -2.45], ["ficus", 0.92, -2.5]], [["big_window", 0.5, WALL, 0, { w: 1.8 }], ["console", -0.66, -2.88], ["ficus", 0.9, -2.5], ["lamp", -0.92, -2.5]]],
  bedroom: [[["big_window", 0.56, WALL], ["wardrobe", -0.7, -2.85], ["lamp", 0.9, -2.5], ["ficus", -0.9, -2.5]], [["big_window", -0.56, WALL], ["dresser", 0.64, -2.88], ["ficus", -0.9, -2.5], ["wardrobe", 0.9, -2.85]]],
  kitchen: [[["big_window", 0.44, WALL, 0, { w: 1.25, h: 1.05, y: 1.95 }], ["fridge", -0.74, -2.75], ["stove", 0.8, -2.75], ["ficus", 0.92, -2.4]], [["big_window", -0.44, WALL, 0, { w: 1.25, h: 1.05, y: 1.95 }], ["fridge", 0.74, -2.75], ["stove", -0.8, -2.75], ["ficus", -0.92, -2.4]]],
  hall: [[["big_window", -0.6, WALL, 0, { w: 1.05, h: 1.5 }], ["coat_rack", 0.68, -2.6], ["dresser", -0.62, -2.88], ["ficus", 0.9, -2.5]], [["big_window", 0.6, WALL, 0, { w: 1.05, h: 1.5 }], ["coat_rack", -0.68, -2.6], ["dresser", 0.62, -2.88], ["ficus", -0.9, -2.5]]],
  office: [[["sky_window", 0.42, -3.0, 0, { w: 2.2, h: 1.45, wy: 2.05 }], ["bookshelf", -0.76, -2.86, 0, { w: 1.1 }], ["water_cooler", 0.84, -2.6], ["ficus", -0.9, -2.5]], [["sky_window", -0.42, -3.0, 0, { w: 2.2, h: 1.45, wy: 2.05 }], ["printer_stand", 0.72, -2.6], ["ficus", 0.9, -2.5], ["water_cooler", -0.84, -2.6]]],
  bar: [[["bottle_shelf", -0.5, WALL], ["bottle_shelf", 0.56, WALL], ["ficus", 0.9, -2.5], ["dine_table", -0.8, -2.3]], [["bottle_shelf", 0.5, WALL], ["big_window", -0.56, WALL], ["ficus", -0.9, -2.5]]],
  food: [[["big_window", 0.5, WALL, 0, { w: 1.8 }], ["ficus", -0.8, -2.5], ["dine_table", 0.8, -2.15], ["coat_rack", -0.9, -2.6]], [["big_window", -0.5, WALL, 0, { w: 1.8 }], ["ficus", 0.8, -2.5], ["dine_table", -0.8, -2.15], ["coat_rack", 0.9, -2.6]]],
  store: [[["store_shelf", -0.66, -2.9, 0, { w: 1.6 }], ["store_shelf", 0.66, -2.9, 0, { w: 1.6 }]], [["store_shelf", 0.66, -2.9, 0, { w: 1.6 }], ["display_case", -0.66, -2.7, 0, { w: 1.4 }]]],
  garage: [[["tool_wall", 0.5, -2.95], ["tire_stack", 0.8, -2.5], ["paint_cans", -0.76, -2.5]], [["workbench", -0.6, -2.75], ["tire_stack", 0.8, -2.4]]],
  hotel: [[["big_window", 0.5, WALL], ["ficus", -0.8, -2.5], ["lamp", 0.88, -2.45]], [["big_window", -0.5, WALL], ["ficus", 0.8, -2.5], ["lamp", -0.88, -2.45]]],
  school: [[["big_window", 0.55, WALL, 0, { w: 1.7, blind: true }], ["bookshelf", -0.72, -2.86, 0, { w: 1.2 }]], [["big_window", -0.55, WALL, 0, { w: 1.7, blind: true }], ["bookshelf", 0.72, -2.86, 0, { w: 1.2 }]]],
  clinic: [[["sky_window", 0.46, -3.0, 0, { w: 1.7, h: 1.3, wy: 2.05 }], ["ficus", -0.8, -2.5], ["water_cooler", 0.86, -2.6]], [["sky_window", -0.46, -3.0, 0, { w: 1.7, h: 1.3, wy: 2.05 }], ["ficus", 0.8, -2.5]]],
  police: [[["big_window", 0.56, WALL, 0, { w: 1.3, blind: true }], ["water_cooler", -0.8, -2.6], ["ficus", 0.9, -2.5]], [["big_window", -0.56, WALL, 0, { w: 1.3, blind: true }], ["bookshelf", 0.72, -2.86, 0, { w: 1.1 }], ["ficus", -0.9, -2.5]]],
  airport: [[["sky_window", 0.3, -3.0, 0, { w: 2.8, h: 1.7, wy: 2.0 }], ["ficus", -0.84, -2.5], ["trash_can", 0.86, -2.4]], [["sky_window", -0.3, -3.0, 0, { w: 2.8, h: 1.7, wy: 2.0 }], ["ficus", 0.84, -2.5]]],
  gym: [[["big_window", 0.56, WALL, 0, { w: 1.7, blind: true }], ["water_cooler", -0.8, -2.6], ["ficus", 0.9, -2.5]]],
};
/** Lo que ya trae el guion y no se repite: una casa, si ya hay casa. */
const LIKE: Record<string, RegExp> = { porch_house: /house|cottage|_home|barn|cabin|porch|facade|store|motel|hotel|moat|^tower|napkin_tower|apartment|street$/, cottage: /house|cottage|_home|barn|cabin|porch|facade|store|motel|hotel|moat|^tower|napkin_tower|apartment|street$/, twin_houses: /house|cottage|_home|barn|cabin|porch|facade|store|motel|hotel|moat|^tower|napkin_tower|apartment|street$/, camper: /house|cottage|_home|barn|cabin|porch|facade|store|motel|hotel|moat|^tower|napkin_tower|apartment|street$/, big_window: /window|glass|kitchen/, sky_window: /window|glass|kitchen/, bookshelf: /shelf|shelves|bookshelf/, fireplace: /fire/, console: /tv|console/, bed: /bed/, grill: /grill|smoker/, fridge: /fridge|kitchen/, stove: /stove|oven|kitchen/, storefront: /storefront|front$|facade|street$|_row$|market|shop/, hotel_front: /front$|facade|hotel/, bunting: /papel_row|bunting|lantern/, lamp: /^lamp$/, bottle_shelf: /bar_back/, store_shelf: /shelf|aisle/, dresser: /dresser|desk/, wardrobe: /wardrobe|closet/, park_car: /car|truck|van|taxi/, dine_table: /table|booth/ };

/** De qué sitio es: primero lo que dice el final de la frase («…, in the backyard in the evening»), que es donde lo pone siempre el guion; si no, la frase entera. */
/** Colores de casa: cada calle, los suyos. */
const HOMES = [{ c: "#f0d8a8", roof: "#a8584a", door: "#3a7a8a", shut: "#3a7a8a" }, { c: "#9cc8e0", roof: "#4f5f80", door: "#d8583a", shut: "#f4ecdc" }, { c: "#e8b4a0", roof: "#7a5560", door: "#3f8a5a", shut: "#6a4a58" }, { c: "#bcd8a4", roof: "#6a6a52", door: "#c8583a", shut: "#4a6a48" }, { c: "#f6ecd0", roof: "#58789a", door: "#d8483a", shut: "#58789a" }, { c: "#f2c46a", roof: "#8a4a3a", door: "#2f6a9a", shut: "#8a4a3a" }];
/** El ambiente que el guion le ha puesto al sitio (`amb`) también dice dónde es; "" = un sitio que no se amuebla solo (un coche, un juicio, una celda, un barco). */
const BY_AMB: Record<string, string> = { car: "", plane: "", court: "", jail: "", ship: "", cave: "", lake: "", subway: "", studio: "", stadium: "", highway: "", kitchen: "kitchen", eatery: "food", diner: "food", cafe: "food", office: "office", hospital: "clinic", waiting: "hall", airport: "airport", store: "store", bar: "bar", school: "school", gym: "gym", police: "police", park: "park" };
const HOME = new Set(["living", "bedroom", "kitchen", "hall"]), NOT_A_ROOM = /warehouse|vault|cave|tunnel|bunker|basement|cell\b|elevator|\bcar\b|truck|van\b|plane|(?:back|front) seat|at the wheel|cockpit|court\b|courtroom|jury|\bjail|prison|\bempty (?:apartment|house|room|living)|bare walls/i;
export function themeOf(p: O): string {
  const all = String(p.desc ?? ""), tail = /(?:,|^)\s*((?:in|on|at|outside|inside|by|behind|under|next to|in front of)\b[^,:]*)$/i.exec(all)?.[1] ?? "", head = /^([^:]{3,60}):/.exec(all)?.[1] ?? "" /* «the hallway: three cops with donuts…» */, amb = BY_AMB[String(p.amb ?? "")];
  if (amb !== undefined) return amb;
  if (p.indoor) { if (p.deep || p.huge || NOT_A_ROOM.test(`${head} · ${tail}`) || /(?:back|front) seat|at the wheel|\bempty (?:apartment|house|room|living)/i.test(all)) return ""; if (p.amb === "home" || p.amb === "room") { const k = [tail, head, all].map((t) => t && roomKind(t)).find((k) => k && HOME.has(k)); return k || "living"; } return roomKind(tail) || roomKind(head) || (tail && /room|office|house|\bbar\b|hall/i.test(tail) ? "" : roomKind(roomText(p))); }
  for (const t of [tail, head, all]) if (t) for (const [re, k] of OUTDOORS) if (re.test(t)) return k; return "";
}
const NIGHT = /\bnight|midnight|\b[1-5] ?a\.?m|three in the morning|dark\b|moonlit|after dark|11 ?p\.?m|10 ?p\.?m/i, LATE = new Map<string, boolean>();
/** ¿Es una historia de noche? Si lo dice más de la mitad de sus sitios, los que no dicen nada también (30-12-2026: a las tres de la mañana, en la cama de al lado, por la ventana hacía sol). */
const lateStory = (pre: string) => { let v = LATE.get(pre); if (v === undefined) { const L = SPOTS.filter((q) => q.name.startsWith(pre) && q.indoor); v = L.length > 5 && L.filter((q) => NIGHT.test(q.desc ?? "")).length >= 0.6 * L.length; LATE.set(pre, v); } return v; };
const hourOf = (p: O): View => { const t = String(p.desc ?? ""); return NIGHT.test(t) ? "night" : /sunset|evening|dusk/i.test(t) ? "sunset" : /rain|storm/i.test(t) ? "gray" : /morning|noon|\bday\b|sunny/i.test(t) || !p.indoor || !lateStory(String(p.name).slice(0, 2)) ? "day" : "night"; };
const COPIES = new WeakMap<THREE.Material, Map<string, THREE.Material>>();
/** Un tono por debajo de lo que cuenta la historia: el mismo color, más claro y menos vivo según lo lejos que está (de noche, hacia lo oscuro del cielo). Los cristales de las casas se encienden de noche (Atmos, `nightLit`). */
function soften(o: THREE.Object3D, air: THREE.Color, far: number, inside: boolean) {
  const dark = air.r * 0.2126 + air.g * 0.7152 + air.b * 0.0722 < 0.12, key = `${air.getHexString()}|${far.toFixed(2)}|${inside ? 1 : 0}`, H = { h: 0, s: 0, l: 0 };
  o.traverse((q) => { const m = q as THREE.Mesh; if (!m.isMesh || Array.isArray(m.material)) return; const a = m.material as THREE.MeshStandardMaterial; if (!a.color || a.map || a.userData.nightLit) return; const had = COPIES.get(a) ?? new Map<string, THREE.Material>(); COPIES.set(a, had); let b = had.get(key) as THREE.MeshStandardMaterial | undefined;
    if (!b) { b = a.clone(); b.onBeforeCompile = a.onBeforeCompile; b.customProgramCacheKey = a.customProgramCacheKey; b.defines = { ...(a.defines ?? {}) }; b.userData = { ...a.userData };
      if (inside) { b.color.getHSL(H, THREE.SRGBColorSpace); b.color.setHSL(H.h, H.s * 0.88, H.l + (0.62 - H.l) * 0.06, THREE.SRGBColorSpace).lerp(air, 0.06); } else if (dark) b.color.lerp(air, 0.08 + 0.3 * far);
      else { b.color.getHSL(H, THREE.SRGBColorSpace); b.color.setHSL(H.h, H.s * (0.94 - 0.3 * far), H.l + Math.max(0, 0.7 - H.l) * (0.05 + 0.3 * far), THREE.SRGBColorSpace).lerp(air, 0.02 + 0.1 * far); } had.set(key, b); } m.material = b; });
}
/** Cada malla de una pieza: su caja (para que no toque nada: un árbol no estorba por la copa a lo que hay debajo) y unos cuantos puntos suyos (para saber qué tapa en la pantalla). */
type Part = { b: THREE.Box3; P: number[] };
const boxPoints = (b: THREE.Box3) => [b.min.x, b.max.x].flatMap((x) => [b.min.y, b.max.y].flatMap((y) => [b.min.z, b.max.z].flatMap((z) => [x, y, z])));
/** La caja de una pieza sin su resplandor: el halo de la cuenta atrás (dos metros y medio) contaba como cuerpo y la pared se quedaba sin ventana, sin reloj y sin chimenea (31-12-2026). */
export const bulk = (o: O): THREE.Box3 => { const B = new THREE.Box3(), b = new THREE.Box3(); let glows = false; o.updateWorldMatrix(true, true); const walk = (q: O) => { if (q.userData.halo) { glows = true; return; } if (q.geometry?.attributes?.position) { if (q.boundingBox === null) q.computeBoundingBox(); if (!q.boundingBox && !q.geometry.boundingBox) q.geometry.computeBoundingBox(); b.copy(q.boundingBox ?? q.geometry.boundingBox); if (!b.isEmpty()) B.union(b.applyMatrix4(q.matrixWorld)); } q.children.forEach(walk); }; walk(o); return glows && !B.isEmpty() ? B : new THREE.Box3().setFromObject(o); };
function parts(o: THREE.Object3D): Part[] {
  const L: Part[] = [], V = new THREE.Vector3(); o.updateMatrixWorld(true);
  o.traverse((q) => { const m = q as THREE.Mesh; if (!m.isMesh || !m.visible || m.userData.outline || m.userData.halo) return; const g = m.geometry, at = g.attributes.position; if (!at) return; if (!g.boundingBox) g.computeBoundingBox(); if (!g.boundingBox || g.boundingBox.isEmpty()) return;
    const P: number[] = [], b = new THREE.Box3(), step = Math.max(1, Math.floor(at.count / 48)); for (let i = 0; i < at.count; i += step) { V.fromBufferAttribute(at as THREE.BufferAttribute, i).applyMatrix4(m.matrixWorld); P.push(V.x, V.y, V.z); b.expandByPoint(V); }
    if (step > 1) { const B = g.boundingBox.clone().applyMatrix4(m.matrixWorld), z = B.getSize(new THREE.Vector3()).multiplyScalar(0.04); b.expandByVector(z).intersect(B); } if (b.max.y > 0.07) L.push({ b, P }); });
  return L;
}
type Rect = [number, number, number, number, number];   // u0, v0, u1, v1, distancia
function rectOf(b: THREE.Box3, i = 0): Rect { const c = VIEW.at[Math.min(i, VIEW.at.length - 1)], r: Rect = [9, 9, -9, -9, 99]; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) { const s = seen(c, x, y, z); if (s.far < 0.3) continue; r[0] = Math.min(r[0], s.u); r[1] = Math.min(r[1], s.v); r[2] = Math.max(r[2], s.u); r[3] = Math.max(r[3], s.v); r[4] = Math.min(r[4], s.far); } return r; }
const area = (r: Rect) => Math.max(0, r[2] - r[0]) * Math.max(0, r[3] - r[1]), cut = (a: Rect, b: Rect): Rect => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3]), 0], FRAME: Rect = [-1, -1, 1, 1, 0];

/** Qué se ha puesto y qué no, con su motivo (para `tools/stage_fill.mjs`). */
export const STAGED: { site: string; theme: string; put: string[]; no: string[]; grid: string; turn: number } = { site: "", theme: "", put: [], no: [], grid: "", turn: 0 };
const NU = 18, NV = 30, CELLS = NU * NV;
/** Marca en la rejilla de la pantalla lo que ocupa una malla (el contorno de sus puntos), con su distancia. */
function mark(grid: Float32Array, P: number[], dx = 0, dz = 0, c = VIEW.at[0]) {
  const Q: [number, number][] = []; let far = 1e5; for (let i = 0; i < P.length; i += 3) { const s = seen(c, P[i] + dx, P[i + 1], P[i + 2] + dz); if (s.far < 0.4) return; far = Math.min(far, s.far); Q.push([((s.u + 1) / 2) * NU, ((s.v + 1) / 2) * NV]); } if (Q.length < 2) return;
  Q.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = (L: [number, number][]) => { const H: [number, number][] = []; for (const q of L) { while (H.length > 1 && (H[H.length - 1][0] - H[H.length - 2][0]) * (q[1] - H[H.length - 2][1]) - (H[H.length - 1][1] - H[H.length - 2][1]) * (q[0] - H[H.length - 2][0]) <= 0) H.pop(); H.push(q); } H.pop(); return H; }, H = [...half(Q), ...half([...Q].reverse())];
  const y0 = Math.min(...H.map((q) => q[1])), y1 = Math.max(...H.map((q) => q[1])); let any = false;
  for (let j = Math.max(0, Math.ceil(y0 - 0.5)); j <= Math.min(NV - 1, Math.floor(y1 - 0.5)); j++) { const y = j + 0.5; let a = 1e9, b = -1e9; H.forEach((q, i) => { const w = H[(i + 1) % H.length]; if ((q[1] <= y) === (w[1] <= y)) return; const x = q[0] + ((y - q[1]) / (w[1] - q[1])) * (w[0] - q[0]); a = Math.min(a, x); b = Math.max(b, x); }); for (let i = Math.max(0, Math.ceil(a - 0.5)); i <= Math.min(NU - 1, Math.floor(b - 0.5)); i++) { any = true; const q = j * NU + i; if (far < grid[q]) grid[q] = far; } }
  if (!any) { const i = Math.floor((Q[0][0] + Q[Q.length - 1][0]) / 2), j = Math.floor((y0 + y1) / 2); if (i >= 0 && i < NU && j >= 0 && j < NV && far < grid[j * NU + i]) grid[j * NU + i] = far; }   // más fina que una casilla
}
type Solid = { b: THREE.Box3; L: Part[] };
const moved = (b: THREE.Box3, dx: number, dz: number) => { const c = b.clone(); c.min.x += dx; c.max.x += dx; c.min.z += dz; c.max.z += dz; return c; };
/** Por dónde pasa lo que se mueve (el coche que cruza, lo que cae) en los primeros segundos del plano. */
function sweep(k: O, objs: O[]): (THREE.Box3 | null)[] {
  const was = { ...BEAT }, U = objs.map((o) => bulk(o)), first = U.map((b) => b.getSize(new THREE.Vector3()));
  try { for (const t of [0.6, 1.4, 2.4, 3.6]) { BEAT.bt = t; k.ups.forEach((u: O) => u(t)); k.s.updateMatrixWorld(true); objs.forEach((o, i) => { const b = bulk(o); if (!b.isEmpty()) U[i].union(b); }); } } catch { /* algo que necesita la voz: se queda con lo que hay quieto */ }
  Object.assign(BEAT, was); try { k.ups.forEach((u: O) => u(0)); } catch { /* igual */ } k.s.updateMatrixWorld(true);
  return U.map((b, i) => { const z = b.getSize(new THREE.Vector3()); return z.x - first[i].x > 0.5 || z.z - first[i].z > 0.5 || z.y - first[i].y > 0.8 ? b : null; });
}
/** Los que salen, con todos los sitios por los que pasan. */
const castOf = (made: { pr: unknown }[]) => made.filter((m) => (m.pr as O[])[0] === "actor").flatMap((m) => { const [, x, z, , o = {}] = m.pr as O[], h = 1.95 * (o.s ?? 1) + (o.y ?? 0), L = [[x, z]]; for (const v of o.seq ?? []) if (Array.isArray(v.to)) L.push(v.to); if (o.go) L.push([x, z + o.go * 3.5]); if (o.gox) L.push([x + o.gox * 3.5, z]); return L.map(([X, Z]) => ({ x: X as number, z: Z as number, h })); });
/** Lo que se lee o se mira de frente, y los sitios que son un decorado plano o dan la vuelta con la cámara. */
const FRONTAL = /phone|panel|page|^cal|digits|screen|crowd_sea|_world|globe|shaft|cross|dig_city|earth|tile_hand|big_eye|big_photo|news_|city_under|cloud_run|grid|finger|quiz|bracket/;
/** LA CÁMARA, DE TRES CUARTOS (30-12-2026). De los 1.641 sitios con la cámara a mano, 1.512 se miraban de frente, con la pared del fondo paralela a la pantalla: plano tras plano parecía un teatrillo. En tres de cada cuatro la
 *  cámara se va ahora un poco a un lado (de 7 a 15 grados), siempre el mismo en cada plano, y al lado que más separa a los que salen. Se queda de frente si taparía una cara, juntaría a dos, sacaría a alguien del cuadro o enseñaría
 *  dónde se acaba un decorado. `"turn": false` en el `plano` la deja como está. */
export function turnCamera(k: O, p: O, made: { pr: unknown; objs: O[] }[]): number {
  const f = k.focus as O, q = (p.props as O[]).find((w) => w[0] === "plano") as O | undefined, o = q?.[4] ?? {}; STAGED.turn = 0; if (!q || !f?.userData?.turn || q[3] || o.turn === false || (o.d ?? 6) < 2.6 || VIEW.at.some((v) => v.ry || Math.abs(v.pitch) > 0.3) || [...(o.via ?? []).map((v: O[]) => v[1]), ...(o.cuts ?? []), o.to ?? {}].some((v) => v.ry !== undefined)) return 0;
  const kinds = made.map((m) => String((m.pr as O[])[0])); if (kinds.some((w) => FRONTAL.test(w))) return 0; const still = made.filter((m) => (m.pr as O[])[0] === "actor").map((m) => { const [, x, z, , a = {}] = m.pr as O[]; return { x, z, h: (a.y ?? 0) + 1.5 * (a.s ?? 1), low: /sit|lie|crawl|kneel|bed/.test(String(a.pose ?? a.seq?.[0]?.pose ?? "")) || a.seat }; }); if (!still.length) return 0;
  const h = hash(`cam|${p.name}`); if (h % 4 === 0) return 0; const size = (o.d ?? 6) < 4.6 ? 0.2 + 0.06 * rnd(h % 881) : 0.13 + 0.07 * rnd(h % 881), side = (h >> 4) % 2 ? 1 : -1, cam = VIEW.at[0], hw = (far: number) => 0.34 / (Math.max(0.5, far) * Math.tan((VIEW.fov * Math.PI) / 360) * (1080 / 1920));
  const look = (ry: number) => { const S = still.map((a) => seen({ ...cam, ry }, a.x, a.h, a.z)); let gap = 9, sum = 0; S.forEach((a, i) => S.slice(i + 1).forEach((b) => { const g = Math.abs(a.u - b.u) / (hw(a.far) + hw(b.far)); gap = Math.min(gap, g); sum += Math.min(1.3, g); })); return { S, gap, sum, out: Math.max(...S.map((a) => Math.abs(a.u))) }; }, was = look(0);
  k.s.updateMatrixWorld(true); const solid = made.filter((m) => !["plano", "actor"].includes(String((m.pr as O[])[0]))).flatMap((m) => m.objs).map((w: O) => { const b = bulk(w); return { b, L: b.isEmpty() ? [] : parts(w), wide: b.max.x - b.min.x > 4.5 }; });
  // ¿algo entre la cámara y una cara?
  const covered = (ry: number) => { const v = { ...cam, ry }, cp = Math.cos(v.pitch), eye = new THREE.Vector3(v.x + v.d * cp * Math.sin(ry), v.y + v.d * Math.sin(v.pitch), v.z + v.d * cp * Math.cos(ry)), hit = new THREE.Vector3(); let n = 0; for (const a of still) for (const [dx, dy] of [[-0.16, 0], [0.16, 0], [0, -0.32]]) { const to = new THREE.Vector3(a.x + dx, a.h - (a.low ? 0.4 : 0) + dy, a.z), len = to.distanceTo(eye), ray = new THREE.Ray(eye, to.clone().sub(eye).normalize()); if (solid.some((w) => w.L.some((c) => { const e = ray.intersectBox(c.b, hit); return !!e && e.distanceTo(eye) < len - 0.45; }))) n++; } return n; }, cover0 = covered(0);
  // ¿se corta por un lado un letrero que se leía entero?
  const words = written(k.s).map((w) => new THREE.Box3().setFromObject(w)).filter((b) => !b.isEmpty());
  const sides = (b: THREE.Box3, ry: number) => { let m = 0; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) m = Math.max(m, Math.abs(seen({ ...cam, ry }, x, y, z).u)); return m; }, whole = words.map((b) => [b, sides(b, 0)] as const).filter((w) => w[1] <= 1), clips = (ry: number) => whole.some(([b, m]) => sides(b, ry) > Math.max(0.88, m + 0.02));
  // ¿deja fuera algo de lo que cuenta la historia (la lata que arde, el foco)?
  const flat = (b: THREE.Box3, ry: number) => { const r: Seen = [9, 9, -9, -9]; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) { const w = seen({ ...cam, ry }, x, y, z); if (w.far < 0.3) return null; r[0] = Math.min(r[0], w.u); r[1] = Math.min(r[1], w.v); r[2] = Math.max(r[2], w.u); r[3] = Math.max(r[3], w.v); } return r; };
  const props = made.filter((m) => !["plano", "actor"].includes(String((m.pr as O[])[0])) && !PLACE.test(String((m.pr as O[])[0]))).flatMap((m) => m.objs).flatMap((w: O) => { const b = hardBox(w); if (b.isEmpty() || b.max.x - b.min.x > 4) return []; const r = flat(b, 0), a = r ? seenArea(r) : 0; return r && span(r) < 1.4 && a > 0.01 ? [[b, a] as const] : []; }), drops = (ry: number) => props.some(([b, a]) => { const r = flat(b, ry); return !r || seenArea(r) < 0.8 * a; });
  // ¿se ve dónde se acaba un decorado grande?
  const edges = (ry: number) => { const v = { ...cam, ry }, G = new Float32Array(CELLS).fill(1e6); solid.forEach((w) => { if (w.wide) w.L.forEach((c) => mark(G, c.P, 0, 0, v)); }); return G; }, G0 = edges(0), bare = (ry: number) => { const G = edges(ry); let n = 0; for (let j = Math.floor(NV * 0.4); j < NV; j++) for (const i of [0, 1, NU - 2, NU - 1]) if (G0[j * NU + i] < 1e5 && G[j * NU + i] > 1e5) n++; return n; };
  let best = 0, top = -1e9; for (const s of [side, -side]) for (const m of [1, 0.62]) { const ry = s * size * m, w = look(ry); if (still.length > 1 && w.gap < Math.min(1.02, was.gap * 0.97)) continue; if (still.length === 1 && Math.abs(was.S[0].u) > 0.28 && Math.abs(w.S[0].u - was.S[0].u) > 0.12) continue; /* solo y a un lado: el otro lado es de lo que mira (la farola, la puerta) */ if (w.out > Math.max(0.74, was.out + 0.03) || covered(ry) > cover0 || clips(ry) || drops(ry) || !p.indoor && bare(ry) > 3) continue; const v = 2 * w.sum + (s === side ? 0.35 : 0) + m; if (v > top) { top = v; best = ry; } }
  if (best) { f.userData.turn(best); VIEW.at.forEach((v) => { v.ry = best; }); STAGED.turn = best; } return best;
}
/** Lo que se lee. */
const READ = /^cal|sign|board|poster|banner|screen|page|label|menu|digits|clock|note$|note_|letter|receipt|ticket|tv_|_tv$/;
/** Lo monta: cada pieza, en el hueco donde más llena sin tapar ni tocar nada. `made`: lo que ya ha puesto el guion. Devuelve cuántas ha añadido. */
export function stage(A: O, k: O, PROPS: Record<string, Put>, p: O, made: { pr: unknown; objs: O[] }[], holes: number[] = []): number {
  STAGED.site = String(p.name); STAGED.theme = ""; STAGED.put = []; STAGED.no = [];
  if (p.stage === false || !VIEW.on || !k.s?.children || VIEW.at.some((v) => Math.abs(v.pitch) > 0.42) || VIEW.at[0].d < 2.6) return 0;
  const kinds = made.map((m) => String((m.pr as O[])[0])), cast = castOf(made);
  if (!cast.length || kinds.some((w) => /^(run_world|undersea|far_sea|water|city_under|cloud_run)$|_bay$/.test(w))) return 0;   // un plano de detalle sin nadie no es un sitio; y en el agua, o con el mundo pasando al lado del coche, una farola quieta no pinta nada
  const theme = themeOf(p), sets = SETS[theme]; STAGED.theme = theme || "—"; if (!sets) return 0;
  const cam = VIEW.at[0], roads: THREE.Box3[] = []; k.s.updateMatrixWorld(true); k.s.traverse((q: O) => { if (q.userData.road) roads.push(new THREE.Box3().setFromObject(q)); });
  const outside = sceneOf(`${p.name} ${p.desc ?? ""}`, theme), pre = `${p.name}`.slice(0, 2), seed = hash(`${pre}|${theme}|${p.indoor ? `${p.wall}|${p.floor}` : ""}`), flip = rnd(seed % 997) < 0.5 ? -1 : 1, set = sets[Math.floor(rnd((seed >> 3) % 991) * sets.length)], hour = hourOf(p), air = new THREE.Color(p.indoor ? p.wall ?? "#d8ccb8" : p.horizon ?? p.sky?.[1] ?? "#cfe6f5"), front = Math.max(...cast.map((c) => c.z));
  const things = made.filter((m) => !["plano", "actor"].includes(String((m.pr as O[])[0]))).flatMap((m) => m.objs), way = sweep(k, things), solid: Solid[] = things.map((o: O, i) => ({ b: way[i] ?? bulk(o), L: way[i] ? [{ b: way[i] as THREE.Box3, P: boxPoints(way[i] as THREE.Box3) }] : parts(o) })).filter((q) => !q.b.isEmpty());
  const mineFrom = solid.length; for (const x of holes) { const b = new THREE.Box3(new THREE.Vector3(x - 0.98, 0.95, -3.3), new THREE.Vector3(x + 0.98, 2.5, -2.8)); solid.push({ b, L: [{ b, P: boxPoints(b) }] }); }   // las ventanas de la habitación, con sus cortinas: nada alto delante
  const grid = new Float32Array(CELLS).fill(1e6), bodies = cast.map((c) => new THREE.Box3(new THREE.Vector3(c.x - 0.42, 0, c.z - 0.2), new THREE.Vector3(c.x + 0.42, c.h, c.z + 0.2))), people = bodies.map((b) => rectOf(b)); solid.forEach((q) => { if (!way.includes(q.b)) q.L.forEach((w) => mark(grid, w.P)); });
  const loud = (((p.props as O[]).find((q) => q[0] === "plano")?.[4]?.depth as number | undefined) ?? 0) > 50;   // con `depth: 90` el fondo no se apaga solo (ClayDepth.calmer): se apaga pieza a pieza
  const script = new Float32Array(CELLS).fill(1e6); /* lo que trae el guion, sin la gente ni las ventanas de la habitación */ solid.slice(0, mineFrom).forEach((q) => { if (!way.includes(q.b)) q.L.forEach((w) => mark(script, w.P)); }); const tanY = Math.tan((VIEW.fov * Math.PI) / 360), cy = Math.max(0.5, Math.cos(cam.ry)); let n = 0, large = 0;
  const words = made.filter((m) => { const [w, , , , q] = m.pr as O[]; return READ.test(String(w)) || (typeof q?.t === "string" && w !== "actor") || typeof q?.text === "string"; }).flatMap((m) => m.objs).map((o: O) => bulk(o)).filter((b) => !b.isEmpty()).map((b) => rectOf(b));   // lo que se lee: ni una esquina tapada
  const body = new Float32Array(CELLS).fill(1e6); bodies.forEach((b) => { mark(body, boxPoints(b)); mark(grid, boxPoints(b)); });
  const free = () => { let q = 0, all = 1; for (let j = Math.floor(NV * 0.42); j < NV; j++) for (let i = 0; i < NU; i++) { const c = j * NU + i; if (body[c] < 1e5) continue; all++; if (grid[c] > 1e5) q++; } return q / all; };   // cuánto queda vacío de la mitad de arriba, sin contar a la gente
  const list = set.flatMap((q) => (q[0] === "big_window" ? [q, [q[0], q[1], q[2], q[3] ?? 0, { ...(q[4] ?? {}), h: 1.08, y: 1.6, low: true }] as Item] : [q])); let glass = false;   // si arriba hay cuadros, la ventana va más baja
  for (const [kind, u0, z0, ry = 0, o0 = {}] of list) {
    if (kind === "big_window" && o0.low && glass) continue; if (n - large >= (p.indoor ? 3 : 4)) break; if (holes.length && /window/.test(kind)) { STAGED.no.push(`${kind}: ya hay`); continue; } if (kinds.some((q) => (LIKE[kind] ?? new RegExp(`^${kind}$`)).test(q)) && !["tree", "pine", "palm", "cactus", "rock"].includes(kind)) { STAGED.no.push(`${kind}: ya hay`); continue; } if (!(kind in OWN) && !PROPS[kind]) continue;
    const o = { ...o0, s: o0.s, ...(kind === "big_window" ? { hour, scene: outside, seed: (seed >> 7) % 97, cloth: CLOTHS[seed % CLOTHS.length], ...o0 } : kind === "sky_window" ? { hour, ...o0 } : {}), ...(kind === "tree" ? { i: [0, 1, 4, 6, 7, 9, 10, 12, 15, 16][(seed + Math.round(z0 * 10) + 40) % 10], c: ["#5cb84a", "#4fae58", "#74b944", "#46a85c"][(seed + Math.round(u0 * 10) + 20) % 4] } : {}) /* sin manzanas del tamaño de una cabeza ni álamos */, ...(/house$|cottage/.test(kind) ? HOMES[(seed + kind.length) % HOMES.length] : {}), ...(kind in OWN && kind !== "big_window" ? { wood: WOODS[(seed >> 5) % 4], s: kind === "ficus" ? 1 : seed % 7, v: seed % 5 } : {}) };
    const put = (x: number, z: number) => { const n0 = k.s.children.length, u1 = k.ups.length; if (kind in OWN) { const g = k.group(x, 0, z); g.rotation.y = flip * ry; g.userData.kind = "prop"; lettered(kind, o, () => OWN[kind](k, g, o)); } else lettered(kind, o, () => PROPS[kind](A, k, x, z, flip * ry, o)); const objs = (k.s.children as O[]).slice(n0); return { objs, undo: () => { objs.forEach((q) => k.s.remove(q)); k.ups.length = u1; } }; };
    const probe = put(0, z0), b0 = new THREE.Box3(); probe.objs.forEach((q) => b0.expandByObject(q)); const L0 = probe.objs.flatMap((q) => parts(q)); probe.undo(); if (b0.isEmpty() || !L0.length) continue;
    const wide = b0.max.x - b0.min.x, tall = b0.max.y, big = p.indoor ? tall > 1.5 : tall > 2.4 && wide > 1.6; if (big && (large >= (p.indoor ? 2 : 4) || free() < (p.indoor ? 0.2 : 0.12))) { STAGED.no.push(`${kind}: ya está lleno`); continue; }
    const depths = p.indoor ? (/^(lamp|ficus|coat_rack|water_cooler|trash_can)$/.test(kind) ? [0, 0.4, 0.8] : [0]) : big ? [0, -1.6, -3.4, -6] : [0, -1, -2.2, -3.6], why: Record<string, number> = {}, no = (w: string) => { why[w] = (why[w] ?? 0) + 1; }; let best: { x: number; z: number; q: number } | null = null;
    for (const dz of depths) for (const du of [0, 0.14, -0.14, 0.28, -0.28, 0.42, -0.42, "otro lado", "otro lado ", " otro lado"] as (number | string)[]) {
      const other = typeof du === "string", z = z0 + dz, a = Math.max(0.3, Math.abs(u0) + (other ? (du === "otro lado" ? 0 : du === "otro lado " ? 0.2 : -0.2) : (du as number))), u = flip * (Math.sign(u0) || 1) * a * (other ? -1 : 1), far = seen(cam, axisX(cam, z), 1, z).far, x = axisX(cam, z) + (u * far * tanY * (1080 / 1920)) / cy;
      if (p.indoor && (Math.max(Math.abs(x + b0.min.x), Math.abs(x + b0.max.x)) > (p.hx ?? 5.5) - 0.15)) { no("fuera de la habitación"); continue; }
      const b = moved(b0, x, dz); if (b.max.z > front - 0.45) { no("delante de alguien"); continue; }
      const L = L0.map((q) => moved(q.b, x, dz)), r = rectOf(b), thin = r[2] - r[0] < 0.4, flat = p.indoor && b.max.z - b.min.z < 0.4, m = flat ? 0.02 : 0.1, near = (p1: THREE.Box3, q: THREE.Box3) => p1.min.x - m < q.max.x && p1.max.x + m > q.min.x && p1.min.y < q.max.y - (flat ? -0.07 : 0.03) && p1.max.y > q.min.y + (flat ? -0.07 : 0.03) && p1.min.z - m < q.max.z && p1.max.z + m > q.min.z;
      if (solid.some((q) => near(b, q.b) && q.L.some((w) => near(b, w.b) && L.some((c) => near(c, w.b)))) || cast.some((c) => L.some((q) => q.min.x < c.x + 0.45 && q.max.x > c.x - 0.45 && q.min.z < c.z + 0.4 && q.max.z > c.z - 0.4 && q.min.y < c.h))) { no("choca"); continue; }
      if (!/car$/.test(kind) && roads.some((q) => Math.min(q.max.x, b.max.x) - Math.max(q.min.x, b.min.x) > 0.05 && Math.min(q.max.z, b.max.z) - Math.max(q.min.z, b.min.z) > 0.05)) { no("en la calzada"); continue; }
      if (people.some((q) => r[4] < q[4] && area(cut(r, q)) > 0.004)) { no("delante de alguien"); continue; }
      if (thin && cast.some((c, i) => { const s = seen(cam, c.x, c.h - 0.3, c.z); return s.far < r[4] && Math.abs(s.u - (r[0] + r[2]) / 2) < 0.2 && r[3] > people[i][3] - 0.1; })) { no("sale de una cabeza"); continue; }
      if (words.some((w) => L.some((c) => { const q = rectOf(c); return q[4] < w[4] && area(cut(q, w)) > 0.0015; }))) { no("tapa un letrero"); continue; }
      const me = new Float32Array(CELLS).fill(1e6); L0.forEach((q) => mark(me, q.P, x, dz)); let on = 0, gain = 0, behind = 0, over = 0; for (let q = 0; q < CELLS; q++) if (me[q] < 1e5) { on++; if (script[q] < me[q]) behind++; else if (script[q] < 1e5) over++; if (me[q] < grid[q]) gain += grid[q] > 1e5 ? 1 : 0.25; }
      const whole = Math.max(on, (area(r) * CELLS) / 4 * 0.6); if (gain < 3 || gain < (big && !p.indoor ? 0.17 : 0.3) * whole) { no(gain < 3 ? "no se ve" : "tapada"); continue; }
      if (behind > (p.indoor ? 0.25 : big ? 0.75 : 0.6) * on) { no("tapada"); continue; } if (p.indoor ? over > 2 : over > 6 && over > 0.35 * on) { no("tapa lo del guion"); continue; }   // ni detrás de la puerta del guion ni delante de su calendario
      const q = Math.min(gain, 90) - 14 * Math.abs(a - Math.abs(u0)) - Math.abs(dz) * 1.5 - (other ? 14 : 0) - (/^(tree|pine|palm)$/.test(kind) && cast.some((c) => Math.abs(seen(cam, c.x, 1, c.z).u - u) < 0.26) ? 60 : 0) /* el tronco, de una cabeza, no */; if (!best || q > best.q) best = { x, z, q };
    }
    if (!best) { STAGED.no.push(`${kind}: ${Object.entries(why).sort((v, w) => w[1] - v[1])[0]?.[0] ?? "no cabe"}`); continue; }
    const { objs } = put(best.x, best.z), b = new THREE.Box3(); objs.forEach((q) => { b.expandByObject(q); q.userData.pieza = "fondo"; q.userData.fondo = true; q.userData.decor = true; q.userData.air = true; if (loud) soften(q, air, Math.min(1, Math.max(0, (-best!.z - 2) / 10)), !!p.indoor); });
    const L = objs.flatMap((q) => parts(q)); solid.push({ b, L }); L.forEach((q) => mark(grid, q.P)); n++; if (big) large++; if (kind === "big_window") glass = true; STAGED.put.push(kind);
  }
  STAGED.grid = Array.from({ length: NV }, (_, j) => Array.from({ length: NU }, (_v, i) => { const c = (NV - 1 - j) * NU + i; return body[c] < 1e5 ? "@" : grid[c] > 1e5 ? "." : "#"; }).join("")).join("\n");
  return n;
}
