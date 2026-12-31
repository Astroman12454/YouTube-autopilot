import * as THREE from "three";
import { BEAT } from "./Beat";
import { cartoonHand, HANDS } from "./Limbs";
import { FACES, letterOf } from "./Letters";
import { has } from "./upgrades";

/** PAPELES QUE SE LEEN (24-12-2026). «HE LEFT A NOTE» salía como un tablero de 1,75 × 2 m plantado en mitad del salón, porque el motor no tenía ningún
 *  papel: cada guion se inventaba el suyo con un cartel. Ahora es un papel de su tamaño: en el plano de detalle (`insert`) lo sostiene él con las dos
 *  manos, como en el cine cuando el público lee la carta a la vez que el personaje, y con `on` queda pegado en la nevera, la puerta o la pared.
 *    note    hoja de libreta con renglones, arrancada por abajo, letra a rotulador
 *    receipt tique estrecho con el borde en picos; cada línea «COSA $9» lleva el precio a la derecha
 *    letter  carta con membrete, sello y dos renglones de relleno; `stamp` pone el tampón rojo
 *    fine    multa amarilla con su cabecera
 *    list    lista con casillas (la línea que empieza por «x » sale tachada)
 *  La línea que empieza por «*» es la importante: más grande y en rojo. */
export type Paper = "note" | "receipt" | "letter" | "fine" | "list";
export const PAPERS: Record<Paper, { w: number; h: number; bg: string; ink: string; hot: string }> = {
  note: { w: 0.5, h: 0.62, bg: "#fff8e2", ink: "#27324f", hot: "#d6262e" }, receipt: { w: 0.4, h: 0.72, bg: "#fdfdf8", ink: "#2a2a30", hot: "#d6262e" },
  letter: { w: 0.5, h: 0.66, bg: "#fbfbf7", ink: "#23262e", hot: "#c81e28" }, fine: { w: 0.44, h: 0.66, bg: "#ffe27a", ink: "#2a2320", hot: "#c81e28" }, list: { w: 0.48, h: 0.66, bg: "#fffdf2", ink: "#27324f", hot: "#d6262e" },
};
const rnd = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7 + 3.1) * 43758.5453; return v - Math.floor(v); };
const FONT = "Montserrat, Arial";

/** Letra de rotulador: cada letra un poco girada, movida y de otro tamaño. Devuelve el ancho. */
function scrawl(c: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, color: string, seed: number, hand = true) {
  c.font = `800 ${size}px ${FONT}`; c.fillStyle = color; c.textAlign = "left"; c.textBaseline = "middle"; const W = c.measureText(s).width; let px = x - W / 2;
  if (!hand) { c.fillText(s, px, y); return W; }
  let W1 = W; if (has("clean_frame")) { const f = `"Permanent Marker", ${FONT}`; c.font = `400 ${size}px ${f}`; const w = c.measureText(s).width, q = w > 0 ? Math.min(size * 1.12, (size * W) / w) : size; c.font = `400 ${q}px ${f}`; W1 = c.measureText(s).width || W; px = x - W1 / 2; }   // a rotulador de verdad, en el mismo hueco (Letters.ts)
  [...s].forEach((ch, i) => { const w = c.measureText(ch).width; c.save(); c.translate(px + w / 2, y + (rnd(i, seed) - 0.5) * size * 0.1); c.rotate((rnd(i, seed + 5) - 0.5) * 0.17); const k = 0.95 + 0.12 * rnd(i, seed + 9); c.scale(k, k * (0.97 + 0.08 * rnd(i, seed + 2))); c.fillText(ch, -w / 2, 0); c.restore(); px += w; });
  return W1;
}
const fit = (c: CanvasRenderingContext2D, s: string, size: number, max: number) => { c.font = `800 ${size}px ${FONT}`; const w = c.measureText(s).width; return w > max ? (size * max) / w : size; };

