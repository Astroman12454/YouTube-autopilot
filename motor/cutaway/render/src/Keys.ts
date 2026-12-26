/** POSES QUE SE SOSTIENEN (`clean_frame`, 26-12-2026, Luis: «que se vea como una serie de dibujos animados»). Medido en los doce vídeos del día: la cabeza de los personajes se movía más de 2,5 px por
 *  fotograma el 63 % del tiempo y estaba quieta el 5 %. Es lo que delata a un muñeco de ordenador: se mece sin parar. En una serie, el personaje PONE una pose, la sostiene mientras habla (solo se mueven la
 *  boca, los ojos y un hilo de respiración) y cambia a otra de golpe en la palabra fuerte. Aquí la pose de siempre se calcula en dos instantes escogidos (`poseKeys`) y el cuerpo va de una a otra en seis
 *  fotogramas, pasándose un pelo; entre medias, quieto. A 30 imágenes por segundo, nada de saltos: lo que cambia es CUÁNDO se mueve, no cuántas veces se dibuja. La cara, la ropa que cuelga, el rabo y las
 *  orejas siguen vivos. Solo para gestos de estar y hablar: los que son movimiento (andar, bailar, reír, comer, encogerse de hombros…) no se tocan. */
import { hash, VOICE } from "./Natural";

export const HOLD_POSES = new Set(["stand", "talk", "point", "think", "look", "cross_arms", "recoil", "plead", "clench", "facepalm", "ready", "salute", "thumbs_up", "sore", "hands_up", "phone", "cover", "give"]);
/** `ENTER`: lo que tarda en entrar en el gesto (de ahí para atrás, el de siempre). `MOVE`: de una pose a otra. `NEAR`/`FAR`: ni dos cambios pegados ni más de segundo y medio igual. `LIVE`: el hilo de vida. */
export const ENTER = 0.55, MOVE = 0.2, SETTLE = 0.17, LEAD = 0.1, NEAR = 0.42, FAR = 1.5, LIVE = 0.1, OVER = 0.07;
export type Key = { at: number; s: number };   // `at`: segundo del beat en que llega; `s`: qué instante del gesto enseña
/** La pose de la que viene y la que toca en el segundo `bt` del beat: cambia en cada palabra fuerte (quien escucha, un pelo más tarde y solo en las más fuertes) y, si no hay, cada segundo y pico.
 *  Función pura de la voz y del segundo: en todas las máquinas sale lo mismo. */
export function poseKeys(bt: number, seed: number, mute = false, enter = ENTER): [Key, Key] | null {
  if (bt < enter) return null; const L = VOICE.list ?? []; let a: Key = { at: enter, s: enter }, b = a, i = 0;
  for (let n = 0; n < 200; n++) {
    let next = Infinity; for (; i < L.length; i++) { const at = L[i][0] - VOICE.start + (mute ? 0.16 : 0); if (at >= b.at + NEAR && L[i][1] >= (mute ? 0.8 : 0.5)) { next = at; break; } }
    const fill = b.at + FAR - 0.5 * hash(Math.round(b.at * 30), seed % 97), voice = next <= fill + 0.3, at = voice ? next : fill; if (at - LEAD > bt) break;
    a = b; b = { at, s: at + (voice ? 0.12 : 0) };   // en la palabra fuerte, con el golpe ya dado: la cabeza en su sitio nuevo y el gesto de las manos en alto
  }
  return [a, b];
}
/** Cuánto se ha llegado a la pose nueva: arranca y frena suave, se pasa un pelo y se asienta. */
export function arrive(x: number): number { const s = (u: number) => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); }; return x < MOVE ? (1 + OVER) * s(x / MOVE) : 1 + OVER * (1 - s((x - MOVE) / SETTLE)); }
