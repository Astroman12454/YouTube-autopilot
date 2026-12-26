/* ============================================================================================
 * Transiciones del humor entre escenas (Luis, 19-12-2026: «meter transiciones chulas, que no sea un corte y ya está, que sigan el
 * dinamismo»). Las elige cutaway/engine/transitions.py (`visual.transition` + `tr_dir`, `tr_tint`).
 * 25-12-2026 (Luis: «que parezca una serie de dibujos animados»): rehechas enteras. Eran efectos de editor de vídeo (desenfoques, fundidos blancos, rayas de
 * neón y una franja negra, roja y amarilla que parecía una bandera); ahora son DIBUJO: color plano, línea de tinta y formas que cuentan algo —el estrellón del
 * golpe, el reloj que barre la pantalla, la nube de humo, el salpicón de salsa, el papel de la serie con sus gorras o sus huellas, los anillos de mareo—.
 *   · Las que TAPAN la pantalla en el corte (`COVER`) no necesitan las dos escenas a la vez: se ve una, luego el dibujo entero y luego la otra.
 *   · Las que DESCUBREN (estrella, reloj) y los barridos animan las dos.
 * Todo sale del número de fotograma. El centro es la cara del protagonista (HeroSpot.tsx). Los subtítulos y la cuenta atrás van por encima: se leen siempre.
 * ========================================================================================== */
import React, { useRef } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { SPOT0, Spot, useSpot } from "./HeroSpot";
import { EASE, clamp } from "./util";
import { has } from "./upgrades";

/** Duración en fotogramas (igual en transitions.py: FRAMES). */
export const HTR: Record<string, number> = { whippan: 10, punch: 10, spin: 14, swipe: 14, glitch: 10, iris: 16, smash: 8, blink: 14, whipv: 10, star: 14, poof: 14, splat: 14 };
/** …y cuántos van antes del corte (igual en transitions.py: PRE). */
export const PRE: Record<string, number> = { whippan: 5, punch: 4, spin: 7, swipe: 6, glitch: 5, iris: 8, smash: 0, blink: 7, whipv: 5, star: 7, poof: 5, splat: 5 };
/** Con la pantalla tapada en el corte: la escena nueva no hace falta antes ni la vieja después (la mitad de trabajo de render en la transición). */
export const COVER = new Set(["punch", "swipe", "glitch", "iris", "smash", "blink", "poof", "splat"]);
export const trPre = (k: string) => PRE[k] ?? 0;
export const trPost = (k: string) => (HTR[k] ?? 0) - trPre(k);
/** Fotogramas en los que hay que tener dibujada la nueva antes del corte (quieta, esperando) y la vieja después. */
export const trAhead = (k: string) => (COVER.has(k) ? 0 : trPre(k));
export const trBehind = (k: string) => (COVER.has(k) ? 0 : trPost(k));

