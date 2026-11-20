/**
 * AV3 · Figuras articuladas (silueta con esqueleto) y acciones con personajes.
 *
 * Esqueleto 2D con cinemática directa: pelvis → torso → cuello → cabeza; hombro → brazo → antebrazo;
 * cadera → muslo → espinilla. Cada "clip" (andar agachado, remar de rodillas, forzar algo con los brazos
 * en alto, respirar) da los ángulos de las articulaciones en función de la fase del ciclo. Los pies se apoyan
 * solos en el suelo (la pelvis se coloca para que el pie más bajo toque el suelo): no "flotan".
 * Silueta negra con un filo de luz del lado de la fuente (rim light) para separarla del fondo.
 *
 * Sin rostro ni rasgos: válido para personas reales representadas como siluetas anónimas.
 * Todo determinista (función del tiempo). Los instantes de pisada, palada y tirón se calculan con la misma
 * fórmula en Python (video_engine/av3.py) para sincronizar el sonido.
 */
import React from "react";
import { Easing } from "remotion";
import type { Action } from "./Living";

const W = 1080;
const H = 1920;
const INK = "#07080a";
const TAU = Math.PI * 2;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const rad = (d: number) => (d * Math.PI) / 180;

type Pose = {
  lean: number;                 // torso (grados desde la vertical; + = hacia delante)
  head?: number;
  arm: [number, number][];      // [hombro, codo relativo] por brazo (grados desde "colgando"; + = hacia delante)
  leg: [number, number][];      // [cadera, rodilla relativa] por pierna (rodilla negativa = se dobla hacia atrás)
  drop?: number;                // hundir la pelvis (px, agacharse)
};
const SEG = { thigh: 128, shin: 136, torso: 200, neck: 34, head: 46, upper: 118, fore: 112 };
const pt = (x: number, y: number, len: number, a: number): [number, number] => [x + len * Math.sin(rad(a)), y + len * Math.cos(rad(a))];

/** Dibuja la figura con los pies en y=0 (coordenadas locales, hacia +x mira la figura). */
function body(p: Pose, extra?: (hands: [number, number][]) => React.ReactNode) {
  // piernas desde la pelvis (0,0) para medir el apoyo
  const legs = p.leg.map(([h, k]) => { const kn = pt(0, 0, SEG.thigh, h); return [kn, pt(kn[0], kn[1], SEG.shin, h + k)] as const; });
  const lowest = Math.max(...legs.map(([kn, ft]) => Math.max(kn[1], ft[1])));
  const py = -lowest;            // pelvis a la altura justa para que el pie más bajo toque el suelo
  const neck = pt(0, py, SEG.torso, 180 - p.lean);
  const head = pt(neck[0], neck[1], SEG.neck + SEG.head * 0.8, 180 - p.lean - (p.head ?? 0));
  const sh: [number, number] = [neck[0] - 4, neck[1] + 16];
  const arms = p.arm.map(([s, e]) => { const el = pt(sh[0], sh[1], SEG.upper, s); return [el, pt(el[0], el[1], SEG.fore, s + e)] as const; });
  const L = (a: [number, number], b: readonly [number, number] | [number, number], w: number, k: string) =>
    <line key={k} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} strokeWidth={w} strokeLinecap="round" />;
  const parts = (
    <g>
      {legs.map(([kn, ft], i) => <g key={`l${i}`}>{L([0, py], kn, 50, "t")}{L(kn as [number, number], ft, 40, "s")}
        <line x1={ft[0]} y1={ft[1]} x2={ft[0] + 34} y2={ft[1]} strokeWidth={22} strokeLinecap="round" /></g>)}
      {L([0, py + 10], neck, 118, "torso")}
      {L(neck, head, 34, "neck")}
      <circle cx={head[0]} cy={head[1]} r={SEG.head} />
      {arms.map(([el, hd], i) => <g key={`a${i}`}>{L(sh, el, 36, "u")}{L(el as [number, number], hd, 30, "f")}<circle cx={hd[0]} cy={hd[1]} r={17} /></g>)}
    </g>
  );
  return { parts, hands: arms.map(([, hd]) => hd as [number, number]), extra: extra ? extra(arms.map(([, hd]) => hd as [number, number])) : null };
}

