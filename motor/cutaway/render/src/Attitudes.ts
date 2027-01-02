/** ACTUACIÓN CON VARIEDAD (25-12-2026, Luis: «las acciones, los personajes… míralo hasta el más mínimo detalle, que parezca una serie de dibujos»).
 *  Contado en los 133 guiones de diciembre: señalar (249 veces), celebrar (224), asustarse (197), encogerse de hombros (188), estar de pie (175) y el pánico (173) son
 *  tres de cada cuatro planos, y cada uno era SIEMPRE el mismo dibujo; de pie, además, con los dos brazos colgando iguales, como un muñeco de jengibre. En una serie nadie
 *  hace dos veces el mismo gesto ni espera con los brazos caídos. Aquí:
 *   1. `attitude`: cómo ESTÁ de pie según su ánimo (manos en las caderas, en los bolsillos, a la espalda, en el cinturón, frotándoselas si trama algo, retorciéndoselas si
 *      está nervioso…), con el peso en una pierna y el cuerpo de medio lado; al hablar, una mano sale a gesticular y vuelve. Cada pocos segundos cambia.
 *   2. `VARIANTS`: otras maneras de hacer los gestos más repetidos. La primera vez que un vídeo usa un gesto sale una y la siguiente vez, otra (`nth`, de InfoScene; `vs`,
 *      por dónde empieza cada vídeo).
 *   3. `freeHand`: en los gestos de una mano, la otra no cuelga siempre.
 *  Todo es función pura del tiempo. Medidas del tronco: x hacia fuera de cada brazo, y desde la cintura, z hacia delante (hombro en 0,31 · 0,59 · 0). */
import * as THREE from "three";
import { accentCurve, cueArms, hash, hearNod, hits, nearCue, noise, onVoice, PEAK, seedOf, VOICE } from "./Natural";
import { lineOf } from "./Keys";
import { HANDS as LIMB_HANDS, pinHand, type Grip } from "./Limbs";
import { LIE, NOD_AT, SIT_DROP_G, WHOLE, at, chinUp, crossArms, handTo, legs, lieWay, nodClock, onLap, overLeg, palmTo, skirted, sorePain, tug, type H } from "./Gestures";
import { has } from "./upgrades";
import type { BodyParts } from "./Body";
import { setEyeAct, type EyeAct } from "./ClayEyes"; import { spillEyes } from "./Spills";
import { DANCES, reel } from "./Reels";
import { buzzOf, feelOf, type Buzz } from "./Tipsy";

type Arm = BodyParts["LA"];
type V3 = [number, number, number];
/** Dónde va una mano: `to` (x hacia fuera), hacia dónde apunta el codo, forma de los dedos y cuánto se alarga el brazo para que el codo salga. */
type Spot = { to: V3; el: V3; g?: Grip; min?: number; /** `to` medido desde la cabeza (boca 0,12 · ojos 0,3 · cara en z 0,38): la mano va con ella */ h?: boolean };
const S = (to: V3, el: V3, g?: Grip, min = 1): Spot => ({ to, el, g, min });
/** Rascarse, la nuca, las sienes: con la cabeza ladeada o vuelta hacia otro lado, la mano se quedaba rascando el aire (28-12-2026). */
const SH = (to: V3, el: V3, g?: Grip, min = 1): Spot => ({ to, el, g, min, h: true });
const sm = (u: number) => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); };
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const bell = (x: number, a: number, b: number) => (x <= a || x >= b ? 0 : Math.sin(((x - a) / (b - a)) * Math.PI));
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ------------------------------------------------------------------ sitios donde descansan las manos
export const HIP = S([0.345, 0.075, 0.06], [1, 0.12, -0.28], "fist", 1.16), HANG = S([0.37, 0.0, 0.06], [0.7, -0.3, -1], "soft"), BENT = S([0.33, 0.2, 0.3], [0.8, -0.8, -0.5], "soft"),
  POCKET = S([0.25, 0.0, 0.13], [1, -0.05, -0.45], "fist", 1.08), BACK = S([0.06, 0.12, -0.3], [1, -0.1, -0.25], "soft", 1.02), BELT = S([0.17, 0.07, 0.25], [1, -0.05, -0.3], "grip", 1.12),
  FISTS = S([0.46, 0.09, 0.1], [0.7, 0.2, -1], "fist"), LIMP = S([0.31, 0.01, 0.17], [0.5, -0.2, -1], "soft"), CLASP = S([0.055, 0.07, 0.3], [1, -0.35, -0.3], "grip", 1.05), PRAY = S([0.06, 0.5, 0.32], [0.9, -1, -0.1], "grip");
/** Para el mapache: el bolsillo de la sudadera, con las manos dentro. */
const POUCH = S([0.2, 0.15, 0.24], [1, -0.35, -0.35], "fist");

type Stance = { a: Spot; b: Spot; yaw?: number; lean?: number; tilt?: number; hip?: number; /** la cara, hacia la mano que gesticula (rad) */ face?: number; /** movimiento propio: devuelve cuánto se suma a cada mano */ go?: (h: H, u: number) => { a?: V3; b?: V3 } };
const st = (a: Spot, b: Spot, o: Partial<Stance> = {}): Stance => ({ a, b, ...o });
const STANCES: Record<string, Stance> = {
  hip: st(HIP, HANG, { hip: 1, yaw: 0.24 }), hip2: st(HIP, BENT, { hip: 1, yaw: 0.24 }), hips: st(HIP, HIP, { hip: 0.6, yaw: 0.12, lean: -0.03 }), chest: st(HIP, HIP, { hip: 0.3, lean: -0.1 }),
  pockets: st(POCKET, POCKET, { hip: 0.9, yaw: 0.2, lean: -0.03 }), pocket: st(POCKET, HANG, { hip: 1, yaw: 0.28 }), back: st(BACK, BACK, { hip: 0.4, yaw: 0.16, lean: 0.05 }), belt: st(BELT, BELT, { hip: 0.8, yaw: 0.14, lean: -0.05 }),
  elbow: st(S([-0.26, 0.33, 0.33], [0.9, -0.7, 0.5], "grip"), S([0.35, 0.02, 0.14], [0.7, -0.3, -1], "soft"), { hip: 0.8, yaw: 0.22, tilt: 0.05 }), clasp: st(CLASP, CLASP, { hip: 0.4 }), joy: st(PRAY, PRAY, { hip: 0.7, tilt: 0.1, go: (h) => { const y = 0.02 * Math.sin(h.t * 5); return { a: [0, y, 0], b: [0, y, 0] }; } }),
  fists: st(FISTS, FISTS, { lean: 0.08, go: (h) => { const r = 0.008 * Math.sin(h.t * 46); return { a: [r, 0, 0], b: [-r, 0, 0] }; } }), limp: st(LIMP, LIMP, { lean: 0.12, hip: 0.3, go: (h) => ({ a: [0, 0, 0.03 * Math.sin(h.t * 1.7)], b: [0, 0, 0.03 * Math.sin(h.t * 1.7 + 0.6)] }) }),
  // retorciéndose las manos: una va por encima de la otra
  fidget: st(S([0.05, 0.4, 0.32], [1, -0.7, -0.1], "grip"), S([0.05, 0.4, 0.32], [1, -0.7, -0.1], "grip"), { lean: 0.05, go: (h) => { const a = h.t * 5.5; return { a: [0.03 * Math.sin(a), 0.03 * Math.cos(a), 0], b: [0.03 * Math.sin(a + 1.2), -0.03 * Math.cos(a), 0.03] }; } }),
  nails: st(S([0.07, 0.68, 0.36], [0.8, -1, 0.2], "claw"), S([0.07, 0.68, 0.36], [0.8, -1, 0.2], "claw"), { lean: 0.06, go: (h) => { const y = 0.018 * Math.sin(h.t * 23); return { a: [0, y, 0], b: [0, -y, 0] }; } }),
  // frotándose las manos, tramando algo
  rub: st(S([0.03, 0.44, 0.34], [1, -0.55, -0.1], "flat"), S([0.03, 0.44, 0.34], [1, -0.55, -0.1], "flat"), { lean: 0.09, tilt: -0.07, yaw: 0.2, go: (h) => { const z = 0.055 * Math.sin(h.t * 9.5); return { a: [0.02, 0.4 * z, z], b: [0.02, -0.4 * z, -z] }; } }),
  scratch: st(HIP, SH([0.29, 0.5, 0.05], [1, 0.05, 0.1], "claw"), { hip: 0.9, tilt: 0.1, yaw: 0.15, go: (h) => ({ b: [0, 0.022 * Math.sin(h.t * 17), 0.025 * Math.cos(h.t * 17)] }) }),   // los dedos van y vienen POR la gorra: hacia fuera se despegaban de ella
  neck: st(HANG, SH([0.18, 0.18, -0.24], [1, 0.25, 0.1], "flat"), { hip: 0.9, tilt: 0.09, yaw: 0.2, go: (h) => ({ b: [0.025 * Math.sin(h.t * 7), 0, 0] }) }),
  // FUMADO, BORRACHO Y DE RESACA (28-12-2026, Tipsy.ts). Se mira la mano, que nunca la había visto así; se frota la tripa, que tiene hambre
  whoa: st(HANG, S([0.52, 0.72, 0.44], [0.9, -0.9, 0.05], "open"), { hip: 0.7, tilt: 0.04, lean: -0.04, face: 0.42, go: (h) => ({ b: [0.05 * Math.sin(h.t * 1.5), 0.035 * Math.sin(h.t * 1.1 + 1), 0.03 * Math.sin(h.t * 1.9)] }) }),
  belly: st(S([0.05, 0.13, 0.3], [1, -0.2, -0.25], "flat"), S([0.02, 0.24, 0.32], [1, -0.4, -0.15], "flat"), { hip: 0.4, lean: -0.06, tilt: 0.06, go: (h) => { const a = h.t * 3.1; return { a: [0.045 * Math.cos(a), 0.035 * Math.sin(a), 0], b: [-0.045 * Math.cos(a), -0.035 * Math.sin(a), 0] }; } }),
  // el dedo en alto que no para quieto: «lemme tell you something»; los brazos, dos fideos
  wise: st(HIP, S([0.62, 0.9, 0.3], [0.9, -0.9, -0.1], "one"), { hip: 0.9, yaw: 0.1, tilt: 0.05, go: (h) => { const a = h.t * 2.6; return { b: [0.055 * Math.sin(a), 0.045 * Math.cos(a * 0.8) - 0.06 * Math.max(0, Math.sin(h.t * 0.9)), 0.03 * Math.sin(a * 1.3)] }; } }),
  noodle: st(LIMP, LIMP, { lean: 0.15, hip: 0.5, go: (h) => ({ a: [0.06 * Math.sin(h.t * 1.9), 0, 0.06 * Math.sin(h.t * 1.4)], b: [-0.06 * Math.sin(h.t * 1.9 - 0.5), 0, 0.06 * Math.sin(h.t * 1.4 + 0.7)] }) }),
  temples: st(SH([0.28, 0.31, 0.15], [1, 0.02, 0.05], "flat"), SH([0.28, 0.31, 0.15], [1, 0.02, 0.05], "flat"), { lean: 0.1, hip: 0.2, go: (h) => { const y = 0.012 * Math.sin(h.t * 2.2); return { a: [0, y, y], b: [0, -y, -y] }; } }),
};
/** Dónde quedan las manos con los brazos cruzados (= Gestures.crossArms), para entrar y salir de ellos sin saltos. */
const CROSS = { a: S([-0.16, 0.437, 0.29], [0.9, -0.6, 0.3], "grip"), b: S([-0.16, 0.317, 0.36], [0.9, -0.6, 0.3], "grip") };
/** Qué posturas le van a cada ánimo (se barajan en cada plano y se van turnando). */
export const MOOD_STANCES: Record<string, string[]> = {
  neutral: ["hip2", "pockets", "hips", "back", "hip", "pocket"], smug: ["hips", "belt", "hip", "chest", "crossed", "pockets"], happy: ["hips", "hip2", "joy", "back", "chest"], love: ["joy", "back", "clasp"],
  angry: ["fists", "hips", "crossed"], grin: ["fists", "hips"], fake: ["clasp", "elbow"], pain: ["clasp", "elbow"], sad: ["limp", "elbow", "clasp"], cry: ["limp", "elbow"], bored: ["limp", "pockets", "hip"], scared: ["nails", "fidget"], shock: ["fidget", "nails", "elbow"],
  confused: ["scratch", "hip2", "neck"], disgust: ["hip", "elbow", "crossed"], evil: ["rub", "hips", "crossed"], stoned: ["limp", "pockets"],
};
/** …y a quien va fumado, borracho o de resaca, si no le pasa nada fuerte (asustado o furioso, la de ese ánimo). */
export const BUZZ_STANCES: Record<Buzz, string[]> = { stoned: ["whoa", "limp", "belly", "pockets"], drunk: ["wise", "noodle", "belly", "hip2"], hungover: ["temples", "limp", "elbow"] };
const EASY = new Set(["soft", "glad", "sleepy"]);
export const STANCE_S = 3.1;   // s que dura una postura antes de pasar a la siguiente

