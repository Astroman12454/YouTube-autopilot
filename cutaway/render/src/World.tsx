import React from "react";
import { staticFile } from "remotion";
import { noise2D } from "@remotion/noise";
import { Figure, POSES, isCyclic, skeleton, L as FIG_L } from "./Figure";
import { Prop } from "./Props";
import { Debris } from "./Physics";
import { TEX, texUrl } from "./Textures";
import { FxScreen, FxWorld } from "./Fx2";
import { LifeFront, LifeWorld, sceneKind } from "./Life";
import { FIRE_AT, Fire, HULL, RIDE, Smoke, Vehicle, VEHICLE_LEN } from "./Vehicles";
import { Character, Pt, WorldVisual, ActorSpec } from "./types";
import { getLength, getPointAtLength } from "@remotion/paths";
import { EASE, MAT_COLOR, SKY, along, anim, clamp, lerp, polyPath, rand, smoothPath } from "./util";
import { smoothPts } from "./Motion";
import type { VehicleSpec } from "./types";

export const SW = 1080, SH = 1920;
const fill = (_uid: string, m: string) => (TEX.includes(m) ? texUrl(m) : m.startsWith("#") ? m : MAT_COLOR[m] ?? "#555");

const PRONE = new Set(["crawl", "struggle", "swim", "dive", "lie"]);
const STRIDE: Record<string, number> = { walk: 150, run: 270, crawl: 95, struggle: 60, swim: 190, dive: 230, climb: 110, carry: 140, pull: 90, push: 110 };
const SPEED: Record<string, number> = { walk: 1.1, run: 1.9, crawl: 0.55, struggle: 1.6, swim: 0.7, dive: 0.9, climb: 0.45, wave: 1.1, carry: 0.9 };

export interface ActorState { x: number; y: number; angle: number; facing: 1 | -1; visible: boolean; dist?: number }

/** Altura (px) de la superficie más alta bajo x: ladera de montaña, perfil del terreno o suelo plano. null si no hay. */
export function surfaceY(v: WorldVisual, x: number, W: number, H: number): number | null {
  const ys: number[] = [];
  const onPoly = (pts: Pt[]) => {
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]];
      if ((x >= a[0] * W && x <= b[0] * W) || (x <= a[0] * W && x >= b[0] * W)) {
        const f = b[0] === a[0] ? 0 : (x - a[0] * W) / ((b[0] - a[0]) * W);
        ys.push(lerp(a[1], b[1], f) * H);
      }
    }
  };
  if (v.mountain) onPoly(v.mountain.points);
  if (v.ground?.profile) onPoly(v.ground.profile); else if (v.ground) ys.push(v.ground.y * H);
  return ys.length ? Math.min(...ys) : null;
}

const FLOATING = new Set(["swim", "dive", "float", "fall", "hang", "jump", "tread"]);

export const AGE_SCALE: Record<string, number> = { child: 0.68, teen: 0.82, adult: 1 };
const UPRIGHT_H = 225;   // alto de una figura adulta de pie (px a escala 1) + holgura de cabeza
const PRONE_H = 105;

/** Ancho real de un túnel: nunca menor que lo que necesitan los personajes que lo recorren (de pie o arrastrándose). */
export function tunnelWidth(v: WorldVisual, idx: number, chars?: Record<string, Character>): number {
  const tn = (v.tunnels ?? [])[idx]; if (!tn) return 90;
  let need = 0;
  for (const a of v.actors ?? []) {
    if (a.on_tunnel !== idx) continue;
    const sc = (a.scale ?? 1) * AGE_SCALE[chars?.[a.character]?.age ?? "adult"] * 0.92;
    const h = PRONE.has(a.pose) || a.pose === "huddle" || a.pose === "sit" || a.pose === "kneel" ? (a.pose === "huddle" || a.pose === "sit" || a.pose === "kneel" ? 150 : PRONE_H) : UPRIGHT_H;
    need = Math.max(need, h * sc + 34);
  }
  return Math.max(tn.width ?? 90, need);
}

/** Recorrido por el suelo de un túnel: la línea central desplazada hacia abajo media anchura. */
export function tunnelFloor(v: WorldVisual, idx: number, W: number, H: number, chars?: Record<string, Character>): Pt[] | null {
  const tn = (v.tunnels ?? [])[idx]; if (!tn) return null;
  const off = (tunnelWidth(v, idx, chars) / 2 - 6) / H;
  return tn.points.map((p) => [p[0], p[1] + off] as Pt);
}

/** Muestras densas (px) de la línea central suavizada de un túnel, tal y como se dibuja. */
export function tunnelSamples(v: WorldVisual, idx: number, W: number, H: number): Pt[] {
  const tn = (v.tunnels ?? [])[idx]; if (!tn) return [];
  const pts = tn.points.map((p) => [p[0] * W, p[1] * H] as Pt);
  if (tn.smooth === false) {
    const out: Pt[] = [];
    for (let i = 1; i < pts.length; i++) { const n = Math.max(1, Math.ceil(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) / 8));
      for (let k = 0; k < n; k++) out.push([lerp(pts[i - 1][0], pts[i][0], k / n), lerp(pts[i - 1][1], pts[i][1], k / n)]); }
    out.push(pts[pts.length - 1]); return out;
  }
  const d = smoothPath(pts); const L = getLength(d); const out: Pt[] = [];
  for (let l = 0; l <= L; l += 8) { const q = getPointAtLength(d, l); if (q) out.push([q.x, q.y]); }
  return out;
}

/** Medio alto vertical del hueco del túnel en x (la anchura del trazo medida en vertical crece con la pendiente). */
function tunnelAt(samples: Pt[], x: number, halfW: number): { cy: number; half: number } | null {
  for (let i = 1; i < samples.length; i++) {
    const [a, b] = [samples[i - 1], samples[i]];
    if ((x - a[0]) * (x - b[0]) <= 0 && a[0] !== b[0]) {
      const cy = lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0]));
      const cos = Math.abs(b[0] - a[0]) / Math.hypot(b[0] - a[0], b[1] - a[1]);
      return { cy, half: halfW / Math.max(0.35, cos) };
    }
  }
  return null;
}

/** Tramo horizontal [x0,x1] (px) que inunda el agua: desde la semilla se extiende mientras el suelo del túnel quede por debajo del nivel. */
export function floodRange(v: WorldVisual, W: number, H: number, waterY: number, seed: [number, number], chars?: Record<string, Character>): [number, number] {
  let x0 = seed[0] * W, x1 = seed[1] * W;
  (v.tunnels ?? []).forEach((_, ti) => {
    const sm = tunnelSamples(v, ti, W, H); const hw = tunnelWidth(v, ti, chars) / 2;
    const below = (x: number) => { const t = tunnelAt(sm, x, hw); return t !== null && t.cy + t.half > waterY; };
    if (!below((x0 + x1) / 2)) return;
    while (x0 > -40 && below(x0 - 4)) x0 -= 4;
    while (x1 < W + 40 && below(x1 + 4)) x1 += 4;
  });
  return [x0 - 6, x1 + 6];
}

/** Mantiene un punto dentro del hueco del túnel más cercano (cuerpo incluido), para que nadie atraviese la roca. */
function insideTunnel(v: WorldVisual, p: Pt, W: number, H: number, margin: number, chars?: Record<string, Character>): Pt {
  let best: Pt | null = null, bestD = Infinity;
  (v.tunnels ?? []).forEach((_, ti) => {
    const t = tunnelAt(tunnelSamples(v, ti, W, H), p[0], tunnelWidth(v, ti, chars) / 2);
    if (!t) return;
    const room = Math.max(0, t.half - margin);
    const y = clamp(p[1], t.cy - room, t.cy + room);
    if (Math.abs(y - p[1]) < bestD) { bestD = Math.abs(y - p[1]); best = [p[0], y]; }
  });
  return best ?? p;
}

/** Densifica un recorrido (px) para que, al pegarlo al suelo, siga cada quiebro de la ladera. */
function densify(pts: Pt[], step = 16): Pt[] {
  const out: Pt[] = [];
  for (let i = 1; i < pts.length; i++) {
    const n = Math.max(1, Math.ceil(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) / step));
    for (let k = 0; k < n; k++) out.push([lerp(pts[i - 1][0], pts[i][0], k / n), lerp(pts[i - 1][1], pts[i][1], k / n)]);
  }
  out.push(pts[pts.length - 1]); return out;
}

