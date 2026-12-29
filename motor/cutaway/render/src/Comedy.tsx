import React, { useContext } from "react";
import { Boss, Chant, Diagnosis, Mission, Route } from "./ClayLabels";
import { has } from "./upgrades";
import { SpeechCtx } from "./Speech";
import { personOnSet, sunOf } from "./Toon3D";

/** Escenario 3D bajo el personaje (bg "toon_*"): si existe, el personaje se coloca y se mide con la cámara 3D (normas comunes de tamaño). */
export const GroundCtx = React.createContext<{ name: string; t: number; shot?: number } | null>(null);
/** Alto de Earl/Mike en su dibujo (de los pies a lo alto de la gorra), en unidades del SVG a escala 1. */
export const MASCOT_H = 580;
/** Aspecto y tamaño de Earl elegidos por Luis (prototipos del 11-12-2026: CLASSIC con rodilla arreglada y manos con pulgar, 33 %). */
export const EARL_LOOK = "classic";
export const EARL_SIZE: number | undefined = 0.33;   // Luis, 11-12-2026: el narrador del humor ocupa 1/3 del alto (world_rules.NARRATOR_FRAC)
const MAX_PX = 1920 / 4;   // norma común: una persona nunca más de 1/4 del alto de pantalla
import { EASE, clamp } from "./util";

/* ============================================================================================
 * Humor (Luis, 10-12-2026): guías de supervivencia en broma al estilo de los Shorts de humor de un
 * personaje plano, pero con NUESTRO personaje: «Mayday Mike», socorrista torpe con casco amarillo,
 * chaleco salvavidas naranja y bigote. Se usa como gráfico del estilo infografía:
 *   graphic: {type: "mascot", pose, mood, x, y, scale, flip, prop}
 *   graphic: {type: "shark", motion: swim|bite|circle|flee, x, y, scale, flip}
 *   graphic: {type: "cross"}   aspa roja grande encima de lo que hay («¡NO!»)
 * ========================================================================================== */

type GP = { g: Record<string, unknown>; bt: number; t: number };
const SW = 1080;
const INK = "#1d1d22", SKIN = "#f3c9a2", VEST = "#ff7a1a", HAT = "#ffcf3a", SHIRT = "#2f6bd8", PANTS = "#2b2f3a";

export type MascotPose = "stand" | "panic" | "run" | "point" | "flex" | "dead" | "swim" | "punch" | "think" | "shrug" | "sit" | "wave";
export type MascotMood = "happy" | "scared" | "smug" | "dead" | "angry" | "shock";

const limb = (x1: number, y1: number, x2: number, y2: number, w: number, c: string) =>
  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={c} strokeWidth={w} strokeLinecap="round" />;

/** Cara: ojos grandes (o aspas si dead), cejas según el humor, bigote y boca. */
const Face: React.FC<{ mood: MascotMood; t: number }> = ({ mood, t }) => {
  const blink = Math.sin(t * 2.3) > 0.985 ? 0.15 : 1;
  const eye = (cx: number) => mood === "dead"
    ? <g stroke={INK} strokeWidth={7} strokeLinecap="round">{limb(cx - 12, -12, cx + 12, 12, 7, INK)}{limb(cx - 12, 12, cx + 12, -12, 7, INK)}</g>
    : <g><ellipse cx={cx} cy={0} rx={mood === "shock" || mood === "scared" ? 22 : 18} ry={(mood === "shock" || mood === "scared" ? 26 : 21) * blink} fill="#fff" stroke={INK} strokeWidth={5} />
      <circle cx={cx + (mood === "smug" ? 5 : 0)} cy={mood === "smug" ? 4 : 2} r={mood === "scared" || mood === "shock" ? 6 : 9} fill={INK} /></g>;
  const brow = (cx: number, s: number) => {
    const a = mood === "angry" ? 14 * s : mood === "scared" ? -12 * s : mood === "smug" ? 6 * s : 0;
    const y = mood === "shock" || mood === "scared" ? -42 : -34;
    return <line x1={cx - 18} y1={y - a / 2} x2={cx + 18} y2={y + a / 2} stroke={INK} strokeWidth={8} strokeLinecap="round" />;
  };
  const mouth = mood === "happy" || mood === "smug" ? <path d="M -22 52 Q 0 74 24 50" fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" />
    : mood === "dead" ? <path d="M -18 58 L 18 58" stroke={INK} strokeWidth={7} strokeLinecap="round" />
    : mood === "angry" ? <path d="M -22 64 Q 0 48 22 64" fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" />
    : <ellipse cx={0} cy={60} rx={16} ry={mood === "shock" ? 22 : 15} fill="#5a1a1a" stroke={INK} strokeWidth={6} />;
  return <g>
    {eye(-30)}{eye(30)}{brow(-30, 1)}{brow(30, -1)}
    <path d="M -36 34 Q -18 22 0 32 Q 18 22 36 34 Q 22 46 0 40 Q -22 46 -36 34 Z" fill="#6a3a1a" stroke={INK} strokeWidth={4} />
    {mouth}
  </g>;
};

/** Mayday Mike (centro de los pies en 0,0; mide ~520 px a escala 1). */
export const Mike: React.FC<{ pose: MascotPose; mood: MascotMood; t: number; prop?: string; who?: string }> = ({ pose, mood, t, prop, who }) => {
  if (who === "earl") return <Earl pose={pose} mood={mood} t={t} prop={prop} />;
  const sw = Math.sin(t * 9), sl = Math.sin(t * 3);
  const jit = pose === "panic" ? 5 * Math.sin(t * 40) : 0;
  if (pose === "dead") {   // tumbado boca arriba, una pierna que tiembla
    return <g transform="translate(0,-40)">
      <g transform="rotate(-90)">
        {limb(-22, 10, -22, 150, 26, PANTS)}{limb(22, 10, 22 + 8 * Math.sin(t * 20), 150, 26, PANTS)}
        <rect x={-62} y={-180} width={124} height={190} rx={40} fill={SHIRT} stroke={INK} strokeWidth={6} />
        <rect x={-58} y={-176} width={116} height={150} rx={34} fill={VEST} stroke={INK} strokeWidth={6} />
        {limb(-60, -150, -110, -40, 22, SKIN)}{limb(60, -150, 110, -40, 22, SKIN)}
        <g transform="translate(0,-270)"><circle r={96} fill={SKIN} stroke={INK} strokeWidth={7} /><Face mood="dead" t={t} />
          <path d="M -104 -40 Q 0 -150 104 -40 Z" fill={HAT} stroke={INK} strokeWidth={7} transform="rotate(25) translate(30,-40)" /></g>
      </g>
    </g>;
  }
  const horiz = pose === "swim";
  // brazos: [hombro izq → mano izq], [hombro dcho → mano dcha] en coordenadas del torso
  const arms: Record<string, [number, number, number, number]> = {
    stand: [-80, -40, 80, -40], panic: [-140, -300 + 20 * sw, 140, -300 - 20 * sw], run: [-90 * sw, -120, 90 * sw, -120],
    point: [-70, -30, 70, -330], flex: [-150, -250, 150, -250], swim: [-160, -200 + 80 * sw, 160, -200 - 80 * sw],
    punch: [-60, -120, 190, -220], think: [-70, -30, 30, -300], shrug: [-150, -230, 150, -230], sit: [-80, -60, 80, -60], wave: [-80, -40, 120 + 30 * sw, -330],
  };
  const [lx, ly, rx, ry] = arms[pose] ?? arms.stand;
  const legs = pose === "run" ? [-50 * sw, 50 * sw] : pose === "sit" ? [70, 70] : [0, 0];
  const body = <g transform={`translate(${jit},0)`}>
    {/* piernas */}
    {pose === "sit" ? <g>{limb(-24, -110, 70, -110, 28, PANTS)}{limb(24, -110, 90, -110, 28, PANTS)}{limb(70, -110, 70, -10, 26, PANTS)}{limb(90, -110, 96, -10, 26, PANTS)}</g>
      : <g>{limb(-24, -110, -24 + legs[0], -14, 28, PANTS)}{limb(24, -110, 24 + legs[1], -14, 28, PANTS)}
        <ellipse cx={-30 + legs[0]} cy={-8} rx={30} ry={14} fill="#fff" stroke={INK} strokeWidth={5} /><ellipse cx={30 + legs[1]} cy={-8} rx={30} ry={14} fill="#fff" stroke={INK} strokeWidth={5} /></g>}
    {/* torso con chaleco */}
    <rect x={-66} y={-300} width={132} height={200} rx={44} fill={SHIRT} stroke={INK} strokeWidth={6} />
    <path d="M -62 -270 Q -62 -296 -30 -296 L -12 -296 L -12 -116 L -50 -116 Q -62 -116 -62 -130 Z" fill={VEST} stroke={INK} strokeWidth={6} />
    <path d="M 62 -270 Q 62 -296 30 -296 L 12 -296 L 12 -116 L 50 -116 Q 62 -116 62 -130 Z" fill={VEST} stroke={INK} strokeWidth={6} />
    {[-250, -200, -150].map((y) => <line key={y} x1={-56} y1={y} x2={-18} y2={y} stroke="#fff" strokeWidth={6} opacity={0.85} />)}
    {/* brazos */}
    {limb(-56, -270, lx, ly, 24, SKIN)}{limb(56, -270, rx, ry, 24, SKIN)}
    <circle cx={lx} cy={ly} r={17} fill={SKIN} stroke={INK} strokeWidth={4} /><circle cx={rx} cy={ry} r={17} fill={SKIN} stroke={INK} strokeWidth={4} />
    {pose === "flex" ? <g><circle cx={-110} cy={-262} r={26} fill={SKIN} stroke={INK} strokeWidth={4} /><circle cx={110} cy={-262} r={26} fill={SKIN} stroke={INK} strokeWidth={4} /></g> : null}
    {prop === "fish" ? <g transform={`translate(${rx},${ry})`}><ellipse cx={30} rx={44} ry={20} fill="#9ac0d8" stroke={INK} strokeWidth={5} /><path d="M 70 0 L 96 -20 L 96 20 Z" fill="#9ac0d8" stroke={INK} strokeWidth={5} /><circle cx={6} cy={-4} r={5} fill={INK} /></g> : null}
    {prop === "phone" ? <rect x={rx - 18} y={ry - 50} width={36} height={64} rx={8} fill={INK} /> : null}
    {prop === "hotdog" ? <g transform={`translate(${rx},${ry - 20}) rotate(-20)`}><rect x={-46} y={-14} width={92} height={28} rx={14} fill="#f3c27a" stroke={INK} strokeWidth={5} /><rect x={-40} y={-8} width={80} height={16} rx={8} fill="#c8503a" /><path d="M -34 -2 q 10 -8 20 0 q 10 8 20 0 q 10 -8 20 0" stroke="#ffcf3a" strokeWidth={4} fill="none" /></g> : null}
    {prop === "drink" ? <g transform={`translate(${rx},${ry})`}><path d="M -20 -60 L 20 -60 L 12 10 L -12 10 Z" fill="#ffd2e4" stroke={INK} strokeWidth={5} /><line x1={8} y1={-60} x2={24} y2={-92} stroke="#ff5a4a" strokeWidth={6} /></g> : null}
    {/* cabeza con casco */}
    <g transform={`translate(0,-400) rotate(${pose === "think" ? -8 : pose === "shrug" ? 6 : 2 * sl})`}>
      <circle r={96} fill={SKIN} stroke={INK} strokeWidth={7} />
      <circle cx={-96} cy={10} r={18} fill={SKIN} stroke={INK} strokeWidth={5} /><circle cx={96} cy={10} r={18} fill={SKIN} stroke={INK} strokeWidth={5} />
      <Face mood={mood} t={t} />
      <path d="M -108 -44 Q -104 -150 0 -152 Q 104 -150 108 -44 Z" fill={HAT} stroke={INK} strokeWidth={7} />
      <rect x={-124} y={-52} width={248} height={22} rx={11} fill={HAT} stroke={INK} strokeWidth={6} />
      <text y={-80} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={46} fill={INK}>M</text>
    </g>
    {pose === "panic" || mood === "scared" ? [0, 1, 2].map((i) => <path key={i} d={`M ${-150 + i * 18} ${-520 - i * 14} q 8 -20 0 -40`} stroke="#9ad6ff" strokeWidth={8} fill="none" strokeLinecap="round" opacity={0.5 + 0.5 * Math.sin(t * 8 + i)} />) : null}
  </g>;
  return horiz ? <g transform="translate(230,-170) rotate(-80)">{body}</g> : body;   // nadando: girado sobre los pies y recentrado
};


