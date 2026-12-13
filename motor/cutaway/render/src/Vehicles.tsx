import React from "react";
import { VehicleSpec } from "./types";
import { rand } from "./util";
import { COLOR2, FIRE2, LEN2, Vehicle2 } from "./Vehicles2";

/** Vehículos en vista lateral, centrados en (0,0) y mirando a +x. Tamaños en px a escala 1. */
const INK = "#121418";
const st = { stroke: INK, strokeWidth: 4, strokeLinejoin: "round" as const };

const windows = (x0: number, x1: number, y: number, step: number, r: number, lit: boolean) => {
  const out: React.ReactNode[] = [];
  for (let x = x0, i = 0; x <= x1; x += step, i++) out.push(<rect key={i} x={x} y={y - r} width={r * 1.5} height={r * 2} rx={r * 0.7} fill={lit ? "#ffe9a8" : "#2a3442"} />);
  return out;
};

const Airliner: React.FC<{ c: string; lit: boolean }> = ({ c, lit }) => (
  <g>
    <path d="M -300 -8 L -330 -120 L -270 -120 L -200 -30 Z" fill={c} {...st} />
    <path d="M -290 -20 L -350 -30 L -340 -14 L -270 -6 Z" fill="#d7dde4" {...st} />
    <path d="M -320 10 Q -330 -40 -250 -44 L 250 -44 Q 330 -40 340 6 Q 320 40 250 42 L -250 42 Q -310 40 -320 10 Z" fill="#eef2f6" {...st} />
    <path d="M -318 14 L 336 14 Q 320 40 250 42 L -250 42 Q -310 40 -318 14 Z" fill="#c4ccd6" stroke="none" />
    <path d="M 270 -26 Q 310 -24 326 -6 L 290 -6 Z" fill="#20303f" />
    {windows(-230, 240, -16, 26, 7, lit)}
    <path d="M -40 10 L 70 10 L -10 70 L -60 70 Z" fill="#cfd6de" {...st} />
    <rect x={-30} y={34} width={90} height={30} rx={14} fill="#9aa3ae" {...st} />
    <rect x={-250} y={-48} width={500} height={10} fill={c} opacity={0.85} />
  </g>
);

const SmallPlane: React.FC<{ c: string }> = ({ c }) => (
  <g>
    <path d="M -170 -6 L -200 -78 L -160 -78 L -120 -14 Z" fill={c} {...st} />
    <path d="M -190 4 Q -195 -20 -150 -24 L 90 -34 Q 150 -30 160 -4 Q 150 22 90 22 L -150 18 Q -188 18 -190 4 Z" fill="#f1f2ee" {...st} />
    <path d="M 40 -34 L 110 -30 L 125 -8 L 40 -8 Z" fill="#2a3a4c" {...st} />
    <rect x={-40} y={-56} width={190} height={14} rx={6} fill={c} {...st} />
    <line x1={60} y1={-44} x2={70} y2={-20} {...st} />
    <ellipse cx={168} cy={-4} rx={8} ry={52} fill="#cfd4da" opacity={0.55} />
    <circle cx={60} cy={34} r={14} fill={INK} /><circle cx={-110} cy={26} r={9} fill={INK} />
  </g>
);

const Jet: React.FC<{ c: string }> = ({ c }) => (
  <g>
    <path d="M -230 -2 L -250 -90 L -205 -90 L -150 -12 Z" fill={c} {...st} />
    <path d="M -240 6 L -180 -24 L 160 -26 Q 250 -10 280 4 Q 250 14 160 18 L -180 20 Z" fill={c} {...st} />
    <path d="M 90 -24 Q 140 -50 190 -18 Z" fill="#7fb0d0" {...st} />
    <path d="M -40 6 L 60 6 L -60 60 L -110 60 Z" fill={c} {...st} />
  </g>
);

