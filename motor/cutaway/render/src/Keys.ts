/** POSES QUE SE SOSTIENEN (`clean_frame`, 26-12-2026, Luis: «que se vea como una serie de dibujos animados»). Medido en los doce vídeos del día: la cabeza de los personajes se movía más de 2,5 px por
 *  fotograma el 63 % del tiempo y estaba quieta el 5 %. Es lo que delata a un muñeco de ordenador: se mece sin parar. En una serie, el personaje PONE una pose, la sostiene mientras habla (solo se mueven la
 *  boca, los ojos y un hilo de respiración) y cambia a otra de golpe en la palabra fuerte. Aquí la pose de siempre se calcula en dos instantes escogidos (`poseKeys`) y el cuerpo va de una a otra en seis
 *  fotogramas, pasándose un pelo; entre medias, quieto. A 30 imágenes por segundo, nada de saltos: lo que cambia es CUÁNDO se mueve, no cuántas veces se dibuja. La cara, la ropa que cuelga, el rabo y las
 *  orejas siguen vivos. Solo para gestos de estar y hablar: los que son movimiento (andar, bailar, reír, comer, encogerse de hombros…) no se tocan. */
import { hash, VOICE } from "./Natural";
import { has } from "./upgrades";

export const HOLD_POSES = new Set(["stand", "talk", "point", "think", "shush", "cough", "look", "cross_arms", "recoil", "plead", "clench", "facepalm", "ready", "salute", "thumbs_up", "sore", "hands_up", "raise_hand", "phone", "cover", "give", "sit"]);
/** Sentado y aburrido, sin nada en la mano: se va durmiendo, se le resbala la cabeza y se despierta de golpe. Es un gag que dura tres segundos: no se sostiene. */
export const dozes = (pose: string, mood?: string, prop?: string) => pose === "sit" && mood === "bored" && !prop;
/** `ENTER`: lo que tarda en entrar en el gesto (de ahí para atrás, el de siempre). `MOVE`: de una pose a otra. `NEAR`/`FAR`: ni dos cambios pegados ni más de segundo y medio igual. `LIVE`: el hilo de vida. */
export const ENTER = 0.55, MOVE = 0.2, SETTLE = 0.17, LEAD = 0.1, NEAR = 0.58, FAR = 1.3, LIVE = 0.1, OVER = 0.07;
/** `at`: segundo del beat en que llega; `s`: qué instante del gesto enseña; `n`: cuántos cambios lleva; `v`: cuántos de los GRANDES (otra manera de hacer el gesto). */
export type Key = { at: number; s: number; n: number; v: number };
/** `FIRST`: lo antes que cambia tras entrar en el gesto. `MAJOR`: entre dos cambios grandes (quien escucha, menos a menudo: `LISTEN`). `ANTIC`: lo que se echa antes para el lado contrario. */
export const FIRST = 0.14, MAJOR = 0.8, LISTEN = 1.5, ANTIC = 0.09;
/** La pose de la que viene y la que toca en el segundo `bt` del beat: cambia en cada palabra fuerte (quien escucha, un pelo más tarde y solo en las más fuertes) y, si no hay, cada segundo y pico.
 *  Función pura de la voz y del segundo: en todas las máquinas sale lo mismo. */
