/**
 * Acciones del Actor 2D, segunda tanda: correr, girarse a mirar algo, sentarse/levantarse, abrir una puerta,
 * mirar por una ventana y examinar un documento (con el objeto real en las manos). Más el inserto de documento
 * (`insert_printout`) y el efecto de señal (`fx_signal`) que dan movimiento desde el fotograma 0 en el gancho.
 *
 * Reglas comunes (ver ACTOR2D.md): coordenadas del plano normalizadas (x, y = suelo), el objeto manda la mano (IK),
 * nada de texto legible inventado (solo `mark`, que el guion trae de una fuente real), una persona por acción.
 */
import React from "react";
import { Easing } from "remotion";
import { Actor, Arm, Pose, sitPose, solve, standPose } from "./Actor";
import { AA, P, Prop, feetY, glanceAt, lookOf } from "./ActorActions";
import { gaitEnvelope, motionEase, signedTurnWidth } from "./HumanMotion";
import type { Action } from "./Living";

const W = 1080, H = 1920, INK = "#231c18", TAU = Math.PI * 2;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const seg = (u: number, a: number, b: number) => clamp01((u - a) / (b - a));
const io = Easing.inOut(Easing.cubic), out = Easing.out(Easing.cubic);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

type AX = AA & { mark?: string; reveal?: number; turn?: boolean; text?: string; ww?: number; wh?: number; frame?: boolean; dw?: number; dh?: number; exit?: boolean };

/* ------------------------------------------------------------------ correr */
/** Ciclo de carrera: zancada larga, rodilla muy flexionada en el vuelo, brazos a 90° y fase aérea (bob). */
export function runPose(phi: number): Pose {
  const legAt = (ph: number): [number, number] => {
    const c = Math.cos(ph * TAU), sw = Math.max(0, -Math.sin(ph * TAU));     // la pierna que avanza va doblada
    return [38 * c + 4, -(16 + 96 * Math.pow(sw, 0.9))];
  };
  const near = legAt(((phi % 1) + 1) % 1), far = legAt((((phi + 0.5) % 1) + 1) % 1);
  const sw = Math.cos(phi * TAU);
  return { lean: 16, head: -10, legs: [far, near], arms: [{ ang: [42 * sw + 8, 88] }, { ang: [-42 * sw + 8, 88] }], hipX: 4 * Math.sin(phi * TAU * 2) };
}
function actorRun(a: AX, t: number) {
  const { s, seed } = P(a);
  const per = a.period ?? 0.62;
  const x0 = (a.x ?? 0.2) * W, x2 = (a.x2 ?? 0.8) * W, dir = x2 >= x0 ? 1 : -1;
  const speed = (2 * 2 * 278 * Math.sin((38 * Math.PI) / 180) * s * 0.92) / per;   // zancada de carrera × cadencia
  const u = Math.max(0, t - a.at);
  let x = x0 + dir * speed * u;
  const arrived = dir > 0 ? x >= x2 : x <= x2;
  if (arrived) x = x2;
  const tArr = Math.abs(x2 - x0) / speed;
  // The sprint settles over the last 0.22s instead of snapping both
  // knees and hands to idle when x reaches x2. Exits remain fully running
  // until the character has disappeared beyond the frame.
  const gait = arrived ? 0 : a.exit
    ? motionEase(u / .15)
    : gaitEnvelope(u, 0, tArr, .15, .22);
  const running = runPose(u / per);
  // Keep both arm rigs angle-based while blending: switching to IK at the
  // exact landing frame would pop the hands onto the knees instantly.
  const idle = standPose(t);
  const pose: Pose = {
    lean: lerp(idle.lean, running.lean, gait),
    head: lerp(idle.head ?? 0, running.head ?? 0, gait),
    legs: idle.legs.map((leg, i) => [
      lerp(leg[0], running.legs[i][0], gait), lerp(leg[1], running.legs[i][1], gait),
    ]) as Pose["legs"],
    arms: idle.arms.map((arm, i) => {
      const sprintArm = running.arms[i];
      return "ang" in arm && "ang" in sprintArm
        ? { ang: [lerp(arm.ang[0], sprintArm.ang[0], gait),
                  lerp(arm.ang[1], sprintArm.ang[1], gait)] }
        : arm;
    }) as Pose["arms"],
    hipX: (running.hipX ?? 0) * gait,
  };
  if (arrived && !a.exit) {
    const pant = io(seg(u, tArr, tArr + .28));
    pose.lean = lerp(pose.lean, 22 - 14 * out(seg(u, tArr, tArr + 1.2)), pant);
    pose.head = lerp(pose.head ?? 0, 10, pant);
  }
  const bob = -16 * Math.abs(Math.sin((u / per) * TAU)) * gait;
  return <Actor pose={pose} look={lookOf(a)} expr={a.expr ?? "nervous"} gaze={[1, 0]} t={t} seed={seed} x={x} y={feetY(a.y) + bob * s} s={s} face={dir as 1 | -1} />;
}