const put = (A: Arm, sd: number, p: Spot, k: number, d?: V3) => {
  if (!A?.sh || k <= 0) return; const w = Math.abs(A.sh.position.x) / 0.31, x = p.to[0] > 0.12 ? p.to[0] * w : p.to[0];
  handTo(A, V(sd * (x + (d?.[0] ?? 0)), p.to[1] + (d?.[1] ?? 0), p.to[2] + (d?.[2] ?? 0)), sd, k, V(p.el[0], p.el[1], p.el[2]), p.min ?? 1);
};
/** Forma de los dedos, sin fijar hacia dónde mira la palma. */
const grip = (A: Arm, g?: Grip) => { const h = g && A?.el.children.find((c) => LIMB_HANDS.has(c)); if (h) pinHand(h, { to: g! }); };
const lerpSpot = (a: Spot, b: Spot, k: number): Spot => ({ to: a.to.map((v, i) => mix(v, b.to[i], k)) as V3, el: a.el.map((v, i) => mix(v, b.el[i], k)) as V3, min: mix(a.min ?? 1, b.min ?? 1, k), g: k > 0.5 ? b.g : a.g });

// ------------------------------------------------------------------ gestos al hablar (salen de la postura y vuelven a ella)
/** `go`: por dónde pasa mientras dura (0–1). Una sola mano: la que no descansa (`b`). */
type Say = { a?: Spot; b?: Spot; tilt?: number; go?: (u: number) => V3 };
const OPEN: V3 = [0.9, -0.8, -0.2];
const SAYS: Say[] = [
  { a: S([0.52, 0.36, 0.34], OPEN, "open"), b: S([0.52, 0.36, 0.34], OPEN, "open") },                                       // palmas abiertas
  { b: S([0.3, 0.4, 0.46], OPEN, "flat"), go: (u) => [0, 0.2 * (1 - sm((u - 0.22) / 0.12)), -0.04 * (1 - sm((u - 0.22) / 0.12))] },   // la mano que corta: «y punto»
  { b: S([0.68, 0.42, 0.26], OPEN, "open"), tilt: 0.06 },                                                                 // presenta a un lado
  { b: S([-0.03, 0.44, 0.3], [0.9, -0.7, 0.1], "flat") },                                                                  // mano al pecho
  { a: S([0.19, 0.42, 0.42], OPEN, "open"), b: S([0.19, 0.42, 0.42], OPEN, "open"), go: (u) => [0, 0.05 * Math.sin(u * 19), 0] },      // las dos delante, dando forma a la idea
  { b: S([0.42, 0.86, 0.3], [0.9, -0.9, -0.1], "one"), go: (u) => [0.035 * Math.sin(u * 26) * bell(u, 0.2, 0.8), 0, 0] },               // un dedo en alto: «una cosa»
  { a: S([-0.02, 0.28, 0.42], [1, -0.6, 0], "flat"), b: S([0.03, 0.4, 0.44], OPEN, "one"), go: (u) => [0, 0.09 * Math.max(0, Math.sin(u * 22)), 0] },   // da toques en la palma
  { b: S([0.56, 0.56, 0.36], OPEN, "open"), tilt: -0.08, go: (u) => [0.05 * Math.sin(u * 14), 0, 0] },                       // «más o menos»
];

/** ¿De quién es la mano que descansa? Cambia con el plano. */
const flipOf = (h: H, seed: number) => (h.p.fx !== undefined && h.p.fx < 0.42 ? 1 : h.p.fx !== undefined && h.p.fx > 0.58 ? -1 : hash(seed, 3) < 0.5 ? 1 : -1);   // con alguien o algo al lado, la mano libre es la de ese lado
type Extra = { /** en qué cambio grande de pose va (Keys.ts) */ kv?: number; /** en qué cambio de figura */ kn?: number; firm?: boolean; aside?: number; /** ya puesto: del paso desde el gesto anterior se encarga Body.blended */ came?: boolean; mute?: boolean; ride?: string; pole?: boolean; sign?: string; lights?: boolean; belly?: unknown; pants?: string; nth?: number; vs?: number; rocco?: boolean; /** los ojos, a mano */ eyes?: string };
const extra = (h: H) => h.p as H["p"] & Extra;
/** ¿Puede tener postura propia? No si lleva algo grande, va en algo o sujeta un cartel. Con la puerta en la mano (`holds`), sí: cambia el peso y la otra mano hace lo suyo. */
const tied = (p: H["p"] & Extra) => !!(p.ride || p.pole || p.sign || p.lights || p.pants || p.belly || p.nib), busy = (h: H) => tied(extra(h)) || !!h.q.big;
const alone = (h: H) => h.p.pair === undefined && Math.abs(h.p.turn ?? 0) < 0.05 && !h.p.heading;

function pick(h: H, seed: number, win: number): Stance | "crossed" {
  const bz = buzzOf(h.p as never), L = bz && EASY.has(feelOf(h.mood)) ? BUZZ_STANCES[bz] : MOOD_STANCES[h.mood] ?? MOOD_STANCES.neutral, n = L.length, k = L[(Math.floor(hash(seed, 11) * n) + win) % n]; if (k === "crossed") return "crossed"; const s = STANCES[k] ?? STANCES.hip2;
  if (extra(h).rocco && (k === "pockets" || k === "pocket" || k === "belt")) return { ...s, a: POUCH, b: s.b === HANG ? HANG : POUCH };   // la sudadera tiene bolsillo delante
  return s;
}
/** La postura de este instante, con el paso de una a la siguiente. */
/** La entrada propia de un gesto (`s` segundos), que sobra cuando el paso desde el anterior ya lo lleva Body.blended. */
const inK = (h: H, s: number) => (extra(h).came ? 1 : sm(h.bt / s));
function stanceNow(h: H) {
  const seed = (extra(h).vs ?? 0) * 7 + (extra(h).nth ?? 0) * 13 + (seedOf(h.p.fx, h.t - h.p.bt) % 997), kv = extra(h).kv, win = kv ?? Math.floor(h.bt / STANCE_S), u = kv !== undefined || extra(h).came && win === 0 ? 1 : sm((h.bt - win * STANCE_S) / 0.46);   // con la pose sostenida, cada cambio grande es otra postura, y del paso de una a otra se encarga Body.heldPose
  return { seed, sd: flipOf(h, seed), now: pick(h, seed, win), was: win > 0 && u < 1 ? pick(h, seed, win - 1) : null, u, win };
}
/** Cuerpo de la postura (antes de plantar los pies): cadera, giro y tronco. Devuelve cuánto se echa la cadera. */
export function attitudeBody(h: H): { dx: number; dy: number; bend: number; side: number } | null {
  if (!has("cel_look") || busy(h)) return null; const { sd, now, u, was } = stanceNow(h), a = now === "crossed" ? { hip: 0.7, yaw: 0.12, lean: -0.05, tilt: 0, face: 0 } : now, b = was === null ? a : was === "crossed" ? { hip: 0.7, yaw: 0.12, lean: -0.05, tilt: 0, face: 0 } : was, k = Math.min(1, h.e), f = (n: "hip" | "yaw" | "lean" | "tilt" | "face") => mix(b[n] ?? 0, a[n] ?? 0, u) * k;
  const { q } = h, shift = f("hip"); if (alone(h)) { const w = h.p.holds ? 0.4 : 1; q.body.rotation.y += -sd * w * f("yaw"); q.head.rotation.y += sd * 0.6 * w * f("yaw"); }
  if (a.face || b.face) q.head.rotation.y -= sd * f("face");   // se mira la mano
  q.torso.rotation.x += f("lean"); q.head.rotation.x -= 0.7 * f("lean"); q.head.rotation.z += sd * f("tilt"); q.torso.rotation.z += sd * 0.055 * shift; q.head.rotation.z -= sd * 0.05 * shift;
  return { dx: -sd * -0.075 * shift, dy: 0.012 * shift, bend: 0.3 * k, side: sd };   // la mano que descansa va del lado que carga el peso; la otra rodilla, floja
}
/** Gesto al hablar: el último golpe de la frase que ha empezado (`w`, cuánto ha salido la mano; `su`, por dónde va). `rest`: cuántos golpes se quedan sin gesto. */
function sayNow(h: H, seed: number, rest: number): { say: Say | null; w: number; su: number } {
  let say: Say | null = null, w = 0, su = 0; const { bt, p } = h; if (extra(h).mute) return { say, w, su };
  for (const q1 of hits(bt, seedOf(p.fx, h.t - p.bt))) { if (nearCue(q1.at, p.cues as [number, string][] | undefined)) continue; const D = q1.dur + 0.42, x = (bt - q1.at) / D; if (x <= 0 || x >= 1) continue; const kd = Math.floor(hash(seed, Math.round(q1.at * 50)) * (SAYS.length + rest)); if (kd >= SAYS.length) continue; say = SAYS[kd]; su = x; w = sm(x / 0.27) * (1 - sm((x - 0.68) / 0.32)); }
  return { say, w, su };
}
/** Las manos de la postura, y las que salen a hablar. */
export function attitudeHands(h: H, ps: string): boolean {
  if (!has("cel_look") || busy(h)) return false; const { q, bt, p } = h, { seed, sd, now, was, u } = stanceNow(h), cue = cueArms(bt, p.cues as [number, string][] | undefined)?.e ?? 0, K = inK(h, 0.24) * (1 - Math.max(0, Math.min(1, cue)));
  const door = !!p.holds, inHand = door || (!!p.prop && q.inLeft !== undefined), propSd = !door && q.inLeft ? -1 : 1, armOf = (s: number): Arm => (s < 0 ? q.LA : q.RA);
  const { say, w, su } = sayNow(h, seed, ps === "talk" ? 1 : 3);
  const onHead = (i: "a" | "b", r: Spot): Spot => { if (!r.h) return r; const s = i === "a" ? sd : -sd, A = armOf(s), w = A?.sh ? Math.abs(A.sh.position.x) / 0.31 : 1, p1 = at(q, s * r.to[0], r.to[1], r.to[2]), x = p1.x * s; return { ...r, h: false, to: [x > 0.12 * w ? x / w : x, p1.y, p1.z] }; };
  const rest = (s: Stance | "crossed", i: "a" | "b") => (s === "crossed" ? CROSS[i] : onHead(i, s[i])), base = (i: "a" | "b") => (was ? lerpSpot(rest(was, i), rest(now, i), u) : rest(now, i));
  const mv = now === "crossed" ? {} : now.go?.(h, u) ?? {}, g = say?.go?.(su);
  if (now === "crossed" && !inHand && !was && !(say && w > 0)) { crossArms(q.LA, q.RA, K); return true; }
  (["a", "b"] as const).forEach((i) => { const s = i === "a" ? sd : -sd, A = armOf(s); if (inHand && s === propSd) return;
    const r = base(i), t0 = say?.[i], d: V3 = mv[i] ?? [0, 0, 0]; if (inHand && r.to[0] < 0.1) { put(A, s, HIP, K); grip(A, "fist"); return; }   // lo que hacen las dos juntas no vale con una ocupada
    if (t0 && w > 0) { const m = lerpSpot(r, t0, w), dd: V3 = [d[0] * (1 - w) + (g?.[0] ?? 0) * w, d[1] * (1 - w) + (g?.[1] ?? 0) * w, d[2] * (1 - w) + (g?.[2] ?? 0) * w]; put(A, s, m, K, dd); grip(A, m.g); } else { put(A, s, r, K, d); grip(A, cue > 0.3 ? undefined : r.g); } });
  if (say?.tilt) q.head.rotation.z += -sd * say.tilt * w;
  return true;
}
/** En los gestos de una mano, la otra: en la cadera, doblada o colgando (según el plano). */
const ONE_HAND = new Set(["point", "wave", "salute", "thumbs_up", "facepalm", "look", "drink", "open_door"]);   // el teléfono tiene su propia mano libre (Gestures.HANDS.phone)
export function freeHand(h: H, ps: string) {
  if (!ONE_HAND.has(ps) || !has("cel_look") || busy(h) || ["sad", "cry", "bored", "stoned"].includes(h.mood)) return; if (h.p.prop && h.q.inLeft === undefined) return;
  const s = h.p.prop ? (h.q.inLeft ? 1 : -1) : -1, seed = (extra(h).vs ?? 0) * 5 + (extra(h).nth ?? 0) * 3 + (seedOf(h.p.fx, h.t - h.p.bt) % 991), x = hash(seed, 31), A = s < 0 ? h.q.LA : h.q.RA, k = Math.min(1, h.e);
  if (x < 0.5) { put(A, s, HIP, k); grip(A, "fist"); } else if (x < 0.75) put(A, s, BENT, k, [0, 0.02 * Math.sin(h.t * 3), 0]);
}

