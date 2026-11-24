/**
 * Actor 2D: personaje vectorial con volumen, rostro expresivo y articulaciones funcionales.
 *
 * - Cuerpo por partes con contorno de tinta y sombreado plano: piernas, torso con ropa de época, brazos, manos, cabeza.
 * - Rostro en 3/4: ojos con iris que miran a un punto, parpadeo, cejas, nariz, boca y expresiones
 *   (neutral, focused, nervous, relieved, surprised). Cabello y gorra opcionales.
 * - Brazos con cinemática inversa de dos huesos: la mano llega exactamente al punto pedido (un marco, una tapa, un papel).
 * - Ciclo de marcha con fases reales (contacto, recepción, paso, impulso), balanceo de pelvis y brazos en oposición;
 *   los pies se apoyan en el suelo (la pelvis se coloca según el pie más bajo).
 * Todo es una función pura del tiempo: render determinista por fotograma. Coordenadas locales: pies en y=0, mira a +x.
 */
import React from "react";
import { StickBody, useStick } from "./Stickman";

export type Expr = "neutral" | "focused" | "nervous" | "relieved" | "surprised";
export type Look = {
  skin: string; hair: string; top: string; topShade: string; legs: string; shoes: string;
  cap?: string | null; mustache?: boolean;
  hat?: "none" | "cap" | "fedora" | "police" | "bowler" | "cloche"; hatColor?: string;
  hairStyle?: "short" | "long" | "bun" | "bald" | "receding" | "bob" | "curly" | "wavy" | "buzz" | "afro";
  beard?: boolean; goatee?: boolean; stubble?: boolean; glasses?: boolean; tie?: string | null; shirt?: string; skirt?: boolean;
  coat?: boolean; scarf?: string | null; gloves?: string | null;
  badge?: boolean; stripes?: string | null; build?: number;
  silhouette?: boolean; rim?: string;
};
export type Arm = { ang: [number, number] } | { ik: [number, number]; bend?: 1 | -1 };
export type Pose = {
  lean: number;                    // torso, grados (+ hacia delante)
  head?: number;                   // inclinación de la cabeza
  legs: [[number, number], [number, number]];   // [muslo, rodilla relativa] (0 = vertical; rodilla − = se dobla atrás)
  arms: [Arm, Arm];                // [brazo lejano, brazo cercano]
  hipX?: number;                   // desplazamiento lateral de la pelvis
};

const INK = "#231c18";
const L = { thigh: 140, shin: 138, torso: 170, neck: 22, upper: 112, fore: 104, hip: 14, shoulder: 44 };
const rad = (d: number) => (d * Math.PI) / 180;
const add = (p: [number, number], len: number, ang: number): [number, number] => [p[0] + len * Math.sin(rad(ang)), p[1] + len * Math.cos(rad(ang))];

export const LOOKS: Record<string, Look> = {
  worker_smock: { skin: "#d9a982", hair: "#2c1f18", top: "#ebe5d6", topShade: "#c9c0ad", legs: "#3b3b45", shoes: "#3a2619", cap: null, mustache: true },
  worker_home: { skin: "#d9a982", hair: "#2c1f18", top: "#5c4a3a", topShade: "#46372b", legs: "#3b3b45", shoes: "#3a2619", cap: null, mustache: true },
  inspector: { skin: "#e0b48f", hair: "#4a3527", top: "#2e3440", topShade: "#20252e", legs: "#2a2d35", shoes: "#1d1714", cap: "#2a2a2e", mustache: true },
  civilian: { skin: "#c8956f", hair: "#1e1714", top: "#6b4a36", topShade: "#523626", legs: "#33302c", shoes: "#2a1e16", cap: "#3b332c" },
  woman_1910: { skin: "#e6bd9c", hair: "#5a3b26", top: "#4c5a6e", topShade: "#384456", legs: "#4c5a6e", shoes: "#2a1e16" },
};

