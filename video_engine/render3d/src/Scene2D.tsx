/**
 * Escenas ilustradas 2D (vectoriales) para documentales de crímenes reales.
 * Estilo: ilustración plana con sombreado suave, contorno de tinta, paleta apagada, grano de papel y luz dramática.
 * Personajes sin rostro detallado: solo rasgos visibles documentados (piel, pelo, vello facial, gafas, complexión, sombrero, ropa).
 * Misma interfaz de "staging" que Scene3D: el storyboard puede cambiar de 3D a 2D sin cambios de contenido.
 */
import { Ambience } from "./Ambience2D";
import React from "react";
import { AbsoluteFill, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { SceneProps, Figure, Traits } from "./Scene3D";
import { ComposedBack, ComposedFront, ComposedSubjectLight } from "./Composer";
import { GradeOverlay, gradeFilter } from "./Grade";
import { HookTitle } from "./HookTitle";
import { ScreenActions, WorldActions, EvidenceHighlights, cameraAt } from "./Living";
import {editorialScale} from "./EditorialCuts";
import { AtmosBack, AtmosFront, AtmosProps, SwingShade, hasBack, hasFront } from "./Atmos";
import { raftState } from "./Rig";
import { ACTOR_SETS, SetBack, SetFront } from "./Sets2D";
import { STRIDE, walkScroll } from "./ActorActions";
import { cycleFromTravel, gaitEnvelope } from "./HumanMotion";
import { PixiParticles2D } from "./PixiParticles2D";
import { Actor, sitPose, solve, standPose, walkPose, type Pose } from "./Actor";
import { StickCtx, StickThemeCtx, resolveStickTheme, useStick } from "./Stickman";

const W = 1080;
const H = 1920;
const INK = "#1d1a17";
const GROUND = 1390;

const SKIN: Record<string, string> = {
  very_light: "#f2dccb", light: "#e6c3a5", medium: "#c99b77", olive: "#b58d64", brown: "#8a5a3c", dark: "#5b3a27",
};
const HAIR: Record<string, string> = {
  black: "#1b1715", dark_brown: "#3d2a1d", brown: "#6b4529", blond: "#c8a25e", red: "#8e3d1f", grey: "#8d8a86", white: "#e4e1dc",
};

function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${c((n >> 16) & 255)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

/* ---------------------------------------------------------------- personaje */
const Person: React.FC<{ f: Figure; t: number; total: number }> = (pp) => {
  const stick = useStick();
  return stick ? <StickPerson {...pp} /> : <PersonDrawn {...pp} />;
};

/** stickman_2d: la figura simple del plano se dibuja como Actor de palo (misma posición, marcha y escala). */
const StickPerson: React.FC<{ f: Figure; t: number; total: number }> = ({ f, t, total }) => {
  const p = f.walk_to ? Math.min(t / (total * 0.8), 1) : 0;
  const e = Easing.inOut(Easing.quad)(p);
  const x3 = f.walk_to ? f.x + (f.walk_to[0] - f.x) * e : f.x;
  const z3 = f.walk_to ? f.z + (f.walk_to[1] - f.z) * e : f.z;
  const walking = !!f.walk_to && Math.abs(f.walk_to[0] - f.x) > .001 && p < 1;
  const facing = (f.walk_to ? Math.sign(f.walk_to[0] - f.x || 1) : 1) as 1 | -1;
  const scale = (0.95 + z3 * 0.09) * (f.height ?? 1);
  const kind = walking ? "walk" : f.pose ?? "stand";
  const sway = Math.sin(t * 2) * 6;
  const phase = cycleFromTravel(x3 * 250, f.x * 250, STRIDE * Math.max(.1, scale));
  const gait = walking ? gaitEnvelope(t, 0, total * .8, .22, .30) : 0;
  const idle = standPose(t), stride = walkPose(phase % 1);
  const mix = (a: number, b: number) => a + (b-a)*gait;
  const walk: Pose = {
    lean: mix(idle.lean,stride.lean), head: mix(idle.head ?? 0,stride.head ?? 0),
    legs: idle.legs.map((leg,i) => [mix(leg[0],stride.legs[i][0]),mix(leg[1],stride.legs[i][1])]) as Pose["legs"],
    arms: idle.arms.map((arm,i) => {const next = stride.arms[i]; return "ang" in arm && "ang" in next
      ? {ang:[mix(arm.ang[0],next.ang[0]),mix(arm.ang[1],next.ang[1])]} : arm;}) as Pose["arms"],
    hipX: (stride.hipX ?? 0)*gait,
  };
  const pose = kind === "walk" ? walk
    : kind === "sit" ? sitPose([{ ang: [30, 40] }, { ik: [150, -330] }])
    : kind === "point" ? standPose(t, [{ ang: [8, 10] }, { ik: [230, -470 + sway] }])
    : kind === "phone" ? standPose(t, [{ ang: [8, 10] }, { ik: [40, -500], bend: -1 }])
    : standPose(t);
  const hand = solve(pose).arms[1].hd;
  const handset = kind === "phone" ? <g transform={`translate(${hand[0]} ${hand[1]}) rotate(-15)`}>
    <rect x={-14} y={-46} width={28} height={84} rx={9} fill="#141414" stroke="#c4c4c4" strokeWidth={3}/></g> : null;
  const hat = !!f.traits?.hat && f.traits.hat !== "none";
  const x = W / 2 + x3 * 250, y = GROUND + z3 * 55;
  return (
    <g>
      {kind === "sit" ? (   // silla de trazo simple bajo la pelvis
        <g transform={`translate(${x} ${y}) scale(${scale * facing} ${scale})`} stroke="#2a2b2e" strokeWidth={12} strokeLinecap="round" fill="none">
          <path d="M -40 -150 L 120 -150 M -40 -150 L -40 0 M 110 -150 L 110 0 M -40 -150 L -60 -380" />
        </g>
      ) : null}
      <Actor pose={pose} look={{ skin: "#fff", hair: "#000", top: "#000", topShade: "#000", legs: "#000", shoes: "#000",
        hat: hat ? "fedora" : "none", silhouette: !!f.silhouette }}
        expr="neutral" gaze={[1, 0]} t={t} seed={Math.round(f.x * 7)} x={x} y={y} s={scale} face={facing} held={handset} />
    </g>
  );
};

const PersonDrawn: React.FC<{ f: Figure; t: number; total: number }> = ({ f, t, total }) => {
  const tr: Traits = f.traits ?? {};
  const skin = SKIN[tr.skin ?? "light"];
  const hair = HAIR[tr.hair_color ?? "dark_brown"];
  const cloth = f.color ?? "#3b4250";
  const girth = tr.build === "heavy" ? 1.22 : tr.build === "slim" ? 0.88 : 1;
  const p = f.walk_to ? Math.min(t / (total * 0.8), 1) : 0;
  const e = Easing.inOut(Easing.quad)(p);
  const x3 = f.walk_to ? f.x + (f.walk_to[0] - f.x) * e : f.x;
  const z3 = f.walk_to ? f.z + (f.walk_to[1] - f.z) * e : f.z;
  const walking = !!f.walk_to && p < 1;
  const swing = walking ? Math.sin(t * 8) * 18 : 0;
  const sitting = f.pose === "sit" && !f.walk_to;
  const bob = (walking ? Math.abs(Math.sin(t * 8)) * -6 : Math.sin(t * 1.5) * 1.5) + (sitting ? 120 : 0);
  const facing = f.walk_to ? Math.sign(f.walk_to[0] - f.x || 1) : 1;
  const scale = (0.95 + z3 * 0.09) * (f.height ?? 1);
  const sx = W / 2 + x3 * 250;
  const sy = GROUND + z3 * 55;

  const fem = tr.presentation === "female";
  const pose = f.pose ?? "stand";
  const sit = pose === "sit" && !walking;
  const legs = sit ? (
    <g>
      {[-1, 1].map((s) => (
        <g key={s}>
          <path d={`M ${s * 14 - 20} -280 L ${150} ${-280 + s * 6} L ${150} ${-240 + s * 6} L ${s * 14 - 20} -240 Z`} fill={fem ? shade(skin, 0.9) : shade(cloth, 0.62)} stroke={INK} strokeWidth={5} />
          <path d={`M ${132} ${-250} L ${168} ${-250} L ${164} -140 L ${136} -140 Z`} fill={fem ? shade(skin, 0.9) : shade(cloth, 0.62)} stroke={INK} strokeWidth={5} />
          <path d={`M 130 -142 Q 170 -146 190 -124 L 128 -122 Z`} fill="#141210" stroke={INK} strokeWidth={4} />
        </g>
      ))}
    </g>
  ) : (
    <g>
      {[-1, 1].map((s) => (
        <g key={s} transform={`rotate(${s * swing} 0 -270)`}>
          <path d={fem ? `M ${s * 20 - 12} -270 L ${s * 20 + 12} -270 L ${s * 20 + 10} -20 L ${s * 20 - 10} -20 Z` : `M ${s * 22 - 18} -270 L ${s * 22 + 18} -270 L ${s * 22 + 14} -20 L ${s * 22 - 14} -20 Z`}
            fill={fem ? shade(skin, 0.9) : shade(cloth, 0.62)} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <path d={`M ${s * 22 - 18} -22 Q ${s * 22 + 30 * facing} -26 ${s * 22 + 34 * facing} -4 L ${s * 22 - 20} -2 Z`} fill="#141210" stroke={INK} strokeWidth={4} />
        </g>
      ))}
    </g>
  );
  const torsoW = 92 * girth;
  const torso = (
    <g>
      <path d={`M ${-torsoW} -470 Q 0 -500 ${torsoW} -470 L ${torsoW * 0.92} -255 Q 0 -240 ${-torsoW * 0.92} -255 Z`}
        fill={cloth} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      {fem ? (
        <g>
          {/* blusa con cuello redondo y falda de vuelo hasta la rodilla */}
          <path d={`M -34 -478 Q 0 -440 34 -478`} fill="none" stroke={INK} strokeWidth={4} />
          <path d={`M ${-torsoW * 0.92} -262 L ${torsoW * 0.92} -262 L ${torsoW * 1.25} ${sit ? -230 : -130} L ${-torsoW * 1.25} ${sit ? -230 : -130} Z`}
            fill={shade(cloth, 0.8)} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          <path d={`M ${-torsoW * 0.92} -262 L ${torsoW * 0.92} -262`} stroke={shade(cloth, 0.5)} strokeWidth={10} />
        </g>
      ) : (
        <g>
          <path d={`M -26 -478 L 0 -420 L 26 -478 Z`} fill="#ece6da" stroke={INK} strokeWidth={4} />
          <path d={`M -8 -440 L 8 -440 L 12 -330 L 0 -312 L -12 -330 Z`} fill={shade(cloth, 0.45)} stroke={INK} strokeWidth={3} />
          <path d={`M -28 -480 L -50 -380 L -6 -430 Z`} fill={shade(cloth, 0.85)} stroke={INK} strokeWidth={4} />
          <path d={`M 28 -480 L 50 -380 L 6 -430 Z`} fill={shade(cloth, 0.85)} stroke={INK} strokeWidth={4} />
        </g>
      )}
      {/* sombreado lateral */}
      <path d={`M ${torsoW * 0.35} -470 Q ${torsoW} -470 ${torsoW} -470 L ${torsoW * 0.92} -255 L ${torsoW * 0.45} -255 Z`} fill="rgba(0,0,0,.18)" />
    </g>
  );
  const armRot = (s: number) => {
    if (s === 1 && pose === "point") return -82 + Math.sin(t * 2) * 3;
    if (s === 1 && pose === "phone") return -150;
    if (sit) return s === 1 ? -55 : -40;
    return -s * swing * 0.9;
  };
  const arms = [-1, 1].map((s) => (s === 1 && pose === "phone") ? (
    <g key={s}>
      {/* brazo doblado con el auricular junto a la oreja */}
      <path d={`M ${torsoW * 0.95} -455 L ${torsoW * 1.25} -350 L 70 -520`} fill="none" stroke={INK} strokeWidth={50} strokeLinejoin="round" strokeLinecap="round" />
      <path d={`M ${torsoW * 0.95} -455 L ${torsoW * 1.25} -350 L 70 -520`} fill="none" stroke={shade(cloth, 0.9)} strokeWidth={38} strokeLinejoin="round" strokeLinecap="round" />
      <rect x={34} y={-620} width={46} height={120} rx={18} fill="#141414" stroke={INK} strokeWidth={4} transform="rotate(-15 57 -560)" />
      <circle cx={66} cy={-526} r={17} fill={skin} stroke={INK} strokeWidth={4} />
    </g>
  ) : (
    <g key={s} transform={`rotate(${armRot(s)} ${s * torsoW * 0.95} -455)`}>
      <path d={`M ${s * torsoW * 0.95 - 22} -462 L ${s * torsoW * 0.95 + 22} -462 L ${s * torsoW * 1.0 + 16} -290 L ${s * torsoW * 1.0 - 16} -290 Z`}
        fill={shade(cloth, s === facing ? 0.9 : 0.75)} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <circle cx={s * torsoW * 1.0} cy={-282} r={17} fill={skin} stroke={INK} strokeWidth={4} />
    </g>
  ));
  const headY = -560 + bob;
  const style = tr.hair_style ?? (fem ? "medium" : "short");
  return (
    <g transform={`translate(${sx} ${sy}) scale(${scale * facing} ${scale})`}
      style={f.silhouette ? { filter: "brightness(0.08) contrast(1.2)" } : undefined}>
      <path d={`M ${-60 * girth} 0 L ${60 * girth} 0 L ${-260} ${-60} L ${-380} ${-60} Z`} fill="rgba(0,0,0,.22)" />
      <ellipse cx={sit ? 60 : 0} cy={0} rx={110 * girth} ry={18} fill="rgba(0,0,0,.4)" />
      {sit && (
        <g stroke={INK} strokeWidth={6} fill="#5b3b24">
          <rect x={-90} y={-140} width={200} height={26} />
          <rect x={-90} y={-380} width={26} height={266} />
          <rect x={-86} y={-114} width={18} height={114} />
          <rect x={88} y={-114} width={18} height={114} />
        </g>
      )}
      <g transform={`translate(0 ${bob})`}>
        {legs}
        {arms[0]}
        {torso}
        {/* luz de contorno: separa la figura del fondo oscuro */}
        <path d={`M ${torsoW * 0.98} -466 L ${torsoW * 0.9} -258`} stroke="rgba(255,236,200,.55)" strokeWidth={6} strokeLinecap="round" />
        {arms[1]}
      </g>
      <g transform={`translate(0 ${headY + 80}) scale(0.8) translate(0 ${-(headY + 80)})`}>
      {/* cuello y cabeza */}
      <rect x={-20} y={headY + 60} width={40} height={40} fill={shade(skin, 0.85)} stroke={INK} strokeWidth={4} />
      <ellipse cx={0} cy={headY} rx={66} ry={74} fill={skin} stroke={INK} strokeWidth={6} />
      <path d={`M 4 ${headY - 72} Q 82 ${headY} 8 ${headY + 72} Q 66 ${headY + 66} 66 ${headY} Q 66 ${headY - 66} 4 ${headY - 72}`} fill="rgba(10,12,20,.34)" />
      {/* pelo */}
      {style !== "bald" && (
        <path d={style === "receding"
          ? `M -66 ${headY - 6} Q -62 ${headY - 64} -20 ${headY - 70} Q -40 ${headY - 40} -54 ${headY - 2} Z`
          : style === "medium"
            ? `M -72 ${headY + 30} Q -86 ${headY - 92} 0 ${headY - 84} Q 86 ${headY - 92} 72 ${headY + 30} Q 64 ${headY - 34} 10 ${headY - 52} Q -60 ${headY - 34} -72 ${headY + 30}`
          : style === "long"
            ? `M -70 ${headY + 60} Q -84 ${headY - 92} 0 ${headY - 82} Q 84 ${headY - 92} 70 ${headY + 60} Q 56 ${headY - 30} 0 ${headY - 46} Q -56 ${headY - 30} -70 ${headY + 60}`
            : `M -68 ${headY - 2} Q -72 ${headY - 88} 0 ${headY - 82} Q 74 ${headY - 86} 68 ${headY - 6} Q 56 ${headY - 46} 0 ${headY - 50} Q -50 ${headY - 46} -68 ${headY - 2}`}
          fill={hair} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      )}
      {style === "ponytail" && <path d={`M -60 ${headY - 40} Q -130 ${headY - 10} -110 ${headY + 80} Q -90 ${headY + 10} -56 ${headY - 10} Z`} fill={hair} stroke={INK} strokeWidth={5} />}
      {/* ojos simplificados (sin rasgos identificables) */}
      <ellipse cx={14} cy={headY - 2} rx={4.5} ry={6} fill={INK} />
      <ellipse cx={42} cy={headY - 2} rx={4.5} ry={6} fill={INK} />
      <path d={`M 2 ${headY - 20} L 24 ${headY - 16} M 32 ${headY - 16} L 54 ${headY - 21}`} stroke={INK} strokeWidth={5} strokeLinecap="round" />
      <path d={`M 34 ${headY + 34} L 50 ${headY + 32}`} stroke={shade(skin, 0.55)} strokeWidth={4} strokeLinecap="round" />
      {tr.glasses && (
        <g fill="none" stroke={INK} strokeWidth={4}>
          <circle cx={14} cy={headY - 4} r={17} /><circle cx={44} cy={headY - 4} r={17} />
          <path d={`M 31 ${headY - 6} L 27 ${headY - 6}`} />
        </g>
      )}
      {tr.facial_hair && tr.facial_hair !== "none" && (
        tr.facial_hair === "mustache"
          ? <path d={`M 6 ${headY + 26} Q 30 ${headY + 14} 54 ${headY + 26} Q 30 ${headY + 32} 6 ${headY + 26}`} fill={HAIR[tr.facial_hair_color ?? tr.hair_color ?? "dark_brown"]} stroke={INK} strokeWidth={3} />
          : <path d={`M -60 ${headY + 10} Q -54 ${headY + 96} 18 ${headY + 92} Q 66 ${headY + 70} 64 ${headY + 14} Q 40 ${headY + 34} 12 ${headY + 34} Q -30 ${headY + 34} -60 ${headY + 10}`}
            fill={HAIR[tr.facial_hair_color ?? tr.hair_color ?? "dark_brown"]} opacity={tr.facial_hair === "stubble" ? 0.45 : 1} stroke={INK} strokeWidth={tr.facial_hair === "stubble" ? 0 : 4} />
      )}
      {tr.hat === "fedora" && <ellipse cx={8} cy={headY - 18} rx={66} ry={30} fill="rgba(5,6,10,.42)" />}
      {tr.hat === "fedora" && (
        <g stroke={INK} strokeWidth={5} strokeLinejoin="round">
          <path d={`M -104 ${headY - 52} Q 0 ${headY - 74} 104 ${headY - 52} Q 0 ${headY - 34} -104 ${headY - 52}`} fill="#2b2620" />
          <path d={`M -60 ${headY - 56} Q -64 ${headY - 132} 0 ${headY - 128} Q 64 ${headY - 132} 60 ${headY - 56} Z`} fill="#3a332b" />
          <path d={`M -60 ${headY - 70} L 60 ${headY - 70} L 60 ${headY - 56} L -60 ${headY - 56} Z`} fill="#16130f" strokeWidth={0} />
        </g>
      )}
      </g>
    </g>
  );
};

/* -------------------------------------------------------------- escenarios */
const Grain: React.FC<{ seed: number; opacity?: number }> = ({ seed, opacity = 0.16 }) => (
  <svg width={W} height={H} style={{ position: "absolute", inset: 0, mixBlendMode: "overlay", opacity }}>
    <filter id={`g${seed}`}><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={seed} /><feColorMatrix type="saturate" values="0" /></filter>
    <rect width={W} height={H} filter={`url(#g${seed})`} />
  </svg>
);

const Shop: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <defs>
      <linearGradient id="shopWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b9a17a" /><stop offset="1" stopColor="#8c7556" /></linearGradient>
      <linearGradient id="beam" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="rgba(255,240,200,.55)" /><stop offset="1" stopColor="rgba(255,240,200,0)" /></linearGradient>
      <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7a4f2f" /><stop offset="1" stopColor="#4d2f1b" /></linearGradient>
    </defs>
    <rect width={W} height={GROUND} fill="url(#shopWall)" />
    <rect y={GROUND - 260} width={W} height={260} fill="#6e5a43" stroke={INK} strokeWidth={4} />
    {Array.from({ length: 9 }).map((_, i) => <line key={i} x1={i * 135} y1={GROUND - 260} x2={i * 135} y2={GROUND} stroke="rgba(0,0,0,.25)" strokeWidth={4} />)}
    {/* escaparate con rótulo legible (nunca texto en espejo: el espectador lo leería al revés) */}
    <rect x={60} y={420} width={420} height={560} fill="#e9f0f2" stroke={INK} strokeWidth={10} />
    <rect x={60} y={420} width={420} height={560} fill="rgba(170,200,215,.35)" />
    <line x1={270} y1={420} x2={270} y2={980} stroke={INK} strokeWidth={8} />
    <text x={270} y={520} textAnchor="middle" fontFamily="DejaVu Sans" fontWeight={700} fontSize={46} fill="rgba(120,40,30,.75)">TINTORERÍA</text>
    <polygon points="480,430 480,980 980,1700 760,1900 60,1900" fill="url(#beam)" opacity={0.75 + Math.sin(t * 0.8) * 0.05} />
    {/* barra con trajes */}
    <line x1={560} y1={560} x2={1060} y2={560} stroke="#2b2622" strokeWidth={10} />
    {["#4b5361", "#6d6a64", "#38342f", "#7b7468", "#2f3a4a", "#5e5246"].map((c, i) => (
      <g key={i} transform={`translate(${600 + i * 82} 560) rotate(${Math.sin(t * 1.2 + i) * 1.2})`}>
        <path d="M -6 0 L 0 -16 L 6 0" fill="none" stroke="#222" strokeWidth={4} />
        <path d="M -40 8 L 40 8 L 46 280 L -46 280 Z" fill={c} stroke={INK} strokeWidth={4} />
        <path d="M -10 8 L 0 60 L 10 8" fill="rgba(255,255,255,.18)" />
      </g>
    ))}
  </g>
);

const ShopCounter: React.FC = () => (
  <g>
    <path d={`M 470 1210 L 1100 1210 L 1100 1560 L 470 1560 Z`} fill="url(#wood)" stroke={INK} strokeWidth={8} />
    <rect x={450} y={1180} width={660} height={44} fill="#8a5c38" stroke={INK} strokeWidth={8} />
    {/* traje gris doblado y etiqueta */}
    <path d="M 610 1182 L 790 1182 L 806 1150 L 600 1150 Z" fill="#bfc2c5" stroke={INK} strokeWidth={5} />
    <rect x={812} y={1140} width={56} height={40} fill="#efe6cf" stroke={INK} strokeWidth={4} transform="rotate(-8 840 1160)" />
  </g>
);

const Office: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <defs>
      <linearGradient id="offWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2c2622" /><stop offset="1" stopColor="#1b1714" /></linearGradient>
      <radialGradient id="lampGlow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="rgba(255,200,120,.65)" /><stop offset="1" stopColor="rgba(255,200,120,0)" /></radialGradient>
    </defs>
    <rect width={W} height={GROUND} fill="url(#offWall)" />
    {/* ventana con persiana y luz de luna */}
    <rect x={600} y={360} width={380} height={480} fill="#1d2b40" stroke={INK} strokeWidth={10} />
    {Array.from({ length: 12 }).map((_, i) => <rect key={i} x={600} y={372 + i * 39} width={380} height={18} fill="#2c3d57" />)}
    <polygon points="600,840 980,840 760,1500 220,1500" fill="rgba(140,170,220,.12)" />
    {/* archivador */}
    <rect x={70} y={860} width={230} height={530} fill="#3d4038" stroke={INK} strokeWidth={6} />
    {[0, 1, 2].map((i) => <g key={i}><rect x={90} y={890 + i * 165} width={190} height={140} fill="#4a4e45" stroke={INK} strokeWidth={4} /><rect x={160} y={950 + i * 165} width={50} height={14} fill="#a59d84" /></g>)}
    {/* halo de lámpara */}
    <circle cx={880} cy={1040} r={420 + Math.sin(t * 9) * 6} fill="url(#lampGlow)" />
  </g>
);

