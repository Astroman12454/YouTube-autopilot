/** FUMADO Y BORRACHO (28-12-2026, Luis: «hay que mejorar las caras y eso de los vídeos de fumado y bebido»).
 *  Fumado eran dos rendijas rojas: con el antifaz de Rocco parecía un demonio, y en cuanto el guion pedía susto o risa se le pasaba el colocón de un plano a otro. Borracho no existía: «you're so drunk you can't walk
 *  straight» y salía con la cara y el andar de siempre. Ahora es un ESTADO (`state`), no un ánimo: dura todo el vídeo y cada emoción se ve a través de él. Aquí están los ojos, la boca, las marcas de la cara y el cuerpo;
 *  quién lo está y desde cuándo lo dice la historia (engine/buzz.py), y se puede escribir a mano en la mascota o en la pieza `actor`: `"state": "stoned" | "drunk" | "hungover"` (o "sober").
 *  - Fumado: párpados que pesan, ojo entero (no una rendija) rosa y rojo con venas, pupilas enormes y brillantes, cejas arriba sujetando los párpados, sonrisa de bobo con la lengua fuera. Se le cierran los ojos… y los abre de golpe.
 *  - Borracho: un ojo más abierto que el otro, cada pupila a lo suyo, nariz y mofletes colorados, boca torcida, hipo.
 *  - De resaca: ojeras, todo a media asta y la boca del revés.
 *  Todo es función pura del tiempo. */
import * as THREE from "three";
import { has } from "./upgrades";
import { hash, noise } from "./Natural";

export type Buzz = "stoned" | "drunk" | "hungover";
const STATES = new Set(["stoned", "drunk", "hungover"]);
/** Lo que dice la historia en este fotograma (Episode): cómo está el protagonista y en qué segundos del vídeo le da el hipo. */
export const BUZZ = { state: null as Buzz | null, now: 0, hics: [] as number[], /** callada: desde cuándo y cuánto dura el hueco (s); [-1, 0] si está sonando */ quiet: [-1, 0] as [number, number] };
/** Los huecos en los que la voz calla: [desde, hasta) en fotogramas. Con la boca medida (`mouth`, una letra por fotograma: «.» cerrada) o, sin ella, entre palabra y palabra. */
export function hushes(mouth: string | undefined, words: { s: number; e: number }[], fps: number): [number, number][] {
  const out: [number, number][] = []; if (mouth) { for (let i = 0; i < mouth.length; i++) if (mouth[i] === ".") { let j = i; while (j < mouth.length && mouth[j] === ".") j++; out.push([i, j]); i = j; } return out; }
  let at = 0; for (const w of [...words, { s: at + 1e6, e: 0 }]) { if (w.s > at) out.push([at, w.s]); at = Math.max(at, w.e); } void fps; return out;
}
type Who = { state?: string; mood?: string; mood0?: string; pose?: string; bt: number; fx?: number; /** la voz que suena es la suya */ speaks?: boolean; /** es a él a quien le da el hipo del guion */ hics?: boolean };
/** Cómo va: lo escrito manda; si no, el ánimo de los guiones de antes (`mood: "stoned"`). */
export const buzzOf = (p: Who): Buzz | undefined => { if (!has("clean_frame")) return undefined; if (p.state) return STATES.has(p.state) ? p.state as Buzz : undefined; const m = p.mood0 ?? p.mood; return m && STATES.has(m) ? m as Buzz : p.mood && STATES.has(p.mood) ? p.mood as Buzz : undefined; };

const smooth = (u: number) => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** HIPO: segundos desde el último (o -1) y su fuerza en cada tiempo. Coge aire (0,1 s antes), ¡hic! y se le queda la cara de susto un momento. */
export const HIC = { before: 0.14, hold: 0.34, out: 0.3 };
export function hicNow(p: Who): number { if (!p.hics) return -1; let at = -1; for (const h of BUZZ.hics) if (BUZZ.now >= h - HIC.before) at = h; const u = BUZZ.now - at; return at < 0 || u > 1.6 || p.bt < u - 0.02 ? -1 : u; }
/** 0…1: lo que le dura el sobresalto. */
export const hicPop = (u: number) => (u < 0 ? 0 : u < HIC.hold ? smooth(u / 0.05) : 1 - smooth((u - HIC.hold) / HIC.out));

type Feel = "soft" | "glad" | "wide" | "mad" | "blue" | "puzzled" | "sleepy";
const FEEL: Record<string, Feel> = { happy: "glad", love: "glad", smug: "soft", neutral: "soft", stoned: "soft", drunk: "soft", hungover: "soft", bored: "sleepy", shock: "wide", scared: "wide", angry: "mad", evil: "mad", disgust: "mad", sad: "blue", cry: "blue", confused: "puzzled" };
export const feelOf = (mood: string): Feel => FEEL[mood] ?? "soft";