/** CON ALGO EN UNA MANO, LA OTRA TAMBIÉN CAMBIA (27-12-2026): asustado con la vela en la mano, la otra se quedaba en la barbilla todo el plano. Se la lleva a la cabeza, al pecho, la abre. */
const FREE_KEYS: Record<string, (Spot | "head")[]> = { recoil: ["head", S([0.62, 0.5, 0.32], OPEN, "open"), S([0.02, 0.42, 0.3], [0.9, -0.7, 0.1], "claw")], give: [S([0.6, 0.42, 0.32], OPEN, "open"), HIP, S([0.02, 0.42, 0.3], [0.9, -0.7, 0.1], "flat")], /* a alguien que está al lado: la otra mano a la cadera o al pecho, nunca encima de él */ give_to: [HIP, S([0.02, 0.42, 0.3], [0.9, -0.7, 0.1], "flat")], /* «ni idea»: se rasca la cabeza, la abre otra vez, a la cadera */ shrug: ["head", S([0.62, 0.5, 0.32], OPEN, "open"), HIP] };
export function freeKey(h: H, ps: string) {
  const kv = extra(h).kv ?? 0, L = FREE_KEYS[h.p.pair !== undefined && h.p.gap !== undefined && ps === "give" ? "give_to" : ps]; if (!kv || !L || !h.p.prop || h.q.inLeft === undefined || busy(h)) return; const s = h.q.inLeft ? 1 : -1, A = arm(h, s), q = L[(kv - 1) % L.length];
  if (q === "head") { handTo(A, at(h.q, s * 0.34, 0.47, 0.14), s, 1, V(1, 0.12, -0.12)); grip(A, "claw"); } else { put(A, s, q, 1); grip(A, q.g); }
}
// ------------------------------------------------------------------ sentados
/** SENTADOS QUE ACTÚAN (27-12-2026, Luis: «sí» a que los animales y los sentados también actúen). Cada ánimo se sentaba a su manera y ahí se quedaba todo el plano, casi siempre con las manos en las rodillas. La primera
 *  postura sigue siendo esa (con ella se compuso el plano); en la palabra fuerte pasan a otra que le va a su ánimo, se inclinan o ladean la cabeza y la mano libre sale a hablar. Caben en una butaca o en una fila de sillas:
 *  las que se abren (`wide`) no salen en los planos puestos a mano ni con alguien al lado. `joint`: necesita las dos manos. `f` en una mano: medida desde la cabeza (boca 0,12 · ojos 0,3 · cara en z 0,38), y va con ella. */
type SeatSpot = Spot & { f?: boolean; /** hacia dónde mira la palma (medidas del tronco, x hacia fuera) */ palm?: V3; /** apoyada en el muslo de su lado (Gestures.onLap) */ lap?: { u?: number; out?: number; turn?: number } };
type Seat = { body: V3; head?: [number, number]; legs?: [V3, V3]; /** una pierna encima de la otra (Gestures.overLeg) */ over?: boolean; up?: number; a: SeatSpot | "cross"; b?: SeatSpot; joint?: boolean; wide?: boolean; /** la mano puede salir a hablar */ free?: boolean; go?: (h: H) => { a?: V3; b?: V3 } };
const F = (to: V3, el: V3, g?: Grip, min?: number, palm?: V3): SeatSpot => ({ ...S(to, el, g, min), f: true, palm }), LAP = (el: V3, g: Grip, lap: SeatSpot["lap"]): SeatSpot => ({ ...S([0.17, 0.08, 0.32], el, g), lap }), KNEE = LAP([0.35, 0, -1], "flat", { u: 0.86 }), both = (q: SeatSpot) => ({ a: q, b: q });
export const SEATS: Record<string, Seat> = {
  clasp: { body: [0.32, 0, 0], head: [-0.22, 0], legs: [[-1.5, -0.2, 1.5], [-1.5, 0.2, 1.5]], a: S([0.05, 0.1, 0.46], [1, -0.25, -0.1], "grip"), b: S([0.05, 0.14, 0.47], [1, -0.25, -0.1], "grip"), joint: true, free: true },   // echado hacia delante, los antebrazos en los muslos
  chin: { body: [0.26, 0, 0], head: [-0.1, 0.09], a: S([-0.12, 0.2, 0.3], [0.9, -0.5, 0.1], "grip"), b: F([0.09, 0.0, 0.32], [0.55, -1, 0.3], "fist"), joint: true },   // la barbilla en el puño y la otra mano sujetando el codo
  planted: { body: [0.2, 0, 0], head: [-0.14, 0], ...both(LAP([1, 0.35, -0.5], "flat", { u: 0.66, out: 0.3, turn: 0.75 })), free: true },   // las manos plantadas en los muslos, los codos fuera
  cross: { body: [-0.06, 0, 0], head: [0.05, 0.06], a: "cross", joint: true },
  open: { body: [0.06, 0.1, 0], a: KNEE, b: S([0.34, 0.3, 0.42], [0.9, -0.8, -0.2], "open"), free: true },
  ankle: { body: [-0.14, 0, 0.04], head: [0.08, 0.05], over: true, a: S([-0.1, 0.16, 0.44], [0.9, -0.5, -0.2], "grip"), b: S([0.3, 0.14, 0.36], [1, -0.4, -0.3], "grip"), joint: true, wide: true, free: true },   // el tobillo sobre la rodilla, cogido con las dos manos
  chest: { body: [-0.05, 0, 0.03], head: [-0.04, 0.1], a: KNEE, b: S([-0.03, 0.44, 0.3], [0.9, -0.7, 0.1], "flat") },
  cheeks: { body: [0.46, 0, 0], head: [-0.32, 0.06], ...both(F([0.17, 0.02, 0.29], [0.6, -1, 0.35], "fist")), joint: true },   // la barbilla en los puños
  holding: { body: [0.5, 0, 0], head: [-0.1, 0], ...both(F([0.3, 0.16, 0.16], [0.45, -1, 0.35], "flat", 1, [-1, 0.1, -0.1])), joint: true },   // la cabeza entre las manos
  nails: { body: [0.1, 0, 0], head: [0.02, 0], legs: [[-1.54, 0.1, 1.5], [-1.54, -0.1, 1.5]], ...both(F([0.075, 0.02, 0.4], [0.8, -1, 0.2], "claw")), joint: true, go: (h) => { const y = 0.018 * Math.sin(h.t * 23); return { a: [0, y, 0], b: [0, -y, 0] }; } },
  grab: { body: [-0.08, 0, 0], head: [0.05, 0], ...both(F([0.34, 0.47, 0.14], [1, 0.12, -0.12], "claw")), joint: true, wide: true },
  steeple: { body: [-0.14, 0, 0], head: [0.12, 0], ...both(S([0.03, 0.5, 0.36], [1, -0.6, -0.1], "flat")), joint: true, go: (h) => { const x = 0.022 * Math.max(0, Math.sin(h.t * 5)); return { a: [x, 0, 0], b: [x, 0, 0] }; } },   // las yemas juntas: tramando
  rub: { body: [0.14, 0, 0.03], head: [-0.04, -0.07], ...both(S([0.03, 0.44, 0.34], [1, -0.55, -0.1], "flat")), joint: true, go: (h) => { const z = 0.055 * Math.sin(h.t * 9.5); return { a: [0.02, 0.4 * z, z], b: [0.02, -0.4 * z, -z] }; } },
  scratch: { body: [0.04, 0, 0], head: [0, 0.16], a: KNEE, b: F([0.31, 0.44, 0.1], [1, 0.1, -0.1], "claw"), go: (h) => ({ b: [0.03 * Math.sin(h.t * 17), 0.012 * Math.sin(h.t * 34), 0] }) },
  palms: { body: [0, 0, 0], head: [0, 0.16], up: 0.035, ...both(S([0.3, 0.2, 0.42], [0.9, -0.8, -0.2], "open")), free: true },
  heart: { body: [0.04, 0, 0.05], head: [-0.02, 0.16], ...both(PRAY), joint: true, go: (h) => { const y = 0.02 * Math.sin(h.t * 5); return { a: [0, y, 0], b: [0, y, 0] }; } },
  fists: { body: [0.28, 0, 0], head: [-0.2, 0], ...both(LAP([0.8, 0.1, -0.8], "fist", { u: 0.8 })), free: true },
  slump: { body: [-0.34, 0, 0.07], head: [0.3, 0.12], legs: [[-1.36, -0.3, 1.12], [-1.36, 0.3, 1.12]], ...both(LAP([0.35, 0, -1], "soft", { u: 0.6, out: 0.8 })) },   // resbalado en el asiento
  hand: { body: [-0.16, 0, 0.06], head: [0.1, -0.2], legs: [[-1.4, -0.28, 1.2], [-1.4, 0.28, 1.2]], a: LAP([0.35, 0, -1], "soft", { u: 0.6, out: 0.8 }), b: F([0.4, 0.06, 0.46], [0.6, -1, 0.1], "open", 1, [-0.75, 0.1, -0.6]), go: (h) => ({ b: [0.012 * Math.sin(h.t * 1.7), 0.02 * Math.sin(h.t * 1.3), 0] }) },   // colocado: se mira la mano como si fuera nueva
  lean: { body: [0.34, 0, 0.08], head: [-0.06, -0.17], a: KNEE, b: F([0.3, 0.03, 0.22], [0.35, -1, 0.35], "fist", 1.4) },   // la mejilla en el puño
};
/** Por cuáles va pasando cada ánimo; la cadena vacía es la suya de siempre. */
export const SEAT_TURNS: Record<string, string[]> = {
  neutral: ["clasp", "open", "ankle", "chin", ""], happy: ["clasp", "open", "heart", "ankle", "planted"], love: ["heart", "cheeks", "chest", "clasp"], smug: ["steeple", "open", "", "cross"], angry: ["fists", "", "planted"], sad: ["holding", "chin", "", "slump"], cry: ["holding", "", "slump"],
  scared: ["nails", "", "holding"], shock: ["grab", "planted", "nails", ""], confused: ["scratch", "palms", "chin", ""], disgust: ["cross", "planted", ""], evil: ["steeple", "rub", ""], stoned: ["hand", "palms", "chest", ""], bored: ["lean", "slump", ""],
};
const seatSeed = (h: H) => (extra(h).vs ?? 0) * 7 + (extra(h).nth ?? 0) * 13 + (seedOf(h.p.fx, h.t - h.p.bt) % 997);
/** La postura que toca, ya puesta. `false`: la de siempre (Gestures.WHOLE.sit). */
export function seatTurn(h: H, ps: string): boolean {
  const { q, t } = h, e = extra(h), n = e.kv ?? Math.ceil((e.kn ?? 0) / 2); if (!has("clean_frame") || !n || q.big || tied(e) || h.p.nib || (h.p as unknown as { slap?: number }).slap !== undefined) return false;
  const seed = seatSeed(h), held = !!h.p.prop && q.inLeft !== undefined, near = !!e.firm || e.aside !== undefined || h.p.pair !== undefined, L = (SEAT_TURNS[h.mood] ?? SEAT_TURNS.neutral).filter((k) => !k || !((held && SEATS[k].joint) || (near && SEATS[k].wide))), i0 = Math.floor(hash(seed, 17) * L.length), key = L.length ? L[((L[i0] ? i0 : i0 + 1) + n - 1) % L.length] : ""; if (!key) return false;   // la primera vez que cambia, a una distinta de la que tenía
  const s0 = SEATS[key], s = s0.over && skirted(q) ? { ...s0, a: S([0.045, 0.19, 0.4], [1, -0.3, -0.15], "grip"), b: S([0.045, 0.23, 0.41], [1, -0.3, -0.15], "grip") } : s0 /* con falda, rodilla sobre rodilla y las manos encima */, pSd = q.inLeft ? -1 : 1, sd = s.over ? -1 : held ? pSd : (hash(seed + n, 19) < 0.5 ? 1 : -1), [l, r] = s.legs ?? [[-1.5, -0.1, 1.5], [-1.5, 0.1, 1.5]], breathe = 0.02 * Math.sin(t * 2.3);
  q.body.rotation.x = q.body.rotation.z = 0; q.body.position.x = 0; q.body.position.y = -SIT_DROP_G; q.L.hip.userData.sitHip = true; if (s.over) overLeg(q); else legs(q, l, r);
  q.torso.rotation.set(s.body[0] + breathe, sd * s.body[1], sd * s.body[2]); q.torso.position.y += s.up ?? 0; q.head.rotation.x = s.head?.[0] ?? 0; q.head.rotation.z = -sd * (s.head?.[1] ?? 0); chinUp(q, ps); h.settle?.();
  const { say, w, su } = s.free ? sayNow(h, seed, 1) : { say: null, w: 0, su: 0 }, mv = s.go?.(h) ?? {}, g = say?.go?.(su);
  if (s.a === "cross") { crossArms(q.LA, q.RA, 1); return true; }
  const hand = (i: "a" | "b") => { const sq = i === "a" ? sd : -sd, A = sq < 0 ? q.LA : q.RA; if (held && sq === pSd) { if (h.p.prop === "hand_fan") handTo(A, V(sq * 0.42, 0.56, 0.3), sq, 1, V(0.8, -1, -0.1)); else handTo(A, V(sq * 0.3, 0.34, 0.4), sq, 1, V(1, -0.7, 0)); return; }
    const r0 = (i === "a" ? s.a : s.b ?? s.a) as SeatSpot, d = mv[i] ?? [0, 0, 0]; if (r0.f) { handTo(A, at(q, sq * (r0.to[0] + d[0]), r0.to[1] + d[1], r0.to[2] + d[2]), sq, 1, V(...r0.el), 1, r0.min ?? 1); if (r0.palm) palmTo(q, A, r0.g ?? "flat", V(sq * r0.palm[0], r0.palm[1], r0.palm[2])); else grip(A, r0.g); return; }
    const t0 = say?.[i]; if (r0.lap) { onLap(q, A, sq, { ...r0.lap, g: r0.g, pole: V(...r0.el), up: 0, lift: t0 && w > 0 ? [V(sq * ((near ? 0.72 : 1) * t0.to[0] + (g?.[0] ?? 0)), t0.to[1] + 0.04 + (g?.[1] ?? 0), t0.to[2] + 0.04 + (g?.[2] ?? 0)), w] : undefined }); if (t0 && w > 0.5) grip(A, t0.g); return; }
    if (t0 && w > 0) { const m = lerpSpot(r0, { ...t0, to: [near ? 0.72 * t0.to[0] : t0.to[0], t0.to[1] + 0.04, t0.to[2] + 0.04] }, w); put(A, sq, m, 1, [d[0] * (1 - w) + (g?.[0] ?? 0) * w, d[1] * (1 - w) + (g?.[1] ?? 0) * w, d[2] * (1 - w) + (g?.[2] ?? 0) * w]); grip(A, m.g); } else { put(A, sq, r0, 1, d); grip(A, r0.g); } };
  hand("a"); hand("b"); const root = q.body.parent, face = (["a", "b"] as const).filter((i) => ((i === "a" ? s.a : s.b ?? s.a) as SeatSpot).f); if (root && face.length) root.userData.regrip = () => face.forEach(hand);   // cuando la cabeza se vuelve hacia el público, las manos que la tocan van con ella
  return true;
}
/** La figura de cada cambio y los golpes de la voz, con el culo en el asiento: se inclina, ladea la cabeza y marca la palabra fuerte; quien escucha, asiente. Vale para la postura de siempre y para las otras. */
export function seatLife(h: H): void {
  const { q, bt, p } = h, e = extra(h); if (!has("clean_frame") || tied(e)) return; const ln = e.kn ? lineOf(e.kn, seatSeed(h), h.mood, p.pair !== undefined) : null, k = e.aside !== undefined ? 0.35 : 0.55;
  if (ln) { q.torso.rotation.x += 0.8 * k * ln.lean; q.torso.rotation.y += k * ln.twist; q.torso.rotation.z += k * (ln.roll + 0.35 * ln.dx); q.head.rotation.x += k * ln.nod; q.head.rotation.y += k * ln.turn; q.head.rotation.z += k * ln.tilt; }
  if (VOICE.list) { if (e.mute || e.aside !== undefined) { const [n, z] = hearNod(bt, h.who * 7 + 3); q.head.rotation.x += n; q.head.rotation.z += z; q.torso.rotation.x += 0.2 * n; } else for (const b of hits(bt + 0.12, seedOf(p.fx, h.t - p.bt))) { const c = accentCurve(bt - b.at - PEAK * b.dur) * b.amp; q.torso.rotation.x += 0.04 * c; q.head.rotation.x += 0.03 * c; q.torso.position.y += 0.014 * Math.max(0, -c); } }
}

