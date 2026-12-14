// Boca que habla con la voz (Luis, 11-12-2026: «que el personaje mueva los labios, como si te estuviera contando la historia»).
// Apertura de la boca (0 cerrada … 1 abierta) en cada fotograma, sacada de los tiempos por palabra de la narración (Whisper):
// dentro de una palabra se abre y cierra una vez por sílaba; entre palabras y en las pausas, cerrada.
import { createContext } from "react";

export type Word = { w: string; s: number; e: number };
export const SpeechCtx = createContext(0);
/** Quién habla en este fotograma (pieza «cast: secondary»): "main" = el personaje del canal, "secondary" = el secundario. Solo a ese se le mueve la boca. */
export const SpeakerCtx = createContext<string>("main");

const syllables = (w: string) => Math.max(1, (w.toLowerCase().replace(/[^a-z]/g, "").replace(/e$/, "").match(/[aeiouy]+/g) ?? []).length);

export function mouthAt(words: Word[], frame: number): number {
  const w = words.find((x) => frame >= x.s && frame <= x.e);
  if (!w) return 0;
  const len = Math.max(2, w.e - w.s), n = syllables(w.w), u = (frame - w.s) / len;
  const k = Math.abs(Math.sin(Math.PI * u * n));
  return Math.min(1, 0.25 + 0.75 * k) * Math.min(1, (w.e - frame + 1) / 2);   // se cierra en el último fotograma de la palabra
}
