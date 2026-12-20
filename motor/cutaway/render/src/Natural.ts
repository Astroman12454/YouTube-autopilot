/** Actuación natural (Luis, 20-12-2026: «los personajes no deberían repetir varias veces el mismo gesto; deberían tener una manera de
 *  actuar natural»). Antes, al hablar, las palmas se abrían cada 2,3 s exactos, la cabeza asentía con un vaivén fijo y encogerse de
 *  hombros, saludar o celebrar eran bucles idénticos. Aquí todo sale de una secuencia de golpes que depende del personaje y del beat:
 *  - Al hablar: gestos a intervalos irregulares (0,9–3,2 s), cada uno distinto del anterior (palmas, mano que marca, mano al pecho,
 *    explicar con las dos, señalar con la palma, o quedarse quieto), con fuerza y duración variables, entrada rápida y salida lenta.
 *  - La cabeza asiente en esos golpes, no en bucle, y a veces se ladea.
 *  - Los bucles (hombros, saludo, puños, pánico, baile) cambian de ritmo y fuerza en cada repetición (`warp`, `swell`).
 *  Todo es función pura del tiempo (Remotion pinta fotogramas sueltos y desordenados): nada guarda estado entre fotogramas. */
export type Arms = [number, number, number, number, number, number];   // [sube izq, dobla izq, sube der, dobla der, inclina, extra]

const fract = (x: number) => x - Math.floor(x);
export const hash = (a: number, b = 0) => fract(Math.sin(a * 127.1 + b * 311.7 + 74.7) * 43758.5453);
/** Ruido suave de una dimensión (valor interpolado): sustituye a los senos, que se notan periódicos. Sale entre −1 y 1. */
export function noise(x: number, seed = 0) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return (hash(i, seed) * (1 - u) + hash(i + 1, seed) * u) * 2 - 1;
}
/** Semilla del personaje en este beat: su sitio en pantalla y el momento en que empieza el beat. */
export const seedOf = (fx: number | undefined, beatStart: number) => Math.round((fx ?? 0.5) * 97) * 31 + Math.round(beatStart * 10);

// Vocabulario de gestos al hablar (cuánto se suma a cada articulación en el punto álgido). El 5 es «no hacer nada»: las pausas cuentan.
const GESTURES: Arms[] = [
  [26, 34, 30, 40, 5, 0],     // 0 palmas abiertas con las dos manos (el de antes)
  [0, 0, 42, 58, -3, 0],      // 1 mano derecha que marca hacia abajo
  [30, 46, 0, 0, 4, 0],       // 2 mano izquierda abierta hacia el lado
  [8, 0, 34, 96, 0, 0],       // 3 mano al pecho («¿yo?»)
  [22, 52, 22, 52, -2, 0],    // 4 las dos delante explicando
  [0, 0, 0, 0, 0, 0],         // 5 quieto
  [10, 4, 52, 18, 6, 0],      // 6 palma hacia arriba, señalando a un lado
];
export type Hit = { at: number; dur: number; amp: number; kind: number };
/** Golpes del beat hasta `bt`: el último que ha empezado y el anterior (para no repetir gesto). */
export function hits(bt: number, seed: number): Hit[] {
  const out: Hit[] = []; let at = 0.15 + hash(seed, 1) * 0.5, prev = -1;
  for (let i = 0; i < 64 && at <= bt; i++) {
    let kind = Math.floor(hash(seed, i * 3 + 2) * GESTURES.length);
    if (kind === prev) kind = (kind + 1 + Math.floor(hash(seed, i * 3 + 7) * (GESTURES.length - 1))) % GESTURES.length;   // nunca dos iguales seguidos
    const dur = 0.45 + hash(seed, i * 3 + 3) * 0.5, amp = 0.55 + hash(seed, i * 3 + 4) * 0.45;
    out.push({ at, dur, amp, kind }); prev = kind;
    at += dur + 0.45 + hash(seed, i * 3 + 5) * 1.75;   // pausa irregular hasta el siguiente
  }
  return out.slice(-2);
}
/** Curva de un golpe: entra rápido (con un pelo de anticipación), se sostiene y sale despacio. */
export function envelope(u: number) {
  if (u <= 0 || u >= 1) return 0;
  if (u < 0.08) return -0.15 * Math.sin((u / 0.08) * Math.PI);   // anticipación
  if (u < 0.3) { const a = (u - 0.08) / 0.22; return 1 - (1 - a) * (1 - a) * (1 - a) + 0.08 * Math.sin(a * Math.PI); }   // ataque con rebote
  if (u < 0.6) return 1;
  const a = (u - 0.6) / 0.4; return 1 - a * a * (3 - 2 * a);
}
/** Lo que el gesto al hablar suma a los brazos en el tiempo `bt` del beat. `talk` = cuánto habla ahora (0–1). */
export function talkGesture(bt: number, seed: number, talk: number, cues?: [number, string][]): Arms {
  const r: Arms = [0, 0, 0, 0, 0, 0]; if (talk <= 0.02) return r;
  for (const h of hits(bt, seed)) {
    if (nearCue(h.at, cues)) continue;
    const e = envelope((bt - h.at) / h.dur) * h.amp * Math.min(1, talk * 2.5 + 0.25), g = GESTURES[h.kind];
    for (let i = 0; i < 6; i++) r[i] += g[i] * e;
  }
  return r;
}
/** Asentir: en cada golpe la cabeza baja y sube (con algo de ruido al hablar), en vez de un vaivén fijo. Devuelve radianes. */
export function headNod(bt: number, seed: number, talk: number) {
  if (talk <= 0.02) return 0.01 * noise(bt * 0.8, seed);
  let n = 0;
  for (const h of hits(bt, seed + 5)) { const u = (bt - h.at) / (h.dur * 0.7); if (u > 0 && u < 1) n += Math.sin(u * Math.PI) * 0.09 * h.amp; }
  return n + 0.025 * talk * noise(bt * 3.1, seed + 9);
}
/** Ladeo de cabeza lento y raro (los personajes no tienen la cabeza clavada). Radianes. */
export const headTilt = (bt: number, seed: number) => 0.06 * noise(bt * 0.35, seed + 13) * Math.max(0, noise(bt * 0.2, seed + 17) + 0.2);
/** Tiempo «deformado» para los gestos en bucle: cada repetición va a un ritmo algo distinto (±18 %). */
export const warp = (t: number, seed: number) => t + 0.55 * noise(t * 0.45, seed + 21);
/** Fuerza que cambia de una repetición a otra (0,7–1,15). */
export const swell = (t: number, seed: number) => 0.92 + 0.23 * noise(t * 0.6, seed + 29);
/** Deriva del reposo con ruido (sustituye a los senos de frecuencia fija). */
export function idle(t: number, seed: number): Arms {
  return [2.8 * noise(t * 0.55, seed + 1), 4.5 * noise(t * 0.7, seed + 2), 2.8 * noise(t * 0.5, seed + 3), 4.5 * noise(t * 0.75, seed + 4), 0, 0];
}

