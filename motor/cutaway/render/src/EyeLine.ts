/** A QUIÉN MIRA CADA UNO (28-12-2026). En los planos con la cámara puesta a mano, cada actor llevaba su postura y su cara, pero todos miraban al público: la abuela hablaba y los bomberos, de frente; le decían que no a
 *  Rocco y la familia, a cámara. En una serie los ojos cuentan quién manda en la escena. Ahora, si nadie ha escrito otra cosa (`glance`):
 *   - quien está en el plano y HABLA se lleva las miradas de los demás, cada uno con su retraso; él mira a con quien está y, en las palabras fuertes, al público;
 *   - si lo cuenta el narrador, los demás miran al protagonista a ratos, cada uno a su compás, y vuelven a lo suyo; él, menos, al que tiene más cerca. Dos solos se miran entre ellos.
 *   - y quien escucha REACCIONA a las palabras fuertes del que habla, según su cara: asiente, niega, se echa atrás o ladea la cabeza (el aburrido, nada: ese es el chiste). Cuando el otro acaba, el protagonista se vuelve un
 *     segundo hacia el público, sin decir nada: la mirada de «¿lo habéis oído?».
 *  Van los ojos y, detrás, un poco la cabeza (como mucho 24°), con un parpadeo al volverse. Quien duerme, lee, besa, se tapa la cara o tiene los ojos fuera, a lo suyo. Es función pura del tiempo: se calcula al dibujar,
 *  con todos ya en su sitio, y se quita después (Cheat.faceAudience, que cuida de que la cara no acabe de perfil). */
import * as THREE from "three";
import { hash, VOICE } from "./Natural";