// ------------------------------------------------------------------ otras maneras de hacer los gestos más repetidos
/** Lo que el gesto le hace al cuerpo: cadera a un lado y hacia abajo, y rodilla floja (`bend`) de la pierna que NO carga (`side` = la que carga). */
export type Move = { dx?: number; dy?: number; bend?: number; side?: number };
export type Variant = { /** solo si está solo en el plano */ solo?: boolean; /** solo con estos ánimos, o con ninguno de estos */ only?: string[]; not?: string[]; /** hace todo el cuerpo (piernas incluidas) */ whole?: (h: H) => void; body?: (h: H) => Move | void; hands?: (h: H) => void; /** qué hacen los ojos en esta versión (si no lo dice, lo del gesto: POSE_EYES) */ eyes?: (bt: number) => EyeAct | null };
const tremble = (t: number, a = 0.008, f = 47) => a * Math.sin(t * f);
/** Compases que también usan los sonidos (foley.py): rasgueo, taconazo, pisotones, palmada lenta y las pistolas de dedos. */
export const STRUM_W = 13.2, HEEL_S = 1.45, STOMP_W = 11, SLOW_CLAP_S = 0.78, SHOT_S = 0.9, CLAP_RATE = 8.5, RUB_S = 3.6, RUB_W = 17, RUB_END = 1.0;
/** Se está frotando los ojos (1) o ya mira (0). */
const rubbing = (bt: number) => { const c = bt % RUB_S; return (1 - sm((c - RUB_END + 0.06) / 0.14)) + (bt > RUB_S - 0.3 ? sm((c - RUB_S + 0.24) / 0.2) * (c > 2 ? 1 : 0) : 0); };
/** 0 = la mano arriba, 1 = palma contra palma; cae de golpe a los 0,3 s de cada compás. */
const slowClap = (bt: number) => { const c = Math.max(0, bt) % SLOW_CLAP_S; return sm((c - 0.18) / 0.12) * (1 - sm((c - 0.36) / 0.3)); };
/** Retroceso del disparo de cada mano (1 = derecha), por turnos. */
const shot = (bt: number, s: number) => { const c = Math.max(0, bt - (s > 0 ? 0.3 : 0.3 + SHOT_S / 2)); return bt < (s > 0 ? 0.3 : 0.3 + SHOT_S / 2) ? 0 : Math.exp(-(c % SHOT_S) * 9) * sm((c % SHOT_S) / 0.04); };
/** La mano de visera de siempre (Gestures.HANDS.look), para las otras maneras de mirar. */
const HANDS_LOOK = (h: H) => { const k = Math.min(1, h.e); handTo(h.q.RA, at(h.q, 0.29, 0.435, 0.29), 1, k, V(1, -0.1, 0.02)); palmTo(h.q, h.q.RA, "flat", V(-1, -0.15, 0.1), 1, 1.25 * k); };
/** Hacia qué lado señala: al centro del plano; si está en medio, a la derecha. */
const toward = (h: H) => (h.p.pair !== undefined ? Math.sign(h.p.pair) || 1 : (h.p.fx ?? 0.5) > 0.58 ? -1 : 1);
const arm = (h: H, s: number) => (s < 0 ? h.q.LA : h.q.RA);
const still = (q: BodyParts) => { legs(q, [0, -0.04, 0], [0, 0.04, 0]); q.body.position.y = 0; q.torso.rotation.x = 0; };
/** Hombros arriba en dos décimas, y a la mitad al rato; la vuelta siguiente sale desde ahí (caían de golpe a cero en un fotograma, 26-12-2026). */
export const shrugUp = (c: number, nth: number) => { const up = sm(c / 0.2); return (nth ? 0.45 : 0) * (1 - up) + up * (1 - 0.55 * sm((c - 1.5) / 0.3)); };
export const VARIANTS: Record<string, Variant[]> = {
  point: [
    { body: (h) => { const s = toward(h), k = Math.min(1, h.e), j = bell(onVoice(h.bt, 1.15, 0.546)[0] / 1.15, 0.35, 0.6) * (h.bt > 0.3 ? 1 : 0); if (alone(h)) h.q.body.rotation.y += s * 0.4 * k; h.q.torso.rotation.z -= s * 0.05 * k; h.q.head.rotation.y += s * 0.12 * k; h.q.torso.rotation.x += 0.05 * j; return { dx: -s * 0.05 * k, dy: 0.03 * j, bend: 0.28 * k, side: -s }; },   // brazo estirado hacia un lado, la otra mano en la cadera
      hands: (h) => { const s = toward(h), k = Math.min(1, h.e), j = bell(onVoice(h.bt, 1.15, 0.546)[0] / 1.15, 0.35, 0.6) * (h.bt > 0.3 ? 1 : 0); put(arm(h, s), s, S([0.86 - 0.14 * j, 0.64 + 0.03 * j, 0.22], [0.6, -1, -0.2], "point"), k); grip(arm(h, s), "point"); put(arm(h, -s), -s, HIP, k); grip(arm(h, -s), "fist"); } },
    { solo: true, body: (h) => { const k = Math.min(1, h.e); h.q.torso.rotation.x += 0.05 * k; h.q.head.rotation.x -= 0.03 * k; if (alone(h)) h.q.body.rotation.y -= 0.2 * k; return { dx: -0.05 * k, dy: 0.02 * Math.max(0, Math.sin(h.bt * 10.5)), bend: 0.25 * k, side: -1 }; },   // un dedo en alto que advierte
      hands: (h) => { const k = Math.min(1, h.e), w = 0.06 * Math.sin(h.bt * 10.5) * sm((h.bt - 0.25) / 0.3); put(h.q.RA, 1, S([0.68 + w, 0.9, 0.3], [0.7, -1, -0.1], "one"), k); grip(h.q.RA, "one"); put(h.q.LA, -1, HIP, k); grip(h.q.LA, "fist"); } },
    { body: (h) => { const s = toward(h), k = Math.min(1, h.e); if (alone(h)) h.q.body.rotation.y += s * 0.34 * k; h.q.torso.rotation.z -= s * 0.07 * k; h.q.head.rotation.z += s * 0.05 * k; return { dx: -s * 0.06 * k, dy: 0.02 * Math.abs(Math.sin(h.bt * 4.4)), bend: 0.3 * k, side: s }; },   // «¡mira esto!»: las dos manos lo presentan
      hands: (h) => { const s = toward(h), k = Math.min(1, h.e), y = 0.035 * Math.sin(h.bt * 4.4); put(arm(h, s), s, S([0.84, 0.72 + y, 0.2], OPEN, "open"), k); put(arm(h, -s), -s, S([-0.42, 0.4 + y, 0.4], [0.5, -1, 0.3], "open"), k); grip(arm(h, s), "open"); grip(arm(h, -s), "open"); } },
  ],
  cheer: [
    // «¡SÍ!»: el puño baja de golpe y sube la rodilla
    { body: (h) => { const { q } = h, u = (h.bt % 0.95) / 0.95, p = sm((u - 0.24) / 0.2) * (1 - sm((u - 0.76) / 0.24)); still(q); q.L.hip.rotation.x = -0.95 * p; q.L.knee.rotation.x = 1.35 * p; q.torso.rotation.x = 0.13 * p - 0.05 * (1 - p); q.torso.rotation.z = -0.07 * p; if (alone(h)) q.body.rotation.y -= 0.28; q.head.rotation.x -= 0.1 * (1 - p); return { dx: 0.05 * p, dy: 0.05 * p }; },
      hands: (h) => { const u = (h.bt % 0.95) / 0.95, p = sm((u - 0.24) / 0.2) * (1 - sm((u - 0.76) / 0.24)), k = Math.min(1, h.e); put(h.q.RA, 1, S([mix(0.68, 0.36, p), mix(1.12, 0.3, p), mix(0.12, 0.34, p)], [0.9, -0.7, -0.4], "fist"), k); put(h.q.LA, -1, S([mix(0.36, 0.42, p), mix(0.3, 0.24, p), 0.3], [0.8, -0.8, -0.5], "fist"), k); grip(h.q.RA, "fist"); grip(h.q.LA, "fist"); } },
    // CAMPEÓN: los dos puños en alto, a un lado y a otro, para la grada
    { body: (h) => { const { q } = h, s = Math.sin(h.bt * 3.4); still(q); q.torso.rotation.x = -0.1; q.torso.rotation.z = 0.07 * s; q.head.rotation.x -= 0.05; if (alone(h)) q.body.rotation.y += 0.34 * Math.sin(h.bt * 1.7); return { dx: 0.05 * s, dy: 0.035 * Math.abs(Math.sin(h.bt * 6.8)) }; },
      hands: (h) => { const k = Math.min(1, h.e), a = 0.07 * Math.sin(h.bt * 13.6), b = 0.07 * Math.sin(h.bt * 13.6 + 2.4); put(h.q.LA, -1, S([0.68, 1.12 + a, 0.12], [1, -0.4, -0.2], "fist"), k); put(h.q.RA, 1, S([0.68, 1.12 + b, 0.12], [1, -0.4, -0.2], "fist"), k); grip(h.q.LA, "fist"); grip(h.q.RA, "fist"); } },
    // NO SE LO CREE: encogido, apretando los puños en la barbilla… y explota
    { body: (h) => { const { q } = h, c = h.bt % 1.75, j = sm((c - 0.6) / 0.18) * (1 - sm((c - 1.45) / 0.26)), up = bell(c, 0.62, 1.02) + 0.55 * bell(c, 1.05, 1.4); still(q); q.body.position.y = 0.17 * up; q.L.knee.rotation.x = q.R.knee.rotation.x = 0.4 * up; q.torso.rotation.x = mix(0.12, -0.08, j) + tremble(h.t, 0.012, 41) * (1 - j); q.head.rotation.z += 0.06 * Math.sin(h.t * 19) * (1 - j); return { dy: 0.1 * (1 - j) }; },
      hands: (h) => { const c = h.bt % 1.75, j = sm((c - 0.6) / 0.18) * (1 - sm((c - 1.45) / 0.26)), k = Math.min(1, h.e), r = tremble(h.t, 0.012, 43); for (const s of [-1, 1]) { put(arm(h, s), s, S([mix(0.1 + r * s, 0.7, j), mix(0.62, 1.12, j), mix(0.38, 0.1, j)], [mix(0.8, 1, j), mix(-1, -0.4, j), 0], "fist"), k); grip(arm(h, s), j > 0.5 ? "open" : "fist"); } } },
    // GUITARRA DE AIRE: piernas abiertas, una mano en el mástil, la otra rasguea y la cabeza lleva el compás
    { body: (h) => { const { q } = h, k = Math.min(1, h.e), a = h.bt * STRUM_W, b = Math.abs(Math.sin(a / 2)); still(q); legs(q, [-0.1 * k, -0.2 * k, 0.2 * k], [-0.14 * k, 0.22 * k, 0.28 * k]); q.torso.rotation.x = (-0.16 + 0.1 * b) * k; q.torso.rotation.z = 0.1 * Math.sin(h.bt * 2.3) * k; if (alone(h)) q.body.rotation.y -= 0.3 * k; q.head.rotation.x += (0.2 * b - 0.06) * k; q.head.rotation.z += 0.09 * Math.sin(h.bt * 2.3 + 0.6) * k; return { dy: (0.035 + 0.03 * b) * k }; },
      hands: (h) => { const k = Math.min(1, h.e), a = h.bt * STRUM_W, n = noise(h.bt * 1.4, 7); put(h.q.RA, 1, S([0.03, 0.2 + 0.12 * Math.sin(a), 0.37], [1, -0.1, -0.2], "grip"), k); put(h.q.LA, -1, S([0.66 + 0.06 * n, 0.6 + 0.05 * n, 0.32], [0.6, -1, -0.1], "grip"), k); grip(h.q.RA, "grip"); grip(h.q.LA, "grip"); } },
    // TACONAZO: salta de lado y choca los talones en el aire, una vez a cada lado
    { solo: true, body: (h) => { const { q } = h, c = h.bt % HEEL_S, s = Math.floor(h.bt / HEEL_S) % 2 ? -1 : 1, a = bell(c, 0.24, 0.84), x = Math.abs(Math.sin(sm((c - 0.4) / 0.3) * Math.PI * 1.5)); still(q); q.body.position.y = 0.34 * a; q.body.rotation.z = s * 0.2 * a; const out = s * (0.62 + 0.0 * x) * a, gap = 0.26 * (1 - x) * a; legs(q, [-0.12 * a, out - gap - 0.04 * (1 - a), 0.5 * a], [-0.12 * a, out + gap + 0.04 * (1 - a), 0.5 * a]); q.torso.rotation.x = -0.05 * a; q.head.rotation.z -= s * 0.12 * a; return { dy: 0.1 * bell(c, 0, 0.26) + 0.09 * bell(c, 0.84, 1.12) }; },
      hands: (h) => { const c = h.bt % HEEL_S, s = Math.floor(h.bt / HEEL_S) % 2 ? -1 : 1, a = bell(c, 0.2, 0.9), k = Math.min(1, h.e); put(arm(h, -s), -s, S([mix(0.42, 0.6, a), mix(0.28, 1.12, a), mix(0.26, 0.1, a)], [0.9, -0.5, -0.4], "fist"), k); put(arm(h, s), s, S([mix(0.42, 0.74, a), mix(0.28, 0.66, a), mix(0.26, 0.06, a)], [0.8, -0.6, -0.4], "open"), k); grip(arm(h, -s), "fist"); grip(arm(h, s), "open"); } },
  ],
  recoil: [
    // SALTO DEL SUSTO: brazos y piernas en cruz, en el aire; cae encogido y se queda temblando
    { body: (h) => { const { q } = h, u = Math.min(1, h.bt / 0.46), a = Math.sin(Math.min(1, u) * Math.PI), land = sm((h.bt - 0.44) / 0.1), c = bell(h.bt, 0.44, 0.74); still(q); q.body.position.y = 0.3 * a; legs(q, [-0.25 * a, -0.5 * a - 0.04, 0.55 * a], [-0.25 * a, 0.5 * a + 0.04, 0.55 * a]); q.torso.rotation.x = -0.1 * a - 0.13 * land; q.torso.rotation.z = tremble(h.t, 0.014) * land; if (alone(h)) q.body.rotation.y += 0.3 * land; q.head.rotation.z += 0.05 * land; return { dy: 0.1 * c + 0.045 * land }; },
      hands: (h) => { const a = 1 - sm((h.bt - 0.36) / 0.16), r = tremble(h.t, 0.014, 39); for (const s of [-1, 1]) { put(arm(h, s), s, S([mix(0.24 + 0.05 * (s > 0 ? 1 : 0) + r, 0.76, a), mix(s > 0 ? 0.6 : 0.5, 0.98, a), mix(0.46, 0.12, a)], [0.9, -0.7, -0.2], "claw"), 1); grip(arm(h, s), a > 0.5 ? "open" : "claw"); } } },
    // A PATA COJA: se echa atrás con una pierna en el aire y los brazos aspando
    { body: (h) => { const { q } = h, s = toward(h), k = Math.min(1, Math.max(0, h.bt) / 0.2), w = Math.sin(h.bt * 13) * Math.exp(-h.bt * 0.7), F = s > 0 ? q.R : q.L; still(q); if (alone(h)) q.body.rotation.y += s * 0.42 * k; F.hip.rotation.x = (-1.15 + 0.12 * w) * k; F.knee.rotation.x = (1.05 + 0.2 * w) * k; q.torso.rotation.x = -0.27 * k; q.torso.rotation.z = -s * 0.12 * k + 0.05 * w; q.head.rotation.x += 0.12 * k; return { dx: -s * 0.05 * k, dy: 0.03 * k }; },
      hands: (h) => { const s = toward(h), k = Math.min(1, Math.max(0, h.bt) / 0.2), w = Math.exp(-h.bt * 0.7), a = h.bt * 13; put(arm(h, s), s, S([0.62, 0.66 + 0.16 * Math.sin(a) * w, 0.36 + 0.1 * Math.cos(a) * w], [1, -0.5, -0.2], "open"), k); put(arm(h, -s), -s, S([0.72, 0.8 - 0.16 * Math.sin(a + 0.7) * w, 0.02 + 0.1 * Math.cos(a) * w], [1, -0.4, -0.3], "open"), k); grip(arm(h, s), "open"); grip(arm(h, -s), "open"); } },
    // MANOS A LA CABEZA: se agarra la gorra, se dobla hacia atrás y no se lo puede creer
    { body: (h) => { const { q } = h, k = inK(h, 0.18), n = Math.sin(h.bt * 6.2) * sm((h.bt - 0.4) / 0.25) * (0.5 + 0.5 * Math.abs(Math.sin(h.bt * 0.9))); q.torso.rotation.x = -0.17 * k; q.torso.rotation.z = tremble(h.t, 0.008, 45); q.head.rotation.y += 0.2 * n; return { dx: 0.03 * n, dy: (0.06 + 0.025 * Math.abs(Math.sin(h.bt * 3.1))) * k, bend: 0.24 * k, side: -1 }; },
      hands: (h) => { const k = inK(h, 0.18), r = 0.012 * Math.sin(h.t * 33); for (const s of [-1, 1]) { handTo(arm(h, s), at(h.q, s * 0.36, 0.44 + r * s, 0.17), s, k, V(1, 0.12, -0.15)); grip(arm(h, s), "claw"); } } },
    // SE LLEVA LA MANO AL PECHO, se tambalea y busca dónde apoyarse
    { body: (h) => { const { q } = h, s = toward(h), k = inK(h, 0.18), w = Math.sin(h.bt * 6.4) * Math.exp(-h.bt * 0.6); if (alone(h)) q.body.rotation.y += s * 0.2 * k; q.torso.rotation.z = -s * 0.06 * k + 0.13 * w; q.torso.rotation.x = -0.12 * k + 0.05 * w; q.head.rotation.z += 0.09 * w; return { dx: 0.09 * w, dy: (0.05 + 0.04 * Math.abs(w)) * k, bend: 0.4 * k, side: s }; },
      hands: (h) => { const s = toward(h), k = inK(h, 0.18), w = Math.exp(-h.bt * 0.35), b = 0.02 * Math.max(0, Math.sin(h.bt * 8.6)); put(arm(h, -s), -s, S([0.0, 0.42, 0.3 + b], [0.9, -0.7, 0.1], "claw"), k); put(arm(h, s), s, S([0.72 + 0.07 * Math.sin(h.bt * 8) * w, 0.5 + 0.1 * Math.sin(h.bt * 10.5) * w, 0.2], [0.7, -0.9, -0.2], "open"), k); grip(arm(h, -s), "claw"); grip(arm(h, s), "open"); } },
    // SE DA LA VUELTA Y SE TAPA con los antebrazos, una rodilla arriba; luego asoma la cara
    { solo: true, body: (h) => { const { q } = h, s = toward(h), k = inK(h, 0.17), pk = sm((h.bt - 0.95) / 0.18), F = s > 0 ? q.R : q.L; still(q); q.body.rotation.y -= s * 0.5 * k; F.hip.rotation.x = -1.0 * k * (1 - 0.6 * pk); F.knee.rotation.x = 1.2 * k * (1 - 0.6 * pk); q.torso.rotation.x = 0.1 * k; q.torso.rotation.z = tremble(h.t, 0.012, 47); q.head.rotation.y += s * (0.42 * pk - 0.1) * k; q.head.rotation.x += 0.06 * k * (1 - pk); return { dx: -s * 0.05 * k, dy: 0.03 * k }; },
      hands: (h) => { const s = toward(h), k = inK(h, 0.17), pk = sm((h.bt - 0.95) / 0.18), r = tremble(h.t, 0.01, 41); put(arm(h, s), s, S([0.4 + r, 0.92 - 0.26 * pk, 0.4], [0.9, -1, 0], "open"), k); put(arm(h, -s), -s, S([-0.16, 0.76 - 0.24 * pk + r, 0.5], [0.6, -1, 0.2], "open"), k); palmTo(h.q, arm(h, s), "open", V(s * 0.6, 0, 0.8)); palmTo(h.q, arm(h, -s), "open", V(s * 0.6, 0, 0.8)); } },
  ],
  shrug: [
    // GRANDE: brazos abiertos del todo, palmas al cielo y la cabeza ladeada
    { body: (h) => { const { q } = h, [c, nth] = onVoice(h.bt, 2.3, 0.2), k = shrugUp(c, nth), s = nth % 2 ? -1 : 1; q.torso.rotation.x = -0.05 * k; q.torso.position.y += 0.03 * k; q.head.rotation.z += 0.17 * s * k; q.head.position.y -= 0.03 * k; return { dy: 0.025 * k, bend: 0.2 * k, side: s }; },
      hands: (h) => { const k = shrugUp(...onVoice(h.bt, 2.3, 0.2)); for (const s of [-1, 1]) { put(arm(h, s), s, S([mix(0.44, 0.68, k), mix(0.24, 0.44, k), 0.32], [0.8, -1, -0.2], "open"), Math.min(1, h.e)); palmTo(h.q, arm(h, s), "open", V(0.15 * s, 1, 0.45)); } } },
    // CON UNA MANO: «¿y a mí qué?», la otra en la cadera
    { body: (h) => { const k = Math.min(1, h.e), s = toward(h); if (alone(h)) h.q.body.rotation.y += s * 0.26 * k; h.q.torso.rotation.x = -0.04 * k; h.q.head.rotation.z -= s * 0.13 * k; return { dx: -s * 0.07 * k, dy: 0.02 * Math.max(0, Math.sin(h.bt * 5)), bend: 0.32 * k, side: s }; },
      hands: (h) => { const k = Math.min(1, h.e), s = toward(h), y = 0.05 * Math.max(0, Math.sin(h.bt * 5)); put(arm(h, s), s, S([0.62, 0.5 + y, 0.32], [0.7, -1, -0.2], "open"), k); palmTo(h.q, arm(h, s), "open", V(0.2 * s, 1, 0.4)); put(arm(h, -s), -s, HIP, k); grip(arm(h, -s), "fist"); } },
  ],
  panic: [
    // SE COME LAS UÑAS: rodillas que chocan y mira a los lados
    { whole: (h) => { const { q, t } = h, w = Math.sin(t * 2.6), kn = 0.05 * Math.sin(t * 29), r = tremble(t, 0.01, 43); q.body.position.y = -0.05; q.body.rotation.z = 0; legs(q, [-0.3 + kn, 0.12, 0.6 - kn], [-0.3 - kn, -0.12, 0.6 + kn]); q.torso.rotation.set(0.1, 0.1 * w, r); q.head.rotation.y += 0.42 * w; q.head.rotation.z += 0.04 * Math.sin(t * 21); if (h.p.prop) return;
      for (const s of [-1, 1]) { handTo(arm(h, s), at(q, s * 0.1, 0.05 + 0.016 * Math.sin(t * 25 + s), 0.45), s, 1, V(0.8, -1, 0.1)); grip(arm(h, s), "claw"); } } },
    // SIN CONTROL: corre en el sitio, girando, con los brazos aspando por encima de la cabeza
    { whole: (h) => { const { q, t } = h, f = t * 14, a = Math.sin(f), b = Math.sin(t * 2.3); if (alone(h)) q.body.rotation.y += 0.62 * b; q.body.position.y = 0.045 * Math.abs(Math.cos(f)); q.body.rotation.z = 0.04 * Math.sin(t * 7); legs(q, [-1.05 * Math.max(0, a), -0.05, 1.5 * Math.max(0, a)], [-1.05 * Math.max(0, -a), 0.05, 1.5 * Math.max(0, -a)]); q.torso.rotation.set(0.04, 0.14 * a, 0.05 * a); q.head.rotation.x -= 0.06; q.head.rotation.y -= 0.3 * b; if (h.p.prop) return;
      for (const s of [-1, 1]) { const g = t * 11 + (s > 0 ? 0 : 2.2); put(arm(h, s), s, S([0.7 + 0.11 * Math.cos(g), 1.04 + 0.2 * Math.sin(g), 0.14 + 0.12 * Math.sin(g * 0.5)], [1, -0.3, -0.1], "open"), 1); grip(arm(h, s), "open"); } } },
  ],
  plead: [
    // DE RODILLAS, con las manos juntas
    { solo: true, whole: (h) => { WHOLE.kneel({ ...h, mood: "sad" }); } },
    // «TE LO SUPLICO»: abre los brazos hacia el otro y se los lleva al pecho, una y otra vez
    { body: (h) => { const { q } = h, u = onVoice(h.bt, 1.5, 0.3)[0] / 1.5, o = sm(u / 0.2) * (1 - sm((u - 0.5) / 0.18)); q.torso.rotation.x = mix(0.05, 0.2, o); q.head.rotation.x -= mix(0.05, 0.16, o); return { dy: 0.03 + 0.05 * o, bend: 0.2, side: 1 }; },
      hands: (h) => { const u = onVoice(h.bt, 1.5, 0.3)[0] / 1.5, o = sm(u / 0.2) * (1 - sm((u - 0.5) / 0.18)), k = Math.min(1, h.e); for (const s of [-1, 1]) { put(arm(h, s), s, S([mix(-0.02, 0.4, o), mix(0.42, 0.36, o), mix(0.28, 0.52, o)], [0.9, -0.8, 0], "open"), k); if (o > 0.5) palmTo(h.q, arm(h, s), "open", V(0, 1, 0.5)); else grip(arm(h, s), "flat"); } } },
  ],
  facepalm: [
    // LAS DOS MANOS: se tapa la cara y se la estira hacia abajo
    { solo: true, body: (h) => { const { q } = h, k = Math.min(1, h.e); if (alone(h)) q.body.rotation.y += 0.3 * k; q.torso.rotation.x = 0.1 * k; return { dy: 0.03 * k }; },   // de frente
      hands: (h) => { const c = Math.max(0, h.bt - 0.55) % 2.6, d = sm((c - 0.3) / 0.9) * (1 - sm((c - 2.05) / 0.35)), y = mix(0.33, 0.1, d); for (const s of [-1, 1]) { handTo(arm(h, s), at(h.q, s * 0.15, y, 0.43), s, Math.min(1, h.e), V(0.45, -1, 0.25)); grip(arm(h, s), "flat"); } }, eyes: (bt) => { const c = Math.max(0, bt - 0.55) % 2.6; return bt > 0.14 && (c < 0.75 || c > 2.25) ? { shut: 3 } : null; } },
    // SE PELLIZCA EL PUENTE DE LA NARIZ, con la otra mano en la cadera
    { body: (h) => { const { q } = h, k = Math.min(1, h.e); q.torso.rotation.x = 0.07 * k; q.head.rotation.x += 0.05 * k; q.head.rotation.y += 0.12 * Math.sin(h.bt * 3.1) * sm(h.bt / 0.5); return { dx: -0.06 * k, dy: 0.02 * k, bend: 0.28 * k, side: 1 }; },
      hands: (h) => { const k = Math.min(1, h.e); handTo(h.q.RA, at(h.q, 0.04, 0.27, 0.47), 1, k, V(0.55, -1, 0.2)); grip(h.q.RA, "grip"); put(h.q.LA, -1, HIP, k); grip(h.q.LA, "fist"); }, eyes: (bt) => (bt > 0.16 && bt % 3.4 < 2.5 ? { shut: 3 } : null) },
  ],
  wave: [
    // CON LOS DOS BRAZOS, como a un avión
    { solo: true, body: (h) => { const s = Math.sin(h.bt * 7.2); h.q.torso.rotation.z += 0.04 * s; return { dy: 0.03 * Math.abs(s), dx: 0.02 * s }; },
      hands: (h) => { const k = Math.min(1, h.e), s = Math.sin(h.bt * 7.2); for (const d of [-1, 1]) { put(arm(h, d), d, S([0.7 + 0.13 * s, 1.12 - 0.09 * s, 0.14], [1, -0.2, -0.1], "open"), k); grip(arm(h, d), "open"); } } },
    // SALUDO CORTO: la mano junto a la cara, meneando los dedos, y la otra en la cadera
    { body: (h) => { const k = Math.min(1, h.e); if (alone(h)) h.q.body.rotation.y -= 0.24 * k; h.q.head.rotation.z += 0.09 * k; return { dx: -0.06 * k, bend: 0.3 * k, side: 1 }; },
      hands: (h) => { const k = Math.min(1, h.e), w = 0.07 * Math.sin(h.bt * 13); put(h.q.RA, 1, S([0.52 + w, 0.74, 0.32], [0.7, -1, -0.1], "open"), k); palmTo(h.q, h.q.RA, "open", V(0, 0, 1)); put(h.q.LA, -1, HIP, k); grip(h.q.LA, "fist"); } },
  ],
  flex: [
    // UN BÍCEPS, y se lo señala
    { body: (h) => { const { q } = h, k = Math.min(1, h.e); q.torso.rotation.y = 0; if (alone(h)) q.body.rotation.y -= 0.3 * k; q.torso.rotation.z = 0.06 * k; q.head.rotation.y += 0.4 * k * (0.6 + 0.4 * Math.sin(h.bt * 2.1)); q.head.rotation.z -= 0.06 * k; return { dx: -0.05 * k, dy: 0.03 * Math.max(0, Math.sin(h.bt * 6)), bend: 0.3 * k, side: 1 }; },
      hands: (h) => { const k = Math.min(1, h.e), p = Math.max(0, Math.sin(h.bt * 6)); put(h.q.RA, 1, S([0.64 - 0.05 * p, 0.93 + 0.02 * p, 0.04], [1, -0.35, 0], "fist", 1.1), k); put(h.q.LA, -1, S([-0.34, 0.6 + 0.03 * p, 0.38], [0.5, -1, 0.2], "point"), k); grip(h.q.RA, "fist"); grip(h.q.LA, "point"); } },
    // «EL CANGREJO»: puños juntos delante, encorvado y a punto de reventar
    { body: (h) => { const { q } = h, k = Math.min(1, h.e), p = 0.5 + 0.5 * Math.sin(h.bt * 5); q.torso.rotation.set((0.17 + 0.05 * p) * k, 0, tremble(h.t, 0.012, 51)); q.head.rotation.x -= 0.14 * k; return { dy: 0.07 * k, bend: 0.25 * k, side: h.bt % 2 < 1 ? 1 : -1 }; },
      hands: (h) => { const k = Math.min(1, h.e), r = tremble(h.t, 0.008, 53); for (const s of [-1, 1]) { put(arm(h, s), s, S([0.16 + r, 0.24, 0.42], [1, 0.05, -0.1], "fist", 1.14), k); grip(arm(h, s), "fist"); } } },
  ],
  think: [
    // SE RASCA LA CABEZA
    { body: (h) => { const k = Math.min(1, h.e); if (alone(h)) h.q.body.rotation.y += 0.55 * k; h.q.head.rotation.z += 0.09 * k; return { dx: -0.06 * k, bend: 0.3 * k, side: 1 }; },   // el gesto de siempre lo gira −0,35
      hands: (h) => { const k = Math.min(1, h.e), g = noise(h.bt * 0.8, 5) > -0.35 ? 1 : 0.15; handTo(h.q.RA, at(h.q, 0.3, 0.5 + 0.02 * Math.sin(h.t * 19) * g, 0.05 + 0.025 * Math.cos(h.t * 19) * g), 1, k, V(1, -0.05, 0.1)); grip(h.q.RA, "claw"); put(h.q.LA, -1, HIP, k); grip(h.q.LA, "fist"); } },
  ],
  dance: [
    // DISCO: el dedo arriba a un lado y abajo al otro, con la mano en la cadera
    { whole: (h) => { const { q, t } = h, b = t * 2.3, i = Math.floor(b), u = b - i, k = sm(u / 0.62), up = i % 2 ? k : 1 - k, bob = Math.abs(Math.sin(b * Math.PI)); still(q); q.body.position.x = 0.07 * (2 * up - 1); q.body.position.y = -0.05 * (1 - bob); q.body.rotation.set(0, (h.p.turn ?? 0) + 0.2 * (2 * up - 1), 0);
      legs(q, [-0.22 * (1 - bob), -0.12, 0.45 * (1 - bob) + 0.25 * up], [-0.22 * (1 - bob), 0.12, 0.45 * (1 - bob) + 0.25 * (1 - up)]); q.torso.rotation.set(0.04, -0.15 * (2 * up - 1), -0.12 * (2 * up - 1)); q.head.rotation.z += 0.1 * (2 * up - 1); if (h.p.prop) return;
      const m = lerpSpot(S([-0.3, 0.12, 0.42], [0.8, -0.8, 0.3], "point"), S([0.8, 1.06, 0.18], [0.8, -0.8, -0.2], "point"), up); put(q.RA, 1, m, 1, [0.1 * bell(u, 0, 0.62), 0, 0.14 * bell(u, 0, 0.62)]); grip(q.RA, "point"); put(q.LA, -1, HIP, 1); grip(q.LA, "fist"); } },
    // «RAISE THE ROOF»: las dos palmas empujan el techo a cada golpe
    { whole: (h) => { const { q, t } = h, b = t * 2.5, bob = Math.abs(Math.sin(b * Math.PI)), s = Math.sin(b * Math.PI * 0.5); still(q); q.body.position.x = 0.06 * s; q.body.position.y = -0.07 * (1 - bob); q.body.rotation.set(0, (h.p.turn ?? 0) + 0.25 * s, 0); legs(q, [-0.32 * (1 - bob), -0.14, 0.64 * (1 - bob)], [-0.32 * (1 - bob), 0.14, 0.64 * (1 - bob)]); q.torso.rotation.set(0.05 * (1 - bob), 0, 0.08 * s); q.head.rotation.x += 0.1 * (1 - bob) - 0.05; q.head.rotation.z += 0.07 * s; if (h.p.prop) return;
      for (const d of [-1, 1]) { put(arm(h, d), d, S([0.66, 0.86 + 0.24 * bob, 0.16], [1, -0.8, -0.1], "flat"), 1); palmTo(q, arm(h, d), "flat", V(0, 1, 0.2)); } } },
    // TWIST: las caderas a un lado y los hombros al otro, bajando y subiendo
    { whole: (h) => { const { q, t } = h, a = t * 8.4, s = Math.sin(a), low = 0.5 - 0.5 * Math.cos(t * 1.7), d = 0.05 + 0.1 * low; still(q); q.body.position.x = 0; q.body.position.y = 0; q.body.rotation.set(0, (h.p.turn ?? 0) + 0.5 * s, 0); const an = Math.acos(1 - d / 0.7); legs(q, [-an, -0.1, 2 * an], [-an, 0.1, 2 * an]); q.body.position.y = -d; q.torso.rotation.set(0.1 + 0.08 * low, -0.95 * s, 0); q.head.rotation.y += 0.42 * s; if (h.p.prop) return;
      for (const e of [-1, 1]) { put(arm(h, e), e, S([0.42 + 0.06 * s * e, 0.36 + 0.1 * s * e, 0.3 - 0.1 * s * e], [1, -0.4, -0.5], "fist"), 1); grip(arm(h, e), "fist"); } } },
    // GRABADOS DE PERSONAS (29-12-2026, Reels.ts): en cuclillas y a patadas, moviendo la olla, el baile del pollo y el charlestón
    { solo: true, whole: (h) => { reel("rusa", h); } },
    { solo: true, whole: (h) => { reel("repollo", h); for (const A of [h.q.LA, h.q.RA]) grip(A, "fist"); } },
    { solo: true, whole: (h) => { reel("pollo", h); } },
    { solo: true, whole: (h) => { reel("charleston", h); } },
  ],
  look: [
    // SE FROTA LOS OJOS y vuelve a mirar, inclinado hacia delante y con los ojos como platos: no se lo cree (eran unos prismáticos con las manos y parecía justo esto, a medias)
    { body: (h) => { const { q } = h, k = Math.min(1, h.e), c = h.bt % RUB_S, r = rubbing(h.bt), w = Math.sin(h.bt * RUB_W), pop = bell(c, RUB_END, RUB_END + 0.3) * (h.bt > RUB_END ? 1 : 0); q.torso.rotation.x = mix(0.23, 0.09, r) * k - 0.2 * pop; q.torso.rotation.z = 0.02 * w * r * k; q.head.rotation.z += 0.045 * w * r; q.head.rotation.x += mix(-0.17, 0.07, r) * k; q.head.rotation.y += 0.08 * Math.sin(h.bt * 1.3) * (1 - r); return { dy: (mix(0.09, 0.04, r) - 0.1 * pop) * k, bend: 0.26 * k, side: 1 }; },
      hands: (h) => { const k = Math.min(1, h.e), r = rubbing(h.bt), a = h.bt * RUB_W; for (const s of [-1, 1]) { const A = arm(h, s), eye = at(h.q, s * (0.145 + 0.02 * Math.cos(a)), 0.305 + 0.03 * Math.sin(a), 0.41); handTo(A, V(s * 0.43, 0.16, 0.24).lerp(eye, r), s, k, V(0.8, mix(-0.2, -0.8, r), mix(-0.6, 0.05, r))); grip(A, r > 0.5 ? "fist" : "open"); } },
      eyes: (bt) => { const c = bt % RUB_S; return bt < 0.12 ? null : rubbing(bt) > 0.6 ? { shut: 1 } : { wide: 0.35 + 0.65 * (1 - sm((c - RUB_END - 0.35) / 0.5)) }; } },
    // A SALTITOS para ver por encima de los demás
    { body: (h) => { const { q } = h, c = h.bt % 0.6, on = Math.floor(h.bt / 0.6) % 5 < 3 ? 1 : 0, u = bell(c, 0.1, 0.5) * on; still(q); q.body.position.y = 0.19 * u; q.L.knee.rotation.x = q.R.knee.rotation.x = 0.5 * u; q.torso.rotation.x = -0.03; q.head.rotation.x -= 0.07 * u; q.torso.rotation.y += 0.2 * Math.sin(h.bt * 1.7); return { dy: 0.075 * on * (1 - sm(c / 0.1) + sm((c - 0.5) / 0.1)) }; },
      hands: (h) => { HANDS_LOOK(h); put(h.q.LA, -1, HIP, Math.min(1, h.e)); grip(h.q.LA, "fist"); } },
    // SE ASOMA: se inclina a un lado con una pierna fuera, como por una esquina
    { body: (h) => { const { q } = h, s = toward(h), k = Math.min(1, h.e), w = 0.05 * Math.sin(h.bt * 2.6); if (alone(h)) q.body.rotation.y += s * 0.16 * k; q.torso.rotation.z = -s * (0.27 + w) * k; q.head.rotation.z += s * (0.13 + 0.6 * w) * k; q.head.rotation.y += s * 0.16 * k; q.torso.rotation.x = 0.06 * k; return { dx: s * 0.1 * k, dy: 0.05 * k, bend: 0.55 * k, side: s }; },
      hands: (h) => { const s = toward(h), k = Math.min(1, h.e); if (s > 0) HANDS_LOOK(h); else { handTo(h.q.LA, at(h.q, -0.29, 0.435, 0.29), -1, k, V(1, -0.1, 0.02)); palmTo(h.q, h.q.LA, "flat", V(1, -0.15, 0.1), 1, 1.25 * k); } put(arm(h, -s), -s, S([0.62, 0.36 + 0.05 * Math.sin(h.bt * 2.6), 0.02], [0.8, -0.5, -0.5], "open"), k); grip(arm(h, -s), "open"); } },
  ],
  scream: [
    // AL CIELO: puños abajo, pecho fuera, la cabeza atrás y todo el cuerpo temblando
    { not: ["angry"], body: (h) => { const { q } = h, k = Math.min(1, h.e), up = 0.5 + 0.5 * Math.sin(h.bt * 2.4); q.torso.rotation.x = (-0.15 - 0.05 * up) * k; q.torso.rotation.z = tremble(h.t, 0.014, 51); q.head.rotation.x -= (0.13 + 0.05 * up) * k; return { dy: 0.03 * k * (1 - up) }; },
      hands: (h) => { const k = Math.min(1, h.e), r = tremble(h.t, 0.012, 49); for (const s of [-1, 1]) { put(arm(h, s), s, S([0.5 + r, 0.1, -0.06], [0.8, 0.1, -1], "fist"), k); grip(arm(h, s), "fist"); } }, eyes: (bt) => (bt > 0.2 && bt % 3.4 < 2.7 ? { shut: 1 } : null) },
    // SE TIRA DE LA GORRA, botando y girándose a un lado y a otro
    { body: (h) => { const { q } = h, k = Math.min(1, h.e), a = h.bt * 8.2; q.torso.rotation.y += 0.26 * Math.sin(a / 2) * k; q.torso.rotation.z = 0.06 * Math.sin(a) * k; q.head.rotation.z += 0.08 * Math.sin(a + 0.6) * k; return { dy: (0.035 + 0.055 * Math.abs(Math.sin(a))) * k }; },
      hands: (h) => { const k = Math.min(1, h.e), r = 0.018 * Math.sin(h.t * 31); for (const s of [-1, 1]) { handTo(arm(h, s), at(h.q, s * 0.35, 0.47 + r * s, 0.12), s, k, V(1, 0.15, -0.1)); grip(arm(h, s), "claw"); } }, eyes: () => ({ wide: 0.5 }) },
    // PATALETA: patea el suelo y da puñetazos al aire
    { body: (h) => { const { q } = h, k = Math.min(1, h.e), a = h.bt * STOMP_W, l = Math.max(0, Math.sin(a)), b = Math.max(0, -Math.sin(a)); still(q); legs(q, [-0.75 * l * k, -0.06, 1.15 * l * k], [-0.75 * b * k, 0.06, 1.15 * b * k]); q.torso.rotation.set(0.12 * k, 0.1 * Math.sin(a) * k, 0.06 * Math.sin(a) * k); q.head.rotation.y += 0.2 * Math.sin(h.bt * 7.3) * k; q.head.rotation.x -= 0.07 * k; return { dx: 0.03 * Math.sin(a) * k }; },
      hands: (h) => { const k = Math.min(1, h.e), a = h.bt * STOMP_W; for (const s of [-1, 1]) { const u = Math.max(0, s * Math.sin(a)); put(arm(h, s), s, S([0.44, 0.26 + 0.34 * u, 0.36 - 0.06 * u], [0.9, -0.6, -0.4], "fist"), k); grip(arm(h, s), "fist"); } }, eyes: (bt) => (during(bt, 2.4, 0.2, 1.6) ? { shut: 1 } : null) },
  ],
  shiver: [
    // A SALTITOS de un pie a otro, con las manos debajo de los brazos
    { body: (h) => { const { q } = h, k = Math.min(1, h.e), a = h.bt * 9.4, l = Math.max(0, Math.sin(a)), b = Math.max(0, -Math.sin(a)); still(q); legs(q, [-0.4 * l * k, -0.02, 0.8 * l * k], [-0.4 * b * k, 0.02, 0.8 * b * k]); q.torso.rotation.set(0.1 * k, 0.09 * Math.sin(a) * k, tremble(h.t, 0.012, 53)); q.head.rotation.z += 0.025 * Math.sin(h.t * 41); return { dx: 0.055 * Math.sin(a) * k }; },
      hands: (h) => { crossArms(h.q.LA, h.q.RA, Math.min(1, h.e), 0.27); } },
    // SE SOPLA LAS MANOS y se las frota
    { body: (h) => { const { q } = h, k = Math.min(1, h.e), c = h.bt % 2.5, f = sm((c - 1.2) / 0.2) * (1 - sm((c - 2.3) / 0.2)); q.torso.rotation.x = 0.12 * k; q.torso.rotation.z = tremble(h.t, 0.009, 49); q.head.rotation.x += 0.07 * k * (1 - f); return { dy: (0.045 + 0.01 * Math.sin(h.t * 27)) * k, bend: 0.2 * k, side: Math.sin(h.bt * 1.4) > 0 ? 1 : -1 }; },
      hands: (h) => { const k = Math.min(1, h.e), c = h.bt % 2.5, f = sm((c - 1.2) / 0.2) * (1 - sm((c - 2.3) / 0.2)), z = 0.055 * Math.sin(h.bt * 21) * f; for (const s of [-1, 1]) { const m = at(h.q, s * 0.085, 0.085, 0.47).lerp(V(s * 0.04, 0.44 + 0.3 * s * z, 0.38 + s * z), f); handTo(arm(h, s), m, s, k, V(0.8, -1, 0.1)); palmTo(h.q, arm(h, s), "flat", V(-s, 0, mix(-0.5, 0.1, f))); } } },
  ],
  cross_arms: [
    // MIRA LA HORA: descruza los brazos, se da golpecitos en la muñeca y los vuelve a cruzar
    { body: (h) => { const { q } = h, k = Math.min(1, h.e), c = h.bt % 3.3, w = sm((c - 0.85) / 0.22) * (1 - sm((c - 2.35) / 0.25)); q.torso.rotation.x += (-0.05 + 0.1 * w) * k; q.head.rotation.x += 0.15 * w * k; q.head.rotation.z -= 0.05 * w * k; return { dx: -0.06 * k, bend: 0.32 * k, side: 1 }; },
      hands: (h) => { const k = Math.min(1, h.e), c = h.bt % 3.3, w = sm((c - 0.85) / 0.22) * (1 - sm((c - 2.35) / 0.25)), tp = c > 1.15 && c < 2.2 ? Math.max(0, Math.sin((c - 1.15) * 18)) : 0; crossArms(h.q.LA, h.q.RA, k); if (w > 0) { put(h.q.LA, -1, S([-0.02, 0.36, 0.42], [1, -0.45, 0], "fist"), w * k); put(h.q.RA, 1, S([0.0, 0.52 - 0.06 * tp, 0.46], [0.8, -0.9, 0], "one"), w * k); if (w > 0.5) { grip(h.q.LA, "fist"); grip(h.q.RA, "one"); } } } },
    // «¡HUM!»: se gira con la barbilla alta… y mira de reojo
    { solo: true, body: (h) => { const { q } = h, s = toward(h), k = inK(h, 0.3), g = bell(h.bt % 3.1, 1.4, 2.4); q.body.rotation.y -= s * 0.42 * k; q.head.rotation.y -= s * (0.18 - 0.62 * g) * k; q.head.rotation.x -= 0.11 * k * (1 - 0.6 * g); q.torso.rotation.x = -0.06 * k; return { dx: s * 0.05 * k, dy: 0.04 * bell(h.bt, 0, 0.3), bend: 0.28 * k, side: -s }; },
      hands: (h) => { crossArms(h.q.LA, h.q.RA, Math.min(1, h.e)); } },
  ],
  cover: [
    // ENTRE LOS DEDOS: se tapa los ojos, abre las manos, mira y las vuelve a cerrar
    { body: (h) => { const { q } = h, k = Math.min(1, h.e), c = h.bt % 2.3, o = sm((c - 0.7) / 0.14) * (1 - sm((c - 1.65) / 0.14)); q.torso.rotation.x = 0.07 * k; q.torso.rotation.z = tremble(h.t, 0.008, 43); q.head.rotation.x += 0.05 * k * (1 - o); q.head.rotation.y += 0.1 * Math.sin(h.bt * 1.7) * k; return { dy: 0.045 * k, bend: 0.24 * k, side: 1 }; },
      hands: (h) => { const k = Math.min(1, h.e), c = h.bt % 2.3, o = sm((c - 0.7) / 0.14) * (1 - sm((c - 1.65) / 0.14)); for (const s of [-1, 1]) { handTo(arm(h, s), at(h.q, s * mix(0.12, 0.25, o), mix(0.29, 0.21, o), mix(0.4, 0.26, o)), s, k, V(0.6, -1, 0.15)); palmTo(h.q, arm(h, s), "open", V(-0.5 * s * o, 0, -1)); } }, eyes: (bt) => (during(bt, 2.3, 0.72, 1.68) ? { wide: 0.5 } : bt > 0.14 ? { shut: 1 } : null) },
    // AGACHADO, con los brazos por encima de la cabeza; de vez en cuando mira hacia arriba
    { body: (h) => { const { q } = h, k = Math.min(1, h.e), u = bell(h.bt % 2.9, 1.3, 2.2); q.torso.rotation.x = (0.26 - 0.13 * u) * k; q.torso.rotation.z = tremble(h.t, 0.012, 45); q.head.rotation.x -= (0.06 + 0.13 * u) * k; return { dy: (0.17 - 0.05 * u) * k }; },
      hands: (h) => { const k = Math.min(1, h.e), r = tremble(h.t, 0.01, 41); for (const s of [-1, 1]) { handTo(arm(h, s), at(h.q, s * 0.2, 0.72 + r * s, s > 0 ? 0.16 : 0.08), s, k, V(1, 0.05, 0.4), 1, 1.5); grip(arm(h, s), "flat"); } }, eyes: (bt) => (bt > 0.14 && !during(bt, 2.9, 1.42, 2.12) ? { shut: 1 } : null) },
  ],
  clap: [
    // DESPACIO, con retintín: una mano quieta y la otra cae encima
    { only: ["smug", "bored", "angry", "neutral", "disgust", "evil", "confused", "stoned"], body: (h) => { const { q } = h, k = Math.min(1, h.e), j = slowClap(h.bt); q.torso.rotation.x = 0.03 * k; q.head.rotation.x += 0.07 * j * k; q.head.rotation.z += 0.07 * k; if (alone(h)) q.body.rotation.y += 0.22 * k; return { dx: -0.06 * k, dy: 0.015 * j, bend: 0.32 * k, side: 1 }; },
      hands: (h) => { const k = Math.min(1, h.e), j = slowClap(h.bt); handTo(h.q.LA, V(-0.02, 0.34 - 0.02 * j, 0.42), -1, k, V(0.9, -0.8, 0)); handTo(h.q.RA, V(mix(0.17, 0.06, j), mix(0.62, 0.43, j), mix(0.47, 0.42, j)), 1, k, V(0.9, -0.7, -0.1)); palmTo(h.q, h.q.LA, "flat", V(0, 1, 0.1)); palmTo(h.q, h.q.RA, "flat", V(0, -1, 0.1)); } },
    // ENTUSIASMADO: botando y aplaudiendo hacia un lado y hacia el otro
    { only: ["happy", "love", "shock"], body: (h) => { const { q } = h, k = Math.min(1, h.e), s = Math.sin(h.bt * 2.1), b = Math.abs(Math.sin(h.bt * CLAP_RATE / 2)); if (alone(h)) q.body.rotation.y += 0.3 * s * k; q.torso.rotation.z = -0.06 * s * k; q.head.rotation.z += 0.07 * s * k; q.body.position.y = 0.05 * b * k; return { dy: 0.05 * (1 - b) * k }; },
      hands: (h) => { const k = Math.min(1, h.e), s = Math.sin(h.bt * 2.1), d = 0.085 + 0.24 * Math.abs(Math.cos(h.bt * CLAP_RATE)); handTo(h.q.LA, V(0.2 * s - d, 0.6, 0.42), -1, k, V(0.7, -1, 0)); handTo(h.q.RA, V(0.2 * s + d, 0.6, 0.42), 1, k, V(0.7, -1, 0)); palmTo(h.q, h.q.LA, "flat", V(1, 0, 0.12)); palmTo(h.q, h.q.RA, "flat", V(-1, 0, 0.12)); } },
  ],
  thumbs_up: [
    // LOS DOS PULGARES, uno detrás de otro
    { body: (h) => { const { q } = h, k = Math.min(1, h.e), s = Math.sin(h.bt * 4.8); q.torso.rotation.y += -0.1 * s * k; q.head.rotation.z += 0.08 * s * k; return { dx: 0.045 * s * k, dy: 0.02 * Math.abs(s) * k, bend: 0.24 * k, side: s > 0 ? 1 : -1 }; },
      hands: (h) => { const k = Math.min(1, h.e); for (const s of [-1, 1]) { const u = Math.max(0, s * Math.sin(h.bt * 4.8)); handTo(arm(h, s), V(s * (0.4 + 0.02 * u), 0.46 + 0.07 * u, 0.4 + 0.12 * u), s, k, V(0.9, -0.9, -0.2)); if (h.bt > 0.05) palmTo(h.q, arm(h, s), "thumb", V(-s, 0.05, 0.1), 1.18 + 0.14 * u); } } },
    // «¡EH, TÚ!»: dos pistolas con los dedos, que disparan por turnos
    { body: (h) => { const { q } = h, k = Math.min(1, h.e), a = shot(h.bt, 1), b = shot(h.bt, -1); q.torso.rotation.y += (0.09 * a - 0.09 * b) * k; q.torso.rotation.x = -0.05 * k - 0.03 * (a + b); q.head.rotation.z += 0.09 * k; if (alone(h)) q.body.rotation.y -= 0.2 * k; return { dx: (-0.05 + 0.02 * (a - b)) * k, dy: 0.02 * (a + b), bend: 0.36 * k, side: 1 }; },
      hands: (h) => { const k = Math.min(1, h.e); for (const s of [-1, 1]) { const u = shot(h.bt, s); put(arm(h, s), s, S([0.36, 0.42 + 0.16 * u, 0.48 - 0.1 * u], [0.9, -0.7, -0.4], "point"), k); palmTo(h.q, arm(h, s), "point", V(-s, 0, 0.05)); } }, eyes: (bt) => (during(Math.max(0, bt - 0.3), 2 * SHOT_S, 0, 0.3) && bt > 0.3 ? { shut: 2, only: 1 } : null) },
  ],
  laugh: [
    // SE RÍE DE ALGO: lo señala con el brazo estirado y se agarra la barriga
    { body: (h) => { const { q } = h, s = toward(h), k = Math.min(1, h.e), ha = Math.abs(Math.sin(h.bt * 10)); if (alone(h)) q.body.rotation.y += s * 0.36 * k; q.torso.rotation.x = -0.16 + 0.05 * ha; q.torso.rotation.z = -s * 0.05; q.head.rotation.x = -0.06 - 0.05 * ha; return { dx: -s * 0.05, dy: 0.02 * ha + 0.02, bend: 0.25, side: -s }; },
      hands: (h) => { const s = toward(h), k = Math.min(1, h.e), ha = 0.03 * Math.sin(h.bt * 20); put(arm(h, s), s, S([0.78, 0.62 + ha, 0.34], [0.6, -1, -0.1], "point"), k); grip(arm(h, s), "point"); put(arm(h, -s), -s, S([-0.02, 0.2, 0.3], [1, -0.3, 0], "flat"), k); grip(arm(h, -s), "flat"); } },
    // SE SECA UNA LÁGRIMA de la risa, sin poder parar
    { body: (h) => { const { q } = h, ha = Math.abs(Math.sin(h.bt * 8)) * (0.5 + 0.5 * Math.sin(h.bt * 1.9)); q.torso.rotation.x = 0.1 + 0.08 * ha; q.head.rotation.x = -0.1 - 0.06 * ha; q.head.rotation.z += 0.07; return { dy: 0.04 + 0.03 * ha, bend: 0.2, side: 1 }; },
      hands: (h) => { const k = Math.min(1, h.e), w = 0.03 * Math.sin(h.bt * 6); handTo(h.q.RA, at(h.q, 0.24 + w, 0.24, 0.42), 1, k, V(0.6, -1, 0.1)); grip(h.q.RA, "one"); put(h.q.LA, -1, S([-0.04, 0.2, 0.3], [1, -0.2, 0.1], "flat"), k); grip(h.q.LA, "flat"); } },
    // SE DOBLA DE LA RISA: grabada de una persona a la que le da un ataque de verdad (Reels.ts)
    { solo: true, not: ["evil"], whole: (h) => { reel("risa", h); } },
  ],
};
/** EN EL MISMO PLANO, OTRA MANERA DE HACERLO (27-12-2026, Luis: «sigue mejorando animaciones»). El susto, la mano en la cara o los brazos cruzados eran una foto de dos segundos: ahora, en la palabra fuerte pasa a otra
 *  versión del mismo gesto (del pecho a la cabeza, de taparse los ojos a pellizcarse la nariz). El orden de cada uno; 0 es la de siempre. Los que señalan o saludan a alguien no cambian: ahí el gesto dice algo. */