const W = 1080, H = 1920, PI = Math.PI;
const INK = "#1d1d22", CREAM = "#FFF6E0", YEL = "#FFC93C", ORA = "#FF8A2B", RED = "#E0352F", BLU = "#2B57A8", NAVY = "#27407F", TEAL = "#17A69A", PINK = "#FF5FA2", PUR = "#7B4FD6", LIME = "#9BDB3F";
type P = [number, number];
const rnd = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const n1 = (v: number) => v.toFixed(1);
const path = (p: P[]) => "M" + p.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L") + "Z";
const ink = (w: number) => ({ stroke: INK, strokeWidth: w, strokeLinejoin: "round" as const, strokeLinecap: "round" as const });
/** Curva suave por unos puntos (cerrada o abierta). */
function curve(p: P[], closed = true): string {
  const n = p.length, at = (i: number) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]); let d = `M${n1(p[0][0])} ${n1(p[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) { const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2);
    d += `C${n1(b[0] + (c[0] - a[0]) / 6)} ${n1(b[1] + (c[1] - a[1]) / 6)} ${n1(c[0] - (e[0] - b[0]) / 6)} ${n1(c[1] - (e[1] - b[1]) / 6)} ${n1(c[0])} ${n1(c[1])}`; }
  return closed ? d + "Z" : d;
}
/** Estrellón de golpe: picos desiguales, como el de un tebeo. */
function burst(r: number, seed: number, n = 17, valley = 0.74): P[] {
  return Array.from({ length: 2 * n }, (_, i) => { const a = -PI / 2 + ((i + (rnd(seed + i * 1.7) - 0.5) * 0.55) * PI) / n, k = i % 2 ? valley * (0.94 + 0.1 * rnd(seed + i)) : 0.9 + 0.26 * rnd(seed + i * 2.3); return [Math.cos(a) * r * k, Math.sin(a) * r * k] as P; });
}
/** Estrella de 5 puntas (radio exterior r). */
const star = (r: number, rot = 0, inner = 0.5): P[] => Array.from({ length: 10 }, (_, i) => { const a = -PI / 2 + rot + (i * PI) / 5, k = i % 2 ? r * inner : r; return [Math.cos(a) * k, Math.sin(a) * k] as P; });
const twinkle = (r: number, rot = 0): P[] => Array.from({ length: 8 }, (_, i) => { const a = rot + (i * PI) / 4, k = i % 2 ? r * 0.34 : r; return [Math.cos(a) * k, Math.sin(a) * k] as P; });
/** Cuñas hacia el centro (las líneas de fuerza de un dibujo): puntas a r0, base fuera de la pantalla. */
const wedges = (n: number, r0: number, seed: number, w = 0.036): string[] => Array.from({ length: n }, (_, i) => { const a = ((i + (rnd(seed + i) - 0.5) * 0.7) / n) * 2 * PI, q = w * (0.45 + 1.1 * rnd(seed + i * 3.1)), r = r0 * (0.88 + 0.42 * rnd(seed + i * 5.7));
  return path([[Math.cos(a) * r, Math.sin(a) * r], [Math.cos(a - q) * 2700, Math.sin(a - q) * 2700], [Math.cos(a + q) * 2700, Math.sin(a + q) * 2700]]); });
const ALL = "M-3000-3000H3000V3000H-3000Z";
/** Lo de fuera de un hueco (para pintar el dibujo dejando ver la escena por el hueco). */
const Outside: React.FC<{ id: string; hole: string; children: React.ReactNode }> = ({ id, hole, children }) => <><clipPath id={id}><path clipRule="evenodd" d={ALL + hole} /></clipPath><g clipPath={`url(#${id})`}>{children}</g></>;

// ---------------------------------------------------------------- colores y motivos de cada canal
const rocco = (who?: string) => who === "rocco";
const PAIRS: [string, string][][] = [[[YEL, ORA], [RED, YEL], [BLU, YEL]], [[ORA, YEL], [TEAL, YEL], [YEL, ORA]]];
const pairOf = (who: string | undefined, n: number) => PAIRS[rocco(who) ? 1 : 0][n % 3];
/** Gorra de visera, de lado. */
const Cap: React.FC = () => <g><path d="M-62 26C-66-34-30-62 8-60C46-58 68-28 66 22Z" fill={RED} {...ink(9)} /><path d="M58 4C98 6 122 20 126 32C104 36 84 34 62 28Z" fill={RED} {...ink(9)} /><path d="M-6 20C-8-22 6-38 26-40C46-34 56-12 56 20Z" fill={CREAM} {...ink(6)} /><circle cx={4} cy={-60} r={8} fill={RED} {...ink(6)} /></g>;
/** Huella de mapache: la almohadilla y los cinco dedos largos. */
const Paw: React.FC = () => <g fill={INK}><path d="M-40 34C-50 0-24-20 0-18C24-20 50 0 40 34C30 58-30 58-40 34Z" />{[-2, -1, 0, 1, 2].map((i) => <ellipse key={i} cx={i * 27} cy={-52 + Math.abs(i) * 15} rx={12} ry={25} transform={`rotate(${i * 17} ${i * 27} ${-52 + Math.abs(i) * 15})`} />)}</g>;
/** Papel de la serie: gorras y estrellas, o huellas y estrellitas, en filas alternas. */
const Paper: React.FC<{ who?: string }> = ({ who }) => <>{Array.from({ length: 80 }, (_, i) => { const row = Math.floor(i / 8), col = i % 8, x = col * 262 + (row % 2 ? 131 : 0) - 330, y = row * 214 + 24, big = (row + col) % 2 === 0;
  return <g key={i} transform={`translate(${x} ${y}) rotate(${((i * 37) % 30) - 15})`}>{big ? rocco(who) ? <Paw /> : <Cap /> : <path d={path(star(rocco(who) ? 34 : 50, 0, 0.46))} fill={rocco(who) ? YEL : CREAM} {...ink(7)} />}</g>; })}</>;

// ---------------------------------------------------------------- las escenas
const SPEED = (f: number, N: number) => (EASE.inOut(clamp((f + 0.5) / N)) - EASE.inOut(clamp((f - 0.5) / N))) * N / 3;   // 0…1: lo rápido que va un barrido en este fotograma
type Look = { style: React.CSSProperties; smear?: P };
/** Cómo se ve cada escena durante la transición. side: «in» (la que entra) u «out» (la que sale); f: fotograma de la transición; c: la cara. */
export function trStyle(kind: string, side: "in" | "out", f: number, d: number, c: Spot = SPOT0): Look {
  const N = HTR[kind], pr = PRE[kind], e = EASE.inOut(clamp(f / N)), at = `${n1(c.x)}px ${n1(c.y)}px`, out = side === "out";
  const q = clamp((f - pr) / Math.max(1, N - pr)), rest = Math.pow(1 - q, 3);   // la que entra se asienta: de 1 a 0
  const zoom = (k: number, extra = ""): Look => ({ style: { transform: `${extra} scale(${k.toFixed(4)})`, transformOrigin: at } });
  switch (kind) {
    // barridos: las dos escenas pegadas, estiradas y corridas SOLO en la dirección del barrido (el brochazo de un fondo de dibujos, no un desenfoque de lente)
    case "whippan": { const v = SPEED(f, N), s = 1 + 0.36 * v;
      return { style: { transform: `translateX(${n1((out ? -d * e : d * (1 - e)) * W)}px) scaleX(${s.toFixed(3)})`, transformOrigin: `${(d > 0) === out ? 0 : 100}% 50%` }, smear: [88 * v, 0] }; }
    case "whipv": { const v = SPEED(f, N), s = 1 + 0.3 * v;
      return { style: { transform: `translateY(${n1((out ? -d * e : d * (1 - e)) * H)}px) scaleY(${s.toFixed(3)})`, transformOrigin: `50% ${(d > 0) === out ? 0 : 100}%` }, smear: [0, 120 * v] }; }
    case "punch": { const k = clamp((f + 1) / pr); return out ? zoom(1 + 0.2 * k * k) : zoom(1 + 0.2 * rest); }
    case "smash": { const k = (f % 2 ? 1 : -1) * 30 * (1 - q); return out ? { style: {} } : zoom(1.05 + 0.11 * rest - 0.05 * q, `translate(${n1(k)}px, ${n1(-k * 0.6)}px)`); }
    case "swipe": return out ? { style: { transform: `translateX(${n1(d * 90 * Math.pow(f / pr, 2))}px) scale(1.1)`, transformOrigin: "50% 50%" } } : { style: { transform: `translateX(${n1(-d * 70 * rest)}px) scale(${(1 + 0.12 * rest).toFixed(4)})`, transformOrigin: "50% 50%" } };
    case "glitch": { const k = out ? f / pr : rest, s = Math.sin(f * 1.7); return zoom(1 + 0.12 * k, `rotate(${(4 * k * s).toFixed(2)}deg)`); }   // se balancea, mareado
    case "poof": { const k = out ? Math.pow(f / pr, 2) : rest, j = out ? (f % 2 ? 1 : -1) * 9 * (f / pr) : 0; return zoom(1 + 0.07 * k + (out ? 0.02 : 0), `translateX(${n1(j)}px)`); }
    case "splat": { const j = out && f < 2 ? (f % 2 ? 1 : -1) * 16 : 0; return zoom(out ? 1.03 : 1, `translate(${n1(j)}px, ${n1(-j)}px)`); }
    case "iris": return out ? zoom(1 + 0.1 * EASE.out(clamp(f / 5))) : zoom(1 + 0.1 * (1 - EASE.inOut(clamp((f - 11) / 5))));   // mientras el círculo está sobre la cara, algo más cerca
    case "blink": { const b = out ? 0 : 9 * (1 - q); return { style: { ...(b > 0.3 ? { filter: `blur(${n1(b)}px)` } : {}), transform: `scale(${(1 + 0.05 * (out ? 0 : 1 - q)).toFixed(4)})` } }; }
    case "star": { if (out) return { style: {} }; const p = star(starR(f), starTurn(f)); return { style: { clipPath: `polygon(${p.map(([x, y]) => `${n1(c.x + x)}px ${n1(c.y + y)}px`).join(", ")})` } }; }
    case "spin": { if (out) return { style: {} }; const th = clockAt(f), M = Math.max(2, Math.ceil(th / 0.26)), p: P[] = [[CK[0], CK[1]]]; for (let i = 0; i <= M; i++) { const a = -PI / 2 + (d * th * i) / M; p.push([CK[0] + Math.cos(a) * 2400, CK[1] + Math.sin(a) * 2400]); }
      return { style: { clipPath: `polygon(${p.map(([x, y]) => `${n1(x)}px ${n1(y)}px`).join(", ")})` } }; }
  }
  return { style: {} };
}
const STAR = [0, 130, 230, 262, 300, 410, 610, 890, 1240, 1640, 2080, 2540, 3000, 3400];   // se asoma con su cara dentro, espera un instante y se abre
const starR = (f: number) => STAR[Math.max(0, Math.min(STAR.length - 1, Math.round(f)))], starTurn = (f: number) => -0.5 + 0.055 * f;
const CK: P = [540, 890];   // el despertador, entre el titular y los subtítulos
/** Ángulo que lleva barrido la manecilla: arranca y frena. */
const clockAt = (f: number) => 2 * PI * EASE.inOut(clamp((f + 0.4) / (HTR.spin - 1)));

/** La escena con su transición de entrada (y la de salida hacia la siguiente). Siempre el mismo marco: cambiar de elemento obligaba a montar el sitio entero otra vez. */
export const TrWrap: React.FC<{ inKind?: string; inDir?: number; inOffset?: number; outKind?: string; outDir?: number; frames: number; outAt?: number; id?: string; children: React.ReactNode }> =
  ({ inKind, inDir = 1, inOffset = 0, outKind, outDir = 1, frames, outAt, id = "", children }) => {
    const f0 = useCurrentFrame(), f = f0 + inOffset, ref = useRef<HTMLDivElement>(null), c = useSpot([id], ref);   // inOffset: fotogramas de la transición que ya pasaron antes de esta secuencia
    const inN = inKind ? HTR[inKind] : 0, outN = outKind ? HTR[outKind] : 0, o0 = outAt ?? frames - trPre(outKind ?? "");
    const look = inN && f < inN ? trStyle(inKind!, "in", f, inDir, c) : outN && f0 >= o0 ? trStyle(outKind!, "out", f0 - o0, outDir, c) : null;
    const [sx, sy] = look?.smear ?? [0, 0], fid = `tr-smear-${id.replace(/[^\w]/g, "_")}`, on = sx + sy > 1.5;
    return <>
      {on ? <svg width={0} height={0} style={{ position: "absolute" }}><filter id={fid} x="-40%" y="-25%" width="180%" height="150%" colorInterpolationFilters="sRGB"><feGaussianBlur stdDeviation={`${n1(sx)} ${n1(sy)}`} /></filter></svg> : null}
      <AbsoluteFill ref={ref} style={{ ...look?.style, ...(on ? { filter: `url(#${fid})` } : {}) }}>{children}</AbsoluteFill>
    </>;
  };

// ---------------------------------------------------------------- el dibujo por encima de las dos escenas
type Fx = { f: number; n: number; d: number; who?: string; c: Spot; tint?: string };
const Bits: React.FC<{ f: number; n: number; col: string[] }> = ({ f, n, col }) => <>{Array.from({ length: 11 }, (_, i) => { const a = ((i + rnd(n + i) * 0.6) / 11) * 2 * PI, r = 170 + (150 + 90 * rnd(n + i * 3)) * f, s = 26 + 30 * rnd(n + i * 7);
  return <path key={i} transform={`translate(${n1(Math.cos(a) * r)} ${n1(Math.sin(a) * r)}) rotate(${(f * 34 + i * 50) % 360})`} d={i % 3 === 0 ? path(star(s * 1.2)) : i % 3 === 1 ? path([[-s, s * 0.7], [s, s * 0.6], [0, -s]]) : path(twinkle(s * 1.3))} fill={col[i % col.length]} {...ink(8)} />; })}</>;

/** GOLPE: el estrellón crece desde la cara, tapa la pantalla y se abre por dentro con la escena nueva. */
const PunchFx: React.FC<Fx> = ({ f, n, who }) => {
  const pr = PRE.punch, [A, B] = pairOf(who, n), sd = n * 31 + (f >> 1) * 7;
  if (f < pr) { const R = 150 + 3000 * Math.pow((f + 1) / pr, 1.75);
    return <><path d={path(burst(R, sd))} fill={A} {...ink(22)} /><path d={path(burst(R * 0.64, sd + 3))} fill={B} {...ink(15)} /><path d={path(burst(R * 0.33, sd + 5))} fill={CREAM} {...ink(10)} />{f > 0 ? <Bits f={f} n={n} col={[CREAM, B, YEL]} /> : null}</>; }
  const q = (f - pr + 0.7) / (HTR.punch - pr), hole = 2600 * Math.pow(q, 1.6), h = path(burst(hole, sd));
  return <><Outside id="tr-punch" hole={h}><path d={ALL} fill={A} /><path d={path(burst(hole + 330 + 620 * (1 - q), sd + 3))} fill={B} {...ink(15)} /><path d={path(burst(hole + 120 + 260 * (1 - q), sd + 5))} fill={CREAM} {...ink(10)} /></Outside><path d={h} fill="none" {...ink(22)} /><Bits f={f} n={n} col={[CREAM, B, YEL]} /></>;
};
/** IMPACTO: dos fotogramas dibujados (tinta y color) y las líneas de fuerza que se retiran. */
const SmashFx: React.FC<Fx> = ({ f, n, who }) => {
  const [A] = pairOf(who, n), sd = n * 17 + f;
  if (f === 0) return <><path d={ALL} fill={INK} />{wedges(30, 470, sd, 0.05).map((d, i) => <path key={i} d={d} fill={i % 3 ? CREAM : A} />)}<path d={path(burst(520, sd))} fill={A} {...ink(20)} /><path d={path(burst(300, sd + 2))} fill={CREAM} {...ink(12)} /></>;
  const hole = f === 1 ? path(burst(470, sd)) : f === 2 ? path(burst(980, sd)) : f === 3 ? path(burst(1750, sd)) : "";
  return <>
    {hole ? <><Outside id="tr-smash" hole={hole}><path d={ALL} fill={A} />{wedges(26, f === 1 ? 720 : 1150, sd, 0.045).map((d, i) => <path key={i} d={d} fill={INK} />)}</Outside><path d={hole} fill="none" {...ink(34)} /><path d={hole} fill="none" stroke={CREAM} strokeWidth={13} strokeLinejoin="round" /></>
      : wedges(30, 560 + 150 * (f - 4), n * 17 + (f >> 1), 0.062 * (1 - (f - 4) / 8)).map((d, i) => <path key={i} d={d} fill={i % 3 ? INK : CREAM} />)}
  </>;
};
/** PAPEL DE LA SERIE: una franja de papel pintado con los motivos del canal pasa por delante. */
const SwipeFx: React.FC<Fx> = ({ f, n, d, who }) => {
  const SL = 380, S = W + SL + 420, out = (v: number) => 1 - (1 - v) * (1 - v), lead = -190 + S * out(clamp((f + 0.75) / 5.2)), trail = f < 6 ? -1400 : -190 + (S + 40) * Math.pow((f - 5) / 8, 2);
  const edge = (x: number, y: number) => x + SL * (0.5 - y / H), M = 11, dy = (H + 240) / M;
  const shape = (l: number, r: number) => { let s = `M${n1(edge(l, -120))} -120L${n1(edge(r, -120))} -120`; for (let i = 0; i < M; i++) { const y = -120 + (i + 1) * dy; s += `A${n1(dy * 0.54)} ${n1(dy * 0.54)} 0 0 1 ${n1(edge(r, y))} ${n1(y)}`; } s += `L${n1(edge(l, H + 120))} ${H + 120}`; for (let i = M - 1; i >= 0; i--) { const y = -120 + i * dy; s += `A${n1(dy * 0.54)} ${n1(dy * 0.54)} 0 0 1 ${n1(edge(l, y))} ${n1(y)}`; } return s + "Z"; };
  const cols = rocco(who) ? [INK, "#A9ADB8", INK, "#A9ADB8", ORA] : n % 2 ? [NAVY, CREAM, RED, CREAM, NAVY] : [RED, CREAM, NAVY], G = rocco(who) ? 62 : 74, inner = shape(trail + G * (cols.length - 1), lead - G * (cols.length - 1));
  return <g transform={d > 0 ? undefined : `translate(${W} 0) scale(-1 1)`}>
    {cols.map((c, i) => <path key={i} d={shape(trail + G * i, lead - G * i)} fill={c} {...ink(i ? 10 : 18)} />)}
    <clipPath id="tr-paper"><path d={inner} /></clipPath><g clipPath="url(#tr-paper)"><g transform={`translate(${n1(lead + 190 - S + (f < 6 ? 0 : trail + 190))} 0)`}><Paper who={who} /></g></g>
  </g>;
};
/** ANILLOS DE MAREO (fiesta, borrachera, algo se tuerce). */
const TripFx: React.FC<Fx> = ({ f, n }) => {
  const C = [PINK, YEL, TEAL, PUR, ORA, LIME, PINK], T = 240, R0 = 345 * (f + 1), wob = (r: number, k: number): P[] => Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * 2 * PI, q = r * (1 + 0.06 * Math.sin(5 * a + k * 1.3 + f * 0.8 + n) + 0.03 * Math.sin(9 * a - f * 0.7 + k)); return [Math.cos(a) * q, Math.sin(a) * q] as P; });
  const hole = R0 - T * C.length, h = hole > 20 ? curve(wob(hole, 9)) : "";
  return <Outside id="tr-trip" hole={h}>{C.map((c, i) => { const r = R0 - T * i; return r > 10 ? <path key={i} d={curve(wob(r, i))} fill={C[(i + n) % C.length]} {...ink(14)} /> : null; })}{h ? <path d={h} fill="none" {...ink(30)} /> : null}</Outside>;
};
/** CÍRCULO: se cierra sobre la cara, espera un instante y se abre sobre la nueva. */
const IrisFx: React.FC<Fx> = ({ f, who, c }) => {
  const k = clamp((1.3 * c.r + 36) / 100, 1.9, 4.9) * 100, R = f < 8 ? [2500, 1800, 1200, 740, k * 1.13, k, k * 0.98, k * 0.36][f] : [0, k * 0.8, k * 1.08, k * 1.0, k * 1.02 + 260, 1150, 1750, 2500][f - 8];
  const [A, B] = rocco(who) ? [TEAL, ORA] : [YEL, RED], ring = (r: number) => `M${n1(-r)} 0A${n1(r)} ${n1(r)} 0 1 0 ${n1(r)} 0A${n1(r)} ${n1(r)} 0 1 0 ${n1(-r)} 0Z`;
  return <Outside id="tr-iris" hole={R > 1 ? ring(R) : ""}><path d={ALL} fill={A} /><path d={ring(R + 132)} fill={B} {...ink(12)} /><path d={ring(R + 58)} fill={CREAM} {...ink(12)} />{R > 1 ? <path d={ring(R)} fill="none" {...ink(36)} /> : null}</Outside>;
};
/** PÁRPADOS (despertarse, desmayarse, quedarse dormido). */
const BlinkFx: React.FC<Fx> = ({ f }) => {
  const k = clamp(1 - Math.abs(f - PRE.blink) / 7), hh = (H / 2 + 70) * Math.pow(k, 0.62);
  const lid = (top: boolean) => { const s = top ? 1 : -1, y = top ? hh : H - hh, o = top ? -200 : H + 200, line = (dy: number) => `M-60 ${n1(y - s * (110 * k + dy))}Q${W / 2} ${n1(y + s * (110 * k - dy))} ${W + 60} ${n1(y - s * (110 * k + dy))}`;
    return <><path d={`${line(0)}V${o}H-60Z`} fill="#17141c" /><path d={line(34)} fill="none" stroke="#3a3245" strokeWidth={12} strokeLinecap="round" /></>; };
  return <>{lid(true)}{lid(false)}</>;
};
/** NUBE DE HUMO (magia, desaparecer, convertirse en otra cosa): se hincha, tapa y se deshace en bolas. Las de fuera se pintan antes: cada bola enseña su sombra sobre las de detrás. */
const PUFFS = [[16, 1370, 430], [12, 900, 372], [8, 455, 318], [1, 0, 385]].flatMap(([m, D, r], j) => Array.from({ length: m }, (_, i) => ({ a: ((i + 0.37 * j) / m) * 2 * PI, D: D * (0.93 + 0.14 * rnd(i + j * 9)), r: r * (0.86 + 0.28 * rnd(i * 3 + j)) })));
const PoofFx: React.FC<Fx> = ({ f, n }) => {
  const pr = PRE.poof, at = PUFFS.map((p, i) => { const t0 = (p.D / 1400) * 1.8, g = clamp((f + 1 - t0) / 2), over = 1 + 0.13 * Math.sin(PI * clamp((f + 1 - t0) / 3.4)), s0 = pr - 0.7 + (p.D / 1400) * 2.6, u = clamp((f - s0) / 5), a = p.a + n;
    const r = p.r * (f < pr ? EASE.out(g) * over : Math.pow(1 - u, 0.75)), D = p.D * (f < pr ? 0.5 + 0.5 * EASE.out(g) : 1 + 0.42 * u); return { x: Math.cos(a) * D + (rnd(i + n) - 0.5) * 60, y: Math.sin(a) * D * 1.05 - 130 * u * u, r }; }).filter((p) => p.r > 6);
  return <>{at.map((p, i) => <circle key={`k${i}`} cx={n1(p.x)} cy={n1(p.y)} r={n1(p.r + 11)} fill={INK} />)}
    {at.map((p, i) => <React.Fragment key={i}><circle cx={n1(p.x)} cy={n1(p.y)} r={n1(p.r)} fill="#CFC3E0" /><circle cx={n1(p.x - p.r * 0.05)} cy={n1(p.y - p.r * 0.07)} r={n1(p.r * 0.91)} fill="#EFE8F6" /><circle cx={n1(p.x - p.r * 0.14)} cy={n1(p.y - p.r * 0.17)} r={n1(p.r * 0.75)} fill="#FFFCF5" /></React.Fragment>)}
    {f >= pr ? Array.from({ length: 7 }, (_, i) => { const a = i * 0.9 + n, r = 330 + 95 * (f - pr); return <path key={`t${i}`} transform={`translate(${n1(Math.cos(a) * r)} ${n1(Math.sin(a) * r)})`} d={path(twinkle(62 * clamp((13.5 - f) / 5), f * 0.12))} fill={YEL} {...ink(9)} />; }) : null}</>;
};
/** CHORREO (salsa, queso, barro, pintura, baba): cae una cortina de líquido con sus goterones redondos, tapa y se va por abajo. En coordenadas de pantalla. Nunca rojo
 *  sangre: el color lo pone la frase (`tr_tint`) y, sin él, mostaza o baba verde. */