export type Aim = { turn: number; side: number; tall: number; lid: number; /** cabeza abajo (asiente) o atrás */ nod: number; /** ladeada */ roll: number; /** cuánto está hablando él (0–1): la cara se le tiene que ver (Cheat.saysAt) */ says: number };
/** Lo que apunta `setActor` en cada fotograma de quien actúa en el sitio. */
export type Role = { hero: boolean; who: string; voice?: string; /** left, right, up, down, cam, o el nombre de a quién mira (otro actor del plano) */ glance?: string; pose: string; mood: string; busy: boolean; seed: number };
export type Seen = { root: THREE.Object3D; h: THREE.Object3D; c: THREE.Vector3; s: number };
/** Gestos con los que ya se mira a algún sitio, o no se mira a ninguno. */
export const AWAY = new Set(["facepalm", "cover", "kiss", "hug", "inspect", "look", "read", "write", "cradle", "lie", "faint", "sleep", "scream", "shush", "bow", "hide", "ears", "sneeze", "cough", "pray"]);
export const TURN_MOST = 0.42, FROM_US = 0.66;   // la cabeza se vuelve como mucho 24°, y sin que la cara se aleje más de 38° del público: el resto, con los ojos (de perfil, media cara y ningún gesto)
const ss = (x: number) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
export type Turn = { who: string; at: number };
/** Quién habla ahora y desde cuándo, y quién hablaba antes. */
export function turnNow(t = VOICE.now): [Turn, Turn] { let q: Turn = { who: "main", at: -9 }, was = q; for (const x of VOICE.turns ?? []) { if (x.at > t + 1e-4) break; if (x.who !== q.who) { was = q; q = x; } } return [q, was]; }
/** Cuánto le toca enseñar la cara a quien habla con la voz `voice`: se vuelve un poco antes de empezar (o entra ya vuelto, si empieza nada más entrar el plano) y así se queda. */
export function saying(voice: string | undefined, t = VOICE.now): number {
  const T = VOICE.turns ?? []; let k = 0; if (voice === undefined) return 0;
  T.forEach((x, i) => { if (x.who !== voice || (T[i + 1]?.at ?? 1e9) <= VOICE.start + 0.05) return; const a = Math.max(x.at, VOICE.start); k = Math.max(k, a - VOICE.start < 1.2 ? 1 : ss((t - a + 0.24) / 0.28)); });
  return k;
}
/** A ratos: `on` segundos sí y `off` no, cada uno a su compás. */
export function spell(t: number, seed: number, on = 1.5, off = 0.9): number { const P = (on + off) * (0.85 + 0.4 * hash(seed, 5)), u = (((t / P + hash(seed, 6)) % 1) + 1) % 1, d = 0.13 / P, k = on / (on + off); return ss(u / d) * (1 - ss((u - k) / d)); }
/** Palabras fuertes dichas desde `at`: tras una impar, quien habla mira al público. */
const strong = (t: number, at: number) => { let n = 0, last = at; for (const [a, k] of VOICE.list ?? []) { if (a > t) break; if (a > at && k > 0.72 && a - last > 0.7) { n++; last = a; } } return { n, since: t - last }; };
type Played = Seen & { r: Role };
/** Dónde está plantado (su sitio en el plano, no el de cada fotograma): con dos a la misma distancia, un balanceo cambiaba de uno a otro de golpe. */
const spot = (q: Played) => { let o = q.root; while (o.parent?.parent) o = o.parent; return o; };
const byNear = (q: Played, L: Played[]) => { const a = spot(q).position, d = (o: Played) => Math.round(spot(o).position.distanceTo(a) / 0.35); return [...L].sort((x, y) => d(x) - d(y) || spot(x).position.x - spot(y).position.x); };
/** A quién mira `q` en el segundo `t`, si habla `turn.who`, y cuánto (0 = al público, 1 = a él). */
export function lookAt(q: Played, R: Played[], t: number, turn = turnNow(t)[0]): { to?: Played; k: number } {
  const told = q.r.glance && R.find((o) => o !== q && o.r.who === q.r.glance); if (told) return { to: told, k: 1 };   // escrito en el guion: a ese
  if (q.r.glance || q.r.busy || AWAY.has(q.r.pose)) return { k: 0 }; const seed = q.r.seed, others = byNear(q, R.filter((o) => o !== q)), hero = others.find((o) => o.r.hero), boss = R.find((o) => o.r.voice !== undefined && o.r.voice === turn.who);
  if (boss && boss !== q) return { to: boss, k: 1 - 0.85 * spell(t, seed + 11, 0.5, 3.4) };   // de vez en cuando, un vistazo al público
  if (boss === q) { const w = strong(t, turn.at), us = w.n % 2, k = ss(w.since / 0.13); return { to: hero ?? others[0], k: w.n === 0 ? 1 : us ? 1 - k : k }; }
  if (hero) return { to: hero, k: spell(t, seed) };
  if (q.r.hero) { const told = turn.at > VOICE.start + 0.02 ? ss((t - turn.at - 1.3) / 0.2) : 1, two = others.slice(0, 2), on = 0.9, off = 2.1, P = (on + off) * (0.85 + 0.4 * hash(seed, 5)); return { to: two[Math.floor(t / P + hash(seed, 6)) % two.length], k: told * spell(t, seed, on, off) }; }   // recién callado el otro, al público; después, ahora a uno, luego al otro
  return R.length === 2 ? { to: others[0], k: spell(t, seed, 1.1, 1.3) } : { k: 0 };
}
const YES = new Set(["neutral", "happy", "smug", "love", "evil"]), NOPE = new Set(["angry", "disgust", "grin"]), WHOA = new Set(["shock", "scared", "sad", "cry", "pain", "fake"]);
/** Lo que hace la cabeza de quien escucha con las palabras fuertes de otro que está en el plano: [baja, gira, se ladea]. Con varios escuchando, a cada palabra reacciona la mitad. */
export function reacts(q: Played, R: Played[], t: number): [number, number, number] {
  const out: [number, number, number] = [0, 0, 0], { mood: m, seed } = q.r; if (q.r.busy || AWAY.has(q.r.pose)) return out; const many = R.length > 2; let last = -9, n = 0;
  for (const [at, k] of VOICE.list ?? []) { if (at > t) break; if (k <= 0.72 || at - last < 0.7) continue; last = at; n++; const u = t - at - 0.1 - 0.16 * hash(seed, 8); if (u < 0 || u > 1.1 || many && (n + seed) % 2) continue;
    const who = turnNow(at + 0.03)[0].who; if (!R.some((o) => o !== q && o.r.voice !== undefined && o.r.voice === who)) continue;   // el narrador no está en el plano: a él no se le asiente
    if (YES.has(m)) out[0] += u < 0.4 ? 0.15 * Math.sin((u / 0.4) * Math.PI) : u < 0.7 ? 0.07 * Math.sin(((u - 0.4) / 0.3) * Math.PI) : 0;   // dos cabezadas, la segunda más corta
    else if (NOPE.has(m)) out[1] += u < 0.72 ? 0.15 * Math.sin((u / 0.72) * Math.PI * 4) * Math.sin((u / 0.72) * Math.PI) : 0;   // que no, dos veces
    else if (WHOA.has(m)) out[0] -= 0.13 * ss(u / 0.12) * (1 - ss((u - 0.5) / 0.4)); else if (m === "confused") out[2] += (hash(seed, 4) < 0.5 ? -0.15 : 0.15) * ss(u / 0.18) * (1 - ss((u - 0.7) / 0.35)); }
  return out;
}
export function eyeLines(L: Seen[], eye: THREE.Vector3): Map<THREE.Object3D, Aim> {
  const out = new Map<THREE.Object3D, Aim>(), R = L.flatMap((q) => { const r = q.root.userData.papel as Role | undefined; return r ? [{ ...q, r }] : []; }), F = new THREE.Vector3(), V = new THREE.Vector3(); 
  const [now, was] = turnNow(), inside = now.at > VOICE.start + 0.02;   // si el plano empieza con él hablando, ya le miran
  for (const q of R) { F.set(0, 0, 1).transformDirection(q.h.matrixWorld); V.copy(eye).sub(q.c); const us = Math.atan2(V.x * F.z - V.z * F.x, V.x * F.x + V.z * F.z), lim = Math.max(FROM_US, Math.abs(us)), top = (x: number, m: number) => Math.max(-m, Math.min(m, x));
    // [cuánto gira la cabeza, cuánto más los ojos, arriba o abajo], ya con sus topes: así el giro dura lo mismo sea largo o corto
    const want = (turn: Turn, t: number): number[] => { const { to, k } = lookAt(q, R, t, turn); if (!to || k < 0.01) return [0, 0, 0]; V.copy(to.c).sub(q.c); const flat = Math.hypot(V.x, V.z), b = Math.atan2(V.x * F.z - V.z * F.x, V.x * F.x + V.z * F.z); if (flat < 0.25 || Math.abs(b) > 2) return [0, 0, 0]; const h = Math.max(us - lim, Math.min(us + lim, top(0.45 * b, TURN_MOST))); return [h * k, top(b - h, 0.62) * k, top(Math.atan2(V.y, flat), 0.5) * k]; };
    const at = (t: number): number[] => { const u = inside ? ss((t - now.at - 0.1 - 0.22 * hash(q.r.seed, 3)) / 0.2) : 1, B = u > 0 ? want(now, t) : [0, 0, 0], A = u < 1 ? want(was, t) : B; return A.map((a, i) => a + (B[i] - a) * u); };   // al cambiar quien habla, cada uno va hacia el nuevo con su retraso
    const says = saying(q.r.voice), [turn0, side, tall] = at(VOICE.now), [nod, no, roll] = reacts(q, R, VOICE.now), turn = turn0 + no; if (Math.abs(turn) + Math.abs(side) + Math.abs(tall) + Math.abs(nod) + Math.abs(roll) + says < 0.01) continue; const b0 = at(VOICE.now - 1 / 30), a = Math.abs(turn0 + side), a0 = Math.abs(b0[0] + b0[1]); out.set(q.root, { turn, side, tall, nod, roll, says, lid: Math.max(0, Math.min(1, (a - a0 - 0.06) / 0.08)) }); }   // al volverse, parpadea
  return out;
}