export function paintPaper(of: Paper, text: string[], o: { title?: string; stamp?: string; seed?: number; held?: boolean } = {}): HTMLCanvasElement {
  const P = PAPERS[of], cv = document.createElement("canvas"); cv.width = 768; cv.height = Math.round((768 * P.h) / P.w); const c = cv.getContext("2d")!, W = cv.width, H = cv.height, seed = o.seed ?? 1; letterOf(cv, of === "letter" ? FACES.imprenta[0] : of === "fine" ? FACES.via[0] : null);
  c.fillStyle = P.bg; c.fillRect(0, 0, W, H);
  let top = 0.09 * H, low = 0.93 * H, hand = false;
  if (of === "note" || of === "list") { hand = true;   // renglones y margen
    c.strokeStyle = "rgba(70,125,205,0.6)"; c.lineWidth = 4; for (let y = 0.15 * H; y < H; y += 0.077 * H) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } c.strokeStyle = "rgba(214,50,60,0.65)"; c.beginPath(); c.moveTo(0.1 * W, 0); c.lineTo(0.1 * W, H); c.stroke(); }
  if (of === "receipt" || of === "fine" || of === "letter") { const head = o.title ?? { receipt: "RECEIPT", fine: "NOTICE OF FINE", letter: "OFFICIAL LETTER" }[of];
    if (of === "receipt") { scrawl(c, head, W / 2, 0.075 * H, fit(c, head, 78, W * 0.86), P.ink, 0, false); c.fillStyle = P.ink; c.setLineDash([14, 12]); c.lineWidth = 5; c.strokeStyle = P.ink; c.beginPath(); c.moveTo(0.06 * W, 0.125 * H); c.lineTo(0.94 * W, 0.125 * H); c.stroke(); c.setLineDash([]); top = 0.15 * H; low = 0.86 * H;
      for (let x = 0.14 * W, i = 0; x < 0.86 * W; i++) { const w = 4 + 11 * rnd(i, 4); c.fillRect(x, 0.885 * H, w, 0.06 * H); x += w + 4 + 8 * rnd(i, 7); } }   // código de barras
    else { c.fillStyle = of === "fine" ? P.hot : "#1f3f78"; c.fillRect(0, 0, W, 0.15 * H); const s = fit(c, head, 82, W * (of === "letter" ? 0.68 : 0.88)); scrawl(c, head, of === "letter" ? 0.6 * W : W / 2, 0.078 * H, s, "#ffffff", 0, false); top = 0.2 * H; low = 0.9 * H;
      if (of === "letter") { c.fillStyle = "#ffd23a"; c.beginPath(); c.arc(0.13 * W, 0.075 * H, 0.052 * H, 0, 7); c.fill(); c.fillStyle = "#1f3f78"; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = (i % 2 ? 0.015 : 0.036) * H; c.lineTo(0.13 * W + Math.cos(a) * r, 0.075 * H + Math.sin(a) * r); } c.fill();
        c.fillStyle = "rgba(60,66,84,0.28)"; [[0.8, 0.205], [0.66, 0.24]].forEach(([w, y]) => c.fillRect(0.1 * W, y * H, w * W, 0.014 * H)); if (!o.stamp) [[0.8, 0.86], [0.5, 0.895]].forEach(([w, y]) => c.fillRect(0.1 * W, y * H, w * W, 0.014 * H)); top = 0.27 * H; low = 0.85 * H; } } }
  if (o.stamp) low = Math.min(low, 0.71 * H);   // el tampón tiene su sitio: encima de la última línea no se leía ninguno de los dos
  const L = text.slice(0, 6), wt = L.map((s) => (s.startsWith("*") ? 1.45 : 1)), unit = (low - top) / wt.reduce((a, b) => a + b, 0); let y = top;
  L.forEach((raw, i) => { const hot = raw.startsWith("*"), done = of === "list" && /^x /i.test(raw), s = raw.replace(/^\*\s*/, "").replace(done ? /^x /i : /^$/, ""), h = unit * wt[i], color = hot ? P.hot : P.ink, cy = y + h / 2; y += h;
    const price = of === "receipt" ? /^(.*\S)\s+(-?\$?[\d.,]+[KMB]?)$/.exec(s) : null, size = Math.min(h * 0.72, hot ? 190 : 132);
    if (price) { const q = Math.min(fit(c, price[1], size, W * 0.58), fit(c, price[2], size, W * 0.32)); c.font = `800 ${q}px ${FONT}`; const a = c.measureText(price[1]).width, b = c.measureText(price[2]).width; scrawl(c, price[1], 0.06 * W + a / 2, cy, q, color, i, false); scrawl(c, price[2], 0.94 * W - b / 2, cy, q, color, i, false); return; }
    if (of === "list") { const q = fit(c, s, size, W * 0.66); c.font = `800 ${q}px ${FONT}`; const w = c.measureText(s).width, x0 = 0.24 * W, b = Math.min(64, h * 0.42); c.lineWidth = 8; c.strokeStyle = P.ink; c.strokeRect(0.125 * W, cy - b / 2, b, b); if (done) { c.strokeStyle = P.hot; c.lineWidth = 12; c.beginPath(); c.moveTo(0.125 * W + b * 0.15, cy); c.lineTo(0.125 * W + b * 0.45, cy + b * 0.35); c.lineTo(0.125 * W + b * 1.15, cy - b * 0.6); c.stroke(); }
      scrawl(c, s, x0 + w / 2, cy, q, color, i + seed, true); if (done) { c.strokeStyle = P.ink; c.lineWidth = 9; c.beginPath(); c.moveTo(x0 - 8, cy + 6); c.lineTo(x0 + w + 8, cy - 8); c.stroke(); } return; }
    const thumbs = o.held && cy > 0.64 * H && cy < 0.9 * H, q = fit(c, s, size, W * (thumbs ? 0.58 : hand ? 0.76 : 0.84)), cx = hand && !thumbs ? 0.545 * W : W / 2, w = scrawl(c, s, cx, cy, q, color, i + seed, hand);
    if (hot && hand) { c.strokeStyle = P.hot; c.lineWidth = 11; c.lineCap = "round"; c.beginPath(); c.moveTo(cx - w / 2, cy + q * 0.56); c.quadraticCurveTo(cx, cy + q * 0.46, cx + w / 2, cy + q * 0.6); c.stroke(); } });
  // luz de papel: más clara en el centro, los bordes y el pliegue de abajo un poco más oscuros (el material es plano: con las luces del sitio la tinta salía gris)
  const sh: CanvasGradient | undefined = c.createRadialGradient(W * 0.45, H * 0.4, W * 0.2, W * 0.5, H * 0.5, H * 0.75); if (sh) { sh.addColorStop(0, "rgba(120,96,60,0)"); sh.addColorStop(1, "rgba(120,96,60,0.2)"); c.fillStyle = sh; c.fillRect(0, 0, W, H); }
  if (o.stamp) { c.save(); c.translate(0.53 * W, 0.815 * H); c.rotate(-0.14); const s = fit(c, o.stamp, 112, W * 0.66); c.font = `900 ${s}px ${FONT}`; const w = c.measureText(o.stamp).width; c.globalAlpha = 0.86; c.strokeStyle = P.hot; c.lineWidth = 13; c.strokeRect(-w / 2 - 26, -s * 0.72, w + 52, s * 1.44); scrawl(c, o.stamp, 0, 4, s, P.hot, 0, false); c.restore(); }
  return cv;
}

