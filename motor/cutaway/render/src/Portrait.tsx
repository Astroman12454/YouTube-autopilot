/** La foto del contacto en los rótulos planos del móvil (llamada, avisos, «está escribiendo»): los mismos trazos que la pantalla del móvil 3D (Avatar.ts, 25-12-2026). */
import React from "react";
import { portrait } from "./Avatar";

export const Portrait: React.FC<{ who: string; x: number; y: number; r: number; coon?: boolean; rim?: string }> = ({ who, x, y, r, coon, rim = "#141a33" }) => {
  const id = `foto-${who.replace(/[^A-Za-z0-9]/g, "")}-${Math.round(x)}-${Math.round(y)}`;
  return <g transform={`translate(${x},${y}) scale(${r / 100})`}><clipPath id={id}><circle r={100} /></clipPath>
    <g clipPath={`url(#${id})`} strokeLinejoin="round" strokeLinecap="round">{portrait(who, coon).map((s, i) => <path key={i} d={s.d} fill={s.fill ?? "none"} stroke={s.stroke} strokeWidth={s.w} />)}</g>
    <circle r={100} fill="none" stroke={rim} strokeWidth={9} /></g>;
};
