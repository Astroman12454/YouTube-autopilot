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
import { Actor, LOOKS, Look, Pose as APose, solve } from "./Actor";
import { useStick } from "./Stickman";
import { cycleFromTravel, gaitEnvelope } from "./HumanMotion";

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
/** Figura de las acciones AV3. Con `look` se dibuja como Actor (rostro, vestuario de época); sin él, silueta antigua. */
export const RigFigure: React.FC<{ pose: Pose; x: number; y: number; s: number; face?: 1 | -1; rim?: string; rimDir?: [number, number];
  extra?: (h: [number, number][]) => React.ReactNode; look?: Look | null; t?: number; seed?: number }> =
  ({ pose, x, y, s, face = 1, rim = "#a9c8d8", rimDir = [4, -3], extra, look, t = 0, seed = 0 }) => {
    const stick = useStick();
    if (stick && !look) look = {...(LOOKS.worker_smock ?? Object.values(LOOKS)[0]),
      silhouette: true, hat: "none", badge: false};
    if (look) {
      const ap: APose = { lean: pose.lean, head: pose.head, legs: [pose.leg[0], pose.leg[1]], arms: [{ ang: pose.arm[0] }, { ang: pose.arm[1] }] };
      const hands = solve(ap).arms.map((a) => a.hd as [number, number]);
      const sc = s * 0.92;
      return (
        <g>
          <Actor pose={ap} look={{ ...look, rim }} expr="focused" gaze={[1, 0.2]} t={t} seed={seed} x={x} y={y} s={sc} face={face} />
          {extra ? <g transform={`translate(${x} ${y}) scale(${sc * face} ${sc})`}>{extra(hands)}</g> : null}
        </g>
      );
    }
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

const lookAt = (a: Action, i: number): Look | null => {
  const x = a as Action & { looks?: Look[]; look?: Look | string };
  const l = x.looks?.[i % Math.max(1, x.looks.length)] ?? (typeof x.look === "object" ? x.look : null);
  return l ?? null;
};

/* ------------------------------------------------------------------ clips */
export const clips = {
  stride: (ph: number): Pose => {
    const s = Math.sin(ph * TAU), c = Math.cos(ph * TAU);
    return {lean: 4+2*Math.abs(s),head:-2,
      leg:[[26*s,-13-24*Math.max(0,c)],[-26*s,-13-24*Math.max(0,-c)]],
      arm:[[-18*s,14],[18*s,14]]};
  },
  reach: (p: number): Pose => ({lean:8+7*p,head:4,
    leg:[[6,-9],[-7,-8]],
    arm:[[88+23*p,-15],[68+30*p,-12]]}),
  hold: (t: number): Pose => ({lean:4+Math.sin(t*1.2)*2,head:0,
    leg:[[4,-5],[-4,-5]],arm:[[55,35],[58,32]]}),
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
  // Premium 2D: una figura articulada descuelga un cuadro; el objeto se mueve con la acción,
  // no es un zoom aplicado a una imagen. Todo se dibuja como vectores SVG 2D.
  painting_lift: (a, t) => {
    const elapsed = clamp01((t - a.at) / (a.dur ?? 2.8));
    // 0-.2: reach and establish grip; .2-.82: weighted lift and rotation;
    // .82-1: allow the body and canvas to settle without sliding.
    const travel = Easing.inOut(Easing.cubic)(clamp01((elapsed - .20) / .62));
    const settle = Easing.out(Easing.cubic)(clamp01((elapsed - .82) / .18));
    const x = (a.x ?? 0.58) * W, y = (a.y ?? 0.6) * H;
    const holderX = x - 235, ground = y + 390;
    const shiftX = -55 * travel;
    const shiftY = 165 * travel - 8 * Math.sin(settle * Math.PI);
    const tilt = -14 * travel + 2 * Math.sin(settle * Math.PI);
    return <g>
      <g opacity={travel}>
        <rect x={x - 106} y={y - 154} width={212} height={308} fill="#27241f" stroke="#9a8145" strokeWidth={14}/>
        <rect x={x - 86} y={y - 135} width={172} height={270} fill="#46382f" stroke="#d1a55b" strokeWidth={5}/>
      </g>
      <RigFigure pose={elapsed < 0.82 ? clips.reach(clamp01(elapsed / .82)) : clips.hold(t)}
        x={holderX - 9 * travel} y={ground} s={0.8} rim="#dbb87c"/>
      {/* Child coordinates are already in world space: translate by a DELTA,
          not by x/y a second time (which previously sent the canvas offscreen). */}
      <g transform={`translate(${shiftX} ${shiftY}) rotate(${tilt} ${x} ${y})`}>
        <rect x={x - 103} y={y - 151} width={206} height={302} fill="#b79455" stroke="#4e3427" strokeWidth={12}/>
        <rect x={x - 78} y={y - 126} width={156} height={252} fill="#51605a" stroke="#d7c39a" strokeWidth={5}/>
        <path d={`M ${x-58} ${y+80} Q ${x} ${y-2} ${x+58} ${y+80} L ${x+64} ${y+108} L ${x-64} ${y+108} Z`} fill="#322c2a"/>
        <ellipse cx={x} cy={y-22} rx={36} ry={52} fill="#ad8971"/>
        <path d={`M ${x-38} ${y-29} Q ${x-30} ${y-90} ${x+26} ${y-80} Q ${x+50} ${y-45} ${x+25} ${y-12}`} fill="#382f26"/>
      </g>
    </g>;
  },
  // Premium 2D: una figura introduce el cuadro en un baúl, con interpolación sincronizada.
  painting_hide: (a, t) => {
    const elapsed = clamp01((t - a.at) / (a.dur ?? 2.7));
    // Reach the trunk first; rotate and lower with a separate settling phase.
    const carry = Easing.inOut(Easing.cubic)(clamp01((elapsed - .12) / .68));
    const settle = Easing.out(Easing.cubic)(clamp01((elapsed - .8) / .2));
    const x = (a.x ?? 0.56) * W, y = (a.y ?? 0.79) * H;
    const itemX = x - 135 + 145 * carry;
    const itemY = y - 245 + 176 * carry + 8 * Math.sin(settle * Math.PI);
    return <g>
      <ellipse cx={x} cy={y+14} rx={245} ry={29} fill="rgba(0,0,0,.3)"/>
      <RigFigure pose={elapsed < .8 ? clips.reach(clamp01(elapsed / .8)) : clips.idle(t)}
        x={x-240+8*carry} y={y} s={0.68} rim="#e4bc85"/>
      <g transform={`translate(${itemX} ${itemY}) rotate(${-12+58*carry})`}
        opacity={elapsed > .86 ? Math.max(0,(1-elapsed)/.14) : 1}>
        <rect x={-54} y={-82} width={108} height={164} fill="#ab8b57" stroke="#3a2820" strokeWidth={10}/>
        <rect x={-39} y={-66} width={78} height={132} fill="#50665d" stroke="#e9cd9a" strokeWidth={4}/>
      </g>
      <path d={`M ${x-125} ${y-88} Q ${x} ${y-245} ${x+125} ${y-88}`} fill="none" stroke="#6a422c" strokeWidth={24}/>
      <rect x={x-146} y={y-113} width={292} height={121} rx={8} fill="#67412a" stroke="#251a18" strokeWidth={11}/>
      <path d={`M ${x-140} ${y-96} L ${x+140} ${y-96}`} stroke="#c39a55" strokeWidth={8}/>
    </g>;
  },
  // Paso normal, no carrera agachada: personaje 2D con ciclo de marcha articulado.
  figure_walk: (a, t) => {
    const p = clamp01((t - a.at) / (a.dur ?? 4));
    const x0 = (a.x ?? 0.17) * W;
    const x = ((a.x ?? 0.17) + ((a.x2 ?? 0.82) - (a.x ?? 0.17))*Easing.inOut(Easing.sin)(p))*W;
    const y = Math.min(0.97, Math.max(0.6, a.y ?? 0.79)) * H;   // pies en el suelo (ver stage_guard.py)
    // This rig moves with sine easing, not constant velocity. Derive gait
    // phase from true ground displacement so feet slow as the actor arrives.
    const stride = 4 * 128 * Math.sin((26 * Math.PI) / 180) * (a.scale ?? 0.8);
    const ph = cycleFromTravel(x, x0, Math.max(80, stride));
    const raw = clips.stride(ph), rest = clips.idle(t);
    const weight = gaitEnvelope(t, a.at, a.at + (a.dur ?? 4));
    const mix = (u:number,v:number) => u + (v-u)*weight;
    const pose: Pose = {
      lean:mix(rest.lean,raw.lean), head:mix(rest.head ?? 0,raw.head ?? 0),
      leg: rest.leg.map((v,i): [number,number] => [mix(v[0],raw.leg[i][0]),mix(v[1],raw.leg[i][1])]),
      arm: rest.arm.map((v,i): [number,number] => [mix(v[0],raw.arm[i][0]),mix(v[1],raw.arm[i][1])]),
    };
    return <RigFigure look={lookAt(a, 0)} t={t} seed={4} pose={pose} x={x} y={y} s={a.scale ?? 0.8} face={(a.x2 ?? 0.82)>=(a.x ?? 0.17)?1:-1} rim="#d1b68f"/>;
  },
  // varias siluetas cruzan agachadas (tejado, patio, calle): pisadas sincronizadas con el sonido
  figures_cross: (a, t) => {
    const n = Math.max(1, Math.min(4, a.count ?? 3));
    const P = period(a, 0.62);
    const prog = clamp01((t - a.at) / (a.dur ?? 4));
    const span = ((a.x2 ?? 0.8) - (a.x ?? 0.15)) * W;
    const gap = (a.gap ?? 0.2) * W;
    const y = Math.min(0.97, Math.max(0.6, a.y ?? 0.735)) * H;   // pies en el suelo (ver stage_guard.py)
    return (
      <g>{Array.from({ length: n }).map((_, i) => {
        const x = (a.x ?? 0.15) * W + span * prog - i * gap;
        const ph = t >= a.at ? (t - a.at) / P + i * 0.37 : i * 0.37;
        const s = (a.scale ?? 0.95) * (1 - i * 0.04);
        return <RigFigure key={i} look={lookAt(a, i)} t={t} seed={i * 5 + 1} pose={clips.crouch_walk(ph)} x={x} y={y + i * 6} s={s} face={(a.x2 ?? 0.8) >= (a.x ?? 0.15) ? 1 : -1} rim={a.rim ?? "#a9c8d8"} />;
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
            <RigFigure key={i} look={lookAt(a, i)} t={t} seed={i * 5 + 2} pose={pose} x={ox} y={-14} s={0.62} rim={a.rim ?? "#a9c8d8"}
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
        <RigFigure look={lookAt(a, 0)} t={t} seed={3} pose={clips.pry(tug, t)} x={fx} y={base} s={a.fig_scale ?? 1.0} face={-1} rim={a.rim ?? "#d6dde6"} rimDir={[-4, -3]} />
      </g>
    );
  },
};

export const RIG_TYPES = Object.keys(RIG_WORLD);