/** La hoja: con curva de papel (los lados hacia quien lo lee, la parte de arriba vencida hacia atrás) y el borde de abajo arrancado o en picos. */
export function paperMesh(of: Paper, text: string[], o: { title?: string; stamp?: string; seed?: number; flat?: boolean; held?: boolean } = {}): THREE.Mesh {
  const P = PAPERS[of], NX = 28, NY = 18, g = new THREE.PlaneGeometry(P.w, P.h, NX, NY), p = g.attributes.position, zig = of === "receipt" ? 0.016 : of === "note" ? 0.011 : 0;
  for (let i = 0; i < p.count; i++) { const u = (p.getX(i) / P.w) * 2, v = (p.getY(i) / P.h) * 2, col = i % (NX + 1), row = Math.floor(i / (NX + 1));
    if (!o.flat) p.setZ(i, 0.03 * u * u - 0.05 * Math.max(0, v - 0.35) ** 2 + 0.006 * Math.sin(u * 5 + v * 3)); else p.setZ(i, 0.012 * Math.max(0, -v) ** 2);
    if (row === NY && zig) p.setY(i, p.getY(i) + (of === "receipt" ? (col % 2 ? zig : 0) : zig * 2 * rnd(col, o.seed ?? 1))); }
  g.computeVertexNormals(); const map = new THREE.CanvasTexture(paintPaper(of, text, o)); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, color: 0xe9e9e9 })); m.userData.texto = text.map((s) => s.replace(/^[*x] ?/i, "")).join(" "); m.userData.sign = P.w; m.userData.page = 0.45 * P.h; return m;
}