const Helicopter: React.FC<{ c: string; t: number }> = ({ c, t }) => (
  <g>
    <path d="M -70 -10 L -260 -20 L -262 -2 L -70 20 Z" fill={c} {...st} />
    <path d="M -270 -50 L -250 -50 L -240 -6 L -262 -6 Z" fill={c} {...st} />
    <ellipse cx={-255} cy={-14} rx={8 + 4 * Math.abs(Math.sin(t * 40))} ry={40} fill="#cfd4da" opacity={0.5} />
    <path d="M -110 0 Q -110 -70 0 -70 Q 120 -66 130 10 Q 120 58 10 60 L -80 56 Q -112 48 -110 0 Z" fill={c} {...st} />
    <path d="M 40 -58 Q 112 -54 122 4 L 40 4 Z" fill="#7fb0d0" {...st} />
    <line x1={-90} y1={92} x2={120} y2={92} {...st} strokeWidth={8} /><line x1={-50} y1={60} x2={-60} y2={92} {...st} /><line x1={80} y1={60} x2={90} y2={92} {...st} />
    <rect x={-10} y={-92} width={20} height={24} fill={INK} />
    <ellipse cx={0} cy={-94} rx={230} ry={7 + 3 * Math.abs(Math.sin(t * 30))} fill="#cfd4da" opacity={0.55} />
  </g>
);

const Ship: React.FC<{ c: string; lit: boolean }> = ({ c, lit }) => (
  <g>
    <path d="M -420 -40 L 400 -40 L 460 -90 L 450 -40 Q 430 40 380 70 L -380 70 Q -420 30 -420 -40 Z" fill={c} {...st} />
    <rect x={-420} y={20} width={880} height={50} fill="#7a1e1e" opacity={0.6} />
    {[...Array(9)].map((_, i) => <rect key={i} x={-300 + i * 70} y={-40 - 56 * (1 + (i % 3 === 0 ? 1 : 0))} width={64} height={56 * (1 + (i % 3 === 0 ? 1 : 0))}
      fill={["#c0392b", "#2e6da4", "#d4a020", "#3a8a5a"][i % 4]} {...st} />)}
    <rect x={-400} y={-170} width={90} height={130} fill="#eceae2" {...st} />
    {windows(-392, -330, -140, 18, 5, lit)}
    <rect x={-380} y={-210} width={50} height={40} fill="#eceae2" {...st} />
  </g>
);

/** Vapor de principios del siglo XX (Californian, Carpathia): casco negro, superestructura blanca, una chimenea (color c) y dos mástiles. */
const Steamer: React.FC<{ c: string; lit: boolean }> = ({ c, lit }) => (
  <g>
    <path d="M -430 -40 L 420 -40 L 450 -62 Q 430 30 380 70 L -380 70 Q -430 40 -440 -30 Z" fill="#1a1c20" {...st} />
    <rect x={-430} y={30} width={860} height={40} fill="#7a1e1e" />
    <rect x={-150} y={-100} width={300} height={60} fill="#eeece4" {...st} />
    <rect x={-90} y={-140} width={170} height={40} fill="#eeece4" {...st} />
    {windows(-140, 130, -70, 26, 5, lit)}
    {windows(-400, 380, -12, 34, 4, lit)}
    <rect x={-20} y={-250} width={56} height={110} fill={c} {...st} />
    <rect x={-20} y={-250} width={56} height={24} fill="#16181c" />
    {[-300, 300].map((x, i) => <g key={i}><line x1={x} y1={-40} x2={x} y2={-300} {...st} /><line x1={x - 40} y1={-230} x2={x + 40} y2={-230} {...st} /></g>)}
    <line x1={-300} y1={-300} x2={300} y2={-300} stroke={INK} strokeWidth={2} opacity={0.6} />
    {lit ? <circle cx={300} cy={-290} r={7} fill="#ffe9a8" /> : null}
  </g>
);

const Liner: React.FC<{ lit: boolean }> = ({ lit }) => (
  <g>
    <path d="M -460 -50 L 470 -50 L 500 -70 Q 470 30 420 70 L -400 70 Q -460 40 -470 -40 Z" fill="#16181c" {...st} />
    <rect x={-460} y={30} width={900} height={40} fill="#7a1e1e" />
    <rect x={-380} y={-110} width={760} height={60} fill="#eeece4" {...st} />
    <rect x={-300} y={-150} width={560} height={40} fill="#eeece4" {...st} />
    {windows(-370, 360, -80, 24, 5, lit)}
    {windows(-290, 250, -130, 26, 5, lit)}
    {[-220, -80, 60, 200].map((x, i) => <g key={i}><rect x={x} y={-260} width={46} height={110} fill="#d89a3a" {...st} /><rect x={x} y={-260} width={46} height={22} fill="#16181c" /></g>)}
    {windows(-440, 440, -20, 30, 4, lit)}
  </g>
);