export function poseKeys(bt: number, seed: number, mute = false, enter = ENTER, moves = false): [Key, Key] | null {
  if (bt < enter) return null; const L = VOICE.list ?? []; let a: Key = { at: enter, s: enter, n: 0, v: 0 }, b = a, i = 0, big = moves ? 0 : -9;
  for (let n = 0; n < 200; n++) {
    let next = Infinity; for (; i < L.length; i++) { const at = L[i][0] - VOICE.start + (mute ? 0.16 : 0); if (at >= b.at + (b.n ? NEAR : FIRST) && L[i][1] >= (mute ? 0.8 : 0.5)) { next = at; break; } }
    const h = hash(Math.round(b.at * 30), moves ? 0 : seed % 97) /* los que se mueven suenan: foley.py saca las mismas cuentas */, fill = b.at + (b.n ? FAR - 0.45 * h : 0.72 - 0.22 * h); let voice = next <= fill + 0.3; if (!voice && !mute) { let top = 0.3; for (const [t0, k] of L) { const at = t0 - VOICE.start; if (at > fill + 0.25) break; if (at >= b.at + (b.n ? NEAR : FIRST) && k > top) { top = k; next = at; voice = true; } } }   // sin palabra fuerte a tiempo, la menos floja; y si no hay ninguna, a su hora: ningún plano de más de un segundo es una foto
    const at = voice ? next : fill; if (at - LEAD - ANTIC > bt) break;
    const more = at - big >= (moves ? SWAP : mute ? LISTEN : MAJOR); if (more) big = at; a = b; b = { at, s: at + (voice ? 0.12 : 0), n: a.n + 1, v: a.v + (more ? 1 : 0) };   // en la palabra fuerte, con el golpe ya dado: la cabeza en su sitio nuevo y el gesto de las manos en alto
  }
  return [a, b];
}
/** LOS GESTOS QUE SON MOVIMIENTO (celebrar, encogerse de hombros, sacar bíceps…) no se sostienen: repetían el mismo vaivén hasta tres segundos y medio. Siguen moviéndose, pero en las palabras fuertes el cuerpo pasa
 *  a otra figura y, como mucho cada `SWAP` s, a otra manera de hacer lo mismo (`Attitudes.CYCLE`): del bote con los brazos en alto al puño de «¡SÍ!», y de ahí a campeón. */
export const SWAPS = new Set(["cheer", "shrug", "flex", "wave", "scream", "laugh", "shiver"]), SWAP = 1.15;
/** LA GENTE DE ALREDEDOR (26-12-2026): se mecía sin parar detrás del protagonista, todos a la vez y cada uno a lo suyo, y la vista se iba al fondo. En una serie los de atrás están quietos, parpadean,
 *  miran a quien habla y de vez en cuando cambian de postura. Con su propio reloj (`NEAR`–`FAR` s entre cambios, distinto para cada uno): nunca todos a la vez ni siguiendo la voz. */
export const ASIDE_NEAR = 1.5, ASIDE_FAR = 3.2;
export function asideKeys(bt: number, seed: number, stir = 0): [Key, Key] | null {   // `stir`: uno que cuenta en la escena (el jefe que cierra la puerta) cambia más a menudo que el público
  if (bt < ENTER) return null; let a: Key = { at: ENTER, s: ENTER, n: 0, v: 0 }, b = a; const lo = stir ? 1.0 : ASIDE_NEAR, hi = stir ? 2.1 : ASIDE_FAR;
  for (let n = 1; n < 400; n++) { const at = b.at + lo + (hi - lo) * hash(n, seed * 1.7 + 5); if (at - LEAD - ANTIC > bt) break; a = b; b = { at, s: at, n, v: 0 }; }
  return [a, b];
}
/** Los cambios de postura de alrededor de ahora (segundos del beat): en ellos ya se parpadea, y otro parpadeo al lado sería un tic. */
export const changesNear = (keys: (bt: number) => [Key, Key] | null, bt: number): number[] => [...new Set([bt, bt + 0.55].flatMap((u) => (keys(u) ?? []).filter((k) => k.n > 0).map((k) => k.at - LEAD)))];
/** Lo que hace la gente de alrededor cuando no está haciendo nada especial. Lo que es movimiento (bailar, animar, reír, huir, comer) sigue moviéndose. */
export const calmly = (pose: string, who: number, stir?: number): { hold?: number; aside?: number; stir?: number } => (has("clean_frame") && HOLD_POSES.has(pose) ? { hold: 0, aside: who, ...(stir === undefined ? {} : { stir }) } : {});
/** Cuánto se ha llegado a la pose nueva: arranca y frena suave, se pasa un pelo y se asienta. */
export function arrive(x: number): number { const s = (u: number) => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); }; return x < MOVE ? (1 + OVER) * s(x / MOVE) : 1 + OVER * (1 - s((x - MOVE) / SETTLE)); }
/** DE UNA POSE A OTRA, COMO LO DIBUJA UN ANIMADOR (27-12-2026, Luis: «sigue mejorando animaciones»). Todo el cuerpo llegaba a la vez, con la misma curva: así se mueve un robot. Ahora, antes de salir se echa un
 *  poco para el lado contrario (`antic`), se pasa de largo (`over`) y vuelve con un rebote que se apaga; y cada parte va a su tiempo: tiran las caderas, el pecho detrás, la cabeza un fotograma después y las manos las
 *  últimas y las que más se pasan (`Body.heldPose`). `x`: segundos desde que arranca. */
