// Estructuras y objetos adicionales (vista lateral). (0,0) = punto de apoyo inferior central, salvo los de tramo
// (puentes, pista, pasarela, cable, cadena, manguera), que van de (0,0) a (dx,dy) con `to`.
import React from "react";

const INK = "#121418";
const st = { stroke: INK, strokeWidth: 4, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const lit = (on: boolean) => (on ? "#ffe9a8" : "#2a3442");

export const PROPS2 = [
  // tramos
  "bridge_truss", "bridge_suspension", "runway", "walkway", "cable", "chain", "hose",
  // estructuras
  "dam", "reactor", "cooling_tower", "control_tower", "radar", "silo", "headframe", "house", "school", "factory", "refinery_tower",
  "storage_tank", "lighthouse", "crane", "iceberg", "ice_floe", "drill_pipe",
  // objetos
  "bomb", "parachute", "console", "stretcher", "seat", "wheel", "suitcase", "campfire", "cactus", "palm", "jungle_tree", "fence",
  "sandbags", "buoy", "anchor", "life_jacket", "radio", "oxygen_mask", "hazard_sign", "gas_cylinder", "cart", "dune", "rock_pillar", "seat_row", "candy_bag", "jerrycan", "hut", "moon", "earth", "co2_box", "cm_capsule", "shark", "torpedo",
] as const;

export const Prop2: React.FC<{ type: string; c?: string; t: number; dx: number; dy: number; label?: string }> = ({ type, c, t, dx, dy, label }) => {
  const len = Math.hypot(dx, dy) || 1;
  const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
  const span = (node: React.ReactNode) => <g transform={`rotate(${ang})`}>{node}</g>;
  switch (type) {
    // ------------------------------------------------------------------ tramos
    case "bridge_truss": {
      const n = Math.max(3, Math.round(len / 120)); const w = len / n;
      return span(<g><rect x={0} y={-16} width={len} height={22} fill={c ?? "#7a838e"} {...st} />
        <path d={`M 0 -16 ${[...Array(n)].map((_, i) => `L ${i * w + w / 2} -130 L ${(i + 1) * w} -16`).join(" ")}`} fill="none" stroke={c ?? "#5a646e"} strokeWidth={10} strokeLinejoin="round" />
        <line x1={w / 2} y1={-130} x2={len - w / 2} y2={-130} stroke={c ?? "#5a646e"} strokeWidth={10} /></g>);
    }
    case "bridge_suspension": {
      const tw = 300;
      return span(<g><rect x={0} y={-16} width={len} height={22} fill={c ?? "#7a838e"} {...st} />
        {[len * 0.2, len * 0.8].map((x) => <rect key={x} x={x - 14} y={-16 - tw} width={28} height={tw + 120} fill={c ?? "#c0392b"} {...st} />)}
        <path d={`M 0 -40 Q ${len * 0.1} ${-16 - tw * 0.6} ${len * 0.2} ${-16 - tw} Q ${len * 0.5} -30 ${len * 0.8} ${-16 - tw} Q ${len * 0.9} ${-16 - tw * 0.6} ${len} -40`} fill="none" stroke={INK} strokeWidth={7} />
        {[...Array(15)].map((_, i) => { const x = len * (0.22 + i * 0.04); const k = (x - len * 0.5) / (len * 0.3); const y = -30 - (tw - 14) * k * k; return <line key={i} x1={x} y1={y} x2={x} y2={-16} stroke={INK} strokeWidth={2} />; })}</g>);
    }
    case "runway": return span(<g><rect x={0} y={-10} width={len} height={14} fill={c ?? "#3a3c40"} {...st} />
      {[...Array(Math.floor(len / 80))].map((_, i) => <circle key={i} cx={40 + i * 80} cy={-14} r={5} fill={Math.floor(t * 4 + i) % 6 === 0 ? "#fff6c8" : "#ffcf5a"} />)}</g>);
    case "walkway": return span(<g>{[len * 0.15, len * 0.5, len * 0.85].map((x) => <line key={x} x1={x} y1={-24} x2={x} y2={-400} stroke={INK} strokeWidth={4} />)}
      <rect x={0} y={-24} width={len} height={24} fill={c ?? "#8e8c86"} {...st} /><line x1={0} y1={-70} x2={len} y2={-70} stroke={INK} strokeWidth={4} />
      {[...Array(Math.floor(len / 40))].map((_, i) => <line key={i} x1={20 + i * 40} y1={-24} x2={20 + i * 40} y2={-70} stroke={INK} strokeWidth={2} />)}</g>);
    case "cable": return <path d={`M 0 0 Q ${dx / 2} ${dy / 2 + 30} ${dx} ${dy}`} fill="none" stroke={c ?? "#1c1e22"} strokeWidth={9} strokeLinecap="round" />;
    case "hose": return <path d={`M 0 0 Q ${dx / 2} ${dy / 2 + 60} ${dx} ${dy}`} fill="none" stroke={c ?? "#c0392b"} strokeWidth={14} strokeLinecap="round" />;
    case "chain": return span(<g>{[...Array(Math.max(1, Math.floor(len / 26)))].map((_, i) => <ellipse key={i} cx={13 + i * 26} cy={0} rx={15} ry={i % 2 ? 4 : 9} fill="none" stroke={c ?? "#7a838e"} strokeWidth={5} />)}</g>);
    // ------------------------------------------------------------------ estructuras
    case "dam": return <g><path d="M -60 0 L -40 -520 L 40 -520 L 180 0 Z" fill={c ?? "#a8a49a"} {...st} />{[...Array(6)].map((_, i) => <line key={i} x1={-55 + i * 4} y1={-80 - i * 80} x2={30 + i * 26} y2={-80 - i * 80} stroke={INK} strokeWidth={2} opacity={0.4} />)}<rect x={-46} y={-540} width={92} height={22} fill="#7a7870" {...st} /></g>;
    case "reactor": {
      const glow = 0.5 + 0.5 * Math.sin(t * 3);
      return <g><rect x={-170} y={-380} width={340} height={380} fill={c ?? "#8e8c86"} {...st} />
        <path d="M -110 -40 L -110 -300 Q 0 -360 110 -300 L 110 -40 Z" fill="#5a646e" {...st} />
        <rect x={-80} y={-260} width={160} height={200} rx={20} fill="#2a2e34" {...st} />
        <rect x={-70} y={-250} width={140} height={180} rx={14} fill="#4ad8ff" opacity={0.25 + 0.35 * glow} />
        {[-50, -25, 0, 25, 50].map((x, i) => <rect key={x} x={x - 6} y={-340 + (i % 2) * 30} width={12} height={180} fill="#9aa3ae" {...st} strokeWidth={2} />)}
        <rect x={-170} y={-400} width={340} height={24} fill="#6a6860" {...st} /></g>;
    }
    case "cooling_tower": return <path d="M -150 0 Q -90 -200 -110 -420 L 110 -420 Q 90 -200 150 0 Z" fill={c ?? "#c8c6be"} {...st} />;
    case "control_tower": return <g><rect x={-30} y={-360} width={60} height={360} fill={c ?? "#d8dce0"} {...st} /><path d="M -90 -360 L 90 -360 L 70 -440 L -70 -440 Z" fill="#20303f" {...st} /><rect x={-80} y={-460} width={160} height={22} fill={c ?? "#d8dce0"} {...st} /><line x1={0} y1={-460} x2={0} y2={-520} stroke={INK} strokeWidth={4} /></g>;
    case "radar": return <g><path d="M -40 0 L 0 -160 L 40 0 Z" fill="none" stroke={INK} strokeWidth={6} /><g transform={`translate(0,-170) scale(${Math.cos(t * 1.8)},1)`}><path d="M -90 -60 Q 0 30 90 -60" fill={c ?? "#e8eaee"} {...st} /><line x1={0} y1={-20} x2={0} y2={-80} stroke={INK} strokeWidth={4} /></g></g>;
    case "silo": return <g><rect x={-80} y={0} width={160} height={560} fill="#3a3c40" {...st} /><rect x={-60} y={0} width={120} height={540} fill="#1c1e22" /><rect x={-110} y={-20} width={220} height={24} fill={c ?? "#8e8c86"} {...st} /></g>;
    case "headframe": return <g><path d="M -90 0 L -30 -420 L 30 -420 L 90 0" fill="none" stroke={c ?? "#5a646e"} strokeWidth={10} />{[...Array(5)].map((_, i) => <line key={i} x1={-80 + i * 12} y1={-60 - i * 80} x2={80 - i * 12} y2={-60 - i * 80} stroke={c ?? "#5a646e"} strokeWidth={6} />)}<circle cx={0} cy={-430} r={40} fill="none" stroke={INK} strokeWidth={8} /><line x1={0} y1={-430} x2={0} y2={0} stroke={INK} strokeWidth={3} /></g>;
    case "house": return <g><rect x={-110} y={-150} width={220} height={150} fill={c ?? "#e8dcc8"} {...st} /><path d="M -130 -150 L 0 -250 L 130 -150 Z" fill="#8a3a2a" {...st} /><rect x={-80} y={-110} width={50} height={44} fill={lit(false)} {...st} /><rect x={30} y={-90} width={50} height={90} fill="#6a4a2a" {...st} /></g>;
    case "school": return <g><rect x={-260} y={-220} width={520} height={220} fill={c ?? "#b0503a"} {...st} />{[0, 1].map((r) => [...Array(6)].map((_, i) => <rect key={`${r}${i}`} x={-230 + i * 80} y={-190 + r * 90} width={50} height={56} fill={lit(false)} {...st} strokeWidth={3} />))}<path d="M -280 -220 L 280 -220 L 260 -250 L -260 -250 Z" fill="#5a646e" {...st} /></g>;
    case "factory": return <g><path d="M -300 0 L -300 -200 L -200 -260 L -200 -200 L -100 -260 L -100 -200 L 0 -260 L 0 -200 L 200 -200 L 200 0 Z" fill={c ?? "#8e8c86"} {...st} /><rect x={120} y={-440} width={50} height={240} fill="#6a6860" {...st} /></g>;
    case "refinery_tower": return <g><rect x={-50} y={-520} width={100} height={520} rx={40} fill={c ?? "#c8ccd0"} {...st} />{[...Array(6)].map((_, i) => <line key={i} x1={-50} y1={-80 - i * 80} x2={50} y2={-80 - i * 80} stroke={INK} strokeWidth={3} />)}<path d="M 50 -460 L 110 -460 L 110 0" fill="none" stroke="#7a838e" strokeWidth={10} /><line x1={-50} y1={-560} x2={-50} y2={-520} stroke={INK} strokeWidth={4} /></g>;
    case "storage_tank": return <g><rect x={-170} y={-180} width={340} height={180} fill={c ?? "#e8eaee"} {...st} /><path d="M -170 -180 Q 0 -230 170 -180" fill={c ?? "#e8eaee"} {...st} />{[1, 2, 3].map((k) => <line key={k} x1={-170} y1={-k * 45} x2={170} y2={-k * 45} stroke={INK} strokeWidth={2} opacity={0.4} />)}</g>;
    case "lighthouse": return <g><path d="M -60 0 L -36 -380 L 36 -380 L 60 0 Z" fill="#f4f4f0" {...st} />{[0, 1, 2].map((i) => <path key={i} d={`M ${-58 + i * 8} ${-60 - i * 110} L ${58 - i * 8} ${-60 - i * 110} L ${55 - i * 8} ${-110 - i * 110} L ${-55 + i * 8} ${-110 - i * 110} Z`} fill={c ?? "#c0392b"} />)}<rect x={-44} y={-440} width={88} height={60} fill="#20303f" {...st} /><path d="M -50 -440 L 0 -480 L 50 -440 Z" fill={c ?? "#c0392b"} {...st} /><path d={`M 0 -410 L ${600 * Math.cos(t)} ${-410 - 60} L ${600 * Math.cos(t)} ${-410 + 60} Z`} fill="#fff6c8" opacity={0.25} /></g>;
    case "crane": return <g><path d="M -40 0 L 0 -520 L 40 0" fill="none" stroke={c ?? "#e8b21a"} strokeWidth={10} /><line x1={-160} y1={-520} x2={420} y2={-520} stroke={c ?? "#e8b21a"} strokeWidth={14} /><line x1={360} y1={-520} x2={360} y2={-200} stroke={INK} strokeWidth={3} /><rect x={-170} y={-540} width={60} height={60} fill="#5a646e" {...st} /></g>;
    case "iceberg": return <g><path d="M -200 0 L -150 -160 L -60 -230 L 30 -170 L 120 -210 L 200 0 Z" fill={c ?? "#eaf6fb"} {...st} /><path d="M -200 0 L 200 0 L 300 260 L 80 520 L -260 420 L -330 160 Z" fill="#a6d2e6" opacity={0.55} {...st} /></g>;
    case "ice_floe": return <path d="M -200 0 L -180 -22 L 160 -26 L 200 0 L 180 16 L -170 14 Z" fill={c ?? "#eef6fa"} {...st} />;
    case "drill_pipe": return <g><line x1={0} y1={0} x2={0} y2={Math.max(60, dy || 500)} stroke="#9aa3ae" strokeWidth={14} /><path d={`M -14 ${Math.max(60, dy || 500)} L 14 ${Math.max(60, dy || 500)} L 0 ${Math.max(60, dy || 500) + 30} Z`} fill="#5a646e" {...st} /></g>;
    // ------------------------------------------------------------------ objetos
    case "bomb": return <g transform="translate(0,-180) rotate(90)"><path d="M -40 -32 L 120 -32 Q 170 -28 180 0 Q 170 28 120 32 L -40 32 Z" fill={c ?? "#8e949a"} {...st} /><path d="M -40 -32 L -80 -56 L -80 56 L -40 32 Z" fill="#5a646e" {...st} /></g>;
    case "parachute": return <g transform={`translate(0,${Math.sin(t * 1.4) * 6})`}><path d="M -160 -300 Q 0 -440 160 -300 Q 120 -320 80 -300 Q 40 -320 0 -300 Q -40 -320 -80 -300 Q -120 -320 -160 -300 Z" fill={c ?? "#e8eaee"} {...st} />{[-160, -80, 0, 80, 160].map((x) => <line key={x} x1={x} y1={-300} x2={0} y2={-40} stroke={INK} strokeWidth={2} />)}</g>;
    case "console": return <g><path d="M -140 0 L -140 -110 L -110 -170 L 140 -170 L 140 0 Z" fill={c ?? "#5a646e"} {...st} /><rect x={-100} y={-160} width={200} height={110} rx={8} fill="#0d1a12" {...st} />
      <circle cx={0} cy={-105} r={46} fill="none" stroke="#3aff8a" strokeWidth={2} opacity={0.6} /><line x1={0} y1={-105} x2={46 * Math.cos(t * 2)} y2={-105 + 46 * Math.sin(t * 2)} stroke="#3aff8a" strokeWidth={3} />
      {label ? <text x={0} y={-62} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={20} fill={Math.floor(t * 3) % 2 ? "#ff4a3a" : "#ffd23a"}>{label}</text> : null}
      {[...Array(6)].map((_, i) => <circle key={i} cx={-110 + i * 44} cy={-24} r={8} fill={["#ff4a3a", "#ffd23a", "#3aff8a"][i % 3]} />)}</g>;
    case "stretcher": return <g><rect x={-120} y={-50} width={240} height={20} rx={8} fill={c ?? "#e8eaee"} {...st} /><line x1={-140} y1={-40} x2={140} y2={-40} stroke={INK} strokeWidth={6} /><line x1={-90} y1={-30} x2={-90} y2={0} {...st} /><line x1={90} y1={-30} x2={90} y2={0} {...st} /></g>;
    case "seat": return <g><path d="M -40 0 L -40 -60 L 40 -60 L 40 0 M -40 -60 L -60 -170 L -20 -170 L 0 -60" fill={c ?? "#2e4a7a"} {...st} /><line x1={-40} y1={-90} x2={40} y2={-60} stroke="#d8a21a" strokeWidth={4} /></g>;
    case "wheel": return <g transform={`translate(0,-60) rotate(${t * 120})`}><circle r={60} fill={c ?? "#5a646e"} {...st} /><circle r={70} fill="none" stroke={INK} strokeWidth={6} /><circle r={14} fill={INK} />{[0, 60, 120].map((a) => <line key={a} x1={-50 * Math.cos(a * Math.PI / 180)} y1={-50 * Math.sin(a * Math.PI / 180)} x2={50 * Math.cos(a * Math.PI / 180)} y2={50 * Math.sin(a * Math.PI / 180)} stroke={INK} strokeWidth={3} />)}</g>;
    case "suitcase": return <g><rect x={-50} y={-80} width={100} height={80} rx={8} fill={c ?? "#7a3a2a"} {...st} /><path d="M -18 -80 L -18 -98 L 18 -98 L 18 -80" fill="none" {...st} /></g>;
    case "campfire": return <g>{[-30, 0, 30].map((x, i) => <line key={i} x1={x - 30} y1={-6} x2={x + 30} y2={-18 + i * 6} stroke="#5a3a20" strokeWidth={10} strokeLinecap="round" />)}{[...Array(5)].map((_, i) => { const h = 50 + 25 * Math.sin(t * 14 + i * 2); return <path key={i} d={`M ${-30 + i * 15} -10 q -12 ${-h / 2} 4 ${-h} q 14 ${h / 2} 0 ${h} Z`} fill={i % 2 ? "#ff8a1a" : "#ffd23a"} />; })}</g>;
    case "cactus": return <g fill={c ?? "#3a7a3a"} {...st}><rect x={-20} y={-220} width={40} height={220} rx={20} /><path d="M -20 -110 L -60 -110 L -60 -170" fill="none" stroke={c ?? "#3a7a3a"} strokeWidth={26} strokeLinecap="round" /><path d="M 20 -140 L 56 -140 L 56 -190" fill="none" stroke={c ?? "#3a7a3a"} strokeWidth={26} strokeLinecap="round" /></g>;
    case "palm": return <g><path d={`M 0 0 Q 20 -150 ${10 + Math.sin(t) * 4} -300`} fill="none" stroke="#7a5232" strokeWidth={18} />{[-150, -100, -40, 30, 90, 140].map((a, i) => <path key={i} transform={`translate(${10 + Math.sin(t) * 4},-300) rotate(${a + Math.sin(t * 1.3 + i) * 4})`} d="M 0 0 Q 50 -40 120 -10 Q 60 -20 0 0 Z" fill={c ?? "#3a7a3a"} {...st} strokeWidth={3} />)}</g>;
    case "jungle_tree": return <g><rect x={-18} y={-300} width={36} height={300} fill="#4a3220" {...st} />{[[-90, -330, 90], [60, -360, 100], [-20, -420, 110], [90, -290, 70], [-110, -260, 60]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={c ?? ["#1f5a2a", "#2a6a32", "#245e2c"][i % 3]} {...st} />)}<path d="M -60 -260 Q -70 -150 -50 -60 M 40 -300 Q 60 -180 50 -80" fill="none" stroke="#2a4a1a" strokeWidth={4} /></g>;
    case "fence": return <g>{[...Array(6)].map((_, i) => <rect key={i} x={-150 + i * 60} y={-120} width={14} height={120} fill={c ?? "#8a5a2e"} {...st} strokeWidth={3} />)}<line x1={-160} y1={-90} x2={170} y2={-90} stroke={INK} strokeWidth={4} /><line x1={-160} y1={-40} x2={170} y2={-40} stroke={INK} strokeWidth={4} /></g>;
    case "sandbags": return <g>{[[-80, 0], [0, 0], [80, 0], [-40, -40], [40, -40]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y - 20} rx={44} ry={22} fill={c ?? "#c9a872"} {...st} />)}</g>;
    case "buoy": return <g transform={`translate(0,${Math.sin(t * 2) * 6}) rotate(${Math.sin(t * 1.6) * 6})`}><path d="M -40 0 L -20 -120 L 20 -120 L 40 0 Z" fill={c ?? "#e8401a"} {...st} /><rect x={-40} y={-40} width={80} height={16} fill="#fff" /><circle cx={0} cy={-132} r={10} fill={Math.floor(t * 2) % 2 ? "#fff6c8" : "#7a7870"} /></g>;
    case "anchor": return <g fill="none" stroke={c ?? "#3a3c40"} strokeWidth={14} strokeLinecap="round"><line x1={0} y1={-200} x2={0} y2={-20} /><path d="M -80 -70 Q -70 0 0 -10 Q 70 0 80 -70" /><line x1={-40} y1={-170} x2={40} y2={-170} /><circle cx={0} cy={-215} r={14} /></g>;
    case "life_jacket": return <g><path d="M -50 0 L -60 -120 L -20 -150 L -10 -80 L 10 -80 L 20 -150 L 60 -120 L 50 0 Z" fill={c ?? "#f07a1a"} {...st} /><line x1={-50} y1={-40} x2={50} y2={-40} stroke="#d8dce0" strokeWidth={6} /></g>;
    case "radio": return <g><rect x={-60} y={-90} width={120} height={90} rx={8} fill={c ?? "#3a3c40"} {...st} /><circle cx={-25} cy={-45} r={24} fill="#1c1e22" /><rect x={10} y={-70} width={40} height={20} fill="#3aff8a" opacity={0.7} /><line x1={40} y1={-90} x2={70} y2={-170} stroke={INK} strokeWidth={4} /></g>;
    case "oxygen_mask": return <g transform={`rotate(${Math.sin(t * 3) * 10}, 0, -200)`}><line x1={0} y1={-200} x2={0} y2={-50} stroke="#d8dce0" strokeWidth={3} /><path d="M -24 -50 Q 0 -10 24 -50 Z" fill={c ?? "#f2c230"} {...st} /></g>;
    case "hazard_sign": return <g><line x1={0} y1={0} x2={0} y2={-120} {...st} strokeWidth={6} /><path d="M 0 -260 L 80 -120 L -80 -120 Z" fill={c ?? "#f2c230"} {...st} /><circle cx={0} cy={-162} r={8} fill={INK} />{[0, 120, 240].map((a) => <path key={a} transform={`translate(0,-162) rotate(${a})`} d="M -14 -14 A 20 20 0 0 1 14 -14 L 30 -40 A 50 50 0 0 0 -30 -40 Z" fill={INK} />)}</g>;
    case "gas_cylinder": return <g><rect x={-24} y={-150} width={48} height={150} rx={20} fill={c ?? "#3a8a4a"} {...st} /><rect x={-10} y={-168} width={20} height={20} fill="#9aa3ae" {...st} /></g>;
    case "cart": return <g><rect x={-90} y={-90} width={180} height={64} fill={c ?? "#7a5232"} {...st} /><circle cx={-50} cy={-16} r={18} fill={INK} /><circle cx={50} cy={-16} r={18} fill={INK} /><path d="M -80 -90 Q -50 -130 0 -120 Q 50 -130 80 -90" fill="#3a3c40" {...st} /></g>;
    case "dune": return <path d="M -400 0 Q -150 -200 50 -150 Q 200 -120 400 0 Z" fill={c ?? "#d9b27a"} {...st} />;
    case "seat_row": {   // fila de 3 asientos de avión; con chica atada en el del centro salvo label "empty" (Koepcke)
      const seat = (x: number) => <g key={x} transform={`translate(${x},0)`}><path d="M -34 0 L -34 -52 L 34 -52 L 34 0 Z M -34 -52 L -50 -150 L -14 -150 L 2 -52 Z" fill={c ?? "#2e4a7a"} {...st} /></g>;
      const arm = Math.sin(t * 9) * 25;
      return <g>{[-80, 0, 80].map(seat)}<rect x={-118} y={-4} width={236} height={14} rx={6} fill="#5a646e" {...st} />
        {label === "empty" ? null : <g>
          <path d="M -6 -60 L 30 -30 L 70 -40 M 30 -30 L 64 -8" fill="none" stroke="#2a3a5a" strokeWidth={14} strokeLinecap="round" />
          <path d="M -26 -56 L -36 -128" stroke="#e8eaee" strokeWidth={30} strokeLinecap="round" />
          <path d={`M -30 -118 L ${10 + arm * 0.4} ${-160 - arm}`} stroke="#e8eaee" strokeWidth={10} strokeLinecap="round" />
          <path d={`M -36 -118 L ${-80 - arm * 0.4} ${-150 + arm}`} stroke="#e8eaee" strokeWidth={10} strokeLinecap="round" />
          <circle cx={-38} cy={-152} r={20} fill="#f2c9a0" {...st} strokeWidth={3} />
          <path d={`M -58 -158 Q -40 -182 -18 -160 Q ${-8 + Math.sin(t * 12) * 8} -120 ${-14 + Math.sin(t * 11) * 10} -96 Q -30 -140 -58 -158 Z`} fill="#e0b84a" {...st} strokeWidth={3} />
          <line x1={-60} y1={-76} x2={10} y2={-70} stroke="#d8a21a" strokeWidth={6} />
        </g>}</g>;
    }
    case "candy_bag": return <g><path d="M -34 0 L -40 -70 Q -30 -86 -18 -78 L 18 -78 Q 30 -86 40 -70 L 34 0 Z" fill={c ?? "#d63a6a"} {...st} /><path d="M -22 -82 L 0 -98 L 22 -82" fill="none" stroke="#f2c230" strokeWidth={5} />
      {[[-14, -40], [10, -30], [0, -54]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={7} fill={["#ffd23a", "#7ad0ff", "#ffffff"][i]} />)}</g>;
    case "jerrycan": return <g><path d="M -50 0 L -50 -110 L -20 -130 L 50 -130 L 50 0 Z" fill={c ?? "#c0392b"} {...st} /><path d="M -10 -130 L -10 -150 L 30 -150 L 30 -130" fill="none" {...st} strokeWidth={6} />
      <path d="M -36 -100 L 36 -20 M 36 -100 L -36 -20" stroke="#8a2a20" strokeWidth={6} /><rect x={-60} y={-142} width={16} height={22} fill="#3a3c40" {...st} /></g>;
    case "hut": return <g>{[-140, -50, 50, 140].map((x) => <rect key={x} x={x - 8} y={-120} width={16} height={120} fill="#5a3a20" {...st} strokeWidth={3} />)}
      <rect x={-170} y={-140} width={340} height={22} fill="#8a5a2e" {...st} />
      <rect x={-150} y={-270} width={300} height={130} fill="#a06a36" {...st} />{[...Array(9)].map((_, i) => <line key={i} x1={-150 + i * 37} y1={-270} x2={-150 + i * 37} y2={-140} stroke="#5a3a20" strokeWidth={3} />)}
      <rect x={-30} y={-250} width={60} height={110} fill="#2a1a10" {...st} />
      <path d={`M -220 -260 L 0 -380 L 220 -260 Z`} fill={c ?? "#c9a24a"} {...st} />{[...Array(12)].map((_, i) => <line key={i} x1={-200 + i * 36} y1={-262} x2={-192 + i * 32 + Math.sin(t * 2 + i) * 2} y2={-250} stroke="#8a6a2a" strokeWidth={3} />)}
      <path d="M -60 -120 L -110 0 M -30 -120 L -80 0" stroke="#5a3a20" strokeWidth={6} /></g>;
    // USS Indianapolis (10-12-2026): tiburón de perfil (cola que bate, mira a la derecha; facing con escala negativa) y torpedo con estela
    case "shark": { const w = Math.sin(t * 7) * 14, bob = Math.sin(t * 2.2) * 4, col = c ?? "#6f7f8c";
      return <g transform={`translate(0 ${bob})`}>
        <g transform={`rotate(${w} -100 0)`}><path d="M -100 0 L -150 -46 L -130 0 L -150 42 Z" fill={col} {...st} /></g>
        <path d="M -108 0 Q -60 -40 40 -28 Q 96 -20 124 2 Q 92 18 40 22 Q -40 30 -108 0 Z" fill={col} {...st} />
        <path d="M -60 12 Q 0 26 90 14 Q 60 22 40 22 Q -30 28 -60 12 Z" fill="#dfe6ec" />
        <path d="M -14 -30 L 8 -80 L 40 -27 Z" fill={col} {...st} /><path d="M 20 16 L -4 48 L 44 20 Z" fill={col} {...st} />
        {[0, 8, 16].map((x) => <path key={x} d={`M ${58 + x} -12 Q ${54 + x} 0 ${58 + x} 10`} stroke="#3a4650" strokeWidth={3} fill="none" />)}
        <circle cx={96} cy={-6} r={4} fill="#111" /><path d="M 100 8 Q 112 10 120 4" stroke="#3a4650" strokeWidth={3} fill="none" />
      </g>; }
    case "torpedo": return <g>
        {Array.from({ length: 9 }, (_, i) => { const k = ((t * 3 + i / 9) % 1); return <circle key={i} cx={-70 - k * 260} cy={Math.sin(i * 2.3) * 8} r={4 + k * 10} fill="#e8f4fa" opacity={0.75 * (1 - k)} />; })}
        <path d="M -64 -9 L 46 -9 Q 72 0 46 9 L -64 9 Z" fill={c ?? "#3a3f45"} {...st} /><rect x={-74} y={-14} width={10} height={28} rx={3} fill="#2a2e33" />
        <path d="M 30 -9 L 30 9" stroke="#c9a227" strokeWidth={4} /></g>;
    case "moon": return <g><circle cx={0} cy={-200} r={200} fill={c ?? "#b8bcc4"} {...st} />{[[-60, -260, 38], [70, -150, 26], [-20, -110, 18], [60, -300, 22], [-110, -170, 16]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#8a9098" opacity={0.8} />)}
      <path d="M 60 -390 A 200 200 0 0 1 60 -10 A 230 230 0 0 0 60 -390 Z" fill="#000" opacity={0.25} /></g>;
    case "earth": return <g><circle cx={0} cy={-200} r={200} fill={c ?? "#2e6da4"} {...st} />
      <path d="M -120 -300 Q -60 -340 -10 -290 Q 20 -250 -40 -220 Q -90 -200 -130 -240 Z M 40 -160 Q 110 -190 140 -120 Q 120 -60 60 -70 Q 20 -110 40 -160 Z" fill="#3a9a4a" />
      {[0, 1, 2].map((i) => <path key={i} d={`M ${-160 + i * 60 + Math.sin(t * 0.3 + i) * 10} ${-330 + i * 90} q 60 -20 120 0`} stroke="#ffffff" strokeWidth={10} fill="none" opacity={0.7} strokeLinecap="round" />)}</g>;
    case "co2_box": return <g>   {/* «el buzón»: filtro cuadrado del módulo de mando metido en un agujero redondo con bolsas de plástico, cartón y cinta americana */}
      <rect x={-60} y={-120} width={120} height={120} fill={c ?? "#c8ccd2"} {...st} /><rect x={-48} y={-108} width={96} height={96} fill="#e8e8e0" />
      {[-30, 0, 30].map((x) => <line key={x} x1={x} y1={-108} x2={x} y2={-12} stroke="#b0b0a8" strokeWidth={3} />)}
      <path d="M -70 -90 L 70 -100 M -72 -40 L 72 -30" stroke="#9aa3ae" strokeWidth={18} opacity={0.95} /><path d="M -70 -90 L 70 -100 M -72 -40 L 72 -30" stroke="#c8ccd2" strokeWidth={4} opacity={0.6} />
      <path d={`M 60 -60 Q 120 ${-60 + Math.sin(t * 2) * 6} 150 -20 L 170 40`} fill="none" stroke="#3a4048" strokeWidth={22} strokeLinecap="round" />
      <path d="M -60 -120 Q 0 -160 60 -120" fill="none" stroke="#ffffff" strokeWidth={4} opacity={0.6} /></g>;
    case "cm_capsule": return <g>   {/* módulo de mando amerizado: cono con su escudo térmico y la escotilla; (0,0) = línea de flotación */}
      <path d="M -110 0 L -40 -130 L 40 -130 L 110 0 Z" fill={c ?? "#e8ecf0"} {...st} /><rect x={-116} y={-6} width={232} height={22} rx={8} fill="#6a4a2a" {...st} />
      <rect x={-18} y={-100} width={36} height={44} rx={4} fill="#2a3442" {...st} /><circle cx={-60} cy={-50} r={8} fill="#7ad0ff" {...st} strokeWidth={2} /></g>;
    case "rock_pillar": return <path d="M -70 0 L -60 -260 L -30 -320 L 20 -330 L 60 -280 L 70 0 Z" fill={c ?? "#8c7a62"} {...st} />;
    default: return null;
  }
};