export function actorState(a: ActorSpec, t: number, dur: number, W: number, H: number, v?: WorldVisual, chars?: Record<string, Character>): ActorState {
  const appear = a.appear ?? 0;
  const visible = t >= appear;
  const snap = v && (a.snap ?? !FLOATING.has(a.pose));
  let path = a.path;
  if (!path && !a.at && v && a.on_tunnel !== undefined) path = tunnelFloor(v, a.on_tunnel, W, H, chars) ?? undefined;
  if (a.at && v && a.on_tunnel !== undefined) {                 // x fija sobre el suelo del túnel
    const fl = tunnelFloor(v, a.on_tunnel, W, H, chars);
    if (fl) {
      for (let i = 1; i < fl.length; i++) {
        const [p, q] = [fl[i - 1], fl[i]];
        if ((a.at[0] - p[0]) * (a.at[0] - q[0]) <= 0 && q[0] !== p[0]) {
          const y = lerp(p[1], q[1], (a.at[0] - p[0]) / (q[0] - p[0])) * H;
          return { x: a.at[0] * W, y, angle: Math.atan2((q[1] - p[1]) * H, (q[0] - p[0]) * W) * 180 / Math.PI * (a.facing === "left" ? -1 : 1), facing: a.facing === "left" ? -1 : 1, visible };
        }
      }
    }
  }
  if (path && path.length > 1) {
    // en exteriores sin túneles, el recorrido se pega a la ladera o al suelo
    const raw = path.map((p) => [p[0] * W, p[1] * H] as Pt);
    const sc = (a.scale ?? 1) * AGE_SCALE[chars?.[a.character]?.age ?? "adult"] * 0.92;
    let pts = raw;
    if (snap && v && a.on_tunnel === undefined && !v.tunnels?.length) {
      pts = densify(raw).map((p) => { const s = surfaceY(v, p[0], W, H); return s !== null ? [p[0], s] as Pt : p; });
    } else if (v && a.on_tunnel === undefined && v.tunnels?.length) {
      pts = densify(raw).map((p) => insideTunnel(v, p, W, H, (PRONE.has(a.pose) ? 45 : 110) * sc, chars));
    }
    const [p0, p1] = a.progress ?? [0, 1];
    const f = lerp(p0, p1, EASE.inOut(clamp((t - appear) / Math.max(0.1, dur - appear))));
    const { p, angle } = along(pts, f);
    let total = 0; for (let k = 1; k < pts.length; k++) total += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
    const dist = Math.abs(f - p0) * total;
    const dx = pts[pts.length - 1][0] - pts[0][0];
    const facing: 1 | -1 = a.facing === "left" ? -1 : a.facing === "right" ? 1 : (p1 >= p0 ? (dx >= 0 ? 1 : -1) : (dx >= 0 ? -1 : 1));
    const ang = facing === 1 ? angle : 180 - angle;
    return { x: p[0], y: p[1], angle: ((ang + 540) % 360) - 180, facing, visible, dist };
  }
  const at = a.at ?? [0.5, 0.5];
  let y = at[1] * H;
  if (snap && v && !(v.tunnels?.length)) { const s = surfaceY(v, at[0] * W, W, H); if (s !== null) y = s; }
  if (v && v.tunnels?.length && a.on_tunnel === undefined) {
    const sc = (a.scale ?? 1) * AGE_SCALE[chars?.[a.character]?.age ?? "adult"] * 0.92;
    y = insideTunnel(v, [at[0] * W, y], W, H, (PRONE.has(a.pose) || FLOATING.has(a.pose) ? 45 : 110) * sc, chars)[1];
  }
  return { x: at[0] * W, y, angle: 0, facing: a.facing === "left" ? -1 : 1, visible };
}

const Clouds: React.FC<{ W: number; top: number; t: number; dark: boolean; uid: string }> = ({ W, top, t, dark }) => (
  <g opacity={dark ? 0.9 : 0.75}>{[...Array(6)].map((_, i) => {
    const x = ((rand(i) * W * 1.4 + t * (8 + i * 3)) % (W * 1.4)) - W * 0.2;
    const y = top + rand(i + 7) * 260;
    const s = 0.7 + rand(i + 3) * 0.8;
    const c = dark ? "#262c33" : "#f4f7fa";
    return <g key={i} transform={`translate(${x},${y}) scale(${s})`}><ellipse cx={0} cy={0} rx={110} ry={40} fill={c} /><ellipse cx={-60} cy={10} rx={70} ry={30} fill={c} /><ellipse cx={50} cy={-18} rx={70} ry={42} fill={c} /></g>;
  })}</g>
);

/** Multitudes: un actor con crowd: n se convierte en n personas separadas `spread` (fracción del ancho), con fase y tamaño algo distintos. */
/** Altura real de la coronilla (px sobre los pies) según la postura: emotes y nombres van justo encima de la cabeza. */
function headTop(pose: string, t: number, sc: number): number {
  const f = POSES[pose] ?? POSES.stand; const k = skeleton(f(0, t));
  return Math.max(60, -(k.head[1] - FIG_L.head)) * sc;
}

function withCrowds(v: WorldVisual): WorldVisual {
  if (!(v.actors ?? []).some((a) => (a.crowd ?? 1) > 1)) return v;
  const actors = (v.actors ?? []).flatMap((a, ai) => {
    const n = Math.min(40, Math.max(1, Math.round(a.crowd ?? 1))); if (n === 1) return [{ ...a, _src: ai }];
    const sp = a.spread ?? 0.045;
    return [...Array(n)].map((_, k) => {
      const off = (k - (n - 1) / 2) * sp + (rand(k * 7 + 1) - 0.5) * sp * 0.4;
      const c = { ...a, _src: ai, crowd: 1, scale: (a.scale ?? 1) * (0.94 + rand(k * 3) * 0.1), speed: (a.speed ?? 1) * (0.9 + rand(k * 5) * 0.2) };
      if (a.in !== undefined) c.seat = (a.seat ?? 0) + off;
      if (a.at) c.at = [a.at[0] + off, a.at[1]] as Pt;
      if (a.path) c.path = a.path.map((q) => [q[0] + off, q[1]] as Pt);
      if (a.appear !== undefined) c.appear = a.appear + k * (a.stagger ?? 0);
      if (k !== Math.floor((n - 1) / 2)) { c.emote = undefined; c.say = undefined; }   // una reacción por grupo, no una fila de iconos
      return c;
    });
  });
  return { ...v, actors };
}

const IDLE_OK = new Set(["stand", "sit", "kneel", "huddle", "look", "point", "pilot", "cover", "wave", "cheer"]);

/** Expresión de la cara: la que pida el actor (`mood`) o la que se deduce de su reacción y su postura en ese momento. */
const EMOTE_MOOD: Record<string, string> = { alarm: "shock", question: "shock", fear: "fear", cold: "pain", hot: "pain", sad: "pain", relief: "relief", idea: "relief" };
const POSE_MOOD: Record<string, string> = { struggle: "fear", hang: "fear", fall: "fear", tread: "fear", cheer: "relief", huddle: "fear", pull: "determined", push: "determined", dig: "determined", climb: "determined", carry: "determined" };
function moodOf(a: ActorSpec, t: number): string | undefined {
  const e = (a.emote ?? []).find((q) => t >= q.at - 0.1 && t <= q.at + (q.dur ?? 1.8) + 0.4);
  if (e) return EMOTE_MOOD[e.type];
  if (a.mood) return a.mood;
  return POSE_MOOD[a.pose];
}

