import React from "react";
import { clamp, EASE } from "./util";
import { width } from "./Karaoke";

type Data = {g:Record<string,unknown>; bt:number; t:number};
const ink = "#10162d", ice = "#9ceaff", gold = "#ffda45";
const fit = (s:string, w:number, max:number) => Math.min(max,w/Math.max(1,width(s)));
const word = (s:unknown) => String(s).toUpperCase();
const font = {fontFamily:"Montserrat",fontWeight:900} as const;

// 630–770 px. Una tarjeta del relato debajo del titular, sin ocupar la cara
// ni la zona del karaoke. Las coordenadas internas se recortan en el propio SVG.
function Label({children,accent=ice}: {children:React.ReactNode;accent?:string}) {
  return <svg x={110} y={630} width={860} height={140} overflow="hidden" {...font}>
    <rect x={6} y={8} width={848} height={130} rx={30} fill={ink}/>
    <rect x={9} y={5} width={842} height={126} rx={26} fill="#12203b" stroke={accent} strokeWidth={6}/>
    {children}
  </svg>;
}

export function Chant({g,bt}:Data) {
  const tokens = (Array.isArray(g.words) ? g.words : ["BOOM"]).slice(0,8).map(word);
  const step = Math.max(.08,Number(g.every ?? .35)), i = Math.floor(bt/step);
  if (!tokens[i]) return null;
  const text = tokens[i], progress = (bt-i*step)/step;
  const scale = .94+.12*Math.sin(Math.PI*progress);
  const col = [gold,ice,"#ff9271"][i%3];
  const size = fit(text,636,78), x = Math.min(360,width(text)*size/2+40);
  return <svg x={90} y={630} width={900} height={140} overflow="hidden" {...font}>
    <g transform={`translate(450 70) scale(${scale})`} stroke={ink} strokeLinejoin="round">
      {[-1,1].map(side=><g key={side} transform={`scale(${side} 1) translate(${x} 0)`}>
        <path d="M0 -8L50 -38L58 -14L10 -1L63 9L55 34L0 8Z" fill={col} strokeWidth={6}/>
      </g>)}
      <text y={size*.36} textAnchor="middle" fill={col} fontSize={size} strokeWidth={13}
        style={{paintOrder:"stroke fill"}}>{text}</text>
    </g>
  </svg>;
}

export function Diagnosis({g,bt,t}:Data) {
  const organ = word(g.organ ?? "LIVER");
  const a = word(g.from ?? "belly"), b = word(g.to ?? "shoulder");
  const x = EASE.inOut(clamp((bt-.32)/.70));
  // La indicación del destino se llena de izquierda a derecha junto al pulso.
  return <Label>
    <path d="M36 73 H61 L75 52 L92 95 L113 31 L131 73 H159" fill="none"
      stroke={ice} strokeWidth={9} strokeLinejoin="round" strokeLinecap="round"/>
    <circle cx={159} cy={73} r={8+3*Math.sin(t*9)} fill="#ff7054"/>
    <text x={190} y={86} fontSize={fit(organ,196,48)} fill="#ff9176">{organ}</text>
    <text x={413} y={86} fill={ice} fontSize={fit(a,142,38)}>{a}</text>
    <path d="M570 68H637 M620 51L637 68L620 85" fill="none" stroke="#607990" strokeWidth={7} />
    <path d={`M570 68h${67*x}`} stroke={gold} strokeWidth={8} />
    <text x={660} y={86} fill={x>.5?gold:"#fff"} fontSize={fit(b,164,38)}>{b}</text>
  </Label>;
}

export function Route({g,path,cx,cy}:Data & {path:string;cx:number;cy:number}) {
  const day = word(g.day ?? "FRIDAY"), label = word(g.label ?? "LOST SINCE");
  const here = word(g.here ?? "YOU ARE HERE"), exit = word(g.exit ?? "EXIT");
  return <Label accent={gold}>
    <g transform="translate(40 14) scale(.18) translate(-240 -860)">
      <rect x={240} y={860} width={600} height={600} fill={ink} stroke={ice} strokeWidth={14}/>
      <path d={path} stroke={ice} strokeWidth={12} fill="none"/>
      <circle cx={270+60*cx} cy={890+60*cy} r={38} fill="#ff544c" stroke="white" strokeWidth={9}/>
    </g>
    <text x={177} y={54} fill={ice} fontSize={fit(label,325,31)}>{label}</text>
    <text x={177} y={107} fill={gold} fontSize={fit(day,325,51)}>{day}</text>
    <text x={538} y={54} fill="#fff" fontSize={fit(here,290,31)}>{here}</text>
    <text x={538} y={105} fill="#8df3b2" fontSize={fit(exit,290,43)}>{exit}</text>
  </Label>;
}

export function Mission({g,bt}:Data) {
  const label = word(g.text ?? "MISSION: WATER"), done = clamp(bt/.32);
  return <Label accent="#7af6be">
    <g transform="translate(94 69)" stroke="#7af6be" strokeWidth={7} fill="none">
      <circle r={31}/><path d="M-45 0H-19M19 0H45M0 -45V-19M0 19V45"/>
      <circle r={8*done} fill="#7af6be"/>
    </g>
    <text x={172} y={85} fontSize={fit(label,629,52)} fill="#f3fff8">{label}</text>
    <path d={`M172 104h${620*done}`} stroke="#7af6be" strokeWidth={6}/>
  </Label>;
}

export function Boss({g,bt}:Data) {
  const name = word(g.name ?? "FINAL BOSS"), sub = word(g.sub ?? "CASHIER");
  const hp = clamp(Number(g.hp ?? 1)-Number(g.drain ?? 0)*clamp(bt/1.2));
  return <Label accent="#ff795c">
    <text x={43} y={68} fontSize={fit(name,466,54)} fill={gold}>{name}</text>
    <text x={812} y={68} textAnchor="end" fontSize={fit(sub,277,40)} fill="white">{sub}</text>
    {Array.from({length:16},(_,i)=><g key={i} transform={`translate(${44+i*48} 86)`}>
      <rect width={43} height={21} rx={4} fill="#4a3a50"/>
      <rect width={43*clamp(hp*16-i)} height={21} rx={4} fill={hp<.3?"#ff4a47":"#ff8b67"}/>
    </g>)}
  </Label>;
}