/* ------------------------------------------------------------------ girarse y mirar un objeto */
/** Mira hacia otro lado; en `at` se gira (volteo rápido en 0,3 s) y fija la vista en el objeto (ox, oy). */
function actorLook(a: AX, t: number) {
  const { x, y, s, seed } = P(a);
  const ox = (a.ox ?? 0.7) * W, oy = (a.oy ?? 0.45) * H;
  const toward = (ox >= x ? 1 : -1) as 1 | -1;
  const k = seg(t, a.at, a.at + 0.32);
  const face = toward;
  // Signed width interpolates continuously from the back-facing pose to
  // the target. The old implementation flipped face discretely at k=.5
  // while retaining 25% width, producing an obvious one-frame pop.
  const squash = a.turn === false ? 1 : signedTurnWidth(t, a.at);
  const settled = t >= a.at + 0.32;
  const lean = settled ? 4 + 6 * out(seg(t, a.at + 0.4, a.at + 1.4)) : 2;
  const up = (oy - (y - 470 * s)) / Math.max(200, Math.abs(ox - x));               // + abajo, − arriba
  const pose = standPose(t, settled ? [{ ang: [8, 16] }, { ang: [14, 30] }] : undefined);   // brazos relajados, el cuerpo se inclina hacia el objeto
  pose.lean = lean;
  pose.head = settled ? Math.max(-16, Math.min(14, up * 14)) : Math.sin(t * 0.7) * 2;    // cabeza + = baja la vista; − = la levanta
  const gaze: [number, number] = settled ? [1, Math.max(-0.8, Math.min(0.8, up))] : glanceAt(t, seed);
  const reveal = a.reveal ?? a.at + 0.6;
  const expr = t >= reveal ? (a.expr ?? "surprised") : "neutral";
  const obj = a.asset_file ? (
    <g transform={`translate(${ox} ${oy}) scale(${s})`}><Prop kind="lib" file={a.asset_file} w={a.asset_w} h={a.asset_h} /></g>) : null;
  return (
    <g>
      {obj}
      <g transform={`translate(${x} 0) scale(${squash} 1) translate(${-x} 0)`}>
        <Actor pose={pose} look={lookOf(a)} expr={expr} gaze={gaze} t={t} seed={seed} x={x} y={y} s={s} face={face} />
      </g>
    </g>
  );
}

/* ------------------------------------------------------------------ sentarse / levantarse */
const lerpArm = (p: Arm, q: Arm, k: number): Arm =>
  "ang" in p && "ang" in q ? { ang: [lerp(p.ang[0], q.ang[0], k), lerp(p.ang[1], q.ang[1], k)] } : k < 0.5 ? p : q;
function lerpPose(p: Pose, q: Pose, k: number): Pose {
  return {
    lean: lerp(p.lean, q.lean, k), head: lerp(p.head ?? 0, q.head ?? 0, k), hipX: lerp(p.hipX ?? 0, q.hipX ?? 0, k),
    legs: [0, 1].map((i) => [lerp(p.legs[i][0], q.legs[i][0], k), lerp(p.legs[i][1], q.legs[i][1], k)]) as Pose["legs"],
    arms: [lerpArm(p.arms[0], q.arms[0], k), lerpArm(p.arms[1], q.arms[1], k)],
  };
}
export const Chair: React.FC<{ color?: string }> = ({ color = "#5b3b22" }) => (
  <g><rect x={-78} y={-160} width={140} height={18} fill={color} stroke={INK} strokeWidth={5} />
    <rect x={-80} y={-400} width={18} height={400} fill="#4c341f" stroke={INK} strokeWidth={4} />
    <rect x={44} y={-142} width={16} height={142} fill="#4c341f" stroke={INK} strokeWidth={4} />
    <rect x={-84} y={-400} width={26} height={150} rx={6} fill={color} stroke={INK} strokeWidth={4} /></g>
);
/** kind = "sit_down" (de pie → sentado) o "stand_up" (sentado → de pie). Inclina el torso para cargar el peso, como una persona real. */
function actorSit(a: AX, t: number) {
  const { x, y, s, face, seed } = P(a);
  const standArms: [Arm, Arm] = [{ ang: [6, 12] }, { ang: [-4, 14] }], sitArms: [Arm, Arm] = [{ ang: [22, 46] }, { ang: [26, 44] }];
  const k0 = io(seg(t, a.at, a.at + (a.dur ?? 1.3)));
  const k = a.kind === "stand_up" ? 1 - k0 : k0;                                     // 1 = sentado
  const pose = lerpPose(standPose(t, standArms), sitPose(sitArms, 8), k);
  pose.lean += 26 * Math.sin(Math.PI * k0);                                          // se echa hacia delante al cambiar de postura
  pose.legs = pose.legs.map(([th, kn]) => [th, Math.min(-3, kn)]) as Pose["legs"];
  // Fit the seated pelvis to the real chair seat, with feet grounded.
  const cs = a.chair_scale ?? s;
  const seat = a.chair_scale != null ? 120*cs : 160*s;
  if (k > 0) {
    const sitting = sitPose(sitArms,8);
    let best = sitting.legs, err = Infinity;
    for(let thigh=70;thigh<=115;thigh+=2) {
      const legs:Pose["legs"]=[[thigh,-90],[thigh-4,-86]];
      const hip = -solve({...sitting,legs}).pelvis[1]*s;
      if(Math.abs(hip-seat)<err){err=Math.abs(hip-seat);best=legs;}
    }
    pose.legs=lerpPose(standPose(t,standArms),{...sitting,legs:best},k).legs;
  }
  const done = t > a.at + (a.dur ?? 1.3);
  const expr = a.expr ?? (a.kind === "stand_up" ? "focused" : "nervous");
  return (
    <g>
      <g transform={`translate(${x} ${y}) scale(${cs * face} ${cs})`}>
        {a.chair_scale != null ? <g stroke={INK} strokeWidth={5} fill={a.chair_color ?? "#5b3b22"}><rect x={-60} y={-120} width={120} height={20}/><rect x={-60} y={-260} width={20} height={160}/><rect x={-56} y={-100} width={14} height={100}/><rect x={42} y={-100} width={14} height={100}/></g> : <Chair />}
      </g>
      <Actor pose={pose} look={lookOf(a)} expr={expr} gaze={done ? glanceAt(t, seed) : [1, 0.3]} t={t} seed={seed} x={x} y={y} s={s} face={face} />
    </g>
  );
}