/** Silueta con filo de luz: copia desplazada en color de luz debajo de la silueta negra. */
export const RigFigure: React.FC<{ pose: Pose; x: number; y: number; s: number; face?: 1 | -1; rim?: string; rimDir?: [number, number]; extra?: (h: [number, number][]) => React.ReactNode }> =
  ({ pose, x, y, s, face = 1, rim = "#a9c8d8", rimDir = [4, -3], extra }) => {
    const b = body(pose, extra);
    return (
      <g transform={`translate(${x} ${y}) scale(${s * face} ${s})`}>
        <ellipse cx={0} cy={4} rx={95} ry={13} fill="rgba(0,0,0,.45)" />
        <g transform={`translate(${rimDir[0] * face} ${rimDir[1]})`} stroke={rim} fill={rim} opacity={0.55}>{b.parts}</g>
        <g stroke={INK} fill={INK}>{b.parts}</g>
        {b.extra}
      </g>
    );
  };

/* ------------------------------------------------------------------ clips */
export const clips = {
  crouch_walk: (ph: number): Pose => {
    const s = Math.sin(ph * TAU), c = Math.cos(ph * TAU);
    return { lean: 34 + 3 * Math.abs(s), head: -26,
      leg: [[42 + 30 * s, -78 - 34 * Math.max(0, c)], [42 - 30 * s, -78 - 34 * Math.max(0, -c)]],
      arm: [[28 - 26 * s, 62], [28 + 26 * s, 62]] };
  },
  paddle: (ph: number): Pose => {
    const s = Math.sin(ph * TAU);
    return { lean: 22 + 20 * s, head: -18 - 6 * s,
      leg: [[82, -150], [70, -140]],
      arm: [[22 + 26 * s, 34 - 14 * s], [16 + 26 * s, 44 - 14 * s]] };
  },
  pry: (tug: number, t: number): Pose => ({
    lean: -4 - 9 * tug, head: 26 + 4 * Math.sin(t * 1.3),
    leg: [[8 - 10 * tug, -6], [-14 - 6 * tug, -10]],
    arm: [[128 - 14 * tug, 22 + 12 * tug], [118 - 14 * tug, 32 + 12 * tug]] }),
  idle: (t: number): Pose => ({ lean: 2 + Math.sin(t * 1.4) * 1.5, leg: [[4, -2], [-6, -2]], arm: [[6, 8], [-4, 10]] }),
};

/* ------------------------------------------------- estado compartido con la atmósfera (estelas) */
export function raftState(a: Action, t: number) {
  const p = Easing.inOut(Easing.sin)(clamp01((t - a.at) / (a.dur ?? 3.5)));
  const x = ((a.x ?? 0.3) + ((a.x2 ?? 0.62) - (a.x ?? 0.3)) * p) * W;
  const y = ((a.y ?? 0.74) + ((a.y2 ?? 0.6) - (a.y ?? 0.74)) * p) * H;
  const s = 1 + ((a.scale ?? 0.45) - 1) * p;
  return { x, y: y + Math.sin(t * 2.2) * 5 * s, s, p, moving: t >= a.at };
}

const period = (a: Action, d: number) => a.period ?? d;

