import React from "react";
import { PropSpec } from "./types";
import { Prop2 } from "./Props2";
import { LottieProp } from "./LottieProp";

const INK = "#121418";
const st = { stroke: INK, strokeWidth: 4, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

/** Objetos sencillos en vista lateral; (0,0) = punto de apoyo inferior central. `to` solo lo usan cuerda, tubo y viga. */
export const Prop: React.FC<{ p: PropSpec; t: number; dx?: number; dy?: number }> = ({ p, t, dx = 0, dy = 0 }) => {
  const c = p.color;
  switch (p.type) {
    case "lottie": return p.src ? <LottieProp src={p.src} size={p.size} loop={p.loop} speed={p.speed} /> : null;
    case "rope": case "pipe": case "beam": {
      const w = p.type === "rope" ? 6 : p.type === "pipe" ? 22 : 30;
      const col = c ?? (p.type === "rope" ? "#e8c04a" : p.type === "pipe" ? "#7a838e" : "#8a5a2e");
      const sag = p.type === "rope" ? 40 : 0;
      return <path d={`M 0 0 Q ${dx / 2} ${dy / 2 + sag} ${dx} ${dy}`} fill="none" stroke={col} strokeWidth={w} strokeLinecap="round" />;
    }
    case "lamp": return <g><circle cx={0} cy={-20} r={90} fill="#ffe9a0" opacity={0.18} /><rect x={-10} y={-34} width={20} height={34} rx={5} fill="#d8a21a" {...st} /><circle cx={0} cy={-22} r={8} fill="#fff6c8" /></g>;
    case "tank": return <g><rect x={-16} y={-90} width={32} height={90} rx={14} fill={c ?? "#e8eaee"} {...st} /><rect x={-6} y={-102} width={12} height={14} fill={INK} /></g>;
    case "crate": return <g><rect x={-50} y={-100} width={100} height={100} fill={c ?? "#9a6a3a"} {...st} /><path d="M -50 -100 L 50 0 M 50 -100 L -50 0" {...st} /></g>;
    case "barrel": return <g><rect x={-34} y={-96} width={68} height={96} rx={10} fill={c ?? "#2e6da4"} {...st} /><line x1={-34} y1={-64} x2={34} y2={-64} {...st} /><line x1={-34} y1={-32} x2={34} y2={-32} {...st} /></g>;
    case "life_ring": return <g transform={`rotate(${Math.sin(t * 2) * 8})`}><circle cx={0} cy={-36} r={34} fill="none" stroke="#f07a1a" strokeWidth={18} /><circle cx={0} cy={-36} r={34} fill="none" stroke="#fff" strokeWidth={18} strokeDasharray="18 35" /></g>;
    case "flag": return <g><line x1={0} y1={0} x2={0} y2={-180} {...st} strokeWidth={6} /><path d={`M 0 -180 Q 40 ${-186 + Math.sin(t * 5) * 8} 90 -172 L 90 -122 Q 40 ${-130 + Math.sin(t * 5 + 1) * 8} 0 -130 Z`} fill={c ?? "#c0392b"} {...st} /></g>;
    case "pole": return <line x1={0} y1={0} x2={0} y2={-260} {...st} strokeWidth={10} />;
    case "sign": return <g><line x1={0} y1={0} x2={0} y2={-150} {...st} strokeWidth={6} /><rect x={-70} y={-220} width={140} height={80} rx={8} fill={c ?? "#e8c04a"} {...st} /></g>;
    case "boulder": return <path d="M -80 0 Q -100 -70 -30 -95 Q 50 -110 85 -50 Q 100 -10 70 0 Z" fill={c ?? "#5a5c60"} {...st} />;
    case "debris": case "rubble": return <g>{[...Array(p.type === "rubble" ? 9 : 5)].map((_, i) => <path key={i} d={`M ${-90 + i * 22} 0 l ${10 + (i % 3) * 8} ${-30 - (i % 4) * 14} l ${18} ${8} l ${4} ${22 + (i % 2) * 6} Z`} fill={c ?? (i % 2 ? "#7a7870" : "#5a5852")} {...st} />)}</g>;
    case "tree": return <g><rect x={-10} y={-110} width={20} height={110} fill="#5a3a20" {...st} /><circle cx={0} cy={-150} r={70} fill={c ?? "#3a6a32"} {...st} /></g>;
    case "pine": return <g><rect x={-8} y={-40} width={16} height={40} fill="#5a3a20" {...st} /><path d="M 0 -260 L 60 -120 L 30 -120 L 80 -40 L -80 -40 L -30 -120 L -60 -120 Z" fill={c ?? "#2a4a34"} {...st} /></g>;
    case "door": return <g><rect x={-50} y={-210} width={100} height={210} fill={c ?? "#6a4a2a"} {...st} /><circle cx={30} cy={-100} r={6} fill="#d8a21a" /></g>;
    case "ladder": return <g><line x1={-30} y1={0} x2={-30} y2={-300} {...st} strokeWidth={8} /><line x1={30} y1={0} x2={30} y2={-300} {...st} strokeWidth={8} />{[...Array(7)].map((_, i) => <line key={i} x1={-30} y1={-30 - i * 40} x2={30} y2={-30 - i * 40} {...st} />)}</g>;
    case "tent": return <path d="M -110 0 L 0 -130 L 110 0 Z M 0 -130 L 0 0" fill={c ?? "#e07a2a"} {...st} />;
    default: return <Prop2 type={p.type} c={c} t={t} dx={dx} dy={dy} label={p.label} />;
  }
};
