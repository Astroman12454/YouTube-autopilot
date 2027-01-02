import * as THREE from "three";
import { buzzOf, hicNow, hicPop, lopsided, tipsyMouth } from "./Tipsy";

/** La textura de la cara se curva también delante de la barba. Su radio
 * exterior al hablar es 306 mm + el desplazamiento del mentón (hasta 37 mm).
 * Se deja margen en toda la boca y se vuelve gradualmente al pómulo. */
export function shapeLips(g: THREE.BufferGeometry, lift = 0.036) {
  const { position, uv } = g.attributes;
  const smooth = THREE.MathUtils.smoothstep;
  for (let i = 0; i < position.count; i++) {
    const x = Math.abs(uv.getX(i) * 256 - 128), y = (1 - uv.getY(i)) * 256;
    const mask = (1 - smooth(x, 42, 69)) * smooth(y, 135, 153) * (1 - smooth(y, 226, 249));
    if (mask === 0) continue;
    const v = new THREE.Vector3().fromBufferAttribute(position, i);
    v.setLength(v.length() + lift * mask);
    position.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

export type Mouth = "beard" | "muzzle";
export function lipShape(profile: Mouth, amount: number) {
  const a = THREE.MathUtils.clamp(amount, 0, 1);
  const large = profile === "beard";
  return {
    y: (large ? 188 : 203) + a * 2, width: (large ? 36 : 29) - a * 6,
    height: a <= 0.06 ? 0 : (large ? 5 + a * 27 : 4 + a * 22),
  };
}

/** Apertura de la voz limpia. Las consonantes cerradas y el personaje que
 * escucha no enseñan lengua ni dientes. Los dientes conservan el hueco
 * central o las dos paletas y quedan recortados dentro de los labios. */
/** ONCE FORMAS DE BOCA (26-12-2026, C-79): las de una serie de dibujos, una por sonido, medidas en la voz (lips.track). `w` y `h`: ancho y alto; `up` y `lo`: cuánto bajan y suben los dientes;
 *  `tongue`: lengua en el suelo de la boca; `tip`: la punta entre los dientes (th); `lift`: la lengua sube al paladar (l); `bite`: los dientes en el labio (f, v); `round`: 1 = morro. */
type Lip = { w: number; h: number; up: number; lo: number; tongue: number; round: number; tip?: number; lift?: number; bite?: number };
export const LIPS: Record<string, Lip> = {
  A: { w: 1.02, h: 1.12, up: 0.3, lo: 0, tongue: 0.62, round: 0.3 }, a: { w: 1.14, h: 0.8, up: 0.36, lo: 0, tongue: 0.55, round: 0.12 }, e: { w: 1.32, h: 0.54, up: 0.58, lo: 0.26, tongue: 0.2, round: 0 },
  o: { w: 0.66, h: 1.0, up: 0, lo: 0, tongue: 0.36, round: 1 }, u: { w: 0.44, h: 0.6, up: 0, lo: 0, tongue: 0, round: 1 }, r: { w: 0.64, h: 0.54, up: 0.34, lo: 0, tongue: 0.24, round: 0.75 },
  s: { w: 1.18, h: 0.42, up: 1, lo: 1, tongue: 0, round: 0 }, h: { w: 0.72, h: 0.6, up: 1, lo: 1, tongue: 0, round: 0.55 }, f: { w: 0.98, h: 0.36, up: 1, lo: 0, tongue: 0, round: 0.1, bite: 1 },
  t: { w: 1.04, h: 0.46, up: 0.5, lo: 0, tongue: 0, round: 0.05, tip: 1 }, l: { w: 1.0, h: 0.66, up: 0.34, lo: 0, tongue: 0, round: 0.15, lift: 1 }, k: { w: 0.98, h: 0.46, up: 0.42, lo: 0, tongue: 0.4, round: 0.1 },
};
/** Cuánto abre cada una (= lips.OPEN): con eso se sabe si el sonido va flojo o a voces. */
const OPEN: Record<string, number> = { f: 0.3, t: 0.42, l: 0.55, s: 0.34, h: 0.5, r: 0.5, u: 0.45, o: 0.85, e: 0.55, a: 0.8, A: 1, k: 0.4 };
const OLD: Record<string, string> = { O: "o", E: "e", M: "m" };   // las cuatro de antes, en las vistas previas sin voz medida
let VISEME = "A", BEFORE = "A", MEASURED = false;
export const setViseme = (v: string, before?: string) => { VISEME = OLD[v] ?? v; MEASURED = before !== undefined; BEFORE = before === undefined ? VISEME : OLD[before] ?? before; };
/** ¿La forma de la boca viene medida de la voz? */
export const voiceMeasured = () => MEASURED;
/** La boca la abre el gesto (gritar, reír, bostezar, comer), no la voz (24-12-2026, vídeo de Papá Noel entero: «YOU SCREAM» y gritaba con la boca
 *  cerrada). La forma de los labios la mandaba siempre la letra que dice el narrador, y en cada pausa o cada «m» la cerraba. Lo pone Toon3D.chew. */
let BY_GESTURE = false;
export const setGestureMouth = (v: boolean) => { BY_GESTURE = v; };
/** Cómo está la boca de quien se está dibujando, para poder volver a dibujar la misma cara más tarde (Cheat.keepFace). */
export const lipState = () => ({ VISEME, BEFORE, MEASURED, BY_GESTURE });
export const setLips = (s: ReturnType<typeof lipState>) => { VISEME = s.VISEME; BEFORE = s.BEFORE; MEASURED = s.MEASURED; BY_GESTURE = s.BY_GESTURE; };
const TALL = { beard: 30, muzzle: 25 }, INKY = "#200f19", UPS = new Set(["happy", "evil", "love", "smug", "grin", "fake"]), DOWNS = new Set(["sad", "cry", "disgust"]);
/** La forma que toca, a medio camino de la anterior en el primer fotograma: ni salta de golpe ni se emborrona. */
export function lipNow(amount: number): (Lip & { force: number }) | null {
  const at = LIPS[VISEME]; if (!at) return null; const was = LIPS[BEFORE], force = Math.min(1, Math.max(0, (amount / OPEN[VISEME] - 0.42) / 0.58)); if (BEFORE === VISEME) return { ...at, force };
  if (!was) return { ...at, w: 1 + (at.w - 1) * 0.7, h: at.h * 0.62, force };   // de cerrada a abierta: un fotograma a medio abrir
  const k = 0.62, m = (a: number, b: number) => a + (b - a) * k; return { ...at, w: m(was.w, at.w), h: m(was.h, at.h), up: m(was.up, at.up), lo: at.lo < was.lo ? at.lo : m(was.lo, at.lo), tongue: m(was.tongue, at.tongue), round: m(was.round, at.round), force };
}
function lipPath(c: CanvasRenderingContext2D, w: number, top: number, bot: number, corner: number, round: number) {
  c.beginPath(); if (round > 0.7) { c.ellipse(0, (bot - top) / 2, w, (top + bot) / 2, 0, 0, 2 * Math.PI); return; }
  const x = w * (0.94 - 0.3 * round); c.moveTo(-w, corner); c.bezierCurveTo(-x, -top * 1.34, x, -top * 1.34, w, corner); c.bezierCurveTo(x * 0.96, bot * 1.36, -x * 0.96, bot * 1.36, -w, corner); c.closePath();
}
export function drawLips(c: CanvasRenderingContext2D, profile: Mouth, amount: number, mood: string, p?: { bt: number; fx?: number; mood: string }, t = 0) {
  const bz = p && buzzOf(p as never);
  const wide = BY_GESTURE ? THREE.MathUtils.smoothstep(amount, 0.66, 0.96) : 0;   // un grito, una carcajada o un bostezo abren más que hablar
  const base = lipShape(profile, amount), beard = profile === "beard", lip = BY_GESTURE || !base.height ? null : lipNow(amount), shut = !base.height || (!BY_GESTURE && !lip);
  const W0 = beard ? 35 : 28, y = shut ? base.y : lip ? (beard ? 189 : 204) : base.y - 7 * wide, width = shut ? base.width : lip ? W0 * lip.w : base.width * (1 + 0.22 * wide), height = shut ? 0 : lip ? Math.max(4, TALL[profile] * lip.h * (0.64 + 0.36 * lip.force)) : Math.max(4, base.height * (1 + 0.42 * wide));
  const up = UPS.has(mood), down = DOWNS.has(mood), round = lip ? lip.round : 0.35, corner = (up ? -5 : down ? 6 : 0) * (1 - round), top = height * (0.7 + 0.3 * round), bot = height * (1.2 - 0.2 * round);
  c.save(); c.translate(128, y); c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = INKY; c.lineWidth = 6;
  if (bz && (shut || (bz === "drunk" && hicPop(hicNow(p as never)) > 0.5))) { if (!beard) { c.beginPath(); c.moveTo(0, 168 - y); c.lineTo(0, -4); c.stroke(); } tipsyMouth(c, beard, { ...p!, mood } as never, t, bz); c.restore(); return; }   // fumado, borracho o de resaca
  if (bz) c.rotate(lopsided(t, Math.round((p!.fx ?? 0.5) * 97), bz));   // y al hablar se le tuerce
  if ((mood === "grin" || mood === "fake" || mood === "pain") && !BY_GESTURE) { if (!beard) { c.beginPath(); c.moveTo(0, 168 - y); c.lineTo(0, -12); c.stroke(); } clenched(c, mood, W0, amount, lip ? lip.h : 0, t); c.restore(); return; }   // con los dientes apretados, también al hablar
  if (profile === "muzzle") { c.beginPath(); c.moveTo(0, 168 - y); c.lineTo(0, shut ? 0 : -top); c.stroke(); }
  if (shut) {
    if (VISEME === "m" && MEASURED && amount > 0 && amount < 0.004 && !BY_GESTURE) pressed(c, W0, mood); else closedMouth(c, mood, base.width, profile);
  } else {
    const all = top + bot, tooth = beard ? 22 : 10, gap = beard ? 4 : 1, upper = lip ? lip.up : 0.42, lower = lip ? lip.lo : 0;
    c.save(); lipPath(c, width, top, bot, corner, round); c.fillStyle = "#431020"; c.fill(); c.clip();
    if (lip?.lift) { c.fillStyle = "#f36c77"; c.beginPath(); c.moveTo(-width * 0.62, bot); c.quadraticCurveTo(-width * 0.34, -top * 0.4, 0, -top + all * 0.22); c.quadraticCurveTo(width * 0.34, -top * 0.4, width * 0.62, bot); c.closePath(); c.fill(); }
    else if (!lip || lip.tongue > 0.05) { const T = lip ? lip.tongue : 0.6; c.fillStyle = "#f36c77"; c.beginPath(); c.ellipse(0, bot + all * 0.08, width * 0.8, all * 0.56 * T + 2, -0.06, 0, 2 * Math.PI); c.fill(); c.strokeStyle = "rgba(160,40,60,0.55)"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, bot); c.lineTo(0, bot - all * 0.22 * T); c.stroke(); }
    // dientes: con barba, los dos grandes con su hueco y los de al lado; en el hocico, las dos paletas; juntos (s, sh, enfadado) llenan la boca con su raya
    const len = Math.min(beard ? 15 : 13, all * 0.5) * Math.min(1, upper * 1.6), together = upper > 0.85 && lower > 0.85, gritty = mood === "angry" && lip && !lip.bite && lip.round < 0.6 && !lip.tip && !lip.lift; c.fillStyle = "#fff9e6";
    if (together || (gritty && lip!.h < 0.6)) { c.fillRect(-width, -top - 2, 2 * width, all + 4); c.strokeStyle = "rgba(32,15,25,0.8)"; c.lineWidth = 3; const m = (bot - top) / 2; c.beginPath(); c.moveTo(-width, m + corner * 0.4); c.quadraticCurveTo(0, m + (up ? 3 : 0), width, m + corner * 0.4); c.stroke(); c.lineWidth = 2; for (const x of [-tooth - 1, 0, tooth + 1]) { c.beginPath(); c.moveTo(x, -top); c.lineTo(x, bot); c.stroke(); } }
    else if (lip?.bite) { c.fillRect(-width * 0.8, -top - 2, width * 1.6, top + bot * 0.62); c.strokeStyle = "rgba(32,15,25,0.45)"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -top); c.lineTo(0, bot * 0.55); c.stroke(); }
    else if (len > 1.5) { for (const x of [-tooth - gap, gap]) c.fillRect(x, -top - 2, tooth, len + 2 + (beard ? 0 : 1)); if (width > tooth + gap + 8) for (const s of [-1, 1]) c.fillRect(s > 0 ? tooth + gap + 1.5 : -tooth - gap - 1.5 - tooth, -top - 2, tooth, len * 0.74 + 2 + Math.abs(corner)); if (lower > 0.12) c.fillRect(-width * 0.72, bot - all * 0.34 * lower, width * 1.44, all); }
    if (lip?.tip) { c.fillStyle = "#f36c77"; c.beginPath(); c.ellipse(0, bot * 0.42, width * 0.46, all * 0.3, 0, 0, 2 * Math.PI); c.fill(); c.strokeStyle = INKY; c.lineWidth = 2.5; c.stroke(); }
    c.restore(); lipPath(c, width, top, bot, corner, round); c.stroke();
    if (lip?.bite) { c.lineWidth = 4; c.beginPath(); c.moveTo(-width * 0.55, bot + 5); c.quadraticCurveTo(0, bot + 9, width * 0.55, bot + 5); c.stroke(); }
    // la actitud también se ve al hablar: comisuras arriba (contento, malvado, chulo) o abajo (triste)
    c.lineWidth = 5; if ((up || down) && round < 0.7) for (const s of mood === "smug" ? [1] : [-1, 1]) { c.beginPath(); c.moveTo(s * (width - 1), corner); c.quadraticCurveTo(s * (width + 7), corner + (up ? -3 : 3), s * (width + 9), corner + (up ? -12 : 12)); c.stroke(); }
    if (mood === "angry" && !(gritty && lip!.h < 0.6) && !together) { c.lineWidth = 3; c.beginPath(); c.moveTo(-width * 0.8, -top * 0.15); c.lineTo(width * 0.8, -top * 0.15); c.stroke(); }
  }
  c.restore();
}
/** Labios apretados de una eme, una be o una pe: se aprietan y se nota, sin perder la cara que lleva. Solo en la boca del que habla (lips.py le pone una apertura de 0,001; al que calla, 0). */
function pressed(c: CanvasRenderingContext2D, w: number, mood: string) {
  const bow = UPS.has(mood) ? 15 : DOWNS.has(mood) ? -11 : 1, W = w * 0.86; c.lineWidth = 7.5; c.beginPath(); c.moveTo(-W, -bow * 0.5); c.quadraticCurveTo(0, bow, W, -bow * 0.5); c.stroke();
  c.lineWidth = 4.5; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * (W + 1), -bow * 0.5 - 5); c.lineTo(s * (W + 3), -bow * 0.5 + 4); c.stroke(); } c.beginPath(); c.moveTo(-W * 0.4, bow * 0.5 + 9); c.quadraticCurveTo(0, bow * 0.5 + 12, W * 0.4, bow * 0.5 + 9); c.stroke();
}

