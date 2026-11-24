/**
 * Acciones con personaje (Actor) válidas en cualquier decorado: las posiciones (suelo, objeto, contenedor, mesa)
 * y los objetos llegan como parámetros desde video_engine/actor_director.py, no dependen del escenario.
 *
 * Principio: el objeto manda y las manos lo siguen. La trayectoria del objeto (cuadro, dinero, papeles, maletín,
 * tapa, auricular, pluma) define los puntos de agarre y los brazos llegan por cinemática inversa: mano y objeto
 * nunca se separan. Fases con anticipación y asentamiento. Todo determinista (función del tiempo).
 *
 * Campos comunes: x (posición del actor, 0–1), y (línea de suelo, 0–1), scale, face (1 mira a la derecha),
 * look (nombre de LOOKS u objeto Look), expr, seed. Los tiempos de los sonidos usan las mismas fórmulas en Python.
 */
import React from "react";
import { Easing, staticFile } from "remotion";
import { Actor, Expr, LOOKS, Look, Pose, kneelPose, sitPose, solve, standPose, walkPose } from "./Actor";
import { Portrait } from "./Sets2D";
import { cycleFromTravel, environmentTravel, gaitEnvelope } from "./HumanMotion";
import type { Action } from "./Living";

const W = 1080, H = 1920, INK = "#231c18";
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const seg = (u: number, a: number, b: number) => clamp01((u - a) / (b - a));
const io = Easing.inOut(Easing.cubic), out = Easing.out(Easing.cubic);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const STRIDE = 2 * 2 * 278 * Math.sin((22 * Math.PI) / 180);   // un ciclo completo de marcha (px, escala 1)

export type AA = Action & {
  look?: string | Look; expr?: Expr; carry?: boolean; amp?: number; scroll?: boolean; glance?: number; seed?: number;
  face?: 1 | -1; kind?: string; src?: "wall" | "surface"; ox?: number; oy?: number; container?: string; cx?: number; cy?: number;
  portrait?: string; era?: number; listener?: number; desk?: boolean;
  asset_file?: string; asset_w?: number; asset_h?: number;     // objeto de la biblioteca (assets/orynax)
};
export const lookOf = (a: AA): Look => (typeof a.look === "object" && a.look ? a.look : LOOKS[(a.look as string) ?? "worker_smock"] ?? LOOKS.worker_smock);
/** Pies en el suelo (red de seguridad del render; la regla completa está en stage_guard.py): nunca en la mitad superior. */
export const feetY = (y?: number) => Math.min(0.97, Math.max(0.6, y ?? 0.8)) * H;
export const P = (a: AA) => ({ x: Math.min(0.92, Math.max(0.08, a.x ?? 0.4)) * W, y: feetY(a.y), s: a.scale ?? 1, face: (a.face ?? 1) as 1 | -1, seed: a.seed ?? 3 });

/** Mirada viva: cambia de punto cada ~1,6 s (determinista por semilla). */
export const glanceAt = (t: number, seed: number): [number, number] => {
  const k = Math.floor((t + seed * 0.37) / 1.6);
  const r = (i: number) => ((Math.sin((k + seed) * 12.9898 + i * 78.233) * 43758.5453) % 1 + 1) % 1;
  return [0.2 + 0.8 * r(1), -0.4 + 0.6 * r(2)];
};

/* ------------------------------------------------------------------ objetos */
/** [medio ancho, distancia del centro a la base] de cada objeto tal como lo dibuja Prop: de aquí salen los agarres
 *  (dónde van las manos) y los apoyos (actor_director.OBJ_HALF). Un objeto nunca flota respecto a la mano. */
export const OBJ_DIM: Record<string, [number, number]> = {
  painting: [120, 90], gioconda: [100, 140], cash: [32, 8], papers: [38, 49], briefcase: [90, 60], bag: [80, 60], bundle: [60, 80],
};
export const objDim = (a: { kind?: string; portrait?: string; asset_w?: number; asset_h?: number }): [number, number] =>
  a.kind === "lib" && a.asset_w ? [a.asset_w / 2, (a.asset_h ?? a.asset_w) / 2]
    : a.kind === "painting" && a.portrait === "gioconda" ? OBJ_DIM.gioconda : OBJ_DIM[a.kind ?? "bundle"] ?? OBJ_DIM.bundle;

export const Prop: React.FC<{ kind: string; portrait?: string; file?: string; w?: number; h?: number }> = ({ kind, portrait, file, w = 160, h = 120 }) => {
  if (kind === "lib" && file) return <image href={staticFile(`orynax/${file}`)} x={-w / 2} y={-h / 2} width={w} height={h} />;
  if (kind === "painting") return portrait === "gioconda" ? <Portrait w={200} h={280} /> : (
    <g><rect x={-120} y={-90} width={240} height={180} fill="#8a6a2e" stroke={INK} strokeWidth={6} />
      <rect x={-104} y={-74} width={208} height={148} fill="#6f7d63" /><path d="M -104 30 Q -20 -10 104 20 L 104 74 L -104 74 Z" fill="#4a4230" />
      <circle cx={50} cy={-34} r={18} fill="#e1c68a" /></g>);
  // tamaños reales respecto a un personaje de ~560 px (≈ 1,75 m): fajo de billetes ≈ 19 cm, folio ≈ 23×30 cm
  if (kind === "cash") return (
    <g>{[0, 1, 2, 3].map((i) => <g key={i} transform={`translate(${-3 + i * 2} ${-i * 5})`}><rect x={-30} y={-7} width={60} height={14} fill="#9fb48a" stroke={INK} strokeWidth={2.5} />
      <rect x={-8} y={-7} width={10} height={14} fill="#d8c88a" stroke={INK} strokeWidth={1.5} /></g>)}</g>);
  if (kind === "papers") return (
    <g><rect x={-37} y={-48} width={74} height={96} fill="#efe8d6" stroke={INK} strokeWidth={3} transform="rotate(-6)" />
      <rect x={-37} y={-48} width={74} height={96} fill="#f6f1e4" stroke={INK} strokeWidth={3} />
      {Array.from({ length: 6 }).map((_, i) => <rect key={i} x={-28} y={-36 + i * 12} width={i % 3 === 2 ? 34 : 56} height={4} fill="#8d877a" />)}</g>);
  if (kind === "briefcase") return (
    <g><rect x={-90} y={-60} width={180} height={120} rx={10} fill="#4a2e1c" stroke={INK} strokeWidth={6} />
      <path d="M -28 -60 L -28 -82 L 28 -82 L 28 -60" fill="none" stroke={INK} strokeWidth={8} /><rect x={-14} y={-12} width={28} height={16} fill="#c9a24f" /></g>);
  if (kind === "bag") return <g><path d="M -80 60 Q -96 -40 0 -60 Q 96 -40 80 60 Z" fill="#7a6648" stroke={INK} strokeWidth={6} /><path d="M -30 -58 Q 0 -96 30 -58" fill="none" stroke={INK} strokeWidth={6} /></g>;
  return (   // bulto envuelto en tela: tono oscuro, pliegues y cordel para que se lea sobre cualquier ropa
    <g><rect x={-60} y={-80} width={120} height={160} rx={12} fill="#9a8a6a" stroke={INK} strokeWidth={6} />
      <path d="M -60 -8 Q 0 10 60 -14 M -18 -80 Q -4 0 -16 80 M 30 -80 Q 40 -20 28 40" stroke="#6e6048" strokeWidth={5} fill="none" />
      <path d="M -62 20 L 62 14 M -4 -82 L 4 82" stroke="#3a2a1a" strokeWidth={6} fill="none" /></g>);
};

