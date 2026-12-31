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
/** El azar de un gesto: por dónde está y cuándo empezó. `+ 1e-6`: un gesto que empieza en 0,55 s caía justo en el filo del redondeo y salía 5 o 6 según el último decimal de cada fotograma: dos posturas distintas turnándose,
 *  y la mano de la gorra a la nuca y vuelta a la gorra (31-12-2026, 54 sitios puestos a mano). */
export const seedOf = (fx: number | undefined, beatStart: number) => Math.round((fx ?? 0.5) * 97) * 31 + Math.round(beatStart * 10 + 1e-6);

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
/** LOS GOLPES SON LOS DE LA VOZ (26-12-2026, C-80): qué palabras van con fuerza y en qué instante lo mide lips.py en la voz grabada. Manos, cabeza, tronco y cejas salen todos de `hits`, y hasta
 *  hoy caían en momentos al azar. `now` = segundo del vídeo (Episode), `start` = segundo en que empieza el beat (Toon3D); sin medida (vista previa vieja), los de antes. */
export const VOICE = { now: 0, start: 0, list: null as [number, number][] | null, /** quién habla y desde qué segundo del vídeo (Episode), para las miradas (EyeLine.ts) */ turns: null as { at: number; who: string }[] | null };
export const PEAK = 0.3;   // en qué parte del golpe está arriba del todo (`envelope`): ahí cae la vocal fuerte
export const SOFT = 0.66;   // por debajo de esta fuerza solo lo marca la cabeza
function voiced(bt: number, seed: number): Hit[] {
  const L = VOICE.list!, T = VOICE.start + bt, out: Hit[] = []; let i = 0; while (i < L.length && L[i][0] < T - 2.4) i++;
  const raw = (j: number) => Math.floor(hash(seed % 7 + 3, j * 3 + 2) * GESTURES.length);
  for (; i < L.length; i++) { const [a, k] = L[i], gap = i + 1 < L.length ? L[i + 1][0] - a : 1.2, dur = Math.max(0.5, Math.min(1.0, gap + 0.12)), at = a - VOICE.start - PEAK * dur; if (at > bt) break;
    let kind = raw(i); if (kind === raw(i - 1)) kind = (kind + 1 + (i % 3)) % GESTURES.length; out.push({ at, dur, amp: 0.45 + 0.6 * k, kind: k < SOFT ? 5 : kind }); }
  return out.slice(-2);
}
/** Golpes del beat hasta `bt`: el último que ha empezado y el anterior (para no repetir gesto). */
export function hits(bt: number, seed: number): Hit[] {
  if (VOICE.list) return voiced(bt, seed);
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
/** Golpe, pasada y asentado: `x` = segundos desde la vocal fuerte. Antes coge impulso al revés, llega en 3 fotogramas pasándose un cuarto y se asienta con un rebote. */
export function accentCurve(x: number): number {
  if (x < -0.16) return 0; if (x < -0.05) return -0.3 * Math.sin(((x + 0.16) / 0.11) * Math.PI);
  if (x < 0.05) { const u = (x + 0.05) / 0.1; return 1.25 * u * u * (3 - 2 * u); }
  const y = x - 0.05; return 1.25 * Math.exp(-4.6 * y) * Math.cos(7.5 * y);
}
/** El golpe de voz fuerte de ahora (0–1,25), para los gestos que insisten: señalar golpea con el dedo en la palabra, no cada segundo y cuarto. Sin voz medida, `null`. */
export function strongBeat(bt: number, seed: number): number | null {
  if (!VOICE.list) return null; let v = 0; for (const h of hits(bt + 0.12, seed)) if (h.kind !== 5) v = Math.max(v, accentCurve(bt - h.at - PEAK * h.dur) * Math.min(1, h.amp)); return v;
}
/** Un gesto que se repite cada `per` segundos con su golpe en el segundo `key`, PUESTO EN HORA CON LA VOZ: su golpe cae en una palabra fuerte (encogerse de hombros en «I don't KNOW», no cuando toque).
 *  Entre dos palabras fuertes lejanas da las vueltas que quepan, estirándolas un poco: nunca se queda parado. Devuelve el segundo dentro de la vuelta (0–per) y qué vuelta es. Sin voz medida, el bucle de siempre. */
export function onVoice(bt: number, per: number, key: number): [number, number] {
  if (!VOICE.list || bt < 0) return [((bt % per) + per) % per, Math.max(0, Math.floor(bt / per))]; let from = 0, n = 0;   // `from`: cuándo empieza la vuelta que toca
  for (const [a, k] of VOICE.list) { const at = a - VOICE.start - key; if (k < SOFT || at < from) continue; if (!n && from === 0 && at <= 0.35) { if (bt < at) return [0, 0]; from = at; continue; }   // la primera cae enseguida: espera un instante
    if (at < from + 0.8 * per) continue;   // demasiado cerca: no da tiempo a otra vuelta entera
    const gap = at - from, m = Math.max(1, Math.round(gap / per)), one = gap / m; if (bt < at) { const u = (bt - from) / one, i = Math.min(m - 1, Math.floor(u)); return [(u - i) * per, n + i]; }
    from = at; n += m; }
  const u = (bt - from) / per, i = Math.floor(u); return [(u - i) * per, n + i];
}
/** Lo que oye el que escucha: los golpes fuertes del otro le llegan un pelo más tarde y asiente (o ladea la cabeza). Radianes [asiente, ladea]. */
export function hearNod(bt: number, seed: number): [number, number] {
  if (!VOICE.list) return [0, 0]; const T = VOICE.start + bt; let n = 0, z = 0;
  VOICE.list.forEach(([a, k], i) => { const x = T - a - 0.13; if (k < 0.7 || x < -0.2 || x > 1.2 || hash(i, seed % 11 + 5) < 0.34) return; const c = accentCurve(x) * k; if (hash(i, seed % 13 + 2) < 0.7) n += 0.1 * c; else z += (i % 2 ? 0.09 : -0.09) * c; });
  return [n, z];
}
/** Asentir: en cada golpe la cabeza baja y sube (con algo de ruido al hablar), en vez de un vaivén fijo. Devuelve radianes. */
export function headNod(bt: number, seed: number, talk: number) {
  if (talk <= 0.02) return 0.01 * noise(bt * 0.8, seed);
  let n = 0;
  if (VOICE.list) { for (const h of hits(bt + 0.12, seed)) n += 0.17 * h.amp * (hash(Math.round((h.at + VOICE.start) * 20), 3) < 0.24 ? -0.75 : 1) * accentCurve(bt - h.at - PEAK * h.dur); return n + 0.03 * talk * noise(bt * 3.1, seed + 9); }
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