/** IK de dos huesos: devuelve [codo, mano] para llegar a `t` desde el hombro `s`. bend=1: codo hacia abajo/atrás. */
export function ik2(s: [number, number], t: [number, number], a = L.upper, b = L.fore, bend: 1 | -1 = 1): [[number, number], [number, number]] {
  const dx = t[0] - s[0], dy = t[1] - s[1];
  const d = Math.max(Math.abs(a - b) + 1, Math.min(a + b - 0.5, Math.hypot(dx, dy)));
  const base = Math.atan2(dy, dx);
  const k = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))));
  const ang = base + bend * k;
  const elbow: [number, number] = [s[0] + a * Math.cos(ang), s[1] + a * Math.sin(ang)];
  const hand: [number, number] = [s[0] + d * Math.cos(base), s[1] + d * Math.sin(base)];
  return [elbow, hand];
}

/** Segmento con volumen (cápsula de radio variable): un cuadrilátero y dos círculos, sin huecos en las uniones. */
type Shape = { poly?: string; circ?: [number, number, number]; d?: string };
function capsule(p: [number, number], q: [number, number], r1: number, r2: number): Shape[] {
  const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  return [
    { poly: `${p[0] + nx * r1},${p[1] + ny * r1} ${q[0] + nx * r2},${q[1] + ny * r2} ${q[0] - nx * r2},${q[1] - ny * r2} ${p[0] - nx * r1},${p[1] - ny * r1}` },
    { circ: [p[0], p[1], r1] }, { circ: [q[0], q[1], r2] },
  ];
}
const draw = (sh: Shape[], props: React.SVGProps<SVGElement>) => sh.map((x, i) =>
  x.poly ? <polygon key={i} points={x.poly} {...(props as React.SVGProps<SVGPolygonElement>)} />
    : x.circ ? <circle key={i} cx={x.circ[0]} cy={x.circ[1]} r={x.circ[2]} {...(props as React.SVGProps<SVGCircleElement>)} />
      : <path key={i} d={x.d} {...(props as React.SVGProps<SVGPathElement>)} />);
/** Parte con contorno de tinta: primero la silueta engordada en tinta, luego el color (las uniones internas no se ven). */
const Part: React.FC<{ d: string | Shape[]; fill: string; ink?: number }> = ({ d, fill, ink = 7 }) => {
  const sh = typeof d === "string" ? [{ d }] : d;
  return <g>{draw(sh, { fill: INK, stroke: INK, strokeWidth: ink, strokeLinejoin: "round" })}{draw(sh, { fill })}</g>;
};
const Shade: React.FC<{ d: Shape[]; fill: string; opacity?: number }> = ({ d, fill, opacity = 1 }) => <g opacity={opacity}>{draw(d, { fill })}</g>;

/* ------------------------------------------------------------------ expresiones */
const EXPR: Record<Expr, { browIn: number; browTilt: number; mouth: number; open: number; squint: number }> = {
  neutral: { browIn: 0, browTilt: 0, mouth: 0, open: 0, squint: 0 },
  focused: { browIn: -4, browTilt: 10, mouth: -1, open: 0, squint: 0.25 },
  nervous: { browIn: 5, browTilt: -12, mouth: -2, open: 0.15, squint: 0 },
  relieved: { browIn: 2, browTilt: -4, mouth: 3, open: 0, squint: 0.15 },
  surprised: { browIn: 7, browTilt: -6, mouth: 0, open: 0.8, squint: -0.2 },
};

/** Parpadeo determinista: cerrado durante ~0,13 s cada 3–4 s (desfasado por personaje). */
export const blinkAt = (t: number, seed = 0) => {
  const per = 3.3 + (seed % 5) * 0.21, ph = ((t + seed * 0.77) % per + per) % per;
  return ph < 0.13 ? Math.sin((ph / 0.13) * Math.PI) : 0;
};

