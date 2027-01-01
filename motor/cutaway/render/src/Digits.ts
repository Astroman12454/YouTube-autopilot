/** NÚMEROS DE PANTALLA (31-12-2026, vistos en los dos vídeos de Nochevieja): la cuenta atrás y la hora eran un rectángulo negro con la letra de los subtítulos. Ahora es un marcador de verdad: su caja con marco y
 *  tornillos, el cristal con su brillo, los números de siete rayas con las apagadas a la vista, y su luz en la pared. Vale para la cuenta atrás, el marcador del estadio y el reloj del microondas. */
import * as THREE from "three";
import { BEAT, when } from "./Beat";
import { halo } from "./Pieces14";
import { drawn } from "./Props28";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = any;
type C2 = CanvasRenderingContext2D;
/** Rayas encendidas de cada signo: a arriba, b y c a la derecha, d abajo, e y f a la izquierda, g en medio. */
const SEG: Record<string, string> = { 0: "abcdef", 1: "bc", 2: "abdeg", 3: "abcdg", 4: "bcfg", 5: "acdfg", 6: "acdefg", 7: "abc", 8: "abcdefg", 9: "abcdfg", "-": "g", " ": "", E: "adefg", R: "eg", O: "abcdef", P: "abefg", H: "bcefg", L: "def", A: "abcefg", U: "bcdef", F: "aefg", N: "abcef", D: "bcdeg", G: "acdef", S: "acdfg", C: "adef" };
export const isDigits = (s: string) => /^[\d:.\- ]{1,8}$/.test(s) && /\d/.test(s);
const mixHex = (a: string, b: string, k: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
/** Ancho que ocupa un texto de rayas de alto `h`. */
export const segWidth = (s: string, h: number) => [...s].reduce((w, ch) => w + (/[:.]/.test(ch) ? 0.3 : 0.66) * h, -0.1 * h);
/** Pinta `s` centrado en (x, y): las rayas apagadas, muy tenues; las encendidas con su resplandor y el centro más claro. */
export function segText(c: C2, s: string, x: number, y: number, h: number, col: string, off: string, lcd = false /* tinta sobre cristal claro: sin resplandor ni centro encendido */) {
  const W = segWidth(s, h), T = h * 0.165, w = h * 0.56, g = h * 0.016; c.save(); c.translate(x, y); c.transform(1, 0, -0.075, 1, 0, 0); let u = -W / 2;
  const bar = (a: number[], b: number[], t: number) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, ex = dx / L, ey = dy / L, q = t / 2; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(a[0] + ex * q - ey * q, a[1] + ey * q + ex * q); c.lineTo(b[0] - ex * q - ey * q, b[1] - ey * q + ex * q); c.lineTo(b[0], b[1]); c.lineTo(b[0] - ex * q + ey * q, b[1] - ey * q - ex * q); c.lineTo(a[0] + ex * q + ey * q, a[1] + ey * q - ex * q); c.closePath(); c.fill(); };
  const lit = (paint: (t: number) => void) => { if (lcd) { c.fillStyle = col; paint(T); return; } c.save(); c.shadowColor = col; c.shadowBlur = h * 0.14; c.fillStyle = col; paint(T); c.restore(); c.fillStyle = mixHex(col, "#ffffff", 0.3); paint(T * 0.34); };
  for (const ch of s) {
    if (/[:.]/.test(ch)) { const dots = ch === ":" ? [-0.17, 0.17] : [0.42]; lit((t) => dots.forEach((d) => { c.beginPath(); c.arc(u + h * 0.1, h * d, t * 0.62, 0, 7); c.fill(); })); u += 0.3 * h; continue; }
    const l = u + T / 2, r = u + w - T / 2, a = -h / 2 + T / 2, b = h / 2 - T / 2, P: Record<string, number[][]> = { a: [[l + g, a], [r - g, a]], b: [[r, a + g], [r, -g]], c: [[r, g], [r, b - g]], d: [[l + g, b], [r - g, b]], e: [[l, g], [l, b - g]], f: [[l, a + g], [l, -g]], g: [[l + g, 0], [r - g, 0]] }, on = SEG[ch.toUpperCase()] ?? "";
    c.fillStyle = off; for (const q of "abcdefg") if (!on.includes(q)) bar(P[q][0], P[q][1], T); lit((t) => { for (const q of on) bar(P[q][0], P[q][1], t); }); u += 0.66 * h;
  }
  c.restore();
}
/** El cristal: fondo casi negro con el tono de sus números y dos brillos en diagonal. */
function glass(c: C2, W: number, H: number, col: string) {
  c.fillStyle = mixHex("#14131c", col, 0.045); c.fillRect(0, 0, W, H); c.fillStyle = "rgba(255,255,255,0.055)"; [[0.06, 0.17], [0.27, 0.05]].forEach(([x, w]) => { c.beginPath(); c.moveTo(W * x + H * 0.5, 0); c.lineTo(W * (x + w) + H * 0.5, 0); c.lineTo(W * (x + w) - H * 0.1, H); c.lineTo(W * x - H * 0.1, H); c.fill(); });
}
/** Lo que se lee dentro: números de rayas o, si es una palabra, letras encendidas de puntitos. */
export function lightUp(c: C2, W: number, H: number, s: string, col: string, bg = true) {
  if (bg) glass(c, W, H, col); const off = mixHex("#14131c", col, 0.13);
  if (isDigits(s)) { const h = Math.min(H * 0.76, (W * 0.88) / (segWidth(s, 100) / 100)); segText(c, s, W / 2, H / 2, h, col, off); return; }
  let px = H * 0.62; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `900 ${px}px Montserrat, Arial`; const w = c.measureText(s).width; if (w > W * 0.88) { px *= (W * 0.88) / w; c.font = `900 ${px}px Montserrat, Arial`; }
  c.save(); c.shadowColor = col; c.shadowBlur = px * 0.2; c.fillStyle = col; c.fillText(s, W / 2, H * 0.53); c.restore(); c.fillStyle = "rgba(16,14,24,0.4)"; const d = Math.max(3, H / 26); for (let y = 0; y < H; y += d) c.fillRect(0, y, W, d * 0.24); for (let x = 0; x < W; x += d) c.fillRect(x, 0, d * 0.24, H);
}
/** CUENTA ATRÁS / HORA en grande, colgada en la pared: `t` y, en su palabra, `t2` (`at`) y `t3` (`at2`). Al cambiar, el número entra de golpe. */
export function bigDigits(k: O, g: O, o: O) {
  const w = o.w ?? 2.5, H = 0.95, SHELL = 0x343a4e, T: [string, string][] = [[String(o.t ?? "11:50"), "#ff4a4a"]]; if (o.t2) T.push([String(o.t2), "#ffd23a"]); if (o.t3) T.push([String(o.t3), "#8af0ff"]);
  k.box(w + 0.16, H + 0.16, 0.16, SHELL, 0, 0, -0.1, 0.1, g); k.box(w + 0.02, H + 0.02, 0.03, 0x1b1d28, 0, 0, -0.022, 0.07, g);   // la caja y el hueco del cristal
  [-1, 1].forEach((x) => [-1, 1].forEach((y) => { const s = k.cyl(0.022, 0.022, 0.012, 0x9aa3b8, x * (w / 2 + 0.036), y * (H / 2 + 0.036), -0.014, g, 14); s.rotation.x = Math.PI / 2; }));
  const lamp = T.map(([, col]) => halo(g, new THREE.Color(col).getHex(), w * 0.92, 0, 0, -0.185, 0.34)), M = T.map(([s, col]) => drawn(g, w - 0.06, H - 0.06, 0, 0, 0, (c, W, h) => lightUp(c, W, h, s, col)));
  M.forEach((m, i) => { m.userData.letras = H * 0.7; m.userData.ancho = [T[i][0], isDigits(T[i][0]) ? Math.min((w - 0.06) * 0.86, segWidth(T[i][0], H * 0.62)) : (w - 0.06) * 0.88]; });   // lo que se lee, entero en el cuadro
  k.ups.push(() => { const at = [-9, when(o.at ?? 0), when(o.at2 ?? 9)], n = T.length > 2 && BEAT.bt > at[2] ? 2 : T.length > 1 && BEAT.bt > at[1] ? 1 : 0, u = Math.max(0, BEAT.bt - at[n]), pop = n && u < 0.22 ? 1 + 0.09 * Math.sin((u / 0.22) * Math.PI) : 1;
    M.forEach((m, i) => { m.visible = i === n; m.scale.setScalar(pop); lamp[i].visible = i === n; }); });
}
/** MARCADOR DEL PARTIDO: «HOME 98  AWAY 99» en columnas, el nombre arriba y los puntos debajo, de rayas. Lo que no sea así, en letras encendidas. */
export function scoreFace(m: THREE.Mesh, text: string) {
  const map = (m.material as THREE.MeshBasicMaterial).map, cv = map?.image as HTMLCanvasElement | undefined, c = cv?.getContext?.("2d"); if (!map || !cv || !c) return;
  const W = cv.width, H = cv.height, C = text.split(/\s{2,}/).map((q) => /^(.*?)\s*([\d][\d :\-]*)$/.exec(q.trim())), gold = "#ffd23a"; glass(c, W, H, gold);
  if (C.some((q) => !q || !isDigits(q[2]))) lightUp(c, W, H, text, gold, false);
  else C.forEach((q, i) => { const w = W / C.length, x = w * (i + 0.5), name = q![1].trim(), n = q![2].trim(), h = Math.min(H * (name ? 0.5 : 0.62), (w * 0.8) / (segWidth(n, 100) / 100)); if (name) { let px = H * 0.24; c.font = `900 ${px}px Montserrat, Arial`; const t = c.measureText(name).width; if (t > w * 0.84) px *= (w * 0.84) / t; c.font = `900 ${px}px Montserrat, Arial`; c.fillStyle = "#f4f6fb"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(name, x, H * 0.2); }
      segText(c, n, x, H * (name ? 0.64 : 0.5), h, gold, mixHex("#14131c", gold, 0.17)); if (i) { c.fillStyle = "rgba(255,255,255,0.16)"; c.fillRect(w * i - W * 0.004, H * 0.14, W * 0.008, H * 0.72); } });
  map.needsUpdate = true;
}