const OfficeDesk: React.FC = () => (
  <g>
    <rect x={640} y={1150} width={440} height={36} fill="#5b3b24" stroke={INK} strokeWidth={6} />
    <rect x={660} y={1186} width={30} height={220} fill="#3e2716" stroke={INK} strokeWidth={5} />
    <rect x={1020} y={1186} width={30} height={220} fill="#3e2716" stroke={INK} strokeWidth={5} />
    <path d="M 860 1150 L 880 1060 L 830 1000 L 940 980 L 912 1050 L 900 1150 Z" fill="#2f4031" stroke={INK} strokeWidth={5} />
  </g>
);

const Street: React.FC<{ t: number; police: boolean }> = ({ t, police }) => {
  const phase = Math.floor(t * 3) % 2 === 0;
  return (
    <g>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0a0e18" /><stop offset="1" stopColor="#1d2333" /></linearGradient>
        <radialGradient id="lampL" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="rgba(255,214,150,.7)" /><stop offset="1" stopColor="rgba(255,214,150,0)" /></radialGradient>
        <radialGradient id="red" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="rgba(255,40,40,.75)" /><stop offset="1" stopColor="rgba(255,40,40,0)" /></radialGradient>
        <radialGradient id="blue" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="rgba(60,110,255,.75)" /><stop offset="1" stopColor="rgba(60,110,255,0)" /></radialGradient>
      </defs>
      <rect width={W} height={GROUND} fill="url(#sky)" />
      {[[0, 420, 300], [300, 300, 260], [560, 380, 240], [800, 260, 280]].map(([x, y, w], i) => (
        <g key={i}>
          <rect x={x} y={y} width={w} height={GROUND - y} fill={i % 2 ? "#1b1d24" : "#23252d"} stroke={INK} strokeWidth={6} />
          {Array.from({ length: 12 }).map((_, k) => {
            const lit = (k * 7 + i * 3) % 5 === 0;
            return <rect key={k} x={x + 30 + (k % 3) * (w / 3.3)} y={y + 50 + Math.floor(k / 3) * 150} width={w / 5} height={90}
              fill={lit ? "#f2c879" : "#2e3240"} opacity={lit ? 0.9 : 1} stroke={INK} strokeWidth={3} />;
          })}
        </g>
      ))}
      <rect y={GROUND} width={W} height={H - GROUND} fill="#15171c" />
      {/* farola */}
      <rect x={150} y={760} width={16} height={640} fill="#0d0d0f" />
      <circle cx={158} cy={760} r={260} fill="url(#lampL)" />
      <rect x={128} y={736} width={60} height={34} fill="#f6dca8" stroke={INK} strokeWidth={4} />
      {/* coche patrulla de época, sin logotipos */}
      {police && <>
      <g transform="translate(560 1320)">
        <path d="M -330 0 L -330 -90 Q -300 -120 -220 -126 L -140 -200 L 140 -200 L 220 -126 Q 320 -120 340 -90 L 340 0 Z" fill="#14161b" stroke={INK} strokeWidth={8} />
        <path d="M -120 -186 L 120 -186 L 180 -130 L -180 -130 Z" fill="#2b3446" stroke={INK} strokeWidth={5} />
        <rect x={-60} y={-232} width={56} height={32} fill={phase ? "#ff3a3a" : "#5a1414"} stroke={INK} strokeWidth={4} />
        <rect x={4} y={-232} width={56} height={32} fill={phase ? "#16224a" : "#3d6dff"} stroke={INK} strokeWidth={4} />
        {[-210, 210].map((x) => <circle key={x} cx={x} cy={0} r={62} fill="#0b0b0c" stroke={INK} strokeWidth={8} />)}
      </g>
      <circle cx={530} cy={1100} r={520} fill={phase ? "url(#red)" : "url(#blue)"} opacity={0.55} />
      {/* reflejos en el asfalto mojado */}
      <rect x={480} y={GROUND + 40} width={140} height={360} fill={phase ? "rgba(255,50,50,.25)" : "rgba(70,110,255,.25)"} />
      </>}
      <rect x={110} y={GROUND + 30} width={90} height={300} fill="rgba(255,214,150,.18)" />
    </g>
  );
};

