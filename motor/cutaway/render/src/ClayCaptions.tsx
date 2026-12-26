import React from "react";
import { width } from "./Karaoke";
import { has } from "./upgrades";
import type { CaptionWord, SceneProps } from "./types";

type Mode = "karaoke" | "word";
type Cue = { labels: string[]; active: number; size: number; progress: number; single: boolean };
const gap = 30, safeWidth = 824;
/** Hueco más corto que esto (segundos): el subtítulo no se apaga. */
export const HOLD_GAP = .3;
const label = (w: string) => w.startsWith("^") ? "#$%!" : w.replace(/[.,;:…”"]+$/gu, "").toUpperCase();
const unit = /^(?:DOLLARS?|BUCKS?|CENTS?|PERCENT|%|AM|PM|MINUTES?|HOURS?|DAYS?|YEARS?)[!?]*$/;
const number = /^(?:ONE|TWO|THREE|FOUR|FIVE|SIX|SEVEN|EIGHT|NINE|TEN|ELEVEN|TWELVE|[A-Z]+TEEN|TWENTY|THIRTY|FORTY|FIFTY|SIXTY|SEVENTY|EIGHTY|NINETY|HUNDRED|THOUSAND|MILLION)$/;
const amount = (text: string) => /^[$€£]?\d/.test(text) || text.split("-").every(n => number.test(n));
const leads = /^(?:A|AN|THE|MY|YOUR|HIS|HER|OUR|THEIR|OF|TO|AT|IN|BY|FOR|FROM|AND|BUT|BECAUSE)$/;

function fit(labels: string[]) {
  return Math.floor((safeWidth - gap * (labels.length - 1)) / Math.max(1, labels.reduce((sum,w) => sum + width(w),0)));
}

/** Agrupar por sentido sin modificar los tiempos originales. Una cifra y su
 * unidad forman un bloque. Evitar dejar una preposición o artículo colgando. */
function phrase(words: CaptionWord[], index: number, fps: number) {
  const tokens = words.map(w => label(w.w));
  const boundary = (i: number) => i >= words.length || /[.!?;:,…][”"']*$/.test(words[i-1].w)
    || words[i].s - words[i-1].e >= Math.round(fps * .28);
  const startsAmount = (i: number) => /^[$€£\d]/.test(tokens[i]) ||
    (amount(tokens[i]) && !boundary(i+1) && (unit.test(tokens[i+1]) ||
      (amount(tokens[i+1]) && !boundary(i+2) && unit.test(tokens[i+2]))));
  let start = 0;
  while (start < tokens.length) {
    let end = start + 1;
    while (end - start < 3 && !boundary(end)) {
      const prev = tokens[end-1], next = tokens[end];
      const together = /^[$€£]$/.test(prev) || (amount(prev) && (unit.test(next) || (amount(next) && unit.test(tokens[end+1]))));
      // El precio no adelanta el remate mientras aún se pronuncia la frase anterior.
      if (!together && startsAmount(end)) break;
      if (!together && fit(tokens.slice(start, end+1)) < 65) break;
      end++;
    }
    if (end-start > 1 && !boundary(end) && leads.test(tokens[end-1])) end--;
    if (index < end) return { labels: tokens.slice(start,end), active: index-start };
    start = end;
  }
  throw new Error("Índice de subtítulo fuera de la toma");
}

/** undefined deja intactos los otros estilos. null indica silencio en el
 * plano actual. Un corte nunca trae una palabra del plano siguiente. */
export function captionAt(scenes: SceneProps[], frame: number, fps: number, mode: Mode): Cue | null | undefined {
  const scene = scenes.find(s => frame >= s.start && frame < s.start + s.frames);
  if (!scene) return null;
  const v = scene.visual;
  if (v.kind !== "info") return;
  const shots = v.shots?.length ? v.shots : v.beats.map((b,i) => ({
    at: i === 0 ? 0 : (b.at ?? scene.frames / fps * i / v.beats.length), beat: i,
  }));
  let from = scene.start, to = from + scene.frames, beat = 0;
  for (const shot of shots) {
    const f = scene.start + Math.round(shot.at * fps);
    if (f > frame) { to = f; break; }
    from = f;
    beat = shot.beat;
  }
  let bg = v.bg;
  for (let i=0; i<=beat; i++) bg = v.beats[i]?.bg ?? bg;
  if (!bg?.startsWith("toon_")) return;
  const words = scene.words.filter(w => w.s >= from && w.s < to);
  let i = words.length - 1;
  while (i >= 0 && words[i].s > frame) i--;
  // El plano entra tres fotogramas antes que su palabra: el subtítulo entra con el plano, no tres fotogramas después (se apagaba y se encendía en cada corte).
  if (i < 0 && words[0] && words[0].s - frame <= Math.round(.14 * fps) && !scene.words.some(w => w.s < from && w.e > frame)) i = 0;
  // Si el corte atraviesa una vocal, acabarla sin repetir el grupo anterior.
  const word = i >= 0 ? words[i] : scene.words.find(w => w.s < from && w.e > frame);
  if (!word) return null;
  // Se va un momento después de la última sílaba, pero si la palabra siguiente (o el corte) está a menos de tres décimas, se queda: apagarse de uno a nueve fotogramas y volver
  // era un parpadeo, de quince a cuarenta y seis veces por vídeo (26-12-2026, C-72).
  const off = word.e + Math.round(.17 * fps), until = (i >= 0 ? words[i + 1]?.s : words[0]?.s) ?? to;
  if (frame >= off && until - off > Math.round(HOLD_GAP * fps)) return null;
  const single = mode === "word";
  const {labels,active} = single || i < 0 ? { labels:[label(word.w)], active:0 } : phrase(words,i,fps);
  return {labels, active, single, size: Math.min(single ? 116 : 88,fit(labels)),
    progress: Math.max(0, Math.min(1,(frame-word.s+1)/Math.max(1,word.e-word.s)))};
}

const ink = "#10162d", gold = "#ffda45";
/** Los subtítulos acaban en y = 1564 (23-12-2026; antes 1536–1664). En los vídeos reales quedaban en la franja de abajo que las
 *  apps tapan con el nombre de la cuenta y la descripción (TikTok ≈ 320 px desde abajo, y más con descripción larga). Los pies del
 *  personaje suben lo mismo (Toon3D.FEET_Y) para seguir justo encima. */
export const CAPTION_TOP = 1436;
export function ClayCaptions({cue, top}: {cue: Cue; top: boolean}) {
  const { labels, active, size, progress, single } = cue, tidy = has("clean_frame");   // pantalla limpia (26-12-2026): la palabra que suena cambia de color y ya está; sin subrayado, sin sombra y con la línea más fina
  const fontSize = top ? Math.min(size,94) : size;
  // El acento se dibuja fuera del flujo. Las otras palabras no se desplazan.
  return <div style={{
    position: "absolute", left: 102, width: safeWidth, height: 128, top: top ? 229 : CAPTION_TOP,
    display: "flex", justifyContent: "center", alignItems: "center", gap,
    fontFamily: "Montserrat", fontWeight: 900, fontSize, fontKerning: "none",
    fontStyle: single ? "italic" : "normal", lineHeight: 1, whiteSpace: "nowrap",
  }}>
    {labels.map((text,j) => {
      const on = active === j;
      return <span key={j} style={{
        position: "relative", flexShrink: 0, color: on ? gold : "#fffdf5",
        WebkitTextStroke: `${tidy ? Math.min(13, fontSize * .145) : Math.min(15, fontSize * .17)}px ${ink}`, paintOrder: "stroke fill",
        textShadow: tidy ? undefined : `0 5px 0 ${ink}, 0 8px 7px rgba(8,12,26,.42)`,
        transform: on && !tidy ? `translateY(${-4-4*Math.sin(Math.PI*progress)}px)` : undefined,
      }}>
        {text}
        {on && !tidy && <span style={{
          position:"absolute", bottom:-11, left:"3%", width:"94%", height:7,
          borderRadius:5, background:gold, boxShadow:`0 0 0 4px ${ink},0 6px 0 ${ink}`,
          transformOrigin:"left", transform:`scaleX(${.25 + .75 * (1-(1-progress)**2)})`,
        }} />}
      </span>;
    })}
  </div>;
}
