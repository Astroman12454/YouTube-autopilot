/** LA TELE QUE APARECE A SU LADO (`tv: "TEXTO"`, 25-12-2026: era una caja marrón con una placa azul y letras sueltas). Un mueble bajo con sus puertas, la tele con su marco y su pie, y en la
 *  pantalla un programa de verdad (cocina, concurso, directo o noticias, según lo que diga) con el texto en su faldón. Dibujo quieto: función pura. */
import * as THREE from "three";
import { painted, turn } from "./FoodProps";
import { fine } from "./Hd";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
type C2 = CanvasRenderingContext2D;
const PI = Math.PI, INK = "#1b1d2e";
export type Program = "cook" | "show" | "live" | "news";
export const programFor = (text: string): Program => (/\b(?:cook|recipe|turkey|brine|bake|chef|oven|cookies?|pie|bbq|grill|kitchen)\b/i.test(text) ? "cook" : /\b(?:vote|fan|star|sing|dance[sd]?|talent|winner|game|show|prize|idol|lost my)\b/i.test(text) ? "show" : /\b(?:live|breaking|porch|moon|raccoon|caught|video|cam)\b/i.test(text) ? "live" : "news");
/** Parte el texto en una o dos líneas parecidas. */
export const twoLines = (t: string): string[] => { const w = t.split(" "); if (t.length < 13 || w.length < 2) return [t]; let n = 1, best = 1e9; for (let i = 1; i < w.length; i++) { const d = Math.abs(w.slice(0, i).join(" ").length - w.slice(i).join(" ").length); if (d < best) { best = d; n = i; } } return [w.slice(0, n).join(" "), w.slice(n).join(" ")]; };
const dot = (c: C2, x: number, y: number, r: number, f: string, ink = 0) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, PI * 2); c.fill(); if (ink) { c.strokeStyle = INK; c.lineWidth = ink; c.stroke(); } };
const poly = (c: C2, p: number[][], f: string, ink = 0) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = f; c.fill(); if (ink) { c.strokeStyle = INK; c.lineWidth = ink; c.lineJoin = "round"; c.stroke(); } };
const box = (c: C2, x: number, y: number, w: number, h: number, f: string, ink = 0) => poly(c, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], f, ink);
const BACK: Record<Program, (c: C2, W: number, H: number) => void> = {
  cook(c, W, H) {
    box(c, 0, 0, W, H, "#ffe3b0"); for (let y = 0; y < 5; y++) for (let x = 0; x < 11; x++) box(c, x * 62 + (y % 2 ? -30 : 0), y * 46, 57, 41, (x + y) % 2 ? "#fff1d2" : "#ffd890"); box(c, 0, 210, W, H - 210, "#c8743a", 7);
    dot(c, 330, 96, 52, "#f4b688", 7); poly(c, [[278, 66], [272, 20], [300, -6], [330, 6], [362, -8], [390, 20], [382, 66]], "#ffffff", 7); dot(c, 312, 92, 7, INK); dot(c, 350, 92, 7, INK); poly(c, [[312, 116], [350, 116], [331, 134]], "#8a2430", 5); poly(c, [[258, 214], [276, 156], [386, 156], [404, 214]], "#ffffff", 7);
    poly(c, [[96, 214], [104, 140], [214, 140], [222, 214]], "#6f7c98", 7); box(c, 88, 124, 142, 20, "#8f9cb8", 7); [130, 160, 190].forEach((x, i) => { c.strokeStyle = "#ffffff"; c.lineWidth = 10; c.lineCap = "round"; c.beginPath(); c.moveTo(x, 104); c.bezierCurveTo?.(x - 16, 84, x + 16, 62, x, 36 + 8 * i); c.stroke(); }); dot(c, 496, 190, 38, "#b3622a", 7); dot(c, 556, 196, 24, "#6ac04a", 6);
  },
  show(c, W, H) {
    box(c, 0, 0, W, H, "#5a2a8a"); [[90, -0.2], [330, 0.05], [560, 0.25]].forEach(([x, s], i) => poly(c, [[x - 14, -10], [x + 14, -10], [x + 110 + s * 260, H], [x - 110 + s * 260, H]], i % 2 ? "#7a48b4" : "#6d3ba6")); box(c, 0, 220, W, H - 220, "#3c1a66"); for (let i = 0; i < 13; i++) dot(c, 24 + i * 50, 16, 9, i % 2 ? "#ffd23a" : "#fff3c0", 0);
    const star = (x: number, y: number, r: number, f: string, ink: number) => poly(c, Array.from({ length: 10 }, (_, i) => { const a = -PI / 2 + (i * PI) / 5, R = i % 2 ? r * 0.46 : r; return [x + Math.cos(a) * R, y + Math.sin(a) * R]; }), f, ink); star(320, 122, 96, "#ffc62e", 9); star(320, 122, 56, "#ffe58a", 0); star(110, 110, 30, "#ff8fbe", 6); star(540, 120, 34, "#57c4ff", 6);
  },
  live(c, W, H) {
    box(c, 0, 0, W, H, "#2a3a66"); dot(c, 520, 62, 36, "#fff3c0"); poly(c, [[70, 230], [70, 116], [200, 34], [330, 116], [330, 230]], "#4f6ca8", 8); poly(c, [[44, 122], [200, 20], [356, 122], [334, 140], [200, 52], [66, 140]], "#8a3a40", 7); box(c, 160, 140, 70, 92, "#e2553a", 7); dot(c, 216, 190, 6, "#ffd23a"); [96, 256].forEach((x) => box(c, x, 138, 46, 46, "#ffe07a", 7)); box(c, 0, 226, W, H - 226, "#2f6a4a", 0); dot(c, 452, 226, 40, "#3f8a5a", 7); dot(c, 510, 236, 30, "#3f8a5a", 7);
    c.strokeStyle = "#ffffff"; c.lineWidth = 6; [[22, 60, 22, 22, 60, 22], [W - 60, 22, W - 22, 22, W - 22, 60]].forEach(([a, b, d, e, f, g]) => { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.lineTo(f, g); c.stroke(); });
  },
  news(c, W, H) {
    box(c, 0, 0, W, H, "#2f6fd6"); for (let i = -2; i < 9; i++) poly(c, [[i * 90, 0], [i * 90 + 44, 0], [i * 90 + 190, H], [i * 90 + 146, H]], "#3b80e8"); [[30, 118, 56], [96, 84, 50], [156, 132, 62], [430, 96, 54], [494, 136, 60], [566, 74, 52]].forEach(([x, y, w]) => { box(c, x, y, w, H, "#1f4a9a"); for (let r = 0; r < 4; r++) for (let q = 0; q < 2; q++) box(c, x + 10 + q * 20, y + 14 + r * 26, 10, 13, "#ffe07a"); });
    poly(c, [[232, 250], [250, 172], [292, 152], [348, 152], [390, 172], [408, 250]], "#2b3045", 8); poly(c, [[300, 152], [340, 152], [320, 214]], "#ffffff", 5); poly(c, [[312, 160], [328, 160], [334, 208], [320, 220], [306, 208]], "#e23b30", 0); dot(c, 320, 96, 54, "#f4b688", 8); poly(c, [[266, 92], [272, 44], [320, 28], [370, 44], [376, 92], [356, 70], [286, 70]], "#5a3420", 7); dot(c, 302, 98, 7, INK); dot(c, 340, 98, 7, INK); c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.arc(320, 114, 15, 0.2, PI - 0.2); c.stroke();
  },
};
export function screenTexture(text: string): THREE.Texture {
  const cv = document.createElement("canvas"), W = 640, H = 388; cv.width = W; cv.height = H; fine(cv); const c = cv.getContext("2d")!, T = text.toUpperCase().replace(/^LIVE: ?/, "").slice(0, 26), kind = programFor(text), L = twoLines(T), bh = L.length > 1 ? 150 : 108, y0 = H - bh - 14; BACK[kind](c, W, H);
  box(c, -10, y0, W + 20, bh, kind === "show" ? "#ffc62e" : kind === "cook" ? "#e2553a" : "#d6262e", 9); box(c, -10, y0 + bh - 8, W + 20, 30, INK); const fs0 = L.length > 1 ? 66 : 82; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
  L.forEach((t, i) => { let fs = fs0; c.font = `900 ${fs}px Montserrat, Arial`; const w = c.measureText(t).width; if (w > W - 46) { fs *= (W - 46) / w; c.font = `900 ${fs}px Montserrat, Arial`; } const y = y0 + (bh - 8) * ((i + 0.5) / L.length) + (L.length > 1 ? (i ? -4 : 5) : 2); c.strokeStyle = INK; c.lineWidth = 13; c.strokeText(t, W / 2, y); c.fillStyle = "#ffffff"; c.fillText(t, W / 2, y); });
  if (kind === "live" || /^live/i.test(text)) { box(c, 40, 34, 118, 44, "#e23b30", 6); dot(c, 62, 56, 9, "#ffffff"); c.font = "900 30px Montserrat, Arial"; c.fillStyle = "#ffffff"; c.fillText("LIVE", 112, 58); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** AL AIRE LIBRE NO HAY MUEBLE DE SALÓN (26-12-2026, «you land on the jumbotron»: en medio del campo de fútbol salía la tele del salón encima de su aparador). En el estadio, en la calle o en la base de
 *  lanzamiento la pantalla va en un pie de evento: dos postes con sus travesaños, patas anchas, cajón con ruedas y un altavoz a cada lado. */
function eventStand(k: O, g: O) {
  const M = 0x323a56, L = 0x6b7596, D = 0x232840; for (const s of [-1, 1]) { k.cyl(0.026, 0.026, 1.12, L, s * 0.4, 0.58, -0.05, g, 12); k.box(0.09, 0.05, 0.6, M, s * 0.4, 0.045, 0, 0.018, g); for (const z of [-0.24, 0.24]) k.ball(0.03, D, s * 0.4, 0.03, z, g).scale.y = 0.8;
    k.box(0.2, 0.4, 0.2, M, s * 0.205, 0.27, 0.02, 0.022, g); painted(k.box(0.16, 0.35, 0.006, D, s * 0.205, 0.27, 0.121, 0.012, g)); for (const [y, r] of [[0.2, 0.062], [0.355, 0.036]] as const) { const o = painted(k.cyl(r, r, 0.012, L, s * 0.205, y, 0.126, g, 22)); o.rotation.x = PI / 2; const i = painted(k.cyl(r * 0.62, r * 0.62, 0.014, D, s * 0.205, y, 0.13, g, 20)); i.rotation.x = PI / 2; } }
  for (const y of [0.52, 0.66]) k.box(0.84, 0.032, 0.032, L, 0, y, -0.05, 0.008, g); [-0.24, 0, 0.24].forEach((x, i) => { const d = k.box(0.02, 0.19, 0.02, L, x, 0.59, -0.05, 0.005, g); d.rotation.z = i % 2 ? 0.8 : -0.8; });
}
export function tvSet(k: O, g0: O, text: string, out = false) {
  if (out) eventStand(k, g0); const g = out ? k.group(0, 0.13, 0, g0) : g0;
  const W = 0x9a5c30, D = 0x7a4422; if (!out) { k.box(1.18, 0.42, 0.42, W, 0, 0.31, 0, 0.03, g); k.box(1.24, 0.05, 0.47, 0xb06f3c, 0, 0.54, 0, 0.016, g); for (const s of [-1, 1]) { k.box(0.52, 0.32, 0.02, 0xb57a46, s * 0.285, 0.31, 0.213, 0.014, g); painted(k.box(0.43, 0.23, 0.004, D, s * 0.285, 0.31, 0.2245, 0.008, g)); painted(k.box(0.41, 0.21, 0.004, 0xa9683a, s * 0.285, 0.31, 0.2262, 0.008, g)); k.ball(0.02, 0xffc62e, s * 0.06, 0.33, 0.236, g); for (const z of [-0.13, 0.14]) turn(k, g, [[0, 0], [0.022, 0], [0.036, 0.1], [0, 0.1]], D, s * 0.5, 0, z, 0.01, 14); }
  k.box(0.34, 0.03, 0.2, 0x2b3045, 0, 0.58, 0, 0.012, g); k.box(0.08, 0.09, 0.05, 0x2b3045, 0, 0.63, -0.02, 0.01, g); } k.box(1.16, 0.74, 0.07, 0x2b3045, 0, 1.03, 0, 0.03, g); painted(k.box(1.09, 0.675, 0.004, 0x11131f, 0, 1.036, 0.0365, 0.012, g)); const s = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.637), new THREE.MeshBasicMaterial({ map: screenTexture(text), toneMapped: false })); s.position.set(0, 1.036, 0.0405); s.userData.sign = 1.05; s.userData.texto = text; s.userData.plate = 0.32; g.add(s);
  painted(k.ball(0.008, 0x3dff8a, 0.52, 0.683, 0.037, g)); const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, depthWrite: false, toneMapped: false })); sh.position.set(-0.34, 1.04, 0.043); sh.rotation.z = -0.35; sh.scale.y = 0.78; sh.userData.noInk = true; g.add(sh);
  if (!out) k.box(0.07, 0.02, 0.16, 0x3d4664, 0.46, 0.575, 0.1, 0.006, g).rotation.y = 0.5;
}