/* ---------------------------------------------------------------------------------------------
 * Earl (Luis, 10-12-2026): protagonista fijo del humor «What if…». Caricatura de paleto estadounidense, PROPIA del canal:
 * mullet castaño, gorra de camionero roja con malla blanca y «USA», camisa de cuadros roja SIN mangas, barriga cervecera,
 * vaqueros, botas camperas, barba de tres días, nariz quemada por el sol y una sonrisa a la que le falta un diente.
 * ------------------------------------------------------------------------------------------- */
const E_SKIN = "#f2b88f", E_HAIR = "#7a4a22", E_CAP = "#d6262e", E_SHIRT = "#c8282e", E_JEAN = "#3d5f99", E_BOOT = "#7a4a22";

const EarlFace: React.FC<{ mood: MascotMood; t: number; open?: number }> = ({ mood, t, open = 0 }) => {
  const blink = Math.sin(t * 2.1) > 0.985 ? 0.15 : 1;
  const half = mood === "smug" || mood === "happy";   // párpados caídos: cara de «esto lo arreglo yo»
  const eye = (cx: number) => mood === "dead"
    ? <g>{limb(cx - 13, -13, cx + 13, 13, 7, INK)}{limb(cx - 13, 13, cx + 13, -13, 7, INK)}</g>
    : <g><ellipse cx={cx} cy={0} rx={mood === "shock" || mood === "scared" ? 22 : 17} ry={(mood === "shock" || mood === "scared" ? 25 : 18) * blink} fill="#fff" stroke={INK} strokeWidth={5} />
      <circle cx={cx + (mood === "smug" ? 4 : 0)} cy={half ? 5 : 2} r={mood === "scared" || mood === "shock" ? 6 : 8} fill={INK} />
      {half && blink === 1 ? <path d={`M ${cx - 18} -4 Q ${cx} -14 ${cx + 18} -4 L ${cx + 18} -20 L ${cx - 18} -20 Z`} fill={E_SKIN} stroke={INK} strokeWidth={4} /> : null}</g>;
  const brow = (cx: number, sgn: number) => {
    const a = mood === "angry" ? 14 * sgn : mood === "scared" ? -12 * sgn : mood === "smug" ? -6 * sgn : 0;
    return <line x1={cx - 20} y1={-32 - a / 2} x2={cx + 20} y2={-32 + a / 2} stroke={E_HAIR} strokeWidth={10} strokeLinecap="round" />;
  };
  const grin = mood === "happy" || mood === "smug";
  return <g>
    {eye(-30)}{eye(30)}{brow(-30, 1)}{brow(30, -1)}
    <ellipse cx={4} cy={22} rx={16} ry={13} fill="#f07a6a" stroke={INK} strokeWidth={4} />{/* nariz quemada */}
    {/* barba de tres días */}
    {[...Array(22)].map((_, i) => <circle key={i} cx={-62 + (i % 11) * 12.5} cy={58 + Math.floor(i / 11) * 16 + ((i * 7) % 5)} r={2.6} fill="#6a4a30" opacity={0.7} />)}
    {open > 0.06
      ? (grin   // hablando: la mandíbula baja con cada sílaba (dientes de arriba con el hueco, lengua)
        ? <g><path d={`M -40 44 Q 0 ${70 + 46 * open} 42 44 Z`} fill="#5a1a1a" stroke={INK} strokeWidth={6} />
          <ellipse cx={4} cy={52 + 24 * open} rx={18} ry={6 + 6 * open} fill="#e0606a" />
          <path d="M -36 46 Q 0 56 38 46 L 38 44 L -36 44 Z" fill="#fff" /><rect x={-6} y={44} width={14} height={10} fill="#5a1a1a" /></g>
        : <g><ellipse cx={0} cy={58 + 4 * open} rx={22 - 5 * open} ry={5 + 22 * open} fill="#5a1a1a" stroke={INK} strokeWidth={6} />
          <ellipse cx={0} cy={62 + 14 * open} rx={12 - 3 * open} ry={3 + 5 * open} fill="#e0606a" />
          <rect x={-10} y={53 - 18 * open} width={20} height={6} rx={2} fill="#fff" opacity={open > 0.3 ? 1 : 0} /></g>)
      : grin
      ? <g><path d="M -40 44 Q 0 92 42 44 Z" fill="#fff" stroke={INK} strokeWidth={6} /><rect x={-6} y={44} width={14} height={20} fill={INK} />{/* le falta un diente */}
        <path d="M -40 44 Q 0 92 42 44" fill="none" stroke={INK} strokeWidth={6} /></g>
      : mood === "dead" ? <path d="M -20 60 L 20 60" stroke={INK} strokeWidth={7} strokeLinecap="round" />
      : mood === "angry" ? <path d="M -24 66 Q 0 50 24 66" fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" />
      : <ellipse cx={0} cy={60} rx={17} ry={mood === "shock" ? 22 : 14} fill="#5a1a1a" stroke={INK} strokeWidth={6} />}
  </g>;
};

