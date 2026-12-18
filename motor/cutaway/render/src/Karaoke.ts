import type { CaptionWord } from "./types";

// Avances de Montserrat Black local (milésimas de em). El mismo grupo aun
// si el primer fotograma se calcula antes de terminar de cargar la fuente.
const capitals = [806,773,737,826,673,644,769,804,350,574,765,617,954,804,848,743,848,745,657,654,784,786,1206,762,710,687];
export function width(text: string) {
  let total = 0;
  for (const ch of text) total += capitals[ch.charCodeAt(0) - 65] ?? (/\d/.test(ch) ? 712 : 1250);
  return total / 1000;
}

export function karaoke(words: CaptionWord[], index: number) {
  let start = 0, em = 0;
  const labels: string[] = [];
  for (let j = 0; j < words.length; j++) {
    const raw = words[j].w;
    const label = raw.startsWith("^") ? "#$%!" : raw.replace(/[.,;:!?"]+$/g, "").toUpperCase();
    const add = width(label);
    // 900 px útiles de 1080. Separar grupos antes de encoger un término largo.
    if (labels.length && (labels.length === 3 || /[.!?,:]$/.test(words[j-1].w)
        || (em + add) * 74 + (labels.length + 1) * 24 > 900)) {
      if (j > index) break;
      start = j;
      labels.length = 0;
      em = 0;
    }
    em += add;
    labels.push(label);
  }
  return {start, labels, fontSize: Math.min(74, Math.floor((900 - labels.length * 24) / Math.max(em, 1)))};
}