/* ------------------------------------------------------------------ en reposo, con vida */
function actorIdle(a: AA, t: number) {
  const { x, y, s, face, seed } = P(a);
  const shift = Math.sin(t * 0.8 + seed) * 4;
  // Neutral idle is restrained and asynchronous across characters.
  const tension = a.expr==="nervous" ? .8 : a.expr==="focused" ? .35 : 0;
  const wave = Math.sin(t*1.1+seed);
  const pose = standPose(t+seed*.27,[{ang:[6+5*tension,12+8*tension]},{ang:[-4+3*wave,14+9*tension]}]);
  pose.hipX = shift;
  pose.lean += 4*tension;
  pose.head=(pose.head??0)+2*wave;
  return <Actor pose={pose} look={lookOf(a)} expr={a.expr ?? "neutral"} gaze={glanceAt(t, seed)} t={t} seed={seed} x={x} y={y} s={s} face={face} />;
}

/* ------------------------------------------------------------------ caminar */
export function walkScroll(a: AA, t: number) {
  if (!a.scroll) return 0;
  // Use the very same rendered translation as the walking actor.
  // Previously scenery scrolled at a fixed stride-rate even after the actor
  // reached x2, making corridors slide under stationary feet.
  return environmentTravel(actorWalkX(a, t), (a.x ?? 0.3) * W);
}
/** Shared position resolver for the actor and any object-locked highlight.
 * Keep this formula identical to the actual rendered horizontal motion. */
export function actorWalkX(a: AA, t: number): number {
  const period = a.period ?? 1.05;
  const scale = a.scale ?? 0.95;
  const amplitude = a.amp ?? 1;
  const direction = (a.x2 ?? 0.8) >= (a.x ?? 0.2) ? 1 : -1;
  if (a.scroll) {
    return lerp(a.x ?? 0.3, a.x2 ?? 0.5, clamp01((t - a.at) / Math.max(a.dur ?? 4, 0.001))) * W;
  }
  const speed = STRIDE * scale * amplitude / Math.max(period, 0.001);
  const current = (a.x ?? 0.2) * W + direction * speed * Math.max(0, t - a.at);
  const stop = (a.x2 ?? (direction > 0 ? 1.3 : -0.3)) * W;
  return direction > 0 ? Math.min(current, stop) : Math.max(current, stop);
}
/** One geometric hand anchor shared by inverse-kinematics and annotations.
 * Coordinates are actor-local and include the prop's -8° tilt. */