/* ------------------------------------------------------------------ abrir una puerta y asomarse al umbral */
function actorDoor(a: AX, t: number) {
  const { y, s, seed } = P(a);
  // tamaño de la puerta del decorado cuando existe (anclaje medido): la animación la cubre exactamente
  const dx = (a.ox ?? 0.62) * W, dw = a.dw ? a.dw * W : 230 * s, dh = a.dh ? a.dh * H : 500 * s;
  const left = dx - dw / 2, top = y - dh;
  // Honor director positioning and keep the performer in the shot.
  const face = (a.face === -1 ? -1 : 1) as 1 | -1;
  const safeX = (x: number) => Math.max(115 * s, Math.min(W - 115 * s, x));
  const suggested = face === 1 ? left - 120 * s : left + dw + 120 * s;
  const startX = safeX(a.x == null ? suggested : a.x * W);
  const endX = safeX(face === 1 ? left - 35 * s : left + dw + 35 * s);
  const reach = io(seg(t, a.at, a.at + 0.55));
  const open = io(seg(t, a.at + 0.55, a.at + 1.55));
  const step = io(seg(t, a.at + 1.55, a.at + 2.65));
  const ax = lerp(startX, endX, step);
  const panelW = dw * Math.cos((open * 78 * Math.PI) / 180);
  // The handle is painted ON the door leaf, not floating at the closed-door
  // coordinate. The gripping hand follows its movement until the actor releases.
  const handle: [number, number] = [left + dw - panelW + 30 * s, y - Math.min(dh * .48, 250 * s)];
  const L = (p: [number, number]): [number, number] => [face * (p[0] - ax) / s, (p[1] - y) / s];
  // Hold the moving handle until the leaf is nearly fully open. Previously
  // the hand released around 1/3 of the opening, visibly opening it by magic.
  const release = io(seg(t, a.at + 1.43, a.at + 1.76));
  const gripWeight = reach * (1 - release);
  const resting: [number, number] = [ax + face * 30 * s, y - 290 * s];
  const touching: [number, number] = [
    lerp(resting[0], handle[0], gripWeight),
    lerp(resting[1], handle[1], gripWeight),
  ];
  const pose = standPose(t, [{ ang: [6, 12] }, { ik: L(touching), bend: 1 }]);
  // Fade the walking cycle on/off to prevent a sudden change of knee angle.
  const stepWeight = io(seg(step, 0, .22)) * (1 - io(seg(step, .78, 1)));
  const stride = Math.sin(step * TAU * 1.5);
  const rest = pose.legs;
  pose.legs = [
    [lerp(rest[0][0], -10 + 18 * stride, stepWeight), lerp(rest[0][1], -12, stepWeight)],
    [lerp(rest[1][0], 12 - 18 * stride, stepWeight), lerp(rest[1][1], -16, stepWeight)],
  ];
  const light = a.kind === "dark" ? "#20262e" : "#f1d9a0";
  return (
    <g>
      <rect x={left - 16 * s} y={top - 16 * s} width={dw + 32 * s} height={dh + 16 * s} fill="#3a2a1e" stroke={INK} strokeWidth={6} />
      <rect x={left} y={top} width={dw} height={dh} fill={light} opacity={0.25 + 0.75 * open} />
      <polygon points={`${left},${y} ${left + dw},${y} ${left + dw + 260 * s * open},${y + 220 * s} ${left - 120 * s * open},${y + 220 * s}`} fill={light} opacity={0.22 * open} style={{ mixBlendMode: "screen" }} />
      <Actor pose={pose} look={lookOf(a)} expr={step > 0.6 ? (a.expr ?? "focused") : "neutral"} gaze={[1, step > 0.6 ? -0.1 : 0.2]} t={t} seed={seed} x={ax} y={y} s={s} face={face} />
      {/* la hoja gira sobre la bisagra derecha y se abre hacia dentro: se estrecha y oscurece */}
      <polygon points={`${left + dw - panelW},${top + 10 * s * open} ${left + dw},${top} ${left + dw},${y} ${left + dw - panelW},${y - 10 * s * open}`}
        fill={open > 0.5 ? "#5a3e26" : "#7a5232"} stroke={INK} strokeWidth={6} />
      <circle cx={handle[0]} cy={handle[1]} r={9 * s * Math.max(.35, 1 - open * .65)}
        fill="#c9a24f" stroke={INK} strokeWidth={3} />
    </g>
  );
}