// Rig de Earl (10-12-2026, «más realismo en las animaciones»): extremidades de dos tramos (codo, rodilla) por ángulos,
// postura que entra con anticipación y rebote, boca que habla, mullet y barriga con inercia, ciclos de andar y correr.
type Rig = { la: [number, number]; ra: [number, number]; ll: [number, number]; rl: [number, number]; lean: number; tilt: number; crouch: number };
const R = (la: [number, number], ra: [number, number], ll: [number, number] = [0, 0], rl: [number, number] = [0, 0], lean = 0, tilt = 0, crouch = 0): Rig => ({ la, ra, ll, rl, lean, tilt, crouch });
// ángulos en grados desde «colgando hacia abajo» (+ = hacia delante/arriba por su lado)
const POSES: Record<string, Rig> = {
  stand: R([8, 10], [8, 10]), talk: R([20, 60], [-10, 5]), point: R([10, 15], [160, 10], [0, 0], [0, 0], 0, -6), think: R([25, 120], [10, 20], [0, 0], [0, 0], 0, -10),
  shrug: R([60, 110], [60, 110], [0, 0], [0, 0], 0, 8), panic: R([150, 30], [150, 30], [10, -20], [-10, 20], 0, 0, 6), flex: R([95, 120], [95, 120], [12, -10], [12, -10], 0, 0, 10),
  punch: R([40, 90], [92, 0], [20, -30], [-20, 10], 12, -4), wave: R([8, 10], [150, -40]), sit: R([30, 60], [30, 60], [90, -90], [90, -90], 0, 0, 0),
  cheer: R([165, 10], [165, 10], [0, 0], [0, 0], 0, -8), facepalm: R([10, 15], [120, 130], [0, 0], [0, 0], 4, 14), cross_arms: R([60, 120], [60, 120]),
};

// Variantes de Earl para elegir (Luis, 11-12-2026: «le falta algo, lo veo muy pequeño, una pierna medio bugueada»).
// head/upper = escala de cabeza y tronco; leg = largo de piernas; limb = grosor de brazos y piernas; belly = barriga.
type Look = { head: number; upper: number; leg: number; limb: number; belly: number; shades?: boolean; mustache?: boolean; toothpick?: boolean; eyes?: number; tank?: boolean };
export const EARL_LOOKS: Record<string, Look> = {
  classic: { head: 1, upper: 1, leg: 1, limb: 1, belly: 1 },
  chunky: { head: 1.0, upper: 1.08, leg: 1.0, limb: 1.45, belly: 1.25, shades: true, toothpick: true },
  chibi: { head: 1.4, upper: 0.92, leg: 0.8, limb: 1.35, belly: 1.15, eyes: 1.3 },
  big: { head: 0.92, upper: 1.18, leg: 1.12, limb: 1.55, belly: 1.4, shades: true, mustache: true, tank: true },
};

const seg = (x: number, y: number, a1: number, a2: number, l1: number, l2: number, side: number) => {
  const r1 = ((side * a1) * Math.PI) / 180, r2 = ((side * (a1 + a2)) * Math.PI) / 180;
  const ex = x + Math.sin(r1) * l1, ey = y + Math.cos(r1) * l1, hx = ex + Math.sin(r2) * l2, hy = ey + Math.cos(r2) * l2;
  return { ex, ey, hx, hy };
};