export const CYCLE: Record<string, number[]> = { recoil: [0, 3, 4, 1], facepalm: [0, 1, 2], think: [0, 1], cross_arms: [0, 2, 1], cover: [0, 1, 2], plead: [0, 2], thumbs_up: [0, 1],
  /* los que se mueven (Keys.SWAPS) */ cheer: [0, 1, 2, 3], shrug: [0, 1, 2], flex: [0, 2, 1], wave: [0, 1, 2], scream: [0, 1, 2], laugh: [0, 1, 2], shiver: [0, 1, 2] };
/** Qué versión del gesto toca en este plano (null = la de siempre). */
function versionOf(p: H["p"] & Extra, ps: string, now: string, t: number): Variant | null {
  const L = VARIANTS[ps], first = firstOf(p, ps, now, t), C = p.kv ? CYCLE[ps] : undefined; if (!C || !L || p.prop || tied(p) || first?.whole) return first; /* de rodillas no se levanta y se arrodilla en cada palabra */ const m0 = (p as { mood0?: string }).mood0 ?? p.mood, md = m0 && m0 !== "neutral" ? m0 : now, i0 = C.indexOf(first ? L.indexOf(first) + 1 : 0);
  for (let j = 0; j < C.length; j++) { const v = C[(((i0 + p.kv! + j) % C.length) + C.length) % C.length], q = v ? L[v - 1] : null; if (q && (q.solo && p.pair !== undefined || q.only && !q.only.includes(md) || q.not?.includes(md))) continue; if (q === first && j < C.length - 1) continue; return q; }
  return first;
}
/** Con cuál empieza el plano. */
function firstOf(p: H["p"] & Extra, ps: string, now: string, t: number): Variant | null {
  const L = VARIANTS[ps]; if (!L || !has("cel_look") || p.prop || tied(p)) return null; const n = L.length + 1, m0 = (p as { mood0?: string }).mood0 ?? p.mood, md = m0 && m0 !== "neutral" ? m0 : now;   // el ánimo del plano, no el de cada palabra: la versión no cambia a mitad
  const start = p.nth !== undefined ? (p.vs ?? 0) + p.nth : Math.floor(hash(seedOf(p.fx, t - p.bt) % 983, 17) * n);
  for (let i = 0; i < n; i++) { const v = (start + i) % n; if (v === 0) return null; const q = L[v - 1]; if (q.solo && p.pair !== undefined || q.only && !q.only.includes(md) || q.not?.includes(md)) continue; return q; }
  return null;
}
export const variantOf = (h: H, ps: string): Variant | null => (busy(h) ? null : ps === "dance" && h.p.dance && has("clean_frame") && DANCES[h.p.dance] !== undefined ? VARIANTS.dance[DANCES[h.p.dance] - 1] ?? null : versionOf(extra(h), ps, h.mood, h.t));