/* ------------------------------------------------------------------ mirar por una ventana */
function actorWindow(a: AX, t: number) {
  const { y, s, seed } = P(a);
  // ventana del decorado (anclaje medido) o, si no hay, una propia
  const wx = (a.ox ?? 0.6) * W, wy = (a.oy ?? 0.42) * H, ww = a.ww ? a.ww * W : 300 * s, wh = a.wh ? a.wh * H : 380 * s;
  const own = a.frame !== false;
  const ax = (a.x ?? (a.ox ?? 0.6) - 0.2) * W, face = (wx >= ax ? 1 : -1) as 1 | -1;
  const lean = 6 + 8 * io(seg(t, a.at, a.at + 1.2));
  const sill: [number, number] = [wx - face * ww * 0.45, wy + wh / 2];
  const L = (p: [number, number]): [number, number] => [((p[0] - ax) * face) / s, (p[1] - y) / s];
  // apoyo en el alféizar solo si está a la altura del hombro o por debajo y al alcance del brazo; si la ventana es
  // alta, mira hacia arriba con los brazos relajados (antes estiraba el brazo por encima de la cabeza)
  const reach = sill[1] >= y - 470 * s - 30 * s && Math.hypot(sill[0] - ax, sill[1] - (y - 450 * s)) < 240 * s;
  const pose = standPose(t, [{ ang: [6, 14] }, reach ? { ik: L(sill), bend: 1 } : { ang: [10, 40] }]);
  pose.lean = lean;
  pose.head = -8;
  const sky = a.kind === "street" ? "#1a2230" : "#0b1020";
  const stars = Array.from({ length: 28 }).map((_, i) => {
    const sx = wx - ww / 2 + ((i * 97) % 100) / 100 * ww, sy = wy - wh / 2 + ((i * 53) % 100) / 100 * wh * 0.8;
    const tw = 0.5 + 0.5 * Math.sin(t * (1.5 + (i % 5) * 0.4) + i);
    return <circle key={i} cx={sx} cy={sy} r={(1.2 + (i % 3)) * s} fill="#f4f1e6" opacity={0.4 + 0.6 * tw} />;
  });
  const band = a.kind === "street" ? null : <path d={`M ${wx - ww / 2} ${wy + wh * 0.3} Q ${wx} ${wy - wh * 0.1} ${wx + ww / 2} ${wy - wh * 0.4}`} stroke="#9aa6c8" strokeWidth={60 * s} opacity={0.12} fill="none" />;
  return (
    <g>
      {own ? <g>      {/* solo si el decorado no tiene ventana: nunca una segunda ventana encima de la pintada */}
        <clipPath id={`win${seed}`}><rect x={wx - ww / 2} y={wy - wh / 2} width={ww} height={wh} /></clipPath>
        <g clipPath={`url(#win${seed})`}><rect x={wx - ww / 2} y={wy - wh / 2} width={ww} height={wh} fill={sky} />{band}{stars}</g>
        <rect x={wx - ww / 2} y={wy - wh / 2} width={ww} height={wh} fill="none" stroke="#3a2a1e" strokeWidth={16 * s} />
        <line x1={wx} y1={wy - wh / 2} x2={wx} y2={wy + wh / 2} stroke="#3a2a1e" strokeWidth={10 * s} />
        <rect x={wx - ww / 2 - 20 * s} y={wy + wh / 2} width={ww + 40 * s} height={22 * s} fill="#5b3b22" stroke={INK} strokeWidth={5} />
      </g> : null}
      <polygon points={`${wx - ww / 2},${wy + wh / 2} ${wx + ww / 2},${wy + wh / 2} ${wx + ww * 0.2},${y + 40 * s} ${wx - ww * 1.1},${y + 40 * s}`} fill="#9ab4e0" opacity={0.08} />
      <Actor pose={pose} look={lookOf(a)} expr={t >= (a.reveal ?? 1e9) ? "surprised" : (a.expr ?? "focused")} gaze={[1, -0.5]} t={t} seed={seed} x={ax} y={y} s={s} face={face} />
    </g>
  );
}

/* ------------------------------------------------------------------ documentos: hoja continua de impresora */
/** Hoja de impresora de papel continuo (perforaciones laterales, columnas de cifras como barras ilegibles).
 *  Solo `mark` es legible: un dato real del caso (p. ej. «6EQUJ5»), que puede rodearse a mano en rojo (`circle` 0–1). */
