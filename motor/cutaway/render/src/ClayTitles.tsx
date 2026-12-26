import React from "react";
import type { InfoBeat, InfoTone } from "./types";
import { headlineBand } from "./HeadlineBand";
import { has } from "./upgrades";

// Avances de Anton Regular local de espacio a comilla invertida, en 1/2048 em.
// Los fotogramas sueltos comparten el encaje del vídeo, incluso al cargar la fuente.
const advance = [480,469,878,1119,946,2164,1065,438,596,596,926,728,484,637,468,830,
  1012,677,1012,1012,1012,1012,1012,1012,1012,1012,495,502,658,637,658,1008,1770,
  994,980,971,1010,843,817,993,1022,464,955,967,814,1528,1020,996,967,1011,976,
  945,810,970,961,1458,991,914,840,651,830,651,970,748,650];
const units = (s: string) => Array.from(s).reduce((a,c) => a + (advance[c.charCodeAt(0)-32] ?? 1100),0)/2048;
const ink = "#10162d";
const hues: Record<InfoTone, [string,string]> = {
  red:["#ff9973","#ff513c"], white:["#fffef7","#fff6de"], yellow:["#fff48a","#ffbd19"],
  ice:["#e3ffff","#6ce0ff"], green:["#c5ff87","#51ee96"], grey:["#f1f3fc","#b7c5d6"],
};
const FLAT: Record<InfoTone,string> = { red:"#ff5a46", white:"#ffffff", yellow:"#ffd93b", ice:"#8be6ff", green:"#7bf08c", grey:"#d6dde8" };
const marker = /^(?:POV|STEP \d+|DAY \d+|YEAR \d+|AGE \d+|(?:MON|TUES|WEDNES|THURS|FRI|SATUR|SUN)DAY|\d{1,2}:\d{2}(?: ?[AP]M)?|\d+ (?:DAYS?|HOURS?|YEARS?) LATER):?$/;
type Part = "tag" | "pre" | "head" | "hi" | "sub" | "note";

/** Se reserva desde el principio la altura de la cifra. El contexto permanece
 * en su sitio al llegar el remate y tampoco se mueve al cortar a otro ángulo. */
export function titleLayout(b: InfoBeat, tag?: string, compact = false, upperCaption = false) {
  const lines: {part:Part; text:string; size:number; badge:boolean; tone:InfoTone}[] = [];
  const seen = new Set<string>();
  function add(part:Part, raw:string | undefined, size:number, tone:InfoTone = "white") {
    for (const line of (raw ?? "").toUpperCase().split("\n")) {
      const text = line.trim().replace(/\s+/g," ");
      if (!text || seen.has(text)) continue;
      seen.add(text);
      const badge = part === "tag" || (part === "head" && !!b.hi && marker.test(text));
      const max = badge ? 766 : 894;
      lines.push({part,text,badge,tone,size:Math.min(badge ? 72 : size,max/units(text))});
    }
  }
  add("tag",tag,62);
  add("pre",b.pre,64);
  add("head",b.head,b.hi ? 112 : 155,b.tone);
  add("hi",b.hi,158,b.hi_tone ?? "yellow");
  add("sub",b.sub,68);
  add("note",b.note,56,b.note_tone ?? "yellow");
  const top = upperCaption ? 383 : 309;
  const bottom = compact ? 541 : 606;
  const space = (l: typeof lines[number]) => l.size*.86 + (l.badge ? 49 : 29);
  const height = lines.reduce((h,l)=>h+space(l),0);
  const fit = Math.min(1,(bottom-top)/Math.max(1,height));
  let y = top + Math.min(44,(bottom-top-height*fit)/2);
  return lines.map(l=>{
    const size = l.size * fit, h = space(l) * fit;
    const cy = y+h/2;
    y += h;
    return {...l,size,cy,w:units(l.text)*size};
  });
}

/** La etiqueta de tiempo de las historias por días («DAY 5»), sola: entra con un botecito al cambiar de día y se va (pantalla limpia, 26-12-2026). */
export function TagChip({ text, age, left }: { text: string; age: number; left: number }) {
  const s = text.toUpperCase(), size = Math.min(78, 700 / Math.max(1, units(s))), w = units(s) * size, h = size * 1.2, half = w / 2 + size * 0.5, q = Math.min(1, age / 0.24), k = 1 + 0.55 * Math.pow(1 - q, 3) - 0.12 * Math.sin(Math.PI * q) * (1 - q), out = Math.min(1, Math.max(0, left / 0.16));
  return <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}><g transform={`translate(540 ${300 - 260 * (1 - out) * (1 - out)}) rotate(-2) scale(${k})`} opacity={Math.min(1, age / 0.05)}>
    <rect x={-half} y={-h / 2} width={2 * half} height={h} rx={h * 0.3} fill="#ffda45" stroke={ink} strokeWidth={9} /><text x={0} y={size * 0.37} textAnchor="middle" fontFamily="Anton" fontSize={size} textLength={w} lengthAdjust="spacingAndGlyphs" fill={ink}>{s}</text></g></svg>;
}