/** AL FUMADO LE LLEGA TARDE (0 aún no se ha enterado … 1 ya): el susto le pilla con los párpados a media asta y, un momento después, se le abren como platos. En la portada, puesto desde el primer fotograma. */
export const lands = (p: Who, b: Buzz) => (b === "stoned" && BUZZ.now > 1.5 ? smooth((p.bt - 0.3) / 0.14) : 1);
/** `lid`: cuánto tapa el párpado de arriba a cada ojo (el de la izquierda de la pantalla, el de la derecha) · `drop`: cuánto cae hacia fuera · `low`: el de abajo · `iris`: tamaño de cada uno · `brow`: [cuánto sube, hacia dónde se arquea] de cada una */
type Face = { lid: [number, number]; drop: number; low: number; iris: [number, number]; brow: [[number, number], [number, number]]; flat?: boolean };
const FACES: Record<Buzz, Record<Feel, Face>> = {
  stoned: {
    soft: { lid: [0.46, 0.4], drop: 5, low: 0.06, iris: [11.5, 11.5], brow: [[7, 2], [13, 3]] },
    glad: { lid: [0.42, 0.36], drop: 5, low: 0.22, iris: [11.5, 11.5], brow: [[11, 2], [15, 2]] },
    wide: { lid: [0.02, 0.02], drop: 0, low: 0, iris: [7.6, 7.6], brow: [[15, 9], [15, 9]] },
    mad: { lid: [0.46, 0.46], drop: -7, low: 0.1, iris: [12, 12], brow: [[-2, -13], [-2, -13]], flat: true },
    blue: { lid: [0.44, 0.44], drop: 9, low: 0.05, iris: [13.5, 13.5], brow: [[5, 13], [5, 13]] },
    puzzled: { lid: [0.62, 0.26], drop: 4, low: 0.1, iris: [12, 12], brow: [[0, 0], [17, 0]] },
    sleepy: { lid: [0.68, 0.64], drop: 5, low: 0.1, iris: [13, 13], brow: [[9, 0], [12, 0]] },
  },
  drunk: {
    soft: { lid: [0.56, 0.2], drop: 4, low: 0.08, iris: [12.5, 10.5], brow: [[-1, 0], [14, 0]] },
    glad: { lid: [0.52, 0.26], drop: 4, low: 0.22, iris: [13, 11], brow: [[4, 2], [15, 0]] },
    wide: { lid: [0.02, 0], drop: 0, low: 0, iris: [9.5, 6.5], brow: [[10, 8], [17, 8]] },
    mad: { lid: [0.72, 0.3], drop: -5, low: 0.14, iris: [11, 10], brow: [[-4, -12], [4, -10]], flat: true },
    blue: { lid: [0.52, 0.36], drop: 9, low: 0.05, iris: [13, 12], brow: [[4, 14], [7, 12]] },
    puzzled: { lid: [0.7, 0.12], drop: 3, low: 0.12, iris: [11, 9.5], brow: [[-4, 0], [18, 0]] },
    sleepy: { lid: [0.82, 0.6], drop: 5, low: 0.12, iris: [12, 11], brow: [[2, 0], [11, 0]] },
  },
  hungover: {
    soft: { lid: [0.56, 0.62], drop: 8, low: 0.16, iris: [9.5, 9.5], brow: [[-1, 9], [-3, 10]] },
    glad: { lid: [0.5, 0.56], drop: 7, low: 0.2, iris: [9.5, 9.5], brow: [[2, 6], [1, 6]] },
    wide: { lid: [0.14, 0.1], drop: 2, low: 0, iris: [6.5, 6.5], brow: [[9, 11], [9, 11]] },
    mad: { lid: [0.6, 0.56], drop: -4, low: 0.2, iris: [9, 9], brow: [[-5, -11], [-5, -11]], flat: true },
    blue: { lid: [0.56, 0.6], drop: 10, low: 0.08, iris: [10, 10], brow: [[1, 14], [1, 14]] },
    puzzled: { lid: [0.72, 0.42], drop: 5, low: 0.16, iris: [9, 9], brow: [[-4, 6], [8, 2]] },
    sleepy: { lid: [0.8, 0.84], drop: 8, low: 0.16, iris: [9.5, 9.5], brow: [[-2, 9], [-2, 9]] },
  },
};
const half = (a: Face, b: Face, k: number): Face => ({ ...a, lid: [mix(a.lid[0], b.lid[0], k), mix(a.lid[1], b.lid[1], k)], drop: mix(a.drop, b.drop, k), low: mix(a.low, b.low, k), iris: [mix(a.iris[0], b.iris[0], k), mix(a.iris[1], b.iris[1], k)], brow: a.brow.map((q, i) => q.map((v, j) => mix(v, b.brow[i][j], k))) as Face["brow"] });
/** El blanco del ojo: cerca del iris, a media altura y en el borde; las venas, y la bolsa de debajo. */
const INK: Record<Buzz, { ball: [string, string, string]; vein: string; veins: number; bag: string; line: string; lid: string }> = {
  stoned: { ball: ["#ffa89c", "#ff3f3c", "#e4101d"], vein: "#a3061a", veins: 7, bag: "rgba(222,40,66,0.62)", line: "#b3202f", lid: "rgba(205,70,60,0.3)" },
  drunk: { ball: ["#fffaf0", "#ffeadd", "#ffb4a4"], vein: "#e2574f", veins: 4, bag: "rgba(214,70,80,0.36)", line: "#b9484a", lid: "rgba(205,70,60,0.3)" },
  hungover: { ball: ["#fdf6e6", "#f7e2d2", "#eaa79c"], vein: "#cf4a48", veins: 6, bag: "rgba(96,62,120,0.5)", line: "#5d3f78", lid: "rgba(120,70,120,0.32)" },
};

/** Parpadeo de quien va así: más lento, y un ojo llega tarde (el del borracho, muy tarde). 0 abierto … 1 cerrado. */
export function slowBlink(t: number, seed: number, right: boolean, b: Buzz): number {
  const lag = right ? (b === "drunk" ? 0.13 : 0.045) : 0; let s = 0.7 + hash(seed, 3);
  for (let k = 0; s <= t && k < 4000; k++) { const u = t - s - lag; if (u >= 0 && u < 0.46) return u < 0.13 ? smooth(u / 0.13) : u < 0.22 ? 1 : 1 - smooth((u - 0.22) / 0.24); s += 1.7 + 2.3 * hash(k, seed + 11); }
  return 0;
}
/** SE LE CIERRAN LOS OJOS: caen despacio durante más de un segundo y, cuando ya casi, los abre de golpe con las cejas arriba. [cuánto se cierran, cuánto salta]. */
export function nodOff(bt: number, seed: number, b: Buzz): [number, number] {
  const P = b === "stoned" ? 4.4 : 5.6, x = bt - 1.1 - 0.9 * hash(seed, 41); if (x < 0) return [0, 0]; const i = Math.floor(x / P), f = x - i * P, D = 1.35 + 0.4 * hash(i, seed + 5);
  return f < D ? [smooth(f / D) ** 1.5, 0] : f < D + 0.1 ? [1 - (f - D) / 0.1, (f - D) / 0.1] : [0, f < D + 0.34 ? 1 : 1 - smooth((f - D - 0.34) / 0.35)];
}
/** Asustado o enfadado no se le cierran; y en el gancho (los tres primeros segundos del vídeo) apenas: son los que cuentan cómo va, y con «you're on ZAZA» le pillaba con los ojos cerrados. */
const nods = (p: Who, seed: number, b: Buzz, feel: Feel): [number, number] => { if (feel === "wide" || feel === "mad") return [0, 0]; const [n, j] = nodOff(p.bt, seed, b), k = 0.3 + 0.7 * smooth((BUZZ.now - 2.8) / 1.2); return [n * k, j * k]; };
/** Hacia dónde se le va cada pupila (px): el fumado mira a través de ti, un poco bizco hacia fuera; al borracho cada una le da vueltas por su lado y, a ratos, se le juntan en la nariz. */
export function drift(t: number, seed: number, side: number, b: Buzz): [number, number] {
  if (b === "stoned") return [side * (3.2 + 1.4 * Math.sin(t * 0.7 + seed)), 0.8 * Math.sin(t * 0.9 + side)];
  if (b === "hungover") return [side * -1, 2];
  const cross = smooth(noise(t * 0.42, seed + 21) * 2.4), a = t * 1.35 + (side > 0 ? 2.2 : 0) + seed;
  return [mix(5.2 * Math.cos(a) + side * 2.4, -side * 7.5, cross), mix(3.6 * Math.sin(a * 0.93), 1.5, cross)];
}