export const Printout: React.FC<{ w?: number; h?: number; mark?: string; circle?: number; note?: string; noteK?: number; seed?: number }> =
  ({ w = 260, h = 340, mark, circle = 0, note, noteK = 0, seed = 1 }) => {
    const cols = 9, rows = 14, cw = (w - 70) / cols, rh = (h - 30) / rows;
    const markRow = 7, markCol = 3;
    const cells = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      if (mark && r === markRow && c >= markCol && c < markCol + 2) continue;
      const v = ((Math.sin((r + 1) * 12.9898 + (c + seed) * 78.233) * 43758.5453) % 1 + 1) % 1;
      cells.push(<rect key={`${r}-${c}`} x={-w / 2 + 35 + c * cw + 4} y={-h / 2 + 18 + r * rh} width={cw * (0.3 + 0.4 * v)} height={rh * 0.34} fill="#7d7a70" />);
    }
    const mx = -w / 2 + 35 + markCol * cw + 4, my = -h / 2 + 18 + markRow * rh;
    const perim = Math.PI * (cw * 1.6 + rh * 1.2);
    return (
      <g>
        <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#eef0e4" stroke={INK} strokeWidth={4} />
        {Array.from({ length: rows + 2 }).map((_, i) => <rect key={i} x={-w / 2} y={-h / 2 + i * (h / (rows + 2))} width={w} height={h / (rows + 2) / 2} fill="#cfe3cf" opacity={0.45} />)}
        {Array.from({ length: 12 }).map((_, i) => <g key={i}><circle cx={-w / 2 + 13} cy={-h / 2 + 14 + i * ((h - 28) / 11)} r={5} fill="#3a3a36" /><circle cx={w / 2 - 13} cy={-h / 2 + 14 + i * ((h - 28) / 11)} r={5} fill="#3a3a36" /></g>)}
        <line x1={-w / 2 + 26} y1={-h / 2} x2={-w / 2 + 26} y2={h / 2} stroke="#a9a99c" strokeWidth={1.5} strokeDasharray="4 4" />
        <line x1={w / 2 - 26} y1={-h / 2} x2={w / 2 - 26} y2={h / 2} stroke="#a9a99c" strokeWidth={1.5} strokeDasharray="4 4" />
        {cells}
        {mark ? <text x={mx} y={my + rh * 0.62} fontFamily="'DejaVu Sans Mono', 'Courier New', monospace" fontWeight={700} fontSize={rh * 0.78} fill="#2b2b2b" letterSpacing={1}>{mark}</text> : null}
        {mark && circle > 0 ? <ellipse cx={mx + cw * 0.85} cy={my + rh * 0.36} rx={cw * 1.15} ry={rh * 0.75} fill="none" stroke="#c0241a" strokeWidth={4}
          strokeDasharray={perim} strokeDashoffset={perim * (1 - circle)} transform={`rotate(-4 ${mx + cw * 0.85} ${my + rh * 0.36})`} /> : null}
        {note && noteK > 0 ? (
          <g><clipPath id={`note${seed}`}><rect x={-w / 2} y={my - rh * 2.6} width={w * noteK} height={rh * 1.8} /></clipPath>
            <text x={mx - cw * 2.6} y={my - rh * 1.1} fontFamily="'DejaVu Serif', Georgia, serif" fontStyle="italic" fontWeight={700} fontSize={rh * 1.25} fill="#c0241a" clipPath={`url(#note${seed})`}>{note}</text></g>
        ) : null}
      </g>
    );
  };

/** Sostiene un documento con las dos manos, lo acerca, lo estudia y reacciona en `reveal`. kind: printout | papers | photo | lib. */
function actorExamine(a: AX, t: number) {
  const { x, y, s, face, seed } = P(a);
  const u = Math.max(0, t - a.at), up = out(seg(u, 0, 0.7));
  const reveal = a.reveal ?? a.at + 1.6;
  const shock = out(seg(t, reveal, reveal + 0.35));
  const px = 150 + 20 * up - 10 * shock, py = -360 + 30 * (1 - up) - 30 * shock;
  const rotation=-10+6*shock, scale=lerp(.6,.86,up), rad=rotation*Math.PI/180;
  const [hw,hb]=a.kind==="lib"&&a.asset_w?[a.asset_w/2,(a.asset_h??a.asset_w)/2]:
    a.kind==="papers"?[38,49]:[105,135];
  const grip=(x:number,y:number):[number,number]=>[px+scale*(x*Math.cos(rad)-y*Math.sin(rad)),py+scale*(x*Math.sin(rad)+y*Math.cos(rad))];
  const pose = standPose(t, [{ ik: grip(hw*.88,hb*.70) }, { ik: grip(-hw*.88,hb*.70) }]);
  pose.lean = 6 + 6 * up - 8 * shock;
  pose.head = 22 - 30 * shock;
  const circleK = a.mark ? io(seg(t, reveal - 1.0, reveal - 0.2)) : 0;
  const doc = a.kind === "lib" && a.asset_file ? <Prop kind="lib" file={a.asset_file} w={a.asset_w} h={a.asset_h} />
    : a.kind === "papers" ? <Prop kind="papers" />
    : <Printout w={210} h={270} mark={a.mark} circle={circleK} seed={seed} />;
  const held = <g transform={`translate(${px} ${py}) rotate(${rotation}) scale(${scale})`}>{doc}</g>;
  return <Actor pose={pose} look={lookOf(a)} expr={t >= reveal ? "surprised" : (a.expr ?? "focused")} gaze={t >= reveal + 0.3 ? [1, -0.2] : [0.8, 0.7]}
    t={t} seed={seed} x={x} y={y} s={s} face={face} held={held} />;
}

/* ------------------------------------------------------------------ inserto: el documento a pantalla completa */
/** Primer plano del documento sobre la mesa: una mano rodea `mark` en rojo y escribe `text` al margen (p. ej. «Wow!»). */
function insertPrintout(a: AX, t: number) {
  const cx = (a.x ?? 0.5) * W, cy = (a.y ?? 0.5) * H, sc = a.scale ?? 3.2;
  const reveal = a.reveal ?? a.at + 1.2;
  const circleK = io(seg(t, a.at, reveal));
  const noteK = io(seg(t, reveal + 0.15, reveal + 0.9));
  const w = 260, h = 340, rh = (h - 30) / 14, cw = (w - 70) / 9;
  const mx = -w / 2 + 35 + 3 * cw + 4 + cw * 0.85, my = -h / 2 + 18 + 7 * rh + rh * 0.36;
  const ang = Math.PI * 2 * circleK - Math.PI / 2;
  const writing = noteK > 0 && noteK < 1;
  const pen: [number, number] = circleK < 1 ? [mx + Math.cos(ang) * cw * 1.15, my + Math.sin(ang) * rh * 0.75]
    : writing ? [mx - cw * 2.6 + noteK * 70, my - rh * 1.2] : [mx + 40, my + 50];
  return (
    <g transform={`translate(${cx} ${cy}) rotate(-3) scale(${sc})`}>
      <rect x={-w / 2 + 6} y={-h / 2 + 8} width={w} height={h} fill="#000" opacity={0.35} />
      <Printout w={w} h={h} mark={a.mark ?? ""} circle={circleK} note={a.text} noteK={noteK} seed={a.seed ?? 2} />
      {t >= a.at - 0.3 ? <g transform={`translate(${pen[0]} ${pen[1]}) rotate(28)`}>
        <rect x={-3} y={-2} width={6} height={70} rx={3} fill="#a8261c" stroke={INK} strokeWidth={1.5} />
        <path d="M -3 -2 L 0 -10 L 3 -2 Z" fill="#231c18" /></g> : null}
    </g>
  );
}

