/**
 * Estilo «stickman_2d»: figuras de palo de trazo grueso sobre el decorado apagado (look de explicador sin rostro).
 * Reutiliza la cinemática de Actor (solve) para que todas las acciones existentes (andar, coger, escribir…) sigan
 * funcionando sin cambios: solo cambia cómo se dibuja el cuerpo. Se activa con <StickCtx.Provider value>.
 */
import React from "react";
import type { Look } from "./Actor";

export const StickCtx = React.createContext(false);
export const useStick = () => React.useContext(StickCtx);

/** Filtro del fotograma completo: decorado desaturado y aclarado, como papel; la tinta negra se mantiene. */
export const STICK_FILTER = "grayscale(0.82) sepia(0.18) contrast(0.82) brightness(1.18)";

const INK = "#111214";
const HALO = "#f4efe4";
const FAR = "#4b4e54";

export type StickmanProfile = "clean" | "crime_noir" | "documentary" | "intense";
type StickTheme = { filter: string; ink: string; halo: string; far: string; face: string;
  radius: number; width: number; haloWidth: number; serious: boolean; atmosphere: number };
export const STICK_THEMES: Record<StickmanProfile, StickTheme> = {
  clean: {filter: STICK_FILTER, ink: INK, halo: HALO, far: FAR, face: "#fbf8f1",
    radius: 50, width: 18, haloWidth: 10, serious: false, atmosphere: .34},
  crime_noir: {filter: "grayscale(1) contrast(1.12) brightness(0.93)", ink: "#0a0d12",
    halo: "#b5bbc0", far: "#41474d", face: "#d4d8da", radius: 44, width: 20, haloWidth: 7, serious: true, atmosphere: .57},
  documentary: {filter: "grayscale(0.94) sepia(0.08) contrast(0.98) brightness(1.04)",
    ink: "#151719", halo: "#e1dfd8", far: "#55575a", face: "#eeece5",
    radius: 46, width: 18, haloWidth: 8, serious: true, atmosphere: .38},
  intense: {filter: "grayscale(1) contrast(1.19) brightness(0.96)", ink: "#080a0d",
    halo: "#c2c6c9", far: "#444951", face: "#dce0e1", radius: 43, width: 22, haloWidth: 8, serious: true, atmosphere: .64},
};
export function resolveStickTheme(profile?: string): StickTheme {
  return profile && Object.prototype.hasOwnProperty.call(STICK_THEMES, profile)
    ? STICK_THEMES[profile as StickmanProfile] : STICK_THEMES.clean;
}
export const StickThemeCtx = React.createContext<StickTheme>(STICK_THEMES.clean);

type Pt = [number, number];
export type StickJoints = {
  pelvis: Pt; chest: Pt; neck: Pt; headC: Pt;
  legs: { hip: Pt; knee: Pt; foot: Pt }[];
  arms: { s: Pt; el: Pt; hd: Pt }[];
};
export type StickExpr = "neutral" | "focused" | "nervous" | "relieved" | "surprised";

const poly = (pts: Pt[]) => pts.map((p, i) => `${i ? "L" : "M"} ${p[0]} ${p[1]}`).join(" ");