type Eyes = { x: number; y: number; rx: number; ry: number; iris: string; brow: string; thickness: number; dark?: boolean; lashes?: boolean; /** hasta dónde pueden subir las cejas (px sobre el centro del ojo): con gorra, la visera las tapaba */ roof?: number; /** lleva gafas: el ojo no se sale del cristal */ glass?: boolean };
/** UN OJO, con el origen ya en su centro. `look`: hacia dónde mira (px); `browStroke`: la ceja con su tinta (ClayEyes). */
export function tipsyEye(c: CanvasRenderingContext2D, eyes: Eyes, p: Who & { mood: string }, t: number, side: number, b: Buzz, look: [number, number], accent: number, browStroke: (k?: number) => void, lash: (ry: number, y: number) => void) {
  const right = side > 0, i = right ? 1 : 0, seed = Math.round((p.fx ?? 0.5) * 97), feel = feelOf(p.mood), late = feel === "wide" ? 1 - lands(p, b) : 0, F0 = FACES[b][feel], F = late > 0 ? half(F0, FACES[b].sleepy, late) : F0, K = INK[b], hic = hicNow(p), pop = b === "drunk" ? hicPop(hic) : 0;
  const lively = smooth((p.bt - 1) / 0.1), blink = slowBlink(t, seed, right, b) * lively, [nod, jump] = nods(p, seed, b, feel);
  // el borracho cambia de ojo: el que tenía abierto se le cae y abre el otro
  const swap = b === "drunk" && feel !== "wide" ? smooth((noise(t * 0.31, seed + 7) + 0.12) * 5) : 0, L0 = mix(F.lid[i], F.lid[1 - i], swap), B0 = F.brow[i].map((v, k) => mix(v, F.brow[1 - i][k], swap));
  const shiver = feel === "wide" && !late ? 0.03 * Math.sin(t * 41 + side) : 0; let cover = L0 + shiver; cover += (0.9 - cover) * 0.8 * nod; cover *= 1 - 0.7 * jump; cover *= 1 - pop; cover += (1 - cover) * blink;
  const big = eyes.glass ? 0.92 : feel === "wide" ? 1.18 : b === "stoned" ? 1.16 : 1.06, rx = eyes.rx * big, ry = eyes.ry * (eyes.glass ? 0.86 : feel === "wide" ? 1.18 : b === "stoned" ? 1.12 : 1.04) * (1 + (eyes.glass ? 0 : 0.12) * pop), low = F.low * (1 - pop), drop = F.drop * (1 - blink * 0.4), line = "#191722";
  const yl = -ry + 2 * ry * Math.min(0.97, Math.max(0, cover)), ye = low > 0.12 ? ry * (1 - 1.15 * low) : ry * 1.4;   // el borde del párpado de arriba y del de abajo (la mejilla que sube)
  const edge = (y: number, bow: number, k = 1) => { c.moveTo(-k * (rx + 4), y - side * drop * k); c.quadraticCurveTo(0, y + bow, k * (rx + 4), y + side * drop * k); }, cheek = (k = 1) => { c.quadraticCurveTo(0, ye - 10, -k * (rx + 4), ye + 7); };
  c.save(); c.lineJoin = "round"; c.lineCap = "round";
  // la bolsa de debajo, y el párpado hinchado
  c.fillStyle = eyes.dark ? (b === "hungover" ? "#4c3a66" : b === "drunk" ? "#5a3444" : "#7a2338") : K.bag; c.beginPath(); c.moveTo(-rx * 0.92, ry * 0.52); c.quadraticCurveTo(0, ry * (b === "hungover" ? 2.15 : 1.86), rx * 0.92, ry * 0.52); c.quadraticCurveTo(0, ry * 1.1, -rx * 0.92, ry * 0.52); c.fill();
  c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = eyes.dark ? "#666a76" : K.lid; c.fill();   // la piel del párpado (en los mapaches, el pelo del párpado, más claro que el antifaz)
  if (cover < 0.95) {
    c.save(); c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); c.clip(); c.beginPath(); edge(yl, 5); if (ye < ry) { c.lineTo(rx + 4, ye + 7); cheek(); } else { c.lineTo(rx + 8, ry + 12); c.lineTo(-rx - 8, ry + 12); } c.closePath(); c.clip();
    const [dx, dy] = drift(t, seed, side, b), u = Math.max(-rx * 0.5, Math.min(rx * 0.5, look[0] * 0.75 + dx * (1 - 0.6 * pop))), v = Math.max(-ry * 0.3, Math.min(ry * 0.42, (feel === "wide" ? 0 : Math.max(0, (yl + ye) / 2 - 3) * 0.62) + look[1] * 0.6 + dy)), ir = F.iris[i] * (1 - 0.35 * pop);
    const g = c.createRadialGradient(u, v, ir * 0.7, u * 0.4, v * 0.4, rx * 1.12); g.addColorStop(0, K.ball[0]); g.addColorStop(0.45, K.ball[1]); g.addColorStop(1, K.ball[2]); c.fillStyle = g; c.fillRect(-rx - 6, -ry - 6, 2 * rx + 12, 2 * ry + 12);
    c.strokeStyle = K.vein; for (let k = 0; k < K.veins; k++) { const a = ((k + 0.3 * hash(k, seed)) / K.veins) * Math.PI * 2 + side * 0.6, w = 0.22 * (k % 2 ? 1 : -1), r1 = ir + 2 + 3 * hash(k, seed + 2), P0 = (r: number, q: number) => [Math.cos(a + q) * r * (rx / ry), Math.sin(a + q) * r] as const, [x0, y0] = P0(ry * 1.02, 0), [x1, y1] = P0(ry * 0.78, w), [x2, y2] = P0(ry * 0.68, -w), [x3, y3] = P0(Math.min(r1, ry * 0.62), 0.4 * w); c.lineWidth = 3; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x1, y1, x2, y2); c.lineTo(x3, y3); c.stroke(); if (k % 2) { c.lineWidth = 2; c.beginPath(); c.moveTo(x2, y2); c.lineTo(...P0(ry * 0.52, 0.42)); c.stroke(); } }
    if (p.mood === "love") { const q = ir * 1.05 * (1 + 0.12 * Math.max(0, Math.sin(t * 9))); c.fillStyle = "#e8304a"; c.beginPath(); c.moveTo(u, v + q * 0.9); c.bezierCurveTo(u - q * 1.6, v - q * 0.2, u - q * 0.7, v - q * 1.3, u, v - q * 0.45); c.bezierCurveTo(u + q * 0.7, v - q * 1.3, u + q * 1.6, v - q * 0.2, u, v + q * 0.9); c.fill(); }
    else { const dot = (x: number, y: number, r: number, f: string) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, r, r, 0, 0, Math.PI * 2); c.fill(); }; dot(u, v, ir + 1.5, "#181822"); dot(u, v, ir - 1, eyes.iris); dot(u, v, ir * (b === "stoned" ? 0.74 : 0.6), "#0d0c16");   // fumado: la pupila enorme
      const w = b === "stoned" ? 1.25 : 1; dot(u - ir * 0.34, v - ir * 0.3, 4.1 * w * (ir / 14), "#ffffff"); dot(u + ir * 0.36, v + ir * 0.36, 2.1 * w * (ir / 14), "#e4f4ff"); if (b === "stoned") dot(u + ir * 0.1, v + ir * 0.62, 1.4, "#ffffff"); }
    c.fillStyle = "rgba(60,10,30,0.28)"; c.beginPath(); edge(yl, 5); c.lineTo(rx + 8, yl + side * drop + 6); c.quadraticCurveTo(0, yl + 12, -rx - 8, yl - side * drop + 6); c.closePath(); if (cover > 0.08) c.fill();   // la sombra del párpado sobre el ojo
    c.restore();
    if (ye < ry) { c.save(); c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); c.clip(); c.strokeStyle = line; c.lineWidth = 5; c.beginPath(); c.moveTo(rx + 4, ye + 7); cheek(); c.stroke(); c.restore(); }
  }
  c.strokeStyle = line; c.lineWidth = eyes.glass ? 4 : 6; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); c.stroke();
  if (cover > 0.05) { c.lineWidth = eyes.glass ? 6 : 8; c.beginPath(); edge(yl, 5, (rx * Math.sqrt(Math.max(0.05, 1 - (yl / ry) ** 2)) + 1.5) / (rx + 4)); c.stroke(); }   // el borde del párpado: la línea más gorda de la cara, de lado a lado del ojo
  if (cover > 0.3) { c.strokeStyle = eyes.dark ? "rgba(20,18,28,0.75)" : "rgba(120,48,40,0.6)"; c.lineWidth = 3; const yc = mix(-ry, yl, 0.42); c.beginPath(); c.moveTo(-rx * 0.62, yc + 3 - side * drop * 0.5); c.quadraticCurveTo(0, yc - 4, rx * 0.62, yc + 3 + side * drop * 0.5); c.stroke(); }   // el pliegue
  c.strokeStyle = eyes.dark ? (b === "hungover" ? "#8d78ab" : "#c46a78") : K.line; c.lineWidth = 4; for (const q of b === "hungover" ? [0, 8] : [0]) { c.beginPath(); c.moveTo(-rx * (0.72 - 0.012 * q), ry + 5 + q * 0.7); c.quadraticCurveTo(0, ry + 13 + q, rx * (0.72 - 0.012 * q), ry + 5 + q * 0.7); c.stroke(); }
  c.restore(); if (eyes.lashes) lash(ry * Math.max(0.12, 1 - cover * 1.1), yl);
  // la ceja: la del fumado, arriba, sujetando el párpado; la del borracho, cada una a su altura
  const wob = b === "drunk" ? 1.6 * Math.sin(t * 1.7 + side) : 0.8 * Math.sin(t * 0.8 + side), y0 = Math.max(-(eyes.roof ?? 99), -ry - 5 - B0[0] - 9 * jump - 8 * pop - accent + 3 * nod + wob), ar = B0[1] + (b === "drunk" ? 2.5 * Math.sin(t * 1.1 + 2 * side) : 0);
  c.beginPath(); c.moveTo(-20, y0 - side * ar); c.quadraticCurveTo(0, y0 - (F.flat ? 2 : 11), 20, y0 + side * ar); browStroke(F.flat ? 1.15 : 1);
}