/** LOS DIENTES APRETADOS (2-1-2027, el padre de la novia): `grin`, la sonrisa de oreja a oreja de quien te quiere matar; `pain`, el que se aguanta el dolor. Se ven siempre, hable o calle: no parpadean entre sílabas. Al hablar,
 *  las dos filas se separan una rendija, como quien habla sin mover la boca. */
function clenched(c: CanvasRenderingContext2D, mood: string, w: number, amount: number, tall: number, t: number) {
  const grin = mood !== "pain", W = w * (grin ? 1.62 : 1.24), H = grin ? 15 : 16, gap = Math.min(9, 26 * amount * Math.max(0.35, tall)), q = grin ? 0 : 0.9 * Math.sin(t * 43), lift = grin ? -15 : 4;
  const path = () => { c.beginPath(); if (grin) { c.moveTo(-W, lift); c.quadraticCurveTo(0, 6 - gap * 0.4, W, lift); c.quadraticCurveTo(W * 0.72, H * 1.55 + gap, 0, H * 1.95 + gap); c.quadraticCurveTo(-W * 0.72, H * 1.55 + gap, -W, lift); } else { c.moveTo(-W, 2 + q); c.quadraticCurveTo(-W * 0.9, -H * 0.72, -W * 0.5, -H * 0.66 - q); c.quadraticCurveTo(0, -H * 0.94, W * 0.5, -H * 0.66 + q); c.quadraticCurveTo(W * 0.9, -H * 0.72, W, 2 - q); c.quadraticCurveTo(W * 0.96, H + gap, W * 0.5, H * 0.94 + gap); c.quadraticCurveTo(0, H * 0.72 + gap, -W * 0.5, H * 0.94 + gap); c.quadraticCurveTo(-W * 0.96, H + gap, -W, 2 + q); } c.closePath(); };
  const mid = (x: number) => (grin ? 15 + gap * 0.3 - 20 * (x / W) * (x / W) : 2 + gap * 0.5 + q * Math.sin(x * 0.2));
  c.save(); path(); c.fillStyle = "#fffdf4"; c.fill(); c.clip(); c.strokeStyle = "rgba(32,15,25,0.62)"; c.lineWidth = 2.6; const n = grin ? 8 : 6; for (let i = 1; i < n; i++) { const x = -W + (2 * W * i) / n; c.beginPath(); c.moveTo(x, -40); c.lineTo(x * 0.96, 60); c.stroke(); }
  c.strokeStyle = INKY; c.lineWidth = gap > 1 ? gap : 3.4; c.beginPath(); for (let i = 0; i <= 16; i++) { const x = -W + (2 * W * i) / 16; c[i ? "lineTo" : "moveTo"](x, mid(x)); } c.stroke(); c.restore();
  c.strokeStyle = INKY; c.lineWidth = 6.5; path(); c.stroke(); c.lineWidth = 5; for (const s of [-1, 1]) { c.beginPath(); if (grin) { c.moveTo(s * (W - 5), lift - 9); c.quadraticCurveTo(s * (W + 9), lift - 3, s * (W + 5), lift + 11); } else { c.moveTo(s * (W + 5), -9); c.quadraticCurveTo(s * (W + 11), 2, s * (W + 5), 13); } c.stroke(); }
}

