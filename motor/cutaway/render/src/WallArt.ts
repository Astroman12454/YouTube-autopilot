import * as THREE from "three";
import { fine } from "./Hd";
import { repaintable } from "./Sharp";

/** CUADROS DE SERIE (25-12-2026; Luis: «los escenarios… hasta el más mínimo detalle»). Los cuadros de las paredes eran formas lisas sin línea
 *  de tinta (dos colinas, un velero de tres triángulos, círculos de colores), que al lado de los personajes dibujados parecían de otro vídeo.
 *  Aquí están pintados como lo haría la serie: color plano, sombra en un solo tono y contorno de tinta. Todo inventado (ni obras de verdad
 *  ni personajes conocidos) y sin letras, para que no compitan con el titular. Solo se usa con `cel_look`. */
export type C2 = CanvasRenderingContext2D;
export const INK = "#1c1726";
const TAU = Math.PI * 2;
export const fill = (c: C2, col: string, lw = 6, ink = INK) => { c.fillStyle = col; c.fill(); if (lw) { c.strokeStyle = ink; c.lineWidth = lw; c.lineJoin = "round"; c.lineCap = "round"; c.stroke(); } };
export const oval = (c: C2, x: number, y: number, rx: number, ry: number, col: string, lw = 6, rot = 0, a0 = 0, a1 = TAU) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, a0, a1); fill(c, col, lw); };
export const poly = (c: C2, pts: number[][], col: string, lw = 6, ink = INK) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); fill(c, col, lw, ink); };
export const slab = (c: C2, x: number, y: number, w: number, h: number, r: number, col: string, lw = 6, ink = INK) => { c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath(); fill(c, col, lw, ink); };
export const stroke = (c: C2, pts: number[][], col = INK, lw = 6) => { c.beginPath(); pts.forEach((p, i) => (i ? (p.length > 2 ? c.quadraticCurveTo(p[0], p[1], p[2], p[3]) : c.lineTo(p[0], p[1])) : c.moveTo(p[0], p[1]))); c.strokeStyle = col; c.lineWidth = lw; c.lineCap = "round"; c.lineJoin = "round"; c.stroke(); };
const flat = (c: C2, x: number, y: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const eye = (c: C2, x: number, y: number, r = 13, look = 0) => { oval(c, x, y, r, r * 1.1, "#ffffff", 4); oval(c, x + look, y + 1, r * 0.42, r * 0.5, INK, 0); };

/** Todos sobre un lienzo de 512×384. */
const W = 512, H = 384;
type Draw = (c: C2) => void;

const lake: Draw = (c) => {
  flat(c, 0, 0, W, H, "#8fd0f0"); flat(c, 0, 0, W, 110, "#6fbfe8"); oval(c, 392, 84, 38, 38, "#ffe27a", 5);
  poly(c, [[-20, 250], [110, 78], [250, 250]], "#7d8fb8"); poly(c, [[110, 78], [74, 126], [96, 118], [112, 136], [130, 116], [150, 126]], "#ffffff", 5);
  poly(c, [[170, 250], [310, 110], [470, 250]], "#6878a4"); poly(c, [[310, 110], [280, 141], [300, 136], [314, 150], [330, 134], [346, 142]], "#ffffff", 5);
  flat(c, 0, 248, W, 136, "#3f95c8"); [[60, 280, 90], [240, 300, 120], [380, 276, 70], [120, 334, 110], [330, 346, 100]].forEach(([x, y, w]) => stroke(c, [[x, y], [x + w, y]], "#a8def4", 7));
  stroke(c, [[0, 248], [W, 248]]);
  [[36, 1.25], [92, 0.9], [452, 1.15], [500, 1.4]].forEach(([x, s]) => { flat(c, x - 5 * s, 292 - 10 * s, 10 * s, 26 * s, "#5a3a24"); for (let i = 0; i < 3; i++) poly(c, [[x - (40 - i * 8) * s, 286 - i * 30 * s], [x, 230 - i * 30 * s], [x + (40 - i * 8) * s, 286 - i * 30 * s]], ["#2c7a46", "#36904f", "#42a65c"][i], 5); });
};
const sail: Draw = (c) => {
  flat(c, 0, 0, W, H, "#ffb45a"); flat(c, 0, 0, W, 74, "#ff8f5a"); flat(c, 0, 74, W, 60, "#ffa257"); oval(c, 256, 236, 104, 104, "#fff0a8", 5);
  flat(c, 0, 236, W, 150, "#2d6aa8"); stroke(c, [[0, 236], [W, 236]]); [[150, 262, 210], [190, 290, 130], [70, 320, 120], [330, 326, 130], [214, 352, 90]].forEach(([x, y, w], i) => stroke(c, [[x, y], [x + w, y]], i < 2 ? "#ffe08a" : "#6aa8dc", 8));
  slab(c, 231, 44, 14, 190, 5, "#a8683a", 5); poly(c, [[254, 60], [254, 216], [356, 216]], "#ffffff"); poly(c, [[222, 92], [222, 216], [152, 216]], "#e8523f"); c.beginPath(); c.moveTo(150, 230); c.lineTo(362, 230); c.quadraticCurveTo(338, 274, 306, 274); c.lineTo(196, 274); c.quadraticCurveTo(166, 270, 150, 230); fill(c, "#8a4a2a");
  [[96, 96], [130, 116], [400, 90]].forEach(([x, y]) => { stroke(c, [[x - 18, y - 8], [x - 8, y - 16, x, y], [x + 8, y - 16, x + 18, y - 8]], INK, 5); });
};
/** Retrato solemne del gato de la casa: pajarita, monóculo y cara de dueño de todo. */
const cat: Draw = (c) => {
  flat(c, 0, 0, W, H, "#7a2f3f"); oval(c, 256, 210, 210, 190, "#96404f", 0); c.beginPath(); c.moveTo(110, 384); c.quadraticCurveTo(130, 268, 256, 262); c.quadraticCurveTo(382, 268, 402, 384); c.closePath(); fill(c, "#26314f"); poly(c, [[214, 266], [256, 384], [298, 266]], "#ffffff", 5);
  poly(c, [[158, 142], [150, 40], [226, 88]], "#e89a4a"); poly(c, [[354, 142], [362, 40], [286, 88]], "#e89a4a"); poly(c, [[170, 116], [166, 68], [202, 92]], "#f6c0b0", 0); poly(c, [[342, 116], [346, 68], [310, 92]], "#f6c0b0", 0);
  oval(c, 256, 176, 116, 98, "#f0a656"); [[-26, 0], [0, -6], [26, 0]].forEach(([d, y]) => stroke(c, [[256 + d, 84 + y], [256 + d * 0.7, 112 + y]], "#b8682a", 11));
  oval(c, 256, 212, 54, 38, "#fff2dc", 0); eye(c, 212, 164, 24, 2); eye(c, 300, 164, 24, -2); stroke(c, [[184, 142], [240, 146]], INK, 9); stroke(c, [[272, 146], [328, 142]], INK, 9); oval(c, 300, 164, 36, 37, "rgba(255,255,255,0.12)", 8); c.strokeStyle = "#e8c24a"; c.lineWidth = 7; c.beginPath(); c.arc(300, 164, 36, 0, TAU); c.stroke(); stroke(c, [[332, 180], [372, 240, 352, 300]], "#e8c24a", 5);
  poly(c, [[242, 196], [270, 196], [256, 210]], "#e8627a", 5); stroke(c, [[256, 210], [256, 222], [240, 236, 226, 226]], INK, 6); stroke(c, [[256, 222], [272, 236, 286, 226]], INK, 6);
  [[-1, 200], [-1, 216], [1, 200], [1, 216]].forEach(([s, y]) => stroke(c, [[256 + s * 60, y], [256 + s * 136, y + (y > 210 ? 12 : -8)]], INK, 4));
  poly(c, [[256, 284], [204, 258], [204, 312]], "#e23a4a"); poly(c, [[256, 284], [308, 258], [308, 312]], "#e23a4a"); oval(c, 256, 285, 14, 15, "#b8242e", 5);
};
const cow: Draw = (c) => {
  flat(c, 0, 0, W, H, "#a4dcf4"); [[90, 70, 1], [390, 54, 0.8]].forEach(([x, y, s]) => { c.beginPath(); c.arc(x - 34 * s, y + 8 * s, 24 * s, Math.PI * 0.5, Math.PI * 1.5); c.arc(x, y - 12 * s, 32 * s, Math.PI, TAU); c.arc(x + 36 * s, y + 8 * s, 24 * s, Math.PI * 1.5, Math.PI * 0.5); c.closePath(); fill(c, "#ffffff", 5); });
  c.beginPath(); c.moveTo(-10, 230); c.quadraticCurveTo(150, 150, 330, 226); c.quadraticCurveTo(430, 190, 530, 220); c.lineTo(530, 400); c.lineTo(-10, 400); c.closePath(); fill(c, "#8fd06a"); c.beginPath(); c.moveTo(-10, 316); c.quadraticCurveTo(240, 262, 530, 322); c.lineTo(530, 400); c.lineTo(-10, 400); c.closePath(); fill(c, "#6cba52");
  [[176, 268], [212, 274], [300, 274], [334, 268]].forEach(([x, y]) => slab(c, x, y, 22, 66, 6, "#ffffff", 5)); slab(c, 160, 176, 204, 112, 46, "#ffffff"); oval(c, 218, 214, 30, 24, "#33303c", 0); oval(c, 300, 246, 34, 22, "#33303c", 0); stroke(c, [[164, 206], [132, 236, 140, 280]], INK, 7); oval(c, 140, 286, 9, 14, "#33303c", 0);
  oval(c, 330, 172, 15, 9, "#f2c0b0", 5, -0.6); oval(c, 424, 168, 15, 9, "#f2c0b0", 5, 0.6); slab(c, 338, 132, 78, 92, 30, "#ffffff"); slab(c, 332, 190, 90, 48, 22, "#f6b8b8"); oval(c, 360, 212, 5, 7, INK, 0); oval(c, 394, 212, 5, 7, INK, 0); eye(c, 362, 164, 13, 3); eye(c, 394, 164, 13, 3); poly(c, [[344, 134], [336, 110], [358, 128]], "#f0dfb0", 5); poly(c, [[410, 134], [418, 110], [396, 128]], "#f0dfb0", 5);
  [[70, 344], [440, 350], [250, 360]].forEach(([x, y], i) => { oval(c, x, y, 13, 13, ["#ffffff", "#ffd23a", "#ff9ac0"][i], 4); oval(c, x, y, 5, 5, i === 1 ? "#e8862a" : "#ffd23a", 0); });
};
const fruit: Draw = (c) => {
  flat(c, 0, 0, W, H, "#4a7a6a"); oval(c, 250, 150, 220, 130, "#57897a", 0); flat(c, 0, 274, W, 110, "#a8683a"); stroke(c, [[0, 274], [W, 274]]); [306, 344].forEach((y) => stroke(c, [[0, y], [W, y]], "#8a5230", 6));
  oval(c, 256, 316, 160, 20, "#7a4628", 0); [[196, 158, 42, "#d8342e"], [270, 142, 46, "#f2962a"], [330, 172, 38, "#8cc63a"]].forEach(([x, y, r, col]) => { oval(c, x as number, y as number, r as number, (r as number) * 0.96, col as string); oval(c, (x as number) - 13, (y as number) - 15, 9, 6, "rgba(255,255,255,0.65)", 0, -0.6); });
  stroke(c, [[196, 118], [200, 96, 214, 88]], "#5a3a24", 8); oval(c, 226, 94, 18, 9, "#4aa850", 5, -0.4); c.beginPath(); c.moveTo(128, 178); c.quadraticCurveTo(160, 250, 268, 226); c.quadraticCurveTo(180, 214, 150, 160); c.closePath(); fill(c, "#ffd93a"); [[386, 190], [404, 214], [378, 216], [396, 238], [370, 242]].forEach(([x, y]) => oval(c, x, y, 16, 16, "#8a4ac0", 5));
  c.beginPath(); c.moveTo(116, 214); c.lineTo(400, 214); c.quadraticCurveTo(384, 312, 300, 316); c.lineTo(216, 316); c.quadraticCurveTo(130, 312, 116, 214); c.closePath(); fill(c, "#e8f0f6"); stroke(c, [[134, 246], [382, 246]], "#5a9ad0", 11);
};
const desert: Draw = (c) => {
  flat(c, 0, 0, W, H, "#3a3a78"); flat(c, 0, 150, W, 120, "#5a4a8a"); oval(c, 382, 92, 46, 46, "#fff4c8", 5); oval(c, 366, 80, 9, 7, "#e8d8a0", 0); oval(c, 396, 106, 12, 9, "#e8d8a0", 0); [[60, 60], [130, 104], [214, 50], [290, 120], [470, 190], [90, 160]].forEach(([x, y]) => { stroke(c, [[x - 8, y], [x + 8, y]], "#fff4c8", 4); stroke(c, [[x, y - 8], [x, y + 8]], "#fff4c8", 4); });
  poly(c, [[-10, 262], [60, 262], [84, 190], [170, 190], [196, 262], [530, 262], [530, 400], [-10, 400]], "#8a4a5a"); c.beginPath(); c.moveTo(-10, 300); c.quadraticCurveTo(200, 250, 530, 304); c.lineTo(530, 400); c.lineTo(-10, 400); c.closePath(); fill(c, "#d88a4a");
  slab(c, 238, 128, 46, 200, 23, "#4a9a5a"); c.beginPath(); c.moveTo(240, 236); c.lineTo(206, 236); c.quadraticCurveTo(180, 236, 180, 210); c.lineTo(180, 176); c.quadraticCurveTo(196, 156, 212, 176); c.lineTo(212, 204); c.lineTo(240, 204); fill(c, "#4a9a5a"); c.beginPath(); c.moveTo(282, 262); c.lineTo(320, 262); c.quadraticCurveTo(344, 262, 344, 236); c.lineTo(344, 200); c.quadraticCurveTo(328, 180, 312, 200); c.lineTo(312, 230); c.lineTo(282, 230); fill(c, "#4a9a5a");
  [[252, 160], [270, 190], [254, 226], [270, 262], [254, 294]].forEach(([x, y]) => stroke(c, [[x - 5, y - 5], [x + 5, y + 5]], "#d8f0c0", 4)); oval(c, 261, 124, 15, 11, "#ff7aa8", 5); oval(c, 404, 322, 30, 18, "#b0683a", 5);
};
/** Retrato real de un perrito caliente (con corona). */
const hotdog: Draw = (c) => {
  flat(c, 0, 0, W, H, "#2d4a86"); oval(c, 256, 196, 206, 160, "#3c5d9e", 0); poly(c, [[-10, -10], [120, -10], [44, 170], [-10, 400]], "#a8283a"); poly(c, [[522, -10], [392, -10], [468, 170], [522, 400]], "#a8283a"); stroke(c, [[86, -10], [30, 180]], "#7a1a2a", 7); stroke(c, [[426, -10], [482, 180]], "#7a1a2a", 7);
  slab(c, 172, 120, 168, 226, 80, "#e8b06a"); slab(c, 204, 88, 104, 270, 52, "#c8502e"); c.beginPath(); c.moveTo(256, 224); for (let i = 0; i < 5; i++) c.lineTo(256 + (i % 2 ? -26 : 26), 240 + i * 22); c.strokeStyle = INK; c.lineWidth = 22; c.lineJoin = "round"; c.lineCap = "round"; c.stroke(); c.strokeStyle = "#ffd23a"; c.lineWidth = 12; c.stroke();
  eye(c, 236, 156, 17, 2); eye(c, 278, 156, 17, 2); stroke(c, [[232, 192], [256, 214, 282, 190]], INK, 7); stroke(c, [[218, 134], [246, 130]], INK, 6); stroke(c, [[268, 130], [296, 134]], INK, 6);
  poly(c, [[208, 100], [200, 36], [230, 66], [256, 26], [282, 66], [312, 36], [304, 100]], "#ffd23a"); [[256, 78, "#e23a4a"], [226, 84, "#3aa0e8"], [286, 84, "#3aa0e8"]].forEach(([x, y, col]) => oval(c, x as number, y as number, 8, 8, col as string, 4));
};
const duck: Draw = (c) => {
  flat(c, 0, 0, W, H, "#bfe6ee"); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) stroke(c, [[i * 96 - 10, j * 74], [i * 96 + 86, j * 74]], "#a4d6e2", 5); flat(c, 0, 268, W, 120, "#5ab4e0"); stroke(c, [[0, 268], [60, 252, 120, 268], [180, 284, 240, 268], [300, 252, 360, 268], [420, 284, 520, 268]], INK, 6);
  c.beginPath(); c.moveTo(150, 226); c.quadraticCurveTo(150, 316, 268, 316); c.quadraticCurveTo(392, 316, 398, 200); c.quadraticCurveTo(350, 236, 304, 214); c.lineTo(180, 214); c.closePath(); fill(c, "#ffd93a"); oval(c, 214, 156, 76, 72, "#ffd93a"); c.beginPath(); c.moveTo(250, 250); c.quadraticCurveTo(308, 226, 350, 250); c.quadraticCurveTo(318, 296, 262, 282); c.closePath(); fill(c, "#f2b82a", 5);
  poly(c, [[146, 158], [92, 172], [150, 190]], "#f2862a"); eye(c, 186, 138, 16, -3); oval(c, 234, 120, 20, 10, "rgba(255,255,255,0.6)", 0, 0.5); [[70, 92, 16], [104, 60, 11], [420, 96, 20], [452, 140, 12], [384, 60, 10]].forEach(([x, y, r]) => { oval(c, x, y, r, r, "rgba(255,255,255,0.55)", 4); });
};
/** OCHO MÁS (1-1-2027): el mismo barquito colgaba en 105 salones. */
const puff = (c: C2, x: number, y: number, k: number, col = "#ffffff") => { c.beginPath(); c.arc(x - 34 * k, y + 8 * k, 24 * k, Math.PI * 0.5, Math.PI * 1.5); c.arc(x, y - 12 * k, 32 * k, Math.PI, TAU); c.arc(x + 36 * k, y + 8 * k, 24 * k, Math.PI * 1.5, Math.PI * 0.5); c.closePath(); fill(c, col, 5); };
const curve = (c: C2, pts: number[][], col: string, lw = 6) => { c.beginPath(); pts.forEach((p, i) => (!i ? c.moveTo(p[0], p[1]) : p.length > 4 ? c.bezierCurveTo(p[0], p[1], p[2], p[3], p[4], p[5]) : p.length > 2 ? c.quadraticCurveTo(p[0], p[1], p[2], p[3]) : c.lineTo(p[0], p[1]))); c.closePath(); fill(c, col, lw); };
const lighthouse: Draw = (c) => {
  flat(c, 0, 0, W, H, "#a6dff2"); flat(c, 0, 0, W, 92, "#86cdea"); puff(c, 96, 84, 1.05); puff(c, 236, 132, 0.66); flat(c, 0, 262, W, 130, "#2f86c0"); stroke(c, [[0, 262], [W, 262]]); [[30, 296, 90], [150, 326, 110], [44, 356, 76], [214, 286, 60]].forEach(([x, y, w]) => stroke(c, [[x, y], [x + w * 0.25, y - 9, x + w * 0.5, y], [x + w * 0.75, y - 9, x + w, y]], "#9fdcf4", 6));
  curve(c, [[262, 400], [276, 318, 322, 304], [352, 268, 412, 276], [486, 268, 530, 330], [530, 400]], "#8a7a68"); stroke(c, [[330, 330], [366, 316]], "#6c5e50", 7); stroke(c, [[420, 340], [470, 326]], "#6c5e50", 7); curve(c, [[300, 318], [350, 262, 420, 274], [470, 262, 512, 312], [420, 300, 300, 318]], "#6fb95e");
  poly(c, [[356, 286], [374, 112], [440, 112], [458, 286]], "#ffffff"); [[0.16, 0.34], [0.52, 0.7]].forEach(([q, r]) => { const y = (u: number) => 112 + 174 * u, l = (u: number) => 374 - 18 * u, e = (u: number) => 440 + 18 * u; poly(c, [[l(q), y(q)], [e(q), y(q)], [e(r), y(r)], [l(r), y(r)]], "#e0483a", 5); }); slab(c, 394, 236, 26, 50, 12, "#4a3428", 5); slab(c, 362, 98, 90, 16, 5, "#3a4a6a", 5); slab(c, 384, 58, 46, 42, 4, "#ffe27a", 5); stroke(c, [[407, 60], [407, 98]], INK, 4); curve(c, [[374, 60], [407, 18], [440, 60]], "#e0483a");
};
const balloon: Draw = (c) => {
  flat(c, 0, 0, W, H, "#ffd7a2"); flat(c, 0, 0, W, 120, "#ffbf86"); flat(c, 0, 120, W, 70, "#ffcb92"); puff(c, 92, 70, 0.9, "#fff1dc"); puff(c, 436, 190, 0.7, "#fff1dc"); curve(c, [[-10, 292], [120, 214, 262, 286], [400, 220, 530, 290], [530, 400], [-10, 400]], "#8f86b8"); curve(c, [[-10, 330], [150, 272, 300, 326], [420, 286, 530, 336], [530, 400], [-10, 400]], "#6fb36a"); [[60, 352], [150, 344], [410, 350], [470, 360]].forEach(([x, y]) => { slab(c, x - 4, y + 14, 8, 14, 2, "#6a4a30", 4); oval(c, x, y, 15, 18, "#3f8a4e", 5); });
  const X = 262, Y = 128; c.beginPath(); c.moveTo(X - 34, Y + 104); c.bezierCurveTo(X - 62, Y + 64, X - 104, Y + 44, X - 104, Y - 8); c.bezierCurveTo(X - 104, Y - 76, X - 52, Y - 108, X, Y - 108); c.bezierCurveTo(X + 52, Y - 108, X + 104, Y - 76, X + 104, Y - 8); c.bezierCurveTo(X + 104, Y + 44, X + 62, Y + 64, X + 34, Y + 104); c.closePath(); c.save(); fill(c, "#e84f3c"); c.clip(); [[-104, -62, "#2f9a9a"], [-62, -22, "#ffd04a"], [22, 62, "#ffd04a"], [62, 104, "#2f9a9a"]].forEach(([a, b, col]) => { const q = (x: number, y: number) => X + x * (y < -60 ? 0.62 : y > 50 ? 0.5 : 1); c.beginPath(); c.moveTo(X, Y - 110); c.quadraticCurveTo(q(a as number, 0) * 1, Y - 84, X + (a as number), Y - 6); c.quadraticCurveTo(X + (a as number) * 0.92, Y + 50, X + (a as number) * 0.36, Y + 108); c.lineTo(X + (b as number) * 0.36, Y + 108); c.quadraticCurveTo(X + (b as number) * 0.92, Y + 50, X + (b as number), Y - 6); c.quadraticCurveTo(q(b as number, 0) * 1, Y - 84, X, Y - 110); c.closePath(); fill(c, col as string, 4); }); c.restore();
  c.beginPath(); c.moveTo(X - 34, Y + 104); c.bezierCurveTo(X - 62, Y + 64, X - 104, Y + 44, X - 104, Y - 8); c.bezierCurveTo(X - 104, Y - 76, X - 52, Y - 108, X, Y - 108); c.bezierCurveTo(X + 52, Y - 108, X + 104, Y - 76, X + 104, Y - 8); c.bezierCurveTo(X + 104, Y + 44, X + 62, Y + 64, X + 34, Y + 104); c.closePath(); c.strokeStyle = INK; c.lineWidth = 6; c.stroke(); [[-30, -22], [30, 22], [-8, -8], [8, 8]].forEach(([a, b]) => stroke(c, [[X + a, Y + 106], [X + b, Y + 142]], INK, 4)); slab(c, X - 30, Y + 140, 60, 42, 8, "#a8683a"); stroke(c, [[X - 28, Y + 160], [X + 28, Y + 160]], "#7a4628", 5); slab(c, X - 34, Y + 134, 68, 12, 5, "#c98a50", 5);
  oval(c, 436, 92, 24, 28, "#4a7ac8", 5); slab(c, 428, 130, 16, 12, 3, "#a8683a", 4); stroke(c, [[424, 116], [430, 130]], INK, 3); stroke(c, [[448, 116], [442, 130]], INK, 3);
};
const barn: Draw = (c) => {
  flat(c, 0, 0, W, H, "#bfe8f6"); oval(c, 88, 78, 40, 40, "#ffe27a", 5); puff(c, 236, 66, 0.9); curve(c, [[-10, 232], [140, 176, 280, 226], [420, 186, 530, 222], [530, 400], [-10, 400]], "#9ad47a"); curve(c, [[-10, 300], [256, 262, 530, 300], [530, 400], [-10, 400]], "#e8c45a"); for (let i = 0; i < 9; i++) stroke(c, [[20 + i * 60, 392], [66 + i * 47, 316]], "#c89a34", 7);
  slab(c, 372, 118, 62, 176, 8, "#c8d0da"); oval(c, 403, 118, 31, 26, "#8a96a8", 6, 0, Math.PI, TAU); [160, 204, 248].forEach((y) => stroke(c, [[374, y], [432, y]], "#98a4b4", 5)); poly(c, [[168, 296], [168, 178], [206, 118], [264, 92], [322, 118], [360, 178], [360, 296]], "#d8443a"); stroke(c, [[150, 190], [200, 108], [264, 76], [328, 108], [378, 190]], INK, 22); stroke(c, [[150, 190], [200, 108], [264, 76], [328, 108], [378, 190]], "#f4efe4", 11);
  slab(c, 214, 200, 100, 96, 3, "#b8342c", 5); [[[216, 202], [312, 294]], [[312, 202], [216, 294]], [[264, 200], [264, 296]]].forEach((L) => stroke(c, L, "#f4efe4", 8)); stroke(c, [[214, 200], [314, 200], [314, 296], [214, 296], [214, 200]], "#f4efe4", 8); slab(c, 242, 132, 44, 40, 3, "#4a2a28", 5); stroke(c, [[242, 152], [286, 152]], "#f4efe4", 5); stroke(c, [[264, 132], [264, 172]], "#f4efe4", 5);
  [[24, 0], [76, 0], [128, 0], [456, 0], [498, 0]].forEach(([x]) => slab(c, x, 268, 12, 50, 3, "#f4efe4", 4)); stroke(c, [[18, 282], [148, 282]], INK, 13); stroke(c, [[18, 282], [148, 282]], "#f4efe4", 6); stroke(c, [[446, 282], [512, 282]], INK, 13); stroke(c, [[446, 282], [512, 282]], "#f4efe4", 6);
};
const whale: Draw = (c) => {
  flat(c, 0, 0, W, H, "#bfe9f0"); oval(c, 420, 74, 36, 36, "#ffe27a", 5); puff(c, 96, 78, 0.85); flat(c, 0, 210, W, 180, "#2a8ab8"); stroke(c, [[0, 210], [W, 210]]);
  curve(c, [[96, 236], [110, 142, 226, 138], [352, 136, 392, 214], [412, 196, 420, 166], [396, 158, 388, 126], [420, 122, 436, 146], [446, 118, 482, 116], [482, 148, 452, 166], [458, 250, 388, 284], [320, 316, 210, 312], [110, 306, 96, 236]], "#3f6ab0"); c.save(); c.beginPath(); c.moveTo(98, 244); c.quadraticCurveTo(210, 284, 330, 262); c.quadraticCurveTo(300, 316, 210, 312); c.quadraticCurveTo(112, 306, 98, 244); c.closePath(); fill(c, "#e6f2f6", 5); c.restore(); [[140, 262, 150, 294], [176, 270, 184, 306], [214, 274, 220, 310], [252, 273, 256, 306]].forEach(([x, y, z, w]) => stroke(c, [[x, y], [z, w]], "#9fb8c8", 5));
  eye(c, 156, 214, 16, -2); stroke(c, [[104, 240], [126, 256, 150, 246]], INK, 6); oval(c, 186, 236, 15, 9, "#e88a9a", 0); curve(c, [[262, 262], [268, 316, 318, 318], [314, 276, 300, 256]], "#32558f"); stroke(c, [[226, 136], [226, 92]], "#ffffff", 11); stroke(c, [[226, 96], [196, 60, 172, 92]], INK, 17); stroke(c, [[226, 96], [256, 60, 280, 92]], INK, 17); stroke(c, [[226, 130], [226, 94], [196, 60, 172, 92]], "#eafaff", 9); stroke(c, [[226, 130], [226, 94], [256, 60, 280, 92]], "#eafaff", 9);
  [[-10, 330], [118, 352], [330, 336], [420, 300]].forEach(([x, y]) => stroke(c, [[x, y], [x + 24, y - 14, x + 48, y], [x + 72, y - 14, x + 96, y]], "#8ad4ea", 7));
};
const sunflowers: Draw = (c) => {
  flat(c, 0, 0, W, H, "#e8c27a"); oval(c, 256, 168, 214, 156, "#f0d294", 0); flat(c, 0, 300, W, 90, "#8a5a8a"); stroke(c, [[0, 300], [W, 300]]); oval(c, 260, 340, 112, 16, "#6e446e", 0);
  [[214, 226, 168, 140], [262, 226, 262, 104], [306, 226, 354, 156]].forEach(([a, b, d, e]) => { stroke(c, [[a, b], [(a + d) / 2 + 6, (b + e) / 2, d, e]], INK, 17); stroke(c, [[a, b], [(a + d) / 2 + 6, (b + e) / 2, d, e]], "#4a9a4a", 9); }); oval(c, 214, 190, 30, 12, "#5ab05a", 5, 0.7); oval(c, 318, 196, 30, 12, "#5ab05a", 5, -0.8);
  ([[160, 126, 1, 0], [264, 90, 1.14, 0.2], [362, 146, 0.92, 0.1]] as const).forEach(([x, y, k, r]) => { for (let i = 0; i < 12; i++) { const a = r + (i * TAU) / 12; oval(c, x + Math.cos(a) * 42 * k, y + Math.sin(a) * 42 * k, 24 * k, 12 * k, i % 2 ? "#ffc72e" : "#ffb01e", 5, a); } oval(c, x, y, 29 * k, 29 * k, "#7a4424"); [[-9, -6], [7, -9], [10, 7], [-5, 9]].forEach(([p, q]) => oval(c, x + p * k, y + q * k, 3.4, 3.4, "#4e2a16", 0)); });
  curve(c, [[198, 222], [322, 222], [314, 246], [346, 286, 318, 334], [202, 334], [174, 286, 206, 246]], "#e8f2f8"); stroke(c, [[190, 280], [224, 264, 258, 280], [292, 296, 328, 280]], "#3f7ac0", 11); slab(c, 190, 212, 140, 20, 8, "#3f7ac0", 5); oval(c, 210, 300, 7, 20, "#ffffff", 0);
};
const flamingo: Draw = (c) => {
  flat(c, 0, 0, W, H, "#7fd0c0"); oval(c, 256, 176, 190, 150, "#9ee0d0", 0); flat(c, 0, 306, W, 90, "#3aa0b0"); stroke(c, [[0, 306], [W, 306]]); [[24, 1], [488, -1]].forEach(([x, d]) => { [[0.2, 150], [0.62, 138], [1.08, 120]].forEach(([a, L]) => { const X = x + d * Math.cos(a) * L, Y = 90 + Math.sin(a) * L; c.beginPath(); c.moveTo(x - d * 40, 60); c.quadraticCurveTo(x + d * 30, 40 + 40 * a, X, Y); c.quadraticCurveTo(x - d * 4, 96 + 56 * a, x - d * 40, 60); fill(c, "#2f9a68", 5); }); });
  stroke(c, [[250, 256], [250, 340]], INK, 15); stroke(c, [[250, 256], [250, 340]], "#f07a98", 7); stroke(c, [[284, 250], [318, 288], [256, 300]], INK, 15); stroke(c, [[284, 250], [318, 288], [256, 300]], "#f07a98", 7); curve(c, [[196, 214], [214, 158, 290, 168], [352, 176, 384, 232], [330, 232, 318, 254], [262, 286, 220, 262], [190, 244, 196, 214]], "#f58aa8"); curve(c, [[238, 206], [292, 188, 346, 222], [304, 246, 262, 240], [236, 230, 238, 206]], "#e8648a", 5);
  stroke(c, [[214, 222], [150, 176, 186, 126], [214, 92, 196, 74]], INK, 35); stroke(c, [[214, 222], [150, 176, 186, 126], [214, 92, 196, 74]], "#f58aa8", 24); oval(c, 184, 74, 32, 27, "#f58aa8"); stroke(c, [[206, 86], [201, 100]], "#f58aa8", 24); curve(c, [[160, 66], [120, 74, 124, 112], [142, 100, 164, 92]], "#fff0d8", 5); curve(c, [[128, 92], [121, 106, 124, 113], [142, 104, 148, 98]], INK, 3); eye(c, 182, 68, 9, -1);
  oval(c, 250, 344, 46, 9, "#8ad8e0", 4); [[60, 340], [360, 352], [420, 332]].forEach(([x, y]) => stroke(c, [[x, y], [x + 60, y]], "#8ad8e0", 7));
};
const owl: Draw = (c) => {
  flat(c, 0, 0, W, H, "#3a3070"); flat(c, 0, 210, W, 180, "#4a3c84"); oval(c, 390, 96, 58, 58, "#fff0b8", 5); oval(c, 372, 82, 12, 9, "#ecd88e", 0); oval(c, 410, 116, 16, 12, "#ecd88e", 0); [[60, 62], [136, 40], [88, 150], [470, 210], [300, 44], [44, 232]].forEach(([x, y]) => { stroke(c, [[x - 8, y], [x + 8, y]], "#fff0b8", 4); stroke(c, [[x, y - 8], [x, y + 8]], "#fff0b8", 4); });
  stroke(c, [[-10, 326], [190, 300], [520, 322]], INK, 40); stroke(c, [[-10, 326], [190, 300], [520, 322]], "#7a5038", 28); [[90, 288, -0.5], [404, 292, 0.5], [452, 296, 0.2]].forEach(([x, y, r]) => oval(c, x, y, 26, 11, "#5aa868", 5, r));
  poly(c, [[168, 128], [160, 62], [214, 96]], "#9a6a3e"); poly(c, [[312, 128], [320, 62], [266, 96]], "#9a6a3e"); oval(c, 240, 202, 88, 104, "#a8764a"); oval(c, 240, 238, 54, 62, "#ecd0a0", 5); [[212, 214], [240, 220], [268, 214], [226, 242], [254, 242], [240, 264]].forEach(([x, y]) => stroke(c, [[x - 9, y - 4], [x, y + 8, x + 9, y - 4]], "#a8764a", 5)); curve(c, [[160, 176], [128, 232, 168, 282], [186, 232, 176, 184]], "#85592f"); curve(c, [[320, 176], [352, 232, 312, 282], [294, 232, 304, 184]], "#85592f");
  [[204, 150], [276, 150]].forEach(([x, y]) => { oval(c, x, y, 38, 38, "#ffe9b0"); oval(c, x, y, 21, 22, INK, 0); oval(c, x - 7, y - 8, 7, 7, "#ffffff", 0); }); poly(c, [[228, 166], [252, 166], [240, 190]], "#f2a03a", 5); [[204, 302], [222, 306], [258, 306], [276, 302]].forEach(([x, y]) => oval(c, x, y, 8, 13, "#f2a03a", 4));
};
const rocket: Draw = (c) => {
  flat(c, 0, 0, W, H, "#23305e"); oval(c, 110, 300, 170, 150, "#2c3d76", 0); [[50, 60, 3], [120, 110, 4], [200, 40, 3], [330, 60, 4], [470, 130, 3], [430, 330, 4], [60, 210, 4], [300, 350, 3], [380, 230, 3]].forEach(([x, y, r]) => oval(c, x, y, r, r, "#ffffff", 0)); oval(c, 424, 84, 46, 46, "#f0a04a"); stroke(c, [[352, 104], [424, 118, 496, 62]], INK, 17); stroke(c, [[352, 104], [424, 118, 496, 62]], "#ffe0a0", 8); oval(c, 92, 340, 82, 82, "#8ac86a"); oval(c, 66, 316, 16, 12, "#6aa84e", 0); oval(c, 124, 340, 12, 9, "#6aa84e", 0);
  c.save(); c.translate(262, 186); c.rotate(0.62); curve(c, [[-24, 96], [-34, 150, 0, 186], [34, 150, 24, 96]], "#ff9a2e"); curve(c, [[-12, 98], [-16, 130, 0, 152], [16, 130, 12, 98]], "#ffe27a", 0); curve(c, [[-42, 40], [-86, 76, -74, 118], [-54, 98, -34, 96]], "#3a8ad0"); curve(c, [[42, 40], [86, 76, 74, 118], [54, 98, 34, 96]], "#3a8ad0"); curve(c, [[0, -142], [58, -84, 48, 10], [46, 62, 32, 100], [-32, 100], [-46, 62, -48, 10], [-58, -84, 0, -142]], "#f4f2ec"); curve(c, [[0, -142], [32, -110, 42, -70], [-42, -70], [-32, -110, 0, -142]], "#e0483a"); oval(c, 0, -22, 25, 25, "#3a8ad0"); oval(c, 0, -22, 17, 17, "#a6e0f8", 4); oval(c, -6, -29, 5, 5, "#ffffff", 0); slab(c, -36, 58, 72, 15, 5, "#e0483a", 5); c.restore();
};
const PAINTINGS: Draw[] = [lake, cat, sail, cow, hotdog, fruit, desert, duck, lighthouse, balloon, barn, whale, sunflowers, flamingo, owl, rocket];
/** Un cuadro cualquiera en un hueco de `w` × `h`, sin deformarlo. */
export function paintOn(c: C2, i: number, w: number, h: number): void { const k = Math.max(w / W, h / H); c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.translate((w - W * k) / 2, (h - H * k) / 2); c.scale(k, k); PAINTINGS[mod(i, PAINTS)](c); c.restore(); }