/* ------------------------------------------------------------------ acciones */
export const RIG_WORLD: Record<string, (a: Action, t: number) => React.ReactNode> = {
  // varias siluetas cruzan agachadas (tejado, patio, calle): pisadas sincronizadas con el sonido
  figures_cross: (a, t) => {
    const n = Math.max(1, Math.min(4, a.count ?? 3));
    const P = period(a, 0.62);
    const prog = clamp01((t - a.at) / (a.dur ?? 4));
    const span = ((a.x2 ?? 0.8) - (a.x ?? 0.15)) * W;
    const gap = (a.gap ?? 0.2) * W;
    const y = (a.y ?? 0.735) * H;
    return (
      <g>{Array.from({ length: n }).map((_, i) => {
        const x = (a.x ?? 0.15) * W + span * prog - i * gap;
        const ph = t >= a.at ? (t - a.at) / P + i * 0.37 : i * 0.37;
        const s = (a.scale ?? 0.95) * (1 - i * 0.04);
        return <RigFigure key={i} pose={clips.crouch_walk(ph)} x={x} y={y + i * 6} s={s} face={(a.x2 ?? 0.8) >= (a.x ?? 0.15) ? 1 : -1} rim={a.rim ?? "#a9c8d8"} />;
      })}</g>
    );
  },
  // balsa que se separa de la orilla con remeros de rodillas; se aleja (escala) hacia la niebla
  raft_launch: (a, t) => {
    const r = raftState(a, t);
    const n = Math.max(1, Math.min(3, a.count ?? 3));
    const P = period(a, 1.1);
    return (
      <g transform={`translate(${r.x} ${r.y}) scale(${r.s})`}>
        <ellipse cx={0} cy={26} rx={310} ry={30} fill="rgba(0,0,0,.45)" />
        <g stroke="#1d1a17" strokeWidth={6}>
          <ellipse cx={0} cy={0} rx={290} ry={52} fill="#8a6a22" />
          <ellipse cx={0} cy={-10} rx={250} ry={34} fill="#b88a2a" />
          {[-170, -60, 60, 170].map((x) => <line key={x} x1={x} y1={-40} x2={x + 10} y2={30} stroke="#6e521a" strokeWidth={5} />)}
        </g>
        {Array.from({ length: n }).map((_, i) => {
          const ox = (i - (n - 1) / 2) * 190;
          const ph = r.moving ? (t - a.at) / P + i * 0.12 : 0.75;
          const pose = clips.paddle(ph);
          const side = i % 2 ? -1 : 1;
          return (
            <RigFigure key={i} pose={pose} x={ox} y={-14} s={0.62} rim={a.rim ?? "#a9c8d8"}
              extra={(hands) => {
                const [hx, hy] = hands[0];
                const ang = 28 + 30 * Math.sin(ph * TAU);
                const tip: [number, number] = [hx + 230 * Math.sin(rad(ang)), hy + 230 * Math.cos(rad(ang))];
                const catchK = ((ph % 1) + 1) % 1;
                const splash = r.moving && catchK < 0.18 ? 1 - catchK / 0.18 : 0;
                return (
                  <g>
                    <line x1={hx - 30} y1={hy - 60} x2={tip[0]} y2={tip[1]} stroke="#3b2c18" strokeWidth={14} strokeLinecap="round" />
                    <ellipse cx={tip[0]} cy={tip[1]} rx={22} ry={44} fill="#3b2c18" transform={`rotate(${-ang} ${tip[0]} ${tip[1]})`} />
                    {splash > 0 && <ellipse cx={tip[0]} cy={tip[1] + 10} rx={70 * (1.2 - splash * 0.4)} ry={16} fill="none" stroke="#e4eef4" strokeWidth={6} opacity={0.8 * splash} />}
                    {splash > 0 && [0, 1, 2, 3, 4, 5, 6].map((k) => <circle key={k} cx={tip[0] + (k - 3) * 30 * side} cy={tip[1] - 20 - 120 * splash * (0.45 + 0.55 * Math.abs(Math.sin(k * 2.1)))}
                      r={11 + 5 * (k % 3)} fill="#e4eef4" opacity={0.95 * splash} />)}
                  </g>
                );
              }} />
          );
        })}
      </g>
    );
  },
  // alguien tira de una rejilla que no cede: tiembla, suelta polvo, sigue en su sitio (p. ej. «no estaba lista»)
  grate_stuck: (a, t) => {
    const P = period(a, 0.75);
    const k = t >= a.at ? (((t - a.at) / P) % 1 + 1) % 1 : 0.6;
    const tug = t >= a.at ? Math.exp(-k * 7) : 0;
    const gx = (a.x ?? 0.25) * W, gy = (a.y ?? 0.41) * H;
    const sc = a.scale ?? 1.44;
    const jit = tug * 7 * Math.sin(t * 90);
    const fx = gx + (a.x2 ?? 0.06) * W, base = 1390;
    return (
      <g>
        <g transform={`translate(${gx + jit} ${gy + tug * 4}) scale(${sc}) rotate(${tug * 1.6})`}>
          <rect x={-110} y={-80} width={220} height={160} fill="#55595e" stroke="#1d1a17" strokeWidth={8} />
          {Array.from({ length: 7 }).map((_, i) => <rect key={i} x={-92} y={-66 + i * 19} width={184} height={9} rx={3} fill="#2d3033" />)}
          {[[-96, -66], [96, -66], [-96, 66], [96, 66]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={7} fill="#8d9196" stroke="#1d1a17" strokeWidth={2} />)}
        </g>
        {t >= a.at && Array.from({ length: 10 }).map((_, i) => {
          const age = ((((t - a.at) / P) % 1) + 1) % 1 * P + (i % 3) * 0.05;
          const px = gx + (i - 4.5) * 24 * sc * 0.5;
          return <circle key={i} cx={px + Math.sin(i * 3.1) * 8} cy={gy + 80 * sc + age * age * 900} r={3 + (i % 3)} fill="#b7b1a3" opacity={Math.max(0, 0.75 - age * 1.1)} />;
        })}
        <RigFigure pose={clips.pry(tug, t)} x={fx} y={base} s={a.fig_scale ?? 1.0} face={-1} rim={a.rim ?? "#d6dde6"} rimDir={[-4, -3]} />
      </g>
    );
  },
};

export const RIG_TYPES = Object.keys(RIG_WORLD);
