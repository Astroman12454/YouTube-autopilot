/** LOS ANIMALES ACTÚAN (27-12-2026, Luis: «sí» a que los animales y los sentados también actúen). Los del kit (caballos, vacas, ocas, el perro del jardín) movían la cabeza de un lado a otro sin parar, con un seno, todos al
 *  mismo compás: muñecos de feria. Un animal de dibujos hace lo contrario: se queda QUIETO mirando y, de golpe, cambia: gira la cabeza, la ladea, levanta las orejas; y vuelve a quedarse quieto. Cada especie a su manera: el
 *  caballo despacio y con peso, el perro ladea la cabeza, el pájaro a tirones, el que se da importancia casi nada.
 *  `wild` es el reloj (función pura del segundo del vídeo y de la voz: a veces cambian con la palabra fuerte, un pelo tarde, porque la han oído) y `acts` lo pone en la cabeza, las orejas y el rabo de una pieza, ENCIMA de lo que
 *  la pieza ya hace (mirar al suelo, masticar, decir que no). Pieza de animal nueva: `acts(k, cabeza, { nose, temper, ears, tail })` al final, y su vaivén de siempre multiplicado por `still()`. */
import type * as THREE from "three";
import { hash, VOICE } from "./Natural";
import { swing } from "./Keys";
import { has } from "./upgrades";
/* eslint-disable @typescript-eslint/no-explicit-any */
type O = any;
export type Temper = "calm" | "curious" | "bird" | "stern";
/** Giro (hacia un lado), cabezada (+ abajo) y ladeo de cada postura; `e`: orejas (1, tiesas hacia delante; −1, caídas). */
type Look = { y: number; p: number; t: number; e: number };
const L = (y: number, p: number, t: number, e = 0): Look => ({ y, p, t, e }), REST = L(0, 0, 0);
const LOOKS: Record<Temper, Look[]> = {
  calm: [L(0.06, -0.13, 0, 1), L(0.3, 0.02, 0.07), L(0.04, 0.17, 0.12, -0.7), L(0.24, -0.05, -0.05, 0.6), L(0.08, 0.02, 0.2, -0.3), L(0, 0, 0, 0.4)],
  curious: [L(0.05, 0, 0.36, 1), L(0.34, -0.08, 0.06, 0.6), L(0.04, 0.09, 0.28, -0.5), L(0.1, -0.2, 0, 1), L(0.28, 0.03, 0.14)],
  bird: [L(0.5, 0, 0), L(0.06, 0.04, 0.34), L(0.42, -0.1, 0.08), L(0.12, 0.26, 0.16), L(0, -0.14, 0), L(0.3, 0.02, 0.24)],
  stern: [L(0.12, 0.05, 0.03, 0.4), L(0.02, -0.06, 0.08), L(0.16, 0.0, 0), L(0, 0.09, 0.05, -0.4)],
};
/** Segundos que aguanta cada postura (de, a), lo que tarda en pasar a la siguiente y cuánto se pasa de largo. */
const PACE: Record<Temper, [number, number, number, number]> = { calm: [1.3, 2.9, 0.27, 0.1], curious: [0.95, 2.2, 0.18, 0.16], bird: [0.5, 1.5, 0.1, 0.07], stern: [1.9, 3.8, 0.32, 0.05] };
export const LOUD = 0.85;
/** Los dos cambios de alrededor del segundo `T` del vídeo: el de antes y el que toca. A su aire y, seis de cada diez veces, con la palabra más fuerte (cada uno con su retraso: dos caballos juntos no giran a la vez). */
export function beastKeys(T: number, seed: number, temper: Temper): [{ at: number; n: number }, { at: number; n: number }] {
  const V = VOICE.list ?? [], [lo, hi] = PACE[temper], late = 0.09 + 0.24 * hash(seed, 3); let a = { at: -9, n: 0 }, b = a, i = 0;
  for (let n = 1; n < 900; n++) {
    const fill = n === 1 ? 0.25 + (hi - lo) * hash(seed, 7) : b.at + lo + (hi - lo) * hash(n, seed * 1.7 + 9); let at = fill;
    for (; i < V.length; i++) { const v = V[i][0] + late; if (v < b.at + 0.62 * lo) continue; if (v > fill) break; if (V[i][1] >= LOUD && hash(i, seed + 31) < 0.6) { at = v; i++; break; } }
    if (at - 0.09 > T) break; a = b; b = { at, n };
  }
  return [a, b];
}
const pose = (n: number, seed: number, temper: Temper): Look => { if (!n) return REST; const M = LOOKS[temper], q = M[(Math.floor(hash(seed, 11) * M.length) + n) % M.length], s = (n % 2 ? 1 : -1) * (hash(seed, 13) < 0.5 ? 1 : -1); return { y: s * q.y, p: q.p, t: s * q.t, e: q.e }; };
const bump = (u: number, d: number) => (u <= 0 || u >= d ? 0 : Math.sin((u / d) * Math.PI));
export type Wild = { yaw: number; pitch: number; tilt: number; /** orejas: 1 tiesas, −1 caídas */ ear: number; /** tic de cada oreja (izquierda, derecha) */ flick: [number, number]; /** latigazo del rabo, −1…1 */ tail: number; /** ojos cerrados al girar */ blink: number; /** escarba con una pata: 0–1, de vez en cuando */ paw: number };
/** Qué hace un animal en este instante. `seed`: el suyo. */
export function wild(t: number, seed: number, temper: Temper = "calm"): Wild {
  const T = VOICE.list ? VOICE.now : t, [a, b] = beastKeys(T, seed, temper), A = pose(a.n, seed, temper), B = pose(b.n, seed, temper), [, , move, over] = PACE[temper], x = T - b.at, u = b.n ? swing(x, 0.1, over, move) : 1, w = b.n ? swing(x + 0.05, 0, 0.3, 0.6 * move) : 1, mix = (k: keyof Look, v: number) => A[k] + (B[k] - A[k]) * v;   // las orejas, un pelo antes que la cabeza
  const flick = [0, 1].map((s) => { const P = 2.9, q = t + 17 * hash(seed, 21 + s), i = Math.floor(q / P), f = q - i * P - 1.9 * hash(i, seed + 23 + s); return hash(i, seed + 29 + s) < 0.6 ? bump(f, 0.13) + 0.7 * bump(f - 0.17, 0.12) : 0; }) as [number, number];
  const Q = 3.4, q = t + 13 * hash(seed, 41), i = Math.floor(q / Q), f = q - i * Q - 0.9 * hash(i, seed + 43), tail = f > 0 && hash(i, seed + 47) < 0.75 ? Math.exp(-1.9 * f) * Math.sin(8.2 * f) * (hash(i, seed + 49) < 0.5 ? 1.35 : -1.35) : 0;
  const Z = 6.1, z = t + 19 * hash(seed, 61), j = Math.floor(z / Z), g = z - j * Z - 3 * hash(j, seed + 63), paw = hash(j, seed + 67) < 0.7 ? Math.max(bump(g, 0.42), 0.85 * bump(g - 0.46, 0.4)) : 0;
  return { yaw: mix("y", u), pitch: mix("p", u) + 0.012 * Math.sin(t * 1.9 + seed), tilt: mix("t", u), ear: mix("e", w) + 0.6 * bump(x + 0.05, 0.4), flick, tail, blink: Math.abs(B.y - A.y) + Math.abs(B.t - A.t) > 0.24 ? bump(x + 0.02, 0.15) : 0, paw };
}
/** Lo que queda del vaivén de siempre: con el dibujo limpio, un hilo. */
export const still = (k = 0.22) => (has("clean_frame") ? k : 1);
/** La postura de un eje, sumada a lo que la pieza haya puesto en este fotograma (si no lo toca, a como la construyó): nunca se acumula. */
export function layer(h: THREE.Object3D) {
  const keep = { x: h.rotation.x, y: h.rotation.y, z: h.rotation.z }, set = { ...keep };
  return (ax: "x" | "y" | "z", v: number) => { if (h.rotation[ax] !== set[ax]) keep[ax] = h.rotation[ax]; h.rotation[ax] = set[ax] = keep[ax] + v; };
}
const topOf = (k: O, h: O): O => { let r = h; while (r.parent && r.parent !== k.s) r = r.parent; return r; };
/** El número de cada animal: por dónde está puesto y en qué orden se hizo. */
export const beastSeed = (k: O, h: O) => { const r = topOf(k, h).position; return 1 + (Math.abs(Math.round(r.x * 17 + r.z * 31)) % 89) + (k.ups?.length ?? 0) * 3; };
/** Pone al animal a actuar. `nose`: hacia dónde mira el morro en la pieza (`x`, los del kit de siempre; `z`, los que miran al público). `ears`: grupos o bolas de las orejas (izquierda, derecha); `tail`: el rabo, con el eje
 *  en que se menea y cuánto; `neck`: el cuello, que pone su parte del giro; `k`: cuánto actúa (o una función: 0 mientras dice que no). */