export type HandLook = { hand: number; arm: number; sleeve: number };
type Kit = { group(x: number, y: number, z: number, parent?: THREE.Object3D): THREE.Group; ball(r: number, c: number, x: number, y: number, z: number, parent?: THREE.Object3D): THREE.Mesh; cyl(a: number, b: number, h: number, c: number, x: number, y: number, z: number, parent?: THREE.Object3D, n?: number): THREE.Mesh; mesh?(g: THREE.BufferGeometry, c: number, x: number, y: number, z: number, e?: number, parent?: THREE.Object3D): THREE.Mesh; ups: ((t: number) => void)[] };
/** El papel en sus dos manos: los dedos por detrás, el pulgar por delante, y el antebrazo que baja hacia fuera de cuadro. */
export function heldPaper(k: Kit, g: THREE.Object3D, of: Paper, text: string[], look: HandLook, o: { title?: string; stamp?: string; seed?: number } = {}): THREE.Group {
  const P = PAPERS[of], h = k.group(0, 0, 0, g); h.add(paperMesh(of, text, { ...o, held: true })); const real = has("cel_look") && !!k.mesh, palms: [THREE.Object3D, number][] = [];
  // sus manos de verdad (25-12-2026: eran una bola con tres bolitas): los dedos por detrás del papel, el pulgar delante y el antebrazo con su manga
  if (real) for (const s of [-1, 1]) { const a = k.group(s * (P.w / 2 + 0.25), -P.h * 0.27 - 0.47, -0.028, h), el = k.group(0, 0, 0, a), long = look.sleeve === 0x22a39a; a.rotation.z = s * 0.49; el.rotation.x = Math.PI;
    const tube = (pts: [number, number][], c: number) => k.mesh!(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 22), c, 0, 0, 0, 0, a);
    tube([[0.074, -0.2], [0.084, 0.05], [0.074, 0.25], [0.057, 0.4], [0.054, 0.46]], look.arm); tube(long ? [[0.104, -0.3], [0.106, 0.05], [0.092, 0.3], [0.096, 0.32], [0.096, 0.375], [0.07, 0.38]] : [[0.104, -0.3], [0.11, 0.02], [0.108, 0.12], [0.114, 0.125], [0.114, 0.17], [0.08, 0.175]], look.sleeve);
    palms.push([cartoonHand(k as never, el, 0.47, look.hand, s), s]); }
  else for (const s of [-1, 1]) { const q = k.group(s * (P.w / 2 - 0.005), -P.h * 0.27, 0.02, h);
    const palm = k.ball(0.082, look.hand, s * 0.035, -0.03, -0.045, q); palm.scale.set(1, 1.12, 0.72);
    [0, 1, 2].forEach((i) => { const f = k.ball(0.03, look.hand, -s * 0.05, 0.028 - i * 0.05, -0.045, q); f.scale.set(1.7, 0.9, 0.9); });
    const th = k.ball(0.034, look.hand, -s * 0.03, 0.012, 0.03, q); th.scale.set(1.9, 0.92, 0.8); th.rotation.z = s * 0.42;
    const fore = k.cyl(0.056, 0.07, 0.42, look.arm, s * 0.15, -0.26, -0.06, q, 14); fore.rotation.z = s * 0.5; const sl = k.cyl(0.092, 0.11, 0.34, look.sleeve, s * 0.29, -0.51, -0.07, q, 16); sl.rotation.z = s * 0.5; }
  // sube a cuadro con las manos y se queda vivo: el pulso y, a los dos segundos, un tironcito de quien lo vuelve a leer
  k.ups.push(Object.assign((t: number) => { const u = Math.min(1, BEAT.bt / 0.3), c = 1.9, e = BEAT.bt > 0 && u < 1 ? 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2 : 1, again = Math.exp(-(((BEAT.bt - 1.9) / 0.09) ** 2));
    h.position.y = -0.6 * (1 - e) + 0.006 * Math.sin(t * 2.3) + 0.012 * again; h.rotation.set(-0.05 + 0.014 * Math.sin(t * 1.7), 0.02 * Math.sin(t * 1.1), 0.03 * Math.sin(t * 0.9) - 0.03); if (palms.length) { h.updateWorldMatrix(true, true); palms.forEach(([q, s]) => HANDS.get(q)?.pose({ to: "claw", palm: [-s, 0.1, 0.25] })); } }, { near: true }));
  return h;
}
