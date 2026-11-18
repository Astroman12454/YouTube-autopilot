/**
 * Escenas ilustradas 2D (vectoriales) para documentales de crímenes reales.
 * Estilo: ilustración plana con sombreado suave, contorno de tinta, paleta apagada, grano de papel y luz dramática.
 * Personajes sin rostro detallado: solo rasgos visibles documentados (piel, pelo, vello facial, gafas, complexión, sombrero, ropa).
 * Misma interfaz de "staging" que Scene3D: el storyboard puede cambiar de 3D a 2D sin cambios de contenido.
 */
import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { SceneProps, Figure, Traits } from "./Scene3D";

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
const Person: React.FC<{ f: Figure; t: number; total: number }> = ({ f, t, total }) => {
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
  const bob = walking ? Math.abs(Math.sin(t * 8)) * -6 : Math.sin(t * 1.5) * 1.5;
  const facing = f.walk_to ? Math.sign(f.walk_to[0] - f.x || 1) : 1;
  const scale = (0.95 + z3 * 0.09) * (f.height ?? 1);
  const sx = W / 2 + x3 * 250;
  const sy = GROUND + z3 * 55;

  const legs = (
    <g>
      {[-1, 1].map((s) => (
        <g key={s} transform={`rotate(${s * swing} 0 -270)`}>
          <path d={`M ${s * 22 - 18} -270 L ${s * 22 + 18} -270 L ${s * 22 + 14} -20 L ${s * 22 - 14} -20 Z`} fill={shade(cloth, 0.62)} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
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
      {/* camisa, solapas y corbata */}
      <path d={`M -26 -478 L 0 -420 L 26 -478 Z`} fill="#ece6da" stroke={INK} strokeWidth={4} />
      <path d={`M -8 -440 L 8 -440 L 12 -330 L 0 -312 L -12 -330 Z`} fill={shade(cloth, 0.45)} stroke={INK} strokeWidth={3} />
      <path d={`M -28 -480 L -50 -380 L -6 -430 Z`} fill={shade(cloth, 0.85)} stroke={INK} strokeWidth={4} />
      <path d={`M 28 -480 L 50 -380 L 6 -430 Z`} fill={shade(cloth, 0.85)} stroke={INK} strokeWidth={4} />
      {/* sombreado lateral */}
      <path d={`M ${torsoW * 0.35} -470 Q ${torsoW} -470 ${torsoW} -470 L ${torsoW * 0.92} -255 L ${torsoW * 0.45} -255 Z`} fill="rgba(0,0,0,.18)" />
    </g>
  );
  const arms = [-1, 1].map((s) => (
    <g key={s} transform={`rotate(${-s * swing * 0.9} ${s * torsoW * 0.95} -455)`}>
      <path d={`M ${s * torsoW * 0.95 - 22} -462 L ${s * torsoW * 0.95 + 22} -462 L ${s * torsoW * 1.0 + 16} -290 L ${s * torsoW * 1.0 - 16} -290 Z`}
        fill={shade(cloth, s === facing ? 0.9 : 0.75)} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <circle cx={s * torsoW * 1.0} cy={-282} r={17} fill={skin} stroke={INK} strokeWidth={4} />
    </g>
  ));
  const headY = -560 + bob;
  const style = tr.hair_style ?? "short";
  return (
    <g transform={`translate(${sx} ${sy}) scale(${scale * facing} ${scale})`}
      style={f.silhouette ? { filter: "brightness(0.08) contrast(1.2)" } : undefined}>
      <ellipse cx={0} cy={0} rx={110 * girth} ry={18} fill="rgba(0,0,0,.35)" />
      <g transform={`translate(0 ${bob})`}>
        {legs}
        {arms[0]}
        {torso}
        {arms[1]}
      </g>
      {/* cuello y cabeza */}
      <rect x={-20} y={headY + 60} width={40} height={40} fill={shade(skin, 0.85)} stroke={INK} strokeWidth={4} />
      <ellipse cx={0} cy={headY} rx={66} ry={74} fill={skin} stroke={INK} strokeWidth={6} />
      <path d={`M 18 ${headY - 60} Q 70 ${headY} 22 ${headY + 66} Q 60 ${headY} 18 ${headY - 60}`} fill="rgba(0,0,0,.12)" />
      {/* pelo */}
      {style !== "bald" && (
        <path d={style === "receding"
          ? `M -66 ${headY - 6} Q -62 ${headY - 64} -20 ${headY - 70} Q -40 ${headY - 40} -54 ${headY - 2} Z`
          : style === "long"
            ? `M -70 ${headY + 60} Q -84 ${headY - 92} 0 ${headY - 82} Q 84 ${headY - 92} 70 ${headY + 60} Q 56 ${headY - 30} 0 ${headY - 46} Q -56 ${headY - 30} -70 ${headY + 60}`
            : `M -68 ${headY - 2} Q -72 ${headY - 88} 0 ${headY - 82} Q 74 ${headY - 86} 68 ${headY - 6} Q 56 ${headY - 46} 0 ${headY - 50} Q -50 ${headY - 46} -68 ${headY - 2}`}
          fill={hair} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      )}
      {/* ojos simplificados (sin rasgos identificables) */}
      <ellipse cx={14} cy={headY - 4} rx={6} ry={8} fill={INK} />
      <ellipse cx={42} cy={headY - 4} rx={6} ry={8} fill={INK} />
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
      {tr.hat === "fedora" && (
        <g stroke={INK} strokeWidth={5} strokeLinejoin="round">
          <path d={`M -104 ${headY - 52} Q 0 ${headY - 74} 104 ${headY - 52} Q 0 ${headY - 34} -104 ${headY - 52}`} fill="#2b2620" />
          <path d={`M -60 ${headY - 56} Q -64 ${headY - 132} 0 ${headY - 128} Q 64 ${headY - 132} 60 ${headY - 56} Z`} fill="#3a332b" />
          <path d={`M -60 ${headY - 70} L 60 ${headY - 70} L 60 ${headY - 56} L -60 ${headY - 56} Z`} fill="#16130f" strokeWidth={0} />
        </g>
      )}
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
    {/* escaparate con rótulo invertido */}
    <rect x={60} y={420} width={420} height={560} fill="#e9f0f2" stroke={INK} strokeWidth={10} />
    <rect x={60} y={420} width={420} height={560} fill="rgba(170,200,215,.35)" />
    <line x1={270} y1={420} x2={270} y2={980} stroke={INK} strokeWidth={8} />
    <text x={270} y={520} textAnchor="middle" fontFamily="DejaVu Sans" fontWeight={700} fontSize={46} fill="rgba(120,40,30,.55)" transform="scale(-1 1) translate(-540 0)">TINTORERÍA</text>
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

const Street: React.FC<{ t: number }> = ({ t }) => {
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

/* ------------------------------------------------------------------ escena */
export const Scene2D: React.FC<SceneProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const total = durationInFrames / fps;
  const p = Easing.inOut(Easing.cubic)(frame / Math.max(durationInFrames - 1, 1));
  // cámara: empuje lento con paralaje (el fondo se mueve menos que el primer plano)
  const zoomBg = props.camera === "static" ? 1.02 : 1.03 + 0.05 * p;
  const zoomFg = props.camera === "static" ? 1.03 : 1.05 + 0.09 * p;
  const panX = props.camera === "orbit" ? interpolate(p, [0, 1], [-30, 30]) : 0;
  const fade = interpolate(frame, [0, 8], [0, 1], { extrapolateRight: "clamp" });
  const figs = [...props.figures].sort((a, b) => a.z - b.z);
  const tf = (z: number) => `translate(${W / 2 + panX * z} ${H * 0.55}) scale(${z}) translate(${-W / 2} ${-H * 0.55})`;

  return (
    <AbsoluteFill style={{ background: "#000", opacity: fade }}>
      <svg width={W} height={H}>
        <g transform={tf(zoomBg)}>
          {props.setting === "shop_day" && <Shop t={t} />}
          {props.setting === "interior_night" && <Office t={t} />}
          {props.setting === "street_night" && <Street t={t} />}
          {props.setting === "insert" && <Insert props={props.props ?? []} t={t} />}
          {props.setting !== "insert" && props.setting !== "street_night" && (
            <rect y={GROUND} width={W} height={H - GROUND} fill={props.setting === "shop_day" ? "#5a4733" : "#16120f"} />
          )}
        </g>
        <g transform={tf(zoomFg)}>
          {figs.map((f) => <Person key={f.id} f={f} t={t} total={total} />)}
          {props.setting === "shop_day" && <ShopCounter />}
          {props.setting === "interior_night" && <OfficeDesk />}
        </g>
      </svg>
      <Grain seed={7} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 48%, rgba(0,0,0,.72) 100%)" }} />
      {props.label ? (
        <div style={{ position: "absolute", top: 140, left: 0, right: 0, textAlign: "center", fontFamily: "DejaVu Sans, sans-serif",
          fontSize: 34, letterSpacing: 6, color: "#f2e6c9", textTransform: "uppercase", textShadow: "0 2px 8px #000" }}>{props.label}</div>
      ) : null}
      {props.lower_third ? (
        <div style={{ position: "absolute", top: 220, left: 80, fontFamily: "DejaVu Sans, sans-serif", fontSize: 36, color: "#fff",
          borderLeft: "6px solid #c8372d", paddingLeft: 18, textShadow: "0 2px 6px #000" }}>{props.lower_third}</div>
      ) : null}
    </AbsoluteFill>
  );
};