const Insert: React.FC<{ props: string[]; t: number }> = ({ props, t }) => (
  <g>
    <defs>
      <linearGradient id="desk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6a4429" /><stop offset="1" stopColor="#3e2616" /></linearGradient>
      <radialGradient id="pool" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="rgba(255,214,150,.55)" /><stop offset="1" stopColor="rgba(255,214,150,0)" /></radialGradient>
    </defs>
    <rect width={W} height={H} fill="url(#desk)" />
    {Array.from({ length: 22 }).map((_, i) => <path key={i} d={`M 0 ${i * 90 + 20} Q 540 ${i * 90 + (i % 2 ? 40 : -10)} 1080 ${i * 90 + 30}`} stroke="rgba(0,0,0,.18)" strokeWidth={4} fill="none" />)}
    <circle cx={560} cy={900} r={760} fill="url(#pool)" />
    {props.includes("folded_suit") && (
      <g transform="translate(540 940) rotate(-8)">
        <rect x={-300} y={-220} width={600} height={440} rx={18} fill="#c3c6c9" stroke={INK} strokeWidth={8} />
        <path d="M -90 -220 L 0 -40 L 90 -220" fill="#e8e3d8" stroke={INK} strokeWidth={6} />
        <path d="M -150 -220 L -40 40 L -90 -220 Z" fill="#b3b6b9" stroke={INK} strokeWidth={6} />
        <path d="M 150 -220 L 40 40 L 90 -220 Z" fill="#b3b6b9" stroke={INK} strokeWidth={6} />
        {[-20, 30, 80].map((y) => <circle key={y} cx={-6} cy={y + 60} r={10} fill="#2c2a28" />)}
        {/* mancha discreta (violencia implícita) */}
        <ellipse cx={180} cy={120} rx={34} ry={24} fill="#4a2e29" opacity={0.7} />
        {/* etiqueta de tintorería */}
        <g transform="translate(-260 170) rotate(12)"><rect width={150} height={80} fill="#efe6cf" stroke={INK} strokeWidth={4} /><text x={75} y={50} textAnchor="middle" fontFamily="DejaVu Sans Mono" fontSize={28} fill="#333">Nº 117</text></g>
      </g>
    )}
    {props.includes("telephone") && (
      <g transform={`translate(560 980) rotate(${t < 2.2 ? Math.sin(t * 60) * 1.2 : 0})`}>
        <path d="M -230 120 L -180 -110 Q 0 -150 180 -110 L 230 120 Q 0 150 -230 120 Z" fill="#141414" stroke={INK} strokeWidth={8} />
        <circle cx={0} cy={20} r={120} fill="#e6dfcf" stroke={INK} strokeWidth={8} />
        {Array.from({ length: 10 }).map((_, i) => {
          const a = (i / 10) * Math.PI * 1.6 + Math.PI * 0.7;
          return <circle key={i} cx={Math.cos(a) * 82} cy={20 + Math.sin(a) * 82} r={20} fill="#141414" />;
        })}
        <circle cx={0} cy={20} r={34} fill="#c9c1ae" stroke={INK} strokeWidth={5} />
        <g transform={`translate(0 ${-170 + (t < 2.2 ? -Math.abs(Math.sin(t * 30)) * 8 : 0)})`}>
          <path d="M -250 0 Q -250 -60 -170 -60 L 170 -60 Q 250 -60 250 0 L 200 30 Q 180 -10 140 -10 L -140 -10 Q -180 -10 -200 30 Z" fill="#141414" stroke={INK} strokeWidth={8} />
        </g>
      </g>
    )}
  </g>
);


/* ------------------------------------------------------- escenarios nuevos */
const Bill: React.FC<{ x: number; y: number; r?: number; s?: number }> = ({ x, y, r = 0, s = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
    <rect x={-120} y={-52} width={240} height={104} rx={6} fill="#a9b996" stroke={INK} strokeWidth={5} />
    <rect x={-104} y={-38} width={208} height={76} rx={4} fill="none" stroke="#5f7552" strokeWidth={3} />
    <ellipse cx={0} cy={0} rx={30} ry={34} fill="#8fa27c" stroke="#5f7552" strokeWidth={3} />
    <text x={-82} y={-12} fontFamily="DejaVu Serif" fontWeight={700} fontSize={26} fill="#4b5f40">20</text>
    <text x={58} y={30} fontFamily="DejaVu Serif" fontWeight={700} fontSize={26} fill="#4b5f40">20</text>
  </g>
);

const Bottle: React.FC<{ x: number; y: number; s?: number; sealed?: boolean }> = ({ x, y, s = 1, sealed }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-70} y={-230} width={140} height={230} rx={22} fill="#c9732e" stroke={INK} strokeWidth={6} opacity={0.95} />
    <rect x={-70} y={-160} width={140} height={100} fill="#f1ece1" stroke={INK} strokeWidth={5} />
    <line x1={-44} y1={-128} x2={44} y2={-128} stroke="#9a948a" strokeWidth={8} />
    <line x1={-44} y1={-100} x2={24} y2={-100} stroke="#c3bdb1" strokeWidth={6} />
    <rect x={-54} y={-286} width={108} height={58} rx={8} fill="#efefef" stroke={INK} strokeWidth={6} />
    {[0, 1, 2, 3, 4].map((i) => <line key={i} x1={-40 + i * 20} y1={-282} x2={-40 + i * 20} y2={-232} stroke="#c9c9c9" strokeWidth={4} />)}
    {sealed && <g><rect x={-60} y={-244} width={120} height={22} fill="#d6d9de" stroke={INK} strokeWidth={4} />
      <path d="M -60 -244 L 60 -244" stroke="#fff" strokeWidth={3} opacity={0.7} /></g>}
    <path d="M -50 -210 L -50 -40" stroke="rgba(255,255,255,.35)" strokeWidth={10} strokeLinecap="round" />
  </g>
);

const Box: React.FC<{ x: number; y: number; c: string }> = ({ x, y, c }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-46} y={-120} width={92} height={120} fill={c} stroke={INK} strokeWidth={4} />
    <rect x={-34} y={-86} width={68} height={30} fill="rgba(255,255,255,.75)" />
    <rect x={-46} y={-120} width={18} height={120} fill="rgba(0,0,0,.15)" />
  </g>
);

const Pharmacy: React.FC<{ t: number }> = ({ t }) => {
  const cols = ["#7d9bb5", "#c97b63", "#d9c47a", "#8fb59a", "#b38fb5", "#e1e1df"];
  return (
    <g>
      <defs><linearGradient id="phW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d9dccf" /><stop offset="1" stopColor="#aeb3a3" /></linearGradient></defs>
      <rect width={W} height={GROUND} fill="url(#phW)" />
      {/* fluorescentes */}
      {[200, 640].map((x) => <rect key={x} x={x} y={150} width={260} height={26} rx={8} fill="#fbfbf3" opacity={0.85 + Math.sin(t * 37 + x) * 0.05} />)}
      {/* estanterías con cajas genéricas */}
      {[0, 1, 2, 3, 4].map((r) => (
        <g key={r}>
          <rect x={40} y={430 + r * 190} width={1000} height={22} fill="#6b5a46" stroke={INK} strokeWidth={4} />
          {Array.from({ length: 9 }).map((_, i) => <Box key={i} x={110 + i * 108} y={430 + r * 190} c={cols[(i * 3 + r * 2) % cols.length]} />)}
        </g>
      ))}
      <rect y={GROUND - 30} width={W} height={30} fill="#5b4a38" />
    </g>
  );
};

const PharmacyCounter: React.FC = () => (
  <g>
    <rect x={-20} y={1300} width={1120} height={330} fill="#e7e2d6" stroke={INK} strokeWidth={8} />
    <rect x={-20} y={1270} width={1120} height={40} fill="#8a7a62" stroke={INK} strokeWidth={8} />
    <Bottle x={560} y={1272} s={1.0} />
  </g>
);