export function swing(x: number, antic: number, over: number, move = MOVE, set = 0.3): number {
  const s = (u: number) => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); };
  if (x < 0) return -antic * s((x + ANTIC) / ANTIC); if (x < move) return -antic + (1 + over + antic) * s(x / move);
  const u = (x - move) / set; return u >= 1 ? 1 : 1 + over * Math.exp(-3 * u) * Math.cos(4.7 * u) * (1 - u);
}
/** Lo que tarda en apagarse del todo, con lo que se retrasan las manos. */
export const SPAN = MOVE + 0.42;

/** LÍNEAS DE ACCIÓN (27-12-2026): con la pose sostenida, dos segundos de plano eran una foto que movía la boca, porque la pose «nueva» de la palabra fuerte era casi igual que la de antes. Ahora cada cambio es otra
 *  figura: se echa encima, se echa atrás, se hunde, mira de lado… según el ánimo, sin repetir la anterior y cambiando de lado. Radianes, y metros a la altura del personaje: `lean` tronco adelante, `nod` cabeza
 *  abajo, `tilt` cabeza ladeada, `turn` cara a un lado, `twist` hombros, `roll` tronco a un lado, `dx`/`dy` cadera a un lado y abajo, `up` pecho arriba. Los de lado llevan el signo de la pierna que carga. */
export type Line = { lean: number; nod: number; tilt: number; turn: number; twist: number; roll: number; dx: number; dy: number; up: number };
const LINES: Record<string, Partial<Line>[]> = {   // de frente, echarse adelante casi no se ve: lo que se lee en el móvil es ir a un lado, hundirse, crecerse y ladear la cabeza
  alarm: [{ lean: 0.18, nod: -0.12, dy: 0.09, dx: 0.08, roll: -0.06, tilt: 0.14, twist: 0.1 }, { lean: -0.17, nod: 0.06, dx: -0.09, roll: 0.1, tilt: -0.16, twist: -0.12, up: 0.03 }, { dy: 0.16, lean: 0.1, nod: -0.12, tilt: 0.12, roll: 0.05 }, { turn: 0.3, twist: 0.12, tilt: 0.1, roll: -0.08, dx: 0.07 }],
  glad: [{ dx: 0.11, roll: -0.11, tilt: 0.22, dy: 0.03 }, { lean: -0.12, nod: -0.05, dx: -0.08, roll: 0.07, tilt: -0.16, up: 0.04 }, { lean: 0.16, nod: -0.14, dy: 0.09, tilt: 0.12, dx: 0.05 }, { turn: -0.3, tilt: 0.16, dx: 0.08, roll: -0.06 }],
  mad: [{ lean: 0.22, nod: -0.1, dy: 0.1, dx: 0.06, roll: -0.05 }, { lean: -0.09, nod: 0.12, twist: 0.14, dx: -0.09, roll: 0.08, up: 0.03 }, { turn: 0.26, lean: 0.1, tilt: 0.16, roll: -0.08, dx: 0.07, dy: 0.03 }],
  blue: [{ lean: 0.15, nod: 0.07, dy: 0.1, tilt: 0.18, roll: 0.06 }, { lean: -0.06, nod: -0.18, tilt: -0.12, dx: 0.08, roll: -0.05 }, { turn: 0.26, tilt: 0.2, dy: 0.06, dx: -0.08, roll: 0.06 }],
  puzzled: [{ tilt: 0.3, dx: 0.09, roll: -0.06, lean: 0.05 }, { lean: 0.17, nod: -0.12, tilt: -0.2, dy: 0.08, dx: -0.06 }, { turn: 0.28, tilt: 0.14, lean: -0.08, dx: -0.08, roll: 0.08 }],
  plain: [{ lean: 0.12, nod: -0.08, tilt: 0.16, dx: 0.09, roll: -0.05 }, { lean: -0.08, nod: 0.03, dx: -0.1, roll: 0.07, twist: -0.12, tilt: -0.14 }, { turn: 0.26, tilt: 0.16, dx: 0.08, dy: 0.03, roll: -0.05 }, { dy: 0.09, lean: 0.07, tilt: -0.18, nod: -0.04, dx: -0.05 }],
};
const FAMILY: Record<string, string> = { shock: "alarm", scared: "alarm", happy: "glad", love: "glad", smug: "glad", angry: "mad", disgust: "mad", evil: "mad", sad: "blue", cry: "blue", bored: "blue", stoned: "blue", confused: "puzzled" };
const SIDED = new Set(["tilt", "turn", "twist", "roll", "dx"]);
/** La figura del cambio `n` (0 = la del gesto, tal cual). `seed`: la del plano. `pair`: con alguien al lado no le quita la cara. */
export function lineOf(n: number, seed: number, mood: string, pair = false): Line | null {
  if (n <= 0) return null; const L = LINES[FAMILY[mood] ?? "plain"].filter((q) => !pair || !q.turn), q = L[(Math.floor(hash(seed, 53) * L.length) + n) % L.length], sd = (hash(seed, 59) < 0.5 ? 1 : -1) * (n % 2 ? 1 : -1) * Math.sign(q.dx || q.tilt || 1);   // cada cambio, a la otra pierna
  const v = (k: keyof Line) => (q[k] ?? 0) * (SIDED.has(k) ? sd : 1); return { lean: v("lean"), nod: v("nod"), tilt: v("tilt"), turn: v("turn"), twist: v("twist"), roll: v("roll"), dx: v("dx"), dy: v("dy"), up: v("up") };
}

