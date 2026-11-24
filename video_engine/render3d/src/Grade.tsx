/**
 * Etalonaje y atmósfera por estilo (la "tónica" del caso, la misma que elige la música).
 * Capas, de abajo arriba: filtro de color/contraste del plano, tinte de sombras (multiply), tinte de luces
 * (soft-light), motas de polvo en el haz de luz, parpadeo de luz, grano de película animado y viñeta.
 * Inspirado en el lenguaje del documental de crímenes: negros profundos, poca saturación, una luz que delata.
 */
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";

export type Mood = "dread" | "pursuit" | "mystery" | "noir" | "dark_trap" | "heist" | "courtroom" | "cold_case" | "psycho" | "conspiracy" | string;

type G = { sat: number; con: number; bri: number; shadow: string; light: string; vig: number; grain: number; flicker: number; dust: boolean; sepia?: number };
const GRADES: Record<string, G> = {
  dread:      { sat: 0.62, con: 1.22, bri: 0.9,  shadow: "rgba(10,30,40,.42)",  light: "rgba(255,170,90,.18)", vig: 0.86, grain: 0.22, flicker: 0.05, dust: true },
  pursuit:    { sat: 0.85, con: 1.2,  bri: 0.95, shadow: "rgba(0,40,60,.35)",   light: "rgba(255,150,60,.2)",  vig: 0.72, grain: 0.16, flicker: 0.0,  dust: false },
  mystery:    { sat: 0.6,  con: 1.12, bri: 0.92, shadow: "rgba(20,30,70,.4)",   light: "rgba(150,180,255,.14)", vig: 0.82, grain: 0.2,  flicker: 0.02, dust: true },
  noir:       { sat: 0.12, con: 1.3,  bri: 0.92, shadow: "rgba(20,15,10,.35)",  light: "rgba(255,225,170,.16)", vig: 0.88, grain: 0.28, flicker: 0.03, dust: true, sepia: 0.25 },
  dark_trap:  { sat: 0.75, con: 1.25, bri: 0.88, shadow: "rgba(20,0,50,.42)",   light: "rgba(0,220,255,.14)",  vig: 0.84, grain: 0.18, flicker: 0.0,  dust: false },
  heist:      { sat: 0.82, con: 1.18, bri: 0.95, shadow: "rgba(0,45,55,.34)",   light: "rgba(255,190,90,.2)",  vig: 0.7,  grain: 0.16, flicker: 0.0,  dust: false },
  courtroom:  { sat: 0.7,  con: 1.15, bri: 0.94, shadow: "rgba(40,20,5,.32)",   light: "rgba(255,210,150,.2)", vig: 0.78, grain: 0.18, flicker: 0.0,  dust: true },
  cold_case:  { sat: 0.45, con: 1.08, bri: 0.92, shadow: "rgba(30,40,60,.38)",  light: "rgba(200,210,230,.12)", vig: 0.8,  grain: 0.2,  flicker: 0.0,  dust: true },
  psycho:     { sat: 0.55, con: 1.28, bri: 0.86, shadow: "rgba(20,45,10,.42)",  light: "rgba(190,255,120,.12)", vig: 0.9,  grain: 0.26, flicker: 0.08, dust: true },
  conspiracy: { sat: 0.65, con: 1.2,  bri: 0.9,  shadow: "rgba(0,40,30,.42)",   light: "rgba(80,255,180,.12)", vig: 0.84, grain: 0.2,  flicker: 0.02, dust: false },
};
export const grade = (m?: Mood): G => GRADES[m ?? "dread"] ?? GRADES.dread;

/** Filtro CSS para el plano (aplicar al contenedor de la ilustración). */
export const gradeFilter = (m?: Mood, frame = 0): string => {
  const g = grade(m);
  const fl = g.flicker ? 1 - g.flicker * (0.5 + 0.5 * Math.sin(frame * 1.7) * Math.sin(frame * 0.53 + 1)) : 1;
  return `saturate(${g.sat}) contrast(${g.con}) brightness(${(g.bri * fl).toFixed(3)})${g.sepia ? ` sepia(${g.sepia})` : ""}`;
};

const Dust: React.FC<{ frame: number }> = ({ frame }) => (
  <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, mixBlendMode: "screen" }}>
    {Array.from({ length: 34 }).map((_, i) => {
      const r = (k: number) => ((Math.sin(i * 91.3 + k * 17.1) * 43758.5) % 1 + 1) % 1;
      const x = r(1) * 1080 + Math.sin(frame / 40 + i) * 30;
      const y = ((r(2) * 1920 - frame * (0.4 + r(3) * 0.8)) % 1920 + 1920) % 1920;
      return <circle key={i} cx={x} cy={y} r={1.2 + r(4) * 2.4} fill="#fff4dc" opacity={0.18 + 0.3 * r(5)} />;
    })}
  </svg>
);

/** Capas de atmósfera por encima del plano (sin bloquear el texto de los paneles). */
export const GradeOverlay: React.FC<{ mood?: Mood; strength?: number; stableGrain?: boolean }> = ({ mood, strength = 1, stableGrain = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const g = grade(mood);
  const seed = stableGrain ? 3 : Math.floor(frame / 2) % 12;   // grano que cambia cada 2 fotogramas, como el de película
  return (
    <>
      <AbsoluteFill style={{ background: `linear-gradient(180deg, ${g.shadow} 0%, rgba(0,0,0,0) 45%, ${g.shadow} 100%)`, mixBlendMode: "multiply", opacity: strength }} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 38%, ${g.light} 0%, rgba(0,0,0,0) 60%)`, mixBlendMode: "soft-light", opacity: strength }} />
      {g.dust && strength > 0.5 && !stableGrain ? <Dust frame={frame} /> : null}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, mixBlendMode: "overlay", opacity: g.grain * strength }}>
        <filter id={`fg${seed}`}><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={seed + 3} /><feColorMatrix type="saturate" values="0" /></filter>
        <rect width={1080} height={1920} filter={`url(#fg${seed})`} />
      </svg>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) ${Math.round(100 - g.vig * 62)}%, rgba(0,0,0,${(g.vig * strength).toFixed(2)}) 100%)` }} />
      {/* parpadeo de luz muy corto, muy de vez en cuando (tensión), nunca en el primer segundo */}
      {!stableGrain && g.flicker > 0.04 && frame > fps && Math.sin(frame * 0.37) > 0.985 ? <AbsoluteFill style={{ background: "rgba(0,0,0,.35)" }} /> : null}
    </>
  );
};