/** Con los ojos cerrados (se ríe, bebe, grita) también se le nota: los párpados hinchados y colorados, y la bolsa de debajo. Va debajo de la raya del ojo. */
export function puffyLids(c: CanvasRenderingContext2D, eyes: Eyes, b: Buzz) {
  const K = INK[b], rx = eyes.rx * 1.12, ry = eyes.ry * 0.82; c.save(); c.fillStyle = eyes.dark ? (b === "stoned" ? "#8e2740" : b === "drunk" ? "#5a3444" : "#4c3a66") : b === "stoned" ? "rgba(232,48,66,0.5)" : K.bag; c.beginPath(); c.ellipse(0, 2, rx, ry, 0, 0, Math.PI * 2); c.fill();
  c.lineCap = "round"; c.strokeStyle = eyes.dark ? (b === "hungover" ? "#8d78ab" : "#d2566c") : K.line; c.lineWidth = 4; c.beginPath(); c.moveTo(-rx * 0.66, ry + 4); c.quadraticCurveTo(0, ry + 12, rx * 0.66, ry + 4); c.stroke(); c.restore();
}
/** LA BOCA CERRADA de quien va así (abierta, la de siempre, torcida: `lopsided`). El que habla solo pone la cara de bobo en las pausas de verdad: entre sílaba y sílaba, una raya torcida. */
export const resting = (p: Who) => !p.speaks || (BUZZ.quiet[0] > 0.1 && BUZZ.quiet[1] > 0.42);
/** Cuánto se le tuerce la boca al hablar (rad). */
export const lopsided = (t: number, seed: number, b: Buzz) => b === "stoned" ? 0.07 + 0.04 * Math.sin(t * 0.9 + seed) : b === "drunk" ? 0.17 * Math.tanh(3 * noise(t * 0.7, seed + 13)) : -0.05;
function tongue(c: CanvasRenderingContext2D, x: number, y: number, w: number, len: number, lean: number) {
  c.save(); c.translate(x, y); c.rotate(lean); c.beginPath(); c.moveTo(-w, -3); c.bezierCurveTo(-w * 1.12, len * 0.75, -w * 0.75, len * 1.12, 0, len * 1.12); c.bezierCurveTo(w * 0.75, len * 1.12, w * 1.12, len * 0.75, w, -3); c.closePath(); c.fillStyle = "#f4707c"; c.fill(); c.strokeStyle = "#200f19"; c.lineWidth = 4.5; c.stroke();
  c.strokeStyle = "rgba(160,40,60,0.6)"; c.lineWidth = 2.6; c.beginPath(); c.moveTo(0, 1); c.quadraticCurveTo(w * 0.12, len * 0.4, 0, len * 0.72); c.stroke(); c.restore();
}
/** La baba: cuelga, se estira y vuelve. */
function drool(c: CanvasRenderingContext2D, x: number, y: number, t: number, seed: number, max = 26) {
  const u = (t * 0.33 + hash(seed, 8)) % 1, L = u < 0.8 ? max * smooth(u / 0.8) : max * (1 - smooth((u - 0.8) / 0.08)), one = (y0: number, len: number, r: number) => { c.beginPath(); c.moveTo(x - r * 0.45, y0); c.bezierCurveTo(x - r * 0.4, y0 + len * 0.6, x - r, y0 + len * 0.7, x - r, y0 + len); c.arc(x, y0 + len, r, Math.PI, 0, true); c.bezierCurveTo(x + r, y0 + len * 0.7, x + r * 0.4, y0 + len * 0.6, x + r * 0.45, y0); c.closePath(); c.fillStyle = "#c9f0ff"; c.fill(); c.strokeStyle = "#4b9ccc"; c.lineWidth = 2.4; c.stroke(); };
  if (L > 3) one(y, L, 4.2);
}
export function tipsyMouth(c: CanvasRenderingContext2D, beard: boolean, p: Who & { mood: string }, t: number, b: Buzz) {
  const W = beard ? 35 : 27, D = beard ? 23 : 17, k = beard ? 1 : 0.8, seed = Math.round((p.fx ?? 0.5) * 97), feel = feelOf(p.mood) === "wide" && lands(p, b) < 0.5 ? "sleepy" : feelOf(p.mood), INKY = "#200f19", DARK = "#431020", hic = hicPop(hicNow(p)), n = noise(t * 0.6, seed + 3), rest = resting(p);
  c.save(); c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = INKY; c.lineWidth = 6.5;
  const wavy = (w: number, amp: number, tilt: number, dy = 0, N = 4) => { c.save(); c.rotate(tilt); c.beginPath(); c.moveTo(-w, dy); for (let i = 1; i <= N; i++) c.quadraticCurveTo(-w + (i - 0.5) * (2 * w / N), dy + (i % 2 ? -amp : amp) * 1.6, -w + i * (2 * w / N), dy); c.stroke(); c.restore(); };
  if (b === "drunk" && hic > 0.5) {   // ¡hic!: los labios en un punto y los mofletes hinchados
    c.fillStyle = DARK; c.beginPath(); c.ellipse(2, 2, 9 * k, 8 * k, 0, 0, Math.PI * 2); c.fill(); c.stroke(); c.lineWidth = 5; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * W * 0.92, 0, 13 * k, s > 0 ? -1.1 : Math.PI - 1.1, s > 0 ? 1.1 : Math.PI + 1.1); c.stroke(); }
  } else if (!rest) { c.save(); c.rotate(lopsided(t, seed, b)); c.beginPath(); if (feel === "blue" || b === "hungover") { c.moveTo(-W * 0.8, 5); c.quadraticCurveTo(0, -8, W * 0.8, 5); } else { c.moveTo(-W * 0.85, 1); c.quadraticCurveTo(W * 0.1, 12, W, -8); } c.stroke(); c.restore();
  } else if (feel === "wide") {
    if (b === "stoned") { c.lineWidth = 7; wavy(W * 1.12, 5.5 + 1.2 * Math.sin(t * 37), 0.04, 3, 6); }   // paranoico: le castañetea
    else { c.save(); c.rotate(0.22 + 0.06 * n); c.fillStyle = DARK; c.beginPath(); c.ellipse(4, 5, W * 0.5, D * 0.72, 0, 0, Math.PI * 2); c.fill(); c.save(); c.clip(); c.fillStyle = "#f4707c"; c.beginPath(); c.ellipse(4, 5 + D * 0.62, W * 0.42, D * 0.42, 0, 0, Math.PI * 2); c.fill(); c.restore(); c.stroke(); c.restore(); }
  } else if (feel === "blue" || b === "hungover") {   // el puchero que tiembla
    const j = feel === "blue" ? 1.6 * Math.sin(t * 23) : 0; c.save(); c.rotate(b === "hungover" ? -0.06 : 0.09 * Math.sign(n || 1)); c.beginPath(); c.moveTo(-W, 9); c.bezierCurveTo(-W * 0.55, -15 + j, -W * 0.1, 2 - j, W * 0.1, -7 + j); c.bezierCurveTo(W * 0.4, -15 - j, W * 0.8, 0, W * 1.02, 11); c.stroke(); c.lineWidth = 4.5; c.beginPath(); c.moveTo(-W * 0.32, 11 + j); c.quadraticCurveTo(0, 15 + j, W * 0.36, 10 + j); c.stroke(); c.restore();
  } else if (feel === "mad") { c.lineWidth = 7.5; wavy(W, b === "drunk" ? 5 : 2.5, 0.1, 3, 4);
  } else if (feel === "puzzled") { wavy(W * 0.72, 4.5, 0.16, 2, 3); if (b !== "stoned") void 0; else tongue(c, W * 0.42, 6, 8 * k, 13 * k, -0.15);
  } else if (feel === "sleepy") {   // la mandíbula floja, y la baba
    c.save(); c.rotate(0.16); c.fillStyle = DARK; c.beginPath(); c.ellipse(0, 6, W * 0.56, D * 0.52, 0, 0, Math.PI * 2); c.fill(); c.save(); c.clip(); c.fillStyle = "#f4707c"; c.beginPath(); c.ellipse(3, 6 + D * 0.46, W * 0.44, D * 0.32, 0, 0, Math.PI * 2); c.fill(); c.restore(); c.stroke(); c.restore(); drool(c, W * 0.46, 12 * k, t, seed, 26 * k);
  } else if (b === "stoned") {   // SONRISA DE BOBO: torcida, medio abierta, con la lengua colgando por un lado
    const g = feel === "glad" ? 1.16 : 1, y1 = -7, y2 = -15; c.fillStyle = DARK; c.beginPath(); c.moveTo(-W * 1.2 * g, y1); c.bezierCurveTo(-W * 0.8, D * 1.1 * g, W * 0.62, D * 1.24 * g, W * 1.14 * g, y2); c.quadraticCurveTo(W * 0.1, 5, -W * 1.2 * g, y1); c.closePath(); c.fill(); c.stroke();
    c.lineWidth = 5; for (const [x, y, s] of [[-W * 1.2 * g, y1, -1], [W * 1.14 * g, y2, 1]] as const) { c.beginPath(); c.moveTo(x + s * 1, y - 8); c.quadraticCurveTo(x + s * 6, y - 1, x + s * 1, y + 6); c.stroke(); }   // las comisuras
    tongue(c, W * 0.34, D * 0.4 * g, 12 * k, (24 + 2.5 * Math.sin(t * 1.9)) * k, -0.16 + 0.07 * Math.sin(t * 1.3)); drool(c, -W * 0.6, D * 0.42 * g, t, seed, 20 * k);
  } else {   // BORRACHO CONTENTO: la sonrisa le baila en la cara
    const s = n > 0 ? 1 : -1; c.save(); c.scale(s, 1); if (feel === "glad") { c.fillStyle = DARK; c.beginPath(); c.moveTo(-W * 1.05, 4); c.bezierCurveTo(-W * 0.7, D * 1.0, W * 0.55, D * 1.5, W * 1.22, -13); c.bezierCurveTo(W * 0.6, 2, W * 0.1, -9, -W * 0.25, 1); c.quadraticCurveTo(-W * 0.6, 9, -W * 1.05, 4); c.closePath(); c.fill(); c.stroke(); tongue(c, W * 0.1, D * 0.72, 10 * k, 15 * k, 0.12); }
    else { c.lineWidth = 7; c.beginPath(); c.moveTo(-W * 1.08, 1); c.bezierCurveTo(-W * 0.72, -13, -W * 0.5, 15, -W * 0.05, 10); c.bezierCurveTo(W * 0.42, 5, W * 0.55, 13, W * 1.16, -12); c.stroke(); tongue(c, W * 0.36, 9, 8.5 * k, 12 * k, -0.2); }
    c.lineWidth = 5; c.beginPath(); c.moveTo(W * 1.18, -20); c.quadraticCurveTo(W * 1.34, -12, W * 1.2, -5); c.stroke(); c.restore();
  }
  c.restore();
}
/** Los colores: nariz y mofletes del borracho, con sus rayitas; la palidez de la resaca. `x`, `y`: dónde cae el moflete en la textura de cada uno; `nose`: también una banda por encima de la nariz. */
export function tipsyMarks(c: CanvasRenderingContext2D, p: Who & { mood: string }, t: number, b: Buzz, at: { x: number; y: number; dark?: boolean }) {
  c.save(); c.lineCap = "round"; const glow = b === "drunk" ? 0.86 + 0.08 * Math.sin(t * 2.3) : 0.55;
  for (const s of [-1, 1]) { const x = 128 + s * at.x; if (b === "hungover") continue;
    c.fillStyle = b === "drunk" ? `rgba(240,58,62,${glow})` : `rgba(255,96,104,${glow})`; c.beginPath(); c.ellipse(x, at.y, b === "drunk" ? 23 : 17, b === "drunk" ? 14 : 10, 0, 0, Math.PI * 2); c.fill();
    if (b === "drunk") { c.strokeStyle = "#b3132a"; c.lineWidth = 3.4; for (const j of [-1, 0, 1]) { c.beginPath(); c.moveTo(x + j * 9 + 3, at.y - 6); c.lineTo(x + j * 9 - 3, at.y + 6); c.stroke(); } } }
  c.restore();
}