/** LA REACCIÓN EXAGERADA, COMO LA DIBUJA UN ANIMADOR (27-12-2026, Luis: «sigue mejorando animaciones»). Los ojos se salían en el primer fotograma y se quedaban fuera todo el plano, hasta dos segundos y medio
 *  temblando, y con la mandíbula en el pecho no se le veía hablar. En una serie son cuatro tiempos: aprieta los ojos y se encoge (tres fotogramas), ¡fuera!, lo sostiene un segundo quieto, y de golpe todo vuelve a
 *  su sitio con un parpadeo y la cabeza vibrando. En los planos cortos (menos de `TAKE_LEAST`) no vuelve: el corte llega con los ojos fuera. `out`: cuánto ha salido; `shut`: ojos apretados; `y`: estirón.
 *  `bd`: lo que dura el plano (sin él, no vuelve). */
export const TAKE_PREP = 0.1, TAKE_STAY = 1.0, TAKE_LONG = 1.6, TAKE_BACK = 0.13, TAKE_LEAST = 1.45, TAKE_OUT = new Set(["eyes_pop", "jaw_drop", "heart_eyes", "money_eyes"]);
export const takeBack = (bd?: number, take?: string) => (bd !== undefined && bd >= TAKE_LEAST ? Math.min(TAKE_PREP + (take === "heart_eyes" || take === "money_eyes" ? TAKE_LONG : TAKE_STAY), bd - 0.4) : Infinity);   // los corazones y los dólares laten solos: aguantan más
export function takeTimes(bt: number, bd?: number, take?: string): { out: number; shut: number; y: number } {
  const pop = (x: number) => (x >= 0.6 ? 1 : Math.max(0, 1 - Math.exp(-x * 9) * Math.cos(x * 16)));   // = Cartoon.popScale
  if (!has("clean_frame")) return { out: pop(bt), shut: 0, y: 1 }; const s = (x: number) => { const v = Math.min(1, Math.max(0, x)); return v * v * (3 - 2 * v); }, u = bt - TAKE_PREP, w = bt - takeBack(bd, take);
  if (u < 0) return { out: 0, shut: 1, y: 1 - 0.15 * s((bt + 1 / 60) / 0.07) };
  if (w >= 0) { const v = Math.min(1, w / 0.42); return { out: 1 - s(w / TAKE_BACK), shut: w > 0.06 && w < TAKE_BACK + 0.08 ? 1 : 0, y: 1 - 0.1 * Math.sin(v * 4 * Math.PI) * (1 - v) }; }
  return { out: pop(u), shut: 0, y: 1 + 0.12 * Math.exp(-u * 8) * Math.cos(u * 17) };
}