/** Cara mínima: dos puntos y una línea de boca que cambia con la expresión; mira hacia +x. */
const Face: React.FC<{ expr: StickExpr; blink: number; talk: number; r: number; gaze: Pt }> = ({ expr, blink, talk, r, gaze }) => {
  const theme = React.useContext(StickThemeCtx);
  const ey = -r * .12 + Math.max(-1,Math.min(1,gaze[1]))*2;
  const ex = r * .21 + Math.max(-1,Math.min(1,gaze[0]))*5;
  const eh = Math.max(1.5, (expr==="focused"?5:7)*(1-blink));
  const brow = expr==="focused"?4:expr==="nervous"?-4:expr==="surprised"?-6:0;
  const curve = expr === "relieved" ? (theme.serious ? 2 : 8) : expr === "nervous" ? -6 : expr === "focused" ? -2 : 0;
  const open = expr === "surprised" ? (theme.serious ? 5 : 10) : Math.min(1,Math.max(0,talk))*8;
  const my = r * 0.38, mx = r * 0.32;
  return (
    <g>
      <ellipse cx={ex - 7} cy={ey} rx={5} ry={eh} fill={INK} />
      <ellipse cx={ex + 15} cy={ey} rx={5} ry={eh} fill={INK} />
      {expr!=="neutral" && expr!=="relieved" ? <path d={`M ${ex-15} ${ey-13-brow} l 15 ${brow} M ${ex+7} ${ey-13} l 15 ${-brow}`} stroke={INK} strokeWidth={3} strokeLinecap="round" fill="none"/>:null}
      {open > 0
        ? <ellipse cx={mx + 2} cy={my} rx={7} ry={open / 2 + 2} fill={INK} />
        : <path d={`M ${mx - 10} ${my} Q ${mx + 2} ${my + curve} ${mx + 14} ${my}`} fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />}
    </g>
  );
};

