/**
 * Acciones con personaje (Actor) que interactúan con objetos de forma física y legible.
 *
 * Principio: el objeto manda y las manos lo siguen. Cada acción define la trayectoria del objeto (cuadro, tapa,
 * bulto, pluma) y los brazos llegan a sus puntos de agarre por cinemática inversa, así que mano y objeto nunca se
 * separan. Fases con anticipación y asentamiento (no movimientos lineales). Todo determinista.
 *
 * Tiempos de eventos sonoros: video_engine/actor_director.py usa las mismas fórmulas (pasos, golpes, trazos).
 */
import React from "react";
import { Easing } from "remotion";
import { Actor, Expr, LOOKS, Look, Pose, kneelPose, sitPose, standPose, walkPose } from "./Actor";
import { Portrait, SET_ANCHORS } from "./Sets2D";
import type { Action } from "./Living";

const W = 1080, H = 1920, INK = "#231c18";
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const seg = (u: number, a: number, b: number) => clamp01((u - a) / (b - a));
const io = Easing.inOut(Easing.cubic), out = Easing.out(Easing.cubic);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const STRIDE = 2 * 2 * 278 * Math.sin((22 * Math.PI) / 180);   // longitud de un ciclo completo de marcha (px, escala 1)

type AA = Action & { look?: string; expr?: Expr; carry?: boolean; amp?: number; scroll?: boolean; glance?: number; seed?: number };
const lookOf = (a: AA): Look => LOOKS[a.look ?? "worker_smock"] ?? LOOKS.worker_smock;

/** Desplazamiento del decorado en planos de marcha con seguimiento (la cámara acompaña al personaje). */
export function walkScroll(a: AA, t: number) {
  if (!a.scroll) return 0;
  const P = a.period ?? 1.05, s = a.scale ?? 0.95;
  return Math.max(0, t - a.at) / P * STRIDE * s * 0.9;
}

/* ---------------------------------------------------------------- caminar */
function actorWalk(a: AA, t: number) {
  const P = a.period ?? 1.05, s = a.scale ?? 0.95, amp = a.amp ?? 1;
  const moving = t >= a.at;
  const ph = moving ? (t - a.at) / P : 0;
  const dir = (a.x2 ?? 0.8) >= (a.x ?? 0.2) ? 1 : -1;
  let x: number;
  if (a.scroll) {
    // el decorado se desplaza; el personaje avanza poco en pantalla (seguimiento de cámara)
    x = (lerp(a.x ?? 0.3, a.x2 ?? 0.5, clamp01((t - a.at) / (a.dur ?? 4)))) * W;
  } else {
    const speed = (STRIDE * s * amp) / P;                     // pies sin patinar: avance = zancada × cadencia
    x = (a.x ?? 0.2) * W + dir * speed * Math.max(0, t - a.at);
  }
  const y = (a.y ?? 0.8) * H;
  const base = walkPose(ph % 1, { carry: a.carry, nervous: a.expr === "nervous" });
  const pose: Pose = { ...base, legs: base.legs.map(([th, kn]) => [th * amp, kn * (0.6 + 0.4 * amp)]) as Pose["legs"] };
  // mirada: al frente; vistazo hacia atrás en `glance` (cabeza y ojos)
  const g = a.glance != null ? Math.sin(Math.PI * seg(t, a.glance, a.glance + 1.1)) : 0;
  pose.head = (pose.head ?? 0) - 10 * g;
  const held = a.carry ? <Bundle x={46} y={-300} rot={-8} /> : null;
  return <Actor pose={moving ? pose : standPose(t)} look={lookOf(a)} expr={a.expr ?? "neutral"} gaze={[1 - 2.4 * g, 0.1]} t={t} seed={a.seed ?? 3}
    x={x} y={y} s={s} face={dir as 1 | -1} held={held} />;
}