const propGripLocal = (px: number, py: number): [number, number] => {
  const angle = -8 * Math.PI / 180;
  return [78 + (px * Math.cos(angle) - py * Math.sin(angle)) * .8,
          -300 + (px * Math.sin(angle) + py * Math.cos(angle)) * .8 + 6];
};
export const carriedGripLocal = (a: AA): [number, number] => {
  const [hw, hb] = objDim(a);
  return propGripLocal(Math.min(hw, 18), hb);
};
// Single frame-state for prop artwork, both palm targets and evidence tracking.
function carryFrame(a: AA, t: number) {
  const s = a.scale ?? .95, x = actorWalkX(a,t);
  const dir = (a.x2 ?? .8) >= (a.x ?? .2) ? 1 : -1;
  const linked = a.handoff_obj_x != null && a.handoff_obj_y != null && a.handoff_at != null;
  const k = linked ? io(seg(t,a.handoff_at!,a.handoff_at!+.65)) : 1;
  const px = lerp(linked ? dir*(a.handoff_obj_x!-x)/s : 78,78,k);
  const py = lerp(linked ? (a.handoff_obj_y!-feetY(a.y))/s : -300,-300,k);
  const angle = lerp(a.handoff_rot ?? -8,-8,k);
  const size = lerp(linked ? 1/s : .8,.8,k);
  const radians = angle*Math.PI/180;
  const [hw,hb]=objDim(a);
  // At the transition retain the exact pickup contact points, then slide
  // the hands onto the normal carry support points without a jump.
  const from = (near:boolean): [number,number] => {
    const gh=a.kind==="painting"?(a.portrait==="gioconda"?50:40):10;
    return [-dir*(near?Math.max(0,hw-6):Math.min(hw*.35,42)),gh*(near?1:.6)];
  };
  const grip = (near:boolean): [number,number] => {
    const [gx,gy]=from(near);
    const targetX=near?Math.min(hw,18):-Math.min(hw*.7,65);
    // Pickup artwork is unmirrored. Carry artwork remains unmirrored
    // while its local pose and grip targets are mirrored together.
    const u=lerp(dir*gx,targetX,k), v=lerp(gy,hb,k);
    return [px+size*(u*Math.cos(radians)-v*Math.sin(radians)),
            py+size*(u*Math.sin(radians)+v*Math.cos(radians))+6*k];
  };
  return {px,py,angle,size,near:grip(true),far:grip(false),k,dir};
}
export const carriedHandAt = (a: AA, t: number): [number, number] | null => {
  if (!a.carry) return null;
  const dir = (a.x2 ?? .8) >= (a.x ?? .2) ? 1 : -1;
  const scale = a.scale ?? .95;
  const [hx, hy] = carryFrame(a,t).near;
  return [actorWalkX(a, t) + dir * scale * hx, feetY(a.y) + scale * hy];
};
function actorWalk(a: AA, t: number) {
  const per = a.period ?? 1.05, s = a.scale ?? 0.95, amp = a.amp ?? 1, seed = a.seed ?? 3;
  const moving = t >= a.at;
  const finished = a.scroll && t >= a.at + (a.dur ?? 4);
  // Scroll walks use an authored distance/duration, NOT the physical
  // stride speed used by normal walks. Advance foot phase from real travel
  // so legs and root motion cannot disagree about travelled distance.
  const ph = moving ? (a.scroll
    ? cycleFromTravel(actorWalkX(a, t), (a.x ?? 0.3) * W, STRIDE * Math.max(0.1, s) * Math.max(0.35, amp))
    : (t - a.at) / per) : 0;
  const dir = (a.x2 ?? 0.8) >= (a.x ?? 0.2) ? 1 : -1;
  const x = actorWalkX(a, t);
  const stopX = (a.x2 ?? (dir > 0 ? 1.3 : -0.3)) * W;
  const arrived = !a.scroll && Math.abs(x - stopX) < 0.001;
  const base = walkPose(ph % 1, { carry: a.carry, nervous: a.expr === "nervous" });
  // con carga, la mano cercana sujeta el bulto por debajo SIEMPRE (parado o andando): sin saltos entre fotogramas
  const [hw, hb] = objDim(a);
  // The illustrated prop is rotated by -8 degrees. Transform the palm targets
  // through that SAME rotation rather than using an unrotated approximation.
  // This keeps both palms on the object's actual edges during every stride.
  const grip = carriedGripLocal(a);
  const twoHanded = Boolean(a.carry) && (hw >= 65 || hb >= 65);
  const support = propGripLocal(-Math.min(hw * 0.7, 65), hb);
  const carryingArms: Pose["arms"] = twoHanded
    ? [{ ik: support, bend: 1 }, { ik: grip, bend: 1 }]
    : [{ ang: [8, 18] }, { ik: grip, bend: 1 }];
  // Ease the locomotion cycle into and out of the standing pose.
  // Do not teleport the knees/arms to idle at the exact arrival frame.
  const motionEnd = a.scroll ? a.at + (a.dur ?? 4)
    : a.at + Math.abs(stopX - (a.x ?? 0.2) * W) * per / (STRIDE * Math.max(0.1, s) * Math.max(0.1, amp));
  // A collision repair may reduce an authored walk to a stationary pose.
  // Never animate a stride in place; short remaining routes use smaller steps.
  const travel = Math.abs(stopX - (a.x ?? (a.scroll ? .3 : .2)) * W);
  const strideWeight = Math.min(1, travel / Math.max(1, STRIDE * s * Math.max(.1, amp)));
  const gait = arrived || !moving || finished || travel < 1 ? 0
    : gaitEnvelope(t, a.at, motionEnd) * strideWeight;
  const idle = standPose(t, a.carry ? carryingArms : undefined);
  const legs = base.legs.map(([th, kn], i) => [
    lerp(idle.legs[i][0], th * amp, gait),
    lerp(idle.legs[i][1], kn * (0.6 + 0.4 * amp), gait),
  ]) as Pose["legs"];
  const arms: Pose["arms"] = a.carry ? carryingArms : base.arms.map((arm, i) => {
    const rest = idle.arms[i];
    if ("ang" in arm && "ang" in rest) return { ang: [
      lerp(rest.ang[0], arm.ang[0], gait), lerp(rest.ang[1], arm.ang[1], gait),
    ] };
    return arm;
  }) as Pose["arms"];
  const pose: Pose = {
    ...base, legs, arms,
    lean: lerp(idle.lean, base.lean, gait),
    head: lerp(idle.head ?? 0, base.head ?? 0, gait),
    hipX: lerp(idle.hipX ?? 0, base.hipX ?? 0, gait),
  };
  const g = a.glance != null ? Math.sin(Math.PI * seg(t, a.glance, a.glance + 1.1)) : 0;
  pose.head = (pose.head ?? 0) - 10 * g;
  // Optional pickup→carry handoff, only when an explicit same-scene action
  // link provides the previous object's last world position. Convert it into
  // this actor's mirrored local space, then settle into the regular carry grip.
  const frame = carryFrame(a,t);
  const transitioning = a.handoff_obj_x != null && frame.k < 1;
  const held = a.carry ? <g transform={`translate(${frame.px} ${frame.py}) rotate(${frame.angle}) scale(${frame.size})`}>
    <Prop kind={a.kind ?? "bundle"} portrait={a.portrait} file={a.asset_file} w={a.asset_w} h={a.asset_h} /></g> : null;
  if (a.carry) {
    pose.arms = carryingArms;
    if (transitioning) pose.arms = [{ik:frame.far,bend:1},{ik:frame.near,bend:1}];
    if (twoHanded) {
      pose.lean = (pose.lean ?? 0) + 5;
      pose.legs = pose.legs.map(([th, kn]) => [th * 0.84, kn - 7]) as Pose["legs"];
    }
  }
  return <Actor pose={pose} look={lookOf(a)} expr={a.expr ?? "neutral"} gaze={[1 - 2.4 * g, 0.1]} t={t} seed={seed}
    x={x} y={feetY(a.y)} s={s} face={dir as 1 | -1} held={held} />;
}

