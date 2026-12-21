// Boca que habla con la voz (Luis, 11-12-2026: «que el personaje mueva los labios, como si te estuviera contando la historia»).
// Apertura de la boca (0 cerrada … 1 abierta) en cada fotograma, sacada de los tiempos por palabra de la narración (Whisper):
// dentro de una palabra se abre y cierra una vez por sílaba; entre palabras y en las pausas, cerrada.
import { createContext } from "react";

export type Word = { w: string; s: number; e: number };
export const SpeechCtx = createContext(0);
/** Quién habla en este fotograma (pieza «cast: secondary»): "main" = el personaje del canal, "secondary" = el secundario. Solo a ese se le mueve la boca. */
export const SpeakerCtx = createContext<string>("main");
/** Turno de voz dentro de la escena (`says`, 21-12-2026): quién habla y qué turno es (0 = el primero); null si la escena no tiene turnos. */
export const TurnCtx = createContext<{ who: string; idx: number } | null>(null);

const syllables = (w: string) => Math.max(1, (w.toLowerCase().replace(/[^a-z]/g, "").replace(/e$/, "").match(/[aeiouy]+/g) ?? []).length);

export function mouthAt(words: Word[], frame: number, level?: number): number {
  const w = words.find((x) => frame >= x.s && frame <= x.e);
  // La vista previa sin audio conserva la estimación por sílabas.
  if (!w) return 0;
  if (level !== undefined) {
    if (level < 0.06) return 0;
    const token = w.w.toLowerCase().replace(/[^a-z]/g, "");
    // Cierre bilabial al atacar /p/, /b/, /m/ y al soltar una consonante final.
    if ((frame === w.s && /^[pbm]/.test(token)) || (frame >= w.e - 1 && /[pbm]$/.test(token))) return 0;
    const aperture = /[ao]/.test(token) ? 1 : 0.82;
    return Math.min(1, level * aperture);
  }
  const len = Math.max(2, w.e - w.s), n = syllables(w.w), u = (frame - w.s) / len;
  const k = Math.abs(Math.sin(Math.PI * u * n));
  return Math.min(1, 0.25 + 0.75 * k) * Math.min(1, (w.e - frame + 1) / 2);   // se cierra en el último fotograma de la palabra
}

/** true dentro del fundido del final en bucle: la escena del principio entra SIN titulares (19-12-2026: si no, se veían dos titulares encimados). */
export const NoTitlesCtx = createContext(false);


/** Forma de la boca del sonido que suena (19-12-2026): la letra de la palabra según lo que lleva dicho. */
export function visemeAt(words: Word[], frame: number): string {
  const w = words.find((x) => frame >= x.s && frame <= x.e); if (!w) return "M";
  const token = w.w.toLowerCase().replace(/[^a-z]/g, ""); if (!token) return "A";
  const u = Math.min(0.999, Math.max(0, (frame - w.s) / Math.max(1, w.e - w.s)));
  const ch = token[Math.floor(u * token.length)];
  return /[mbp]/.test(ch) ? "M" : /[ouwq]/.test(ch) ? "O" : /[eiy]/.test(ch) ? "E" : "A";
}