// ------------------------------------------------------------------ el cuerpo
/** Huyendo o asustado anda como cualquiera que huye; con lo demás manda cómo va. */
const FLEES = new Set(["scared", "shock"]);
/** Con qué andares va: los del guion o los de quien ha bebido (Gait, Pace; = engine/buzz.gait_mood). */
export const gaitMood = (p: Who, m0?: string): string => { const m = p.mood0 ?? p.mood ?? m0 ?? "neutral", b = buzzOf(p); return !b || FLEES.has(m) ? m : b; };
/** SE VA CAYENDO (borracho): se inclina despacio hacia un lado, cada vez más, y cuando ya casi, un pasito y se endereza de golpe… hacia el otro. `lean` −1…1; `fix` 0…1, el momento de salvarse. No es un vaivén: nadie sabe
 *  cuándo le toca. */
export function teeter(t: number, seed: number): { lean: number; fix: number; side: number } {
  let s = -1.4 * hash(seed, 2), was = 0, side = hash(seed, 5) < 0.5 ? -1 : 1;
  for (let k = 0; k < 4000; k++) { const T = 1.15 + 1.15 * hash(k, seed + 31), a = 0.6 + 0.4 * hash(k, seed + 37), u = t - s; if (u < T || k === 3999) { const go = smooth(u / 0.3), creep = 0.5 + 0.5 * (u / T) ** 2, over = 0.22 * Math.exp(-u * 7) * Math.sin(Math.min(Math.PI, u * 9)); return { lean: mix(was, side * a * creep, go) + side * a * over, fix: u < 0.34 ? Math.sin((u / 0.34) * Math.PI) : 0, side }; }
    was = side * a; s += T; side = hash(k, seed + 43) < 0.82 ? -side : side; }
  return { lean: 0, fix: 0, side };
}
/** Cuánto se nota en cada gesto: de pie, todo; con la mano en la cara o tocando algo, la cintura y poco; andando o sentado, de cintura para arriba; tumbado o colgado, nada. */
const WHOLE = new Set(["lie", "sleep", "faint", "dead", "fall", "hang", "climb", "sit_down", "stand_up", "kneel", "spin", "crawl", "dive", "touch"]), GOING = new Set(["walk", "run", "sneak", "dance", "jump"]), HANDY = new Set(["facepalm", "cover", "ears", "listen", "cry", "scream", "look", "salute", "think", "eat", "drink", "phone", "call", "kiss", "whisper", "cheek", "cough", "yawn", "hug", "handshake", "high_five", "shove", "punch", "slap", "pull", "give", "grab", "steal", "open_door", "use", "push", "write", "throw", "plead", "shush"]);
type Rigged = { body: THREE.Object3D; torso: THREE.Object3D; head: THREE.Object3D; L: { hip: THREE.Object3D; knee: THREE.Object3D }; R: { hip: THREE.Object3D; knee: THREE.Object3D }; LA?: { sh?: THREE.Object3D; el: THREE.Object3D }; RA?: { sh?: THREE.Object3D; el: THREE.Object3D } };
type Leg = { hip: THREE.Object3D; knee: THREE.Object3D };
/** Lo que se ha inclinado de más en este fotograma, por si hay que devolverlo (`swayIn`). */
const SWAY = new WeakMap<THREE.Object3D, { roll: number; tip: number }>();
/** LOS PIES, CLAVADOS: guarda dónde está cada tobillo, mueve la cadera (`dx` a un lado, `dy` hacia abajo) y dobla cada pierna lo justo para que siga ahí, con el zapato como estaba. (La cuenta de `plant` vale con la pierna
 *  recta; con la rodilla ya un poco doblada, el pie de apoyo se levantaba 12 cm en cada pasito.) */