const Boat: React.FC<{ c: string; life?: boolean }> = ({ c, life }) => (
  <g>
    <path d="M -130 -20 L 140 -20 L 120 30 L -110 30 Z" fill={life ? "#f07a1a" : c} {...st} />
    {life ? <path d="M -100 -20 Q 0 -70 110 -20 Z" fill="#f59a3a" {...st} /> : <rect x={-40} y={-80} width={80} height={60} fill="#eceae2" {...st} />}
    {!life ? <line x1={60} y1={-20} x2={60} y2={-140} {...st} /> : null}
  </g>
);

const Submarine: React.FC<{ c: string }> = ({ c }) => (
  <g>
    <path d="M -360 0 Q -360 -46 -280 -46 L 300 -46 Q 380 -40 390 0 Q 380 40 300 46 L -280 46 Q -360 46 -360 0 Z" fill={c} {...st} />
    <path d="M -40 -46 L -20 -120 L 90 -120 L 110 -46 Z" fill={c} {...st} />
    <path d="M -380 -60 L -360 0 L -380 60 L -400 0 Z" fill={c} {...st} />
  </g>
);

const Train: React.FC<{ c: string; lit: boolean }> = ({ c, lit }) => (
  <g>
    {[-520, -260].map((x, i) => <g key={i}><rect x={x} y={-110} width={240} height={110} rx={10} fill="#8c939c" {...st} />{windows(x + 18, x + 200, -70, 34, 10, lit)}
      <circle cx={x + 40} cy={8} r={18} fill={INK} /><circle cx={x + 200} cy={8} r={18} fill={INK} /></g>)}
    <path d="M -10 -130 L 200 -130 Q 260 -120 270 -40 L 270 0 L -10 0 Z" fill={c} {...st} />
    <rect x={150} y={-110} width={70} height={40} fill="#20303f" {...st} />
    <circle cx={30} cy={8} r={18} fill={INK} /><circle cx={210} cy={8} r={18} fill={INK} />
    <line x1={-540} y1={28} x2={290} y2={28} {...st} />
  </g>
);

const Car: React.FC<{ c: string; truck?: boolean }> = ({ c, truck }) => truck ? (
  <g>
    <rect x={-220} y={-150} width={300} height={130} fill="#d8d4c4" {...st} />
    <path d="M 90 -20 L 90 -110 L 170 -110 L 210 -60 L 210 -20 Z" fill={c} {...st} />
    {[-170, -100, 160].map((x) => <circle key={x} cx={x} cy={-12} r={26} fill={INK} />)}
  </g>
) : (
  <g>
    <path d="M -130 -20 L -130 -50 Q -120 -70 -70 -74 L -40 -110 L 60 -110 L 100 -74 Q 140 -70 140 -40 L 140 -20 Z" fill={c} {...st} />
    <path d="M -30 -102 L 20 -102 L 20 -76 L -50 -76 Z M 30 -102 L 56 -102 L 84 -76 L 30 -76 Z" fill="#9ab0c0" />
    <circle cx={-80} cy={-16} r={24} fill={INK} /><circle cx={90} cy={-16} r={24} fill={INK} />
  </g>
);

const Rocket: React.FC<{ c: string }> = ({ c }) => (
  <g transform="rotate(-90)">
    <path d="M -200 -30 L 160 -30 Q 230 -20 260 0 Q 230 20 160 30 L -200 30 Z" fill={c} {...st} />
    <path d="M -200 -30 L -250 -70 L -160 -30 Z M -200 30 L -250 70 L -160 30 Z" fill="#c0392b" {...st} />
  </g>
);