/** Boca cerrada según la actitud (18-12-2026): sonrisa enorme con hoyuelos, labios apretados de rabia, puchero, «O» de susto,
 *  sonrisa ladeada, sonrisa malvada, línea ondulada de miedo o de asco, línea aburrida. Mismo trazo y colores que la boca que habla. */
export function closedMouth(c: CanvasRenderingContext2D, mood: string, width: number, profile: Mouth) {
  const w = width * 0.84, ink = "#200f19";
  c.strokeStyle = ink; c.lineWidth = 6;
  // Sin dientes ni lengua con la boca cerrada (norma de la voz: entre sílabas la boca se cierra y no puede parpadear una sonrisa con dientes)
  if (mood === "happy" || mood === "evil") {   // sonrisa grande (malvada: más ancha, con las puntas afiladas hacia arriba)
    const W = w * (mood === "evil" ? 1.4 : 1.2), D = mood === "evil" ? 16 : 24;
    c.lineWidth = 7; c.beginPath(); c.moveTo(-W, -8); c.quadraticCurveTo(0, D, W, -8 - (mood === "evil" ? 6 : 0)); c.stroke();
    c.lineWidth = 5; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * (W - 3), -14); c.lineTo(sd * (W + 4), -3); c.stroke(); }   // hoyuelos
    c.lineWidth = 6;
  } else if (mood === "love") {
    c.beginPath(); c.moveTo(-w, -5); c.quadraticCurveTo(0, 18, w, -5); c.stroke();
  } else if (mood === "smug") {   // sonrisa ladeada
    c.beginPath(); c.moveTo(-w * 0.8, 3); c.quadraticCurveTo(w * 0.2, 8, w * 1.05, -9); c.stroke();
  } else if (mood === "angry") {   // labios apretados: recta gruesa con las comisuras hacia abajo
    const W = w * 0.95; c.lineWidth = 8; c.beginPath(); c.moveTo(-W, 8); c.lineTo(-W * 0.7, 0); c.lineTo(W * 0.7, 0); c.lineTo(W, 8); c.stroke(); c.lineWidth = 6;
  } else if (mood === "sad" || mood === "cry") {   // puchero
    c.beginPath(); c.moveTo(-w, 8); c.quadraticCurveTo(0, -16, w, 8); c.stroke();
    if (mood === "cry") { c.lineWidth = 4; c.beginPath(); c.moveTo(-w * 0.3, -6); c.quadraticCurveTo(0, -10, w * 0.3, -6); c.stroke(); c.lineWidth = 6; }
  } else if (mood === "shock") {   // «O»
    c.fillStyle = "#431020"; c.beginPath(); c.ellipse(0, 4, w * 0.45, 16, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  } else if (mood === "confused") {   // una «S» tumbada y torcida, media boca de ancha: con cuatro ondas cortas era un garabato perdido en la barba (31-12-2026)
    c.lineWidth = 6.5; c.beginPath(); c.moveTo(-w * 0.78, 6); c.bezierCurveTo(-w * 0.42, -13, -w * 0.12, -7, w * 0.08, 2); c.bezierCurveTo(w * 0.3, 11, w * 0.62, 8, w * 0.92, -7); c.stroke(); c.lineWidth = 6;
  } else if (mood === "scared" || mood === "disgust") {   // línea ondulada (asco: torcida hacia un lado)
    const k = 1, off = mood === "disgust" ? 6 : 0;
    c.beginPath(); c.moveTo(-w * k + off, 2);
    for (let i = 1; i <= 4; i++) c.quadraticCurveTo(-w * k + off + (i - 0.5) * (w * k / 2), i % 2 ? -7 : 9, -w * k + off + i * (w * k / 2), 2);
    c.stroke();
  } else if (mood === "bored") {
    c.beginPath(); c.moveTo(-w * 0.7, 3); c.lineTo(w * 0.7, 0); c.stroke();
  } else if (mood === "stoned") {   // fumado: sonrisa bobalicona torcida y medio abierta, con la lengua asomando (sin dientes)
    c.fillStyle = "#431020"; c.beginPath(); c.moveTo(-w * 1.15, -6); c.quadraticCurveTo(-w * 0.1, 30, w * 1.05, -14); c.quadraticCurveTo(0, 4, -w * 1.15, -6); c.fill(); c.stroke();
    c.fillStyle = "#ff7a8a"; c.beginPath(); c.ellipse(w * 0.15, 11, w * 0.32, 7, 0.15, 0, Math.PI * 2); c.fill();
  } else {   // neutra: casi recta, un poco hacia abajo
    c.beginPath(); c.moveTo(-w, 3); c.quadraticCurveTo(0, -6, w, 3); c.stroke();
  }
  void profile;
}