const shade = (hex: string, k: number) => "#" + [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16); return Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)).toString(16).padStart(2, "0"); }).join("");
const SplatFx: React.FC<Fx> = ({ f, n, tint }) => {
  const col = tint ?? (n % 2 ? LIME : YEL), hi = shade(col, 0.6), lo = shade(col, -0.2), y = [-60, 430, 1010, 1640, 2500][f] ?? 3400, grow = [0.35, 0.8, 1, 1, 1][f] ?? 1;
  const F: { x: number; a: number; L: number }[] = []; let x = -70 - 60 * rnd(n), s = ""; for (let i = 0; x < W + 60; i++) { const a = 96 + 84 * rnd(n * 7 + i * 3), b = 44 + 34 * rnd(n + i * 5), L = (90 + 470 * Math.pow(rnd(n * 3 + i * 11), 1.4)) * grow; F.push({ x, a, L });
    s += `L${n1(x)} ${n1(y + L)}A${n1(a / 2)} ${n1(a / 2)} 0 0 0 ${n1(x + a)} ${n1(y + L)}L${n1(x + a)} ${n1(y + b / 2)}A${n1(b / 2)} ${n1(b / 2)} 0 0 1 ${n1(x + a + b)} ${n1(y + b / 2)}`; x += a + b; }
  const T = f < PRE.splat ? -400 : -260 + 2500 * Math.pow((f - PRE.splat + 0.9) / 9, 1.5), wave: P[] = Array.from({ length: 9 }, (_, i) => [-90 + i * 158, T + (i % 2 ? -1 : 1) * (34 + 40 * rnd(n + i * 2)) * (T > -200 ? 1 : 0)]), top = curve(wave, false);
  return <><clipPath id="tr-drip"><path d={`${top}L${W + 200} ${H + 1800}L-200 ${H + 1800}Z`} /></clipPath>
    <g clipPath="url(#tr-drip)"><path d={`M${n1(F[0].x)} -900${s}L${n1(x)} -900Z`} fill={col} {...ink(20)} />
      {F.map((q, i) => <g key={i}><path d={`M${n1(q.x + q.a * 0.79)} ${n1(y - 330)}V${n1(y + q.L + q.a * 0.08)}`} fill="none" stroke={lo} strokeWidth={n1(q.a * 0.2)} strokeLinecap="round" /><path d={`M${n1(q.x + q.a * 0.27)} ${n1(y + q.L * 0.35 - 60)}V${n1(y + q.L - q.a * 0.05)}`} fill="none" stroke={hi} strokeWidth={n1(q.a * 0.14)} strokeLinecap="round" /></g>)}
      {f >= PRE.splat - 1 ? Array.from({ length: 6 }, (_, i) => { const hx = 70 + i * 188 + 50 * rnd(n + i * 3), hy = Math.max(T, -200) + 300 + 640 * rnd(n + i * 9), hl = 110 + 190 * rnd(n * 2 + i); return <path key={`h${i}`} d={`M${n1(hx)} ${n1(hy)}v${n1(hl)}M${n1(hx)} ${n1(hy + hl + 74)}v1`} fill="none" stroke={hi} strokeWidth={34} strokeLinecap="round" />; }) : null}</g>
    {f >= PRE.splat ? <><path d={top} fill="none" {...ink(20)} /><path d={curve(wave.map(([a, b]) => [a, b + 44] as P), false)} fill="none" stroke={hi} strokeWidth={16} strokeLinecap="round" strokeDasharray="210 120" /></> : null}
    {f >= PRE.splat ? Array.from({ length: 6 }, (_, i) => { const gx = 90 + ((i * 397 + n * 53) % 900), gy = T - 160 - 560 * rnd(n + i * 7), r = (24 + 26 * rnd(n * 2 + i)) * clamp((13.6 - f) / 5); return gy > -40 && r > 5 ? <g key={i}><path d={`M${n1(gx)} ${n1(gy - r * 2.2)}C${n1(gx + r * 0.5)} ${n1(gy - r)} ${n1(gx + r)} ${n1(gy - r * 0.4)} ${n1(gx + r)} ${n1(gy + r * 0.2)}A${n1(r)} ${n1(r)} 0 1 1 ${n1(gx - r)} ${n1(gy + r * 0.2)}C${n1(gx - r)} ${n1(gy - r * 0.4)} ${n1(gx - r * 0.5)} ${n1(gy - r)} ${n1(gx)} ${n1(gy - r * 2.2)}Z`} fill={col} {...ink(10)} /><circle cx={n1(gx - r * 0.35)} cy={n1(gy + r * 0.1)} r={n1(r * 0.2)} fill={hi} /></g> : null; }) : null}</>;
};
/** ESTRELLA: el marco gordo de la que descubre la escena nueva, con chispas. */
const StarFx: React.FC<Fx> = ({ f, n, who }) => { const R = starR(f), t = starTurn(f), [A, B] = rocco(who) ? [ORA, YEL] : [YEL, RED]; if (R < 20) return null; const g = 74 + R * 0.05;
  return <><Outside id="tr-star" hole={path(star(R, t))}><path d={path(star(R + g * 2.1, t))} fill={B} {...ink(18)} /><path d={path(star(R + g * 1.25, t))} fill={A} {...ink(13)} /></Outside><path d={path(star(R, t))} fill="none" {...ink(18)} />
    {f > 2 ? Array.from({ length: 10 }, (_, i) => { const a = t - PI / 2 + ((i + 0.5) * PI) / 5, r = 300 + R * (0.72 + 0.3 * rnd(n + i)); return <path key={i} transform={`translate(${n1(Math.cos(a) * r)} ${n1(Math.sin(a) * r)})`} d={path(i % 2 ? star(40 + 18 * rnd(i), f * 0.2) : twinkle(58, f * 0.1))} fill={i % 2 ? A : CREAM} {...ink(9)} />; }) : null}</>; };