const Cabin: React.FC<{ t: number }> = ({ t }) => {
  const vx = W / 2;
  const vy = 860;
  return (
    <g>
      <defs><linearGradient id="cab" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#cfc6b1" /><stop offset="1" stopColor="#8f8672" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#cab)" />
      {/* techo curvo y portaequipajes en perspectiva */}
      <path d={`M 0 0 L ${W} 0 L ${vx + 170} ${vy - 200} L ${vx - 170} ${vy - 200} Z`} fill="#e8e1cf" stroke={INK} strokeWidth={5} />
      <path d={`M 0 300 L ${vx - 170} ${vy - 120} L ${vx - 170} ${vy - 200} L 0 0 Z`} fill="#bdb39c" stroke={INK} strokeWidth={5} />
      <path d={`M ${W} 300 L ${vx + 170} ${vy - 120} L ${vx + 170} ${vy - 200} L ${W} 0 Z`} fill="#bdb39c" stroke={INK} strokeWidth={5} />
      {/* luces de lectura */}
      {[0.2, 0.45, 0.7].map((k, i) => <circle key={i} cx={vx + (W / 2 - 60) * (1 - k)} cy={vy - 200 - (1 - k) * 420} r={10 + (1 - k) * 12} fill="#fff6d8" opacity={0.6 + 0.3 * Math.sin(t * 2 + i)} />)}
      {/* ventanillas */}
      {[0.15, 0.35, 0.55, 0.75].map((k, i) => {
        const x = (vx - 170) * k;
        const y = 380 + (vy - 380) * k * 0.9;
        const w = 70 * (1 - k * 0.7);
        return <rect key={i} x={x + 10} y={y} width={w} height={w * 1.3} rx={w * 0.4} fill="#1d2738" stroke={INK} strokeWidth={4} />;
      })}
      {/* pasillo */}
      <path d={`M ${vx - 120} ${vy + 60} L ${vx + 120} ${vy + 60} L ${vx + 330} ${H} L ${vx - 330} ${H} Z`} fill="#6e3b33" stroke={INK} strokeWidth={5} />
      {/* puerta de la escalera trasera al fondo */}
      <rect x={vx - 70} y={vy - 170} width={140} height={230} fill="#3a3d44" stroke={INK} strokeWidth={6} />
      <rect x={vx - 50} y={vy - 150} width={100} height={60} fill="#58607a" />
    </g>
  );
};

const CabinSeats: React.FC = () => {
  const vx = W / 2;
  const rows = [0.25, 0.42, 0.58, 0.72, 0.86];
  return (
    <g>
      {rows.map((k, i) => {
        const y = 900 + (H - 900) * k * 0.95;
        const sc = 0.4 + k * 0.9;
        return [-1, 1].map((side) => (
          <g key={`${i}${side}`} transform={`translate(${vx + side * (150 + 360 * k)} ${y}) scale(${sc * side} ${sc})`}>
            <path d="M -40 -330 Q -40 -360 0 -360 L 230 -360 Q 260 -360 260 -330 L 260 0 L -40 0 Z" fill="#2f4a6b" stroke={INK} strokeWidth={8} />
            <rect x={-40} y={-360} width={300} height={70} rx={20} fill="#e8e3d6" stroke={INK} strokeWidth={6} />
            <rect x={-60} y={-10} width={340} height={60} fill="#253b56" stroke={INK} strokeWidth={8} />
          </g>
        ));
      })}
    </g>
  );
};

const Runway: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <defs><linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1c2440" /><stop offset="0.6" stopColor="#8a4f4a" /><stop offset="1" stopColor="#d99a5f" /></linearGradient></defs>
    <rect width={W} height={GROUND} fill="url(#dusk)" />
    <rect y={GROUND} width={W} height={H - GROUND} fill="#2b2a2e" />
    {Array.from({ length: 8 }).map((_, i) => <rect key={i} x={i * 150 + ((t * 30) % 150) - 150} y={GROUND + 220} width={80} height={14} fill="#e8e4d8" opacity={0.7} />)}
    {Array.from({ length: 12 }).map((_, i) => <circle key={i} cx={i * 100 + 30} cy={GROUND + 30} r={6} fill={i % 2 ? "#f3c06b" : "#6fa7ff"} opacity={0.6 + 0.4 * Math.sin(t * 4 + i)} />)}
    {/* avión genérico sin marcas */}
    <g transform="translate(560 1250)">
      <path d="M -520 -60 Q -560 -150 -380 -160 L 360 -160 Q 470 -160 520 -90 Q 470 -40 360 -30 L -380 -30 Q -520 -30 -520 -60 Z" fill="#d7d9dc" stroke={INK} strokeWidth={8} />
      <path d="M -380 -160 L -470 -360 L -400 -360 L -280 -160 Z" fill="#c5c8cc" stroke={INK} strokeWidth={8} />
      <path d="M -60 -60 L 160 120 L 260 120 L 120 -60 Z" fill="#bfc2c6" stroke={INK} strokeWidth={8} />
      {Array.from({ length: 14 }).map((_, i) => <rect key={i} x={-300 + i * 44} y={-130} width={22} height={28} rx={8} fill={i % 3 ? "#f2cf8a" : "#33384a"} stroke={INK} strokeWidth={3} />)}
      {/* escalera ventral trasera bajada */}
      <path d="M -430 -30 L -500 120 L -470 120 L -400 -30 Z" fill="#8b8f96" stroke={INK} strokeWidth={6} />
      {[0, 1, 2, 3].map((i) => <line key={i} x1={-428 - i * 18} y1={0 + i * 30} x2={-400 - i * 18} y2={0 + i * 30} stroke={INK} strokeWidth={4} />)}
      {[-280, 260].map((x) => <g key={x}><rect x={x - 6} y={-30} width={12} height={70} fill="#222" /><circle cx={x} cy={52} r={22} fill="#111" /></g>)}
    </g>
  </g>
);