/* ------------------------------------------------------------------ efecto: señal de radio (gancho) */
/** Ondas que viajan de un punto del cielo (ox, oy) hacia la antena (x, y) y un registro que se dispara en `at`.
 *  Se mueve desde t=0: el gancho nunca empieza con un plano quieto. */
function fxSignal(a: AX, t: number) {
  const sx = (a.ox ?? 0.78) * W, sy = (a.oy ?? 0.16) * H, tx = (a.x ?? 0.4) * W, ty = (a.y ?? 0.55) * H;
  const spike = out(seg(t, a.at, a.at + 0.25)) * (1 - seg(t, a.at + (a.dur ?? 2.4), a.at + (a.dur ?? 2.4) + 0.6));
  const rings = Array.from({ length: 5 }).map((_, i) => {
    const k = ((t * 0.9 + i / 5) % 1);
    const rx = sx + (tx - sx) * k, ry = sy + (ty - sy) * k;
    return <circle key={i} cx={rx} cy={ry} r={30 + 140 * k} fill="none" stroke="#9fe3ff" strokeWidth={4 + 6 * spike} opacity={(1 - k) * (0.35 + 0.55 * spike)} />;
  });
  const pts = Array.from({ length: 60 }).map((_, i) => {
    const xx = 60 + i * 16, ph = i / 59;
    const amp = 10 + 160 * spike * Math.exp(-Math.pow((ph - 0.5) * 5, 2));
    return `${xx},${(a.y2 ?? 0.84) * H - amp * Math.abs(Math.sin(i * 1.7 + t * 9))}`;
  }).join(" ");
  return (
    <g>
      <circle cx={sx} cy={sy} r={18 + 14 * spike + 4 * Math.sin(t * 6)} fill="#e8fbff" opacity={0.75} />
      <circle cx={sx} cy={sy} r={60 + 40 * spike} fill="#9fe3ff" opacity={0.15 + 0.2 * spike} />
      {rings}
      <rect x={40} y={(a.y2 ?? 0.84) * H - 200} width={1000} height={230} rx={14} fill="#0b1a14" opacity={0.78} stroke="#2a5a44" strokeWidth={4} />
      <polyline points={pts} fill="none" stroke="#7dffb0" strokeWidth={5} />
    </g>
  );
}

/** Generic, non-graphic reactions. Feet remain on the same world floor and
 * all limbs use the shared solved rig, so both visual styles behave alike. */
function actorReaction(a: AX, t: number) {
  const {x, y, s, face, seed} = P(a);
  const duration = Math.max(.25, a.dur ?? 1.2);
  const u = clamp01((t - a.at) / duration);
  // Quick reflex, then settle into a natural held pose.
  const onset = out(clamp01(u * 3.0));
  const settle = io(clamp01((u - .42) / .58));
  const k = a.type === "actor_react" ? onset * (1 - .55 * settle) : onset;
  const resting = standPose(t);
  const arms: [Arm, Arm] = a.type === "actor_raise_hands"
    ? [{ang: [116, 52]}, {ang: [105, 65]}]
    : a.type === "actor_crouch"
      ? [{ang: [32, 68]}, {ang: [44, 76]}]
      : [{ang: [32, 36]}, {ang: [46, 42]}];
  const goal: Pose = {
    ...resting,
    lean: a.type === "actor_crouch" ? 24 : -8,
    head: a.type === "actor_crouch" ? 14 : -7,
    legs: a.type === "actor_crouch" ? [[53, -112], [49, -102]] : [[8, -11], [-8, -14]],
    arms,
  };
  const pose = lerpPose(resting, goal, k);
  return <Actor pose={pose} look={lookOf(a)} expr={k > .4 ? "surprised" : "neutral"}
    gaze={[1, 0]} t={t} seed={seed} x={x} y={y} s={s} face={face} />;
}