type Props = {b:InfoBeat; tag?:string; uid:string; protect:boolean; compact:boolean; upperCaption:boolean;
  frame:number; fps:number; opener:boolean; elapsed:number};
export function ClayTitles({b,tag,uid,protect,compact,upperCaption,frame,fps,opener,elapsed}:Props) {
  const lines = titleLayout(b,tag,compact,upperCaption);
  if (!lines.length) return null;
  const band = protect ? headlineBand(lines.length,!!tag,true) : undefined;
  const prefix = "title-" + uid.replace(/[^\w-]/g,"-"), flat = has("clean_frame");   // pantalla limpia (26-12-2026): letra de color liso con su línea, recta y sin humo detrás; el degradado dorado con relieve era de miniatura de YouTube, no de serie
  return <>
    {flat ? null : <div style={{position:"absolute",left:0,right:0,top:140,height:560,
      background:"linear-gradient(transparent,rgba(9,12,27,.13) 39%,rgba(9,12,27,.10) 69%,transparent)",...band}} />}
    {/* Placa oscura difuminada detrás del titular (19-12-2026): los carteles del escenario (vallas de Times Square, pantallas,
        letreros) quedan apagados y no se leen a través del titular; la revisión veía «dos titulares encimados». */}
    <svg width={1080} height={1920} style={{position:"absolute",inset:0}}>
      <g transform={compact || flat ? undefined : "rotate(-1.6 540 450)"}>
        {flat ? null : (()=>{ const t0 = lines[0], t1 = lines[lines.length-1], wMax = Math.max(...lines.map(l=>l.w));
          const top = t0.cy - t0.size*.62, h = t1.cy + t1.size*.6 - top, fid = prefix + "-plate";
          // 24-12-2026: difuminado en sRGB (en luz lineal el borde se redondeaba a un tono más claro y se veía el contorno de un rectángulo
          // de humo alrededor del titular) y más ancho y suave: sombra, no placa. Y a la mitad de oscura (en una pared clara era un manchurrón):
          // los letreros que caían detrás ya se apartan solos; solo se refuerza donde no se pueden mover (`protect`). Con el acabado de serie, casi nada: sobre color plano se veía humo
          return <><defs><filter id={fid} x="-45%" y="-110%" width="190%" height="320%" colorInterpolationFilters="sRGB"><feGaussianBlur stdDeviation="54 38" /></filter></defs>
            <rect x={540-wMax/2-60} y={top-4} width={wMax+120} height={h+8} rx={h*.5} fill="#090c1b" opacity={has("cel_look") ? (protect ? .44 : .1) : protect ? .62 : .34} filter={`url(#${fid})`} /></>; })()}
        {lines.map(({text,part,badge,tone,size,cy,w},i)=>{
          const cue = part === "hi" && b.head && !opener ? b.hiFrame : undefined;
          if (cue !== undefined && frame < cue) return null;
          const dt = cue !== undefined ? (frame-cue)/fps : elapsed;
          const pulse = opener || part !== "hi" || dt >= .22 ? 1 :
            1 + .033 * Math.sin(Math.PI * dt / .22);
          const id = prefix + "-" + i;
          const [a,z] = flat ? [FLAT[tone],FLAT[tone]] : hues[tone];
          const stroke = flat ? Math.min(17,size*.13) : Math.min(16,size*.155), depth = flat ? 0 : Math.min(8,size*.068);
          const letter = {x:0, textAnchor:"middle", fontFamily:"Anton",fontSize:size,
            textLength:w,lengthAdjust:"spacingAndGlyphs",strokeLinejoin:"round"} as const;
          const h = size*1.17, half = w/2 + size*.48;
          const y = size*.42;
          return <g key={i} transform={`translate(540 ${cy}) scale(${pulse})`}>
            {badge ? <>
              {flat ? null : <rect x={-half} y={-h/2+5} width={2*half} height={h} rx={h*.32} fill={ink} stroke={ink} strokeWidth={12} />}
              <rect x={-half} y={-h/2} width={2*half} height={h} rx={h*.32} fill="#ffda45" stroke={ink} strokeWidth={8} />
              <text {...letter} y={y} fill={ink}>{text}</text>
            </> : <>
              <defs><linearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={a}/><stop offset="100%" stopColor={z}/>
              </linearGradient></defs>
              {flat ? null : <text {...letter} aria-hidden="true" y={y+depth} fill={ink} stroke={ink} strokeWidth={stroke}>{text}</text>}
              <text {...letter} y={y} fill={`url(#${id})`} stroke={ink} strokeWidth={stroke}
                style={{paintOrder:"stroke fill"}}>{text}</text>
            </>}
          </g>;
        })}
      </g>
    </svg>
  </>;
}