/* ------------------------------------------------------------------ hablar con gestos */
function actorTalk(a: AA, t: number) {
  const { x, y, s, face, seed } = P(a);
  const elapsed = Math.max(0,t-a.at);
  const u = elapsed + (seed % 7) * 0.37;   // desfase por personaje: nadie gesticula al unísono
  // gestos de explicación: alterna mano abierta, enumerar, apuntar y reposo, con transiciones suaves
  const beat = (u * (0.75 + (seed % 3) * 0.12)) % 3, k = io(beat % 1);
  const sets = [[[70, -420], [110, -470], [40, -360]], [[90, -390], [30, -330], [120, -440]], [[60, -450], [100, -400], [20, -320]]];
  const g = sets[seed % 3];
  const i0 = Math.floor(beat) % 3, i1 = (i0 + 1) % 3;
  const hand: [number, number] = [lerp(g[i0][0], g[i1][0], k), lerp(g[i0][1], g[i1][1], k) + 6 * Math.sin(u * 7)];
  const duration = Math.max(.6,a.dur??4);
  const weight=io(seg(elapsed,0,.24))*(1-io(seg(elapsed,duration-.35,duration)));
  const rest=solve(standPose(t)).arms[1].hd;
  const pose = standPose(t, [{ ang: [10, 14 + weight*(16+10*Math.sin(u*2))] }, { ik: [lerp(rest[0],hand[0],weight),lerp(rest[1],hand[1],weight)] }]);
  pose.head = Math.sin(u * 3.1) * 4 * weight;
  return <Actor pose={pose} look={lookOf(a)} expr={a.expr ?? "focused"} gaze={[1, -0.1]} t={t} seed={seed} x={x} y={y} s={s} face={face}
    talk={a.kind === "speaking" ? Math.max(0, Math.sin(u * 13)) * 0.5 * weight : 0} />;
}

/* ------------------------------------------------------------------ teléfono (de época) */
function actorPhone(a: AA, t: number) {
  const { x, y, s, face, seed } = P(a);
  if (a.ox != null && a.oy != null) {
    // World-space desk contact converted into the same local coordinates
    // as the rig and its held receiver. No duplicate stationary telephone.
    const bx = (a.ox * W - x) / (s * face), by = (a.oy * H - y) / s;
    const u = Math.max(0, t-a.at);
    const reach = io(seg(u, 0, .30)), lift = io(seg(u, .30, .90));
    const dock: [number,number] = [bx-22, by-83];
    const ear: [number,number] = [52,-500];
    const rest = solve(standPose(t)).arms[1].hd;
    const near: [number,number] = [lerp(lerp(rest[0],dock[0],reach),ear[0],lift),
      lerp(lerp(rest[1],dock[1],reach),ear[1],lift)];
    const pose = standPose(t, [{ang:[8,18]},{ik:near}]);
    pose.head = 8 * lift;
    const hand = solve(pose).arms[1].hd;
    const rx = u < .30 ? dock[0] : hand[0], ry = u < .30 ? dock[1] : hand[1];
    const telephone = <g>
      <ellipse cx={bx} cy={by-4} rx={39} ry={10} fill="#202124" stroke="#111" strokeWidth={3}/>
      <rect x={bx-7} y={by-105} width={14} height={100} rx={4} fill="#202124"/>
      <circle cx={bx} cy={by-109} r={23} fill="#292b2d" stroke="#111" strokeWidth={4}/>
      <path d={`M ${bx-11} ${by-8} Q ${bx-72} ${by+16} ${rx} ${ry+25}`} fill="none" stroke="#242424" strokeWidth={3}/>
      <g transform={`translate(${rx} ${ry}) rotate(${-50*lift+12})`}>
        <rect x={-11} y={-33} width={22} height={66} rx={8} fill="#1d1a17" stroke="#363636" strokeWidth={2}/>
        <ellipse cy={-28} rx={17} ry={9} fill="#292b2d"/>
        <ellipse cy={28} rx={16} ry={9} fill="#292b2d"/>
      </g>
    </g>;
    return <Actor pose={pose} look={lookOf(a)} expr="focused" gaze={[1, .2]} t={t} seed={seed} x={x} y={y} s={s} face={face} held={telephone}/>;
  }
  const u = Math.max(0, t - a.at), lift = io(seg(u, 0, 0.6));
  const ear: [number, number] = [52, -500];
  const near: [number, number] = [lerp(60, ear[0], lift), lerp(-330, ear[1], lift)];
  const old = (a.era ?? 1950) < 1940;
  const pose = standPose(t, [{ ik: old ? [70, -420] : [40, -330] }, { ik: near }]);
  pose.head = 10 * lift;
  const phone = old
    ? <g transform="translate(78 -430)"><rect x={-8} y={-110} width={16} height={110} fill="#1d1a17" /><circle cx={0} cy={-118} r={18} fill="#1d1a17" /><ellipse cx={0} cy={4} rx={36} ry={10} fill="#1d1a17" /></g>
    : null;
  const actualHand = solve(pose).arms[1].hd;
  const handset = <g transform={`translate(${actualHand[0] + 10} ${actualHand[1] + 8}) rotate(${-60 * lift + 10})`}><rect x={-12} y={-46} width={24} height={92} rx={10} fill="#1d1a17" stroke="#3a3a3a" strokeWidth={2} /></g>;
  return <Actor pose={pose} look={lookOf(a)} expr={a.expr ?? "nervous"} gaze={[0.9, 0.3]} t={t} seed={seed} x={x} y={y} s={s} face={face}
    held={<g>{phone}{handset}</g>} talk={u > 0.7 ? Math.max(0, Math.sin(u * 11)) * 0.45 : 0} />;
}

/* ------------------------------------------------------------------ señalar / identificar */
function actorPoint(a: AA, t: number) {
  const { x, y, s, face, seed } = P(a);
  const u = Math.max(0, t - a.at), raise = out(seg(u, 0, 0.5));
  const pose = standPose(t, [{ ang: [8, 14] }, { ang: [lerp(-4, 84, raise), lerp(14, 4, raise)] }]);
  pose.lean = 4 + 4 * raise;
  let gaze: [number,number] = [1,-.1];
  if (a.ox != null && a.oy != null) {
    const shoulder=solve(pose).arms[1].s;
    const dx=((a.ox*W-x)*face)/s-shoulder[0];
    const dy=(a.oy*H-y)/s-shoulder[1];
    const len=Math.max(1,Math.hypot(dx,dy));
    const rest=solve(standPose(t)).arms[1].hd;
    pose.arms[1]={ik:[lerp(rest[0],shoulder[0]+190*dx/len,raise),
                       lerp(rest[1],shoulder[1]+190*dy/len,raise)],bend:1};
    gaze=[1,Math.max(-.8,Math.min(.8,dy/len))];
  }
  return <Actor pose={pose} look={lookOf(a)} expr={raise > 0.5 ? "focused" : "neutral"} gaze={gaze} t={t} seed={seed} x={x} y={y} s={s} face={face} />;
}