// Coordinated performance: a single prop and two distinct cast appearances.
function actorExchange(a: AX, t: number) {
  const {x,y,s,seed}=P(a);
  const second=(a.x2 ?? .68)*W, dir=second>=x?1:-1;
  const u=clamp01((t-a.at)/Math.max(.1,a.dur ?? 1.8));
  const reach=io(seg(u,0,.36)), withdraw=io(seg(u,.66,1));
  const hold=reach*(1-withdraw), mid=(x+second)/2;
  const meeting=a.type==="actor_meet", handshake=a.type==="actor_handshake";
  const kind=a.kind==="cash"?"cash":"papers";
  const grip=meeting||handshake?0:(kind==="cash"?15:24);
  const make=(px:number, facing:number, phase:number, listen:number): Pose=>{
    const p=standPose(t);
    p.lean+=3*phase;
    p.head=(p.head??0)+listen*3;
    const rest=solve(p).arms[1].hd;
    const targetX=facing*(mid-px)/s-grip;
    p.arms[1]={ik:[lerp(rest[0],targetX,phase),lerp(rest[1],-330,phase)],bend:1};
    return p;
  };
  // In conversation the speaker changes, and the listener responds with a nod.
  const speak1=meeting?io(seg(u,0,.16))*(1-io(seg(u,.38,.5))):0;
  const speak2=meeting?io(seg(u,.5,.64))*(1-io(seg(u,.88,1))):0;
  const p1=make(x,dir,meeting ? .48*speak1:hold,meeting?speak2:0);
  const p2=make(second,-dir,meeting ? .48*speak2:hold,meeting?speak1:0);
  if(handshake){
    const wave=Math.sin((u-.38)*Math.PI*8)*5*io(seg(u,.38,.44))*(1-io(seg(u,.58,.65)));
    for(const p of [p1,p2]) if("ik" in p.arms[1]) p.arms[1].ik[1]+=wave;
  }
  const h1=solve(p1).arms[1].hd,h2=solve(p2).arms[1].hd;
  // During the transfer the two hands meet opposite sides of the same prop.
  // Ownership changes at contact, without a position discontinuity.
  const c1=[x+dir*s*(h1[0]+grip),y+s*h1[1]];
  const c2=[second-dir*s*(h2[0]+grip),y+s*h2[1]];
  const handover=io(seg(u,.43,.57));
  const px=lerp(c1[0],c2[0],handover),py=lerp(c1[1],c2[1],handover);
  return <g>
    <Actor pose={p1} look={lookOf(a)} expr="focused" gaze={[1,.15]} talk={speak1*Math.max(0,Math.sin(t*16))} t={t} seed={seed} x={x} y={y} s={s} face={dir as 1|-1}/>
    <Actor pose={p2} look={lookOf({...a,look:a.partner_look})} expr="focused" gaze={[1,.15]} talk={speak2*Math.max(0,Math.sin(t*16+1.3))} t={t} seed={seed+7} x={second} y={y} s={s} face={-dir as 1|-1}/>
    {!meeting&&!handshake?<g transform={`translate(${px} ${py}) scale(${s*.7})`}><Prop kind={kind}/></g>:null}
  </g>;
}

// A single vehicle and performer share one coordinate system throughout.
function actorVehicle(a: AX, t: number) {
  const {s,seed}=P(a);
  const vx=(a.ox ?? .5)*W, vy=(a.oy ?? a.y ?? .75)*H;
  const vs=a.vehicle_scale ?? .75, facing=a.vehicle_flip?-1:1;
  const elapsed=clamp01((t-a.at)/Math.max(.1,a.dur ?? 2.8));
  const u=a.type==="actor_exit_vehicle"?1-elapsed:elapsed;
  const doorOpen=io(seg(u,.05,.25))*(1-io(seg(u,.75,.95)));
  const travel=io(seg(u,.27,.73));
  const seatX=vx+facing*65*vs, startX=vx+facing*275*vs;
  const color=a.vehicle_color??"#343a40", isVan=a.kind==="van";
  const entering=lerpPose(standPose(t),sitPose([{ang:[18,50]},{ang:[20,55]}],16),travel);
  entering.lean+=20*Math.sin(travel*Math.PI);
  // The same rig is occluded by the vehicle as it sits down; never dissolve
  // to an unrelated floating head or draw a second passenger.
  const body=solve(entering), actorX=lerp(startX,seatX,travel);
  const windowY=vy-(isVan?275:241)*vs;
  const actorY=lerp(vy,windowY-s*body.headC[1],travel);
  const cabin=io(seg(travel,.35,1));
  const clipL=lerp(0,Math.min(vx-125*vs,vx+155*vs),cabin);
  const clipR=lerp(W,Math.max(vx-125*vs,vx+155*vs),cabin);
  const clipTop=lerp(0,windowY-40*vs,cabin);
  const clipBottom=lerp(H,windowY+45*vs,cabin);
  const clipId="vehicle-occupant-"+seed;
  // A hinged door is foreshortened as it swings, rather than stretching.
  const doorW=175*(1-.70*doorOpen), doorEnd=-30+doorW;
  return <g>
    <defs><clipPath id={clipId}><rect x={clipL} y={clipTop} width={clipR-clipL} height={clipBottom-clipTop}/></clipPath></defs>
    <g transform={`translate(${vx} ${vy}) scale(${vs*facing} ${vs})`}>
      <ellipse cy={0} rx={380} ry={19} fill="#111" opacity={.24}/>
      <path d={isVan?"M -380 -40 V -380 H 200 L 300 -240 L 400 -220 V -40 Z":"M -360 -40 V -150 Q -330 -190 -240 -200 L -150 -290 H 170 L 250 -200 Q 350 -190 380 -150 V -40 Z"} fill={color} stroke={INK} strokeWidth={8}/>
      <path d={isVan?"M -130 -324 H 150 V -231 H -130 Z":"M -130 -276 H 150 L 210 -205 H -200 Z"} fill="#232a33" stroke={INK} strokeWidth={5}/>
      {[-220,240].map(cx=><g key={cx}><circle cx={cx} cy={-70} r={66} fill="#101114" stroke={INK} strokeWidth={8}/><circle cx={cx} cy={-70} r={26} fill="#777d82"/></g>)}
      {a.kind==="car_police"?<rect x={-48} y={-323} width={96} height={30} rx={6} fill="#777d82" stroke={INK} strokeWidth={5}/>:null}
      <rect x={-30} y={-202} width={175} height={145} fill="#15191e" opacity={doorOpen}/>
    </g>
    <g clipPath={`url(#${clipId})`}><Actor pose={entering} look={lookOf(a)} expr="neutral" gaze={[1,.2]} t={t} seed={seed} x={actorX} y={actorY} s={s} face={-facing as 1|-1}/></g>
    <g transform={`translate(${vx} ${vy}) scale(${vs*facing} ${vs})`}>
      <path d={`M -30 -202 L ${doorEnd} ${-202+18*doorOpen} V ${-57+15*doorOpen} L -30 -57 Z`} fill={color} stroke={INK} strokeWidth={5}/>
      <path d={`M ${doorEnd-16} ${-175+18*doorOpen} h -22`} stroke="#8d9397" strokeWidth={6} strokeLinecap="round"/>
    </g>
  </g>;
}