/** DESPERTADOR (saltos de tiempo): la manecilla barre la pantalla y detrás ya es otro momento. Con dir −1 va hacia atrás. */
const ClockFx: React.FC<Fx> = ({ f, d, who }) => {
  const th = clockAt(f), a = (d * th * 180) / PI, s = f < 3 ? [0.55, 1.16, 1.03][f] : f > 11 ? [0.8, 0.32][f - 12] ?? 0 : 1, body = rocco(who) ? ORA : RED, ring = (f % 2 ? 1 : -1) * 2.4;
  const ray = (deg: number, w: number) => <path transform={`rotate(${n1(deg)})`} d={`M${-w} 0L0-2500L${w} 0Z`} fill={INK} />;
  return <g>{th < 6.2 ? <>{ray(0, 13)}{ray(a, 17)}</> : null}<g transform={`scale(${s}) rotate(${ring})`}>
    {[-1, 1].map((q) => <g key={q}><path d={`M${q * 150} 220L${q * 212} 312`} {...ink(44)} /><path d={`M${q * 150} 220L${q * 212} 312`} stroke={body} strokeWidth={22} strokeLinecap="round" /><g transform={`translate(${q * 172} ${-222}) rotate(${q * 38})`}><path d="M-88 30A88 88 0 0 1 88 30Z" fill={YEL} {...ink(15)} /><path d="M-46-4A58 58 0 0 1 -8-34" fill="none" stroke={CREAM} strokeWidth={13} strokeLinecap="round" /></g></g>)}
    <path d="M0-262V-318M-34-322H34" {...ink(26)} fill="none" /><circle r={262} fill={body} {...ink(18)} /><circle r={208} fill={CREAM} {...ink(13)} />
    {Array.from({ length: 12 }, (_, i) => <path key={i} transform={`rotate(${i * 30})`} d={i % 3 ? "M0-184V-168" : "M0-184V-150"} {...ink(i % 3 ? 11 : 19)} />)}
    <path transform={`rotate(${n1(a / 12 + 40)})`} d="M0 26V-104" {...ink(27)} /><path transform={`rotate(${n1(a)})`} d="M0 40V-152" {...ink(17)} /><circle r={21} fill={body} {...ink(11)} />
  </g></g>;
};
/** BARRIDOS: rayas de velocidad afiladas, en la dirección del movimiento. */
const WhipFx: React.FC<Fx & { v?: boolean }> = ({ f, n, d, v }) => { const tidy = has("clean_frame") /* la imagen ya va corrida: solo unas rayas claras; con las negras y amarillas parecía rota */, N = HTR.whippan, sp = SPEED(f, N), L = v ? H : W, T = v ? W : H, m = Math.round((tidy ? 12 : 20) * Math.min(1, sp * 1.5));
  return <>{Array.from({ length: m }, (_, i) => { const y = ((i * 0.618 + rnd(n)) % 1) * T, len = (0.5 + 0.9 * rnd(n + i * 3)) * L, h = 7 + 17 * rnd(n + i * 5), x0 = L * 1.2 - ((rnd(n + i * 7) * 2.6 * L + f * 0.52 * L) % (2.6 * L)) + 0.2 * L, x = d > 0 ? x0 : L - x0 - len;
    const p: P[] = [[x, y], [x + len * (d > 0 ? 0.24 : 0.76), y - h], [x + len, y], [x + len * (d > 0 ? 0.24 : 0.76), y + h]]; return <path key={i} d={path(v ? p.map(([a, b]) => [b, a] as P) : p)} fill={(tidy ? [CREAM, "#ffffff", CREAM, "#ffffff"] : [CREAM, INK, CREAM, YEL])[i % 4]} />; })}</>; };

