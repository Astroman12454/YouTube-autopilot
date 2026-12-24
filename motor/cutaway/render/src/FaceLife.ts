/** OBJETOS CON CARA VIVOS (24-12-2026, «el abeto hijo de Rocco» entero en movimiento): el arbolito era el coprotagonista, salía en el 40 %
 *  del vídeo y era una estatua: ni parpadeaba ni miraba. Cualquier pieza del kit con dos ojos (blanco + pupila) parpadea y mira alrededor
 *  sola, sin que la pieza tenga que hacer nada: se apuntan las bolas que crea y se buscan las parejas. Función pura del tiempo. */
import { hash } from "./Natural";
/* eslint-disable @typescript-eslint/no-explicit-any */
type O = any;
type Ball = { r: number; c: number; x: number; y: number; z: number; p: O; m: O };
const dark = (c: number) => ((c >> 16) & 255) + ((c >> 8) & 255) + (c & 255) < 150;

/** Parpadeo: 0 abierto … 1 cerrado. Cada 2,2–4,4 s, de vez en cuando doble. */
export function blinkAt(t: number, seed: number) {
  const P = 3.3, x = t + 20 * hash(seed, 3), i = Math.floor(x / P), at = 0.3 + 1.9 * hash(i, seed), f = x - i * P - at, D = 0.17;
  const one = (u: number) => (u <= 0 || u >= D ? 0 : Math.sin((u / D) * Math.PI));
  return Math.max(one(f), hash(i, seed + 9) > 0.7 ? one(f - 0.25) : 0);
}
/** Hacia dónde mira: salta de un sitio a otro y se queda (los ojos no se deslizan). */
export function gazeAt(t: number, seed: number, him?: number): [number, number] {
  const P = 1.15, x = t + 11 * hash(seed, 5), i = Math.floor(x / P), u = Math.min(1, (x - i * P) / 0.09);
  const g = (k: number, a: number) => him !== undefined && hash(k, seed + 77) < 0.55 ? (a === 21 ? him : 0.1) : (hash(k, seed + a) < 0.4 ? 0 : hash(k, seed + a + 1) * 2 - 1);   // más de la mitad de las veces, al protagonista; si no, alrededor o al público
  const mix = (a: number) => g(i - 1, a) + (g(i, a) - g(i - 1, a)) * u;
  return [mix(21), 0.6 * mix(41)];
}
export function withFaceLife(k: O, seed: number, build: () => void, beat?: { x: number; on: boolean }) {
  if (!k.ups || typeof k.ball !== "function") return build();
  const had = Object.prototype.hasOwnProperty.call(k, "ball"), ball = k.ball, all: Ball[] = [];
  k.ball = function (r: number, c: number, x: number, y: number, z: number, p?: O) { const m = ball.call(k, r, c, x, y, z, p); all.push({ r, c, x, y, z, p, m }); return m; };
  try { build(); } finally { if (had) k.ball = ball; else delete k.ball; }
  const near = (a: Ball, b: Ball, d: number) => a.p && a.p === b.p && Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < d;
  const eyes = all.filter((w) => w.c === 0xffffff).flatMap((w) => {
    const pu = all.find((b) => dark(b.c) && b.r > 0.28 * w.r && b.r < 0.75 * w.r && near(w, b, 1.25 * w.r)); if (!pu) return [];
    return [{ w, pu, hi: all.filter((b) => b.c === 0xffffff && b.r < 0.5 * pu.r && near(pu, b, 1.6 * pu.r)) }];
  });
  if (eyes.length < 2 || eyes.length > 6) return;   // una bola blanca y otra negra sueltas no son una cara
  const parts = eyes.flatMap(({ w, pu, hi }) => { const along = Math.abs(pu.x - w.x) > Math.abs(pu.z - w.z) ? "z" : "x";
    return [w, pu, ...hi].map((b, i) => ({ m: b.m, eye: w, along, move: i > 0, p0: b.m.position.clone(), s0: b.m.scale.clone() })); });
  let root: O = null;   // dónde está la pieza entera: para mirarle a él, que casi siempre es con quien habla (24-12-2026)
  k.ups.push((t: number) => { if (!root) { root = eyes[0].w.p; while (root?.parent && root.parent !== k.s) root = root.parent; }
    const him = beat?.on && root ? Math.max(-1, Math.min(1, (beat.x - root.position.x) / 0.8 * Math.cos(root.rotation.y))) : undefined;
    const shut = 1 - 0.92 * blinkAt(t, seed), [gx, gy] = gazeAt(t, seed, him);
    for (const q of parts) { q.m.scale.y = q.s0.y * shut; const y = q.p0.y + (q.move ? 0.22 * q.eye.r * gy : 0); q.m.position.y = q.eye.y + (y - q.eye.y) * shut;
      if (q.move) q.m.position[q.along] = q.p0[q.along] + 0.3 * q.eye.r * gx; } });
}