// Symbolic, non-graphic dramatic contact. A shared beat keeps the
// receiving actor responsive; no impact mechanics or injury depiction.
function actorContact(a: AX, t: number) {
  const {x,y,s,seed}=P(a);
  const second=(a.x2 ?? .66)*W;
  const dir=second>=x?1:-1;
  const u=clamp01((t-a.at)/Math.max(.8,a.dur ?? 1.8));
  const engage=io(seg(u,0,.34)), settle=io(seg(u,.64,1));
  const pulse=engage*(1-settle);
  const reacting=io(seg(u,.35,.65))*(1-.5*settle);
  const p1=standPose(t);
  const p2=standPose(t);
  const hand=solve(p1).arms[1].hd;
  // A brief expressive reach, followed by a change of posture; no body overlap.
  p1.arms[1]={ik:[lerp(hand[0],140,pulse),lerp(hand[1],-385,pulse)],bend:1};
  p1.lean+=9*pulse;
  p2.lean-=14*reacting;
  p2.head=(p2.head ?? 0)-8*reacting;
  p2.arms=[{ang:[10+34*reacting,15+22*reacting]},{ang:[-5+42*reacting,14+30*reacting]}];
  return <g>
    <Actor pose={p1} look={lookOf(a)} expr="focused" gaze={[1,0]} t={t} seed={seed} x={x} y={y} s={s} face={dir as 1|-1}/>
    <Actor pose={p2} look={lookOf({...a,look:a.partner_look})} expr={reacting>.25?"surprised":"neutral"} gaze={[1,0]} t={t} seed={seed+7} x={second} y={y} s={s} face={-dir as 1|-1}/>
  </g>;
}

// Deliberately symbolic: a brief off-screen light and the actor's reaction.
// No weapon model, victim contact or specific attack sequence is depicted.
function actorOffscreenImpact(a: AX, t: number) {
  const {x,y,s,face,seed}=P(a);
  const u=Math.max(0,t-a.at);
  const fl=t>=a.at ? Math.exp(-u*22) : 0;
  const w=t>=a.at ? out(seg(u,0,.20))*(1-.6*io(seg(u,.35,1.2))) : 0;
  const pose=lerpPose(standPose(t),{lean:-16,head:10,legs:[[15,-25],[-15,-12]],
    arms:[{ang:[38,50]},{ang:[55,48]}]},w);
  return <g>
    {fl>.02?<rect width={W} height={H} fill="#ddd9c9" opacity={.22*fl}/>:null}
    <Actor pose={pose} look={lookOf(a)} expr={w>.2?"surprised":"neutral"} gaze={[1,0]} t={t} seed={seed} x={x} y={y} s={s} face={face}/>
  </g>;
}

export const ACTOR_MORE: Record<string, (a: Action, t: number) => React.ReactNode> = {
  actor_run: (a, t) => actorRun(a as AX, t),
  actor_look: (a, t) => actorLook(a as AX, t),
  actor_sit: (a, t) => actorSit(a as AX, t),
  actor_door: (a, t) => actorDoor(a as AX, t),
  actor_window: (a, t) => actorWindow(a as AX, t),
  actor_examine: (a, t) => actorExamine(a as AX, t),
  actor_react: (a, t) => actorReaction(a as AX, t),
  actor_raise_hands: (a, t) => actorReaction(a as AX, t),
  actor_crouch: (a, t) => actorReaction(a as AX, t),
  actor_exchange: (a, t) => actorExchange(a as AX, t),
  actor_meet: (a, t) => actorExchange(a as AX, t),
  actor_handshake: (a, t) => actorExchange(a as AX, t),
  actor_enter_vehicle: (a, t) => actorVehicle(a as AX, t),
  actor_exit_vehicle: (a, t) => actorVehicle(a as AX, t),
  actor_contact_reaction: (a, t) => actorContact(a as AX, t),
  actor_offscreen_impact: (a, t) => actorOffscreenImpact(a as AX, t),
  insert_printout: (a, t) => insertPrintout(a as AX, t),
  fx_signal: (a, t) => fxSignal(a as AX, t),
};