/** Retratos pequeños de la familia (256×320): abuela, bebé, perro, abuelo, la foto del pez. */
const face = (c: C2, bg: string, skin: string) => { flat(c, 0, 0, 256, 320, bg); oval(c, 128, 330, 96, 78, "#5a6ab0"); oval(c, 128, 164, 72, 80, skin); };
const smile = (c: C2, x: number, y: number, w: number) => stroke(c, [[x - w, y], [x, y + w * 0.75, x + w, y]], INK, 6);
const PORTRAITS: Draw[] = [
  (c) => { oval(c, 0, 0, 1, 1, "#fff", 0); flat(c, 0, 0, 256, 320, "#e8c8d8"); oval(c, 128, 62, 44, 40, "#d8dce4"); oval(c, 128, 140, 92, 88, "#d8dce4"); oval(c, 128, 336, 98, 82, "#8a5ab0"); oval(c, 128, 176, 70, 74, "#f2c49a"); [[98, 0], [158, 0]].forEach(([x]) => { eye(c, x, 168, 17, 1); oval(c, x, 168, 27, 25, "rgba(255,255,255,0.15)", 7); }); stroke(c, [[125, 166], [131, 166]], INK, 7); oval(c, 128, 192, 13, 11, "#e89a80", 5); smile(c, 128, 214, 22); },
  (c) => { face(c, "#bfe0f2", "#f4c8a0"); oval(c, 128, 336, 90, 74, "#ffffff"); stroke(c, [[122, 88], [112, 58, 138, 56], [152, 60, 134, 74]], "#8a5a34", 9); eye(c, 102, 162, 17, 2); eye(c, 154, 162, 17, 2); oval(c, 128, 186, 11, 9, "#e89a80", 5); oval(c, 128, 218, 20, 15, "#8a2436", 6); slab(c, 119, 206, 18, 12, 3, "#ffffff", 4); oval(c, 78, 194, 13, 9, "#f2a090", 0); oval(c, 178, 194, 13, 9, "#f2a090", 0); },
  (c) => { flat(c, 0, 0, 256, 320, "#c8e4b8"); oval(c, 128, 338, 84, 84, "#c88a4a"); oval(c, 56, 158, 28, 68, "#8a5a30", 6, 0.25); oval(c, 200, 158, 28, 68, "#8a5a30", 6, -0.25); oval(c, 128, 154, 74, 78, "#d89a58"); oval(c, 128, 202, 46, 36, "#f6e2c4", 5); oval(c, 128, 184, 18, 13, INK, 0); eye(c, 100, 138, 17, 2); eye(c, 156, 138, 17, 2); stroke(c, [[128, 196], [128, 212]], INK, 6); smile(c, 128, 212, 20); c.beginPath(); c.moveTo(118, 226); c.lineTo(118, 250); c.quadraticCurveTo(128, 264, 138, 250); c.lineTo(138, 226); fill(c, "#f07a8a", 5); slab(c, 78, 262, 100, 20, 8, "#d8342e", 5); },
  (c) => { face(c, "#e8dcb8", "#eab48a"); oval(c, 128, 336, 98, 82, "#3a6a4a"); oval(c, 52, 150, 16, 28, "#e4e6ea", 5); oval(c, 204, 150, 16, 28, "#e4e6ea", 5); eye(c, 102, 154, 16, 1); eye(c, 154, 154, 16, 1); stroke(c, [[82, 128], [116, 130]], "#c8ccd2", 12); stroke(c, [[140, 130], [174, 128]], "#c8ccd2", 12); oval(c, 128, 182, 16, 14, "#e08a70", 5); c.beginPath(); c.moveTo(128, 200); c.quadraticCurveTo(84, 196, 78, 226); c.quadraticCurveTo(108, 232, 128, 218); c.quadraticCurveTo(148, 232, 178, 226); c.quadraticCurveTo(172, 196, 128, 200); fill(c, "#e4e6ea", 6); },
  (c) => { flat(c, 0, 0, 256, 320, "#8fd0e8"); oval(c, 128, 340, 120, 60, "#e8c98a"); poly(c, [[186, 160], [240, 112], [226, 160], [240, 208]], "#e8b83a"); poly(c, [[92, 116], [134, 74], [160, 114]], "#e8b83a"); oval(c, 122, 162, 84, 56, "#4a9a9a"); oval(c, 120, 186, 58, 26, "#bfe6d8", 0); [[118, 150], [146, 142], [134, 170], [162, 164]].forEach(([x, y]) => stroke(c, [[x, y - 9], [x + 9, y, x, y + 9]], "#2f7272", 5)); eye(c, 72, 146, 17, -3); stroke(c, [[42, 176], [56, 186, 72, 180]], INK, 6); [[40, 90, 9], [60, 60, 13], [38, 34, 7]].forEach(([x, y, r]) => oval(c, x, y, r, r, "rgba(255,255,255,0.55)", 4)); },
];

export const PAINTS = PAINTINGS.length, FACES = PORTRAITS.length;
const cache = new Map<string, THREE.Texture>();
/** Lienzo → textura, con la misma clave una sola vez. En las pruebas de Node no hay lienzo de verdad: devuelve la textura vacía sin romper. */
export function canvasTex(key: string, w: number, h: number, draw: Draw): THREE.Texture {
  const hit = cache.get(key); if (hit) return hit;
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; fine(cv); const c = cv.getContext("2d")!;
  try { draw(c); } catch { /* lienzo de mentira */ }
  const t = repaintable(new THREE.CanvasTexture(cv), w, h, draw); t.name = key; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; cache.set(key, t); return t;
}
const mod = (n: number, m: number) => ((Math.floor(n) % m) + m) % m;
export const paintingTex = (i: number) => canvasTex(`cuadro${mod(i, PAINTS)}`, W, H, PAINTINGS[mod(i, PAINTS)]);
export const portraitTex = (i: number) => canvasTex(`retrato${mod(i, FACES)}`, 256, 320, PORTRAITS[mod(i, FACES)]);