export function hipShift(body: THREE.Object3D, legs: Leg[], dx: number, dy: number) {
  const up = new THREE.Matrix4(), all = legs.map((g) => { body.updateMatrix(); g.hip.updateMatrix(); g.knee.updateMatrix(); const L1 = -g.knee.position.y, S = g.hip.position.y + g.knee.position.y, L2 = S - S / 3, at = new THREE.Vector3(0, -L2, 0).applyMatrix4(g.knee.matrix).applyMatrix4(g.hip.matrix).applyMatrix4(body.matrix); return { g, L1, L2, at, sole: ((g.knee.userData.ang as number) ?? -(g.hip.rotation.x + g.knee.rotation.x)) + g.hip.rotation.x + g.knee.rotation.x }; });
  body.position.x += dx; const to = (at: THREE.Vector3, hip: THREE.Object3D) => { body.updateMatrix(); return at.clone().applyMatrix4(up.copy(body.matrix).invert()).sub(hip.position); };
  let low = Math.max(0, dy); for (const { g, L1, L2, at } of all) { const d = to(at, g.hip), far = Math.max(0, (L1 + L2) * 0.9995) ** 2 - d.x * d.x - d.z * d.z; low = Math.max(low, -d.y - Math.sqrt(Math.max(0.01, far))); }
  body.position.y -= Math.min(low, 0.3 * (all[0]?.g.hip.position.y || 0.7));
  for (const { g, L1, L2, at, sole } of all) { const d = to(at, g.hip), D = Math.min(d.length(), (L1 + L2) * 0.9999), k = Math.acos(Math.max(-1, Math.min(1, (D * D - L1 * L1 - L2 * L2) / (2 * L1 * L2)))), b = Math.atan2(L2 * Math.sin(k), L1 + L2 * Math.cos(k)), ry = g.hip.rotation.y, cy = Math.cos(ry), sy = Math.sin(ry);
    const z = Math.asin(Math.max(-0.9, Math.min(0.9, (d.x + sy * D * Math.sin(b)) / (cy * D * Math.cos(b))))), X = D * Math.cos(b) * Math.sin(z), Y = -D * Math.cos(b) * Math.cos(z), Z = -sy * X - cy * D * Math.sin(b); let x = Math.atan2(d.z, d.y) - Math.atan2(Z, Y); x = Math.atan2(Math.sin(x), Math.cos(x));
    g.hip.rotation.x = x; g.hip.rotation.z = z; g.knee.rotation.x = k; (g.knee.userData.flat as ((a: number) => void) | undefined)?.(sole - x - k); }
}
/** EL CUERPO DE QUIEN VA ASÍ, encima del gesto que esté haciendo (después de colocarlo: las poses que se sostienen se calculan en un instante fijo y se comían el balanceo). Los pies no se mueven del suelo: las piernas compensan. */
export function tipsyBody(q: Rigged, p: Who & { calm?: boolean; pin?: boolean; firm?: boolean; pair?: number; prop?: string; ride?: string; room?: number; span?: [number, number, number, number]; from?: string }, t: number, b: Buzz) {
  const ps = p.pose ?? "stand", seed = Math.round((p.fx ?? 0.5) * 97), feel = feelOf(p.mood ?? ""), hic = hicNow(p), pop = b === "drunk" ? hicPop(hic) : 0, { body, torso, head } = q;
  if (hic > -HIC.before && b === "drunk") {   // ¡HIC!: coge aire, da un bote y la cabeza se le va hacia atrás
    const air = hic < 0 ? smooth((hic + HIC.before) / HIC.before) : 0, hop = hic >= 0 && hic < 0.16 ? Math.sin((hic / 0.16) * Math.PI) : 0, ring = hic > 0 ? Math.exp(-hic * 6.5) * Math.cos(hic * 19) : 0; if (!WHOLE.has(ps)) body.position.y += 0.035 * hop; torso.scale.y *= 1 + 0.03 * air + 0.07 * hop; torso.scale.x *= 1 - 0.02 * hop; head.rotation.x += 0.07 * air - 0.2 * ring; head.rotation.z += 0.05 * ring * (seed % 2 ? 1 : -1);
    if (hop > 0) for (const [A, sd] of [[q.LA, -1], [q.RA, 1]] as const) if (A?.sh && !HANDY.has(ps) && !p.prop) A.sh.rotation.z += sd * 0.16 * hop; }
  const nod = nods(p, seed, b, feel), sit = ps === "sit", go = GOING.has(ps), hand = HANDY.has(ps) || !!p.pin;
  if (!hand) head.rotation.x += 0.26 * nod[0] - 0.14 * nod[1];   // se le cae la barbilla y la levanta de golpe, con los párpados
  if (WHOLE.has(ps) || p.calm) return;
  const K = (hand ? 0.45 : 1) * (p.pair !== undefined ? 0.6 : 1) * (p.firm ? 0.6 : 1) * (p.ride ? 0.7 : 1) * (feel === "wide" ? 0.5 : 1), IN = p.from === undefined ? 1 : smooth(p.bt / 0.3);
  let dx = 0, dy = 0, lean = 0, roll = 0, tip = 0, fix = 0, side = 1;
  if (b === "drunk") { const w = teeter(t, seed), late = teeter(t - 0.15, seed); lean = w.lean; fix = w.fix; side = w.side; dx = 0.075 * lean; dy = 0.02 * Math.abs(lean) + 0.05 * fix; roll = -0.15 * lean; tip = -0.2 * late.lean; torso.rotation.y += 0.09 * noise(t * 0.5, seed + 3) * K * IN; head.rotation.x += 0.05 * Math.sin(t * 1.3 + seed) * K * IN; }
  else if (b === "stoned") { const w = t * 1.05 + seed; dx = 0.032 * Math.sin(w); roll = 0.045 * Math.sin(w - 0.5); tip = 0.075 * Math.sin(w - 1.25); torso.rotation.x -= 0.035 * K * IN * (go ? 0 : 1); }   // flota
  else { torso.rotation.x += 0.1 * K * IN * (go ? 0.4 : 1); tip = 0.05 * Math.sin(t * 0.7 + seed); dx = 0.02 * Math.sin(t * 0.8 + seed); }   // la resaca pesa
  const k = K * IN; if (p.span) { const [lo, hi, rx] = p.span, s = Math.sign(dx * rx) || 1, most = 2.4 * (s > 0 ? hi : -lo), want = Math.abs(dx) + 0.75 * Math.abs(roll), f = Math.min(1, Math.max(0.15, most / Math.max(0.01, want * k))); dx *= f; roll *= f; tip *= 0.5 + 0.5 * f; }   // plano puesto a mano, pegado al borde: hacia ese lado no se va
  torso.rotation.z += roll * k; if (!hand) head.rotation.z += tip * k; SWAY.set(torso, { roll: roll * k, tip: hand ? 0 : tip * k }); if (go || sit || p.ride) return;
  hipShift(body, [q.L, q.R], dx * k, dy * k);
  if (fix > 0.02) { const g = side > 0 ? q.R : q.L; g.hip.rotateX(-0.5 * fix * k); g.knee.rotateX(1.0 * fix * k);   // el pasito con el que se salva, y los brazos que se le van
    if (!hand) for (const [A, sd] of [[q.LA, -1], [q.RA, 1]] as const) if (A?.sh && Math.abs(A.sh.rotation.z) < 0.6 && A.sh.rotation.x > -0.9) A.sh.rotation.z += sd * 0.42 * fix * k; }
}