// Crucero de la Segunda Guerra Mundial (USS Indianapolis, 10-12-2026): casco gris estrecho, torretas con cañones, puente, dos chimeneas y mástil
const Warship: React.FC<{ c: string; lit: boolean }> = ({ c, lit }) => (
  <g>
    <path d="M -440 -36 L 420 -36 L 470 -64 L 455 -36 Q 430 34 380 58 L -400 58 Q -440 24 -440 -36 Z" fill={c} {...st} />
    <path d="M -430 30 L 440 30" stroke="#3a1f1f" strokeWidth={14} opacity={0.55} />
    {[[300, 0], [190, 0], [-300, 1]].map(([x, back], i) => <g key={i} transform={`translate(${x} -36)`}>
      <path d="M -50 0 L -42 -40 L 42 -40 L 50 0 Z" fill={c} {...st} />
      {[-12, 0, 12].map((dy) => <rect key={dy} x={back ? -150 : 30} y={-30 + dy * 0.6} width={120} height={7} rx={3} fill="#4a525a" {...st} strokeWidth={2} />)}</g>)}
    <path d="M 40 -36 L 40 -120 L 150 -120 L 150 -36 Z" fill={c} {...st} />
    <path d="M 70 -120 L 70 -170 L 130 -170 L 130 -120 Z" fill={c} {...st} />
    {[[90, -150], [110, -150]].map(([x, y]) => <rect key={x} x={x - 7} y={y - 6} width={14} height={10} fill={lit ? "#ffe08a" : "#1a2026"} />)}
    <path d="M 100 -170 L 100 -260 M 70 -230 L 130 -230" stroke="#2a2f34" strokeWidth={6} />
    {[-40, -130].map((x) => <path key={x} d={`M ${x - 26} -36 L ${x - 20} -140 L ${x + 20} -140 L ${x + 26} -36 Z`} fill={c} {...st} />)}
    {[-40, -130].map((x) => <rect key={"k" + x} x={x - 20} y={-150} width={40} height={14} fill="#22262a" />)}
    <path d="M -230 -36 L -230 -90 L -170 -90 L -170 -36 Z" fill={c} {...st} />
    {lit && [-360, -260, 230, 340].map((x) => <circle key={x} cx={x} cy={-8} r={5} fill="#ffe08a" />)}
  </g>
);

export const Vehicle: React.FC<{ v: VehicleSpec; t: number; lit: boolean }> = ({ v, t, lit }) => {
  const c = v.color ?? ({ airliner: "#1f5fa8", small_plane: "#c0392b", jet: "#7b858f", helicopter: "#d8a21a", ship: "#283442", warship: "#6e7a86",
    liner: "#16181c", steamer: "#c0392b", boat: "#2e6da4", lifeboat: "#f07a1a", submarine: "#2a3038", train: "#b8322a", car: "#2e6da4", truck: "#c0392b", rocket: "#eceae2" } as Record<string, string>)[v.type];
  switch (v.type) {
    case "airliner": return <Airliner c={c} lit={lit} />;
    case "small_plane": return <SmallPlane c={c} />;
    case "jet": return <Jet c={c} />;
    case "helicopter": return <Helicopter c={c} t={t} />;
    case "ship": return <Ship c={c} lit={lit} />;
    case "warship": return <Warship c={c} lit={lit} />;
    case "liner": return <Liner lit={lit} />;
    case "steamer": return <Steamer c={c} lit={lit} />;
    case "boat": return <Boat c={c} />;
    case "lifeboat": return <Boat c={c} life />;
    case "submarine": return <Submarine c={c} />;
    case "train": return <Train c={c} lit={lit} />;
    case "car": return <Car c={c} />;
    case "truck": return <Car c={c} truck />;
    case "rocket": return <Rocket c={c} />;
    default: return <Vehicle2 type={v.type} c={v.color ?? COLOR2[v.type] ?? "#5a646e"} t={t} lit={lit} open={Array.isArray(v.open) ? Math.max(0, Math.min(1, (t - v.open[0]) / Math.max(0.01, v.open[1] - v.open[0]))) : v.open} />;
  }
};