/** Gestos con significado (gestures.py los marca en la palabra exacta): postura completa a la que van los brazos. */
export const CUE_POSE: Record<string, Arms> = {
  you: [12, 20, 96, 8, -4, 0],       // brazo estirado hacia delante: «tú»
  count: [10, 15, 72, 122, -4, 0],   // antebrazo arriba con la mano a la altura de la cara: contar con los dedos
  big: [118, 18, 118, 18, -8, 0],    // brazos muy abiertos: algo enorme
  small: [32, 104, 32, 104, 6, 0],   // manos juntas delante: algo diminuto
  me: [10, 15, 40, 126, 4, 0],       // mano al pecho
  bad: [142, 136, 142, 136, 12, 0],  // manos a la cabeza: mala noticia
  ask: [62, 112, 62, 112, 9, 0],     // palmas arriba: pregunta
  stop: [10, 15, 88, 58, -4, 0],     // palma delante: «espera»
};
export const CUE_LEAD = 0.14, CUE_DUR = 0.95;
/** Cuánto pesa ahora el gesto con significado (0–1) y hacia qué postura. Entra un poco antes de la palabra, como hace la gente. */
export function cueArms(bt: number, cues?: [number, string][]): { e: number; to: Arms } | null {
  if (!cues?.length) return null;
  let best: { e: number; to: Arms } | null = null;
  for (const [at, kind] of cues) { const to = CUE_POSE[kind]; if (!to) continue; const e = envelope((bt - at + CUE_LEAD) / CUE_DUR); if (e > (best?.e ?? 0)) best = { e, to }; }
  return best;
}
/** ¿Hay un gesto con significado cerca de este instante? Entonces no se pone uno al azar encima. */
export const nearCue = (t: number, cues?: [number, string][]) => !!cues?.some(([at]) => Math.abs(at - t) < 1.1);

/** Cara que acompaña al gesto con significado (solo cara y lenguaje corporal; el `mood` del beat, que mueve al público, no cambia):
 *  sorpresa con algo enorme, susto con una mala noticia, duda en la pregunta, chulería con «me/you» o algo diminuto. Corta (0,85 s),
 *  nunca en el primer 0,4 s del beat (ahí salta el símbolo de la cara del beat) y no pisa caras fuertes (llorar, amor, malvado). */
export const CUE_MOOD: Record<string, string> = { big: "shock", bad: "scared", ask: "confused", stop: "shock", small: "smug", me: "smug", you: "smug" };
const KEEP_MOOD = ["cry", "love", "evil", "sad"];
export function cueMood(bt: number, cues: [number, string][] | undefined, base: string) {
  if (!cues?.length || bt < 0.4 || KEEP_MOOD.includes(base)) return base;
  for (const [at, kind] of cues) if (CUE_MOOD[kind] && bt >= at - 0.1 && bt <= at + 0.75) return CUE_MOOD[kind];
  return base;
}

/** El que escucha asiente en los golpes de la frase del otro (sus gestos con significado), con un pelo de retraso. Radianes. */
export function listenNod(bt: number, listen?: [number, string][]) {
  if (!listen?.length) return 0;
  let n = 0;
  for (const [at] of listen) { const u = (bt - at - 0.12) / 0.45; if (u > 0 && u < 1) n += Math.sin(u * Math.PI) * 0.08; }
  return n;
}