/* ------------------------------------------------------------------ leer un periódico o informe */
function actorRead(a: AA, t: number) {
  const { x, y, s, face, seed } = P(a);
  const u = Math.max(0, t - a.at), open = out(seg(u, 0, 0.5));
  // el periódico se sostiene por debajo de la barbilla y por delante: se ven a la vez la cara y la portada
  const px = 150, py = -330 - 20 * open;
  const angle = -8*Math.PI/180, sx=lerp(.4,.78,open);
  const grip = (gx:number,gy:number): [number,number] => [px+gx*sx*Math.cos(angle)-gy*.78*Math.sin(angle),py+gx*sx*Math.sin(angle)+gy*.78*Math.cos(angle)];
  const pose = standPose(t, [{ ik: grip(82,75) }, { ik: grip(-82,75) }]);
  pose.head = 18;
  const paper = (
    <g transform={`translate(${px} ${py}) rotate(-8) scale(${lerp(0.4, 0.78, open)} 0.78)`}>
      <rect x={-90} y={-110} width={180} height={220} fill="#ecead8" stroke={INK} strokeWidth={4} />
      <rect x={-78} y={-98} width={156} height={30} fill="#2b2b2b" />
      {Array.from({ length: 9 }).map((_, i) => <rect key={i} x={-78 + (i > 4 ? 82 : 0)} y={-56 + (i % 5) * 26} width={72} height={8} fill="#8d8a7e" />)}
    </g>
  );
  return <Actor pose={pose} look={lookOf(a)} expr={a.expr ?? (u > 2 ? "surprised" : "focused")} gaze={[0.9, 0.6]} t={t} seed={seed} x={x} y={y} s={s} face={face} held={paper} />;
}

/* ------------------------------------------------------------------ coger un objeto (de la pared o de una superficie) */
export function takeState(a: AA, t: number) {
  const ox = (a.ox ?? 0.6) * W, oy = (a.oy ?? 0.5) * H;
  const u = clamp01((t - a.at) / (a.dur ?? 4));
  const lift = io(seg(u, 0.34, 0.48)), pull = io(seg(u, 0.48, 0.74)), settle = out(seg(u, 0.74, 1));
  const wall = (a.src ?? "wall") === "wall";
  const dir = a.face ?? 1;
  // pared: despegar de los ganchos (sube) y bajar hasta la cintura; superficie: levantar y acercar al pecho
  const fx = ox - dir * (130 * pull + 40 * settle);
  const fy = wall ? oy - 24 * lift + 24 * lift * pull + 230 * pull + 60 * settle : oy - 40 * lift - 120 * pull - 20 * settle;
  const rot = dir * (-7 * pull - 3 * settle);
  return { ox, oy, fx, fy, rot, u, wall };
}
/** Grip position in world pixels on the actual moving object.
 * This is the SAME target used by the hand IK during pickup. */
export function takenGripAt(a: AA, t: number, near = true): [number, number] {
  const {fx, fy, rot} = takeState(a, t);
  const dir = a.face ?? 1;
  const [half] = objDim(a);
  const gh = a.kind === "painting" ? (a.portrait === "gioconda" ? 50 : 40) : 10;
  const px = -dir * (near ? Math.max(0, half - 6) : Math.min(half * .35, 42));
  const py = gh * (near ? 1 : .6);
  const angle = rot * Math.PI / 180;
  return [fx + px * Math.cos(angle) - py * Math.sin(angle),
          fy + px * Math.sin(angle) + py * Math.cos(angle)];
}
/** Position of the performer at the end of pickup, in scene pixels.
 * Exposed so a linked carry-walk can begin without teleporting the actor. */
export function takeActorAt(a: AA, t: number): [number, number] {
  const {ox, u} = takeState(a, t);
  const scale = a.scale ?? 1.1, dir = (a.face ?? 1);
  const half = objDim(a)[0];
  const standX = ox - dir * (half + 65) * scale;
  const approach = io(seg(u, 0, .2)), back = io(seg(u, .5, .75));
  return [lerp(standX - dir * 210 * scale, standX, approach) - dir * 70 * scale * back,
          (a.y ?? .8) * H];
}

function actorTake(a: AA, t: number) {
  const s = a.scale ?? 1.1, dir = (a.face ?? 1) as 1 | -1, seed = a.seed ?? 3;
  const { ox, fx, fy, rot, u, wall } = takeState(a, t);
  const approach = io(seg(u, 0, 0.2)), back = io(seg(u, 0.5, 0.75));
  const [ax, ay] = takeActorAt(a, t);
  // Both hands and the detail tracker use the same rotated prop anchor.
  const gNear = takenGripAt(a, t);
  const gFar = takenGripAt(a, t, false);
  const toLocal = (p: [number, number]): [number, number] => [dir * (p[0] - ax) / s, (p[1] - ay) / s];
  const reach = io(seg(u, 0.18, 0.32));
  // Never switch suddenly from a walkPose to standPose at u=.2.
  // Blend the hips/legs across the approach, keeping IK arms continuous.
  const tf = toLocal(gFar), tn = toLocal(gNear);
  const arms: Pose["arms"] = [{ ik: [lerp(20, tf[0], reach), lerp(-300, tf[1], reach)], bend: 1 },
                            { ik: [lerp(40, tn[0], reach), lerp(-290, tn[1], reach)], bend: 1 }];
  const effort = Math.sin(Math.PI * seg(u, 0.34, 0.5));
  const basePose = standPose(t, arms);
  const walk = walkPose(approach * 0.45);
  const restLegs: Pose["legs"] = [[-8, -4], [10, -6]];
  const legBlend = io(seg(u, 0.12, 0.28));
  const approaching: Pose["legs"] = walk.legs.map(([th, kn], i) =>
    [lerp(th, restLegs[i][0], legBlend), lerp(kn, restLegs[i][1], legBlend)]) as Pose["legs"];
  // Fade the retreat stride IN and OUT; a binary branch previously made
  // both legs jump on the first retreat frame and again on its last frame.
  const retreatStride = walkPose(1 - back * 0.8).legs;
  const retreatWeight = io(seg(back, 0, .18)) * (1 - io(seg(back, .82, 1)));
  const retreating = retreatStride.map(([th, kn], i) =>
    [lerp(restLegs[i][0], th, retreatWeight), lerp(restLegs[i][1], kn, retreatWeight)]) as Pose["legs"];
  const pose: Pose = { ...basePose,
    lean: (wall ? 4 : 16) - 9 * effort + 6 * back,
    legs: back > 0 ? retreating : approaching };
  const nervous = u > 0.8;
  const objLocal = <g transform={`translate(${dir * (fx - ax) / s} ${(fy - ay) / s}) rotate(${dir * rot}) scale(${1 / s})`}><g transform={`scale(${dir} 1)`}><Prop kind={a.kind ?? "painting"} portrait={a.portrait} file={a.asset_file} w={a.asset_w} h={a.asset_h} /></g></g>;
  // Both layers refer to the exact same scene-space object coordinates.
  // A short crossfade at hand contact avoids a one-frame disappearance when
  // control passes from set dressing to the actor's held-object layer.
  const handover = io(seg(u, 0.31, 0.36));
  return (
    <g>
      {handover < 1 ? <g opacity={1 - handover} transform={`translate(${fx} ${fy}) rotate(${rot})`}><Prop kind={a.kind ?? "painting"} portrait={a.portrait} file={a.asset_file} w={a.asset_w} h={a.asset_h} /></g> : null}
      <Actor pose={pose} look={lookOf(a)} expr={u < 0.6 ? "focused" : nervous ? "nervous" : "focused"} gaze={u < 0.2 ? [1, -0.3] : nervous ? [-1, 0] : [0.6, wall ? -0.8 : 0.6]}
        t={t} seed={seed} x={ax} y={ay} s={s} face={dir} held={handover > 0 ? <g opacity={handover}>{objLocal}</g> : null} />
    </g>
  );
}

