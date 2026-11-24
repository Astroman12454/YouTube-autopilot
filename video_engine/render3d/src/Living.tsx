/**
 * Escenas vivas: cámara por fotogramas clave, acciones narrativas y ambiente.
 *
 * Todo es determinista (depende solo del fotograma) y se describe con la estructura tipada `Animation`,
 * que escribe el director de animación (video_engine/animation_director.py). Si una escena no trae
 * `animation`, los componentes no dibujan nada y el plano se comporta como antes (motor v1).
 *
 * Coordenadas: x, y normalizados 0–1 del encuadre vertical 1080×1920. Tiempos en segundos desde el inicio del plano.
 */
import React from "react";
import { Easing, interpolate } from "remotion";
import { RIG_WORLD } from "./Rig";
import { ACTOR_WORLD, actorWalkX, takenObjectAt, stashObjectAt, objDim, carriedHandAt, takenGripAt, takeActorAt, takeState } from "./ActorActions";
import { ACTOR_MORE } from "./ActorMore";
import { MorphInk2D } from "./MorphInk2D";
import type { AtmosEntry } from "./Atmos";

export const W = 1080;
export const H = 1920;
const INK = "#1d1a17";

export type CamKey = { t: number; zoom: number; x?: number; y?: number; ease?: "in" | "out" | "inOut" | "linear" };
export type Action = {
  type: string;
  at: number;              // segundo de inicio (sincronizado con la palabra que lo motiva)
  dur?: number;
  x?: number; y?: number;  // posición normalizada
  x2?: number; y2?: number;
  radius?: number; target_type?: string; target_part?: string; evidence_verified?: boolean;
  target_layer?: "wall" | "back" | "mid" | "front"; // composer highlight
  follow_action?: number; // explicit zero-based action index to track (no guessed target)
  cast_id?: string; // stable actor identity, not a costume or seed
  handoff_from?: number; // explicit pickup action index in the SAME scene
  handoff_obj_x?: number; handoff_obj_y?: number; handoff_rot?: number; handoff_at?: number;
  asset_file?: string; asset_w?: number; asset_h?: number; portrait?: string;
  text?: string | null;    // solo textos ya respaldados por el guion (rótulo inferior)
  kind?: string;
  intensity?: "low" | "medium" | "high";
  // AV3 (figuras articuladas y acciones con personajes)
  period?: number;         // ciclo de pisada / palada / tirón (s): el sonido usa el mismo valor
  count?: number; gap?: number; scale?: number; fig_scale?: number; rim?: string;
  layer?: "bg" | "fg" | "front";   // front: delante del primer término del decorado (stage_guard.py)
  // Actor 2D (ActorActions.tsx): vestuario (nombre o Look), expresión, objetos, contenedor, posiciones y seguimiento
  partner_look?: string | import("./Actor").Look;
  vehicle_scale?: number; vehicle_color?: string; vehicle_flip?: boolean;
  chair_scale?: number; chair_color?: string;
  look?: string | import("./Actor").Look; expr?: "neutral" | "focused" | "nervous" | "relieved" | "surprised"; carry?: boolean; amp?: number;
  scroll?: boolean; glance?: number; seed?: number; face?: 1 | -1; src?: "wall" | "surface";
  ox?: number; oy?: number; container?: string; cx?: number; cy?: number; era?: number; desk?: boolean;     // "bg": anclada a la pared/fondo (misma capa de paralaje que el objeto que anima)
};
export type Animation = {
  version: number; camera?: CamKey[]; actions?: Action[]; ambient?: string[]; pattern?: string;
  // AV3: capa atmosférica WebGL, piezas del escenario sustituidas por una acción y figuras que pasan a la acción
  av3?: boolean; atmos?: AtmosEntry[]; hide_items?: string[]; replace_figures?: boolean;
  pixi_fx?: "rain" | "dust";
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const EASE = { in: Easing.in(Easing.cubic), out: Easing.out(Easing.cubic), inOut: Easing.inOut(Easing.cubic), linear: (v: number) => v };

/** Cámara virtual: interpola entre fotogramas clave y limita el encuadre para no enseñar bordes vacíos. */
export function cameraAt(keys: CamKey[] | undefined, t: number): { zoom: number; x: number; y: number } | null {
  if (!keys || !keys.length) return null;
  const ks = [...keys].sort((a, b) => a.t - b.t);
  let k0 = ks[0], k1 = ks[ks.length - 1];
  for (let i = 0; i < ks.length - 1; i++) {
    if (t >= ks[i].t && t <= ks[i + 1].t) { k0 = ks[i]; k1 = ks[i + 1]; break; }
  }
  if (t <= ks[0].t) k1 = k0 = ks[0];
  if (t >= ks[ks.length - 1].t) k0 = k1 = ks[ks.length - 1];
  const span = Math.max(k1.t - k0.t, 1e-6);
  const e = EASE[k1.ease ?? "inOut"](clamp01((t - k0.t) / span));
  const zoom = Math.max(1.02, k0.zoom + (k1.zoom - k0.zoom) * e);
  // desplazamiento máximo sin enseñar bordes: (zoom − 1) · mitad del encuadre
  const mx = ((zoom - 1) * W) / 2 / zoom, my = ((zoom - 1) * H) / 2 / zoom;
  const x = Math.max(-mx, Math.min(mx, (k0.x ?? 0) + ((k1.x ?? 0) - (k0.x ?? 0)) * e));
  const y = Math.max(-my, Math.min(my, (k0.y ?? 0) + ((k1.y ?? 0) - (k0.y ?? 0)) * e));
  return { zoom, x, y };
}

const prog = (t: number, a: Action, d = 1) => clamp01((t - a.at) / (a.dur ?? d));
const live = (t: number, a: Action) => t >= a.at;

/* ------------------------------------------------ acciones en el mundo (se mueven con la cámara) */
const WORLD: Record<string, (a: Action, t: number) => React.ReactNode> = {
  // AV3: acciones con figuras articuladas (Rig.tsx)
  // Actor 2D con rostro, IK e interacción con objetos (ActorActions.tsx): válidas en cualquier decorado
  actor_idle: (a, t) => ACTOR_WORLD.actor_idle(a, t),
  actor_walk: (a, t) => ACTOR_WORLD.actor_walk(a, t),
  actor_talk: (a, t) => ACTOR_WORLD.actor_talk(a, t),
  actor_phone: (a, t) => ACTOR_WORLD.actor_phone(a, t),
  actor_point: (a, t) => ACTOR_WORLD.actor_point(a, t),
  actor_read: (a, t) => ACTOR_WORLD.actor_read(a, t),
  actor_take: (a, t) => ACTOR_WORLD.actor_take(a, t),
  actor_stash: (a, t) => ACTOR_WORLD.actor_stash(a, t),
  actor_write: (a, t) => ACTOR_WORLD.actor_write(a, t),
  actor_work: (a, t) => ACTOR_WORLD.actor_work(a, t),
  // segunda tanda (ActorMore.tsx): correr, mirar, sentarse/levantarse, puerta, ventana, examinar; inserto y señal
  ...ACTOR_MORE,
  figures_cross: (a, t) => RIG_WORLD.figures_cross(a, t),
  painting_lift: (a, t) => RIG_WORLD.painting_lift(a, t),
  painting_hide: (a, t) => RIG_WORLD.painting_hide(a, t),
  figure_walk: (a, t) => RIG_WORLD.figure_walk(a, t),
  raft_launch: (a, t) => RIG_WORLD.raft_launch(a, t),
  grate_stuck: (a, t) => RIG_WORLD.grate_stuck(a, t),
  // rejilla de ventilación que se suelta y cae a un lado (fuga de Alcatraz, conductos…)
  grate_open: (a, t) => {
    const p = Easing.inOut(Easing.cubic)(prog(t, a, 1.2));
    const cx = (a.x ?? 0.5) * W, cy = (a.y ?? 0.66) * H;
    return (
      <g>
        <rect x={cx - 120} y={cy - 80} width={240} height={160} fill="#050505" stroke={INK} strokeWidth={6} />
        <g transform={`translate(${cx - 120 + p * -60} ${cy - 80 + p * 150}) rotate(${p * -38})`}>
          <rect width={240} height={160} fill="#6f7368" stroke={INK} strokeWidth={6} />
          {Array.from({ length: 7 }).map((_, i) => <rect key={i} x={18} y={16 + i * 19} width={204} height={9} rx={3} fill="#2f322d" />)}
        </g>
      </g>
    );
  },
  // puerta que se abre dejando entrar luz
  door_open: (a, t) => {
    const p = Easing.out(Easing.cubic)(prog(t, a, 1.4));
    const cx = (a.x ?? 0.78) * W, base = (a.y ?? 0.72) * H;
    return (
      <g>
        <rect x={cx - 110} y={base - 520} width={220} height={520} fill="#f3dfaa" opacity={0.25 + 0.6 * p} />
        <polygon points={`${cx - 110},${base} ${cx + 110},${base} ${cx + 110 + 420 * p},${H} ${cx - 110 - 120 * p},${H}`} fill="rgba(255,226,160,.18)" opacity={p} />
        <g transform={`translate(${cx - 110} ${base - 520}) scale(${1 - 0.82 * p} 1)`}>
          <rect width={220} height={520} fill="#4b3a2a" stroke={INK} strokeWidth={6} />
          <rect x={26} y={30} width={168} height={200} fill="none" stroke="#2c2016" strokeWidth={6} />
          <circle cx={186} cy={280} r={11} fill="#c9a24f" />
        </g>
      </g>
    );
  },
  // balsa a la deriva sobre agua en movimiento
  raft_drift: (a, t) => {
    const p = prog(t, a, a.dur ?? 4);
    const x = ((a.x ?? 0.25) + 0.45 * p) * W, y = (a.y ?? 0.8) * H + Math.sin(t * 2.1) * 8;
    return (
      <g transform={`translate(${x} ${y}) rotate(${Math.sin(t * 1.6) * 4})`}>
        <ellipse cx={0} cy={18} rx={230} ry={26} fill="rgba(0,0,0,.35)" />
        <ellipse cx={0} cy={0} rx={200} ry={40} fill="#3d2f22" stroke={INK} strokeWidth={6} />
        <ellipse cx={0} cy={-10} rx={170} ry={26} fill="#5a4632" />
        <rect x={-150} y={-60} width={210} height={12} rx={6} fill="#6e5236" transform="rotate(-16)" />
        {[-1, 1].map((s) => <path key={s} d={`M ${s * 210} 20 q ${s * 40} 10 ${s * 90} 0`} stroke="rgba(220,235,255,.45)" strokeWidth={5} fill="none" />)}
      </g>
    );
  },
  // vehículo que cruza con los faros encendidos
  vehicle_pass: (a, t) => {
    const p = Easing.inOut(Easing.quad)(prog(t, a, a.dur ?? 2.6));
    const dir = a.kind === "left" ? -1 : 1;
    const scale = Math.max(.35, Math.min(1, a.scale ?? .72));
    const x = (dir > 0 ? -.45 + 1.9*p : 1.45 - 1.9*p)*W;
    const y = (a.y ?? .78)*H;
    const angle = 1.9*W*p/(66*scale)*180/Math.PI;
    return <g transform={`translate(${x} ${y}) scale(${dir*scale} ${scale})`}>
      <ellipse cx={0} cy={0} rx={385} ry={19} fill="#111" opacity={.24}/>
      <path d="M -360 -40 L -360 -150 Q -330 -190 -240 -200 L -150 -290 L 170 -290 L 250 -200 Q 350 -190 380 -150 L 380 -40 Z" fill="#343a40" stroke={INK} strokeWidth={8}/>
      <path d="M -130 -276 L 150 -276 L 210 -205 L -200 -205 Z" fill="#929da6" stroke={INK} strokeWidth={5}/>
      <path d="M 16 -275 V -202 M 20 -194 V -55 M -200 -194 V -55" stroke={INK} strokeWidth={5}/>
      <rect x={332} y={-139} width={42} height={27} rx={7} fill="#ead9ae" stroke={INK} strokeWidth={4}/>
      <rect x={-357} y={-139} width={25} height={24} rx={5} fill="#813f3c"/>
      {[-220,240].map(cx => <g key={cx} transform={`translate(${cx} -70) rotate(${angle})`}>
        <circle r={66} fill="#0b0b0c" stroke={INK} strokeWidth={8}/>
        <circle r={28} fill="#777d82" stroke={INK} strokeWidth={4}/>
        {[0,90,180,270].map(d=><path key={d} transform={`rotate(${d})`} d="M 0 -11 V -24" stroke="#22272b" strokeWidth={5}/>)}
      </g>)}
    </g>;
  },
  // Legacy silhouette overlay was a floating, unoccluded black head + torso.
  // It appeared on top of buildings and windows even when the storyboard
  // explicitly requested no people. The director must stage a real figure
  // instead; reject this action in old cached animation payloads too.
  shadow_pass: (_a, _t) => null,
  // linterna que barre la escena en la penumbra (borde suave: se sigue leyendo el lugar)
  flashlight_sweep: (a, t) => {
    if (!live(t, a)) return null;
    const p = prog(t, a, a.dur ?? 2.4);
    const fade = clamp01((t - a.at) * 3);
    const cx = ((a.x ?? 0.3) + 0.4 * Math.sin(p * Math.PI)) * W, cy = (a.y ?? 0.62) * H;
    return (
      <g opacity={fade}>
        <defs>
          <radialGradient id="flg" cx={cx} cy={cy} r={420} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#000" stopOpacity={0} /><stop offset="0.45" stopColor="#000" stopOpacity={0.1} />
            <stop offset="1" stopColor="#000" stopOpacity={0.55} />
          </radialGradient>
        </defs>
        <rect width={W} height={H} fill="url(#flg)" />
        <circle cx={cx} cy={cy} r={200} fill="rgba(255,240,200,.10)" />
      </g>
    );
  },
  // haz de reflector que barre (torres de vigilancia, tejados)
  searchlight_sweep: (a, t) => {
    const ang = -60 + 120 * (0.5 + 0.5 * Math.sin((t - a.at) * 0.9));
    const ox = (a.x ?? 0.85) * W, oy = (a.y ?? 0.18) * H;
    return (
      <g transform={`rotate(${ang} ${ox} ${oy})`} opacity={live(t, a) ? 1 : 0}>
        <polygon points={`${ox},${oy} ${ox - 240},${oy + 2000} ${ox + 240},${oy + 2000}`} fill="rgba(235,240,255,.13)" />
        <polygon points={`${ox},${oy} ${ox - 90},${oy + 2000} ${ox + 90},${oy + 2000}`} fill="rgba(235,240,255,.1)" />
      </g>
    );
  },
  // pista iluminada: círculo de luz que aísla el objeto clave
  // se enciende una luz (la escena pasa de casi negra a iluminada)
  light_on: (a, t) => {
    const flick = t - a.at < 0.35 ? (Math.sin((t - a.at) * 80) > 0 ? 0.2 : 0.75) : 0;
    const dark = t < a.at ? 0.78 : flick;
    return <rect width={W} height={H} fill="#000" opacity={dark} />;
  },
  // la luz se apaga (final abierto, desaparición)
  light_off: (a, t) => {
    const p = prog(t, a, a.dur ?? 1.2);
    return <rect width={W} height={H} fill="#000" opacity={0.85 * Easing.in(Easing.quad)(p)} />;
  },
  // reloj de pared que avanza (paso del tiempo, cuenta atrás)
  clock_spin: (a, t) => {
    const p = prog(t, a, a.dur ?? 2);
    const cx = (a.x ?? 0.78) * W, cy = (a.y ?? 0.24) * H;
    return (
      <g transform={`translate(${cx} ${cy})`} opacity={clamp01((t - a.at) * 4)}>
        <circle r={90} fill="#efe7d2" stroke={INK} strokeWidth={9} />
        {Array.from({ length: 12 }).map((_, i) => <rect key={i} x={-3} y={-82} width={6} height={14} fill={INK} transform={`rotate(${i * 30})`} />)}
        <rect x={-4} y={-50} width={8} height={54} fill={INK} transform={`rotate(${p * 360})`} />
        <rect x={-3} y={-72} width={6} height={76} fill="#7d2f2a" transform={`rotate(${p * 360 * 12})`} />
      </g>
    );
  },
  // objetos que caen y se quedan en el suelo (herramientas, llaves, una bolsa)
  object_drop: (a, t) => {
    const p = prog(t, a, 0.5);
    const bounce = p < 1 ? -Math.abs(Math.sin(p * Math.PI * 1.5)) * (1 - p) * 120 : 0;
    const cx = (a.x ?? 0.4) * W, cy = (a.y ?? 0.8) * H - (1 - Math.min(1, p * 1.6)) * 260 + bounce;
    if (!live(t, a)) return null;
    const k = a.kind ?? "tools";
    return (
      <g transform={`translate(${cx} ${cy})`}>
        <ellipse cx={0} cy={18} rx={110} ry={14} fill="rgba(0,0,0,.4)" />
        {k === "tools" && <g stroke={INK} strokeWidth={4}><rect x={-90} y={-6} width={130} height={14} rx={6} fill="#8a8f96" transform="rotate(-12)" />
          <rect x={-20} y={-18} width={110} height={10} rx={5} fill="#b9bcc0" transform="rotate(18)" /><circle cx={-70} cy={8} r={14} fill="#6f5233" /></g>}
        {k === "keys" && <g stroke={INK} strokeWidth={4} fill="#c9a24f"><circle cx={-20} cy={0} r={22} fill="none" strokeWidth={8} stroke="#c9a24f" /><rect x={0} y={-6} width={70} height={12} rx={4} /></g>}
        {k === "bag" && <g stroke={INK} strokeWidth={5}><path d="M -80 10 Q -90 -90 0 -100 Q 90 -90 80 10 Z" fill="#6b5a3a" /><path d="M -30 -100 Q 0 -140 30 -100" fill="none" /></g>}
        {k === "cash" && <g stroke={INK} strokeWidth={3}>{[0, 1, 2].map((i) => <rect key={i} x={-70 + i * 10} y={-10 - i * 14} width={140} height={16} fill="#a9b996" />)}</g>}
      </g>
    );
  },
};

/* ------------------------------------- acciones gráficas (pantalla): documentos, fotos, mapas, fechas */
const SCREEN: Record<string, (a: Action, t: number) => React.ReactNode> = {
  ink_morph: (a,t) => <MorphInk2D time={t} at={a.at} duration={a.dur ?? 1.2} x={a.x} y={a.y}/>,
  document_slide: (a, t) => {
    const p = Easing.out(Easing.cubic)(prog(t, a, 0.7));
    if (!live(t, a)) return null;
    return (
      <g transform={`translate(${W * 0.58 + (1 - p) * 700} ${H * 0.6}) rotate(${-6 + (1 - p) * 14})`}>
        <rect x={-230} y={-300} width={460} height={600} fill="#efe8d6" stroke={INK} strokeWidth={6} />
        <rect x={-190} y={-260} width={260} height={26} fill="#3a3a3a" />
        {Array.from({ length: 11 }).map((_, i) => <rect key={i} x={-190} y={-200 + i * 40} width={i % 4 === 3 ? 220 : 380} height={12} fill="#8d877a" />)}
        <rect x={60} y={170} width={130} height={70} fill="none" stroke="#a8261c" strokeWidth={6} transform="rotate(-8 125 205)" opacity={clamp01((t - a.at - 0.7) * 3)} />
      </g>
    );
  },
  letter_unfold: (a, t) => {
    const p = Easing.out(Easing.cubic)(prog(t, a, 1.0));
    if (!live(t, a)) return null;
    return (
      <g transform={`translate(${W * 0.5} ${H * 0.6}) rotate(-3)`}>
        <rect x={-260} y={-330} width={520} height={660 * (0.33 + 0.67 * p)} fill="#efe8d6" stroke={INK} strokeWidth={6} />
        {[1, 2].map((i) => <line key={i} x1={-260} y1={-330 + 220 * i * (0.33 + 0.67 * p)} x2={260} y2={-330 + 220 * i * (0.33 + 0.67 * p)} stroke="rgba(0,0,0,.18)" strokeWidth={4} />)}
        {Array.from({ length: 10 }).map((_, i) => (
          <path key={i} d={`M -200 ${-270 + i * 56} q 100 ${i % 2 ? 8 : -8} 200 0 t 190 0`} stroke="#5a5448" strokeWidth={5} fill="none"
            opacity={p > i / 10 ? 0.6 : 0} />
        ))}
      </g>
    );
  },
  photo_drop: (a, t) => {
    const p = Easing.out(Easing.back(1.4))(prog(t, a, 0.6));
    if (!live(t, a)) return null;
    return (
      <g transform={`translate(${(a.x ?? 0.72) * W} ${(a.y ?? 0.3) * H}) rotate(${8 - 4 * p}) scale(${(1.25 - 0.25 * p) * 0.72})`} opacity={clamp01(p * 2)}>
        <rect x={-180} y={-220} width={360} height={430} fill="#f4f1ea" stroke={INK} strokeWidth={5} />
        <rect x={-150} y={-190} width={300} height={300} fill="#3a3f45" />
        <circle cx={0} cy={-60} r={60} fill="#20242a" /><path d="M -110 110 Q 0 -10 110 110 Z" fill="#20242a" />
      </g>
    );
  },
  newspaper_spin: (a, t) => {
    const p = Easing.out(Easing.cubic)(prog(t, a, 0.9));
    if (!live(t, a)) return null;
    return (
      <g transform={`translate(${W / 2} ${H * 0.58}) rotate(${(1 - p) * 540 - 4}) scale(${0.15 + 0.85 * p})`}>
        <rect x={-340} y={-440} width={680} height={880} fill="#ecead8" stroke={INK} strokeWidth={6} />
        <rect x={-300} y={-400} width={600} height={70} fill="#2b2b2b" />
        <rect x={-300} y={-310} width={600} height={24} fill="#5a5a55" /><rect x={-300} y={-272} width={420} height={24} fill="#5a5a55" />
        <rect x={-300} y={-220} width={280} height={240} fill="#b9b6a6" />
        {Array.from({ length: 22 }).map((_, i) => <rect key={i} x={i < 10 ? 0 : -300 + Math.floor((i - 10) / 6) * 205} y={i < 10 ? -220 + i * 24 : 50 + ((i - 10) % 6) * 24} width={i < 10 ? 300 : 185} height={10} fill="#9a978a" />)}
      </g>
    );
  },
  map_pin: (a, t) => {
    const p = Easing.out(Easing.back(2))(prog(t, a, 0.5));
    if (!live(t, a)) return null;
    const cx = (a.x ?? 0.5) * W, cy = (a.y ?? 0.55) * H;
    return (
      <g>
        <circle cx={cx} cy={cy} r={40 + 90 * prog(t, a, 1.2)} fill="none" stroke="#c8372d" strokeWidth={5} opacity={1 - prog(t, a, 1.2)} />
        <g transform={`translate(${cx} ${cy - (1 - p) * 120}) scale(${p})`}>
          <path d="M 0 0 C -30 -40 -36 -70 0 -90 C 36 -70 30 -40 0 0 Z" fill="#c8372d" stroke={INK} strokeWidth={5} />
          <circle cx={0} cy={-62} r={13} fill="#f4f1ea" />
        </g>
      </g>
    );
  },
  connect_line: (a, t) => {
    const p = Easing.inOut(Easing.cubic)(prog(t, a, 0.9));
    if (!live(t, a)) return null;
    const x1 = (a.x ?? 0.25) * W, y1 = (a.y ?? 0.45) * H, x2 = (a.x2 ?? 0.75) * W, y2 = (a.y2 ?? 0.7) * H;
    return (
      <g>
        {[[x1, y1], [x2, y2]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={16} fill="#c8372d" stroke={INK} strokeWidth={4} opacity={i === 0 || p > 0.95 ? 1 : 0} />)}
        <line x1={x1} y1={y1} x2={x1 + (x2 - x1) * p} y2={y1 + (y2 - y1) * p} stroke="#c8372d" strokeWidth={7} strokeLinecap="round" />
      </g>
    );
  },
  // Explicit, claim-backed crime-document inserts. Never invent real cipher text.
  rotary_dial: (a, t) => {
    if (!live(t, a)) return null;
    const p = Easing.out(Easing.cubic)(prog(t, a, .65));
    return <g transform={"translate("+ (W*.63) +" "+(H*.47)+") scale("+(.65+.35*p)+")"} opacity={clamp01(p*3)}>
      <path d="M -215 100 L -185 -125 Q 0 -240 185 -125 L 215 100 Z" fill="#24282b" stroke={INK} strokeWidth={9}/>
      <circle cy={-8} r={145} fill="#d1c5a6" stroke={INK} strokeWidth={10}/>
      <g transform={"rotate("+(-55*(1-p))+" 0 -8)"}>
        {Array.from({length:10}).map((_,i)=>{
          const th=(i/10)*Math.PI*2;
          return <circle key={i} cx={Math.sin(th)*101} cy={-8-Math.cos(th)*101}
            r={19} fill="#343739" stroke="#f1dfbb" strokeWidth={6}/>;
        })}
      </g>
      <circle cy={-8} r={28} fill="#484c50" stroke={INK} strokeWidth={4}/>
      <path d="M -200 -148 Q 0 -230 200 -148" stroke="#1b1c1e" strokeWidth={30} fill="none" strokeLinecap="round"/>
    </g>;
  },
  cipher_reveal: (a,t) => {
    if (!live(t,a)) return null;
    const p=Easing.out(Easing.cubic)(prog(t,a,1.35));
    return <g transform={"translate("+W*.5+" "+H*.45+") rotate(-3)"}>
      <rect x={-295} y={-300} width={590} height={600} fill="#eee6d4" stroke={INK} strokeWidth={8}/>
      <rect x={-250} y={-252} width={305} height={18} fill="#716b60"/>
      {Array.from({length:6}).map((_,row)=>Array.from({length:8}).map((_,col)=>{
        const k=row*8+col, x=-241+col*69, y=-167+row*72;
        return <g key={k} transform={"translate("+x+" "+y+")"} opacity={p>k/48?1:0}>
          {k%3===0?<circle r={15} fill="none" stroke="#4d4a43" strokeWidth={6}/>:
           k%3===1?<path d="M -17 13 L 0 -17 L 17 13 Z" stroke="#4d4a43" strokeWidth={5} fill="none"/>:
           <path d="M -15 -15 L 15 15 M 15 -15 L -15 15" stroke="#4d4a43" strokeWidth={5}/>}
        </g>;
      }))}
    </g>;
  },
  evidence_seal: (a,t) => {
    if (!live(t,a)) return null;
    const p=Easing.out(Easing.cubic)(prog(t,a,.85));
    return <g transform={"translate("+W*.58+" "+H*.5+")"} opacity={clamp01(p*4)}>
      <rect x={-225} y={-260} width={450} height={480} rx={18} fill="#d6e1dc" fillOpacity={.88} stroke="#464a48" strokeWidth={7}/>
      <rect x={-180} y={-125} width={360} height={160} fill="#f4f0e4" stroke="#4b4c48" strokeWidth={5}/>
      {[0,1,2].map(i=><line key={i} x1={-135} y1={-80+i*48} x2={110} y2={-80+i*48} stroke="#8a8b81" strokeWidth={7}/>)}
      <rect x={-225} y={-260} width={450*p} height={30} fill="#d0a84c" />
      <rect x={-225} y={-260} width={450} height={30} fill="none" stroke={INK} strokeWidth={5}/>
    </g>;
  },
  date_stamp: (a, t) => {
    if (!a.text || !live(t, a)) return null;
    const p = prog(t, a, 0.25);
    return (
      <g transform={`translate(${W / 2} ${H * 0.36}) rotate(-7) scale(${1.8 - 0.8 * Easing.out(Easing.cubic)(p)})`} opacity={clamp01(p * 3)}>
        <rect x={-300} y={-70} width={600} height={140} rx={10} fill="none" stroke="#c8372d" strokeWidth={10} />
        <text x={0} y={22} textAnchor="middle" fontFamily="DejaVu Sans Mono, monospace" fontWeight={700} fontSize={64} fill="#c8372d" letterSpacing={4}>{a.text.toUpperCase().slice(0, 16)}</text>
      </g>
    );
  },
};

/* ------------------------------------------------------------------ ambiente */
const AMBIENT: Record<string, (t: number) => React.ReactNode> = {
  rain: (t) => <g>{Array.from({ length: 90 }).map((_, i) => {
    const x = (i * 97) % W, y = (i * 211 + t * 1300) % H;
    return <line key={i} x1={x} y1={y} x2={x - 9} y2={y + 48} stroke="rgba(200,212,232,.28)" strokeWidth={2} />;
  })}</g>,
  fog_drift: (t) => <g opacity={0.5}>{[0, 1, 2].map((i) => (
    <ellipse key={i} cx={((t * (18 + i * 9) + i * 400) % (W + 900)) - 450} cy={H * (0.55 + i * 0.12)} rx={620} ry={110} fill="rgba(200,206,216,.16)" />
  ))}</g>,
  smoke: (t) => <g>{Array.from({ length: 8 }).map((_, i) => {
    const k = ((t * 0.35 + i / 8) % 1);
    return <circle key={i} cx={W * 0.32 + Math.sin(k * 6 + i) * 40 * k} cy={H * 0.62 - k * 520} r={20 + 70 * k} fill="rgba(210,210,215,.10)" opacity={1 - k} />;
  })}</g>,
  water_shimmer: (t) => <g>{Array.from({ length: 26 }).map((_, i) => {
    const x = ((i * 137 + t * (30 + (i % 5) * 8)) % (W + 200)) - 100, y = H * 0.74 + (i % 9) * 46;
    return <path key={i} d={`M ${x} ${y} q 40 -10 80 0`} stroke="rgba(220,235,255,.32)" strokeWidth={4} fill="none" />;
  })}</g>,
  blinds_shadow: (t) => <g transform={`translate(${-120 + Math.sin(t * 0.25) * 40} 0) skewX(-18)`} opacity={0.35}>
    {Array.from({ length: 12 }).map((_, i) => <rect key={i} x={260} y={300 + i * 90} width={900} height={38} fill="#000" />)}</g>,
  car_lights: (t) => {
    const c = (t % 6) / 6;
    return <polygon points={`${-400 + c * 2200},0 ${-100 + c * 2200},0 ${200 + c * 2200},${H} ${-700 + c * 2200},${H}`} fill="rgba(255,236,190,.10)" />;
  },
  flicker: (t) => (Math.sin(t * 13.1) * Math.sin(t * 3.7) > 0.93 ? <rect width={W} height={H} fill="rgba(0,0,0,.4)" /> : null),
  embers: (t) => <g>{Array.from({ length: 20 }).map((_, i) => {
    const k = ((t * 0.2 + i / 20) % 1);
    return <circle key={i} cx={(i * 53) % W + Math.sin(t + i) * 20} cy={H - k * H} r={2.5} fill="#ffb066" opacity={0.6 * (1 - k)} />;
  })}</g>,
};

/** Resolve explicitly linked moving actors using the SAME position function as
 * their drawing. Unresolved or unsupported links do not produce a ring. */
const trackedHighlight = (a: Action, actions: Action[], t: number): Action | null => {
  if (a.type !== "evidence_highlight" || a.follow_action == null) return a;
  if (!Number.isInteger(a.follow_action) || a.follow_action < 0 || a.follow_action >= actions.length) return null;
  const rawFollowed = actions[a.follow_action];
  if (!rawFollowed || rawFollowed === a) return null;
  // An evidence ring must follow the same corrected walk action that the
  // renderer draws after the pickup→carry handoff.
  const followed = rawFollowed.type === "actor_walk" && rawFollowed.handoff_from != null
    ? linkedCarry(rawFollowed, actions) : rawFollowed;
  if (!followed) return null;
  // A precise sub-part needs a supported joint anchor. Never circle the torso
  // or the object center if the requested detail itself cannot be resolved.
  if (a.target_part && !(a.target_part === "hand" &&
      ((followed.type === "actor_walk" && followed.carry) || followed.type === "actor_take"))) {
    return null;
  }
  if (a.target_part === "hand" && followed.type === "actor_take") {
    // Only show the near-hand highlight after the arm has reached the object,
    // never during the initial approach where the palm is elsewhere.
    const progress = (t - followed.at) / Math.max(followed.dur ?? 4, .001);
    if (progress < .32) return null;
    const hand = takenGripAt(followed, t);
    return {...a, x: hand[0] / W, y: hand[1] / H, radius: a.radius ?? 34};
  }
  // A sourced piece of evidence has its own moving center. Track that object,
  // not the actor's torso, and remove its outline when concealed.
  if (followed.type === "actor_take") {
    const [x, y] = takenObjectAt(followed, t);
    const [hw, hh] = objDim(followed);
    return {...a, x: x / W, y: y / H,
      radius: a.radius ?? Math.max(65, Math.min(360, Math.hypot(hw, hh) * 1.15))};
  }
  if (followed.type === "actor_stash") {
    const pos = stashObjectAt(followed, t);
    if (!pos) return null;
    const [hw, hh] = objDim(followed);
    return {...a, x: pos[0] / W, y: pos[1] / H,
      radius: a.radius ?? Math.max(65, Math.min(360, Math.hypot(hw, hh) * .95))};
  }
  if (followed.type === "actor_walk") {
    // The hand detail is only valid if the actor really carries an object.
    // Otherwise do not draw a guess over a walking person's arm.
    if (a.target_part === "hand") {
      const hand = carriedHandAt(followed, t);
      return hand ? {...a, x: hand[0] / W, y: hand[1] / H, radius: a.radius ?? 34} : null;
    }
    const px = actorWalkX(followed, t), scale = followed.scale ?? .95;
    if (followed.carry) {
      const face = (followed.x2 ?? .8) >= (followed.x ?? .2) ? 1 : -1;
      const [hw, hh] = objDim(followed);
      return {...a,
        x: (px + face * 78 * scale) / W,
        y: ((followed.y ?? .8) * H - 300 * scale) / H,
        radius: a.radius ?? Math.max(65, Math.min(360, Math.hypot(hw, hh) * .95 * scale))};
    }
    return {...a, x: px / W,
      y: Math.max(0, Math.min(1, (followed.y ?? .8) - .19 * scale)),
      radius: a.radius ?? 170 * scale};
  }
  if (followed.type.startsWith("actor_") && followed.x != null && followed.y != null) {
    return {...a, x: followed.x,
      y: Math.max(0, Math.min(1, followed.y - .19 * (followed.scale ?? 1))),
      radius: a.radius ?? 170 * (followed.scale ?? 1)};
  }
  return null;
};

/** Render documentary annotations on the final screen, not inside furniture
 * or actor camera groups. Projecting the world-space target through its own
 * layer's exact camera matrix prevents offset rings during zoom/pan/parallax. */
export const EvidenceHighlights: React.FC<{
  anim?: Animation | null;
  t: number;
  project: (x: number, y: number, layer: "back" | "mid" | "front") => [number, number, number];
}> = ({anim, t, project}) => {
  const actions = resolveContinuity(anim?.actions ?? []);
  const marks = actions.flatMap((a, i) => {
    // A persisted ring with no verified evidence target is never rendered.
    if (a.type !== "evidence_highlight" || a.evidence_verified !== true || !a.target_type || t < a.at) return [];
    const resolved = trackedHighlight(a, actions, t);
    if (!resolved || resolved.x == null || resolved.y == null
      || !Number.isFinite(resolved.x) || !Number.isFinite(resolved.y)) return [];
    // Linked actors and carried items belong to the actor camera layer.
    // Static props use the layer they were composed on.
    const layer = resolved.follow_action != null ? "front"
      : resolved.target_layer === "wall" || resolved.target_layer === "back" ? "back"
      : resolved.target_layer === "mid" ? "mid" : "front";
    const [cx, cy, zoom] = project(resolved.x * W, resolved.y * H, layer);
    const progress = Easing.out(Easing.cubic)(clamp01((t - a.at) / .8));
    const radius = Math.max(resolved.target_part ? 24 : 60, Math.min(450, resolved.radius ?? 200)) * zoom
      * (1.16 - .16 * progress);
    if (!Number.isFinite(cx) || !Number.isFinite(cy) || !Number.isFinite(radius)) return [];
    return [{i, cx, cy, radius, progress}];
  });
  if (!marks.length) return null;
  return <svg width={W} height={H} style={{position:"absolute",inset:0,pointerEvents:"none"}}>
    <defs>{marks.map(m => <mask key={m.i} id={`orynax-focus-${m.i}`}>
      <rect width={W} height={H} fill="white"/>
      <circle cx={m.cx} cy={m.cy} r={m.radius} fill="black"/>
    </mask>)}</defs>
    {marks.map(m => <g key={m.i} opacity={m.progress}>
      <rect width={W} height={H} fill="rgba(0,0,0,.45)" mask={`url(#orynax-focus-${m.i})`}/>
      <circle cx={m.cx} cy={m.cy} r={m.radius+8} fill="none" stroke="#c8372d"
        strokeWidth={6} strokeDasharray={`${2*Math.PI*(m.radius+8)*m.progress} 9999`}/>
    </g>)}
  </svg>;
};

/** Connect unambiguous pickup→carry pairs within the SAME shot automatically.
 * Never guess an identity or carry state: both actions must name the same item
 * and actor, occur consecutively in time, and share the same camera layer.
 * When anything is ambiguous, leave the storyboard untouched. */
const resolveContinuity = (actions: Action[]): Action[] => actions.map((walk, index) => {
  if (walk.type !== "actor_walk" || !walk.carry || walk.handoff_from != null
      || !walk.kind || walk.seed == null || typeof walk.look !== "string") return walk;
  const candidates = actions.map((take, i) => ({take, i})).filter(({take, i}) => {
    if (i === index || take.type !== "actor_take" || take.seed !== walk.seed
        || take.look !== walk.look || take.kind !== walk.kind
        || (take.layer ?? "fg") !== (walk.layer ?? "fg")) return false;
    const finish = take.at + (take.dur ?? 4);
    // Tight gap: avoid joining unrelated actions or scenes across an edit.
    if (finish > walk.at + .02 || walk.at - finish > .75) return false;
    // Library props with the same generic kind still need the same asset.
    if (walk.kind === "lib" && (!walk.asset_file || take.asset_file !== walk.asset_file)) return false;
    return true;
  });
  if (candidates.length !== 1) return walk;
  // Do not assign one picked-up object to two different walks.
  const contenderCount = actions.filter((other) => other.type === "actor_walk" && other.carry
    && other.kind === walk.kind && other.seed === walk.seed && other.look === walk.look
    && (other.layer ?? "fg") === (walk.layer ?? "fg")
    && other.at >= walk.at - .02 && other.at <= walk.at + .75).length;
  if (contenderCount !== 1) return walk;
  const link = {...walk, handoff_from: candidates[0].i};
  // Keep the explicit handoff's stronger orientation/geometry safeguards.
  return linkedCarry(link, actions) ? link : walk;
});

/** Only explicitly linked actions inside one shot can hand off a prop.
 * Independent storyboards/scenes never inherit positions or hidden objects. */
const linkedCarry = (walk: Action, actions: Action[]): Action | null => {
  if (walk.type !== "actor_walk" || walk.handoff_from == null) return walk;
  const index = walk.handoff_from;
  if (!Number.isInteger(index) || index < 0 || index >= actions.length) return null;
  const take = actions[index];
  if (!take || take.type !== "actor_take" || !walk.carry || take.at >= walk.at
      || (take.kind && walk.kind && take.kind !== walk.kind)
      || (take.cast_id && walk.cast_id && take.cast_id !== walk.cast_id)) return null;
  const end = takeState(take, walk.at);
  // The referenced pickup must have completed before walking starts.
  if (end.u < .98) return null;
  const [actorX, actorY] = takeActorAt(take, walk.at);
  const direction = (walk.x2 ?? .8) >= actorX / W ? 1 : -1;
  if (take.face != null && take.face !== direction) return null;
  return {...walk, kind: take.kind ?? walk.kind, portrait: take.portrait ?? walk.portrait,
    asset_file: take.asset_file ?? walk.asset_file,
    asset_w: take.asset_w ?? walk.asset_w, asset_h: take.asset_h ?? walk.asset_h,
    x: actorX / W, y: actorY / H, handoff_obj_x: end.fx, handoff_obj_y: end.fy,
    handoff_rot: end.rot * direction, handoff_at: walk.at};
};

export const WorldActions: React.FC<{ anim?: Animation | null; t: number; layer?: "bg" | "fg" | "front" }> = ({ anim, t, layer }) => {
  const actions = resolveContinuity(anim?.actions ?? []);
  return <g>{actions.map((a, i) => {
    if (!WORLD[a.type] || (layer ? (a.layer ?? "fg") !== layer : a.layer === "front")) return null;
    // The pickup owns the prop until the linked walk begins, then disappears.
    if (a.type === "actor_take" && actions.some(w => w.type === "actor_walk"
        && w.handoff_from === i && t >= w.at && linkedCarry(w, actions))) return null;
    if (a.type === "actor_walk" && a.handoff_from != null) {
      const handoff = linkedCarry(a, actions);
      if (!handoff || t < a.at) return null;
      return <g key={i}>{WORLD[a.type](handoff, t)}</g>;
    }
    const linked = trackedHighlight(a, actions, t);
    return linked ? <g key={i}>{WORLD[a.type](linked, t)}</g> : null;
  })}</g>;
};

export const ScreenActions: React.FC<{ anim?: Animation | null; t: number }> = ({ anim, t }) => {
  const acts = (anim?.actions ?? []).filter((a) => SCREEN[a.type]);
  const amb = (anim?.ambient ?? []).filter((k) => AMBIENT[k]);
  if (!acts.length && !amb.length) return null;
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      {amb.map((k) => <g key={k}>{AMBIENT[k](t)}</g>)}
      {acts.map((a, i) => <g key={i}>{SCREEN[a.type](a, t)}</g>)}
    </svg>
  );
};

export const ACTION_TYPES = { world: Object.keys(WORLD), screen: Object.keys(SCREEN), ambient: Object.keys(AMBIENT) };