export function acts(k: O, h: O, o: { nose?: "x" | "z"; temper?: Temper; ears?: O[]; ear?: number; tail?: [O, "x" | "y" | "z", number]; neck?: O; k?: number | (() => number); seed?: number } = {}) {
  if (!k.ups || !h) return; const seed = o.seed ?? beastSeed(k, h), X = o.nose === "x", H = layer(h), E = (o.ears ?? []).map((e: O) => layer(e)), T = o.tail && layer(o.tail[0]), N = o.neck && layer(o.neck), nk = N ? 0.4 : 0;
  k.ups.push((t: number) => { if (!has("clean_frame")) return; const w = wild(t, seed, o.temper), q = typeof o.k === "function" ? o.k() : o.k ?? 1;
    H("y", q * (1 - 0.6 * nk) * w.yaw); if (X) { H("z", -q * w.pitch); H("x", q * w.tilt); } else { H("x", q * w.pitch); H("z", q * w.tilt); }
    if (N) { N("y", q * nk * w.yaw); N(X ? "z" : "x", (X ? -1 : 1) * q * 0.5 * nk * w.pitch); N(X ? "x" : "z", q * 0.35 * nk * w.tilt); }
    E.forEach((e, i) => { const s = i % 2 ? 1 : -1, r = (o.ear ?? 1) * (0.22 * w.ear - 0.5 * w.flick[i % 2]); e(X ? "x" : "z", -s * r); });   // tiesas, se juntan arriba; el tic las echa hacia fuera
    if (T && o.tail) T(o.tail[1], o.tail[2] * w.tail); });
}
