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
          {(props.setting === "interior_night" || props.setting === "investigation_office_1980") && <Office t={t} />}
          {props.setting === "street_night" && <Street t={t} police={props.lighting === "police_lights" || (props.props ?? []).includes("police_car")} />}
          {props.setting === "insert" && <Insert props={props.props ?? []} t={t} />}
          {props.setting === "insert" && <InsertExtras props={props.props ?? []} />}
          {props.setting === "aircraft_cabin_1971" && <Cabin t={t} />}
          {props.setting === "runway_dusk" && <Runway t={t} />}
          {props.setting === "sky_night" && <SkyNight t={t} total={total} />}
          {props.setting === "pharmacy_1982" && <Pharmacy t={t} />}
          {props.setting === "nursery_exterior_1932" && <Nursery t={t} ladder={(props.props ?? []).includes("ladder")} />}
          {props.setting === "gas_station_1934" && <GasStation t={t} />}
          {props.setting === "riverbank_1980" && <Riverbank t={t} props={props.props ?? []} />}
          {props.setting === "ticket_counter_1971" && <Counter1971 t={t} />}
          {["shop_day", "interior_night", "investigation_office_1980", "nursery_exterior_1932", "pharmacy_1982", "gas_station_1934", "ticket_counter_1971"].includes(props.setting) && (
            <rect y={GROUND} width={W} height={H - GROUND} fill={({ shop_day: "#5a4733", nursery_exterior_1932: "#1e2618", pharmacy_1982: "#9a9a8c", gas_station_1934: "#6a5236", ticket_counter_1971: "#7c6f5c" } as Record<string, string>)[props.setting] ?? "#16120f"} />
          )}
        </g>
        <g transform={tf(zoomFg)}>
          {figs.map((f) => <Person key={f.id} f={f} t={t} total={total} />)}
          {props.setting === "shop_day" && <ShopCounter />}
          {(props.setting === "interior_night" || props.setting === "investigation_office_1980") && <OfficeDesk />}
          {props.setting === "aircraft_cabin_1971" && <CabinSeats />}
          {props.setting === "pharmacy_1982" && <PharmacyCounter />}
          {props.setting === "gas_station_1934" && <GasCounter />}
          {props.setting === "ticket_counter_1971" && <TicketDesk />}
        </g>
      </svg>
      <Grain seed={7} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 48%, rgba(0,0,0,.72) 100%)" }} />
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
