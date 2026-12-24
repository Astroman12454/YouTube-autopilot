/* ============================================================================================
 * Transiciones del humor entre escenas (Luis, 19-12-2026: «meter transiciones chulas, que no sea un corte y ya está, que sigan el
 * dinamismo»). Las elige cutaway/engine/transitions.py (`visual.transition` + `tr_dir`). Se animan LAS DOS escenas a la vez:
 * la que sale (sus últimos fotogramas se alargan `HTR[tipo]`) y la que entra, más una capa de efecto encima (líneas de velocidad,
 * franjas, destello, cortes de imagen). Los titulares y subtítulos van por encima: se leen durante la transición.
 * ========================================================================================== */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { EASE, clamp } from "./util";

export const HTR: Record<string, number> = { whippan: 10, punch: 10, spin: 12, swipe: 12, glitch: 9, iris: 16, smash: 8, blink: 14, whipv: 10, star: 14 };
/** Centradas en el corte (19-12-2026): la mitad antes del cambio de escena y la mitad después, para que el movimiento «empuje» el corte. */
export const trPre = (k: string) => (k === "smash" ? 0 : Math.floor((HTR[k] ?? 0) / 2));   // el impacto cae justo en el corte
export const trPost = (k: string) => (HTR[k] ?? 0) - trPre(k);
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
    // barridos (24-12-2026): iban separadas 70–80 px y, con el borde desenfocado, entre las dos escenas se veía una franja negra. Ahora van
    // pegadas y un 8 % más grandes en la dirección del barrido: se solapan. La que sale va debajo de la que entra
    case "whippan":
      return side === "out" ? { transform: `translateX(${px(-d * e * W)}) scaleX(${(1 + 0.08 * e).toFixed(3)})`, filter: `blur(${px(e * 26)})` }
        : { transform: `translateX(${px(d * (1 - e) * W)}) scaleX(${(1.08 - 0.08 * e).toFixed(3)})`, filter: `blur(${px((1 - e) * 26)})` };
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
      const j = (((frame * 37) % 9) - 4) * 11 * (1 - p), big = `scale(${(1 + 0.085 * (1 - p)).toFixed(3)})`;   // algo más grande mientras salta: no asoma el borde negro
      const hue = (frame * 53) % 360;
      if (side === "out") return p < 0.5 ? { transform: `translateX(${px(j)}) ${big}`, filter: `hue-rotate(${hue}deg) saturate(1.8)` } : { opacity: 0 };
      const neg = p > 0.5 && p < 0.6;   // el «tirón» de la mitad, en negativo: antes se apagaban las dos escenas y quedaba un fotograma negro (24-12-2026)
      return { opacity: p > 0.3 ? 1 : 0, transform: `translateX(${px(-j)}) ${big}`, filter: neg ? "invert(1) hue-rotate(180deg) saturate(1.5)" : p < 0.85 ? `hue-rotate(${-hue}deg) saturate(1.6) contrast(1.15)` : undefined };
    }
    case "iris":
      if (side === "out") return p < 0.5 ? { clipPath: `circle(${(125 * (1 - 2 * p)).toFixed(1)}% at 50% ${Y0})` } : { opacity: 0 };
      return p < 0.5 ? {} : { clipPath: `circle(${(125 * (2 * p - 1) * (2 * p - 1)).toFixed(1)}% at 50% ${Y0})` };
    case "whipv":
      return side === "out" ? { transform: `translateY(${px(-d * e * H)}) scaleY(${(1 + 0.06 * e).toFixed(3)})`, filter: `blur(${px(e * 26)})` }
        : { transform: `translateY(${px(d * (1 - e) * H)}) scaleY(${(1.06 - 0.06 * e).toFixed(3)})`, filter: `blur(${px((1 - e) * 26)})` };
    case "blink":   // se cierran los párpados (capa TrFx) y se abren en la nueva, que entra algo desenfocada
      if (side === "out") return p < 0.5 ? { filter: `blur(${px(p * 10)})` } : { opacity: 0 };
      return p < 0.5 ? { opacity: 0 } : { filter: `blur(${px((1 - p) * 16)})`, transform: `scale(${(1.06 - 0.06 * p).toFixed(3)})` };
    case "star": {
      if (side === "out") return { transform: `scale(${(1 + e * 0.15).toFixed(3)})` };
      return { clipPath: starPoly(Math.pow(eo, 1.4) * 1700, frame * 0.04) };
    }
    case "smash": {
      if (side === "out") return { opacity: 0 };
      const k = (frame % 2 ? 1 : -1) * 26 * (1 - p);
      return { transform: `translate(${px(k)}, ${px(-k * 0.6)}) scale(${(1.14 - 0.14 * eo).toFixed(3)})` };
    }
  }
  return {};
}

