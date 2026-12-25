/** CARTAS DE LOS SITIOS (25-12-2026, repaso de los fondos uno a uno): la carta de la pizzería, del diner o de la DMV era una chapa negra con letras sobre dos palos y, cuando caía detrás
 *  del titular, se le apagaban las letras y quedaba la chapa sola. Ahora es un tablero con su marco y sus focos, con el dibujo de cada plato y el precio a la derecha; en una pared va
 *  colgado (y busca, como los demás letreros, dónde se lee), y si el titular lo tapa se va entero. */
import * as THREE from "three";
import { canvasTex, fill, INK, oval, poly, slab, stroke, type C2 } from "./WallArt";
type O = any; // eslint-disable-line @typescript-eslint/no-explicit-any

/** Dibujo de cada plato en un cuadro de 100 × 100 centrado en (0,0). */
const DISH: [RegExp, (c: C2) => void][] = [
  [/burger|combo|slider/i, (c) => { slab(c, -38, 14, 76, 20, 10, "#d8903e", 5); slab(c, -42, 2, 84, 14, 7, "#7a4424", 5); poly(c, [[-42, -4], [42, -4], [34, 8], [18, 0], [2, 9], [-14, 0], [-32, 8]], "#ffc62e", 4); slab(c, -42, -12, 84, 10, 5, "#5ab04a", 4); oval(c, 0, -12, 40, 28, "#e8a84e", 5, 0, Math.PI, Math.PI * 2); stroke(c, [[-14, -28], [-10, -30]], "#fff2d0", 5); stroke(c, [[8, -30], [12, -28]], "#fff2d0", 5); }],
  [/fries/i, (c) => { [-24, -12, 0, 12, 24].forEach((x, i) => slab(c, x - 6, -40 + (i % 2) * 9, 12, 60, 3, "#ffd23a", 4)); poly(c, [[-34, -4], [34, -4], [26, 42], [-26, 42]], "#e0302e", 5); }],
  [/shake|smoothie/i, (c) => { stroke(c, [[8, -20], [20, -48]], "#ff5a5a", 7); oval(c, 0, -18, 26, 20, "#fff6e6", 5); poly(c, [[-26, -16], [26, -16], [18, 42], [-18, 42]], "#ff9cc4", 5); oval(c, -2, -38, 7, 7, "#e0302e", 4); }],
  [/soda|cola|drink|lemonade|juice/i, (c) => { stroke(c, [[6, -26], [18, -50]], "#f4f6fa", 7); poly(c, [[-24, -22], [24, -22], [17, 42], [-17, 42]], "#e0302e", 5); slab(c, -28, -28, 56, 11, 5, "#f4f6fa", 5); oval(c, 0, 8, 11, 11, "#ffffff", 0); }],
  [/nugget/i, (c) => { oval(c, -18, 10, 24, 17, "#e8a43a", 5, 0.2); oval(c, 20, 14, 22, 16, "#d88f2e", 5, -0.2); oval(c, 2, -14, 24, 17, "#f0b450", 5, 0.1); }],
  [/nacho/i, (c) => { [[-22, 14, 0.2], [20, 16, -0.3], [0, -10, 0]].forEach(([x, y]) => poly(c, [[x, y - 26], [x + 26, y + 16], [x - 26, y + 16]], "#f2b83a", 5)); poly(c, [[-30, 14], [-10, 4], [12, 12], [30, 4], [36, 20], [14, 30], [-12, 26], [-34, 30]], "#ff8a1a", 4); }],
  [/beer/i, (c) => { c.beginPath(); c.arc(30, 8, 15, -1.4, 1.4); c.strokeStyle = INK; c.lineWidth = 15; c.stroke(); c.strokeStyle = "#f4f6fa"; c.lineWidth = 6; c.stroke(); slab(c, -30, -18, 58, 60, 7, "#f2b02a", 5); [[-22, -20, 13], [-2, -26, 15], [18, -20, 13]].forEach(([x, y, r]) => oval(c, x, y, r, r, "#fffaf0", 4)); }],
  [/donut/i, (c) => { oval(c, 0, 2, 40, 36, "#d8954a", 5); oval(c, 0, -2, 36, 31, "#ff86b8", 0); oval(c, 0, 0, 12, 10, "#2a2630", 5); [[-22, -10, "#fff"], [18, -16, "#ffd23a"], [24, 8, "#5ad0ff"], [-14, 18, "#ffd23a"], [6, 20, "#fff"]].forEach(([x, y, k]) => stroke(c, [[+x - 4, +y - 2], [+x + 4, +y + 2]], String(k), 5)); }],
  [/cupcake|muffin|\bcake/i, (c) => { poly(c, [[-26, 6], [26, 6], [19, 40], [-19, 40]], "#e8a04a", 5); oval(c, 0, 0, 32, 17, "#ff9cc4", 5); oval(c, 0, -17, 21, 14, "#ffb8d6", 5); oval(c, 0, -34, 8, 8, "#e0302e", 4); }],
  [/\bpie\b/i, (c) => { poly(c, [[-40, 14], [38, -14], [40, 16], [-36, 34]], "#c0392e", 5); poly(c, [[-42, 10], [36, -24], [46, -10], [-34, 22]], "#e8b05a", 5); }],
  [/pizza|slice|pepperoni|plain|pineapple/i, (c) => { poly(c, [[-38, -24], [38, -24], [0, 44]], "#ffd04a", 5); slab(c, -42, -36, 84, 16, 8, "#d8903e", 5); [[-14, -8, 8], [13, -10, 8], [0, 14, 8]].forEach(([x, y, r]) => oval(c, x, y, r, r, "#d6362e", 4)); }],
  [/cheese/i, (c) => { poly(c, [[-40, 26], [-40, -4], [40, -26], [40, 26]], "#ffc62e", 5); [[-18, 12, 7], [10, 2, 8], [24, 16, 5]].forEach(([x, y, r]) => oval(c, x, y, r, r, "#e8a01e", 3)); }],
  [/water/i, (c) => { slab(c, -9, -46, 18, 14, 4, "#3a86e0", 4); slab(c, -18, -34, 36, 78, 12, "#a8e0ff", 5); slab(c, -18, -6, 36, 22, 2, "#ffffff", 3); }],
  [/\bice\b/i, (c) => { slab(c, -34, -12, 40, 40, 8, "#bfeaff", 5); slab(c, -2, -26, 38, 38, 8, "#dff6ff", 5); stroke(c, [[8, -16], [18, -16]], "#ffffff", 6); }],
  [/coffee|latte|tea\b/i, (c) => { c.beginPath(); c.arc(28, 12, 12, -1.5, 1.5); c.strokeStyle = INK; c.lineWidth = 13; c.stroke(); c.strokeStyle = "#f4f6fa"; c.lineWidth = 5; c.stroke(); slab(c, -30, -8, 58, 46, 12, "#f4f6fa", 5); oval(c, -1, -8, 27, 8, "#6a3a1e", 4); [-12, 8].forEach((x) => stroke(c, [[x, -22], [x + 8, -32, x, -42]], "#d8dce4", 5)); }],
  [/hot ?dog/i, (c) => { slab(c, -42, -2, 84, 28, 14, "#e8a84e", 5); slab(c, -46, -14, 92, 20, 10, "#c8442e", 5); stroke(c, [[-34, -5], [-20, -11, -8, -5], [6, 1, 18, -5], [26, -10, 34, -5]], "#ffd23a", 5); }],
  [/taco/i, (c) => { oval(c, 0, 20, 42, 44, "#f2b83a", 5, 0, Math.PI, Math.PI * 2); [[-26, -8], [-10, -20], [8, -21], [26, -9]].forEach(([x, y], i) => oval(c, x, y, 9, 8, ["#5ab04a", "#e0302e"][i % 2], 4)); }],
  [/brisket|steak|\brib|bbq|wing|chicken|turkey/i, (c) => { oval(c, -6, 0, 38, 27, "#9a4a2a", 5, -0.2); oval(c, -10, -3, 25, 15, "#c86a42", 0, -0.2); slab(c, 24, -30, 26, 12, 6, "#fff6e6", 4); oval(c, 48, -30, 8, 8, "#fff6e6", 4); }],
  [/pancake|waffle/i, (c) => { [22, 10, -2].forEach((y) => slab(c, -40, y, 80, 13, 7, "#e0a04a", 5)); poly(c, [[-26, -4], [24, -6], [30, 8], [16, 14], [10, 4], [-10, 12], [-28, 6]], "#8a4a1e", 4); slab(c, -10, -18, 20, 14, 3, "#ffe27a", 4); }],
  [/egg/i, (c) => { oval(c, 0, 6, 42, 30, "#ffffff", 5); oval(c, 6, 2, 15, 14, "#ffb82a", 4); }],
  [/sandwich|\bsub\b|wrap/i, (c) => { poly(c, [[-40, 24], [40, 24], [0, -34]], "#f2cf96", 5); poly(c, [[-33, 10], [33, 10], [40, 22], [-40, 22]], "#5ab04a", 4); poly(c, [[-26, 0], [26, 0], [33, 10], [-33, 10]], "#ff9a9a", 4); }],
];
/** Lo que pone una carta sin texto, según el sitio. Precios y platos inventados. */
export function menuFor(place: string): string[] {
  const t = place.toLowerCase();
  if (/pizza/.test(t)) return ["MENU", "PEPPERONI $9", "PLAIN $7", "PINEAPPLE $99"];
  if (/airport|gate|terminal|flight/.test(t)) return ["SNACKS", "SANDWICH $19", "WATER $11", "ICE $6"];
  if (/taco|mexic/.test(t)) return ["MENU", "TACO $3", "NACHOS $6", "WATER $0"];
  if (/diner|pancake|breakfast/.test(t)) return ["MENU", "PANCAKES $6", "EGGS $4", "COFFEE $1"];
  if (/donut|bakery|cafe|coffee/.test(t)) return ["MENU", "DONUT $2", "COFFEE $3", "CUPCAKE $4"];
  return ["MENU", "BURGER $5", "FRIES $2", "SHAKE $3"];
}
const font = (c: C2, px: number, s: string, max: number) => { c.font = `900 ${px}px Montserrat, Arial`; const w = c.measureText(s).width; if (w > max) c.font = `900 ${(px * max) / w}px Montserrat, Arial`; return Math.min(w, max); };
/** Carta pintada: cabecera con su color, un renglón por plato con su dibujo, puntitos y el precio; sin precios, renglones centrados (y un número solo, enorme). */
function paint(c: C2, W: number, H: number, L: string[], bg: string, fg: string) {
  c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = "rgba(255,255,255,.045)"; for (let i = -2; i < 9; i++) { c.beginPath(); c.moveTo(i * 130, 0); c.lineTo(i * 130 + 46, 0); c.lineTo(i * 130 - 90, H); c.lineTo(i * 130 - 136, H); c.fill(); }
  const PRICE = /^(.*?)\s+(\$[\d.,]+)$/, head = L.length > 1 && !/\d/.test(L[0]) && L.slice(1).some((q) => /\d/.test(q)), rows = head ? L.slice(1) : L, hh = head ? Math.min(112, H * 0.26) : 0; c.textBaseline = "middle"; c.lineJoin = "round";
  if (head) { c.fillStyle = fg; c.fillRect(0, 0, W, hh); c.fillStyle = bg; c.textAlign = "center"; font(c, hh * 0.74, L[0], W * 0.8); c.fillText(L[0], W / 2, hh * 0.54); for (const x of [0.055, 0.945]) oval(c, W * x, hh / 2, 9, 9, bg, 0); }
  const big = rows.map((q) => (/^[\d#:]+$/.test(q) ? 1.7 : 1)), sum = big.reduce((a, b) => a + b, 0), y0 = hh + H * 0.03, room = H - y0 - H * 0.04; let y = y0;
  rows.forEach((q, i) => { const h = (room * big[i]) / sum, cy = y + h * 0.53, m = q.match(PRICE), dish = DISH.find(([r]) => r.test(q)); y += h; const px = Math.min(h * 0.68, 120 * big[i]); c.fillStyle = "#fffaf0";
    if (!m) { c.textAlign = "center"; c.fillStyle = big[i] > 1 || rows.length < 3 || head ? fg : "#fffaf0"; font(c, px * (big[i] > 1 ? 1.12 : 1), q, W * 0.88); c.fillText(q, W / 2, cy); return; }
    const ic = Math.min(h * 0.92, 150), x0 = dish ? ic + 26 : 34; if (dish) { c.save(); c.translate(16 + ic / 2, cy); c.scale(ic / 104, ic / 104); dish[1](c); c.restore(); }
    c.textAlign = "right"; c.fillStyle = fg; const pw = font(c, px, m[2], W * 0.28); c.fillText(m[2], W - 30, cy); c.textAlign = "left"; c.fillStyle = "#fffaf0"; const nw = font(c, px, m[1], W - 30 - pw - x0 - 40); c.fillText(m[1], x0, cy);
    c.fillStyle = "rgba(255,250,240,.5)"; for (let x = x0 + nw + 20; x < W - 30 - pw - 14; x += 22) { c.beginPath(); c.arc(x, cy + px * 0.26, 4, 0, 7); c.fill(); } });
}
void fill;
/** Tamaño de la carta según los renglones que lleva y lo lejos que está (en la pared de una sala normal, más pequeña: tiene que caber entre el titular y los muebles). */
export const menuSize = (n: number, far = true): [number, number] => (far ? [2.3, n > 2 ? 0.36 + 0.25 * n : 0.94] : [1.75, n > 2 ? 0.24 + 0.2 * n : 0.66]);
/** Tablero de carta de frente a +z con el centro en y. `hung` = colgado de la pared (con dos focos); si no, sobre dos patas con pie. */
export function menuBoard(A: O, k: O, g: O, y: number, lines: string[], bg: string, fg: string, hung: boolean, wood: boolean, far = true) {
  const [w, h] = menuSize(lines.length, far), fr = wood ? 0x8a5a34 : 0x3a4152, dk = wood ? 0x6a4226 : 0x262c3a; void A;
  k.box(w + 0.16, h + 0.16, 0.07, fr, 0, y, 0, 0.035, g); k.box(w + 0.03, h + 0.03, 0.05, dk, 0, y, 0.018, 0.012, g); for (const a of [-1, 1]) for (const b of [-1, 1]) k.ball(0.022, 0xffd98a, a * (w / 2 + 0.042), y + b * (h / 2 + 0.042), 0.036, g);
  const W = 1024, H = Math.round((W * h) / w), tex = canvasTex(`carta-${lines.join("|")}|${bg}|${fg}`, W, H, (c) => paint(c, W, H, lines, bg, fg)), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  m.position.set(0, y, 0.048); m.userData.sign = w; m.userData.texto = lines.join(" "); m.userData.plate = h / 2; g.add(m);
  if (hung) for (const s of [-1, 1]) { const q = k.group(s * w * 0.27, y + h / 2 + 0.08, 0, g); k.box(0.1, 0.05, 0.05, dk, 0, 0.02, 0.0, 0.015, q); const p = new THREE.CatmullRomCurve3([[0, 0.03, 0.02], [0, 0.1, 0.07], [0, 0.1, 0.18], [0, 0.06, 0.24]].map(([a, b, d]) => new THREE.Vector3(a, b, d))); k.mesh(new THREE.TubeGeometry(p, 16, 0.013, 8), dk, 0, 0, 0, 0.008, q);
    const c = k.mesh(new THREE.ConeGeometry(0.075, 0.09, 20, 1, true), 0xffc62e, 0, 0.045, 0.26, 0.01, q) as THREE.Mesh; c.rotation.x = 0.35; (c.material as THREE.Material).side = THREE.DoubleSide; const b = k.ball(0.034, 0xfff6c8, 0, 0.012, 0.247, q); b.castShadow = false; }
  else for (const s of [-1, 1]) { const x = s * w * 0.4, l = y - h / 2 - 0.06; k.box(0.075, l, 0.075, dk, x, l / 2, -0.01, 0.015, g); k.box(0.1, 0.06, 0.56, dk, x, 0.03, 0, 0.02, g); }
  return m;
}