/** Cuerpo de palo con halo claro (se lee sobre fondos oscuros y claros). Coordenadas locales: pies en y=0. */
export const StickBody: React.FC<{
  k: StickJoints; expr?: StickExpr; blink?: number; talk?: number; held?: React.ReactNode;
  headTilt?: number; accent?: string | null; hat?: boolean; look?: Look; gaze?: Pt;
  faceless?: boolean;   // persona no condenada / testigo: cabeza negra sin rasgos (regla editorial de siluetas)
}> = ({ k, expr = "neutral", blink = 0, talk = 0, held, headTilt = 0, accent, hat, faceless, look, gaze = [1,0] }) => {
  const theme = React.useContext(StickThemeCtx);
  const r = theme.radius;
  const w = theme.width * Math.max(.9,Math.min(1.15,look?.build ?? 1));
  const hatStyle = look?.hat ?? (hat ? "fedora" : "none");
  const ink = theme.ink, halo = theme.halo, farInk = theme.far;
  const limb = (pts: Pt[], key: string, width = w) => <path key={key} d={poly(pts)} fill="none" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />;
  const leg = (i: number) => [k.legs[i].hip, k.legs[i].knee, k.legs[i].foot];
  const foot = (i: number, color: string) => <path d={`M ${k.legs[i].foot[0]-9} ${k.legs[i].foot[1]} l 24 0`} stroke={color} strokeWidth={Math.max(9,w*.75)} strokeLinecap="round" />;
  const arm = (i: number) => [k.arms[i].s, k.arms[i].el, k.arms[i].hd];
  // capas: miembros lejanos (gris oscuro, con halo) → torso y miembros cercanos (tinta, con halo)
  const far = (
    <g fill="none">
      <g stroke={halo}>{limb(leg(0), "lfh", w + theme.haloWidth)}{limb(arm(0), "afh", w + theme.haloWidth)}</g>
      <g stroke={farInk}>{limb(leg(0), "lf")}{limb(arm(0), "af")}</g>
    </g>
  );
  const near = (
    <g fill="none">
      <g stroke={halo}>{limb([k.pelvis, k.chest, k.neck], "th", w + theme.haloWidth + 2)}{limb(leg(1), "lnh", w + theme.haloWidth)}{limb(arm(1), "anh", w + theme.haloWidth)}</g>
      <g stroke={ink}>{limb([k.pelvis, k.chest, k.neck], "t", w + 2)}{limb(leg(1), "ln")}{limb(arm(1), "an")}</g>
    </g>
  );
  const head = (
    <g transform={`translate(${k.headC[0]} ${k.headC[1]}) rotate(${headTilt})`}>
      <circle r={r + 6} fill={halo} />
      <circle r={r} fill={faceless ? ink : theme.face} stroke={ink} strokeWidth={10} />
      {!faceless && (look?.hairStyle === "bob" || look?.hairStyle === "long" || look?.hairStyle === "bun") ? (
        <g fill={ink}>
          <path d={`M ${-r*.94} ${r*.15} Q ${-r*1.18} ${-r*.55} ${-r*.6} ${-r*.92} Q 0 ${-r*1.17} ${r*.68} ${-r*.7} L ${r*.3} ${-r*.51} Q ${-r*.3} ${-r*.65} ${-r*.52} ${-r*.05} L ${-r*.51} ${r*.48} Z`}/>
          {look.hairStyle==="bun" ? <circle cx={-r*.96} cy={r*.13} r={r*.34}/> : <path d={`M ${-r*.95} ${-r*.12} L ${-r*1.02} ${look.hairStyle==="long"?r*1.25:r*.72} L ${-r*.58} ${r*.55} L ${-r*.48} 0 Z`}/>}
        </g>
      ) : null}
      {hatStyle==="police" ? <g fill={ink}><path d={`M ${-r*.9} ${-r*.58} L ${-r*.95} ${-r*1.25} Q 0 ${-r*1.65} ${r*.95} ${-r*1.25} L ${r*.9} ${-r*.58} Z`}/><path d={`M ${r*.12} ${-r*.58} H ${r*1.4} L ${r*.8} ${-r*.35} Z`}/></g>
       :hatStyle==="cap"?<g fill={ink}><path d={`M ${-r} ${-r*.55} Q ${-r} ${-r*1.5} 0 ${-r*1.3} Q ${r} ${-r*1.3} ${r} ${-r*.55} Z`}/><path d={`M 0 ${-r*.55} H ${r*1.45} L ${r} ${-r*.36} Z`}/></g>
       :hatStyle==="cloche"?<path d={`M ${-r} 0 Q ${-r*1.15} ${-r*1.4} 0 ${-r*1.35} Q ${r*1.15} ${-r*1.4} ${r} ${-r*.1} Q 0 ${-r*.6} ${-r} 0 Z`} fill={ink}/>
       :hatStyle!=="none"?<path d={`M ${-r*1.25} ${-r*.55} H ${r*1.3} M ${-r*.75} ${-r*.55} Q ${-r*.7} ${-r*1.5} 0 ${-r*1.4} Q ${r*.7} ${-r*1.5} ${r*.75} ${-r*.55} Z`} fill={ink} stroke={ink} strokeWidth={6} strokeLinejoin="round"/>:null}
      {faceless ? null : <Face expr={expr} blink={blink} talk={talk} r={r} gaze={gaze}/>}
    </g>
  );
  return (
    <g>
      {far}
      {look?.coat||look?.tie||look?.badge ? <path d={poly([k.neck,k.chest,k.pelvis])} fill="none" stroke={farInk} strokeWidth={w+22} strokeLinecap="round"/>:null}
      {near}
      {look?.skirt ? <path d={`M ${k.pelvis[0]-13} ${k.pelvis[1]-7} L ${k.pelvis[0]+13} ${k.pelvis[1]-7} L ${k.pelvis[0]+42} ${k.pelvis[1]+88} L ${k.pelvis[0]-42} ${k.pelvis[1]+88} Z`} fill={ink} stroke={halo} strokeWidth={3} strokeLinejoin="round"/>:null}
      {foot(0,farInk)}{foot(1,ink)}
      {accent ? <circle cx={k.chest[0] + 4} cy={k.chest[1] + 40} r={9} fill={accent} stroke={ink} strokeWidth={3} /> : null}
      {head}
      {held}
      {/* manos: puntos de tinta para que se lean los gestos */}
      {k.arms.map((a, i) => <circle key={i} cx={a.hd[0]} cy={a.hd[1]} r={12} fill={i ? ink : farInk} />)}
    </g>
  );
};
