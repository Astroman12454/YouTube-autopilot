/* ============================================================================================
 * Transiciones del humor entre escenas (Luis, 19-12-2026: «meter transiciones chulas, que no sea un corte y ya está, que sigan el
 * dinamismo»). Las elige cutaway/engine/transitions.py (`visual.transition` + `tr_dir`). Se animan LAS DOS escenas a la vez:
 * la que sale (sus últimos fotogramas se alargan `HTR[tipo]`) y la que entra, más una capa de efecto encima (líneas de velocidad,
 * franjas, destello, cortes de imagen). Los titulares y subtítulos van por encima: se leen durante la transición.
 * ========================================================================================== */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { EASE, clamp } from "./util";

export const HTR: Record<string, number> = { whippan: 9, punch: 10, spin: 11, swipe: 12, glitch: 9, iris: 16, smash: 8 };
const W = 1080, H = 1920, Y0 = "58%";   // el protagonista está a ~58 % del alto
const IRIS_BG = "#FFC93C";
const SWIPE = ["#111111", "#FF3B30", "#FFC93C"];

const swipeX = (p: number) => (-0.4 + EASE.inOut(p) * 1.9) * W;   // borde de la franja (con la diagonal)
const SLANT = 520;

/** Estilo de la escena durante la transición. side: "in" (la que entra, p de 0 a 1) o "out" (la que sale). */
export function trStyle(kind: string, side: "in" | "out", p: number, d: number, frame: number): React.CSSProperties {
  const e = EASE.inOut(clamp(p)), eo = EASE.out(clamp(p));
  const px = (v: number) => `${v.toFixed(1)}px`;
  switch (kind) {
    case "whippan":
      return side === "out" ? { transform: `translateX(${px(-d * e * 1150)})`, filter: `blur(${px(e * 30)})` }
        : { transform: `translateX(${px(d * (1 - e) * 1150)})`, filter: `blur(${px((1 - e) * 30)})` };
    case "punch":
      return side === "out" ? { transform: `scale(${(1 + e * e * 1.7).toFixed(3)})`, filter: `blur(${px(e * 22)})` }
        : { transform: `scale(${(1.5 - 0.5 * eo).toFixed(3)})`, filter: `blur(${px((1 - eo) * 16)})`, opacity: clamp(p * 4) };
    case "spin":
      return side === "out" ? { transform: `rotate(${(d * e * 110).toFixed(1)}deg) scale(${(1 + e * 0.8).toFixed(3)})`, filter: `blur(${px(e * 20)})` }
        : { transform: `rotate(${(-d * (1 - eo) * 110).toFixed(1)}deg) scale(${(1.8 - 0.8 * eo).toFixed(3)})`, filter: `blur(${px((1 - eo) * 20)})`, opacity: clamp(p * 4) };
    case "swipe": {
      if (side === "out") return { transform: `translateX(${px(d * e * 140)})` };
      const x = swipeX(p);
      const poly = d > 0 ? `polygon(0 0, ${px(x + SLANT)} 0, ${px(x)} 100%, 0 100%)` : `polygon(${px(W - x - SLANT)} 0, 100% 0, 100% 100%, ${px(W - x)} 100%)`;
      return { clipPath: poly, transform: `translateX(${px(-d * (1 - e) * 140)})` };
    }
    case "glitch": {
      const j = (((frame * 37) % 9) - 4) * 14 * (1 - p);
      const hue = (frame * 53) % 360;
      if (side === "out") return p < 0.5 ? { transform: `translateX(${px(j)})`, filter: `hue-rotate(${hue}deg) saturate(1.8)` } : { opacity: 0 };
      const show = p > 0.3 && !(p > 0.5 && p < 0.6);
      return { opacity: show ? 1 : 0, transform: `translateX(${px(-j)})`, filter: p < 0.85 ? `hue-rotate(${-hue}deg) saturate(1.6) contrast(1.15)` : undefined };
    }
    case "iris":
      if (side === "out") return p < 0.5 ? { clipPath: `circle(${(125 * (1 - 2 * p)).toFixed(1)}% at 50% ${Y0})` } : { opacity: 0 };
      return p < 0.5 ? {} : { clipPath: `circle(${(125 * (2 * p - 1) * (2 * p - 1)).toFixed(1)}% at 50% ${Y0})` };
    case "smash": {
      if (side === "out") return { opacity: 0 };
      const k = (frame % 2 ? 1 : -1) * 26 * (1 - p);
      return { transform: `translate(${px(k)}, ${px(-k * 0.6)}) scale(${(1.14 - 0.14 * eo).toFixed(3)})` };
    }
  }
  return {};
}