const Head: React.FC<{ look: Look; expr: Expr; gaze: [number, number]; blink: number; talk?: number }> = ({ look, expr, gaze, blink, talk = 0 }) => {
  const e = EXPR[expr];
  const lid = Math.min(1, Math.max(0, blink + e.squint));
  const gx = Math.max(-1, Math.min(1, gaze[0])) * 3.2, gy = Math.max(-1, Math.min(1, gaze[1])) * 2.4;
  const open = Math.min(1, e.open + talk);
  const eye = (cx: number, cy: number, rx: number, browSide: number) => (
    <g>
      <ellipse cx={cx} cy={cy} rx={rx} ry={6.2} fill="#f7f2ea" stroke={INK} strokeWidth={2} />
      <circle cx={cx + gx * (rx / 8)} cy={cy + gy} r={rx * 0.52} fill="#3b2a1e" />
      <circle cx={cx + gx * (rx / 8)} cy={cy + gy} r={rx * 0.24} fill="#0e0a08" />
      <circle cx={cx + gx * (rx / 8) + 1.6} cy={cy + gy - 1.8} r={1.2} fill="#fff" />
      {/* párpado superior: baja con el parpadeo y al entornar los ojos */}
      <path d={`M ${cx - rx - 1} ${cy - 7} L ${cx + rx + 1} ${cy - 7} L ${cx + rx + 1} ${cy - 7 + 13 * lid} Q ${cx} ${cy - 3 + 14 * lid} ${cx - rx - 1} ${cy - 7 + 13 * lid} Z`} fill={look.skin} />
      <path d={`M ${cx - rx - 1} ${cy - 6 + 12.5 * lid} Q ${cx} ${cy - 9 + 14 * lid} ${cx + rx + 1} ${cy - 6 + 12.5 * lid}`} fill="none" stroke={INK} strokeWidth={2.4} />
      <path d={`M ${cx - rx - 2} ${cy - 13 - e.browIn * browSide * 0.3} L ${cx + rx + 2} ${cy - 15 + e.browIn * browSide * 0.3}`}
        transform={`rotate(${e.browTilt * browSide} ${cx} ${cy - 14})`} stroke={look.hair} strokeWidth={4.5} strokeLinecap="round" />
    </g>
  );
  return (
    <g>
      {/* cráneo y mandíbula (3/4 hacia +x) */}
      <path d="M -36 -10 Q -40 -58 4 -62 Q 46 -60 48 -14 Q 50 8 44 22 Q 36 44 14 46 Q -12 46 -26 30 Q -38 14 -36 -10 Z" fill={look.skin} stroke={INK} strokeWidth={4} />
      <path d="M -36 -10 Q -38 14 -26 30 Q -12 46 6 46 Q -10 30 -14 4 Q -16 -20 -36 -10 Z" fill="rgba(90,40,20,.16)" />
      <ellipse cx={-12} cy={2} rx={9} ry={13} fill={look.skin} stroke={INK} strokeWidth={3} />
      <path d="M -14 -4 Q -9 2 -13 9" fill="none" stroke="rgba(90,40,20,.45)" strokeWidth={2} />
      {/* pelo según estilo (corto, largo, moño, media melena, calvo, entradas) */}
      {(look.hairStyle === "long" || look.hairStyle === "bob") ? <path d={`M -42 -20 Q -52 ${look.hairStyle === "long" ? 70 : 34} -20 ${look.hairStyle === "long" ? 78 : 40} L -4 ${look.hairStyle === "long" ? 60 : 30} Q -30 10 -26 -14 Z`} fill={look.hair} stroke={INK} strokeWidth={3.5} /> : null}
      {look.hairStyle === "bun" ? <circle cx={-36} cy={-40} r={20} fill={look.hair} stroke={INK} strokeWidth={3.5} /> : null}
      {look.hairStyle === "afro" ? <circle cx={0} cy={-46} r={50} fill={look.hair} stroke={INK} strokeWidth={3.5} /> : null}
      {look.hairStyle === "wavy" ? <path d="M -42 -16 Q -54 20 -34 34 Q -26 20 -30 0 Q -26 26 -14 30 Q -18 6 -24 -10 Z" fill={look.hair} stroke={INK} strokeWidth={3} /> : null}
      {look.hairStyle === "bald"
        ? <path d="M -40 -8 Q -42 -20 -34 -26 Q -26 -10 -28 -2 Z" fill={look.hair} stroke={INK} strokeWidth={3} />
        : look.hairStyle === "curly" || look.hairStyle === "afro"
          ? <path d="M -40 -6 Q -50 -20 -42 -34 Q -50 -52 -32 -60 Q -26 -76 -6 -70 Q 8 -82 24 -70 Q 44 -74 46 -54 Q 58 -42 48 -30 Q 40 -40 26 -42 Q 10 -38 -6 -44 Q -18 -32 -26 -14 Q -32 -2 -40 -6 Z" fill={look.hair} stroke={INK} strokeWidth={3.5} />
        : look.hairStyle === "buzz"
          ? <path d="M -38 -10 Q -42 -58 4 -62 Q 46 -60 46 -30 Q 30 -44 4 -46 Q -20 -44 -28 -14 Z" fill={look.hair} stroke={INK} strokeWidth={2} opacity={0.75} />
        : look.hairStyle === "receding"
          ? <path d="M -40 -8 Q -46 -50 -8 -60 Q 10 -50 -14 -40 Q -22 -26 -28 -12 Q -34 -2 -40 -8 Z" fill={look.hair} stroke={INK} strokeWidth={3.5} />
          : <path d="M -40 -8 Q -46 -62 4 -68 Q 50 -66 50 -26 Q 40 -44 14 -44 Q 0 -40 -16 -46 Q -22 -30 -28 -12 Q -34 -2 -40 -8 Z" fill={look.hair} stroke={INK} strokeWidth={3.5} />}
      {(() => {
        const hat = look.hat ?? (look.cap ? "cap" : "none"), hc = look.hatColor ?? look.cap ?? "#2a2a2e";
        if (hat === "cap") return <g><path d="M -42 -36 Q -36 -78 8 -78 Q 52 -76 52 -38 Z" fill={hc} stroke={INK} strokeWidth={3.5} />
          <path d="M 30 -40 Q 62 -40 74 -32 L 50 -30 Z" fill={hc} stroke={INK} strokeWidth={3} /></g>;
        if (hat === "fedora") return <g><path d="M -64 -40 Q 4 -56 74 -40 Q 6 -30 -64 -40 Z" fill={hc} stroke={INK} strokeWidth={3.5} />
          <path d="M -36 -44 Q -34 -92 6 -94 Q 46 -92 46 -46 Z" fill={hc} stroke={INK} strokeWidth={3.5} /><path d="M 6 -94 L 2 -80" stroke={INK} strokeWidth={3} />
          <path d="M -36 -52 L 46 -54" stroke="#1a1a1a" strokeWidth={8} /></g>;
        if (hat === "bowler") return <g><path d="M -54 -42 Q 4 -52 64 -42 Q 6 -34 -54 -42 Z" fill={hc} stroke={INK} strokeWidth={3.5} />
          <path d="M -34 -44 Q -34 -96 8 -96 Q 46 -96 44 -46 Z" fill={hc} stroke={INK} strokeWidth={3.5} /></g>;
        if (hat === "cloche") return <path d="M -46 -10 Q -52 -80 6 -82 Q 56 -80 52 -24 Q 30 -40 -10 -34 Q -30 -20 -46 -10 Z" fill={hc} stroke={INK} strokeWidth={3.5} />;
        if (hat === "police") return <g><path d="M -40 -40 L -44 -84 Q 6 -98 54 -82 L 50 -40 Z" fill={hc} stroke={INK} strokeWidth={3.5} />
          <rect x={-42} y={-50} width={94} height={12} fill="#141414" /><path d="M 26 -40 Q 64 -40 76 -30 L 46 -30 Z" fill="#111" stroke={INK} strokeWidth={3} />
          <circle cx={20} cy={-66} r={8} fill="#d8b44a" stroke={INK} strokeWidth={2} /></g>;
        return null;
      })()}
      {look.silhouette ? null : eye(17, -12, 7.2, 1)}
      {look.silhouette ? null : eye(38, -13, 5.4, -1)}
      {/* nariz, mejilla, boca */}
      <path d="M 40 -8 Q 54 10 44 16 Q 40 18 36 15" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <ellipse cx={20} cy={12} rx={8} ry={5} fill="rgba(200,90,70,.18)" />
      {look.beard ? <path d="M -20 20 Q -14 52 14 54 Q 40 52 48 26 Q 36 40 30 36 Q 16 44 6 34 Q -6 34 -20 20 Z" fill={look.hair} stroke={INK} strokeWidth={2.5} /> : null}
      {look.stubble ? <path d="M -16 18 Q -8 46 14 48 Q 38 46 46 26 Q 30 36 14 36 Q -2 34 -16 18 Z" fill={look.hair} opacity={0.28} /> : null}
      {look.goatee ? <path d="M 24 34 Q 34 52 44 34 Q 34 40 24 34 Z" fill={look.hair} stroke={INK} strokeWidth={2} /> : null}
      {look.mustache || look.beard ? <path d="M 22 22 Q 34 16 48 22 Q 42 27 34 24 Q 28 28 22 22 Z" fill={look.hair} stroke={INK} strokeWidth={2} /> : null}
      {look.glasses ? <g fill="none" stroke={INK} strokeWidth={2.6}><circle cx={17} cy={-12} r={11} /><circle cx={39} cy={-13} r={8.5} /><path d="M 28 -13 L 30.5 -13 M 6 -14 L -10 -10" /></g> : null}
      {open > 0.05
        ? <ellipse cx={35} cy={31} rx={6.5} ry={2 + 7 * open} fill="#5a2620" stroke={INK} strokeWidth={2.4} />
        : <path d={`M 26 ${31 - e.mouth * 0.4} Q 35 ${31 + e.mouth * 1.6} 45 ${30 - e.mouth * 0.6}`} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />}
    </g>
  );
};