export const Earl: React.FC<{ pose: MascotPose | string; mood: MascotMood; t: number; prop?: string; bt?: number; talk?: boolean; facing?: number; seat?: string; look?: string }> = ({ pose, mood, t, prop, bt = 1, talk = true, seat, look = "classic" }) => {
  const lk = EARL_LOOKS[look] ?? EARL_LOOKS.classic;
  const run = pose === "run", walk = pose === "walk";
  const cyc = run ? t * 11 : t * 6.5;
  let rig = POSES[pose as string] ?? POSES.stand;
  if (run || walk) {
    const a = run ? 45 : 25, s1 = Math.sin(cyc);
    rig = R([-a * s1, run ? 80 : 20], [a * s1, run ? 80 : 20], [a * s1, run ? -50 * Math.max(0, -s1) - 20 : -18 * Math.max(0, -s1)], [-a * s1, run ? -50 * Math.max(0, s1) - 20 : -18 * Math.max(0, s1)], run ? 10 : 2, 0, 0);
  }
  // entrada de la postura: parte de «stand», se pasa un 10 % y vuelve (anticipación + rebote)
  const k = bt < 0.32 ? EASE.out(clamp(bt / 0.32)) * 1.1 - 0.1 * clamp((bt - 0.22) / 0.1) : 1;
  const st = POSES.stand, mix = (a: number, b: number) => a + (b - a) * k;
  const m2 = (a: [number, number], b: [number, number]): [number, number] => [mix(a[0], b[0]), mix(a[1], b[1])];
  const r: Rig = run || walk ? rig : { la: m2(st.la, rig.la), ra: m2(st.ra, rig.ra), ll: m2(st.ll, rig.ll), rl: m2(st.rl, rig.rl), lean: mix(0, rig.lean), tilt: mix(0, rig.tilt), crouch: mix(0, rig.crouch) };
  const breath = 3 * Math.sin(t * 2.2), bob = run ? 14 * Math.abs(Math.sin(cyc)) : walk ? 6 * Math.abs(Math.sin(cyc)) : pose === "cheer" ? 46 * Math.abs(Math.sin(t * 5)) : 0;
  // peso que cambia de pie en reposo (nunca estatua) y aplastamiento al pisar
  const sway = run || walk || pose === "sit" ? 0 : 5 * Math.sin(t * 1.1), squash = run || walk ? 1 - 0.03 * (1 - Math.abs(Math.sin(cyc))) : pose === "cheer" ? 1 + 0.05 * Math.cos(t * 10) : 1;
  const jit = pose === "panic" ? 5 * Math.sin(t * 40) : 0;
  const legDy = -130 * (lk.leg - 1);   // con piernas más largas o más cortas, todo lo de arriba sube o baja
  const hipY = -130 + legDy + r.crouch * 4 - bob, sit = pose === "sit";
  const speech = useContext(SpeechCtx), mouthOpen = talk && mood !== "dead" ? speech : 0;   // boca sincronizada con la voz (Speech.ts)
  const head = (m: MascotMood) => <g>
    <path d={`M -86 -10 Q ${-112 - 6 * Math.sin(t * 9)} 90 -70 ${130 + 8 * Math.sin(t * 9) + 14 * mouthOpen} L 70 ${130 + 8 * Math.sin(t * 9 + 0.5) + 14 * mouthOpen} Q ${112 + 6 * Math.sin(t * 9)} 90 86 -10 Z`} fill={E_HAIR} stroke={INK} strokeWidth={6} />
    <circle r={94} fill={E_SKIN} stroke={INK} strokeWidth={7} />
    <circle cx={-94} cy={12} r={17} fill={E_SKIN} stroke={INK} strokeWidth={5} /><circle cx={94} cy={12} r={17} fill={E_SKIN} stroke={INK} strokeWidth={5} />
    <g transform={`scale(${lk.eyes ?? 1},1)`}><EarlFace mood={m} t={t} open={m === "dead" ? 0 : mouthOpen} /></g>
    <path d="M -102 -40 Q -100 -150 0 -154 Q 100 -150 102 -40 Z" fill={E_CAP} stroke={INK} strokeWidth={7} />
    <path d="M -64 -44 Q -60 -140 0 -144 Q 60 -140 64 -44 Z" fill="#fff" stroke={INK} strokeWidth={5} />
    {[...Array(6)].map((_, i) => <line key={i} x1={-52 + i * 20} y1={-130} x2={-52 + i * 20} y2={-50} stroke="#ddd" strokeWidth={3} />)}
    <text y={-76} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={38} fill={E_CAP} stroke={INK} strokeWidth={1.5}>USA</text>
    <path d="M -110 -46 Q 0 -66 150 -30 Q 160 -18 140 -14 Q 0 -40 -110 -30 Z" fill={E_CAP} stroke={INK} strokeWidth={6} />
    {lk.shades ? <g transform="translate(0,-30)">{/* gafas de sol de gasolinera */}
      <path d="M -74 -8 L -8 -8 L -14 24 Q -40 34 -68 24 Z M 8 -8 L 74 -8 L 68 24 Q 40 34 14 24 Z" fill="#1d1d22" stroke={INK} strokeWidth={5} />
      <line x1={-8} y1={-4} x2={8} y2={-4} stroke={INK} strokeWidth={6} /><path d="M -60 -2 L -40 -2 M 22 -2 L 42 -2" stroke="#7ad0ff" strokeWidth={5} strokeLinecap="round" /></g> : null}
    {lk.mustache ? <path d="M -46 46 Q -24 30 0 40 Q 24 30 46 46 Q 40 62 24 54 Q 10 48 0 52 Q -10 48 -24 54 Q -40 62 -46 46 Z" fill={E_HAIR} stroke={INK} strokeWidth={4} /> : null}
    {lk.toothpick ? <line x1={30} y1={62} x2={84} y2={52 + 6 * Math.sin(t * 3)} stroke="#e8c88a" strokeWidth={6} strokeLinecap="round" /> : null}
  </g>;
  if (pose === "dead") {
    return <g transform="translate(0,-40) rotate(-90)">
      {limb(-24, 10, -24, 150, 30, E_JEAN)}{limb(24, 10, 24 + 8 * Math.sin(t * 20), 150, 30, E_JEAN)}
      <rect x={-72} y={-190} width={144} height={200} rx={56} fill="#fff" stroke={INK} strokeWidth={6} />
      {limb(-64, -160, -120, -40, 24, E_SKIN)}{limb(64, -160, 120, -40, 24, E_SKIN)}
      <g transform="translate(0,-280)">{head("dead")}</g>
    </g>;
  }
  const L = (x: number, y: number, a: [number, number], l1: number, l2: number, side: number, w: number, c: string, end: (hx: number, hy: number, ang: number) => React.ReactNode) => {
    const p = seg(x, y, a[0], a[1], l1, l2, side);
    return <g>{limb(x, y, p.ex, p.ey, w, c)}{limb(p.ex, p.ey, p.hx, p.hy, w * 0.92, c)}<circle cx={p.ex} cy={p.ey} r={w / 2} fill={c} />{end(p.hx, p.hy, side * (a[0] + a[1]))}</g>;
  };
  // Bota camperera: la misma forma, reflejada con scale(d) hacia el lado de la punta (antes la punta de la derecha se metía
  // hacia dentro y la bota salía rota: «esa pierna mal», Luis 11-12-2026).
  const boot = (hx: number, hy: number, ang: number, d: number) => <g transform={`translate(${hx},${hy}) rotate(${-ang * 0.3}) scale(${d},1) scale(${Math.sqrt(lk.limb)})`}>
    <path d="M -20 -16 L 14 -16 Q 20 -4 40 -2 Q 54 0 54 12 L 54 16 L -20 16 Z" fill={E_BOOT} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    <rect x={-22} y={12} width={22} height={8} rx={2} fill="#4a2a12" stroke={INK} strokeWidth={4} /><path d="M -16 -6 L 10 -6" stroke="#5a3418" strokeWidth={4} /></g>;
  const hw = 18 * Math.sqrt(lk.limb);
  const hand = (hx: number, hy: number) => <g transform={`translate(${hx},${hy})`}><ellipse rx={hw} ry={hw * 1.1} fill={E_SKIN} stroke={INK} strokeWidth={4} />
    <ellipse cx={hw * 0.85} cy={-hw * 0.35} rx={hw * 0.42} ry={hw * 0.62} transform={`rotate(-30 ${hw * 0.85} ${-hw * 0.35})`} fill={E_SKIN} stroke={INK} strokeWidth={4} /></g>;
  const sh = -282 + r.crouch * 4 - bob + breath * 0.5;
  const body = <g transform={`translate(${jit + sway},0) scale(${2 - squash},${squash})`}>
    {/* piernas (detrás del torso) */}
    {sit && seat === "crate" ? <g><rect x={-90} y={-112} width={180} height={112} rx={6} fill="#c8963a" stroke={INK} strokeWidth={6} />{[-56, 0, 56].map((x) => <line key={x} x1={x} y1={-108} x2={x} y2={-4} stroke={INK} strokeWidth={4} opacity={0.4} />)}<rect x={-50} y={-76} width={100} height={36} fill="#f2e6c8" stroke={INK} strokeWidth={3} /><text x={0} y={-49} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={24} fill="#d6262e">BEER</text></g> : null}
    {sit ? <g>{limb(-26, -110, 74, -110, 32, E_JEAN)}{limb(26, -110, 94, -110, 32, E_JEAN)}{limb(74, -110, 74, -14, 30, E_JEAN)}{limb(94, -110, 100, -14, 30, E_JEAN)}</g>
      : <g>{/* las dos rodillas doblan hacia delante (antes la derecha doblaba al revés: la pierna «bugueada») */}
        {L(-34 * lk.upper, hipY, r.ll, 62 * lk.leg, 64 * lk.leg, 1, 32 * lk.limb, E_JEAN, (hx, hy, a) => boot(hx, hy + 6, a, run || walk ? 1 : -1))}
        {L(34 * lk.upper, hipY, r.rl, 62 * lk.leg, 64 * lk.leg, run || walk ? 1 : -1, 32 * lk.limb, E_JEAN, (hx, hy, a) => boot(hx, hy + 6, a, 1))}</g>}   {/* de frente, punteras hacia fuera; andando, las dos hacia delante */}
    <g transform={`rotate(${r.lean} 0 ${hipY}) translate(0,${legDy + r.crouch * 4 - bob}) translate(0,-130) scale(${lk.upper}) translate(0,130)`}>
      {/* brazo de atrás */}
      {L(-66, -278 + breath * 0.5, r.la, 82, 78, -1, 26 * lk.limb, E_SKIN, (hx, hy) => hand(hx, hy))}
      <path d={`M -74 -300 L 74 -300 Q ${96 + breath} -200 84 -120 Q 0 ${-86 + breath} -84 -120 Q ${-96 - breath} -200 -74 -300 Z`} fill="#fff" stroke={INK} strokeWidth={6} />
      <ellipse cx={4} cy={-160 + 4 * Math.sin(t * 9) * (run ? 1 : 0.2)} rx={(70 + breath) * lk.belly} ry={52 * Math.min(lk.belly, 1.12)} fill="#fff" stroke={INK} strokeWidth={5} />
      {lk.tank ? <ellipse cx={-20} cy={-170} rx={16} ry={10} fill="#e8d8a8" opacity={0.8} /> : null}{/* mancha de mostaza */}
      {[-1, 1].map((d) => <g key={d}>
        <path d={`M ${74 * d} -300 Q ${96 * d} -200 ${84 * d} -120 L ${34 * d} -112 L ${26 * d} -296 Z`} fill={E_SHIRT} stroke={INK} strokeWidth={6} />
        {[-270, -230, -190, -150].map((y) => <line key={y} x1={30 * d} y1={y} x2={88 * d} y2={y} stroke="#7a1418" strokeWidth={6} />)}
        {[48, 66].map((x) => <line key={x} x1={x * d} y1={-296} x2={x * d} y2={-116} stroke="#7a1418" strokeWidth={6} />)}
      </g>)}
      <path d="M -74 -300 L -30 -300 L -40 -116 L -84 -120 Q -96 -200 -74 -300 Z" fill="#000" opacity={0.14} />
      <ellipse cx={0} cy={-300} rx={64} ry={16} fill="#000" opacity={0.18} />
      <rect x={-80} y={-128} width={160} height={20} rx={6} fill="#5a3a1a" stroke={INK} strokeWidth={4} /><rect x={-20} y={-132} width={40} height={28} rx={4} fill="#d8b23a" stroke={INK} strokeWidth={4} />
      <g transform={`translate(0,${-410 + breath * 0.6 - 94 * (lk.head - 1)}) rotate(${r.tilt + 2 * Math.sin(t * 3)}) scale(${lk.head / lk.upper})`}>{head(mood)}</g>
      {/* brazo de delante con el objeto en la mano */}
      {L(66, sh + 4 - legDy, r.ra, 82, 78, 1, 26 * lk.limb, E_SKIN, (hx, hy) => <g>{hand(hx, hy)}
        {prop === "beer" ? <g transform={`translate(${hx},${hy - 10})`}><rect x={-20} y={-46} width={40} height={64} rx={8} fill="#c9d3dc" stroke={INK} strokeWidth={5} /><rect x={-20} y={-24} width={40} height={20} fill="#2f6bd8" /></g> : null}
        {prop === "flag" ? <g transform={`translate(${hx},${hy})`}><line x1={0} y1={0} x2={0} y2={-220} stroke="#8a6a3a" strokeWidth={8} />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => <path key={i} d={`M 0 ${-220 + i * 13.7} Q 75 ${-220 + i * 13.7 + 6 * Math.sin(t * 5)} 150 ${-220 + i * 13.7} L 150 ${-206 + i * 13.7} Q 75 ${-206 + i * 13.7 + 6 * Math.sin(t * 5)} 0 ${-206 + i * 13.7} Z`} fill={i % 2 ? "#fff" : "#d6262e"} />)}
          <rect x={0} y={-220} width={64} height={52} fill="#2a3f8a" /></g> : null}
        {prop === "hotdog" ? <g transform={`translate(${hx},${hy - 20}) rotate(-20)`}><rect x={-46} y={-14} width={92} height={28} rx={14} fill="#f3c27a" stroke={INK} strokeWidth={5} /><rect x={-40} y={-8} width={80} height={16} rx={8} fill="#c8503a" /></g> : null}
        {prop === "phone" ? <rect x={hx - 18} y={hy - 50} width={36} height={64} rx={8} fill={INK} /> : null}
        {prop === "map" ? <g transform={`translate(${hx},${hy - 40})`}><rect x={-70} y={-50} width={140} height={100} fill="#f2e6c8" stroke={INK} strokeWidth={4} /><path d="M -50 -20 Q 0 30 50 -30" stroke="#d6262e" strokeWidth={5} fill="none" strokeDasharray="10 8" /></g> : null}
      </g>)}
    </g>
    {pose === "panic" || mood === "scared" ? [0, 1, 2].map((i) => <path key={i} d={`M ${-150 + i * 18} ${-530 - i * 14} q 8 -20 0 -40`} stroke="#9ad6ff" strokeWidth={8} fill="none" strokeLinecap="round" opacity={0.5 + 0.5 * Math.sin(t * 8 + i)} />) : null}
    {run ? [0, 1, 2].map((i) => <line key={i} x1={-150 - i * 30} y1={-320 + i * 90} x2={-280 - i * 40} y2={-320 + i * 90} stroke="#fff" strokeWidth={10} strokeLinecap="round" opacity={0.7} />) : null}
  </g>;
  return pose === "swim" ? <g transform="translate(230,-170) rotate(-80)">{body}</g> : body;
};