export const World: React.FC<{ v: WorldVisual; t: number; dur: number; uid: string; chars: Record<string, Character> }> = ({ v: vIn, t, dur, uid, chars }) => {
  const v = withCrowds(vIn);
  const W = SW, H = Math.round(SW * (v.aspect ?? SH / SW));
  const u = clamp(t / Math.max(0.01, dur));
  const sky = v.sky ?? "day";
  const night = sky === "night" || sky === "storm" || sky === "space";
  const groundY = v.ground ? v.ground.y * H : H;
  const waterY = v.water ? anim(v.water.y, u, 0.5) * H : null;

  // ---------------------------------------------------------------- vehículos: posición y giro en t
  const vehPose = (vh: VehicleSpec, i: number, tt: number = t) => {
    const win = vh.when ?? [0, dur];
    const uv = clamp((tt - win[0]) / Math.max(0.01, win[1] - win[0]));
    let x = anim(vh.x, uv, 0.5, vh.ease ?? "inOut") * W, y = anim(vh.y, uv, 0.5, vh.ease ?? "inOut") * H;
    const tilt = anim(vh.tilt, uv, 0, vh.ease ?? "inOut");
    const f = vh.facing === "left" ? -1 : 1;
    let rot = tilt * f;
    if (vh.path && vh.path.length > 1) {   // recorrido curvo (planeo, barrena, vuelta): el morro sigue la trayectoria
      const pts = smoothPts(vh.path.map((q) => [q[0] * W, q[1] * H] as Pt));
      const a = along(pts, EASE[vh.ease ?? "inOut"](uv)); x = a.p[0]; y = a.p[1];
      if (vh.orient !== false) { let r = f === 1 ? a.angle : a.angle - 180; while (r > 180) r -= 360; while (r < -180) r += 360; rot = r + tilt * f; }
    }
    if (vh.wobble) { rot += vh.wobble * 4 * noise2D("vw" + i + uid, tt * 2.2, 0); y += vh.wobble * 10 * noise2D("vy" + i + uid, 0, tt * 2.6); }
    if (vh.bob) { rot += 1.6 * Math.sin(tt * 1.3 + i); y += 7 * Math.sin(tt * 1.7 + i * 2); }
    return { x, y, rot };
  };

  // ---------------------------------------------------------------- cámara
  const actors = (v.actors ?? []).map((a, i) => {
    let st = actorState(a, t, dur, W, H, v, chars);
    const rv = a.in !== undefined ? v.vehicles?.[a.in] : undefined;
    if (rv) {   // a bordo: sentado en el suelo del bote, se mueve y cabecea con él
      const q = vehPose(rv, a.in!); const sc = rv.scale ?? 1; const r = q.rot * Math.PI / 180; const dx = (a.seat ?? 0) * W; const fl = (RIDE[rv.type]?.floor ?? 0) * sc;
      st = { ...st, x: q.x + dx * Math.cos(r) - fl * Math.sin(r), y: q.y + dx * Math.sin(r) + fl * Math.cos(r), angle: q.rot,
        visible: st.visible && (rv.appear === undefined || t >= rv.appear) };
    }
    return { a, s: st, i };
  });
  const cam = v.camera ?? {};
  const e = EASE[cam.ease ?? "inOut"](u);
  const from = cam.from ?? cam.to ?? { x: 0.5, y: H > SH ? 0.25 : 0.5, zoom: 1 };
  const to = cam.to ?? from;
  let cx = lerp(from.x, to.x, e) * W, cy = lerp(from.y, to.y, e) * H;
  let zoom = lerp(from.zoom, to.zoom, e);
  if (cam.keys && cam.keys.length) {   // varios movimientos encadenados: [{t, x, y, zoom}] con t en segundos
    const ks = [...cam.keys].sort((a, b) => a.t - b.t);
    let k0 = ks[0], k1 = ks[ks.length - 1];
    for (let j = 1; j < ks.length; j++) if (t <= ks[j].t) { k0 = ks[j - 1]; k1 = ks[j]; break; }
    const q = k1.t > k0.t ? EASE.inOut(clamp((t - k0.t) / (k1.t - k0.t))) : 1;
    cx = lerp(k0.x, k1.x, t < ks[0].t ? 0 : q) * W; cy = lerp(k0.y, k1.y, t < ks[0].t ? 0 : q) * H; zoom = lerp(k0.zoom, k1.zoom, t < ks[0].t ? 0 : q);
  }
  if (cam.follow) {
    const vm = /^vehicle:(\d+)$/.exec(cam.follow);
    const vf = vm ? (v.vehicles ?? [])[Number(vm[1])] : undefined;
    if (vf) { const q = vehPose(vf, Number(vm![1])); cx = q.x; cy = q.y; }
    else { const f = actors.find((x) => x.a.character === cam.follow); if (f) { cx = f.s.x; cy = f.s.y - 60; } }
  }
  // ---------------------------------------------------------------- director de cámara automático
  // Medido en Shorts virales: composición nueva cada ~2 s sin cortar (entrada rápida 0,45 s + deriva lenta), algo de inclinación
  // y cámara en mano. Se apoya en el encuadre que pide el episodio y se acerca por turnos a lo interesante (personas, vehículos, efectos).
  let dRoll = 0, hx = 0, hy = 0;
  if (cam.auto !== false && !(cam.keys && cam.keys.length)) {
    const shot = cam.shot ?? 1.8;
    const n = Math.max(1, Math.round(dur / shot)); const seg = dur / n;
    const k = Math.min(n - 1, Math.floor(t / seg)); const lt = t - k * seg;
    const pois: Pt[] = [];
    actors.forEach(({ a, s: st }) => { if (st.visible) pois.push([st.x, st.y - 90 * (a.scale ?? 1)]); });
    (v.vehicles ?? []).forEach((vh, i) => { const q = vehPose(vh, i); pois.push([q.x, q.y]); });
    (v.fx ?? []).forEach((f) => { if (f.at && !["rain", "snow", "fog", "darkness", "flash", "lightning", "shake", "sandstorm", "alarm", "ash", "heat", "blizzard", "underwater", "pulse", "flicker", "blackout"].includes(f.type)) pois.push([f.at[0] * W, f.at[1] * H]); });
    (v.callouts ?? []).forEach((c) => { if (c.at) pois.push([c.at[0] * W, c.at[1] * H]); });
    const ZF = [1.0, 1.95, 1.1, 2.3, 1.3, 1.8];   // escala alterna: general → primer plano → general… (contraste fuerte = composición nueva)
    const seed = uid.length * 7;
    const plan = (j: number) => {
      if (j < 0) return { zf: ZF[seed % ZF.length] * 1.22, p: null as Pt | null, b: 0, r: 3 * (seed % 2 ? 1 : -1) };   // entrada a la escena
      const p = pois.length ? pois[(j + seed) % pois.length] : null;
      const zfj = ZF[(j + seed) % ZF.length];
      return { zf: zfj, p, b: j === 0 ? 0.25 : cam.follow ? 0.15 : zfj > 1.5 ? 0.9 : 0.6, r: (rand(j * 13 + seed) - 0.5) * 4 };   // primeros planos centrados en el sujeto
    };
    const A = plan(k - 1), B = plan(k);
    const q = EASE.out(clamp(lt / 0.32));
    const zf = lerp(A.zf, B.zf, q);
    const push = 1 + 0.1 * (lt / seg);                                   // deriva: empuje lento continuo (la cámara nunca se para)
    const tx = (P: typeof A) => (P.p ? lerp(cx, P.p[0], P.b) : cx), ty = (P: typeof A) => (P.p ? lerp(cy, P.p[1], P.b) : cy);
    const pan = ((k + seed) % 2 ? 1 : -1) * (lt / seg - 0.5) * 60;     // deriva lateral, alterna sentido en cada plano
    cx = lerp(tx(A), tx(B), q) + pan; cy = lerp(ty(A), ty(B), q);
    const z0 = zoom;
    zoom = Math.min(Math.max(1.12, zoom * zf), Math.max(z0 * 1.5, 2.8)) * push;   // tope de primer plano y, encima, el empuje (nunca se congela en el tope)
    dRoll = lerp(A.r, B.r, q) + 0.8 * Math.sin(t * 0.7 + seed);
    hx = 2.2 * noise2D("hx" + uid, t * 1.3, 0); hy = 2.2 * noise2D("hy" + uid, 0, t * 1.3);   // cámara en mano
  }
  const hw = SW / 2 / zoom, hh = SH / 2 / zoom;
  cx = W >= 2 * hw ? clamp(cx, hw, W - hw) : W / 2;
  cy = H >= 2 * hh ? clamp(cy, hh, H - hh) : H / 2;
  const shakeFx = (v.fx ?? []).filter((f) => f.type === "shake" && t >= (f.start ?? 0) && t <= (f.end ?? dur));
  const shake = (cam.shake ?? 0) + shakeFx.reduce((s, f) => s + (f.intensity ?? 1) * 10, 0);
  const sx = shake * noise2D("sx" + uid, t * 9, 0) + hx, sy = shake * noise2D("sy" + uid, 0, t * 9) + hy;
  const roll = anim(cam.roll, u, 0) + (cam.spin ?? 0) * t + dRoll;   // giro de cámara: barrena, vuelco, mareo + deriva del director
  const ar = Math.abs(roll % 180) * Math.PI / 180;
  const cover = roll ? Math.cos(ar) + (SH / SW) * Math.sin(Math.min(ar, Math.PI / 2)) : 1;   // escala mínima para no ver los bordes al girar
  const camT = `translate(${SW / 2 + sx},${SH / 2 + sy}) rotate(${roll}) scale(${zoom * cover}) translate(${-cx},${-cy})`;
  // fondo lejano con paralaje: se desplaza menos que el mundo (nubes, colinas lejanas) → profundidad y pantalla viva
  const PAR = 0.45;
  const zP = 1 + (zoom - 1) * PAR, cxP = lerp(W / 2, cx, PAR), cyP = lerp(H / 2, cy, PAR);
  const camP = `translate(${SW / 2 + sx},${SH / 2 + sy}) rotate(${roll}) scale(${zP * cover}) translate(${-cxP},${-cyP})`;
  const horizonP = cyP + ((groundY - cy) * zoom) / zP;   // línea del suelo del mundo, en coordenadas del fondo

  // ---------------------------------------------------------------- capas
  const [skyTop, skyBot] = SKY[sky] ?? SKY.day;
  const tunnelPaths = (v.tunnels ?? []).map((tn, ti) => ({ d: tn.smooth === false ? polyPath(tn.points.map((p) => [p[0] * W, p[1] * H] as Pt), false) : smoothPath(tn.points.map((p) => [p[0] * W, p[1] * H] as Pt)), w: tunnelWidth(v, ti, chars), m: tn.material ?? "rock_tan", pts: tn.points }));
  const groundPoly = v.ground?.profile ? polyPath([...v.ground.profile.map((p) => [p[0] * W, p[1] * H] as Pt), [W + 20, H + 20], [-20, H + 20]]) : `M -20 ${groundY} L ${W + 20} ${groundY} L ${W + 20} ${H + 20} L -20 ${H + 20} Z`;
  const vehicles = v.vehicles ?? [];
  const lit = night || sky === "dusk";

  const building = v.building ? (() => {
    const b = v.building!; const bw = b.w * W, fh = 120, bx = b.x * W - bw / 2, by = b.y * H;
    const tilt = anim(b.tilt, u, 0);
    const c = b.collapse ? clamp((t - b.collapse[0]) / Math.max(0.1, b.collapse[1] - b.collapse[0])) : 0;
    return (
      <g transform={`rotate(${tilt},${bx + bw / 2},${by})`}>
        {[...Array(b.floors)].map((_, i) => {
          const fy = by - (i + 1) * fh + c * i * fh * 0.82 * EASE.in(c);
          const rot = c * (rand(i + 5) - 0.5) * 10;
          const dmg = (b.damage ?? []).includes(i + 1);
          return <g key={i} transform={`rotate(${rot},${bx + bw / 2},${fy + fh})`}>
            <rect x={bx} y={fy} width={bw} height={fh} fill={fill(uid, "concrete")} stroke="#121418" strokeWidth={5} />
            <rect x={bx + 14} y={fy + 14} width={bw - 28} height={fh - 30} fill={dmg ? "#3a2018" : night ? "#2c2a24" : "#d8d2c2"} />
            {[...Array(Math.max(1, Math.floor(bw / 120)))].map((__, k) => <rect key={k} x={bx + 30 + k * 120} y={fy + 32} width={60} height={46} fill={night ? (rand(i * 9 + k) > 0.4 ? "#ffd98a" : "#1d2028") : "#9ab6c8"} stroke="#121418" strokeWidth={3} />)}
            <rect x={bx} y={fy + fh - 16} width={bw} height={16} fill="#6a6864" />
            {dmg ? <><Fire x={bx + bw * 0.5} y={fy + fh - 16} t={t + i} size={1.2} /><Smoke x={bx + bw * 0.6} y={fy} t={t + i} seed={i} /></> : null}
          </g>;
        })}
        {c > 0 && c < 1 ? <Smoke x={bx + bw / 2} y={by - 40} t={t} seed={9} dark={false} spread={2.2} /> : null}
      </g>
    );
  })() : null;

  const mountain = v.mountain ? (() => {
    const pts = v.mountain!.points.map((p) => [p[0] * W, p[1] * H] as Pt);
    const d = polyPath([...pts, [W + 20, H + 20], [-20, H + 20]]);
    const sl = (v.mountain!.snowline ?? 0.35) * H;
    return <g>
      <path d={d} fill={fill(uid, "rock")} stroke="#121418" strokeWidth={5} />
      <clipPath id={`${uid}-snow`}><rect x={-20} y={-20} width={W + 40} height={sl + 20} /></clipPath>
      <path d={d} fill={fill(uid, "snow")} clipPath={`url(#${uid}-snow)`} />
    </g>;
  })() : null;

  const propEl = (p: NonNullable<typeof v.props>[number], i: number) => {
          const at = p.at ?? [0.5, 0.5];
          const ground = (p.snap ?? !["rope", "pipe", "beam", "lamp", "life_ring"].includes(p.type)) && !(v.tunnels?.length) ? surfaceY(v, at[0] * W, W, H) : null;
          const y = p.fall ? lerp(p.fall[0], p.fall[1], EASE.in(u)) * H : ground ?? at[1] * H;
          const to = p.to ? [p.to[0] * W - at[0] * W, p.to[1] * H - y] : [0, 0];
          const pa = p.anim; const pe = pa ? EASE[pa.ease ?? "inOut"](clamp((t - (pa.start ?? 0)) / Math.max(0.05, (pa.end ?? dur) - (pa.start ?? 0)))) : 0;
          const px = at[0] * W + (pa?.dx ?? 0) * W * pe, py = y + (pa?.dy ?? 0) * H * pe;
          const pr = (p.rotate ?? 0) + (pa?.rotate ?? 0) * pe + (p.swing ? p.swing * Math.sin(t * 2.2 + i) : 0);
          const ps = (p.scale ?? 1) * (1 + ((pa?.scale ?? 1) - 1) * pe);
          const po = (p.appear !== undefined ? clamp((t - p.appear) / 0.3) : 1) * (pa?.opacity !== undefined ? lerp(1, pa.opacity, pe) : 1);
          return <g key={i} opacity={po} transform={`translate(${px},${py}) rotate(${pr}) scale(${ps})`}><Prop p={p} t={t} dx={to[0] / (p.scale ?? 1)} dy={to[1] / (p.scale ?? 1)} /></g>;
  };
  const water = v.water && waterY !== null ? (() => {
    const wv = v.water!;
    const color = wv.color ?? "#2a7bb0";
    const wave = (amp: number, ph: number) => {
      let d = `M -20 ${waterY}`;
      for (let x = -20; x <= W + 20; x += 30) d += ` L ${x} ${waterY + amp * Math.sin(x / 70 + t * 2 + ph)}`;
      return d;
    };
    const big = (v.fx ?? []).some((f) => f.type === "waves") ? 22 : 7;
    // ondas que corren por toda la masa de agua (corriente): superficie viva sin tapar nada
    const ripples = <g opacity={0.2}>{[...Array(70)].map((_, k) => {
      const y = waterY + 14 + rand(k + 300) * Math.max(40, H - waterY - 20);
      const sp = (wv.inTunnelsOnly ? 110 : 45) * (0.6 + rand(k + 7));
      const x = ((rand(k + 500) * (W + 300) + t * sp) % (W + 300)) - 150;
      const len = 40 + rand(k + 9) * 90, amp = 4 + 3 * Math.sin(t * 2.4 + k);
      return <path key={k} d={`M ${x} ${y} q ${len / 4} ${-amp} ${len / 2} 0 t ${len / 2} 0`} fill="none" stroke={wv.color ? "#a8763f" : "#dff2ff"} strokeWidth={wv.inTunnelsOnly ? 5 : 3} strokeLinecap="round" />;
    })}</g>;
    const body = `${wave(big, 0)} L ${W + 20} ${H + 20} L -20 ${H + 20} Z`;
    return <g>
      <defs><linearGradient id={`${uid}-wg`} x1="0" y1={waterY} x2="0" y2={H} gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor={color} stopOpacity={wv.color ? 0.97 : 0.78} /><stop offset="1" stopColor={wv.color ? color : "#04121e"} stopOpacity={wv.depth_fog === false ? 0.78 : wv.color ? 1 : 0.95} /></linearGradient></defs>
      {wv.inTunnelsOnly ? <>
        <mask id={`${uid}-wm`}><rect x={-20} y={-20} width={W + 40} height={H + 40} fill="black" />
          {tunnelPaths.map((p, i) => <path key={i} d={p.d} stroke="white" strokeWidth={p.w} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
          <rect x={-20} y={-20} width={W + 40} height={waterY + 20} fill="black" />
          {wv.x ? (() => { const [f0, f1] = floodRange(v, W, H, waterY, wv.x!, chars); return <><rect x={-W} y={-20} width={W + f0} height={H + 40} fill="black" /><rect x={f1} y={-20} width={W * 2} height={H + 40} fill="black" /></>; })() : null}</mask>
        <rect x={-20} y={waterY} width={W + 40} height={H - waterY + 20} fill={`url(#${uid}-wg)`} mask={`url(#${uid}-wm)`} />
        <g mask={`url(#${uid}-wm)`}>{ripples}</g>
      </> : <>
        {wv.box ? <defs><clipPath id={`${uid}-wb`}><rect x={wv.box[0] * W} y={wv.box[1] * H} width={(wv.box[2] - wv.box[0]) * W} height={(wv.box[3] - wv.box[1]) * H} /></clipPath></defs> : null}
        <g clipPath={wv.box ? `url(#${uid}-wb)` : undefined}>
        <path d={body} fill={`url(#${uid}-wg)`} />
        {!night ? [...Array(5)].map((_, i) => <path key={i} d={`M ${120 + i * 210 + Math.sin(t + i) * 30} ${waterY} l 60 0 l ${120 + i * 20} ${Math.min(900, H - waterY)} l -140 0 Z`} fill="#bfe6ff" opacity={0.06} />) : null}
        <path d={wave(big, 0)} fill="none" stroke="#e6f6ff" strokeWidth={5} opacity={0.9} />
        {ripples}
        </g>
      </>}
    </g>;
  })() : null;

  const supports = v.supports ? tunnelPaths.flatMap((tp, k) => {
    const pts = tp.pts.map((p) => [p[0] * W, p[1] * H] as Pt);
    const out: React.ReactNode[] = [];
    for (let f = 0.06; f < 0.97; f += 0.12) {
      const { p, angle } = along(pts, f);
      out.push(<g key={`${k}-${f}`} transform={`translate(${p[0]},${p[1]}) rotate(${angle + 90})`}>
        <rect x={-tp.w / 2} y={-8} width={tp.w} height={16} fill={fill(uid, "wood")} stroke="#121418" strokeWidth={3} />
      </g>);
    }
    return out;
  }) : [];

  const KEEP = new Set(["crack", "mudflow", "oil_slick", "tsunami"]);   // en estos, end marca cuándo terminan de crecer: siguen visibles después (la ola deja la calle o la costa inundada)
  const fxAt = (v.fx ?? []).filter((f) => t >= (f.start ?? 0) && (KEEP.has(f.type) || t <= (f.end ?? dur + 1)));

  return (
    <svg width={SW} height={SH} viewBox={`0 0 ${SW} ${SH}`} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={skyTop} /><stop offset="1" stopColor={skyBot} /></linearGradient>
      </defs>
      <rect width={SW} height={SH} fill={skyTop} />
      <g transform={camT}>
        <rect x={-W} y={-H} width={W * 3} height={(v.ground ? groundY : H) + H} fill={`url(#${uid}-sky)`} />
        {sky === "night" ? [...Array(60)].map((_, i) => <circle key={i} cx={rand(i) * W} cy={rand(i + 99) * Math.max(200, (v.ground ? groundY : waterY ?? H) - 40)} r={1 + rand(i + 7) * 2} fill="#fff" opacity={0.3 + 0.5 * rand(i + 3)} />) : null}
        {sky === "space" ? [...Array(140)].map((_, j) => <circle key={`st${j}`} cx={rand(j) * W} cy={rand(j + 50) * H} r={0.8 + rand(j + 9) * 2.2} fill="#fff" opacity={0.4 + 0.6 * Math.abs(Math.sin(t * 0.8 + j))} />) : null}
      </g>
      <g transform={camP}>
        {sky !== "none" && sky !== "space" ? <Clouds W={W} top={60} t={t} dark={sky === "storm" || sky === "overcast" || sky === "night"} uid={uid} /> : null}
        {sky !== "none" && sky !== "space" && v.ground && v.life !== false ? [0, 1].map((L) => {   // dos cordilleras lejanas
          const base = horizonP + 20, hgt = L ? 150 : 260, op = L ? 0.2 : 0.11, sd = L * 31 + uid.length;
          let d = `M ${-W} ${base + 600}`;
          for (let x = -W; x <= 2 * W; x += 60) d += ` L ${x} ${base - hgt * (0.45 + 0.55 * Math.abs(Math.sin(x / (L ? 230 : 380) + sd) * Math.cos(x / 610 + sd * 0.7)))}`;
          d += ` L ${2 * W} ${base + 600} Z`;
          return <path key={`hill${L}`} d={d} fill={night ? "#0b1020" : "#203040"} opacity={op} transform={L ? `translate(${(cx - cxP) * 0.35},0)` : undefined} />;
        }) : null}
      </g>
      <g transform={camT}>
        {mountain}
        {v.ground ? <path d={groundPoly} fill={fill(uid, v.ground.material)} stroke="#121418" strokeWidth={5} /> : null}
        {v.seabed ? <path d={`M -20 ${v.seabed.y * H} Q ${W * 0.3} ${v.seabed.y * H - 40} ${W * 0.6} ${v.seabed.y * H + 10} T ${W + 20} ${v.seabed.y * H - 20} L ${W + 20} ${H + 20} L -20 ${H + 20} Z`} fill={fill(uid, v.seabed.material ?? "seabed")} stroke="#121418" strokeWidth={5} /> : null}
        {(v.shapes ?? []).map((s, i) => <path key={i} d={polyPath(s.points.map((p) => [p[0] * W, p[1] * H] as Pt))} fill={fill(uid, s.material)} opacity={s.opacity ?? 1} stroke={s.outline === false ? "none" : "#121418"} strokeWidth={5} />)}
        {tunnelPaths.map((p, i) => <path key={`o${i}`} d={p.d} stroke="#0e0f12" strokeWidth={p.w + 16} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
        {tunnelPaths.map((p, i) => <path key={`i${i}`} d={p.d} stroke={fill(uid, p.m)} strokeWidth={p.w} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
        {tunnelPaths.map((p, i) => <path key={`d${i}`} d={p.d} stroke="#000" strokeOpacity={v.ground && p.m === v.ground.material ? 0.45 : 0.12} strokeWidth={p.w} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
        {tunnelPaths.map((p, i) => <path key={`s${i}`} d={p.d} stroke="#000" strokeOpacity={0.22} strokeWidth={p.w * 0.35} fill="none" strokeLinecap="round" strokeLinejoin="round" transform="translate(0,-6)" />)}
        {supports}
        {building}
        {vehicles.map((vh, i) => {
          const { x, y, rot } = vehPose(vh, i);
          const f = vh.facing === "left" ? -1 : 1, s = vh.scale ?? 1;
          const len = VEHICLE_LEN[vh.type] ?? 400;
          const tail = -len * 0.45 * s * f;
          const body = <Vehicle v={vh} t={t} lit={lit || !!vh.lights} />;
          // boquete: se recorta de verdad el vehículo (se ve el cielo o el fondo a través) con borde dentado y costillas a la vista
          let body2: React.ReactNode = body; let hole: React.ReactNode = null;
          if (vh.hole && t >= (vh.hole.start ?? 0)) {
            const g = EASE.out(clamp((t - (vh.hole.start ?? 0)) / 0.35)); const hx = (vh.hole.x ?? 0) * len, hy = vh.hole.y ?? -10, r = (vh.hole.r ?? 60) * g;
            const roof = vh.hole.roof; const top = vh.hole.top ?? -46;
            // roof: se arranca el techo (de arriba hasta un borde dentado en hy); si no, boquete cerrado
            const pts: Pt[] = roof
              ? [[hx - r, top - 400], [hx + r, top - 400], ...[...Array(13)].map((_, j) => [hx + r - (j / 12) * 2 * r, hy + (rand(j * 5 + i) - 0.5) * 18] as Pt)]
              : [...Array(18)].map((_, j) => { const a = (j / 18) * Math.PI * 2; const rr = r * (0.7 + rand(j * 3 + i) * 0.45); return [hx + Math.cos(a) * rr * 1.25, hy + Math.sin(a) * rr * 0.75] as Pt; });
            const poly = pts.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(" ");
            const edge = roof ? pts.slice(2) : null;
            const mid = `${uid}-hm${i}`;
            body2 = <><defs><mask id={mid} maskUnits="userSpaceOnUse" x={-3000} y={-3000} width={6000} height={6000}><rect x={-3000} y={-3000} width={6000} height={6000} fill="white" /><polygon points={poly} fill="black" /></mask></defs>
              <g mask={`url(#${mid})`}>{body}</g></>;
            hole = roof && edge ? <g>
              {[...Array(5)].map((_, j) => { const x0 = hx - r * 0.85 + j * r * 0.42; return <path key={j} d={`M ${x0} ${hy} Q ${x0 + 4} ${top + 6} ${x0 + 10} ${top}`} fill="none" stroke="#5a646e" strokeWidth={5} />; })}
              <polyline points={edge.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(" ")} fill="none" stroke="#121418" strokeWidth={6} strokeLinejoin="round" />
              <line x1={hx - r} y1={top} x2={hx - r} y2={edge[edge.length - 1][1]} stroke="#121418" strokeWidth={6} /><line x1={hx + r} y1={top} x2={hx + r} y2={edge[0][1]} stroke="#121418" strokeWidth={6} /></g>
              : <g>{[...Array(5)].map((_, j) => { const x0 = hx - r * 0.9 + j * r * 0.45; return <line key={j} x1={x0} y1={hy - r * 0.55} x2={x0} y2={hy + r * 0.55} stroke="#5a646e" strokeWidth={5} opacity={0.9} />; })}
              <polygon points={poly} fill="none" stroke="#121418" strokeWidth={6} strokeLinejoin="round" /></g>;
          }
          // inundación en corte: el casco se abre entre from y to y se ve el agua subir DENTRO, recortada por la forma del casco
          let flood: React.ReactNode = null;
          if (vh.flood) {
            const fl = vh.flood; const hb = HULL[vh.type] ?? { d: `M ${-len / 2} -40 L ${len / 2} -40 L ${len / 2} 60 L ${-len / 2} 60 Z`, top: -40, bottom: 60 };
            const x0 = (fl.from ?? 0) * len, x1 = (fl.to ?? 0.5) * len;
            const pf = EASE.inOut(clamp((t - (fl.start ?? 0)) / Math.max(0.1, (fl.end ?? dur) - (fl.start ?? 0))));
            const lv = lerp(fl.level?.[0] ?? 0.05, fl.level?.[1] ?? 0.85, pf);
            const wy = hb.bottom - (hb.bottom - hb.top) * lv;
            const nb = fl.bulkheads ?? 6; const fid = `${uid}-fl${i}`;
            let surf = `M ${x0} ${wy}`; for (let xx = x0; xx <= x1; xx += 12) surf += ` L ${xx} ${wy + 3 * Math.sin(xx / 22 + t * 5)}`;
            flood = <g>
              <defs><clipPath id={fid}><path d={hb.d} /></clipPath></defs>
              <g clipPath={`url(#${fid})`}>
                <rect x={x0} y={hb.top} width={x1 - x0} height={hb.bottom - hb.top + 10} fill="#3b4652" />
                {[...Array(3)].map((_, k) => <line key={`dk${k}`} x1={x0} x2={x1} y1={hb.top + (hb.bottom - hb.top) * (k + 1) / 4} y2={hb.top + (hb.bottom - hb.top) * (k + 1) / 4} stroke="#2a323b" strokeWidth={3} />)}
                <path d={`${surf} L ${x1} ${hb.bottom + 20} L ${x0} ${hb.bottom + 20} Z`} fill={fl.color ?? "#2a7bb0"} opacity={0.95} />
                <path d={surf} fill="none" stroke="#e6f6ff" strokeWidth={4} opacity={0.9} />
                {[...Array(nb + 1)].map((_, k) => { const bx = x0 + (x1 - x0) * k / nb; return <line key={`bh${k}`} x1={bx} x2={bx} y1={hb.top} y2={hb.bottom + 10} stroke="#d8dde3" strokeWidth={5} />; })}
              </g>
              <rect x={x0} y={hb.top} width={x1 - x0} height={hb.bottom - hb.top} fill="none" stroke="#121418" strokeWidth={5} clipPath={`url(#${fid})`} />
            </g>;
          }
          let inner: React.ReactNode = <>{body2}{hole}{flood}</>;
          if (vh.break && t >= (vh.break.start ?? 0)) {   // se parte en dos por bx: cada mitad gira sobre la rotura y se separa
            const pb = EASE.out(clamp((t - (vh.break.start ?? 0)) / (vh.break.duration ?? 2.5)));
            const bx = (vh.break.at ?? 0) * len, ang = (vh.break.angle ?? 18) * pb, dr = (vh.break.drift ?? 40) * pb, dn = (vh.break.drop ?? 30) * pb;
            const cid = `${uid}-br${i}`;
            inner = <>
              <defs><clipPath id={`${cid}a`}><rect x={-4000} y={-4000} width={4000 + bx} height={8000} /></clipPath><clipPath id={`${cid}b`}><rect x={bx} y={-4000} width={4000} height={8000} /></clipPath></defs>
              <g transform={`translate(${-dr},${dn}) rotate(${-ang},${bx},0)`}><g clipPath={`url(#${cid}a)`}>{body2}{hole}</g></g>
              <g transform={`translate(${dr},${dn}) rotate(${ang},${bx},0)`}><g clipPath={`url(#${cid}b)`}>{body2}{hole}</g></g>
            </>;
          }
          const trail = vh.trail ? [...Array(16)].map((_, k) => {   // estela que sigue el recorrido real (posiciones pasadas)
            const tk = t - (k + 1) * 0.09; if (tk < 0) return null;
            const save = t; const q = (() => { const tt = tk; const win = vh.when ?? [0, dur]; const uvk = clamp((tt - win[0]) / Math.max(0.01, win[1] - win[0]));
              if (vh.path && vh.path.length > 1) return along(smoothPts(vh.path.map((r) => [r[0] * W, r[1] * H] as Pt)), EASE[vh.ease ?? "inOut"](uvk)).p;
              return [anim(vh.x, uvk, 0.5, vh.ease ?? "inOut") * W, anim(vh.y, uvk, 0.5, vh.ease ?? "inOut") * H] as Pt; })();
            void save; const r = rot * Math.PI / 180; const lx = -len * 0.42 * s * f;
            return <circle key={k} cx={q[0] + lx * Math.cos(r)} cy={q[1] + lx * Math.sin(r)} r={(8 + k * 2.4) * s} fill={vh.trail === "smoke" ? "#2b2c30" : "#f4f6f8"} opacity={0.65 * (1 - k / 16)} />;
          }) : null;
          return <g key={i} opacity={vh.appear !== undefined ? clamp((t - vh.appear) / 0.3) : 1}>
            {trail}
            {vh.smoke ? <Smoke x={x + tail} y={y} t={t} seed={i} /> : null}
            {vh.blur !== false ? [3, 2, 1].map((k) => {   // desenfoque de movimiento (por defecto; blur: false lo quita): copias en posiciones de hace k/60 s, más tenues
              const g = vehPose(vh, i, t - k * (typeof vh.blur === "number" ? vh.blur : 1) / 60);
              if (Math.hypot(g.x - x, g.y - y) < 6 && Math.abs(g.rot - rot) < 1.5) return null;   // quieto: sin estela
              return <g key={`mb${k}`} opacity={0.22 * (4 - k) / 3} transform={`translate(${g.x},${g.y}) rotate(${g.rot}) scale(${f * s},${s})`}>{inner}</g>;
            }) : null}
            <g transform={`translate(${x},${y}) rotate(${rot}) scale(${f * s},${s})`}>{inner}</g>
            {vh.fire ? (() => { const [fx, fy] = FIRE_AT[vh.type] ?? [0, 0]; const r = rot * Math.PI / 180;
              const lx = fx * s * f, ly = fy * s; return <Fire x={x + lx * Math.cos(r) - ly * Math.sin(r)} y={y + lx * Math.sin(r) + ly * Math.cos(r)} t={t} size={s} />; })() : null}
          </g>;
        })}
        {(v.props ?? []).map((p, i) => p.under ? propEl(p, i) : null)}
        {water}
        {(v.props ?? []).map((p, i) => p.under ? null : propEl(p, i))}
        {(v.fx ?? []).map((f, i) => f.type !== "debris" ? null : (() => {
          // suelos contra los que chocan: terreno, ladera, fondo marino y suelo de cada túnel
          const statics: Pt[][] = [];
          if (v.ground?.profile) statics.push(v.ground.profile.map((p) => [p[0] * W, p[1] * H] as Pt));
          else if (v.ground) statics.push([[-50, groundY], [W + 50, groundY]]);
          if (v.mountain) statics.push(v.mountain.points.map((p) => [p[0] * W, p[1] * H] as Pt));
          if (v.seabed) statics.push([[-50, v.seabed.y * H], [W + 50, v.seabed.y * H]]);
          (v.tunnels ?? []).forEach((_, ti) => { const fl = tunnelFloor(v, ti, W, H, chars); if (fl) statics.push(fl.map((p) => [p[0] * W, p[1] * H] as Pt)); });
          const d = { at: f.at ?? [0.5, 0.2], start: f.start ?? 0, count: Math.min(40, f.count ?? Math.round(10 * (f.intensity ?? 1))), size: f.size ?? 1,
            burst: !!f.burst, spread: f.radius ?? 0.12, material: f.material ?? "rock" };
          return <Debris key={`deb${i}`} d={d} statics={statics} t={t} W={W} H={H} fillFor={(m) => fill(uid, m)} seed={7 + i * 101} uid={uid} />;
        })())}
        {actors.filter((x) => x.s.visible).map(({ a, s, i }) => {
          const ch = chars[a.character] ?? { id: a.character, color: "#2f6bff" };
          const speed = a.speed ?? SPEED[a.pose] ?? 1;
          const posef = POSES[a.pose] ?? POSES.stand;
          // fase del ciclo ligada a la distancia recorrida (sin pies que patinan); quieto → por tiempo
          const stride = STRIDE[a.pose] ? STRIDE[a.pose] * (a.scale ?? 1) * AGE_SCALE[ch.age ?? "adult"] : 0;
          const travelled = s.dist ?? 0;
          const phase = stride && travelled > 1 ? travelled / stride : t * speed + i * 0.37;
          const pose0 = posef(isCyclic(a.pose) ? ((phase % 1) + 1) % 1 : 0, t + i);
          // personas quietas que siguen vivas: respiran, miran alrededor y mueven los brazos (nunca quien yace: respeto)
          const pose = !isCyclic(a.pose) && IDLE_OK.has(a.pose) && a.idle !== false ? { ...pose0,
            lean: pose0.lean + 2.6 * Math.sin(t * 1.75 + i * 1.3),
            head: pose0.head + 13 * noise2D("hd" + uid + i, t * 0.45, i),
            shF: pose0.shF + 10 * noise2D("af" + uid + i, t * 0.6, 0), elF: pose0.elF + 12 * noise2D("ae" + uid + i, 0, t * 0.7),
            shB: pose0.shB + 7 * noise2D("ab" + uid + i, t * 0.55, 3), hipF: pose0.hipF + (a.pose === "stand" ? 3 * Math.sin(t * 0.9 + i) : 0) } : pose0;
          const jx = pose.jitter ? pose.jitter * noise2D("j" + i, t * 14, 0) : 0;
          const rot = (PRONE.has(a.pose) ? s.angle : 0) + (a.rotate ?? 0);
          const sc = (a.scale ?? 1) * AGE_SCALE[ch.age ?? "adult"] * 0.92;
          return <g key={i} transform={`translate(${s.x + jx},${s.y}) rotate(${rot * s.facing})`}>
            {a.bubbles || a.pose === "dive" ? [...Array(6)].map((_, k) => { const l = (t * 0.7 + k / 6) % 1; return <circle key={k} cx={s.facing * (40 + Math.sin(l * 9 + k) * 10)} cy={-60 - l * 260} r={4 + l * 6} fill="none" stroke="#dff4ff" strokeWidth={2.5} opacity={1 - l} />; }) : null}
            <Figure pose={pose} color={ch.color} style={ch.style} scale={sc} facing={s.facing} lamp={a.lamp} tank={a.tank || a.pose === "dive"} uid={`${uid}-${i}`} gear={ch.gear} glasses={ch.glasses} skinTone={ch.skin} pantsColor={ch.pants} mood={moodOf(a, t)} />
          </g>;
        })}
        {[...new Set(actors.filter((x) => x.s.visible && x.a.in !== undefined).map((x) => x.a.in!))].map((k) => {   // borda delante de quien va dentro (solo sobre el agua)
          const rv = v.vehicles?.[k]; const rd = rv ? RIDE[rv.type] : undefined; if (!rv || !rd) return null;
          const q = vehPose(rv, k); const f = rv.facing === "left" ? -1 : 1; const sc = rv.scale ?? 1; const cid = `${uid}-ride${k}`;
          return <g key={`ride${k}`}>
            {waterY !== null ? <defs><clipPath id={cid}><rect x={-W} y={-H} width={W * 3} height={H + waterY + 8 * Math.sin(t * 2)} /></clipPath></defs> : null}
            <g clipPath={waterY !== null ? `url(#${cid})` : undefined}><g transform={`translate(${q.x},${q.y}) rotate(${q.rot}) scale(${f * sc},${sc})`}>
              <path d={rd.front} fill={rv.color ?? rd.color} stroke="#121418" strokeWidth={4} strokeLinejoin="round" /></g></g>
          </g>;
        })}
        {fxAt.map((f, i) => {
          const at = f.at ?? [0.5, 0.5]; const x = at[0] * W, y = at[1] * H; const k = f.intensity ?? 1;
          switch (f.type) {
            case "smoke": return <Smoke key={i} x={x} y={y} t={t} seed={i} spread={k} />;
            case "fire": return <Fire key={i} x={x} y={y} t={t} size={k} />;
            case "explosion": { const l = clamp((t - (f.start ?? 0)) / 1.2); return <g key={i}><circle cx={x} cy={y} r={40 + l * 320 * k} fill="#ffcf5a" opacity={0.85 * (1 - l)} /><circle cx={x} cy={y} r={20 + l * 200 * k} fill="#fff4c8" opacity={1 - l} /><Smoke x={x} y={y} t={t} seed={i} spread={2 * k} /></g>; }
            case "bubbles": return <g key={i}>{[...Array(14)].map((_, j) => { const l = (t * 0.5 + j / 14) % 1; return <circle key={j} cx={x + (rand(j) - 0.5) * 120 + Math.sin(l * 8 + j) * 12} cy={y - l * 500} r={3 + rand(j + 4) * 8} fill="none" stroke="#dff4ff" strokeWidth={2.5} opacity={1 - l} />; })}</g>;
            case "sparks": return <g key={i}>{[...Array(16)].map((_, j) => { const l = (t * 1.4 + j / 16) % 1; const a = rand(j) * Math.PI * 2; return <circle key={j} cx={x + Math.cos(a) * l * 160} cy={y + Math.sin(a) * l * 160 + l * l * 120} r={3} fill="#ffd23a" opacity={1 - l} />; })}</g>;
            case "spotlight": return <circle key={i} cx={x} cy={y} r={(f.radius ?? 0.2) * W} fill="#fff6c8" opacity={0.18 * k} style={{ mixBlendMode: "screen" }} />;
            case "dust": return <g key={i}>{[...Array(20)].map((_, j) => <circle key={j} cx={x + (rand(j) - 0.5) * 400 + Math.sin(t + j) * 20} cy={y + (rand(j + 9) - 0.5) * 300 - t * 10} r={2 + rand(j + 2) * 3} fill="#d8cdb8" opacity={0.5} />)}</g>;
            case "debris": return null;   // se dibuja con física real antes que los personajes
            case "oil_slick": case "gas_cloud": case "steam": case "radiation": case "embers": case "splash": case "leak": case "sonar":
            case "tsunami": case "contrail": case "crack": case "decompression": case "mudflow": case "glow":
              return <FxWorld key={i} f={f} x={x} y={y} k={k} t={t} W={W} H={H} uid={uid} i={i} surf={(px) => surfaceY(v, px, W, H)} />;
            default: return null;
          }
        })}
        {(v.callouts ?? []).map((c) => {
          // ancla: sigue a su objetivo (vehicle:N, actor:N, prop:N, fx:N) y se va con él; si no, punto fijo
          let x = (c.at?.[0] ?? 0.5) * W, y = (c.at?.[1] ?? 0.5) * H; let endT = c.end; let gone = false;
          const m = c.target ? /^(vehicle|actor|prop|fx):(\d+)$/.exec(c.target) : null;
          const off = c.offset ?? [0, 0];
          if (m) {
            const k = Number(m[2]);
            if (m[1] === "vehicle" && vehicles[k]) { const q = vehPose(vehicles[k], k); x = q.x; y = q.y; if (vehicles[k].appear !== undefined && t < vehicles[k].appear!) gone = true; }
            else if (m[1] === "actor") { const ac = actors.find((q) => (q.a as { _src?: number })._src === k) ?? actors[k]; if (ac) { x = ac.s.x; y = ac.s.y; if (!ac.s.visible) gone = true; } }
            else if (m[1] === "prop" && v.props?.[k]) { const pp = v.props[k]; const at = pp.at ?? [0.5, 0.5]; const pa = pp.anim;
              const pe = pa ? EASE[pa.ease ?? "inOut"](clamp((t - (pa.start ?? 0)) / Math.max(0.05, (pa.end ?? dur) - (pa.start ?? 0)))) : 0;
              x = at[0] * W + (pa?.dx ?? 0) * W * pe; y = at[1] * H + (pa?.dy ?? 0) * H * pe; if (pa?.opacity !== undefined && pe > 0.95 && pa.opacity < 0.2) gone = true; }
            else if (m[1] === "fx" && v.fx?.[k]) { const ff = v.fx[k]; if (ff.at) { x = ff.at[0] * W; y = ff.at[1] * H; } if (endT === undefined && ff.end !== undefined && !KEEP.has(ff.type)) endT = ff.end; }
            x += off[0] * W; y += off[1] * H;
          }
          if (t < (c.start ?? 0) || gone || (endT !== undefined && t > endT + 0.01)) return null;
          // etiqueta compacta pegada al objetivo con un pico que lo señala (sin líneas largas); tamaño fijo en pantalla
          const side = c.side ?? "up"; const z = 1 / zoom; const col = c.color ?? "#ff3b30";
          const l = clamp((t - (c.start ?? 0)) / 0.3) * (endT !== undefined ? clamp((endT - t) / 0.3) : 1);
          const pop = EASE.out(clamp((t - (c.start ?? 0)) / 0.28)); const sc = 0.6 + 0.4 * pop + 0.08 * Math.sin(Math.PI * clamp((t - (c.start ?? 0)) / 0.45));
          const tw = c.text.length * 30 + 52, th = 78, gap = 36;
          const [bx, by] = side === "up" ? [0, -(gap + th / 2)] : side === "down" ? [0, gap + th / 2] : side === "left" ? [-(gap + tw / 2), 0] : [gap + tw / 2, 0];
          const tip = side === "up" ? "M -14 -36 L 0 -10 L 14 -36 Z" : side === "down" ? "M -14 36 L 0 10 L 14 36 Z" : side === "left" ? "M -36 -14 L -10 0 L -36 14 Z" : "M 36 -14 L 10 0 L 36 14 Z";
          return <g key={c.text + (c.start ?? 0)} opacity={l} transform={`translate(${x},${y}) scale(${z * sc})`}>
            <circle r={9} fill={col} stroke="#000" strokeWidth={3} />
            <path d={tip} fill={col} stroke="#000" strokeWidth={3} strokeLinejoin="round" />
            <g transform={`translate(${bx},${by})`}>
              <rect x={-tw / 2} y={-th / 2} width={tw} height={th} rx={16} fill="#111" stroke={col} strokeWidth={5} />
              <text x={0} y={2} textAnchor="middle" dominantBaseline="middle" fontFamily="Montserrat" fontWeight={900} fontSize={46} fill="#fff">{c.text}</text>
            </g>
          </g>;
        })}
        {actors.filter((x) => x.s.visible && x.a.label).map(({ a, s, i }) => {
          const ch = chars[a.character]; const txt = typeof a.label === "string" ? a.label : ch?.label ?? a.character;
          const prone = PRONE.has(a.pose); const z = 1 / zoom;
          const ag = AGE_SCALE[ch?.age ?? "adult"];
          return <g key={`l${i}`} transform={`translate(${s.x},${s.y - (prone ? 120 * (a.scale ?? 1) * ag : headTop(a.pose, 0, (a.scale ?? 1) * ag * 0.92) + 30)}) scale(${z})`}>
            <text x={0} y={0} textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={38} fill="#fff" stroke="#000" strokeWidth={9} paintOrder="stroke">{txt.toUpperCase()}</text>
          </g>;
        })}
        {actors.filter((x) => x.s.visible && x.a.say && x.a.say.length).map(({ a, s, i }) => {   // bocadillos (solo frases con fuente o exclamaciones genéricas)
          const b = a.say!.find((q) => t >= q.at && t <= q.at + (q.dur ?? 2.2)); if (!b) return null;
          const k = EASE.out(clamp((t - b.at) / 0.22)) * clamp((b.at + (b.dur ?? 2.2) - t) / 0.18);
          const ch = chars[a.character]; const ag = AGE_SCALE[ch?.age ?? "adult"]; const prone = PRONE.has(a.pose); const z = 1 / zoom;
          const lines: string[] = []; let l = "";
          for (const w of b.text.split(" ")) { if ((l + " " + w).trim().length > 16 && l) { lines.push(l); l = w; } else l = (l + " " + w).trim(); }
          if (l) lines.push(l);
          const bw = Math.max(...lines.map((x) => x.length)) * 23 + 60, bh = lines.length * 46 + 36;
          const side = (a.facing === "left" ? -1 : 1);
          return <g key={`say${i}`} transform={`translate(${s.x + side * 70 * (a.scale ?? 1)},${s.y - (prone ? 160 : 330) * (a.scale ?? 1) * ag}) scale(${z * (0.7 + 0.3 * k)})`} opacity={k}>
            <path d={`M ${-side * 30} ${bh / 2 - 4} L ${-side * 70} ${bh / 2 + 46} L ${-side * 2} ${bh / 2 - 4} Z`} fill="#fff" stroke="#000" strokeWidth={5} strokeLinejoin="round" />
            <rect x={-bw / 2} y={-bh / 2} width={bw} height={bh} rx={26} fill="#fff" stroke="#000" strokeWidth={5} />
            <rect x={-side * 46 - 18} y={bh / 2 - 12} width={60} height={14} fill="#fff" />
            {lines.map((x, j) => <text key={j} x={0} y={-bh / 2 + 52 + j * 46} textAnchor="middle" fontFamily="Montserrat" fontWeight={800} fontSize={38} fill="#111">{x}</text>)}
          </g>;
        })}
        {actors.filter((x) => x.s.visible && x.a.emote && x.a.emote.length).map(({ a, s, i }) => {   // reacciones: !, ?, sudor, frío, calor, idea, lágrima, alivio
          const e = a.emote!.find((q) => t >= q.at && t <= q.at + (q.dur ?? 1.8)); if (!e) return null;
          const lt = t - e.at; const k = EASE.out(clamp(lt / 0.2)) * clamp((e.at + (e.dur ?? 1.8) - t) / 0.2);
          const ch = chars[a.character]; const ag = AGE_SCALE[ch?.age ?? "adult"]; const prone = PRONE.has(a.pose); const z = 1 / zoom;
          const hy = s.y - (prone ? 110 * (a.scale ?? 1) * ag : headTop(a.pose, t, (a.scale ?? 1) * ag * 0.92) + 20); const hx = s.x; const ty = e.type;
          const bounce = -12 * Math.abs(Math.sin(lt * 6)) * (ty === "alarm" || ty === "question" ? 1 : 0);
          return <g key={`em${i}`} transform={`translate(${hx},${hy - 40 + bounce}) scale(${z * k})`}>
            {ty === "alarm" ? <text textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={110} fill="#ff3b30" stroke="#fff" strokeWidth={10} paintOrder="stroke">!</text> : null}
            {ty === "question" ? <text textAnchor="middle" fontFamily="Montserrat" fontWeight={900} fontSize={100} fill="#ffcf3a" stroke="#000" strokeWidth={9} paintOrder="stroke">?</text> : null}
            {ty === "fear" ? [-1, 0, 1].map((j) => <line key={j} x1={j * 26} y1={-6} x2={j * 42} y2={-40 + Math.abs(j) * 10} stroke="#fff" strokeWidth={7} strokeLinecap="round" transform={`translate(${3 * Math.sin(lt * 38 + j)},0)`} />) : null}
            {ty === "cold" ? [0, 1, 2, 3].map((j) => <path key={j} d={`M ${-70 + j * 46} -20 l 10 -14 l 10 14 l 10 -14`} fill="none" stroke="#a9dcff" strokeWidth={6} strokeLinecap="round" transform={`translate(${4 * Math.sin(lt * 40 + j)},0)`} />) : null}
            {ty === "hot" ? [0, 1, 2].map((j) => <path key={j} d="M 0 0 q 14 -20 0 -40 q -14 -20 0 -40" fill="none" stroke="#ff8a5a" strokeWidth={7} strokeLinecap="round" transform={`translate(${-36 + j * 36},${-((lt * 40 + j * 15) % 40)})`} opacity={0.8} />) : null}
            {ty === "idea" ? <g><circle cy={-50} r={36} fill="#ffe14d" stroke="#000" strokeWidth={5} /><rect x={-16} y={-18} width={32} height={22} rx={4} fill="#9aa6b2" stroke="#000" strokeWidth={4} />
              {[...Array(6)].map((_, j) => <line key={j} x1={Math.cos(j * 1.05) * 50} y1={-50 + Math.sin(j * 1.05) * 50} x2={Math.cos(j * 1.05) * 70} y2={-50 + Math.sin(j * 1.05) * 70} stroke="#ffe14d" strokeWidth={6} opacity={0.5 + 0.5 * Math.sin(lt * 8)} />)}</g> : null}
            {ty === "sad" ? <g fill="#fff" stroke="#000" strokeWidth={3}>{[0, 1, 2].map((q) => <circle key={q} cx={-22 + q * 22} cy={4 + 3 * Math.sin(lt * 3 + q)} r={7} />)}</g> : null}
            {ty === "relief" ? [...Array(5)].map((_, j) => <path key={j} d="M 0 -14 L 4 -4 L 14 0 L 4 4 L 0 14 L -4 4 L -14 0 L -4 -4 Z" fill="#ffe14d" transform={`translate(${Math.cos(j * 1.26 + lt) * 70},${-30 + Math.sin(j * 1.26 + lt) * 40}) scale(${0.6 + 0.4 * Math.sin(lt * 6 + j)})`} />) : null}
          </g>;
        })}
        {v.life !== false ? <LifeWorld kind={sceneKind(v)} sky={sky} t={t} W={W} H={H} skyBottom={v.ground ? groundY : waterY ?? H} /> : null}
      </g>
      {v.life !== false ? <LifeFront kind={sceneKind(v)} t={t} SW={SW} SH={SH} camX={cx} zoom={zoom} uid={uid} night={night} /> : null}
      {/* efectos en pantalla */}
      {fxAt.map((f, i) => {
        const k = f.intensity ?? 1;
        switch (f.type) {
          case "rain": return <g key={i} opacity={0.55}>{[...Array(Math.round(90 * k))].map((_, j) => { const x = rand(j) * SW; const y = ((rand(j + 5) * SH + t * 2200) % (SH + 100)) - 50; return <line key={j} x1={x} y1={y} x2={x - 14} y2={y + 46} stroke="#cfe2f0" strokeWidth={3} />; })}</g>;
          case "snow": return <g key={i}>{[...Array(Math.round(80 * k))].map((_, j) => { const x = (rand(j) * SW + Math.sin(t + j) * 30) % SW; const y = ((rand(j + 5) * SH + t * 160 * (0.6 + rand(j))) % SH); return <circle key={j} cx={x} cy={y} r={2 + rand(j + 1) * 4} fill="#fff" opacity={0.85} />; })}</g>;
          case "fog": return <rect key={i} width={SW} height={SH} fill="#cfd6dc" opacity={0.28 * k} />;
          case "darkness": return <g key={i}><defs><radialGradient id={`${uid}-dk${i}`} cx="0.5" cy="0.5" r="0.7"><stop offset="0.42" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#000" stopOpacity={Math.min(0.75, 0.6 * k)} /></radialGradient></defs><rect width={SW} height={SH} fill={`url(#${uid}-dk${i})`} /></g>;
          case "flash": { const l = clamp((t - (f.start ?? 0)) / 0.5); return <rect key={i} width={SW} height={SH} fill="#fff" opacity={(1 - l) * 0.85 * k} />; }
          case "sandstorm": case "alarm": case "ash": case "heat": case "blizzard": case "underwater": case "pulse": case "flicker": case "blackout":
            return <FxScreen key={i} f={f} k={k} t={t} SW={SW} SH={SH} uid={uid} i={i} />;
          case "lightning": { const on = Math.sin(t * 7.3) > 0.96 || Math.sin(t * 3.1 + 1) > 0.985; return on ? <rect key={i} width={SW} height={SH} fill="#e8f0ff" opacity={0.28 * k} /> : null; }
          default: return null;
        }
      })}
      {v.tint ? <rect width={SW} height={SH} fill={v.tint} opacity={0.18} style={{ mixBlendMode: "multiply" }} /> : null}
    </svg>
  );
};