/* ------------------------------------------------------------------ guardar algo en un contenedor */
export function stashState(a: AA, t: number) {
  const u = clamp01((t - a.at) / (a.dur ?? 4.2));
  const open = io(seg(u, 0.1, 0.3)), close = io(seg(u, 0.72, 0.86));
  return { u, lid: 104 * open * (1 - close), carry: io(seg(u, 0.32, 0.5)), sink: io(seg(u, 0.5, 0.66)), close };
}
const CONTAINER: Record<string, { w: number; h: number; body: string; band: string }> = {
  trunk: { w: 320, h: 170, body: "#8a5a32", band: "#3c3c3c" },
  safe: { w: 240, h: 260, body: "#4a5058", band: "#2a2e33" },
  crate: { w: 280, h: 190, body: "#9a7a4e", band: "#6e5236" },
  suitcase: { w: 300, h: 110, body: "#6b4a2e", band: "#3a2618" },
};
/** Shared scene-space center for an object being put into a container.
 * Return null once hidden; a tracked ring must disappear with the evidence. */
export function stashObjectAt(a: AA, t: number): [number, number] | null {
  const state = stashState(a, t);
  if (state.sink >= .98) return null;
  const container = CONTAINER[a.container ?? "trunk"] ? a.container ?? "trunk" : "trunk";
  const box = CONTAINER[container];
  const tx = (a.cx ?? .63) * W, ty = (a.cy ?? .8) * H;
  const scale = a.scale ?? .95;
  const actorX = tx - box.w / 2 - 150 * scale, actorY = ty + 8;
  const [, halfHeight] = objDim(a);
  const isSafe = container === "safe";
  const mouth: [number, number] = isSafe ? [tx, ty - box.h / 2] : [tx - 20, ty - box.h];
  const initial: [number, number] = [actorX + 95 * scale, actorY - halfHeight * .8];
  const lifted: [number, number] = [mouth[0], mouth[1] - 90];
  const lowered: [number, number] = [mouth[0], mouth[1] + (isSafe ? 0 : 50)];
  return [lerp(lerp(initial[0], lifted[0], state.carry), lowered[0], state.sink),
          lerp(lerp(initial[1], lifted[1], state.carry), lowered[1], state.sink)];
}

/** Exact held-object location used by the take animation, in world pixels. */
export function takenObjectAt(a: AA, t: number): [number, number] {
  const state = takeState(a, t);
  return [state.fx, state.fy];
}