const MascotG: React.FC<GP> = ({ g, bt, t }) => {
  const gd0 = useContext(GroundCtx);
  // En escenario 3D Earl es 3D (elegido por Luis, 11-12-2026): lo dibuja Toon3D con la luz y la sombra del escenario. look "2d" lo fuerza en dibujo plano.
  if (g.look === "3d" || ["secondary", "dad", "mom", "brother", "sister", "girlfriend", "dog", "cat", "cop", "boss", "doctor", "cashier", "loretta", "mei", "grandma", "mocker", "santa", "margaret"].includes(String(g.who)) || (gd0 && g.look !== "2d")) return null;   // el secundario solo existe en 3D; en un escenario 3D NUNCA sale un muñeco plano sin pedirlo (look "2d"): 21-12-2026, `who: "gary"` ponía al de casco amarillo junto a Earl
  const mv = g.move as [number, number] | undefined, md = (g.move_s as number) ?? 1.6;
  const gd = gd0;
  const fx = mv ? mv[0] + (mv[1] - mv[0]) * EASE.inOut(clamp(bt / md)) : (g.x as number ?? 0.5);
  // En escenario 3D: pies en el suelo a su profundidad y 1,8 m de alto a la escala del mundo. En 2D: tamaño pedido, con tope de 1/4 de pantalla.
  const on = gd ? personOnSet(gd.name, gd.t, fx, (g.size as number) ?? EARL_SIZE, gd.shot ?? 0) : null;
  const x = on ? on.x : fx * SW, y = on ? on.y : (g.y as number) ?? 1330;
  const s = on ? on.h / MASCOT_H : Math.min(((g.scale as number) ?? 1) * 1.25, MAX_PX / MASCOT_H);
  const k = EASE.out(clamp(bt / 0.28));
  const bob = g.pose === "run" && g.who !== "earl" ? 10 * Math.abs(Math.sin(t * 9)) : 0;   // norma común: los pies no se despegan del suelo (el rig ya hace los saltos)
  const fig = (g.who as string) === "earl"
    ? <Earl pose={(g.pose as string) ?? "stand"} mood={(g.mood as MascotMood) ?? "smug"} t={t} bt={bt} prop={g.prop as string | undefined} talk={g.talk !== false} seat={g.seat as string | undefined} look={(g.look as string) ?? EARL_LOOK} />
    : <Mike pose={(g.pose as MascotPose) ?? "stand"} mood={(g.mood as MascotMood) ?? "happy"} t={t} prop={g.prop as string | undefined} />;
  // En escenario 3D el personaje se «integra» (Luis, 11-12-2026: «entre el 3D y el personaje no pega»), con la luz del escenario:
  // contorno grueso exterior como el casco invertido del 3D, sombreado de dibujo animado (2 tonos) en el lado contrario al sol y
  // sombra proyectada en el suelo hacia donde caen las del 3D. `integrate: false` lo quita (para comparar).
  const integ = !!gd && g.integrate !== false;
  const sun = gd ? sunOf(gd.name) : [6, 10, 6];
  const shadeLeft = sun[0] > 0, skew = Math.max(-1.2, Math.min(1.2, -sun[0] / sun[1] * 1.6)), id = `ig${Math.round(x)}${Math.round(fx * 1000)}`;
  return <g transform={`translate(${x},${y - bob}) scale(${(g.flip ? -1 : 1) * s * (0.85 + 0.15 * k)},${s * (0.85 + 0.15 * k)})`} opacity={clamp(bt / 0.12)}>
    {integ ? <defs>
      <filter id={`${id}o`} x="-30%" y="-30%" width="160%" height="160%"><feMorphology in="SourceAlpha" operator="dilate" radius={7} result="d" />
        <feFlood floodColor={INK} /><feComposite in2="d" operator="in" result="o" /><feMerge><feMergeNode in="o" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      <filter id={`${id}s`}><feColorMatrix type="matrix" values="0 0 0 0 0.12  0 0 0 0 0.12  0 0 0 0 0.16  0 0 0 0.26 0" /></filter>
      <filter id={`${id}d`}><feColorMatrix type="matrix" values="0.62 0 0 0 0.02  0 0.6 0 0 0.03  0 0 0.7 0 0.08  0 0 0 1 0" /></filter>
      <mask id={`${id}m`} maskUnits="userSpaceOnUse" x="-400" y="-900" width="800" height="1000">
        <rect x={shadeLeft ? -400 : 30} y={-900} width={370} height={1000} fill="#fff" transform={`rotate(${shadeLeft ? -8 : 8} 0 -300)`} /></mask>
    </defs> : null}
    {integ
      ? <g transform={`matrix(1,0,${skew},-0.32,0,0)`} filter={`url(#${id}s)`}>{fig}</g>   /* sombra proyectada, con la forma del cuerpo */
      : <ellipse cx={0} cy={6 + bob} rx={110 * (1 - Math.min(0.4, Math.abs(bob) / 120))} ry={18} fill="#000" opacity={0.22} />}
    {integ ? <ellipse cx={0} cy={6} rx={90} ry={14} fill="#000" opacity={0.28} /> : null}
    <g filter={integ ? `url(#${id}o)` : undefined}>{fig}</g>
    {integ ? <g mask={`url(#${id}m)`} filter={`url(#${id}d)`} opacity={0.55}>{fig}</g> : null}
  </g>;
};

/** Tiburón de dibujo (de perfil, boca que se abre). swim = cruza; bite = se lanza y muerde; circle = solo la aleta dando vueltas; flee = huye. */
export const Shark: React.FC<{ open: number; t: number }> = ({ open, t }) => {
  const tail = 10 * Math.sin(t * 6);
  return <g>
    <path d={`M -330 0 Q -250 -110 0 -110 Q 230 -110 330 -20 Q 250 ${30 + 60 * open} 120 ${70} Q -60 110 -250 40 Q -300 20 -330 0 Z`} fill="#7d8fa3" stroke={INK} strokeWidth={8} />
    <path d="M -230 20 Q -60 100 140 66 Q 250 40 320 -10 Q 240 50 120 70 Q -60 108 -230 20 Z" fill="#e8eef3" />
    <path d="M -40 -104 L 30 -250 L 90 -104 Z" fill="#7d8fa3" stroke={INK} strokeWidth={8} />
    <path d={`M -320 0 L -440 ${-120 + tail} L -400 0 L -440 ${110 + tail} Z`} fill="#7d8fa3" stroke={INK} strokeWidth={8} />
    <path d="M 0 40 L 60 150 L 100 50 Z" fill="#7d8fa3" stroke={INK} strokeWidth={7} />
    <circle cx={190} cy={-46} r={20} fill="#fff" stroke={INK} strokeWidth={5} /><circle cx={196} cy={-44} r={10} fill={INK} />
    <line x1={150} y1={-74} x2={226} y2={-60} stroke={INK} strokeWidth={9} strokeLinecap="round" />
    {[0, 1, 2].map((i) => <path key={i} d={`M ${80 + i * 22} -30 q 6 30 0 60`} stroke={INK} strokeWidth={5} fill="none" opacity={0.6} />)}
    {/* boca con dientes */}
    <path d={`M 150 ${30} L 320 ${-10} L 300 ${20 + 70 * open} L 160 ${50 + 40 * open} Z`} fill="#5a1a22" stroke={INK} strokeWidth={6} opacity={open > 0.05 ? 1 : 0} />
    {open > 0.05 ? [0, 1, 2, 3, 4].map((i) => <path key={i} d={`M ${170 + i * 30} ${24 - i * 7} l 12 ${22 * open} l 12 ${-22 * open} Z`} fill="#fff" stroke={INK} strokeWidth={3} />) : null}
  </g>;
};

const SharkG: React.FC<GP> = ({ g, bt, t }) => {
  const m = (g.motion as string) ?? "swim"; const s = (g.scale as number) ?? 1; const flip = g.flip ? -1 : 1;
  let x = ((g.x as number) ?? 0.5) * SW, y = (g.y as number) ?? 1060, open = 0.15 + 0.15 * Math.sin(t * 3), rot = 3 * Math.sin(t * 2);
  if (m === "swim") x += flip * (-260 + 520 * clamp(bt / 3.5));
  if (m === "bite") { const p = EASE.out(clamp(bt / 0.45)); x += flip * (-320 + 320 * p); open = bt < 0.45 ? 0.2 + 0.8 * p : Math.max(0, 1 - (bt - 0.45) * 5); rot = -8 * flip * (1 - p); }
  if (m === "flee") { x += flip * (-900 * EASE.in(clamp(bt / 1.2))); open = 0.05; rot = 10 * flip; }
  if (m === "circle") {   // solo la aleta asoma y da vueltas
    const a = t * 1.6; const fx = ((g.x as number) ?? 0.5) * SW + 300 * Math.cos(a), fy = y + 40 * Math.sin(a);
    return <g transform={`translate(${fx},${fy}) scale(${Math.cos(a) > 0 ? 1 : -1},1)`}><path d="M -60 0 L 0 -150 L 70 0 Z" fill="#7d8fa3" stroke={INK} strokeWidth={8} />
      <path d="M -110 4 Q 0 -14 120 4" stroke="#fff" strokeWidth={8} fill="none" opacity={0.8} /></g>;
  }
  return <g transform={`translate(${x},${y}) rotate(${rot}) scale(${flip * s},${s})`}><Shark open={open} t={t} /></g>;
};