/* ------------------------------------------------------------------ cuerpo */
export type ActorProps = {
  pose: Pose; look: Look; expr?: Expr; gaze?: [number, number]; t: number; seed?: number;
  x: number; y: number; s: number; face?: 1 | -1;
  held?: React.ReactNode;          // objeto sujeto: se dibuja entre el torso y el brazo cercano
  talk?: number;
  onHands?: (hands: [[number, number], [number, number]]) => void;
};

/** Cinemática del cuerpo: posiciones de articulaciones en coordenadas locales (pies en y=0). */
export function solve(p: Pose) {
  const legRaw = p.legs.map(([h, k]) => { const knee = add([0, 0], L.thigh, h); return [knee, add(knee, L.shin, h + k)] as const; });
  const low = Math.max(...legRaw.map(([kn, ft]) => Math.max(kn[1] + 8, ft[1])));
  const pelvis: [number, number] = [p.hipX ?? 0, -low];
  const legs = legRaw.map(([kn, ft], i) => {
    const off = (i === 0 ? -1 : 1) * L.hip * 0.5;
    return { hip: [pelvis[0] + off, pelvis[1]] as [number, number], knee: [kn[0] + pelvis[0] + off, kn[1] + pelvis[1]] as [number, number], foot: [ft[0] + pelvis[0] + off, ft[1] + pelvis[1]] as [number, number] };
  });
  const chest = add(pelvis, L.torso, 180 - p.lean);
  const neck = add(chest, L.neck, 180 - p.lean * 0.6);
  const headC = add(neck, 52, 180 - p.lean * 0.4 - (p.head ?? 0));
  const shoulders: [number, number][] = [[chest[0] - 10, chest[1] + 14], [chest[0] + 8, chest[1] + 10]];
  const arms = p.arms.map((arm, i) => {
    const s = shoulders[i];
    if ("ik" in arm) { const [el, hd] = ik2(s, arm.ik, L.upper, L.fore, arm.bend ?? 1); return { s, el, hd }; }
    const el = add(s, L.upper, arm.ang[0]);
    return { s, el, hd: add(el, L.fore, arm.ang[0] + arm.ang[1]) };
  });
  return { pelvis, legs, chest, neck, headC, arms };
}