/** Casco (px a escala 1, mirando a +x) para recortar la inundación interior: contorno, cubierta y quilla. */
export const HULL: Record<string, { d: string; top: number; bottom: number }> = {
  liner: { d: "M -460 -50 L 470 -50 L 500 -70 Q 470 30 420 70 L -400 70 Q -460 40 -470 -40 Z", top: -50, bottom: 70 },
  steamer: { d: "M -430 -40 L 420 -40 L 450 -62 Q 430 30 380 70 L -380 70 Q -430 40 -440 -30 Z", top: -40, bottom: 70 },
  ship: { d: "M -420 -40 L 400 -40 L 460 -90 L 450 -40 Q 430 40 380 70 L -380 70 Q -420 30 -420 -40 Z", top: -40, bottom: 70 },
  warship: { d: "M -440 -36 L 420 -36 L 470 -64 L 455 -36 Q 430 34 380 58 L -400 58 Q -440 24 -440 -36 Z", top: -36, bottom: 58 },
};

/** Frente del casco que tapa a quien va DENTRO (actor.in): borda y suelo (floor) donde se apoya, px a escala 1. */
export const RIDE: Record<string, { front: string; floor: number; color: string }> = {
  lifeboat: { front: "M -130 -20 L 140 -20 L 120 30 L -110 30 Z", floor: -4, color: "#f07a1a" },
  boat: { front: "M -130 -20 L 140 -20 L 120 30 L -110 30 Z", floor: -4, color: "#2e6da4" },
  canoe: { front: "M -150 -14 L 150 -14 L 112 18 L -110 18 Z", floor: -8, color: "#7a4a24" },
  raft: { front: "M -103 -30 L 103 -30 A 17 17 0 0 1 120 -13 L 120 -13 A 17 17 0 0 1 103 4 L -103 4 A 17 17 0 0 1 -120 -13 A 17 17 0 0 1 -103 -30 Z", floor: -26, color: "#f2a33a" },
};

/** Largo aproximado (px a escala 1) para colocar humo y fuego en la cola. */
export const VEHICLE_LEN: Record<string, number> = { airliner: 680, small_plane: 360, jet: 520, helicopter: 400, ship: 900, warship: 910, liner: 960, steamer: 880,
  boat: 270, lifeboat: 270, submarine: 780, train: 800, car: 270, truck: 430, rocket: 460, ...LEN2 };

/** Punto local (px a escala 1) donde arde cada vehículo: motor, sala de máquinas… */
export const FIRE_AT: Record<string, [number, number]> = { airliner: [15, 40], small_plane: [150, -10], jet: [-200, 0], helicopter: [0, -70],
  ship: [-350, -170], warship: [-90, -140], liner: [0, -150], steamer: [8, -250], boat: [0, -30], lifeboat: [0, -20], submarine: [0, -40], train: [100, -60], car: [100, -60], truck: [130, -60], rocket: [0, 200], ...FIRE2 };

/** Humo: bocanadas que se alejan hacia atrás. */
export const Smoke: React.FC<{ x: number; y: number; t: number; seed?: number; dark?: boolean; spread?: number }> = ({ x, y, t, seed = 1, dark = true, spread = 1 }) => (
  <g>{[...Array(14)].map((_, i) => {
    const life = ((t * 0.6 + i / 14) % 1);
    const r = (18 + life * 70) * spread;
    return <circle key={i} cx={x - life * 260 * spread + (rand(i + seed) - 0.5) * 30} cy={y - life * 160 * spread + (rand(i * 3 + seed) - 0.5) * 30} r={r}
      fill={dark ? "#2b2c30" : "#c9ccd0"} opacity={0.55 * (1 - life)} />;
  })}</g>
);

export const Fire: React.FC<{ x: number; y: number; t: number; size?: number }> = ({ x, y, t, size = 1 }) => (
  <g style={{ mixBlendMode: "screen" }}>{[...Array(9)].map((_, i) => {
    const f = Math.sin(t * 18 + i * 2.1) * 0.5 + 0.5;
    const h = (60 + 50 * f) * size;
    return <path key={i} d={`M ${x + (i - 4) * 10 * size} ${y} q ${-14 * size} ${-h * 0.5} ${4 * size} ${-h} q ${16 * size} ${h * 0.5} ${0} ${h} Z`}
      fill={i % 3 === 0 ? "#ffd23a" : i % 3 === 1 ? "#ff8a1a" : "#e8401a"} opacity={0.85} />;
  })}</g>
);