/** Aspa roja enorme encima («¡NO lo hagas!»), se dibuja en dos trazos. */
const CrossG: React.FC<GP> = ({ g, bt }) => {
  const c = ((g.y as number) ?? 1050), r = 300, a = clamp(bt / 0.18), b = clamp((bt - 0.14) / 0.18);
  return <g stroke="#ff2f2f" strokeWidth={46} strokeLinecap="round" opacity={0.95}>
    <line x1={SW / 2 - r} y1={c - r} x2={SW / 2 - r + 2 * r * a} y2={c - r + 2 * r * a} />
    {b > 0 ? <line x1={SW / 2 + r} y1={c - r} x2={SW / 2 + r - 2 * r * b} y2={c - r + 2 * r * b} /> : null}
  </g>;
};

/** Gaviota que cruza volando (con un perrito en el pico si hotdog). */
const GullG: React.FC<GP> = ({ g, bt, t }) => {
  const p = clamp(bt / 1.6); const x = -150 + (SW + 300) * p, y = ((g.y as number) ?? 820) - 120 * Math.sin(p * Math.PI); const f = 30 * Math.sin(t * 16);
  return <g transform={`translate(${x},${y}) scale(1.3)`}>
    <path d={`M -70 ${-f} Q -35 -30 0 0 Q 35 -30 70 ${-f}`} fill="none" stroke={INK} strokeWidth={10} strokeLinecap="round" />
    <ellipse cx={0} cy={8} rx={42} ry={20} fill="#fff" stroke={INK} strokeWidth={6} /><circle cx={38} cy={-6} r={16} fill="#fff" stroke={INK} strokeWidth={6} />
    <circle cx={42} cy={-9} r={4} fill={INK} /><path d="M 52 -4 L 76 2 L 52 8 Z" fill="#ffb020" stroke={INK} strokeWidth={3} />
    {g.hotdog ? <g transform="translate(86,8) rotate(15)"><rect x={-30} y={-9} width={60} height={18} rx={9} fill="#f3c27a" stroke={INK} strokeWidth={4} /><rect x={-26} y={-5} width={52} height={10} rx={5} fill="#c8503a" /></g> : null}
  </g>;
};


/** Río en llamas (el Cuyahoga ha ardido al menos 13 veces): banda de agua sucia con llamas que bailan y humo. */
const FireRiverG: React.FC<GP> = ({ g, bt, t }) => {
  const y = (g.y as number) ?? 1250, k = clamp(bt / 0.5);
  return <g>
    <rect x={0} y={y} width={SW} height={260} fill="#5a5a3a" /><rect x={0} y={y} width={SW} height={16} fill="#3a3a26" />
    {[...Array(9)].map((_, i) => { const x = 60 + i * 120, h = (110 + 60 * Math.sin(t * 7 + i * 1.7)) * k;
      return <g key={i} transform={`translate(${x},${y + 30})`}>
        <path d={`M -50 0 Q -40 ${-h * 0.6} 0 ${-h} Q 40 ${-h * 0.6} 50 0 Z`} fill="#ff7a1a" stroke={INK} strokeWidth={5} />
        <path d={`M -24 0 Q -16 ${-h * 0.4} 0 ${-h * 0.62} Q 16 ${-h * 0.4} 24 0 Z`} fill="#ffd23a" /></g>; })}
    {[...Array(5)].map((_, i) => <circle key={i} cx={120 + i * 200 + 30 * Math.sin(t + i)} cy={y - 260 - ((t * 60 + i * 90) % 300)} r={50 + i * 6} fill="#5a5a5a" opacity={0.35} />)}
  </g>;
};

/** Cohete que despega con Earl asomado por la ventanilla (salida de Ohio). */
const RocketG: React.FC<GP> = ({ g, bt, t }) => {
  const lift = EASE.in(clamp((bt - ((g.delay as number) ?? 0.4)) / 2.2)) * 1500, shake = 4 * Math.sin(t * 50);
  const x = ((g.x as number) ?? 0.5) * SW + shake, y = ((g.y as number) ?? 1420) - lift;
  return <g transform={`translate(${x},${y})`}>
    <path d={`M -60 0 Q 0 ${200 + 60 * Math.sin(t * 30)} 60 0 Z`} fill="#ffb020" stroke={INK} strokeWidth={6} /><path d="M -30 0 Q 0 120 30 0 Z" fill="#fff3a0" />
    <path d="M -80 -20 L -120 40 L -70 20 Z M 80 -20 L 120 40 L 70 20 Z" fill="#d6262e" stroke={INK} strokeWidth={6} />
    <path d="M -80 0 L -80 -420 Q 0 -620 80 -420 L 80 0 Z" fill="#f2f2f2" stroke={INK} strokeWidth={8} />
    <circle cx={0} cy={-330} r={52} fill="#9ad6ff" stroke={INK} strokeWidth={7} />
    <g transform="translate(0,-322) scale(0.34)"><circle r={94} fill={E_SKIN} stroke={INK} strokeWidth={10} /><EarlFace mood="happy" t={t} />
      <path d="M -102 -40 Q -100 -150 0 -154 Q 100 -150 102 -40 Z" fill={E_CAP} stroke={INK} strokeWidth={10} /></g>
    <text y={-170} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={44} fill="#d6262e">BYE</text>
    <text y={-120} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={44} fill="#2a3f8a">OHIO</text>
  </g>;
};


/* ---------------------------------------------------------------------------------------------
 * Gags gráficos de la referencia @elrizoloco «¿Y si te pierdes en Fabrik?» (Luis, 14-12-2026): en mitad del 3D, un panel que cuenta el
 * chiste como un diagrama. maze: laberinto con «YOU ARE HERE» y la etiqueta del día que cambia; xray: radiografía con un órgano que se
 * va de sitio; sfx_words: onomatopeyas que se amontonan («USA! USA!», «BOOM BOOM»).
 * --------------------------------------------------------------------------------------------- */