export const Actor: React.FC<ActorProps> = ({ pose, look, expr = "neutral", gaze = [0.6, 0], t, seed = 0, x, y, s, face = 1, held, talk }) => {
  const stick = useStick();
  const k = solve(pose);
  if (stick) {
    // estilo stickman_2d: misma cinemática, cuerpo de palo; sombrero de época solo como silueta
    const hat = !!look.hat && look.hat !== "none";
    return (
      <g transform={`translate(${x} ${y}) scale(${s * face} ${s})`}>
        <ellipse cx={(k.legs[0].foot[0]+k.legs[1].foot[0])/2} cy={4} rx={Math.max(55,Math.abs(k.legs[0].foot[0]-k.legs[1].foot[0])/2+30)} ry={11} fill="rgba(0,0,0,.25)" />
        <StickBody k={k} expr={expr} blink={blinkAt(t, seed)} talk={talk} held={held} hat={hat} faceless={!!look.silhouette} look={look} gaze={gaze}
          headTilt={(pose.head ?? 0) * 0.5} accent={look.badge ? "#d8b44a" : null} />
      </g>
    );
  }
  const breathe = Math.sin(t * 2.1 + seed) * 1.6;
  const leg = (i: number, far: boolean) => {
    const g = k.legs[i];
    const col = look.legs;
    return (
      <g key={`leg${i}`} opacity={1}>
        <Part d={capsule(g.hip, g.knee, 25, 20)} fill={col} />
        <Part d={capsule(g.knee, [g.foot[0], g.foot[1] - 12], 20, 13)} fill={col} />
        <Part d={`M ${g.foot[0] - 20} ${g.foot[1] - 4} Q ${g.foot[0] - 20} ${g.foot[1] - 26} ${g.foot[0]} ${g.foot[1] - 26} Q ${g.foot[0] + 14} ${g.foot[1] - 24} ${g.foot[0] + 22} ${g.foot[1] - 14} L ${g.foot[0] + 46} ${g.foot[1] - 8} Q ${g.foot[0] + 54} ${g.foot[1] + 2} ${g.foot[0] + 42} ${g.foot[1] + 4} L ${g.foot[0] - 18} ${g.foot[1] + 4} Z`} fill={look.shoes} ink={6} />
        {far ? <Shade d={[...capsule(g.hip, g.knee, 25, 20), ...capsule(g.knee, g.foot, 20, 15)]} fill="#000" opacity={0.28} /> : null}
        {!far ? <Shade d={[...capsule([g.hip[0] + 13, g.hip[1] + 6], [g.knee[0] + 10, g.knee[1]], 6, 5), ...capsule([g.knee[0] + 9, g.knee[1] + 4], [g.foot[0] + 7, g.foot[1] - 20], 5, 4)]} fill="#fff" opacity={0.13} /> : null}
        {!far ? <Shade d={capsule([g.hip[0] - 14, g.hip[1] + 8], [g.knee[0] - 12, g.knee[1]], 9, 7)} fill="#000" opacity={0.16} /> : null}
      </g>
    );
  };
  const arm = (i: number, far: boolean) => {
    const a = k.arms[i];
    const dir = Math.atan2(a.hd[1] - a.el[1], a.hd[0] - a.el[0]);
    const hx = a.hd[0] + Math.cos(dir) * 8, hy = a.hd[1] + Math.sin(dir) * 8;
    return (
      <g key={`arm${i}`}>
        <Part d={capsule(a.s, a.el, 21, 17)} fill={look.top} />
        <Part d={capsule(a.el, a.hd, 17, 14)} fill={look.top} />
        <Shade d={capsule(a.el, a.hd, 6, 5)} fill={look.topShade} opacity={0.6} />
        {!far ? <Shade d={capsule([a.s[0] + 8, a.s[1] + 4], [a.el[0] + 6, a.el[1]], 5, 4)} fill="#fff" opacity={0.08} /> : null}
        <Part d={`M ${hx - 13} ${hy - 9} Q ${hx + 4} ${hy - 18} ${hx + 16} ${hy - 4} Q ${hx + 18} ${hy + 10} ${hx + 2} ${hy + 14} Q ${hx - 14} ${hy + 12} ${hx - 13} ${hy - 9} Z`}
          fill={look.gloves ?? look.skin} ink={5} />
        {(() => {   // pulgar orientado según el antebrazo (antes apuntaba siempre arriba y parecía un «OK»)
          const ux = Math.cos(dir), uy = Math.sin(dir), px_ = -uy, py_ = ux;
          const bx = hx - ux * 4 + px_ * 8, by = hy - uy * 4 + py_ * 8;
          const d = `M ${bx} ${by} Q ${bx + px_ * 8 + ux * 4} ${by + py_ * 8 + uy * 4} ${bx + ux * 12 + px_ * 6} ${by + uy * 12 + py_ * 6}`;
          return <g><path d={d} fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" /><path d={d} fill="none" stroke={look.gloves ?? look.skin} strokeWidth={5} strokeLinecap="round" /></g>;
        })()}
        {far ? <Shade d={[...capsule(a.s, a.el, 21, 17), ...capsule(a.el, a.hd, 17, 14)]} fill="#000" opacity={0.3} /> : null}
      </g>
    );
  };
  // torso: blusón/chaqueta que sigue la inclinación; faldón que cubre la cadera
  const lean = pose.lean;
  const P = k.pelvis, C = k.chest;
  const bw = look.build ?? 1;
  const top = P[1] - L.torso;
  const hem = look.skirt ? 175 : look.coat ? 150 : 46;   // vestido/falda o abrigo hasta la rodilla; chaqueta hasta la cadera
  const flare = look.skirt ? 30 : look.coat ? 18 : 0;
  const torsoPath = `M ${P[0] - 40 - flare} ${P[1] + hem} L ${P[0] - 50} ${top + 34 + breathe * 0.3}
                 Q ${P[0] - 44} ${top - 4} ${P[0] - 10} ${top - 10} L ${P[0] + 16} ${top - 10}
                 Q ${P[0] + 50} ${top} ${P[0] + 52} ${top + 40} L ${P[0] + 46 + flare} ${P[1] + hem} Q ${P[0]} ${P[1] + hem + 10} ${P[0] - 40 - flare} ${P[1] + hem} Z`;
  const clipId = `tc${seed}_${Math.round(x)}`;
  const torso = (
    <g transform={`rotate(${lean} ${P[0]} ${P[1]}) translate(${P[0]} 0) scale(${bw} 1) translate(${-P[0]} 0)`}>
      <defs><clipPath id={clipId}><path d={torsoPath} /></clipPath></defs>
      <Part d={torsoPath} fill={look.top} />
      <g clipPath={`url(#${clipId})`}>
        {look.stripes ? Array.from({ length: 12 }).map((_, i) => <rect key={i} x={P[0] - 90} y={top - 10 + i * 30} width={180} height={14} fill={look.stripes!} />) : null}
        <path d={`M ${P[0] - 44} ${P[1] + hem} L ${P[0] - 48} ${top + 34} Q ${P[0] - 40} ${top} ${P[0] - 18} ${top - 6} L ${P[0] - 20} ${P[1] + hem + 4} Z`} fill={look.topShade} opacity={0.75} />
        {/* cel shading: luz principal arriba-delante (borde de luz), sombra dura bajo el pecho y en el faldón */}
        <path d={`M ${P[0] + 52} ${top + 30} Q ${P[0] + 46} ${top} ${P[0] + 20} ${top - 10} L ${P[0] + 34} ${top - 4} Q ${P[0] + 44} ${top + 40} ${P[0] + 40} ${P[1] + hem} L ${P[0] + 48} ${P[1] + hem} Z`} fill="#fff" opacity={0.16} />
        <path d={`M ${P[0] - 60} ${P[1] - 26} Q ${P[0]} ${P[1] - 8} ${P[0] + 60} ${P[1] - 30} L ${P[0] + 60} ${P[1] + hem + 12} L ${P[0] - 60} ${P[1] + hem + 12} Z`} fill="#000" opacity={0.14} />
      </g>
      {look.shirt ? <path d={`M ${P[0] - 12} ${top - 10} L ${P[0] + 10} ${top + 50} L ${P[0] + 30} ${top - 10} Z`} fill={look.shirt} stroke={INK} strokeWidth={3} /> : null}
      {look.tie ? <path d={`M ${P[0] + 6} ${top - 4} L ${P[0] + 16} ${top - 4} L ${P[0] + 19} ${top + 70} L ${P[0] + 11} ${top + 82} L ${P[0] + 3} ${top + 70} Z`} fill={look.tie} stroke={INK} strokeWidth={2.5} /> : null}
      {!look.shirt && !look.skirt ? <path d={`M ${P[0] + 14} ${top + 4} L ${P[0] + 14} ${P[1] + 48}`} stroke={look.topShade} strokeWidth={3} /> : null}
      {!look.shirt && !look.skirt ? [0.15, 0.4, 0.65].map((f) => <circle key={f} cx={P[0] + 20} cy={P[1] - L.torso * (1 - f)} r={3.6} fill={INK} />) : null}
      {!look.shirt ? <path d={`M ${P[0] - 14} ${top - 10} L ${P[0] + 10} ${top + 22} L ${P[0] + 30} ${top - 10}`} fill={look.topShade} stroke={INK} strokeWidth={3} /> : null}
      {look.skirt ? <path d={`M ${P[0] - 44} ${P[1] + 6} L ${P[0] + 48} ${P[1] + 6}`} stroke={look.topShade} strokeWidth={8} /> : null}
      {look.badge ? <path d={`M ${P[0] - 26} ${top + 46} l 8 -12 l 8 12 l -2 12 l -12 0 Z`} fill="#d8b44a" stroke={INK} strokeWidth={2} /> : null}
    </g>
  );
  const neck = <g><Part d={capsule(k.chest, k.neck, 13, 12)} fill={look.skin} ink={5} />
    {look.scarf ? <Part d={capsule([k.chest[0] - 4, k.chest[1] - 2], [k.chest[0] + 14, k.chest[1] - 6], 16, 16)} fill={look.scarf} ink={4} /> : null}</g>;
  const head = (
    <g transform={`translate(${k.headC[0]} ${k.headC[1] + breathe * 0.4}) rotate(${(pose.head ?? 0) + pose.lean * 0.25})`}>
      <Head look={look} expr={expr} gaze={face === 1 ? gaze : [-gaze[0], gaze[1]]} blink={blinkAt(t, seed)} talk={talk} />
    </g>
  );
  const body = (
    <>
      {arm(0, true)}
      {leg(0, true)}
      {!look.skirt ? leg(1, false) : null}
      {look.skirt ? leg(1, false) : null}
      {torso}
      {neck}
      {head}
    </>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${s * face} ${s})`}>
      <ellipse cx={P[0] + 10} cy={4} rx={120} ry={16} fill="rgba(0,0,0,.32)" />
      {look.silhouette
        ? <g>
            <g transform="translate(5 -4)" style={{ filter: `brightness(0) invert(1) drop-shadow(0 0 0 ${look.rim ?? "#a9c2d8"})` }} opacity={0.5}>{body}{arm(1, false)}</g>
            <g style={{ filter: "brightness(0.06) contrast(1.4)" }}>{body}</g>
            {held}
            <g style={{ filter: "brightness(0.06) contrast(1.4)" }}>{arm(1, false)}</g>
          </g>
        : <>{body}{held}{arm(1, false)}</>}
    </g>
  );
};

/* ------------------------------------------------------------------ poses y ciclos */
const TAU = Math.PI * 2;
/** Ciclo de marcha: φ∈[0,1); contacto de la pierna cercana en φ=0, de la lejana en φ=0,5. */
export function walkPose(phi: number, opts: { carry?: boolean; speed?: number; nervous?: boolean } = {}): Pose {
  const legAt = (ph: number): [number, number] => {
    const c = Math.cos(ph * TAU);
    const thigh = 22 * c - 2;                                     // adelante en el contacto, atrás en el impulso
    const sw = ph > 0.5 ? Math.sin(((ph - 0.5) / 0.5) * Math.PI) : 0;           // vuelo: máximo a mitad del paso
    const swing = Math.pow(sw, 0.8) * (ph < 0.8 ? 1 : (1 - ph) / 0.2 + 0.0);
    const load = ph < 0.2 ? Math.sin((ph / 0.2) * Math.PI) : 0;   // recepción del peso tras el contacto
    return [thigh, -(5 + 48 * swing + 10 * load)];
  };
  const near = legAt(((phi % 1) + 1) % 1), far = legAt(((phi + 0.5) % 1 + 1) % 1);
  const sw = Math.cos(phi * TAU);
  const arms: [Arm, Arm] = opts.carry
    ? [{ ang: [16 * sw + 4, 22] }, { ang: [8, 88] }]               // el cercano sujeta el bulto contra el costado
    : [{ ang: [20 * sw + 2, 18 + 8 * Math.max(0, sw)] }, { ang: [-20 * sw + 2, 18 + 8 * Math.max(0, -sw)] }];
  return { lean: 6 + (opts.nervous ? 4 : 0), head: -4 + 2 * Math.sin(phi * TAU * 2), legs: [far, near], arms, hipX: 3 * Math.sin(phi * TAU * 2) };
}
export const standPose = (t: number, arms?: [Arm, Arm]): Pose => ({
  lean: 2 + Math.sin(t * 1.3) * 1.2, head: Math.sin(t * 0.7) * 2,
  legs: [[-6, -3], [7, -4]], arms: arms ?? [{ ang: [6, 12] }, { ang: [-4, 14] }],
});
export const kneelPose = (arms: [Arm, Arm], lean = 18): Pose => ({ lean, head: 8, legs: [[-4, -96], [72, -78]], arms });
export const sitPose = (arms: [Arm, Arm], lean = 14): Pose => ({ lean, head: 16, legs: [[86, -88], [80, -80]], arms });

/** Altura de la pelvis/hombros resultante, para colocar objetos respecto al cuerpo. */
export const shoulderOf = (p: Pose, i = 1) => solve(p).arms[i].s;