// ------------------------------------------------------------------ los ojos de cada gesto (ClayEyes.ts los dibuja)
const GLAD = new Set(["happy", "love", "neutral"]), BLUE = new Set(["sad", "cry", "scared"]), during = (bt: number, per: number, a: number, b: number) => { const c = bt % per; return c >= a && c < b; };
/** `bt` = segundos de gesto; `md` = ánimo del momento. Nunca en los dos primeros fotogramas (portada y corte). */
export const POSE_EYES: Record<string, (bt: number, p: H["p"], md: string) => EyeAct | null> = {
  fall: (bt, p) => (has("clean_frame") ? spillEyes({ ...p, bt }) : null),   // como platos en el aire, apretados en el golpe y en espiral después (Spills.ts)
  laugh: (bt, _p, md) => (md !== "evil" && bt > 0.18 && bt % 3.0 < 2.35 ? { shut: 2 } : null),
  cheer: (bt, _p, md) => (GLAD.has(md) && during(bt, 3.2, 0.45, 1.4) ? { shut: 2 } : null),
  dance: (bt, _p, md) => (md !== "angry" && during(bt, 3.6, 1.1, 2.4) ? { shut: GLAD.has(md) ? 2 : 3 } : null),
  hug: (bt, _p, md) => (bt > 0.45 && bt % 3.9 < 3.2 ? { shut: BLUE.has(md) ? 3 : 2 } : null),
  kiss: (bt, p) => ((p.pair !== undefined ? bt > 0.3 && bt < 1.6 : during(bt, 1.9, 0.18, 0.64)) ? { shut: 3 } : null),
  stretch: (bt) => (during(bt, 3.6, 0.35, 2.3) ? { shut: 3 } : null),
  facepalm: (bt) => { const c = Math.max(0, bt - 0.7) % 2.9; return bt > 0.16 && (c < 0.8 || c > 2.5) ? { shut: 3 } : null; },   // cerrados mientras la mano los tapa; al bajarla, mira al público
  pull: (bt) => (tug(bt) > 0.45 ? { shut: 1 } : null),
  sore: (bt) => { const { x } = sorePain(bt); return x > 0 && x < 0.85 ? { shut: 1 } : null; },   // el pinchazo: los aprieta
  drink: (bt) => (during(bt, 2.4, 0.5, 1.15) ? { shut: 3 } : null),
  cover: (bt) => (bt > 0.14 && bt % 3.3 < 2.5 ? { shut: 1 } : null),
  sit: (bt, p, md) => { const c = nodClock(bt, Math.round((p.fx ?? 0.5) * 97)); return md === "bored" && !p.prop ? (c > 0.95 && c < NOD_AT + 0.08 ? { shut: 3 } : c > NOD_AT + 0.12 && c < NOD_AT + 0.7 ? { wide: 0.8 } : null) : null; },   // se va durmiendo y se despierta de golpe
  lie: (bt, p, md) => { const w = LIE.across ? lieWay(p.pose, md, LIE.asleep) : ""; return w === "fit" ? (bt > 0.3 && bt % 2.6 < 2.0 ? { shut: 1 } : null) : w === "curl" ? (bt > 0.5 && bt % 3.4 < 2.6 ? { shut: 3 } : null) : w === "ko" ? (bt > 0.3 ? { shut: 1 } : null) : null; },
  thumbs_up: (bt, _p, md) => (md !== "angry" && md !== "sad" && during(bt, 3.0, 0.55, 0.88) ? { shut: 2, only: 1 } : null),
};
/** Los otros nombres de cada pose (`shock` = recoil…) están en Toon3D, que los pone aquí al cargar. */
let ALIAS = (s: string) => s; export const setPoseAlias = (f: typeof ALIAS) => { ALIAS = f; };
const MANY = new Set(["walk", "run"]);
/** LOS OJOS, A MANO (2-1-2027: el padre entra en el salón con los ojos cerrados de gusto, los abre y se encuentra al de la caja): `eyes` en un paso de la actuación manda sobre lo que hacen con ese gesto. */
export const EYES_BY_HAND: Record<string, EyeAct> = { smile: { shut: 2 }, shut: { shut: 3 }, tight: { shut: 1 }, wink: { shut: 2, only: 1 }, wide: { wide: 0.7 } };
setEyeAct((c, t) => {
  const p = c as unknown as H["p"] & Extra, ps = ALIAS(p.pose), bt = Math.max(0, p.bt); if (p.eyes && EYES_BY_HAND[p.eyes]) return EYES_BY_HAND[p.eyes]; if (MANY.has(ps) || p.bt < 0.08) return null;
  const v = versionOf(p, ps, p.mood ?? "neutral", t); return v?.eyes ? v.eyes(bt) : POSE_EYES[ps]?.(bt, p, p.mood ?? "neutral") ?? null;
});