function actorStash(a: AA, t: number) {
  const kind = CONTAINER[a.container ?? "trunk"] ? a.container ?? "trunk" : "trunk";
  const C = CONTAINER[kind];
  const tx = (a.cx ?? 0.63) * W, ty = (a.cy ?? 0.8) * H;
  const s = a.scale ?? 0.95, seed = a.seed ?? 3;
  const { u, lid, carry, sink, close } = stashState(a, t);
  const tw = C.w, th = C.h;
  const ax = tx - tw / 2 - 150 * s, ay = ty + 8;
  const L = (p: [number, number]): [number, number] => [(p[0] - ax) / s, (p[1] - ay) / s];
  const isSafe = kind === "safe";
  // En baúles y maletas la bisagra está en el borde cercano al actor (a la izquierda).
  // La antigua bisagra derecha dejaba la tapa abierta fuera de su alcance.
  const hinge: [number, number] = isSafe ? [tx + tw / 2, ty - th] : [tx - tw / 2 + 10, ty - th];
  const rotP = (p: [number, number], deg: number): [number, number] => {
    const r = (deg * Math.PI) / 180, dx = p[0] - hinge[0], dy = p[1] - hinge[1];
    return [hinge[0] + dx * Math.cos(r) - dy * Math.sin(r), hinge[1] + dx * Math.sin(r) + dy * Math.cos(r)];
  };
  // baúl/caja: la tapa gira hacia arriba; caja fuerte: la puerta se abre hacia el espectador (se estrecha)
  const doorOpen = isSafe ? 1 - Math.abs(Math.cos((lid * Math.PI) / 180)) : 0;
  const lidEdge: [number, number] = isSafe ? [tx - tw / 2 + tw * (1 - doorOpen) * 0.9, ty - th / 2]
    : rotP([tx - tw / 2 + 80, ty - th - 12], -lid);
  const mouth: [number, number] = isSafe ? [tx, ty - th / 2] : [tx - 20, ty - th];
  const [ow, ob] = objDim(a);
  // Rendering and evidence tracking use the identical moving-object center.
  const finalPoint: [number, number] = [mouth[0], mouth[1] + (isSafe ? 0 : 50)];
  const [bx, by] = stashObjectAt(a, t) ?? finalPoint;
  // Cambio continuo tapa → objeto → tapa: antes la mano saltaba instantáneamente
  // entre destinos en u=0.32 y u=0.70, aunque el bulto aún no se había movido.
  const takeGrip = io(seg(u, 0.24, 0.34));
  const returnToLid = io(seg(u, 0.66, 0.78));
  const lidWeight = 1 - takeGrip * (1 - returnToLid);
  // las manos sujetan los bordes reales del objeto (escala 0,8), no ±50 px fijos
  // Once the evidence disappears into the container, the palms must let go
  // gradually instead of teleporting at sink=.98. Release starts slightly
  // before the prop fades out, using the same continuous sink curve.
  const release = io(seg(sink, .82, .99));
  const nearGrip: [number, number] = [bx - ow * 0.8 + 4, by - 4];
  const farGrip: [number, number] = [bx - Math.min(ow * .28, 34) * .8, by - Math.min(20, ob * .8)];
  const nearRest: [number, number] = [mouth[0] - 40, mouth[1] - 20];
  const farRest: [number, number] = [ax + 120 * s, ay - 150 * s];
  const objectNear: [number, number] = [lerp(nearGrip[0], nearRest[0], release),
    lerp(nearGrip[1], nearRest[1], release)];
  const objectFar: [number, number] = [lerp(farGrip[0], farRest[0], release),
    lerp(farGrip[1], farRest[1], release)];
  const lidFar: [number, number] = farRest;
  const blendHand = (from: [number, number], to: [number, number]): [number, number] =>
    [lerp(from[0], to[0], lidWeight), lerp(from[1], to[1], lidWeight)];
  const handNear = blendHand(objectNear, lidEdge);
  const handFar = blendHand(objectFar, lidFar);
  const pose = (isSafe ? standPose(t, [{ ik: L(handFar), bend: 1 }, { ik: L(handNear), bend: 1 }])
    : kneelPose([{ ik: L(handFar), bend: 1 }, { ik: L(handNear), bend: 1 }], 22 + 10 * carry));
  const glance = u > 0.88;
  const obj = (sc: number, rot: number) => <g transform={`rotate(${rot}) scale(${sc})`}><Prop kind={a.kind ?? "bundle"} portrait={a.portrait} file={a.asset_file} w={a.asset_w} h={a.asset_h} /></g>;
  return (
    <g>
      {isSafe ? <rect x={tx - tw / 2 + 16} y={ty - th + 16} width={tw - 32} height={th - 32} fill="#14171a" /> : <rect x={tx - tw / 2 + 10} y={ty - th - 4} width={tw - 20} height={20} fill="#2a1b10" />}
      {isSafe ? null : <g>
        <rect x={tx - tw / 2} y={ty - th} width={tw} height={th} rx={6} fill={C.body} stroke={INK} strokeWidth={6} />
        {[0.15, 0.85].map((k) => <rect key={k} x={tx - tw / 2 + tw * k - 12} y={ty - th} width={24} height={th} fill={C.band} stroke={INK} strokeWidth={3} />)}
        <rect x={tx - 22} y={ty - th + 10} width={44} height={40} rx={6} fill="#c9a24f" stroke={INK} strokeWidth={3} />
        <g transform={`rotate(${-lid} ${hinge[0]} ${hinge[1]})`}><rect x={tx - tw / 2} y={ty - th - 26} width={tw} height={30} rx={8} fill={C.body} stroke={INK} strokeWidth={6} /></g>
      </g>}
      {isSafe ? <g>
        <rect x={tx - tw / 2} y={ty - th} width={tw} height={th} fill="none" stroke={INK} strokeWidth={8} />
        <g transform={`translate(${tx - tw / 2} 0) scale(${1 - doorOpen * 0.85} 1) translate(${-(tx - tw / 2)} 0)`}>
          <rect x={tx - tw / 2} y={ty - th} width={tw} height={th} fill={C.body} stroke={INK} strokeWidth={6} />
          <circle cx={tx} cy={ty - th / 2} r={34} fill="#8a9098" stroke={INK} strokeWidth={5} /><path d={`M ${tx} ${ty - th / 2} L ${tx + 22} ${ty - th / 2 - 14}`} stroke={INK} strokeWidth={5} />
        </g>
      </g> : null}
      {/* Tras entrar en el recipiente el objeto desaparece de la vista, también en baúles y maletas.
          Mientras está en manos del actor se dibuja sobre la carcasa para no quedar oculto prematuramente. */}
      {/* The last centimetres disappear inside the opening progressively,
          rather than hard-cutting a still-visible frame at sink=0.98. */}
      {sink < 1 && <g opacity={1 - io(seg(sink, 0.90, 1))} transform={`translate(${bx} ${by})`}>
        {obj(0.8, u < 0.32 ? 0 : -20 + 20 * carry)}
      </g>}
      <Actor pose={pose} look={lookOf(a)} expr={glance ? "nervous" : close > 0.9 ? "relieved" : "focused"} gaze={glance ? [-1, -0.3] : [0.7, 0.8]}
        t={t} seed={seed} x={ax} y={ay} s={s}
        held={null} />
    </g>
  );
}

