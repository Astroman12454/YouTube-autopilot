/**
 * Estilo «stickman_2d»: figuras de palo de trazo grueso sobre el decorado apagado (look de explicador sin rostro).
 * Reutiliza la cinemática de Actor (solve) para que todas las acciones existentes (andar, coger, escribir…) sigan
 * funcionando sin cambios: solo cambia cómo se dibuja el cuerpo. Se activa con <StickCtx.Provider value>.
 */
import React from "react";

export const StickCtx = React.createContext(false);
export const useStick = () => React.useContext(StickCtx);

/** Filtro del fotograma completo: decorado desaturado y aclarado, como papel; la tinta negra se mantiene. */
export const STICK_FILTER = "grayscale(0.82) sepia(0.18) contrast(0.82) brightness(1.18)";

const INK = "#111214";
const HALO = "#f4efe4";
const FAR = "#4b4e54";

type Pt = [number, number];
export type StickJoints = {
  pelvis: Pt; chest: Pt; neck: Pt; headC: Pt;
  legs: { hip: Pt; knee: Pt; foot: Pt }[];
  arms: { s: Pt; el: Pt; hd: Pt }[];
};
export type StickExpr = "neutral" | "focused" | "nervous" | "relieved" | "surprised";

const poly = (pts: Pt[]) => pts.map((p, i) => `${i ? "L" : "M"} ${p[0]} ${p[1]}`).join(" ");

/** Cara mínima: dos puntos y una línea de boca que cambia con la expresión; mira hacia +x. */
const Face: React.FC<{ expr: StickExpr; blink: number; talk: number; r: number }> = ({ expr, blink, talk, r }) => {
  const ey = -r * 0.12, ex = r * 0.28;
  const eh = Math.max(1.5, 7 * (1 - blink));
  const curve = expr === "relieved" ? 8 : expr === "nervous" ? -6 : expr === "focused" ? -2 : 0;
  const open = expr === "surprised" ? 10 : talk > 0 ? 4 + 6 * Math.abs(Math.sin(talk)) : 0;
  const my = r * 0.38, mx = r * 0.32;
  return (
    <g>
      <ellipse cx={ex - 7} cy={ey} rx={5} ry={eh} fill={INK} />
      <ellipse cx={ex + 15} cy={ey} rx={5} ry={eh} fill={INK} />
      {open > 0
        ? <ellipse cx={mx + 2} cy={my} rx={7} ry={open / 2 + 2} fill={INK} />
        : <path d={`M ${mx - 10} ${my} Q ${mx + 2} ${my + curve} ${mx + 14} ${my}`} fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />}
      {expr === "nervous" ? <path d={`M ${-r * 0.55} ${-r * 0.45} q 4 10 0 16`} fill="none" stroke="#6fa4c9" strokeWidth={4} strokeLinecap="round" /> : null}
    </g>
  );
};

/** Cuerpo de palo con halo claro (se lee sobre fondos oscuros y claros). Coordenadas locales: pies en y=0. */
export const StickBody: React.FC<{
  k: StickJoints; expr?: StickExpr; blink?: number; talk?: number; held?: React.ReactNode;
  headTilt?: number; accent?: string | null; hat?: boolean;
  faceless?: boolean;   // persona no condenada / testigo: cabeza negra sin rasgos (regla editorial de siluetas)
}> = ({ k, expr = "neutral", blink = 0, talk = 0, held, headTilt = 0, accent, hat, faceless }) => {
  const r = 50;
  const w = 18;
  const limb = (pts: Pt[], key: string, width = w) => <path key={key} d={poly(pts)} fill="none" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />;
  const leg = (i: number) => [k.legs[i].hip, k.legs[i].knee, k.legs[i].foot];
  const arm = (i: number) => [k.arms[i].s, k.arms[i].el, k.arms[i].hd];
  // capas: miembros lejanos (gris oscuro, con halo) → torso y miembros cercanos (tinta, con halo)
  const far = (
    <g fill="none">
      <g stroke={HALO}>{limb(leg(0), "lfh", w + 10)}{limb(arm(0), "afh", w + 10)}</g>
      <g stroke={FAR}>{limb(leg(0), "lf")}{limb(arm(0), "af")}</g>
    </g>
  );
  const near = (
    <g fill="none">
      <g stroke={HALO}>{limb([k.pelvis, k.chest, k.neck], "th", w + 12)}{limb(leg(1), "lnh", w + 10)}{limb(arm(1), "anh", w + 10)}</g>
      <g stroke={INK}>{limb([k.pelvis, k.chest, k.neck], "t", w + 2)}{limb(leg(1), "ln")}{limb(arm(1), "an")}</g>
    </g>
  );
  const head = (
    <g transform={`translate(${k.headC[0]} ${k.headC[1]}) rotate(${headTilt})`}>
      <circle r={r + 6} fill={HALO} />
      <circle r={r} fill={faceless ? INK : "#fbf8f1"} stroke={INK} strokeWidth={10} />
      {hat ? <path d={`M ${-r - 14} ${-r * 0.5} L ${r + 14} ${-r * 0.5} M ${-r * 0.7} ${-r * 0.5} L ${-r * 0.6} ${-r * 1.15} L ${r * 0.6} ${-r * 1.15} L ${r * 0.7} ${-r * 0.5}`}
        fill={INK} stroke={INK} strokeWidth={10} strokeLinejoin="round" /> : null}
      {faceless ? null : <Face expr={expr} blink={blink} talk={talk} r={r} />}
    </g>
  );
  return (
    <g>
      {far}
      {near}
      {accent ? <circle cx={k.chest[0] + 4} cy={k.chest[1] + 40} r={9} fill={accent} stroke={INK} strokeWidth={3} /> : null}
      {head}
      {held}
      {/* manos: puntos de tinta para que se lean los gestos */}
      {k.arms.map((a, i) => <circle key={i} cx={a.hd[0]} cy={a.hd[1]} r={12} fill={i ? INK : FAR} />)}
    </g>
  );
};
