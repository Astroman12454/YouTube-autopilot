/** LO QUE ECHAN LAS PANTALLAS (24-12-2026, repaso entero del motor): las pantallas gigantes sin texto (Super Bowl en el salón, bar de deportes,
 *  control de la misión, bolsa, concierto…) eran un rectángulo blanco encendido, y las teles, un paisaje quieto. Ahora cada pantalla echa lo que
 *  tocaría en ese sitio y se mueve: partido, cohete, bolsa que se hunde, ecualizador, bingo, concurso, noticias… Marcas, equipos y textos
 *  inventados. Se pinta en un lienzo 12 veces por segundo en función del tiempo (el mismo fotograma sale siempre igual). */
import { fine } from "./Hd";
import { chase, gig, match, newsdesk, orbit, swipes } from "./ShowToons";
type O = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
type Ctx = CanvasRenderingContext2D;
const rnd = (i: number) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
export type Show = "sport" | "space" | "chart" | "concert" | "slide" | "bingo" | "startup" | "dating" | "news" | "quiz" | "cartoon" | "game" | "desk" | "slots" | "snow" | "flights";
/** Qué echa la pantalla de este sitio, por su nombre y descripción. */
export function showFor(place: string): Show {
  const t = place.toLowerCase();
  if (/concert|festival|\bdj\b|wrestling|nightclub|disco/.test(t)) return "concert";
  if (/super ?bowl|sports|stadium|football|baseball|tailgate|arena|jersey/.test(t)) return "sport";
  if (/mission control|space|rocket/.test(t)) return "space";
  if (/wall street|trading|crypto|stock|bank/.test(t)) return "chart";
  if (/bingo/.test(t)) return "bingo";
  if (/startup/.test(t)) return "startup";
  if (/dating|swipe/.test(t)) return "dating";
  if (/game ?show/.test(t)) return "quiz";
  if (/lecture|class|school|college/.test(t)) return "slide";
  if (/news|police|hospital|waiting|dmv|airport|office|call center/.test(t)) return "news";
  return "cartoon";
}
/** Lo que se ve DETRÁS de un texto grande («DELAYED», «PROFITS ↓»): cuando el titular tapa el texto se apaga, y quedaba la pantalla vacía (25-12-2026). */
export function showBehind(place: string): Show | "movie" {
  const t = place.toLowerCase();
  if (/cinema|movie|theater/.test(t)) return "movie";
  if (/train|airport|baggage|terminal|\bplane|cabin|\bbus\b/.test(t)) return "flights";
  if (/boardroom|profit|quarter/.test(t)) return "chart";
  if (/tv studio|\bnews/.test(t)) return "news";
  if (/tech|gadget|computer/.test(t)) return "desk";
  return showFor(place);
}
const txt = (c: Ctx, s: string, x: number, y: number, px: number, fill: string, align: CanvasTextAlign = "center") => { c.font = `900 ${px}px Montserrat, Arial`; c.textAlign = align; c.textBaseline = "middle"; c.fillStyle = fill; c.fillText(s, x, y); };
const W = 512;
const DRAW = {} as Record<Show, (c: Ctx, H: number, t: number, sd: number) => void>;
Object.assign(DRAW, {
  flights(c: Ctx, H: number, t: number, sd: number) {   // panel de salidas: hora, destino y estado; cada poco una fila repiquetea y cambia
    c.fillStyle = "#141a26"; c.fillRect(0, 0, W, H); const hh = Math.max(20, H * 0.13), rh = Math.max(24, H * 0.145), n = Math.ceil((H - hh) / rh), CITY = ["DALLAS", "TAMPA", "RENO", "BOISE", "OMAHA", "TULSA", "AKRON", "FRESNO", "TOLEDO"], ST: [string, string][] = [["DELAYED", "#ff5a4a"], ["LATE", "#ffb02a"], ["LATER", "#ffb02a"], ["ON TIME", "#5ae08a"], ["LOL NO", "#ff5a4a"], ["DELAYED", "#ff5a4a"]];
    c.fillStyle = "#ffc62e"; c.fillRect(0, 0, W, hh); txt(c, "DEPARTURES", 16, hh * 0.54, hh * 0.7, "#141a26", "left"); txt(c, `${9 + (Math.floor(t / 60) % 3)}:${String((12 + Math.floor(t)) % 60).padStart(2, "0")}`, W - 16, hh * 0.54, hh * 0.7, "#141a26", "right");
    for (let i = 0; i < n; i++) { const y = hh + i * rh, per = 3.4, k = Math.floor((t + i * 0.83) / per), f = ((t + i * 0.83) % per) / 0.45, seed = i * 7 + k * 3 + sd, city = CITY[(i * 4 + k + sd) % CITY.length], [st, col] = ST[Math.floor(rnd(seed) * ST.length)], px = rh * 0.56; if (i % 2) { c.fillStyle = "#1d2636"; c.fillRect(0, y, W, rh); }
      const mix = (s: string) => (f >= 1 ? s : s.split("").map((q, j) => (j / s.length < f ? q : "ABCDEFGHKLMNOPRSTUVX"[Math.floor(rnd(j * 3.7 + Math.floor(t * 12) * 1.9 + i) * 20)])).join(""));
      txt(c, `${7 + ((i * 2 + sd) % 5)}:${["05", "20", "45", "50"][(i + sd) % 4]}`, 16, y + rh * 0.54, px, "#ffd86b", "left"); txt(c, mix(city), 128, y + rh * 0.54, px, "#f4f8ff", "left"); txt(c, mix(st), W - 16, y + rh * 0.54, px, f >= 1 ? col : "#f4f8ff", "right"); }
  },
  snow(c: Ctx, H: number, t: number) {   // tele sin señal (25-12-2026, «you fixed Grandma's TV»): grano gordo, dos franjas que bajan y la imagen partida
    const f = Math.round(t * 12); c.fillStyle = "#6a7280"; c.fillRect(0, 0, W, H); const q = 16; for (let y = 0, j = 0; y < H; y += q, j++) for (let x = 0, i = 0; x < W; x += q, i++) { const v = rnd(i * 7.3 + j * 131.7 + f * 17.9); if (v > 0.34) { const g = Math.round(40 + 215 * rnd(i * 3.1 + j * 57.3 + f * 5.7)); c.fillStyle = `rgb(${g},${g},${Math.min(255, g + 8)})`; c.fillRect(x, y, q, q); } }
    [0, 0.55].forEach((o, i) => { const y = ((t * 0.7 + o) % 1.2 - 0.1) * H; c.fillStyle = i ? "rgba(16,20,30,.45)" : "rgba(255,255,255,.5)"; c.fillRect(0, y, W, H * 0.13); });
    const dx = 26 * Math.sin(f * 2.1); c.save(); c.translate(256 + dx, H * 0.5); c.rotate(-0.04); c.fillStyle = "#14141a"; c.fillRect(-168, -44, 336, 88); txt(c, "NO SIGNAL", 0, 3, 56, f % 6 < 4 ? "#ff4a3a" : "#ffffff"); c.restore(); },
  chart(c: Ctx, H: number, t: number) {
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(120,150,200,.2)"; c.lineWidth = 2; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(0, i * H / 6); c.lineTo(W, i * H / 6); c.stroke(); }
    const n = 24, off = t * 1.6, val = (i: number) => 0.5 + 0.18 * Math.sin(i * 0.45) + 0.12 * Math.sin(i * 1.3 + 2) + 0.05 * (rnd(i) - 0.5), f = off - Math.floor(off);
    for (let i = 0; i < n + 1; i++) { const q = Math.floor(off) + i, a = val(q), b = val(q + 1), x = (i - f) * (W / n), up = b > a; c.fillStyle = up ? "#3ad06a" : "#ff3b4a"; c.fillRect(x + 9, H * (1 - Math.max(a, b) * 0.85) - 12, 2, Math.abs(b - a) * H * 0.85 + 24); c.fillRect(x + 3, H * (1 - Math.max(a, b) * 0.85), 14, Math.max(5, Math.abs(b - a) * H * 0.85)); }
    c.fillStyle = "#131c30"; c.fillRect(0, H - 34, W, 34); const s = "BEAN +4.2   NAPS −12.8   TACO +0.6   YACHT −31.0   GRILL +2.2   "; const w = 760, x0 = -((t * 60) % w); [0, 1, 2].forEach((i) => txt(c, s, x0 + i * w, H - 16, 20, "#ffd23a", "left")); },
  slide(c: Ctx, H: number, t: number) {
    c.fillStyle = "#fbfaf4"; c.fillRect(0, 0, W, H); c.fillStyle = "#2a4a8a"; c.fillRect(0, 0, W, 50); txt(c, "CHAPTER 7: NAPS", 20, 27, 28, "#fff", "left");
    const u = Math.min(1, (t % 9) / 3); ["COFFEE", "NAPS", "EXAMS"].forEach((s, i) => { const h = (H - 130) * [0.5, 0.95, 0.18][i] * Math.min(1, Math.max(0, u * 3 - i * 0.6)); c.fillStyle = ["#8a5a32", "#3ad06a", "#d6262e"][i]; c.fillRect(70 + i * 140, H - 44 - h, 90, h); if (h > 6) { c.strokeStyle = "#1b1d2e"; c.lineWidth = 5; c.lineJoin = "round"; c.strokeRect(70 + i * 140, H - 44 - h, 90, h); } txt(c, s, 115 + i * 140, H - 22, 22, "#1d1d22"); });
    c.strokeStyle = "#1d1d22"; c.lineWidth = 4; c.beginPath(); c.moveTo(46, 66); c.lineTo(46, H - 42); c.lineTo(W - 30, H - 42); c.stroke(); },
  bingo(c: Ctx, H: number, t: number, sd: number) {
    c.fillStyle = "#3a1a6a"; c.fillRect(0, 0, W, H); const n = Math.floor(t / 2.4) + sd, u = (t % 2.4) / 2.4, num = 1 + Math.floor(rnd(n) * 75), L = "BINGO"[Math.floor((num - 1) / 15)], k = u < 0.12 ? u / 0.12 : 1;
    for (let i = 0; i < 40; i++) { c.fillStyle = i % 3 ? "rgba(255,255,255,.14)" : "rgba(255,210,58,.8)"; c.beginPath(); c.arc(24 + (i % 10) * 52, H - 24 - Math.floor(i / 10) * 26, 9, 0, 7); c.fill(); }
    c.save(); c.translate(256, H * 0.36); c.scale(k, k); c.fillStyle = ["#d6262e", "#2a6ad6", "#ffd23a", "#3ad06a", "#ff7ad0"]["BINGO".indexOf(L)]; c.strokeStyle = "#1b1d2e"; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 74, 0, 7); c.fill(); c.stroke(); c.fillStyle = "rgba(255,255,255,.5)"; c.beginPath(); c.ellipse(-34, -46, 20, 9, -0.7, 0, 7); c.fill(); c.fillStyle = "#fff"; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 48, 0, 7); c.fill(); c.stroke(); txt(c, `${L}${num}`, 0, 3, 40, "#1d1d22"); c.restore(); },
  startup(c: Ctx, H: number, t: number) {
    c.fillStyle = "#101a3a"; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(255,255,255,.12)"; c.lineWidth = 2; for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, H); c.stroke(); }
    const u = Math.min(1, (t % 6) / 3), P = (q: number): [number, number] => [40 + 420 * q, H - 40 - (H - 100) * Math.pow(q, 3.2)]; c.strokeStyle = "#3affc8"; c.lineWidth = 8; c.lineCap = "round"; c.beginPath(); for (let i = 0; i <= 40; i++) { const [x, y] = P(u * i / 40); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); const [x, y] = P(u); c.fillStyle = "#ffd23a"; c.beginPath(); c.arc(x, y, 14 + 3 * Math.sin(t * 9), 0, 7); c.fill();
    txt(c, "USERS (MOSTLY MOM)", 30, 34, 26, "#fff", "left"); },
  quiz(c: Ctx, H: number, t: number) {
    c.save(); c.translate(256, H / 2); c.rotate(t * 0.3); for (let i = 0; i < 16; i++) { c.rotate(Math.PI / 8); c.fillStyle = i % 2 ? "#5a1ad6" : "#8a3aff"; c.beginPath(); c.moveTo(0, 0); c.lineTo(420, -84); c.lineTo(420, 84); c.fill(); } c.restore();
    const k = 1 + 0.07 * Math.sin(t * 6); c.save(); c.translate(256, H * 0.44); c.scale(k, k); txt(c, "?", 7, 12, 170, "#1b1d2e"); c.lineJoin = "round"; c.strokeStyle = "#1b1d2e"; c.lineWidth = 15; c.strokeText("?", 0, 4); txt(c, "?", 0, 4, 170, "#ffd23a"); c.restore(); c.fillStyle = "#1d1d22"; c.fillRect(110, H - 58, 292, 46); txt(c, "FOR $10,000", 256, H - 34, 34, "#3aff8a");
    for (let i = 0; i < 26; i++) { c.fillStyle = (i + Math.floor(t * 6)) % 2 ? "#ffd23a" : "#fff"; const on = i < 13; c.beginPath(); c.arc(on ? 20 + i * 39 : 20 + (i - 13) * 39, on ? 12 : H - 5, 6, 0, 7); c.fill(); } },
  sport: match, space: orbit, concert: gig, dating: swipes, news: newsdesk, cartoon: chase,   // dibujados como la serie (ShowToons.ts, 1-1-2027)
});
Object.assign(DRAW, {
  game(c: Ctx, H: number, t: number, sd: number) {   // recreativa: una nave que dispara a unos bichos (juego inventado)
    c.fillStyle = "#0a0620"; c.fillRect(0, 0, W, H); for (let i = 0; i < 40; i++) { c.fillStyle = "rgba(255,255,255,.7)"; c.fillRect(rnd(i) * W, (rnd(i + 50) * H + t * 60) % H, 4, 4); }
    const bug = (x: number, y: number, col: string, f: number) => { c.fillStyle = col; [[0, 0, 40, 24], [-10, 10, 10, 20], [40, 10, 10, 20], [f ? 2 : -6, 24, 8, 12], [f ? 30 : 38, 24, 8, 12]].forEach(([a, b, w, h]) => c.fillRect(x + a, y + b, w, h)); c.fillStyle = "#0a0620"; c.fillRect(x + 8, y + 7, 8, 8); c.fillRect(x + 24, y + 7, 8, 8); };
    const dx = 40 * Math.sin(t * 1.4 + sd), f = Math.floor(t * 4) % 2; for (let q = 0; q < 2; q++) for (let i = 0; i < 5; i++) { const hit = (Math.floor(t * 0.8) + i * 3 + q) % 7 === 0; if (!hit) bug(70 + i * 84 + dx, 40 + q * 62, ["#ff4ab4", "#3affc8", "#ffd23a"][(i + q) % 3], f); }
    const sx = 236 + 150 * Math.sin(t * 1.9 + sd); c.fillStyle = "#fff"; c.fillRect(sx, H - 54, 44, 20); c.fillRect(sx + 16, H - 72, 12, 20); c.fillStyle = "#ffd23a"; const y = H - 80 - ((t * 420) % (H - 90)); c.fillRect(sx + 18, y, 8, 26); txt(c, `${1200 + Math.floor(t * 37) * 10}`, 14, 22, 26, "#fff", "left"); },
  desk(c: Ctx, H: number, t: number, sd: number) {   // ordenador de oficina: hoja de cálculo, gráfica y el cursor paseando
    c.fillStyle = "#eef3fa"; c.fillRect(0, 0, W, H); c.fillStyle = "#2a5ad0"; c.fillRect(0, 0, W, 34); c.fillStyle = "#fff"; c.fillRect(12, 10, 120, 14); for (let r2 = 0; r2 < 8; r2++) for (let i = 0; i < 4; i++) { c.fillStyle = r2 ? "#ffffff" : "#c8d8f4"; c.fillRect(14 + i * 66, 48 + r2 * 28, 62, 24); if ((r2 * 5 + i * 3 + sd) % 4) { c.fillStyle = r2 ? "#8a9ab4" : "#4a6ab0"; c.fillRect(20 + i * 66, 57 + r2 * 28, 20 + 30 * rnd(r2 * 9 + i + sd), 7); } }
    [0, 1, 2, 3, 4].forEach((i) => { const h = (H - 110) * (0.25 + 0.65 * rnd(i + sd * 7)); c.fillStyle = ["#3ad06a", "#ffb02a", "#ff5a5a", "#5a8aff", "#a86aff"][i]; c.fillRect(300 + i * 40, H - 30 - h, 28, h); }); const x = 256 + 190 * Math.sin(t * 0.7 + sd), y = H / 2 + 70 * Math.sin(t * 1.1 + 2 * sd); c.fillStyle = "#111"; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 24, y + 26); c.lineTo(x + 11, y + 27); c.lineTo(x + 5, y + 40); c.fill(); },
  slots(c: Ctx, H: number, t: number, sd: number) {   // tragaperras: los rodillos giran y se paran uno detrás de otro
    c.fillStyle = "#fff6d8"; c.fillRect(0, 0, W, H); const u = (t + sd * 0.7) % 4, S = ["7", "★", "$", "♥", "♣"], col = ["#d6262e", "#ffb02a", "#2a9a4a", "#ff3a7a", "#1d1d22"], n = Math.floor((t + sd * 0.7) / 4) + sd;
    [0, 1, 2].forEach((i) => { const stop = 1 + i * 0.6, x = 92 + i * 164; c.fillStyle = "#fff"; c.fillRect(x - 70, 8, 140, H - 16); const spin = u < stop, off = spin ? (t * 7 + i * 0.4) % 1 : 0, b = spin ? Math.floor(t * 7 + i) : Math.floor(rnd(n * 3 + i) * 5);
      [-1, 0, 1].forEach((q) => { const k = (((b - q) % 5) + 5) % 5; const y = H / 2 + 6 + (q + off) * H * 0.62; c.font = `900 ${H * 0.56}px Montserrat, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.strokeStyle = "#1b1d2e"; c.lineWidth = H * 0.045; c.strokeText(S[k], x, y); txt(c, S[k], x, y, H * 0.56, col[k]); }); c.strokeStyle = "#1b1d2e"; c.lineWidth = 5; c.strokeRect(x - 70, 8, 140, H - 16); }); c.fillStyle = "#d6262e"; c.fillRect(0, H / 2 - 2, W, 4); },
});
/** Pone un programa en movimiento en la pantalla `scr` (w × h metros). Sin lienzo de verdad (comprobaciones en Node) no hace nada. */
export function screenShow(A: O, k: O, scr: O, w: number, h: number, kind: Show, seed = 0): boolean {
  if (typeof document === "undefined") return false;
  const shows = (k.__shows ??= new Map()) as Map<string, O>, key = `${kind}|${seed % 5}|${Math.round((100 * h) / w)}`, hit = shows.get(key); if (hit) { scr.material = hit; return true; }   // las pantallas iguales comparten lienzo
  const cv = document.createElement("canvas"); cv.width = W; const CH = (cv.height = Math.max(120, Math.round((W * h) / w))); fine(cv); const c = cv.getContext("2d") as Ctx | null; if (!c || !c.createLinearGradient) return false;
  const probe = c.createLinearGradient(0, 0, 0, 1); if (!probe?.addColorStop) return false;
  const tex = new A.THREE.CanvasTexture(cv); tex.colorSpace = A.THREE.SRGBColorSpace; scr.material = new A.THREE.MeshBasicMaterial({ map: tex, toneMapped: false }); shows.set(key, scr.material);
  let last = -1; const paint = (t: number) => { const f = Math.floor(t * 12); if (f === last) return; last = f; c.save(); DRAW[kind](c, CH, f / 12, seed % 5); c.restore(); tex.needsUpdate = true; };
  paint(0); k.ups?.push(paint); return true;
}