/* ------------------------------------------------------------------ escribir */
export function penAt(a: AA, t: number): [number, number, number] {
  const u = Math.max(0, t - a.at);
  const line = Math.floor(u / 1.4), k = (u % 1.4) / 1.4;
  return [k * 150 + 8 * Math.sin(u * 23), line * 22 + 4 * Math.sin(u * 37), line];
}
function actorWrite(a: AA, t: number) {
  const s = a.scale ?? 0.95, seed = a.seed ?? 3;
  const ay = (a.y ?? 0.8) * H;
  const deskX = (a.ox ?? 0.3) * W, top = a.oy != null ? a.oy * H : ay - 250;
  const paper: [number, number] = [deskX - 40, top - 6];
  const ax = deskX - 250 * s;
  const [px, py, lines] = penAt(a, t);
  const writing = t >= a.at && t < (a.at + (a.dur ?? 4) * 0.82);
  const pen: [number, number] = writing ? [paper[0] + px - 60, paper[1] - 12 + py * 0.3] : [paper[0] + 40, paper[1] - 70];
  const L = (p: [number, number]): [number, number] => [(p[0] - ax) / s, (p[1] - ay) / s];
  const pose = sitPose([{ ik: L([paper[0] + 110, paper[1] - 8]), bend: 1 }, { ik: L(pen), bend: 1 }], writing ? 24 : 10);
  return (
    <g>
      {a.desk ? <g transform={`translate(${deskX} ${top})`}><rect x={-150} y={0} width={330} height={26} fill="#6b4a2e" stroke={INK} strokeWidth={6} />
        <rect x={-140} y={26} width={20} height={ay - top - 26} fill="#4c341f" stroke={INK} strokeWidth={4} /><rect x={150} y={26} width={20} height={ay - top - 26} fill="#4c341f" stroke={INK} strokeWidth={4} /></g> : null}
      <g transform={`translate(${ax + 20} ${ay})`}><rect x={-70} y={-210} width={130} height={18} fill="#5b3b22" stroke={INK} strokeWidth={4} />
        <rect x={-70} y={-420} width={18} height={420} fill="#4c341f" stroke={INK} strokeWidth={4} /><rect x={42} y={-192} width={16} height={192} fill="#4c341f" stroke={INK} strokeWidth={4} /></g>
      <Actor pose={pose} look={lookOf(a)} expr={writing ? "focused" : "nervous"} gaze={writing ? [0.8, 1] : [1, -0.2]} t={t} seed={seed} x={ax} y={ay} s={s} />
      <g transform={`translate(${paper[0]} ${paper[1]}) skewX(-30)`}><rect x={-70} y={-10} width={230} height={22} fill="#f1ead8" stroke={INK} strokeWidth={3} /></g>
      {Array.from({ length: Math.min(6, lines + 1) }).map((_, i) => (
        <line key={i} x1={paper[0] - 60} y1={paper[1] - 4 + i * 2.4} x2={paper[0] - 60 + (i < lines ? 150 : px)} y2={paper[1] - 4 + i * 2.4} stroke="#2a2a44" strokeWidth={1.6} opacity={0.8} />
      ))}
      <line x1={pen[0]} y1={pen[1]} x2={pen[0] + 26} y2={pen[1] - 44} stroke="#1d1a17" strokeWidth={5} strokeLinecap="round" />
    </g>
  );
}

/* ------------------------------------------------------------------ trabajo manual (tallar, cavar, coser) */
function actorWork(a: AA, t: number) {
  const { y, s, seed } = P(a);
  const dir = (a.face ?? 1) as 1 | -1;
  const kind = a.kind ?? "carve";
  // punto de trabajo: el objeto del decorado (rejilla, mesa…) o delante de las manos
  const tx = a.ox != null ? a.ox * W : (a.x ?? 0.4) * W + dir * 150 * s;
  const ty = a.oy != null ? a.oy * H : y - (kind === "dig" ? 20 : 300) * s;
  const low = ty > y - 360 * s;                                  // objetivo bajo: de rodillas
  const ax = tx - dir * (low ? 175 : 150) * s;
  const u = Math.max(0, t - a.at), active = t >= a.at;
  const per = kind === "sew" ? 0.9 : 0.55;
  const ph = (u / per) % 1;
  const stroke = active ? (kind === "sew" ? Math.sin(ph * Math.PI) : ph < 0.25 ? ph / 0.25 : 1 - (ph - 0.25) / 0.75) : 0;
  const L = (p: [number, number]): [number, number] => [dir * (p[0] - ax) / s, (p[1] - ay) / s];
  const ay = y;
  const hit: [number, number] = [tx - dir * 18, ty];
  const back: [number, number] = kind === "sew" ? [tx - dir * 30, ty - 120] : [tx - dir * 90, ty - 70];
  const near: [number, number] = [lerp(back[0], hit[0], stroke), lerp(back[1], hit[1], stroke)];
  const far: [number, number] = [tx - dir * 30, ty + 26];
  const arms: Pose["arms"] = [{ ik: L(far), bend: 1 }, { ik: L(near), bend: 1 }];
  const pose = low ? kneelPose(arms, 26) : standPose(t, arms);
  pose.head = (pose.head ?? 0) + 10;
  const contact = active && kind !== "sew" && ph < 0.32;
  const tool = kind === "sew"
    ? <path d={`M ${near[0]} ${near[1]} Q ${(near[0] + tx) / 2} ${ty - 160} ${tx} ${ty}`} stroke="#e8e2d0" strokeWidth={2.5} fill="none" />
    : <g transform={`translate(${near[0]} ${near[1]}) rotate(${dir * (kind === "dig" ? 60 : 25)})`}>
        <rect x={-6} y={-60} width={12} height={60} fill="#6e5236" stroke={INK} strokeWidth={3} />
        <rect x={-5} y={0} width={10} height={kind === "dig" ? 60 : 34} fill="#9aa0a6" stroke={INK} strokeWidth={3} /></g>;
  return (
    <g>
      <Actor pose={pose} look={lookOf(a)} expr="focused" gaze={[1, 0.6]} t={t} seed={seed} x={ax} y={ay} s={s} face={dir} />
      {tool}
      {contact ? Array.from({ length: 7 }).map((_, i) => (
        <circle key={i} cx={hit[0] + dir * (10 + i * 7) * Math.cos(i)} cy={hit[1] - 10 + ph * 220 * (0.4 + (i % 3) * 0.3)} r={2.5 + (i % 3)} fill="#c8bfae" opacity={0.8 - ph * 2} />
      )) : null}
    </g>
  );
}

export const ACTOR_WORLD: Record<string, (a: Action, t: number) => React.ReactNode> = {
  actor_work: (a, t) => actorWork(a as AA, t),
  actor_idle: (a, t) => actorIdle(a as AA, t),
  actor_walk: (a, t) => actorWalk(a as AA, t),
  actor_talk: (a, t) => actorTalk(a as AA, t),
  actor_phone: (a, t) => actorPhone(a as AA, t),
  actor_point: (a, t) => actorPoint(a as AA, t),
  actor_read: (a, t) => actorRead(a as AA, t),
  actor_take: (a, t) => actorTake(a as AA, t),
  actor_stash: (a, t) => actorStash(a as AA, t),
  actor_write: (a, t) => actorWrite(a as AA, t),
};