/** La escena con su transición de entrada (y la de salida hacia la siguiente). */
export const TrWrap: React.FC<{ inKind?: string; inDir?: number; outKind?: string; outDir?: number; frames: number; children: React.ReactNode }> =
  ({ inKind, inDir = 1, outKind, outDir = 1, frames, children }) => {
    const f = useCurrentFrame();
    const inN = inKind ? HTR[inKind] : 0, outN = outKind ? HTR[outKind] : 0;
    if (inN && f < inN) {
      const p = f / inN, st = trStyle(inKind!, "in", p, inDir, f);
      if (inKind === "iris") {   // primera mitad: el color tapa todo menos el círculo que se cierra; segunda: la nueva se abre sobre el color
        const r = 125 * (1 - 2 * p);
        return <AbsoluteFill>
          <AbsoluteFill style={{ opacity: p < 0.5 ? 0 : 1 }}>
            <AbsoluteFill style={{ background: IRIS_BG }} />
            <AbsoluteFill style={st}>{children}</AbsoluteFill>
          </AbsoluteFill>
          {p < 0.5 ? <AbsoluteFill style={{ background: IRIS_BG, WebkitMaskImage: `radial-gradient(circle at 50% ${Y0}, transparent ${(r * 11.0).toFixed(0)}px, #000 ${(r * 11.0 + 3).toFixed(0)}px)`,
            maskImage: `radial-gradient(circle at 50% ${Y0}, transparent ${(r * 11.0).toFixed(0)}px, #000 ${(r * 11.0 + 3).toFixed(0)}px)` }} /> : null}
        </AbsoluteFill>;
      }
      return <AbsoluteFill style={st}>{children}</AbsoluteFill>;
    }
    if (outN && f >= frames) return <AbsoluteFill style={trStyle(outKind!, "out", (f - frames) / outN, outDir, f)}>{children}</AbsoluteFill>;
    return <>{children}</>;
  };

/** Capa de efecto encima de las dos escenas (no tapa titulares ni subtítulos, que van después). */
export const TrFx: React.FC<{ kind: string; dir?: number }> = ({ kind, dir = 1 }) => {
  const f = useCurrentFrame(), N = HTR[kind] ?? 8, p = clamp(f / N), bell = Math.sin(Math.PI * p);
  if (kind === "whippan") {   // líneas de velocidad
    return <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: 0.85 * bell, pointerEvents: "none" }}>
      {Array.from({ length: 26 }, (_, i) => { const y = ((i * 211 + 97) % 1880) + 20, len = 260 + ((i * 131) % 420), x = ((i * 389 + f * dir * 260) % (W + len)) - len;
        return <rect key={i} x={dir > 0 ? x : W - x - len} y={y} width={len} height={4 + (i % 3) * 3} rx={3} fill={i % 4 ? "#ffffff" : "#FFC93C"} opacity={0.35 + (i % 3) * 0.2} />; })}
    </svg>;
  }
  if (kind === "swipe") {   // franjas de colores en diagonal justo en el borde que descubre la escena nueva
    const x = swipeX(p);
    return <svg width={W} height={H} style={{ position: "absolute", inset: 0, pointerEvents: "none", transform: dir > 0 ? undefined : "scaleX(-1)" }}>
      {SWIPE.map((c, i) => { const w = 90, a = x + i * w - 6; return <polygon key={i} points={`${a + SLANT},0 ${a + SLANT + w},0 ${a + w},${H} ${a},${H}`} fill={c} />; })}
    </svg>;
  }
  if (kind === "glitch") {   // franjas de color desplazadas y líneas de barrido
    return <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "screen" }}>
      {Array.from({ length: 9 }, (_, i) => { const y = ((i * 263 + f * 157) % 1860), h = 18 + ((i * 47 + f * 13) % 90);
        return <div key={i} style={{ position: "absolute", left: 0, right: 0, top: y, height: h, background: i % 2 ? "rgba(255,0,160,.55)" : "rgba(0,240,255,.5)", transform: `translateX(${(((i + f) % 5) - 2) * 40}px)` }} />; })}
      <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg, rgba(0,0,0,.18) 0 3px, transparent 3px 7px)", opacity: 1 - p }} />
    </AbsoluteFill>;
  }
  if (kind === "smash" || kind === "punch") {   // destello blanco y estrella de impacto
    const fl = kind === "smash" ? clamp(1 - f / 3) : clamp(1 - Math.abs(p - 0.35) / 0.2) * 0.85;
    return <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% ${Y0}, rgba(255,255,255,${fl.toFixed(2)}) 0%, rgba(255,255,255,${(fl * 0.85).toFixed(2)}) 45%, rgba(255,255,255,${(fl * 0.4).toFixed(2)}) 100%)` }} />
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: kind === "smash" ? clamp(1 - p * 1.4) : bell * 0.7 }}>
        {Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2, r0 = 260 + 160 * p, r1 = r0 + 260 + (i % 3) * 120, cx = W / 2, cy = H * 0.58;
          return <line key={i} x1={cx + Math.cos(a) * r0} y1={cy + Math.sin(a) * r0} x2={cx + Math.cos(a) * r1} y2={cy + Math.sin(a) * r1} stroke={i % 2 ? "#fff" : "#FFC93C"} strokeWidth={10} strokeLinecap="round" />; })}
      </svg>
    </AbsoluteFill>;
  }
  if (kind === "spin") {   // remolino suave de líneas
    return <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: 0.6 * bell, pointerEvents: "none" }}>
      {Array.from({ length: 14 }, (_, i) => { const a0 = (i / 14) * Math.PI * 2 + p * dir * 3, r = 420 + (i % 4) * 140, cx = W / 2, cy = H * 0.58;
        const a1 = a0 + 0.7 * dir; return <path key={i} d={`M ${cx + Math.cos(a0) * r} ${cy + Math.sin(a0) * r} A ${r} ${r} 0 0 ${dir > 0 ? 1 : 0} ${cx + Math.cos(a1) * r} ${cy + Math.sin(a1) * r}`}
          stroke="#fff" strokeWidth={7} fill="none" strokeLinecap="round" opacity={0.5 + (i % 2) * 0.3} />; })}
    </svg>;
  }
  return null;
};