const FX: Record<string, React.FC<Fx>> = { punch: PunchFx, smash: SmashFx, glitch: TripFx, iris: IrisFx, poof: PoofFx, star: StarFx, spin: ClockFx };   // dibujadas alrededor de un centro
/** Capa de dibujo encima de las dos escenas (no tapa subtítulos ni cuenta atrás, que van después). from / to: escena que sale y que entra; n: número de escena (varía colores y formas). */
export const TrFx: React.FC<{ kind: string; dir?: number; n?: number; from?: string; to?: string; who?: string; tint?: string; at?: number }> = ({ kind, dir = 1, n = 0, from = "", to = "", who, tint, at = 0 }) => {
  const f = useCurrentFrame() + at, ref = useRef<SVGSVGElement>(null), was = f < trPre(kind);
  const c = useSpot(kind === "star" ? (was ? [`${to}~`, to] : [to]) : was ? [from] : [to], ref), fx: Fx = { f, n, d: dir, who, c, tint }, Round = FX[kind], C: P = kind === "spin" ? CK : [c.x, c.y];
  if (!HTR[kind] || f >= HTR[kind]) return null;
  return <svg ref={ref} width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
    {Round ? <g transform={`translate(${n1(C[0])} ${n1(C[1])})`}><Round {...fx} /></g> : kind === "swipe" ? <SwipeFx {...fx} /> : kind === "splat" ? <SplatFx {...fx} /> : kind === "blink" ? <BlinkFx {...fx} /> : <WhipFx {...fx} v={kind === "whipv"} />}
  </svg>;
};