/** QUE AL TAMBALEARSE NO SE LE VAYA LA CARA DEL CUADRO: con el encuadre ya decidido (él está pegado al borde porque al otro lado está lo que se nombra), se inclina hacia ese lado solo hasta donde la cara cabe entera.
 *  Nunca quita más de lo que puso `tipsyBody`: si ya se salía por otra cosa (entra andando), se queda como estaba. */
export function swayIn(c: THREE.PerspectiveCamera, root: THREE.Object3D) {
  const q = root.userData.rig as Rigged | undefined, w = q && SWAY.get(q.torso); if (!q || !w || !root.visible) return; const right = new THREE.Vector3(1, 0, 0).applyQuaternion(c.quaternion), P = new THREE.Vector3(), Q = new THREE.Vector3();
  const out = () => { q.head.updateWorldMatrix(true, false); const s = q.head.getWorldScale(Q).x, u = q.head.localToWorld(P.set(0, 0.26, 0)).clone().project(c).x; return Math.abs(u) + Math.abs(P.addScaledVector(right, 0.47 * s).project(c).x - u); };
  const a = out(); if (a <= 1) return; q.torso.rotation.z -= w.roll; q.head.rotation.z -= w.tip; const b = out(), keep = b >= a ? 1 : Math.max(0, 1 - (a - 1) / (a - b)); q.torso.rotation.z += w.roll * keep; q.head.rotation.z += w.tip * keep; (root.userData.redrape as (() => void) | undefined)?.(); q.torso.updateWorldMatrix(true, true);
}