/** Cuadro envuelto en tela (bajo la ropa de trabajo). */
const Bundle: React.FC<{ x: number; y: number; rot?: number; w?: number; h?: number }> = ({ x, y, rot = 0, w = 120, h = 160 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={10} fill="#e4ddcb" stroke={INK} strokeWidth={5} />
    <path d={`M ${-w / 2} ${-h * 0.1} Q 0 ${h * 0.05} ${w / 2} ${-h * 0.15} M ${-w * 0.3} ${-h / 2} Q ${-w * 0.1} 0 ${-w * 0.25} ${h / 2}`} stroke="#bfb59f" strokeWidth={4} fill="none" />
    <path d={`M ${-w / 2} ${h * 0.22} L ${w / 2} ${h * 0.18}`} stroke="#7a5a3a" strokeWidth={4} />
  </g>
);

/* ---------------------------------------------------------------- descolgar un cuadro */
export function paintingState(a: AA, t: number) {
  const [px, py] = SET_ANCHORS.louvre_salon.painting;
  const cx = (a.x ?? px) * W, cy = (a.y ?? py) * H;
  const u = clamp01((t - a.at) / (a.dur ?? 4));
  const lift = io(seg(u, 0.34, 0.48)), pull = io(seg(u, 0.48, 0.74)), settle = out(seg(u, 0.74, 1));
  // despegar de los ganchos (sube), separar de la pared bajándolo hasta la cintura y asentarlo junto al cuerpo
  const fx = cx - 130 * pull - 40 * settle, fy = cy - 24 * lift + 24 * lift * pull + 230 * pull + 60 * settle;
  const rot = -7 * pull - 3 * settle;
  return { cx, cy, fx, fy, rot, u };
}
function paintingRemove(a: AA, t: number) {
  const s = a.scale ?? 1.1;
  const st = paintingState(a, t);
  const { cx, cy, fx, fy, rot, u } = st;
  const fw = 200, fh = 280;
  // posición del actor: llega en dos pasos (0–0,2), se queda delante y retrocede al despegarlo (0,5–0,75)
  const standX = cx - 165 * s;
  const approach = io(seg(u, 0, 0.2)), back = io(seg(u, 0.5, 0.75));
  const ax = lerp(standX - 210 * s, standX, approach) - 70 * s * back;
  const ay = (a.y2 ?? SET_ANCHORS.louvre_salon.floor) * H;
  // puntos de agarre: laterales inferiores del marco (rotan con él)
  const r = (rot * Math.PI) / 180;
  const grip = (gx: number, gy: number): [number, number] => [fx + gx * Math.cos(r) - gy * Math.sin(r), fy + gx * Math.sin(r) + gy * Math.cos(r)];
  const gNear = grip(-fw / 2 + 6, fh * 0.18), gFar = grip(fw / 2 - 6, fh * 0.12);
  const toLocal = (p: [number, number]): [number, number] => [(p[0] - ax) / s, (p[1] - ay) / s];
  const reach = io(seg(u, 0.18, 0.32));
  let pose: Pose;
  if (u < 0.2) pose = walkPose(approach * 1.6 % 1);
  else {
    const rest: [number, number][] = [[20, -300], [40, -290]];
    const tgtFar = toLocal(gFar), tgtNear = toLocal(gNear);
    const arms: Pose["arms"] = [{ ik: [lerp(rest[0][0], tgtFar[0], reach), lerp(rest[0][1], tgtFar[1], reach)], bend: 1 },
                               { ik: [lerp(rest[1][0], tgtNear[0], reach), lerp(rest[1][1], tgtNear[1], reach)], bend: 1 }];
    const effort = Math.sin(Math.PI * seg(u, 0.34, 0.5));
    pose = { ...standPose(t, arms), lean: 4 - 9 * effort + 6 * back, legs: back > 0 && back < 1 ? walkPose(1 - back * 0.8).legs : [[-8, -4], [10, -6]] };
  }
  const nervous = u > 0.8;
  const gaze: [number, number] = u < 0.2 ? [1, -0.3] : nervous ? [-1, 0] : [0.6, -0.8];
  const expr: Expr = u < 0.3 ? "focused" : u < 0.55 ? "focused" : nervous ? "nervous" : "focused";
  const frameNode = (
    <g transform={`translate(${(fx - ax) / s} ${(fy - ay) / s}) rotate(${rot}) scale(${1 / s})`}><Portrait w={fw} h={fh} /></g>
  );
  return (
    <g>
      {/* antes del agarre el cuadro sigue colgado detrás del personaje */}
      {u < 0.32 ? <g transform={`translate(${fx} ${fy})`}><Portrait w={fw} h={fh} /></g> : null}
      <Actor pose={pose} look={lookOf(a)} expr={expr} gaze={gaze} t={t} seed={a.seed ?? 3} x={ax} y={ay} s={s} face={1}
        held={u >= 0.32 ? frameNode : null} />
    </g>
  );
}

/* ---------------------------------------------------------------- esconder en un baúl */
export function trunkState(a: AA, t: number) {
  const u = clamp01((t - a.at) / (a.dur ?? 4.2));
  const open = io(seg(u, 0.1, 0.3)), close = io(seg(u, 0.72, 0.86));
  const lid = 104 * open * (1 - close);
  const carry = io(seg(u, 0.32, 0.5)), sink = io(seg(u, 0.5, 0.66));
  return { u, lid, carry, sink, close };
}
function trunkHide(a: AA, t: number) {
  const [tx0, ty0] = SET_ANCHORS.paris_room_1911.trunk;
  const tx = (a.x ?? tx0) * W, ty = (a.y ?? ty0) * H;
  const s = a.scale ?? 0.95;
  const { u, lid, carry, sink, close } = trunkState(a, t);
  const tw = 320, th = 170;
  const ax = tx - tw / 2 - 150 * s, ay = ty + 8;
  const L = (p: [number, number]): [number, number] => [(p[0] - ax) / s, (p[1] - ay) / s];
  // tapa: bisagra en la arista trasera superior; la mano cercana va al borde delantero de la tapa
  const hinge: [number, number] = [tx + tw / 2 - 10, ty - th];
  // la tapa gira hacia arriba y atrás alrededor de la bisagra (ángulo SVG positivo = horario)
  const rotP = (p: [number, number], deg: number): [number, number] => {
    const r = (deg * Math.PI) / 180, dx = p[0] - hinge[0], dy = p[1] - hinge[1];
    return [hinge[0] + dx * Math.cos(r) - dy * Math.sin(r), hinge[1] + dx * Math.sin(r) + dy * Math.cos(r)];
  };
  const lidEdge = rotP([tx - tw / 2 + 20, ty - th - 12], lid);
  // bulto: del regazo al hueco del baúl y hacia dentro
  const b0: [number, number] = [ax + 80 * s, ay - 230 * s], b1: [number, number] = [tx - 20, ty - th - 90], b2: [number, number] = [tx - 20, ty - th + 50];
  const bx = lerp(lerp(b0[0], b1[0], carry), b2[0], sink), by = lerp(lerp(b0[1], b1[1], carry), b2[1], sink);
  const bundleIn = sink > 0.98;
  const lidPhase = u < 0.32 || (u > 0.7 && u < 0.88);
  const handNear: [number, number] = lidPhase ? lidEdge : bundleIn ? [tx - 60, ty - th - 20] : [bx - 50, by - 10];
  const handFar: [number, number] = bundleIn || lidPhase ? [ax + 120 * s, ay - 150 * s] : [bx + 52, by - 30];
  const pose = kneelPose([{ ik: L(handFar), bend: 1 }, { ik: L(handNear), bend: 1 }], 22 + 10 * carry);
  const glance = u > 0.88;
  const lidNode = (
    <g transform={`rotate(${lid} ${hinge[0]} ${hinge[1]})`}>
      <rect x={tx - tw / 2} y={ty - th - 26} width={tw} height={30} rx={8} fill="#7a4f2c" stroke={INK} strokeWidth={6} />
      <rect x={tx - tw / 2 + 20} y={ty - th - 26} width={18} height={30} fill="#3a3a3a" /><rect x={tx + tw / 2 - 38} y={ty - th - 26} width={18} height={30} fill="#3a3a3a" />
    </g>
  );
  return (
    <g>
      {/* interior y bulto (queda tapado por el frente del baúl al entrar) */}
      <rect x={tx - tw / 2 + 10} y={ty - th - 4} width={tw - 20} height={20} fill="#2a1b10" />
      {u < 0.32 ? null : <Bundle x={bx} y={by} rot={-20 + 20 * carry} w={130} h={170} />}
      <rect x={tx - tw / 2} y={ty - th} width={tw} height={th} rx={6} fill="#8a5a32" stroke={INK} strokeWidth={6} />
      {[0.15, 0.85].map((k) => <rect key={k} x={tx - tw / 2 + tw * k - 12} y={ty - th} width={24} height={th} fill="#3c3c3c" stroke={INK} strokeWidth={3} />)}
      <rect x={tx - 22} y={ty - th + 10} width={44} height={40} rx={6} fill="#c9a24f" stroke={INK} strokeWidth={3} />
      {Array.from({ length: 4 }).map((_, i) => <line key={i} x1={tx - tw / 2 + 4} y1={ty - th + 40 + i * 32} x2={tx + tw / 2 - 4} y2={ty - th + 40 + i * 32} stroke="rgba(0,0,0,.2)" strokeWidth={3} />)}
      {lidNode}
      <Actor pose={pose} look={lookOf(a)} expr={glance ? "nervous" : close > 0.9 ? "relieved" : "focused"} gaze={glance ? [-1, -0.3] : [0.7, 0.8]}
        t={t} seed={a.seed ?? 3} x={ax} y={ay} s={s}
        held={u < 0.32 ? <Bundle x={70} y={-210} rot={-20} w={130} h={170} /> : null} />
    </g>
  );
}

/* ---------------------------------------------------------------- escribir una carta */
export function penAt(a: AA, t: number): [number, number, number] {
  const u = Math.max(0, t - a.at);
  const line = Math.floor(u / 1.4), k = (u % 1.4) / 1.4;
  return [k * 150 + 8 * Math.sin(u * 23), line * 22 + 4 * Math.sin(u * 37), line];
}
function actorWrite(a: AA, t: number) {
  const [dx0] = SET_ANCHORS.paris_room_1911.desk;
  const s = a.scale ?? 0.95;
  const deskX = dx0 * W - 30, top = SET_ANCHORS.paris_room_1911.floor * H - 40 - 250;
  const paper: [number, number] = [deskX - 40, top - 6];
  const ax = deskX - 250 * s, ay = SET_ANCHORS.paris_room_1911.floor * H - 40;
  const [px, py, lines] = penAt(a, t);
  const writing = t >= a.at && t < (a.at + (a.dur ?? 4) * 0.82);
  const pen: [number, number] = writing ? [paper[0] + px - 60, paper[1] - 12 + py * 0.3] : [paper[0] + 40, paper[1] - 70];
  const L = (p: [number, number]): [number, number] => [(p[0] - ax) / s, (p[1] - ay) / s];
  const pose = sitPose([{ ik: L([paper[0] + 110, paper[1] - 8]), bend: 1 }, { ik: L(pen), bend: 1 }], writing ? 24 : 10);
  return (
    <g>
      <g transform={`translate(${ax + 20} ${ay})`}><rect x={-70} y={-210} width={130} height={18} fill="#5b3b22" stroke={INK} strokeWidth={4} />
        <rect x={-70} y={-420} width={18} height={420} fill="#4c341f" stroke={INK} strokeWidth={4} /><rect x={42} y={-192} width={16} height={192} fill="#4c341f" stroke={INK} strokeWidth={4} /></g>
      <Actor pose={pose} look={lookOf(a)} expr={writing ? "focused" : "nervous"} gaze={writing ? [0.8, 1] : [1, -0.2]} t={t} seed={a.seed ?? 3} x={ax} y={ay} s={s} />
      <g transform={`translate(${paper[0]} ${paper[1]}) skewX(-30)`}>
        <rect x={-70} y={-10} width={230} height={22} fill="#f1ead8" stroke={INK} strokeWidth={3} />
      </g>
      {Array.from({ length: Math.min(6, lines + 1) }).map((_, i) => (
        <line key={i} x1={paper[0] - 60} y1={paper[1] - 4 + i * 2.4} x2={paper[0] - 60 + (i < lines ? 150 : px)} y2={paper[1] - 4 + i * 2.4} stroke="#2a2a44" strokeWidth={1.6} opacity={0.8} />
      ))}
      <line x1={pen[0]} y1={pen[1]} x2={pen[0] + 26} y2={pen[1] - 44} stroke="#1d1a17" strokeWidth={5} strokeLinecap="round" />
    </g>
  );
}

export const ACTOR_WORLD: Record<string, (a: Action, t: number) => React.ReactNode> = {
  actor_walk: (a, t) => actorWalk(a as AA, t),
  painting_remove: (a, t) => paintingRemove(a as AA, t),
  trunk_hide: (a, t) => trunkHide(a as AA, t),
  actor_write: (a, t) => actorWrite(a as AA, t),
};