const rnd = (i: number) => { const v = Math.sin(i * 91.7 + 13.1) * 43758.5453; return v - Math.floor(v); };
const mazeCache = new Map<number, number[][]>();
function mazeWalls(seed: number, n: number) {   // laberinto perfecto por búsqueda en profundidad; 1 = pared derecha, 2 = pared abajo
  const key = seed * 100 + n; const c = mazeCache.get(key); if (c) return c;
  const cells = [...Array(n)].map(() => [...Array(n)].map(() => 3)); const seen = [...Array(n)].map(() => Array(n).fill(false));
  const st: [number, number][] = [[0, 0]]; seen[0][0] = true; let i = 0;
  while (st.length) { const [x, y] = st[st.length - 1]; const nb = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as [number, number][]).filter(([dx, dy]) => x + dx >= 0 && y + dy >= 0 && x + dx < n && y + dy < n && !seen[y + dy][x + dx]);
    if (!nb.length) { st.pop(); continue; } const [dx, dy] = nb[Math.floor(rnd(seed + i++) * nb.length)]; const nx = x + dx, ny = y + dy;
    if (dx === 1) cells[y][x] &= ~1; if (dx === -1) cells[ny][nx] &= ~1; if (dy === 1) cells[y][x] &= ~2; if (dy === -1) cells[ny][nx] &= ~2;
    seen[ny][nx] = true; st.push([nx, ny]); }
  mazeCache.set(key, cells); return cells;
}
function useClayLabels() {
  const ground = useContext(GroundCtx);
  return !!ground && has("clay_depth");
}
const MazeG: React.FC<GP> = ({ g, bt, t }) => {
  const n = 10, S = 600, x0 = (SW - S) / 2, y0 = 860, cs = S / n; const cells = mazeWalls(Number(g.seed ?? 7), n);
  const at = Number(g.at ?? 0); const cx = Math.floor(rnd(at * 3 + 1) * n), cy = Math.floor(rnd(at * 5 + 2) * n);
  const k = EASE.out(clamp(bt / 0.35)), flip = EASE.out(clamp((bt - 0.1) / 0.3));
  const path: string[] = [];
  cells.forEach((row, y) => row.forEach((w, x) => { if (w & 1 && x < n - 1) path.push(`M ${x0 + (x + 1) * cs} ${y0 + y * cs} v ${cs}`); if (w & 2 && y < n - 1) path.push(`M ${x0 + x * cs} ${y0 + (y + 1) * cs} h ${cs}`); }));
  if (useClayLabels()) return <Route g={g} bt={bt} t={t} path={path.join(" ")} cx={cx} cy={cy}/>;
  return <g opacity={k}>
    <rect x={x0 - 40} y={y0 - 230} width={S + 80} height={S + 270} rx={28} fill="#120a24" opacity={0.94} />
    <rect x={SW / 2 - 170} y={y0 - 205} width={340} height={44} rx={8} fill="#d6262e" /><text x={SW / 2} y={y0 - 172} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={30} fill="#fff">{String(g.label ?? "LOST SINCE").toUpperCase()}</text>
    <g transform={`translate(${SW / 2},${y0 - 105}) scale(1,${0.2 + 0.8 * flip})`}><rect x={-230} y={-50} width={460} height={100} rx={12} fill="#f4f4f2" stroke="#1d1d22" strokeWidth={5} />
      <text y={26} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={74} fill="#1d1d22">{String(g.day ?? "FRIDAY").toUpperCase()}</text></g>
    <rect x={x0} y={y0} width={S} height={S} fill="none" stroke="#ff3a8a" strokeWidth={8} />
    <path d={path.join(" ")} stroke="#7a5aff" strokeWidth={7} strokeLinecap="round" fill="none" style={{ filter: "drop-shadow(0 0 8px #7a5aff)" }} />
    <rect x={x0 + S - 6} y={y0 + 4} width={14} height={cs - 8} fill="#120a24" />
    <text x={x0 + S - 10} y={y0 - 14} textAnchor="end" fontFamily="Montserrat" fontWeight={900} fontSize={30} fill="#3aff7a">{String(g.exit ?? "EXIT")}</text>
    <circle cx={x0 + (cx + 0.5) * cs} cy={y0 + (cy + 0.5) * cs} r={16 + 4 * Math.sin(t * 8)} fill="#ff2a2a" stroke="#fff" strokeWidth={4} />
    <text x={x0 + (cx + 0.5) * cs + (cx > n / 2 ? -26 : 26)} y={y0 + (cy + 0.5) * cs - 22} textAnchor={cx > n / 2 ? "end" : "start"} fontFamily="Montserrat" fontWeight={900} fontSize={28} fill="#fff" stroke="#120a24" strokeWidth={6} paintOrder="stroke">{String(g.here ?? "YOU ARE HERE")}</text>
  </g>;
};
const SPOTS: Record<string, [number, number]> = { belly: [0, 120], chest: [0, 0], heart: [-30, -10], shoulder: [-120, -70], head: [0, -230], hand: [-200, 160], foot: [-55, 460], knee: [-55, 320], ear: [62, -230] };
const XrayG: React.FC<GP> = ({ g, bt, t }) => {
  if (useClayLabels()) return <Diagnosis g={g} bt={bt} t={t}/>;
  const k = EASE.out(clamp(bt / 0.3)), mv = EASE.inOut(clamp((bt - 0.5) / 1.0)); const cx = SW / 2 + 60, cy = 1020, glow = { filter: "drop-shadow(0 0 10px #6ad8ff)" };
  const a = SPOTS[String(g.from ?? "belly")] ?? SPOTS.belly, b = SPOTS[String(g.to ?? "shoulder")] ?? SPOTS.shoulder; const ox = a[0] + (b[0] - a[0]) * mv, oy = a[1] + (b[1] - a[1]) * mv;
  const shake = g.speaker === false ? 0 : 5 * Math.sin(t * 40);
  return <g opacity={k}>
    <rect x={70} y={600} width={SW - 140} height={960} rx={28} fill="#0a1a3a" opacity={0.95} />
    {g.speaker === false ? null : <g transform={`translate(240,${cy + 150})`}>{[0, 1, 2, 3].map((i) => { const r = 120 + ((t * 260 + i * 110) % 440); return <circle key={i} r={r} fill="none" stroke="#6ad8ff" strokeWidth={4} opacity={0.5 * (1 - r / 560)} />; })}
      <rect x={-95} y={-150} width={190} height={300} rx={14} fill="#1d1d22" stroke="#6ad8ff" strokeWidth={4} /><circle r={70 + 4 * Math.sin(t * 40)} fill="#2a2a30" stroke="#6ad8ff" strokeWidth={4} /></g>}
    <g transform={`translate(${cx + shake},${cy})`} stroke="#bfeeff" strokeWidth={9} fill="none" strokeLinecap="round" style={glow}>
      <circle cy={-230} r={95} fill="#0e2a52" /><circle cx={-32} cy={-240} r={22} /><circle cx={32} cy={-240} r={22} />
      <path d="M 0 -135 V 230" />{[-80, -40, 0, 40, 80].map((y) => <path key={y} d={`M -95 ${y} Q 0 ${y + 30} 95 ${y}`} />)}
      <path d="M -150 -110 H 150 M -150 -110 L -200 160 M 150 -110 L 200 160 M -80 230 Q 0 280 80 230 M -55 250 V 470 M 55 250 V 470" />
    </g>
    <ellipse cx={cx + ox + shake} cy={cy + oy} rx={58} ry={38} fill="#ff4a5a" stroke="#fff" strokeWidth={4} />
    <text x={cx + ox + shake} y={cy + oy - 52} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={34} fill="#ff4a5a" stroke="#0a1a3a" strokeWidth={6} paintOrder="stroke">{String(g.organ ?? "LIVER").toUpperCase()}</text>
  </g>;
};
const SFX_COL = ["#ff3a8a", "#3ad0ff", "#ffd23a", "#3aff7a", "#ff7a3a"];
const SfxWordsG: React.FC<GP> = ({ g, bt, t }) => {
  if (useClayLabels()) return <Chant g={g} bt={bt} t={t}/>;
  const words = ((g.words as string[] | undefined) ?? ["BOOM"]).slice(0, 8); const every = Number(g.every ?? 0.35);
  return <g>{words.map((w, i) => { const k = clamp((bt - i * every) / 0.18); if (k <= 0) return null; const s = 0.6 + 0.4 * EASE.out(k) + 0.25 * Math.max(0, 1 - (bt - i * every) / 0.3);
    const x = 200 + rnd(i * 7 + 3) * 680, y = 640 + (i % 4) * 110 + rnd(i * 3) * 40, r = (rnd(i * 11) - 0.5) * 24;
    return <g key={i} transform={`translate(${x},${y}) rotate(${r}) scale(${s})`}><text textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={64} fill={SFX_COL[i % SFX_COL.length]} stroke="#1d1d22" strokeWidth={10} paintOrder="stroke">{String(w).toUpperCase()}</text></g>; })}</g>;
};


/* Rótulos de videojuego/espía (pieza hud «game», 15-12-2026; referencia de 300.000 likes): misión, escaneo y jefe final. */
const MissionG: React.FC<GP> = ({ g, bt, t }) => {
  if (useClayLabels()) return <Mission g={g} bt={bt} t={t}/>;
  const k = EASE.out(clamp(bt / 0.25)), txt = String(g.text ?? "MISSION: WATER").toUpperCase(), n = Math.min(txt.length, Math.floor(bt * 30));
  return <g transform={`translate(${70 - 400 * (1 - k)},620)`}><rect width={Math.max(260, txt.length * 30 + 60)} height={74} rx={6} fill="#0b1220" stroke="#3aff9a" strokeWidth={4} />
    <text x={28} y={50} fontFamily="monospace" fontWeight={700} fontSize={40} fill="#3aff9a">{txt.slice(0, n)}{Math.floor(bt * 4) % 2 ? "_" : ""}</text></g>;
};
const ScanG: React.FC<GP> = ({ g, bt, t }) => {
  const x = Number(g.x ?? 0.5) * SW, y = Number(g.y ?? 0.55) * 1920, w = Number(g.w ?? 420), h = Number(g.h ?? 620), col = g.color === "red" ? "#ff3a3a" : "#3aff9a";
  const k = EASE.out(clamp(bt / 0.3)), sw = w * (1.4 - 0.4 * k), sh = h * (1.4 - 0.4 * k), L = 70, line = y - sh / 2 + ((t * 500) % sh);
  const c = (cx: number, cy: number, sx: number, sy: number) => <path d={`M ${cx} ${cy + sy * L} V ${cy} H ${cx + sx * L}`} stroke={col} strokeWidth={8} fill="none" />;
  return <g opacity={k}>{c(x - sw / 2, y - sh / 2, 1, 1)}{c(x + sw / 2, y - sh / 2, -1, 1)}{c(x - sw / 2, y + sh / 2, 1, -1)}{c(x + sw / 2, y + sh / 2, -1, -1)}
    {g.color === "red" ? null : <rect x={x - sw / 2} y={line} width={sw} height={4} fill={col} opacity={0.7} />}
    <rect x={x - sw / 2} y={y - sh / 2 - 66} width={String(g.text ?? "SCANNING...").length * 26 + 40} height={54} fill="#0b1220" stroke={col} strokeWidth={3} />
    <text x={x - sw / 2 + 20} y={y - sh / 2 - 27} fontFamily="monospace" fontWeight={700} fontSize={36} fill={col}>{String(g.text ?? "SCANNING...").toUpperCase()}</text></g>;
};
const BossG: React.FC<GP> = ({ g, bt, t }) => {
  if (useClayLabels()) return <Boss g={g} bt={bt} t={t}/>;
  const k = EASE.out(clamp(bt / 0.3)), hp = Math.max(0, Number(g.hp ?? 1) - Number(g.drain ?? 0) * clamp(bt / 1.2));
  return <g transform={`translate(${SW / 2},${700 - 200 * (1 - k)})`}>
    <rect x={-330} y={-70} width={660} height={170} rx={14} fill="#1d1010" stroke="#ffd23a" strokeWidth={6} />
    <text y={8} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={66} fill="#ffd23a" stroke="#1d1010" strokeWidth={6} paintOrder="stroke">{String(g.name ?? "FINAL BOSS").toUpperCase()}</text>
    <text x={-290} y={50} fontFamily="Montserrat" fontWeight={800} fontSize={30} fill="#fff">{String(g.sub ?? "CASHIER").toUpperCase()}</text>
    <rect x={-290} y={64} width={580} height={22} fill="#3a1a1a" /><rect x={-290} y={64} width={580 * hp} height={22} fill="#e02a2a" /></g>;
};