// ------------------------------------------------------------------ la nariz y las pompas
const BUB = new WeakMap<THREE.Object3D, THREE.Sprite[]>(), NOSE = new WeakMap<THREE.Object3D, { m: THREE.Mesh; base: THREE.Material; red: THREE.MeshToonMaterial; s: THREE.Vector3 } | null>();
let TEX: THREE.Texture | null = null;
/** Una pompa: el borde de tinta, el brillo y casi nada dentro. */
function bubbleTex(): THREE.Texture { if (TEX) return TEX; const cv = document.createElement("canvas"); cv.width = cv.height = 128; const c = cv.getContext("2d")!; c.beginPath(); c.arc(64, 64, 52, 0, Math.PI * 2); c.fillStyle = "rgba(222,244,255,0.78)"; c.fill(); c.lineWidth = 9; c.strokeStyle = "#191722"; c.stroke(); c.lineCap = "round"; c.lineWidth = 9; c.strokeStyle = "#ffffff"; c.beginPath(); c.arc(64, 64, 34, Math.PI * 1.02, Math.PI * 1.5); c.stroke(); c.beginPath(); c.arc(88, 84, 5, 0, Math.PI * 2); c.fillStyle = "#ffffff"; c.fill(); TEX = new THREE.CanvasTexture(cv); TEX.colorSpace = THREE.SRGBColorSpace; return TEX; }
/** Se llama con el personaje ya colocado, en cada fotograma: la nariz colorada y, con el hipo, dos pompas que le salen de la boca. `over`: a la capa de los signos (Cartoon.overInk). */
export function tipsyPass(root: THREE.Object3D, p: Who & Parameters<typeof tipsyBody>[1], t: number, over: (scene: THREE.Scene, o: THREE.Object3D) => void) {
  const b = buzzOf(p), q = root.userData.rig as Rigged | undefined; let N = NOSE.get(root);
  if (b === "drunk" || N) { if (N === undefined) { let m: THREE.Mesh | null = null; root.traverse((o) => { if (!m && o.userData.nose) m = o as THREE.Mesh; }); const M = m as THREE.Mesh | null; if (M) { const base = M.material as THREE.MeshToonMaterial, red = base.clone(); red.onBeforeCompile = base.onBeforeCompile; red.defines = { ...(base.defines ?? {}) }; red.color.set((M.userData.nose as number) || 0xf0322c); N = { m: M, base, red, s: M.scale.clone() }; M.userData.still = N.s; /* su tamaño de siempre: con él se mide la cabeza (Clear.atRest) */ } else N = null; NOSE.set(root, N); }
    if (N) { const on = b === "drunk"; N.m.material = on ? N.red : N.base; N.m.scale.copy(N.s).multiplyScalar(on ? 1.1 + 0.05 * hicPop(hicNow(p)) : 1); } }
  if (q) SWAY.delete(q.torso); if (b && q) { tipsyBody(q, p, t, b); (root.userData.redrape as (() => void) | undefined)?.(); }   // y la falda, otra vez sobre las piernas: al dar el pasito asomaba el muslo por la tela
  const u = b === "drunk" ? hicNow(p) : -1; let B = BUB.get(root); if (u < 0 && !B) return;
  if (!B) { let s: THREE.Object3D = root; while (s.parent) s = s.parent; if (!(s as THREE.Scene).isScene) return; B = [0, 1, 2].map(() => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubbleTex(), depthTest: false, toneMapped: false })); o.visible = false; o.userData.air = true; o.renderOrder = 11; s.add(o); over(s as THREE.Scene, o); return o; }); BUB.set(root, B); }
  const head = q?.head; B.forEach((o, i) => { const v = (u - 0.04 - 0.13 * i) / (0.95 + 0.12 * i); o.visible = !!head && root.visible && u >= 0 && v > 0 && v < 1; if (!o.visible || !head) return;
    head.updateWorldMatrix(true, false); const sd = (Math.round((p.fx ?? 0.5) * 97) + i) % 2 ? 1 : -1, sc = root.getWorldScale(new THREE.Vector3()).x, r = [0.085, 0.055, 0.04][i] * sc; head.localToWorld(o.position.set(0.04 * sd, 0.15, 0.42)); o.position.x += sd * sc * (0.05 + (0.4 + 0.07 * i) * smooth(v * 2.4) + 0.025 * Math.sin(v * 13 + i)); o.position.y += sc * ((0.62 + 0.1 * i) * v ** 1.6 - 0.05 * Math.sin(Math.min(1, v * 3) * Math.PI)); o.scale.setScalar(2 * r * (v < 0.16 ? smooth(v / 0.16) : v > 0.94 ? 1.25 : 1 + 0.05 * Math.sin(v * 30))); (o.material as THREE.SpriteMaterial).opacity = v > 0.94 ? 0.5 : 1; });
}