const SkyNight: React.FC<{ t: number; total: number }> = ({ t, total }) => {
  const p = t / Math.max(total, 1);
  return (
    <g>
      <defs><linearGradient id="nsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#070a14" /><stop offset="1" stopColor="#27304a" /></linearGradient></defs>
      <rect width={W} height={H} fill="url(#nsky)" />
      {[[200, 500, 1.4], [800, 900, 1.1], [300, 1400, 1.8], [900, 1650, 1.5]].map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x - ((t * 40 * s) % 1400) + 300} ${y - t * 60 * s}) scale(${s})`} opacity={0.75}>
          <ellipse cx={0} cy={0} rx={260} ry={60} fill="#3b4561" /><ellipse cx={80} cy={-30} rx={160} ry={60} fill="#46516f" />
        </g>
      ))}
      {/* paracaídas diminuto */}
      <g transform={`translate(${560 + Math.sin(t * 1.4) * 30} ${560 + p * 260}) scale(0.7)`}>
        <path d="M -90 0 Q 0 -110 90 0 Z" fill="#e8e1cf" stroke={INK} strokeWidth={5} />
        {[-90, -30, 30, 90].map((x) => <line key={x} x1={x} y1={0} x2={0} y2={120} stroke="#e8e1cf" strokeWidth={2} />)}
        <circle cx={0} cy={130} r={14} fill="#0a0a0a" />
      </g>
      {/* lluvia */}
      {Array.from({ length: 60 }).map((_, i) => {
        const x = (i * 97) % W;
        const y = ((i * 211 + t * 900) % H);
        return <line key={i} x1={x} y1={y} x2={x - 8} y2={y + 40} stroke="rgba(200,210,230,.25)" strokeWidth={2} />;
      })}
    </g>
  );
};

const Nursery: React.FC<{ t: number; ladder: boolean }> = ({ t, ladder }) => (
  <g>
    <defs><linearGradient id="nsk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b0f1c" /><stop offset="1" stopColor="#1f2638" /></linearGradient></defs>
    <rect width={W} height={GROUND} fill="url(#nsk)" />
    <circle cx={880} cy={260} r={70} fill="#dfe3ea" opacity={0.85} />
    {/* muro de piedra de la casa */}
    <rect x={0} y={300} width={W} height={GROUND - 300} fill="#4a4741" stroke={INK} strokeWidth={6} />
    {Array.from({ length: 70 }).map((_, i) => {
      const r = Math.floor(i / 7);
      const x = (i % 7) * 160 + (r % 2 ? 80 : 0) - 40;
      return <rect key={i} x={x} y={320 + r * 108} width={150} height={98} rx={10} fill={i % 3 ? "#57534b" : "#4f4b44"} stroke="#2c2a26" strokeWidth={4} />;
    })}
    {/* ventana del cuarto (vacía, contraventana entreabierta) */}
    <rect x={560} y={560} width={300} height={380} fill="#121620" stroke={INK} strokeWidth={10} />
    <line x1={710} y1={560} x2={710} y2={940} stroke="#2a2f3b" strokeWidth={8} />
    <line x1={560} y1={750} x2={860} y2={750} stroke="#2a2f3b" strokeWidth={8} />
    <path d={`M 860 560 L ${960 + Math.sin(t * 0.9) * 10} 590 L ${960 + Math.sin(t * 0.9) * 10} 910 L 860 940 Z`} fill="#3e5a46" stroke={INK} strokeWidth={6} />
    <rect x={540} y={940} width={340} height={30} fill="#6b665c" stroke={INK} strokeWidth={5} />
    {ladder && (
      <g transform="translate(560 1400) rotate(-14)">
        {[-70, 70].map((x) => <rect key={x} x={x - 12} y={-560} width={24} height={560} fill="#8a6a42" stroke={INK} strokeWidth={5} />)}
        {Array.from({ length: 7 }).map((_, i) => <rect key={i} x={-70} y={-520 + i * 76} width={140} height={14} fill="#a07c4f" stroke={INK} strokeWidth={4} />)}
      </g>
    )}
    <rect y={GROUND - 40} width={W} height={40} fill="#232a1e" />
  </g>
);

const GasStation: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <defs><linearGradient id="gsw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c8b48a" /><stop offset="1" stopColor="#97835e" /></linearGradient></defs>
    <rect width={W} height={GROUND} fill="url(#gsw)" />
    {/* ventana con surtidor de época fuera */}
    <rect x={80} y={380} width={480} height={520} fill="#c9dbe0" stroke={INK} strokeWidth={10} />
    <g transform="translate(320 900)">
      <rect x={-50} y={-380} width={100} height={380} rx={14} fill="#a8342c" stroke={INK} strokeWidth={6} />
      <circle cx={0} cy={-430} r={52} fill="#f1ece1" stroke={INK} strokeWidth={6} />
      <rect x={-34} y={-300} width={68} height={70} fill="#f1ece1" stroke={INK} strokeWidth={4} />
    </g>
    <rect x={80} y={380} width={480} height={520} fill="rgba(255,240,200,.18)" />
    {/* reloj de pared */}
    <g transform="translate(820 470)">
      <circle r={80} fill="#f1ece1" stroke={INK} strokeWidth={8} />
      <line x1={0} y1={0} x2={0} y2={-56} stroke={INK} strokeWidth={6} />
      <line x1={0} y1={0} x2={Math.sin(t * 0.6) * 44} y2={-Math.cos(t * 0.6) * 44} stroke={INK} strokeWidth={6} />
    </g>
  </g>
);

const GasCounter: React.FC = () => (
  <g>
    <rect x={380} y={1220} width={720} height={420} fill="#5d3d26" stroke={INK} strokeWidth={8} />
    <rect x={360} y={1190} width={760} height={40} fill="#8a5c38" stroke={INK} strokeWidth={8} />
    {/* caja registradora */}
    <g transform="translate(900 1190)">
      <path d="M -130 0 L -110 -170 L 110 -170 L 130 0 Z" fill="#4c4f55" stroke={INK} strokeWidth={6} />
      <rect x={-80} y={-250} width={160} height={80} fill="#3b3e44" stroke={INK} strokeWidth={6} />
      <rect x={-60} y={-236} width={120} height={36} fill="#e7e1cf" />
      {Array.from({ length: 8 }).map((_, i) => <circle key={i} cx={-75 + (i % 4) * 50} cy={-120 + Math.floor(i / 4) * 50} r={14} fill="#e7e1cf" stroke={INK} strokeWidth={3} />)}
    </g>
    <Bill x={620} y={1170} r={-6} s={0.9} />
  </g>
);

const Riverbank: React.FC<{ t: number; props: string[] }> = ({ t, props }) => (
  <g>
    <defs><linearGradient id="rv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5b6f6a" /><stop offset="1" stopColor="#2e3f3e" /></linearGradient></defs>
    <rect width={W} height={H} fill="#cbb48a" />
    <path d={`M 0 0 L ${W} 0 L ${W} 640 Q 540 ${700 + Math.sin(t) * 6} 0 620 Z`} fill="url(#rv)" />
    {Array.from({ length: 10 }).map((_, i) => <path key={i} d={`M ${(i * 130 + t * 40) % 1200 - 100} ${120 + i * 50} q 40 -10 80 0`} stroke="rgba(255,255,255,.25)" strokeWidth={4} fill="none" />)}
    <path d={`M 0 620 Q 540 ${690 + Math.sin(t) * 6} ${W} 640 L ${W} 700 Q 540 760 0 690 Z`} fill="#a89069" />
    {Array.from({ length: 80 }).map((_, i) => <circle key={i} cx={(i * 137) % W} cy={760 + ((i * 89) % 1150)} r={3 + (i % 3)} fill="rgba(90,70,40,.35)" />)}
    {props.includes("cash_stack") && (
      <g>
        <Bill x={420} y={1150} r={-12} /><Bill x={600} y={1210} r={8} /><Bill x={520} y={1320} r={-4} /><Bill x={700} y={1050} r={16} s={0.9} />
      </g>
    )}
  </g>
);

const Counter1971: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <defs><linearGradient id="tc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d7c8a6" /><stop offset="1" stopColor="#a08c66" /></linearGradient></defs>
    <rect width={W} height={GROUND} fill="url(#tc)" />
    {/* panel de salidas sin marcas */}
    <rect x={120} y={330} width={840} height={400} fill="#1c1f24" stroke={INK} strokeWidth={10} />
    {["PORTLAND", "SEATTLE", "BOISE", "SPOKANE", "RENO"].map((c, i) => (
      <g key={c}>
        <text x={170} y={400 + i * 70} fontFamily="DejaVu Sans Mono" fontSize={40} fill="#f0c25a">{c}</text>
        <text x={720} y={400 + i * 70} fontFamily="DejaVu Sans Mono" fontSize={40} fill={i === 1 && Math.floor(t * 2) % 2 ? "#1c1f24" : "#f0c25a"}>{`${14 + i}:${i * 10 + 5}`.padEnd(5, "0")}</text>
      </g>
    ))}
    {/* gran ventanal con pista */}
    <rect x={120} y={760} width={840} height={360} fill="#9bb2c4" stroke={INK} strokeWidth={8} />
    <rect x={120} y={1020} width={840} height={100} fill="#6c6f72" />
  </g>
);

const TicketDesk: React.FC = () => (
  <g>
    <rect x={-20} y={1230} width={1120} height={420} fill="#b9573c" stroke={INK} strokeWidth={8} />
    <rect x={-20} y={1200} width={1120} height={40} fill="#e0d6c0" stroke={INK} strokeWidth={8} />
    <g transform="translate(700 1196) rotate(-6)"><rect x={-90} y={-30} width={180} height={60} fill="#f1ece1" stroke={INK} strokeWidth={4} /><rect x={30} y={-30} width={6} height={60} fill="#b9573c" /></g>
  </g>
);

const InsertExtras: React.FC<{ props: string[] }> = ({ props }) => (
  <g>
    {props.includes("medicine_bottle") && <Bottle x={560} y={1160} s={1.5} />}
    {props.includes("sealed_bottle") && <Bottle x={560} y={1160} s={1.5} sealed />}
    {props.includes("cash_stack") && <g><Bill x={480} y={900} r={-10} s={1.4} /><Bill x={600} y={980} r={6} s={1.4} /><Bill x={540} y={1080} r={-3} s={1.4} /></g>}
    {props.includes("blank_note") && (
      <g transform="translate(540 960) rotate(-5)">
        <rect x={-260} y={-330} width={520} height={660} fill="#efe8d6" stroke={INK} strokeWidth={6} />
        {Array.from({ length: 9 }).map((_, i) => <path key={i} d={`M -200 ${-250 + i * 64} q 100 ${i % 2 ? 8 : -8} 200 0 t 190 0`} stroke="#6a6458" strokeWidth={5} fill="none" opacity={0.55} />)}
      </g>
    )}
    {props.includes("parachutes") && [0, 1, 2, 3].map((i) => (
      <g key={i} transform={`translate(${300 + (i % 2) * 480} ${720 + Math.floor(i / 2) * 520})`}>
        <path d="M -150 0 Q 0 -190 150 0 Z" fill={["#d9cfb8", "#b9c3b0", "#d9cfb8", "#b9c3b0"][i]} stroke={INK} strokeWidth={6} />
        {[-150, -50, 50, 150].map((x) => <line key={x} x1={x} y1={0} x2={0} y2={170} stroke={INK} strokeWidth={3} />)}
        <rect x={-40} y={160} width={80} height={90} rx={12} fill="#4f5a3f" stroke={INK} strokeWidth={5} />
      </g>
    ))}
  </g>
);


/* ------------------------------------------------- escenarios v3 (genéricos) */
const Courtroom: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <defs><linearGradient id="crW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6b4a30" /><stop offset="1" stopColor="#3f2a1a" /></linearGradient></defs>
    <rect width={W} height={GROUND} fill="url(#crW)" />
    {Array.from({ length: 8 }).map((_, i) => <rect key={i} x={i * 140 + 10} y={220} width={120} height={560} fill="none" stroke="rgba(0,0,0,.28)" strokeWidth={6} />)}
    {/* sello genérico sin texto */}
    <circle cx={540} cy={420} r={110} fill="#b9975b" stroke={INK} strokeWidth={8} />
    <circle cx={540} cy={420} r={78} fill="none" stroke="#7a5f33" strokeWidth={6} />
    <path d="M 500 440 L 540 370 L 580 440 Z" fill="#7a5f33" />
    {/* estrado del juez */}
    <rect x={250} y={640} width={580} height={360} fill="#4e321e" stroke={INK} strokeWidth={8} />
    <rect x={230} y={620} width={620} height={36} fill="#7a5233" stroke={INK} strokeWidth={8} />
    {Array.from({ length: 4 }).map((_, i) => <rect key={i} x={280 + i * 140} y={690} width={110} height={270} fill="none" stroke="rgba(0,0,0,.3)" strokeWidth={5} />)}
    {/* mazo */}
    <g transform={`translate(760 600) rotate(${t < 0.6 ? -30 + t * 50 : 0})`}>
      <rect x={-8} y={-8} width={100} height={16} fill="#3a2414" stroke={INK} strokeWidth={4} />
      <rect x={-34} y={-26} width={44} height={52} rx={8} fill="#5b3b24" stroke={INK} strokeWidth={4} />
    </g>
    {/* tribuna del jurado */}
    <rect x={0} y={900} width={210} height={380} fill="#5a3a22" stroke={INK} strokeWidth={6} />
    {[0, 1, 2].map((i) => <circle key={i} cx={40 + i * 65} cy={870} r={26} fill="#1f1a16" />)}
  </g>
);
const CourtTable: React.FC = () => (
  <g>
    <rect x={560} y={1250} width={560} height={40} fill="#7a5233" stroke={INK} strokeWidth={8} />
    <rect x={580} y={1290} width={520} height={260} fill="#4e321e" stroke={INK} strokeWidth={8} />
    <rect x={700} y={1218} width={160} height={36} fill="#efe6cf" stroke={INK} strokeWidth={4} transform="rotate(-4 780 1236)" />
  </g>
);

const CarNight: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <Street t={t} police={false} />
    {/* sedán genérico aparcado con faros encendidos */}
    <g transform="translate(560 1400)">
      <polygon points="-310,-60 -900,40 -900,260 -310,40" fill="rgba(255,230,170,.18)" />
      <path d="M -360 0 L -360 -110 Q -330 -150 -240 -160 L -150 -250 L 170 -250 L 250 -160 Q 350 -150 380 -110 L 380 0 Z" fill="#2c3644" stroke={INK} strokeWidth={8} />
      <path d="M -130 -236 L 150 -236 L 210 -165 L -200 -165 Z" fill="#1a2230" stroke={INK} strokeWidth={5} />
      <line x1={10} y1={-236} x2={10} y2={-165} stroke={INK} strokeWidth={6} />
      <rect x={-362} y={-90} width={40} height={30} rx={8} fill="#ffe7a8" stroke={INK} strokeWidth={4} />
      <rect x={340} y={-90} width={40} height={30} rx={6} fill="#a8261c" stroke={INK} strokeWidth={4} />
      {[-220, 240].map((x) => <circle key={x} cx={x} cy={0} r={66} fill="#0b0b0c" stroke={INK} strokeWidth={8} />)}
      {[-220, 240].map((x) => <circle key={`h${x}`} cx={x} cy={0} r={26} fill="#6f737a" />)}
    </g>
    {Array.from({ length: 70 }).map((_, i) => {
      const x = (i * 97) % W;
      const y = (i * 211 + t * 1200) % H;
      return <line key={i} x1={x} y1={y} x2={x - 8} y2={y + 46} stroke="rgba(200,210,230,.22)" strokeWidth={2} />;
    })}
  </g>
);

const HouseInterior: React.FC<{ t: number; night: boolean }> = ({ t, night }) => (
  <g>
    <defs>
      <pattern id="wp" width="80" height="80" patternUnits="userSpaceOnUse">
        <rect width="80" height="80" fill={night ? "#4a4436" : "#a99f7e"} />
        <path d="M 40 10 q 12 18 0 30 q -12 -12 0 -30" fill={night ? "#554e3e" : "#b8ad8b"} />
      </pattern>
      <radialGradient id="lampH" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="rgba(255,205,130,.6)" /><stop offset="1" stopColor="rgba(255,205,130,0)" /></radialGradient>
    </defs>
    <rect width={W} height={GROUND} fill="url(#wp)" />
    <rect y={GROUND - 120} width={W} height={120} fill={night ? "#3b2a1c" : "#6e5236"} stroke={INK} strokeWidth={4} />
    {/* ventana con cortinas */}
    <rect x={560} y={360} width={360} height={460} fill={night ? "#121a2a" : "#bcd4e0"} stroke={INK} strokeWidth={10} />
    <line x1={740} y1={360} x2={740} y2={820} stroke={INK} strokeWidth={8} />
    <path d={`M 530 330 Q ${600 + Math.sin(t) * 6} 580 560 860 L 520 860 L 520 330 Z`} fill="#7d2f2a" stroke={INK} strokeWidth={5} />
    <path d={`M 950 330 Q ${880 + Math.sin(t + 1) * 6} 580 920 860 L 960 860 L 960 330 Z`} fill="#7d2f2a" stroke={INK} strokeWidth={5} />
    {/* cuadros sin imagen reconocible */}
    <rect x={120} y={420} width={200} height={150} fill="#d8cfb6" stroke="#5b3b24" strokeWidth={14} />
    <rect x={150} y={620} width={140} height={180} fill="#cfc6ad" stroke="#5b3b24" strokeWidth={12} />
    {/* sofá y lámpara de pie */}
    <g transform="translate(0 1100)">
      <rect x={60} y={0} width={460} height={200} rx={30} fill="#5d6b57" stroke={INK} strokeWidth={8} />
      <rect x={40} y={110} width={500} height={160} rx={30} fill="#6b7a64" stroke={INK} strokeWidth={8} />
    </g>
    <rect x={430} y={760} width={12} height={620} fill="#2a2420" />
    <path d="M 380 760 L 492 760 L 470 680 L 402 680 Z" fill="#e7d5a8" stroke={INK} strokeWidth={5} />
    {night && <circle cx={436} cy={760} r={380} fill="url(#lampH)" />}
    {/* mesita con teléfono */}
    <rect x={760} y={1150} width={240} height={30} fill="#5b3b24" stroke={INK} strokeWidth={6} />
    <rect x={790} y={1180} width={20} height={200} fill="#3e2716" /><rect x={950} y={1180} width={20} height={200} fill="#3e2716" />
    <g transform="translate(880 1120) scale(0.35)">
      <path d="M -230 120 L -180 -110 Q 0 -150 180 -110 L 230 120 Q 0 150 -230 120 Z" fill="#141414" stroke={INK} strokeWidth={14} />
      <path d="M -250 -170 Q -250 -230 -170 -230 L 170 -230 Q 250 -230 250 -170 L 200 -140 L -200 -140 Z" fill="#141414" stroke={INK} strokeWidth={14} />
    </g>
  </g>
);

const PrisonCorridor: React.FC<{ t: number }> = ({ t }) => {
  const vx = W / 2, vy = 820;
  return (
    <g>
      <rect width={W} height={H} fill="#7d8178" />
      <path d={`M 0 0 L ${W} 0 L ${vx + 120} ${vy - 160} L ${vx - 120} ${vy - 160} Z`} fill="#62665e" stroke={INK} strokeWidth={5} />
      <path d={`M 0 ${H} L ${W} ${H} L ${vx + 120} ${vy + 160} L ${vx - 120} ${vy + 160} Z`} fill="#4e514a" stroke={INK} strokeWidth={5} />
      <rect x={vx - 120} y={vy - 160} width={240} height={320} fill="#2b2d29" stroke={INK} strokeWidth={6} />
      {[0.12, 0.3, 0.5, 0.7].map((k, i) => {
        const xl = (vx - 120) * k, top = (vy - 160) * k, bot = H - (H - vy - 160) * k;
        const xr = W - (W - vx - 120) * k;
        const w = 300 * (1 - k * 0.9);
        return (
          <g key={i}>
            {Array.from({ length: 6 }).map((_, j) => <line key={`l${j}`} x1={xl + j * w / 6} y1={top + 40 + j * 8 * (1 - k)} x2={xl + j * w / 6} y2={bot - 40 - j * 8 * (1 - k)} stroke="#2a2b28" strokeWidth={10 * (1 - k * 0.7)} />)}
            {Array.from({ length: 6 }).map((_, j) => <line key={`r${j}`} x1={xr - j * w / 6} y1={top + 40 + j * 8 * (1 - k)} x2={xr - j * w / 6} y2={bot - 40 - j * 8 * (1 - k)} stroke="#2a2b28" strokeWidth={10 * (1 - k * 0.7)} />)}
            <rect x={vx - 40 * (1 - k)} y={top * 0.6 + 20} width={80 * (1 - k)} height={14} fill="#f2f0d8" opacity={0.8 + 0.2 * Math.sin(t * 31 + i)} />
          </g>
        );
      })}
    </g>
  );
};

const Newsroom: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <rect width={W} height={GROUND} fill="#cfc4a6" />
    {[0, 1, 2].map((i) => <rect key={i} x={60 + i * 340} y={300} width={280} height={420} fill="#9fb3bd" stroke={INK} strokeWidth={8} />)}
    <g transform="translate(540 230)"><circle r={60} fill="#f1ece1" stroke={INK} strokeWidth={6} /><line x1={0} y1={0} x2={0} y2={-42} stroke={INK} strokeWidth={5} /><line x1={0} y1={0} x2={Math.sin(t) * 34} y2={-Math.cos(t) * 34} stroke={INK} strokeWidth={5} /></g>
    {[0, 1].map((r) => [0, 1, 2].map((i) => (
      <g key={`${r}${i}`} transform={`translate(${170 + i * 370} ${900 + r * 230}) scale(${0.75 + r * 0.15})`}>
        <rect x={-150} y={0} width={300} height={24} fill="#6e5236" stroke={INK} strokeWidth={5} />
        <rect x={-60} y={-60} width={120} height={60} rx={8} fill="#2d2d2d" stroke={INK} strokeWidth={4} />
        <rect x={-50} y={-90} width={100} height={34} fill="#f4f1ea" stroke={INK} strokeWidth={3} transform={`translate(0 ${Math.sin(t * 12 + i) * 2})`} />
        <rect x={-140} y={24} width={14} height={170} fill="#3e2716" /><rect x={126} y={24} width={14} height={170} fill="#3e2716" />
      </g>
    )))}
  </g>
);
const NewsDesk: React.FC = () => (
  <g>
    <rect x={-20} y={1300} width={760} height={40} fill="#6e5236" stroke={INK} strokeWidth={8} />
    <rect x={0} y={1340} width={720} height={300} fill="#4e3a26" stroke={INK} strokeWidth={8} />
    <g transform="translate(330 1290) rotate(-5)">
      <rect x={-200} y={-40} width={400} height={50} fill="#ecead8" stroke={INK} strokeWidth={4} />
      {[0, 1, 2, 3].map((i) => <rect key={i} x={-180 + i * 95} y={-30} width={80} height={8} fill="#7a776c" />)}
    </g>
  </g>
);

const PoliceStation: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <rect width={W} height={GROUND} fill="#8d9a8f" />
    <rect y={GROUND - 420} width={W} height={420} fill="#6f7b70" stroke={INK} strokeWidth={4} />
    {/* tablón con carteles sin cara ni texto legible */}
    <rect x={80} y={320} width={480} height={420} fill="#a07c4f" stroke={INK} strokeWidth={8} />
    {[0, 1, 2, 3].map((i) => (
      <g key={i} transform={`translate(${120 + (i % 2) * 220} ${350 + Math.floor(i / 2) * 200}) rotate(${(i * 7) % 5 - 2})`}>
        <rect width={180} height={170} fill="#efe8d6" stroke={INK} strokeWidth={4} />
        <rect x={20} y={14} width={140} height={20} fill="#3a3a3a" />
        <circle cx={90} cy={82} r={32} fill="#9a9488" />
        <rect x={20} y={128} width={140} height={10} fill="#9a9488" />
      </g>
    ))}
    {/* lámpara de techo */}
    <line x1={800} y1={0} x2={800} y2={200} stroke={INK} strokeWidth={6} />
    <path d="M 720 200 L 880 200 L 840 150 L 760 150 Z" fill="#2f3a33" stroke={INK} strokeWidth={5} />
    <polygon points="740,200 860,200 1040,1000 560,1000" fill={`rgba(255,240,190,${0.1 + 0.02 * Math.sin(t * 2)})`} />
    {/* banco */}
    <rect x={620} y={1180} width={400} height={30} fill="#5b3b24" stroke={INK} strokeWidth={6} />
    <rect x={640} y={1210} width={20} height={170} fill="#3e2716" /><rect x={980} y={1210} width={20} height={170} fill="#3e2716" />
  </g>
);
const StationDesk: React.FC = () => (
  <g>
    <rect x={-20} y={1260} width={640} height={44} fill="#7a5233" stroke={INK} strokeWidth={8} />
    <rect x={0} y={1304} width={600} height={340} fill="#5d4029" stroke={INK} strokeWidth={8} />
    <g transform="translate(420 1258)"><path d="M -30 0 Q 0 -44 30 0 Z" fill="#c9b27a" stroke={INK} strokeWidth={4} /><rect x={-36} y={-4} width={72} height={10} fill="#3a3a3a" /></g>
    <rect x={120} y={1226} width={180} height={36} fill="#efe6cf" stroke={INK} strokeWidth={4} transform="rotate(-6 210 1244)" />
  </g>
);

const InsertExtrasV3: React.FC<{ props: string[] }> = ({ props }) => (
  <g>
    {props.includes("newspaper") && (
      <g transform="translate(540 960) rotate(-4)">
        <rect x={-340} y={-460} width={680} height={920} fill="#ecead8" stroke={INK} strokeWidth={6} />
        <rect x={-300} y={-420} width={600} height={70} fill="#2b2b2b" />
        <rect x={-300} y={-330} width={600} height={24} fill="#5a5a55" />
        <rect x={-300} y={-290} width={420} height={24} fill="#5a5a55" />
        <rect x={-300} y={-240} width={280} height={240} fill="#b9b6a6" stroke="#5a5a55" strokeWidth={4} />
        {Array.from({ length: 26 }).map((_, i) => (
          <rect key={i} x={i < 10 ? 0 : -300 + (Math.floor((i - 10) / 8)) * 205} y={i < 10 ? -240 + i * 24 : 30 + ((i - 10) % 8) * 24} width={i < 10 ? 300 : 185} height={10} fill="#9a978a" />
        ))}
      </g>
    )}
    {props.includes("handcuffs") && (
      <g transform="translate(540 980) rotate(-12)" fill="none" stroke="#b9bcc0" strokeWidth={22}>
        <circle cx={-150} cy={0} r={110} /><circle cx={150} cy={0} r={110} />
        <path d="M -40 0 L 40 0" strokeWidth={14} strokeDasharray="18 8" />
        <circle cx={-150} cy={0} r={110} stroke={INK} strokeWidth={4} /><circle cx={150} cy={0} r={110} stroke={INK} strokeWidth={4} />
      </g>
    )}
    {props.includes("gavel") && (
      <g transform="translate(540 980) rotate(-20)">
        <rect x={-30} y={-20} width={420} height={40} rx={18} fill="#5b3b24" stroke={INK} strokeWidth={6} />
        <rect x={-180} y={-110} width={170} height={220} rx={30} fill="#6e4a2d" stroke={INK} strokeWidth={8} />
        <ellipse cx={-90} cy={240} rx={230} ry={50} fill="#4e321e" stroke={INK} strokeWidth={8} />
      </g>
    )}
    {props.includes("fingerprint_card") && (
      <g transform="translate(540 960) rotate(3)">
        <rect x={-380} y={-260} width={760} height={520} fill="#f1ece1" stroke={INK} strokeWidth={6} />
        {Array.from({ length: 10 }).map((_, i) => (
          <g key={i} transform={`translate(${-300 + (i % 5) * 150} ${-120 + Math.floor(i / 5) * 230})`}>
            <rect x={-62} y={-80} width={124} height={170} fill="none" stroke="#7a776c" strokeWidth={3} />
            {Array.from({ length: 6 }).map((_, k) => <ellipse key={k} cx={0} cy={6} rx={12 + k * 8} ry={18 + k * 10} fill="none" stroke="#3b3b3b" strokeWidth={3} opacity={0.75} />)}
          </g>
        ))}
      </g>
    )}
  </g>
);


/* ----------------------------------------------- museo (marcos sin obra real) */
const MuseumGallery: React.FC<{ t: number; empty: boolean }> = ({ t, empty }) => (
  <g>
    <defs>
      <linearGradient id="musW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a3328" /><stop offset="1" stopColor="#221d17" /></linearGradient>
      <radialGradient id="spot" cx="0.5" cy="0" r="0.9"><stop offset="0" stopColor="rgba(255,226,170,.55)" /><stop offset="1" stopColor="rgba(255,226,170,0)" /></radialGradient>
      <linearGradient id="gilt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#d8b465" /><stop offset="0.5" stopColor="#8a6a2c" /><stop offset="1" stopColor="#c9a24f" /></linearGradient>
    </defs>
    <rect width={W} height={GROUND} fill="url(#musW)" />
    <rect y={GROUND - 60} width={W} height={60} fill="#4a3a28" stroke={INK} strokeWidth={4} />
    {[[90, 420, 380, 480], [560, 380, 420, 560], [140, 1000, 300, 230], [640, 1040, 300, 220]].map(([x, y, w, h], i) => (
      <g key={i}>
        <ellipse cx={x + w / 2} cy={y - 40} rx={w * 0.75} ry={h * 0.95} fill="url(#spot)" opacity={0.6 + 0.08 * Math.sin(t * 0.7 + i)} />
        <rect x={x} y={y} width={w} height={h} fill="url(#gilt)" stroke={INK} strokeWidth={6} />
        <rect x={x + 26} y={y + 26} width={w - 52} height={h - 52} fill={empty && i < 2 ? "#3a3328" : "#4b4636"} stroke="#5a4520" strokeWidth={6} />
        {!(empty && i < 2) && (
          <g opacity={0.8}>
            {/* paisaje abstracto genérico, no una obra real */}
            <rect x={x + 26} y={y + 26 + (h - 52) * 0.55} width={w - 52} height={(h - 52) * 0.45} fill="#5d6a4a" />
            <circle cx={x + w * 0.7} cy={y + h * 0.35} r={Math.min(w, h) * 0.08} fill="#c9a86a" />
          </g>
        )}
        {empty && i < 2 && <path d={`M ${x + 40} ${y + 40} L ${x + w - 40} ${y + h - 40}`} stroke="rgba(0,0,0,.25)" strokeWidth={3} />}
      </g>
    ))}
    {/* cordón de seguridad */}
    <path d={`M 40 1300 Q 290 1360 540 1300 Q 790 1360 1040 1300`} fill="none" stroke="#7d2f2a" strokeWidth={14} />
    {[40, 540, 1040].map((x) => <g key={x}><rect x={x - 10} y={1240} width={20} height={150} fill="#b9975b" stroke={INK} strokeWidth={4} /><circle cx={x} cy={1236} r={18} fill="#d8b465" stroke={INK} strokeWidth={4} /></g>)}
  </g>
);

const SecurityDesk: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <rect width={W} height={GROUND} fill="#1f2328" />
    {/* monitores en blanco y negro con estática */}
    {[0, 1, 2, 3, 4, 5].map((i) => {
      const x = 150 + (i % 3) * 270, y = 360 + Math.floor(i / 3) * 230;
      return (
        <g key={i}>
          <rect x={x} y={y} width={240} height={190} rx={14} fill="#2e3237" stroke={INK} strokeWidth={6} />
          <rect x={x + 16} y={y + 16} width={208} height={150} fill={`rgb(${120 + ((i * 37 + Math.floor(t * 12)) % 30)},${125 + ((i * 37 + Math.floor(t * 12)) % 30)},${130 + ((i * 37 + Math.floor(t * 12)) % 30)})`} />
          <rect x={x + 16} y={y + 16 + ((t * 80 + i * 30) % 150)} width={208} height={8} fill="rgba(255,255,255,.25)" />
          <rect x={x + 40} y={y + 100} width={160} height={50} fill="rgba(0,0,0,.25)" />
        </g>
      );
    })}
    <circle cx={900} cy={300} r={14} fill={Math.floor(t * 2) % 2 ? "#ff3a3a" : "#5a1414"} />
  </g>
);
const GuardDesk: React.FC = () => (
  <g>
    <rect x={-20} y={1220} width={1120} height={44} fill="#5a4a3a" stroke={INK} strokeWidth={8} />
    <rect x={0} y={1264} width={1080} height={380} fill="#3d3329" stroke={INK} strokeWidth={8} />
    <rect x={160} y={1180} width={220} height={44} fill="#efe6cf" stroke={INK} strokeWidth={4} transform="rotate(-4 270 1200)" />
    <g transform="translate(760 1190)"><rect x={-60} y={-40} width={120} height={50} rx={10} fill="#2a2a2a" stroke={INK} strokeWidth={4} />
      <circle cx={-30} cy={-15} r={8} fill="#7cd67c" /><circle cx={0} cy={-15} r={8} fill="#d6c47c" /></g>
  </g>
);

/* ------------------------------------------------------------------ escena */
export const Scene2D: React.FC<SceneProps> = (props) => {
  // stickman_2d: figuras de palo (Stickman.tsx) y decorado apagado tipo papel; el resto del motor no cambia
  if (!props.stickman) return <Scene2DInner {...props} />;
  const theme = resolveStickTheme(props.stickman_profile);
  return (
    <StickCtx.Provider value={true}>
      <StickThemeCtx.Provider value={theme}>
        <Scene2DInner {...props} />
      </StickThemeCtx.Provider>
    </StickCtx.Provider>
  );
};

const Scene2DInner: React.FC<SceneProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const total = durationInFrames / fps;
  const stickTheme = props.stickman ? resolveStickTheme(props.stickman_profile) : null;
  const sceneFilter = stickTheme?.filter ?? gradeFilter(props.mood, frame);
  const p = Easing.inOut(Easing.cubic)(frame / Math.max(durationInFrames - 1, 1));
  // cámara: varios tamaños de plano; el fondo se mueve menos que el primer plano (paralaje)
  const cam = props.camera;
  let zoomBg = 1.03 + 0.05 * p;
  let zoomFg = 1.05 + 0.09 * p;
  let panX = 0;
  let fx = W / 2;
  let fy = H * 0.55;
  if (cam === "static") { zoomBg = 1.02; zoomFg = 1.03; }
  if (cam === "orbit") panX = interpolate(p, [0, 1], [-30, 30]);
  if (cam === "wide") { zoomBg = 1.06 - 0.04 * p; zoomFg = 1.08 - 0.06 * p; }
  if (cam === "pan_left" || cam === "pan_right") {
    zoomBg = 1.14; zoomFg = 1.2;
    panX = interpolate(p, [0, 1], cam === "pan_left" ? [90, -90] : [-90, 90]);
  }
  if (cam === "close_up" && props.figures.length) {
    const fs = props.figures.length ? props.figures : [{ x: 0, z: 0 } as Figure];
    fx = W / 2 + (fs.reduce((a, f) => a + (f.walk_to ? (f.x + f.walk_to[0]) / 2 : f.x), 0) / fs.length) * 250;
    fy = GROUND - 430;
    zoomBg = 1.5 + 0.08 * p; zoomFg = 1.6 + 0.12 * p;
  }
  // escena viva: si el director de animación definió fotogramas clave, mandan sobre el movimiento por defecto
  const ck = cameraAt(props.animation?.camera, t);
  if (ck) {
    zoomBg = ck.zoom; zoomFg = 1 + (ck.zoom - 1) * 1.25 + 0.02;   // el primer plano se mueve más: paralaje
    panX = 0; fx = W / 2 + ck.x; fy = H * 0.55 + ck.y;
  }
  // entrada: golpe de zoom corto en lugar de fundido a negro (mantiene el ritmo); el primer plano, más fuerte
  // Keyframed cameras already encode their own zoom: stacking a 22% hook punch
  // with a close-up can clip actors and archival evidence on portrait screens.
  const kick = ck ? (props.hook ? 0.055 : 0.025) : props.hook ? 0.13 : 0.06;
  const punch = 1 + kick * (1 - Easing.out(Easing.cubic)(Math.min(1, frame / (props.hook ? 10 : 7))));
  const tense = ["dread", "psycho", "mystery", "noir"].includes(props.mood ?? "dread");
  const hand = (tense ? 2.4 : 1.4) * (Math.sin(frame * 0.13) + 0.6 * Math.sin(frame * 0.31 + 1.3));   // cámara en mano sutil
  const shake = (props.hook && frame < 12 ? Math.sin(frame * 2.7) * (12 - frame) * 1.2 : 0) + hand;
  const flash = interpolate(frame, [0, props.hook ? 6 : 3], [props.hook ? 0.55 : 0.18, 0], { extrapolateRight: "clamp" });
  // Both rendering modes must honour the stage guard: articulated actors replace
  // legacy storyboard figures. Otherwise the procedural (AV3-off) path paints
  // the same cast twice, bypassing every actor collision/placement correction.
  const figs = props.animation?.replace_figures ? [] : [...props.figures].sort((a, b) => a.z - b.z);
  // decorados detallados con anclajes (Sets2D): desplazamiento de seguimiento y hueco del cuadro descolgado
  const acts = props.animation?.actions ?? [];
  const walkA = acts.find((a) => a.type === "actor_walk" && (a as { scroll?: boolean }).scroll);
  const setScroll = walkA && props.animation?.pattern !== "actor_ensemble" ? walkScroll(walkA, t) : 0;
  const setEmpty = acts.some((a) => a.type === "actor_take" && (a as { src?: string }).src === "wall" && (a as { kind?: string }).kind === "painting") ? 1 : 0;
  const premiumSet = ACTOR_SETS.includes(props.setting);
  const libBg = String(props.setting).startsWith("lib:") ? props.lib_dir ?? null : null;
  // un inserto a pantalla completa (documento sobre la mesa) va por delante de todo: sin primer término del decorado
  const libFront = libBg && !((props.animation?.actions ?? []) as { type: string }[]).some((a) => a.type === "insert_printout");
  const setEra = (props.animation as { set_era?: number } | undefined)?.set_era ?? 1950;
  // Mid-ground must move between the room shell and foreground actors.
  // Previously back and mid furniture shared zoomBg, flattening the room.
  // One shared optical reframe: no actor/table separation or action reset.
  const lens = editorialScale(frame, props.editorial_cuts, zoomFg > 1.3 ? .35 : .8);
  zoomBg *= lens; zoomFg *= lens;
  const zoomMid = zoomBg + (zoomFg - zoomBg) * 0.58;
  // A hand and the table it touches must project through the same camera
  // transform. Independent parallax made the paper float away from the desk
  // during camera moves, despite matching world-coordinate anchors.
  const writer = acts.find(a => ["actor_write", "actor_phone", "actor_take"].includes(a.type) && a.ox != null && a.oy != null && !a.desk && a.src !== "wall");
  const writingSupport = props.setting === "generated" && writer
    ? (props.spec?.items ?? []).find(it => ["desk", "table"].includes(it.type) &&
        Math.abs(it.x - writer.ox!) < .005)
    : undefined;
  if (writingSupport?.layer === "back") zoomFg = zoomBg;
  else if (writingSupport?.layer === "mid") zoomFg = zoomMid;
  const tf = (z: number) => `translate(${W / 2 + panX * z + shake} ${H * 0.55}) scale(${z * punch}) translate(${-fx} ${-(fy + (H * 0.55 - fy) * 0)})`;
  // Must match tf() exactly. Every circle is projected from world pixels to
  // final screen pixels using the camera scale of its actual target layer.
  const projectHighlight = (x: number, y: number, layer: "back" | "mid" | "front"): [number, number, number] => {
    const z = layer === "back" ? zoomBg : layer === "mid" ? zoomMid : zoomFg;
    const scale = z * punch;
    return [W / 2 + panX * z + shake + scale * (x - fx),
            H * 0.55 + scale * (y - fy), scale];
  };

  // AV3: capas de profundidad — fondo (SVG) → atmósfera WebGL (agua, niebla) → personajes y primer plano (SVG)
  // → luz volumétrica, polvo y bruma (WebGL, mezcla screen). Solo si el director AV3 lo pidió; si no, motor anterior.
  const anim = props.animation;
  const hide = new Set(anim?.hide_items ?? []);
  const spec3 = props.spec ? { ...props.spec, items: (props.spec.items ?? []).filter((it) => !hide.has(it.type)) } : props.spec;
  if (anim?.av3) {
    const atmos = anim.atmos ?? [];
    const css = (z: number) => `translate(${W / 2 + panX * z + shake}px, ${H * 0.55}px) scale(${z * punch}) translate(${-fx}px, ${-fy}px)`;
    const wakes = (anim.actions ?? []).filter((a) => a.type === "raft_launch" && t >= a.at).map((a) => {
      const r = raftState(a, t);
      return { x: r.x, y: r.y + 30 * r.s, s: r.s, age: t - a.at };
    });
    return (
      <AbsoluteFill style={{ background: "#000" }}>
        <AbsoluteFill style={{ filter: sceneFilter }}>
          <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
            <g transform={tf(zoomBg)}>
          {premiumSet && <SetBack setting={props.setting} t={t} scroll={setScroll} empty={setEmpty} era={setEra} />}
          {libBg ? <image href={staticFile(`orynax/${libBg}/back.svg`)} x={0} y={0} width={W} height={H} /> : null}
          {props.setting === "shop_day" && <Shop t={t} />}
          {(props.setting === "interior_night" || props.setting === "investigation_office_1980") && <Office t={t} />}
          {props.setting === "street_night" && <Street t={t} police={props.lighting === "police_lights" || (props.props ?? []).includes("police_car")} />}
          {props.setting === "insert" && <Insert props={props.props ?? []} t={t} />}
          {props.setting === "insert" && <InsertExtras props={props.props ?? []} />}
          {props.setting === "insert" && <InsertExtrasV3 props={props.props ?? []} />}
          {props.setting === "courtroom" && <Courtroom t={t} />}
          {props.setting === "car_night" && <CarNight t={t} />}
          {props.setting === "house_interior" && <HouseInterior t={t} night={props.lighting !== "daylight"} />}
          {props.setting === "prison_corridor" && <PrisonCorridor t={t} />}
          {props.setting === "newsroom" && <Newsroom t={t} />}
          {props.setting === "police_station" && <PoliceStation t={t} />}
          {props.setting === "generated" && props.spec && <ComposedBack spec={spec3!} t={t} part="base" />}
          {props.setting === "museum_gallery_night" && <MuseumGallery t={t} empty={(props.props ?? []).includes("empty_frames")} />}
          {props.setting === "security_desk_night" && <SecurityDesk t={t} />}
          {props.setting === "aircraft_cabin_1971" && <Cabin t={t} />}
          {props.setting === "runway_dusk" && <Runway t={t} />}
          {props.setting === "sky_night" && <SkyNight t={t} total={total} />}
          {props.setting === "pharmacy_1982" && <Pharmacy t={t} />}
          {props.setting === "nursery_exterior_1932" && <Nursery t={t} ladder={(props.props ?? []).includes("ladder")} />}
          {props.setting === "gas_station_1934" && <GasStation t={t} />}
          {props.setting === "riverbank_1980" && <Riverbank t={t} props={props.props ?? []} />}
          {props.setting === "ticket_counter_1971" && <Counter1971 t={t} />}
          {["shop_day", "interior_night", "investigation_office_1980", "nursery_exterior_1932", "museum_gallery_night", "security_desk_night", "courtroom", "house_interior", "newsroom", "police_station", "pharmacy_1982", "gas_station_1934", "ticket_counter_1971"].includes(props.setting) && (
            <rect y={GROUND} width={W} height={H - GROUND} fill={({ shop_day: "#5a4733", nursery_exterior_1932: "#1e2618", museum_gallery_night: "#5a4632", security_desk_night: "#2a2d31", courtroom: "#3a2618", house_interior: "#4a3524", newsroom: "#8a8068", police_station: "#55605a", pharmacy_1982: "#9a9a8c", gas_station_1934: "#6a5236", ticket_counter_1971: "#7c6f5c" } as Record<string, string>)[props.setting] ?? "#16120f"} />
          )}
              {props.setting !== "generated" && <AtmosProps atmos={atmos} t={t} />}
              {props.setting !== "generated" && <WorldActions anim={anim} t={t} layer="bg" />}
              <Ambience items={props.ambience} t={t} layer="back" uid="v3" />
            </g>
          </svg>
          {hasBack(atmos) ? <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transform: css(zoomBg), transformOrigin: "0 0" }}>
            <AtmosBack atmos={atmos} t={t} wakes={wakes} /></div> : null}
          {props.setting === "generated" && props.spec ? <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
            <g transform={tf(zoomBg)}><ComposedBack spec={spec3!} t={t} part="rest" /><AtmosProps atmos={atmos} t={t} /><WorldActions anim={anim} t={t} layer="bg" /></g></svg> : null}
          {props.setting === "generated" && spec3 ? <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
            <g transform={tf(zoomMid)}><ComposedBack spec={spec3} t={t} part="mid" /></g>
          </svg> : null}
          <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
            <g transform={tf(zoomFg)}>
          {figs.map((f) => <Person key={f.id} f={f} t={t} total={total} />)}
              {/* personas antes que los muebles delanteros del decorado (mostradores, mesas): quedan detrás de ellos */}
              <WorldActions anim={anim} t={t} layer="fg" />
          {props.setting === "shop_day" && <ShopCounter />}
          {(props.setting === "interior_night" || props.setting === "investigation_office_1980") && <OfficeDesk />}
          {props.setting === "aircraft_cabin_1971" && <CabinSeats />}
          {props.setting === "pharmacy_1982" && <PharmacyCounter />}
          {props.setting === "gas_station_1934" && <GasCounter />}
          {props.setting === "ticket_counter_1971" && <TicketDesk />}
          {props.setting === "courtroom" && <CourtTable />}
          {props.setting === "newsroom" && <NewsDesk />}
          {props.setting === "police_station" && <StationDesk />}
          {props.setting === "security_desk_night" && <GuardDesk />}
          {props.setting === "generated" && props.spec && <ComposedFront spec={spec3!} t={t} />}
              {premiumSet && <SetFront setting={props.setting} t={t} scroll={setScroll} era={setEra} />}
              {libFront ? <image href={staticFile(`orynax/${libBg}/front.svg`)} x={0} y={0} width={W} height={H} /> : null}
              <WorldActions anim={anim} t={t} layer="front" />
              <Ambience items={props.ambience} t={t} layer="front" uid="v3" />
              {props.setting === "generated" && spec3 && <ComposedSubjectLight spec={spec3} />}
            </g>
          </svg>
          <SwingShade atmos={atmos} t={t} />
          {hasFront(atmos) ? <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transform: css(zoomBg), transformOrigin: "0 0", mixBlendMode: "screen" }}>
            <AtmosFront atmos={atmos} t={t} /></div> : null}
        </AbsoluteFill>
        <ScreenActions anim={anim} t={t} />
        <EvidenceHighlights anim={anim} t={t} project={projectHighlight} />
        {anim?.pixi_fx ? <PixiParticles2D preset={anim.pixi_fx} t={t}/> : null}
        <GradeOverlay mood={props.mood} strength={stickTheme?.atmosphere ?? 1} stableGrain={!!stickTheme} />
        <HookTitle text={props.hook ? props.hook_text : null} />
        <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
        {props.lower_third ? (
          <div style={{ position: "absolute", top: 220, left: 80, fontFamily: "DejaVu Sans, sans-serif", fontSize: 36, color: "#fff",
            borderLeft: "6px solid #c8372d", paddingLeft: 18, textShadow: "0 2px 6px #000" }}>{props.lower_third}</div>
        ) : null}
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <svg width={W} height={H} style={{ filter: sceneFilter }}>
        <g transform={tf(zoomBg)}>
          {premiumSet && <SetBack setting={props.setting} t={t} scroll={setScroll} empty={setEmpty} era={setEra} />}
          {libBg ? <image href={staticFile(`orynax/${libBg}/back.svg`)} x={0} y={0} width={W} height={H} /> : null}
          {props.setting === "shop_day" && <Shop t={t} />}
          {(props.setting === "interior_night" || props.setting === "investigation_office_1980") && <Office t={t} />}
          {props.setting === "street_night" && <Street t={t} police={props.lighting === "police_lights" || (props.props ?? []).includes("police_car")} />}
          {props.setting === "insert" && <Insert props={props.props ?? []} t={t} />}
          {props.setting === "insert" && <InsertExtras props={props.props ?? []} />}
          {props.setting === "insert" && <InsertExtrasV3 props={props.props ?? []} />}
          {props.setting === "courtroom" && <Courtroom t={t} />}
          {props.setting === "car_night" && <CarNight t={t} />}
          {props.setting === "house_interior" && <HouseInterior t={t} night={props.lighting !== "daylight"} />}
          {props.setting === "prison_corridor" && <PrisonCorridor t={t} />}
          {props.setting === "newsroom" && <Newsroom t={t} />}
          {props.setting === "police_station" && <PoliceStation t={t} />}
          {props.setting === "generated" && props.spec && <ComposedBack spec={spec3!} t={t} part="base" />}
          {props.setting === "generated" && props.spec && <ComposedBack spec={spec3!} t={t} part="rest" />}
          {props.setting === "museum_gallery_night" && <MuseumGallery t={t} empty={(props.props ?? []).includes("empty_frames")} />}
          {props.setting === "security_desk_night" && <SecurityDesk t={t} />}
          {props.setting === "aircraft_cabin_1971" && <Cabin t={t} />}
          {props.setting === "runway_dusk" && <Runway t={t} />}
          {props.setting === "sky_night" && <SkyNight t={t} total={total} />}
          {props.setting === "pharmacy_1982" && <Pharmacy t={t} />}
          {props.setting === "nursery_exterior_1932" && <Nursery t={t} ladder={(props.props ?? []).includes("ladder")} />}
          {props.setting === "gas_station_1934" && <GasStation t={t} />}
          {props.setting === "riverbank_1980" && <Riverbank t={t} props={props.props ?? []} />}
          {props.setting === "ticket_counter_1971" && <Counter1971 t={t} />}
          {["shop_day", "interior_night", "investigation_office_1980", "nursery_exterior_1932", "museum_gallery_night", "security_desk_night", "courtroom", "house_interior", "newsroom", "police_station", "pharmacy_1982", "gas_station_1934", "ticket_counter_1971"].includes(props.setting) && (
            <rect y={GROUND} width={W} height={H - GROUND} fill={({ shop_day: "#5a4733", nursery_exterior_1932: "#1e2618", museum_gallery_night: "#5a4632", security_desk_night: "#2a2d31", courtroom: "#3a2618", house_interior: "#4a3524", newsroom: "#8a8068", police_station: "#55605a", pharmacy_1982: "#9a9a8c", gas_station_1934: "#6a5236", ticket_counter_1971: "#7c6f5c" } as Record<string, string>)[props.setting] ?? "#16120f"} />
          )}
          <Ambience items={props.ambience} t={t} layer="back" uid="v2" />
        </g>
        {props.setting === "generated" && props.spec && <g transform={tf(zoomMid)}>
          <ComposedBack spec={spec3!} t={t} part="mid" />
        </g>}
        <g transform={tf(zoomFg)}>
          {figs.map((f) => <Person key={f.id} f={f} t={t} total={total} />)}
          <WorldActions anim={props.animation} t={t} />
          {props.setting === "shop_day" && <ShopCounter />}
          {(props.setting === "interior_night" || props.setting === "investigation_office_1980") && <OfficeDesk />}
          {props.setting === "aircraft_cabin_1971" && <CabinSeats />}
          {props.setting === "pharmacy_1982" && <PharmacyCounter />}
          {props.setting === "gas_station_1934" && <GasCounter />}
          {props.setting === "ticket_counter_1971" && <TicketDesk />}
          {props.setting === "courtroom" && <CourtTable />}
          {props.setting === "newsroom" && <NewsDesk />}
          {props.setting === "police_station" && <StationDesk />}
          {props.setting === "security_desk_night" && <GuardDesk />}
          {props.setting === "generated" && props.spec && <ComposedFront spec={spec3!} t={t} />}
          {premiumSet && <SetFront setting={props.setting} t={t} scroll={setScroll} era={setEra} />}
          {libFront ? <image href={staticFile(`orynax/${libBg}/front.svg`)} x={0} y={0} width={W} height={H} /> : null}
          <WorldActions anim={props.animation} t={t} layer="front" />
          <Ambience items={props.ambience} t={t} layer="front" uid="v2" />
          {props.setting === "generated" && props.spec && <ComposedSubjectLight spec={props.spec} />}
        </g>
      </svg>
      <ScreenActions anim={props.animation} t={t} />
        <EvidenceHighlights anim={props.animation} t={t} project={projectHighlight} />
      {props.animation?.pixi_fx ? <PixiParticles2D preset={props.animation.pixi_fx} t={t}/> : null}
      <GradeOverlay mood={props.mood} strength={stickTheme?.atmosphere ?? 1} stableGrain={!!stickTheme} />
      <HookTitle text={props.hook ? props.hook_text : null} />
      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
      {props.label ? (
        <div style={{ position: "absolute", top: 140, left: 0, right: 0, textAlign: "center" }}>
          <span style={{ fontFamily: "DejaVu Sans, sans-serif", fontSize: 30, letterSpacing: 6, color: "#f2e6c9", textTransform: "uppercase",
            background: "rgba(10,9,8,.55)", padding: "8px 22px", borderRadius: 6 }}>{props.label}</span></div>
      ) : null}
      {props.lower_third ? (
        <div style={{ position: "absolute", top: 220, left: 80, fontFamily: "DejaVu Sans, sans-serif", fontSize: 36, color: "#fff",
          borderLeft: "6px solid #c8372d", paddingLeft: 18, textShadow: "0 2px 6px #000" }}>{props.lower_third}</div>
      ) : null}
    </AbsoluteFill>
  );
};