/** Marcador de videojuego retro INVENTADO (19-12-2026, vídeo de las setas): «PLAYER 1», vidas en corazones, puntos que suben y un cartel
 *  grande que entra de golpe: mode player1 | level_up | extra_life | game_over | combo | boss (con name, hp, drain: barra de vida por bloques) | hud. Letra de bloques, sin logos ni
 *  nada de juegos reales. Campos: mode, lives (0–9), score, text (cartel propio), add (puntos que suma en el beat). */
/** ¿El cartel grande del marcador repite el titular? («FINAL BOSS» bajo «FINAL BOSS YOUR LANDLORD», «PLAYER 1» bajo «PLAYER ONE»,
 *  «+1 LIFE» bajo «BONUS HEART +1»). Dos textos iguales uno encima del otro ensucian el plano y no aportan nada. */
export function arcadeDupe(banner: string, head: string): boolean {
  const norm = (x: string) => x.toUpperCase().replace(/\bONE\b/g, "1").replace(/HEARTS?|LIVES/g, "LIFE").replace(/[^A-Z0-9+ ]/g, " ").split(/\s+/).filter((w) => w.length >= 3 || /\d/.test(w));
  const h = new Set(norm(head)); return !!banner && norm(banner).some((w) => h.has(w));
}
const ArcadeG: React.FC<GP> = ({ g, bt, t }) => {
  const mode = String(g.mode ?? "hud"), lives = Math.max(0, Math.min(9, Number(g.lives ?? 3))), k = EASE.out(clamp(bt / 0.25));
  const score = Math.round(Number(g.score ?? 0) + Number(g.add ?? 0) * clamp(bt / 0.9));
  const big: Record<string, [string, string]> = { player1: ["PLAYER 1", "#ffd23a"], level_up: ["LEVEL UP!", "#5aff7a"], extra_life: ["+1 LIFE", "#ff5a8a"],
    game_over: ["GAME OVER", "#ff3a3a"], boss: ["FINAL BOSS", "#ffd23a"], combo: ["COMBO x" + (g.combo ?? 9), "#3ad6ff"] };
  const [txt0, col] = g.text ? [String(g.text).toUpperCase(), String(g.color ?? "#ffd23a")] : big[mode] ?? ["", "#fff"];
  const txt = arcadeDupe(txt0, String(g._head ?? "")) ? "" : txt0;   // si el titular ya lo dice, el cartel grande no lo repite (19-12-2026)
  const px = { fontFamily: "monospace", fontWeight: 900 as const, paintOrder: "stroke" as const, stroke: "#10101a" };
  const heart = (x: number, on: boolean) => <path key={x} transform={`translate(${x},0) scale(1.6)`} d="M0 3 L3 0 L6 0 L9 3 L12 0 L15 0 L18 3 L18 7 L9 16 L0 7 Z" fill={on ? "#ff3a5a" : "#3a3a48"} stroke="#10101a" strokeWidth={2} />;
  const pop = 1 + 0.35 * Math.max(0, 1 - bt / 0.18) - 0.05 * Math.sin(bt * 18) * Math.max(0, 1 - bt / 0.6);
  return <g>
    <g transform={`translate(0,${-120 * (1 - k)})`}>
      <rect x={30} y={200} width={SW - 60} height={86} rx={6} fill="#10101a" opacity={0.82} stroke="#ffffff" strokeWidth={4} />
      <text x={56} y={258} {...px} fontSize={38} fill="#ffd23a" strokeWidth={0}>1UP</text>
      <g transform="translate(150,226)">{[...Array(Math.max(lives, 3))].map((_, i) => heart(i * 36, i < lives))}</g>
      <text x={SW - 56} y={258} textAnchor="end" {...px} fontSize={38} fill="#fff" strokeWidth={0}>{String(score).padStart(6, "0")}</text></g>
    {txt && <g transform={`translate(${SW / 2},820) scale(${pop * k})`}>
      <text y={0} textAnchor="middle" {...px} fontSize={118} fill={col} strokeWidth={18}
        opacity={mode === "game_over" ? 1 : 0.75 + 0.25 * Math.round((Math.sin(t * 16) + 1) / 2)}>{txt}</text></g>}
    {mode === "boss" && (() => { const hp = Math.max(0, Number(g.hp ?? 1) - Number(g.drain ?? 0) * clamp(bt / 1.2));
      return <g transform={`translate(${SW / 2},${1500 + 160 * (1 - k)})`}>
        <text y={-30} textAnchor="middle" {...px} fontSize={44} fill="#fff" strokeWidth={10}>{String(g.name ?? "BOSS").toUpperCase()}</text>
        <rect x={-380} y={-6} width={760} height={46} fill="#10101a" stroke="#fff" strokeWidth={5} />
        {[...Array(20)].map((_, i) => i < Math.ceil(hp * 20) && <rect key={i} x={-372 + i * 37.4} y={2} width={33} height={30} fill={hp > 0.4 ? "#ff3a3a" : "#ffd23a"} />)}</g>; })()}</g>;
};

export const COMEDY_GRAPHICS: Record<string, React.FC<GP>> = { mascot: MascotG, shark: SharkG, cross: CrossG, gull: GullG, fire_river: FireRiverG, rocket: RocketG, maze: MazeG, xray: XrayG, sfx_words: SfxWordsG, mission: MissionG, scan: ScanG, boss: BossG, arcade: ArcadeG };

/** Fondos de humor: colores planos vivos con rayos de sol giratorios (*_burst), mar con olas y playa. */
export const ComedyLayer: React.FC<{ bg: string; t: number }> = ({ bg, t }) => {
  if (bg.endsWith("_burst")) {
    const c = bg === "pink_burst" ? "#ffa8cf" : "#ffe98a";
    return <g transform={`translate(${SW / 2},1050) rotate(${t * 8})`}>{[...Array(16)].map((_, i) =>
      <path key={i} d={`M 0 0 L ${2200 * Math.cos((i * 2 * Math.PI) / 16)} ${2200 * Math.sin((i * 2 * Math.PI) / 16)} L ${2200 * Math.cos(((i + 0.5) * 2 * Math.PI) / 16)} ${2200 * Math.sin(((i + 0.5) * 2 * Math.PI) / 16)} Z`} fill={c} opacity={0.6} />)}</g>;
  }
  if (bg === "sea") return <g>{[0, 1, 2, 3].map((i) => <path key={i} d={`M 0 ${900 + i * 260} ${[...Array(12)].map((_, j) => `Q ${j * 90 + 45} ${900 + i * 260 + 26 * Math.sin(t * 2 + j + i)} ${(j + 1) * 90} ${900 + i * 260}`).join(" ")}`} stroke="#fff" strokeWidth={8} fill="none" opacity={0.35} />)}
    <rect x={0} y={0} width={SW} height={760} fill="#8fd3ff" /><circle cx={860} cy={300} r={90} fill="#ffe46b" />
    <path d={`M 0 760 ${[...Array(12)].map((_, j) => `Q ${j * 90 + 45} ${760 + 22 * Math.sin(t * 2.2 + j)} ${(j + 1) * 90} 760`).join(" ")} L ${SW} 790 L 0 790 Z`} fill="#3fa9e6" /></g>;
  if (bg === "beach") return <g><circle cx={850} cy={330} r={95} fill="#ffe46b" /><rect x={0} y={1000} width={SW} height={180} fill="#3fa9e6" />
    <path d={`M 0 1000 ${[...Array(12)].map((_, j) => `Q ${j * 90 + 45} ${1000 + 18 * Math.sin(t * 2.4 + j)} ${(j + 1) * 90} 1000`).join(" ")}`} stroke="#fff" strokeWidth={10} fill="none" />
    <rect x={0} y={1170} width={SW} height={760} fill="#f3d58b" /><g transform="translate(180,1180)"><line x1={0} y1={0} x2={30} y2={-360} stroke="#7a5a3a" strokeWidth={10} />
      <path d="M -150 -330 Q 30 -470 210 -330 Z" fill="#ff5a4a" stroke={INK} strokeWidth={6} /></g></g>;
  return null;
};