/** Estrella de 5 puntas centrada en el protagonista (radio exterior r px). */
export function starPoly(r: number, rot = 0): string {
  const cx = W / 2, cy = H * 0.58, pts: string[] = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + rot + (i * Math.PI) / 5, rr = i % 2 ? r * 0.48 : r; pts.push(`${(cx + Math.cos(a) * rr).toFixed(1)}px ${(cy + Math.sin(a) * rr).toFixed(1)}px`); }
  return `polygon(${pts.join(", ")})`;
}

/** La escena con su transición de entrada (y la de salida hacia la siguiente). */
export const TrWrap: React.FC<{ inKind?: string; inDir?: number; inOffset?: number; outKind?: string; outDir?: number; frames: number; children: React.ReactNode }> =
  ({ inKind, inDir = 1, inOffset = 0, outKind, outDir = 1, frames, children }) => {
    const f0 = useCurrentFrame(), f = f0 + inOffset;   // inOffset: fotogramas de la transición que ya pasaron antes de esta secuencia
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
    const o0 = frames - trPre(outKind ?? "");
    if (outN && f0 >= o0) return <AbsoluteFill style={trStyle(outKind!, "out", (f0 - o0) / outN, outDir, f0)}>{children}</AbsoluteFill>;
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
  if (kind === "whipv") {   // líneas de velocidad verticales
    return <svg width={W} height={H} style={{ position: "absolute", inset: 0, opacity: 0.85 * bell, pointerEvents: "none" }}>
      {Array.from({ length: 22 }, (_, i) => { const x = ((i * 197 + 61) % 1040) + 20, len = 380 + ((i * 131) % 520), y = ((i * 389 + f * dir * 420) % (H + len)) - len;
        return <rect key={i} x={x} y={dir > 0 ? y : H - y - len} width={4 + (i % 3) * 3} height={len} rx={3} fill={i % 4 ? "#ffffff" : "#FFC93C"} opacity={0.35 + (i % 3) * 0.2} />; })}
    </svg>;
  }
  if (kind === "blink") {   // párpados que se cierran y se abren (despertarse, desmayarse, quedarse dormido)
    const c = clamp(1 - Math.abs(p - 0.5) / 0.5), hh = (H / 2 + 60) * Math.pow(c, 0.6);
    const lid = (top: boolean) => { const y = top ? hh : H - hh, k = top ? 1 : -1;
      return <path d={top ? `M 0 0 H ${W} V ${y - 90 * c} Q ${W / 2} ${y + 90 * c * k} 0 ${y - 90 * c} Z` : `M 0 ${H} H ${W} V ${y + 90 * c} Q ${W / 2} ${y - 90 * c} 0 ${y + 90 * c} Z`} fill="#0b0b10" />; };
    return <svg width={W} height={H} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>{lid(true)}{lid(false)}</svg>;
  }
  if (kind === "star") {   // contorno de la estrella que crece con chispas
    const r = Math.pow(EASE.out(p), 1.4) * 1700;
    const pts = starPoly(r, f * 0.04).replace("polygon(", "").replace(")", "").split(", ").map((q) => q.replace(/px/g, "")).join(" ");
    return <svg width={W} height={H} style={{ position: "absolute", inset: 0, pointerEvents: "none", opacity: clamp((1 - p) * 3) }}>
      <polygon points={pts} fill="none" stroke="#FFC93C" strokeWidth={26} strokeLinejoin="round" />
      <polygon points={pts} fill="none" stroke="#111" strokeWidth={8} strokeLinejoin="round" />
    </svg>;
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
