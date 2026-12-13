import React from "react";
import { Pt } from "./types";
import { AltFigure } from "./FigureStyles";

export type FigureStyle = "solid" | "neon" | "mannequin" | "bean" | "cartoon" | "stick";

/**
 * Silueta humana 2D con rig de huesos (vista lateral, mirando a +x). Sin cara ni ropa: color sólido o «neón».
 * Ángulos absolutos φ en grados: 0 = arriba, 90 = hacia delante (+x), 180 = abajo. dir(φ) = (sin φ, −cos φ).
 */
export const L = { head: 17, neck: 9, torso: 68, thigh: 50, shin: 48, upper: 38, fore: 36 };
export const W = { torso: 27, thigh: 17, shin: 14, upper: 14, fore: 12 };

export interface Pose {
  body: number; lean: number; head: number;
  hipF: number; kneeF: number; hipB: number; kneeB: number;
  shF: number; elF: number; shB: number; elB: number;
  anchor: "ground" | "center" | "hands";
  jitter?: number;
}

const BASE: Pose = { body: 0, lean: 0, head: 0, hipF: 0, kneeF: 4, hipB: 0, kneeB: 4, shF: 10, elF: 12, shB: -8, elB: 10, anchor: "ground" };
const S = (p: number, k = 1, off = 0) => Math.sin((p * k + off) * Math.PI * 2);

/** Poses disponibles (p = fase del ciclo 0–1, t = segundos). */
export const POSES: Record<string, (p: number, t: number) => Pose> = {
  stand: (_p, t) => ({ ...BASE, lean: 1.5 * Math.sin(t * 1.3), shF: 8 + 2 * Math.sin(t * 1.3), shB: -6 }),
  walk: (p) => ({ ...BASE, lean: 4, hipF: 26 * S(p), hipB: -26 * S(p), kneeF: 8 + 34 * Math.max(0, S(p, 1, 0.25)), kneeB: 8 + 34 * Math.max(0, -S(p, 1, 0.25)),
    shF: -24 * S(p), shB: 24 * S(p), elF: 22, elB: 22 }),
  run: (p) => ({ ...BASE, lean: 14, hipF: 42 * S(p), hipB: -42 * S(p), kneeF: 20 + 70 * Math.max(0, S(p, 1, 0.25)), kneeB: 20 + 70 * Math.max(0, -S(p, 1, 0.25)),
    shF: -50 * S(p), shB: 50 * S(p), elF: 85, elB: 85 }),
  crawl: (p) => ({ ...BASE, body: 92, hipF: 8 + 14 * S(p), kneeF: 25 + 25 * Math.max(0, S(p)), hipB: 8 - 14 * S(p), kneeB: 25 + 25 * Math.max(0, -S(p)),
    shF: 165 + 18 * S(p), elF: 35 - 25 * S(p), shB: 165 - 18 * S(p), elB: 35 + 25 * S(p), head: -12 }),
  struggle: (p, t) => ({ ...POSES.crawl(p * 2.5, t), jitter: 3 }),
  swim: (p) => ({ ...BASE, body: 88, anchor: "center", hipF: 14 * S(p, 2), hipB: -14 * S(p, 2), kneeF: 12, kneeB: 12,
    shF: 150 + 30 * S(p), elF: 30 + 20 * S(p), shB: 150 - 30 * S(p), elB: 30 - 20 * S(p), head: -15 }),
  dive: (p) => ({ ...BASE, body: 84, anchor: "center", hipF: 12 * S(p, 2), hipB: -12 * S(p, 2), kneeF: 15, kneeB: 15,
    shF: 30, elF: 40, shB: 20, elB: 40, head: -18 }),
  climb: (p) => ({ ...BASE, lean: 6, hipF: 45 + 25 * S(p), kneeF: 70 + 25 * S(p), hipB: 45 - 25 * S(p), kneeB: 70 - 25 * S(p),
    shF: 165 + 15 * S(p), elF: 30, shB: 165 - 15 * S(p), elB: 30 }),
  sit: (_p, t) => ({ ...BASE, lean: 4 + Math.sin(t) * 1.5, hipF: 88, kneeF: 88, hipB: 84, kneeB: 92, shF: 40, elF: 50, shB: 30, elB: 50 }),
  kneel: () => ({ ...BASE, lean: 6, hipF: 85, kneeF: 90, hipB: 0, kneeB: 92, shF: 25, elF: 40, shB: 10, elB: 30 }),
  lie: () => ({ ...BASE, body: 90, hipF: 2, kneeF: 6, hipB: -2, kneeB: 10, shF: 8, elF: 8, shB: 4, elB: 12, head: 4 }),
  float: (p, t) => ({ ...BASE, body: 70 + 8 * Math.sin(t * 0.8), anchor: "center", hipF: 10 + 8 * Math.sin(t), kneeF: 25, hipB: -6, kneeB: 30,
    shF: 70 + 15 * Math.sin(t * 1.1), elF: 30, shB: 110 + 15 * Math.sin(t * 0.9), elB: 35, head: -8 }),
  fall: (_p, t) => ({ ...BASE, body: 40 * Math.sin(t * 2.2), anchor: "center", hipF: 35, kneeF: 30, hipB: -30, kneeB: 40, shF: 130, elF: 20, shB: 220, elB: 25 }),
  wave: (p) => ({ ...BASE, shF: 165 + 18 * S(p, 2), elF: 25, shB: -8 }),
  point: () => ({ ...BASE, shF: 88, elF: 2, shB: -8 }),
  carry: (p) => ({ ...POSES.walk(p, 0), shF: 55, elF: 70, shB: 50, elB: 70 }),
  huddle: (_p, t) => ({ ...BASE, lean: 28 + Math.sin(t * 1.2) * 2, hipF: 125, kneeF: 150, hipB: 120, kneeB: 150, shF: 70, elF: 100, shB: 60, elB: 100, head: 10 }),
  pilot: (_p, t) => ({ ...BASE, lean: 2, hipF: 88, kneeF: 88, hipB: 84, kneeB: 92, shF: 70 + 3 * Math.sin(t * 2), elF: 25, shB: 62 + 3 * Math.sin(t * 2.3), elB: 30 }),
  pull: (p) => ({ ...BASE, lean: -16, hipF: 22 + 8 * S(p), kneeF: 25, hipB: -22 - 8 * S(p), kneeB: 15, shF: 80 + 10 * S(p), elF: 30, shB: 74 + 10 * S(p), elB: 36 }),
  push: (p) => ({ ...BASE, lean: 26, hipF: 30 * S(p), hipB: -35 * S(p) - 10, kneeF: 15 + 20 * Math.max(0, S(p, 1, 0.25)), kneeB: 15, shF: 82, elF: 12, shB: 78, elB: 16 }),
  dig: (p) => ({ ...BASE, lean: 22 + 10 * S(p), hipF: 20, kneeF: 30, hipB: -10, kneeB: 15, shF: 120 + 40 * S(p), elF: 20, shB: 112 + 40 * S(p), elB: 25 }),
  cover: (_p, t) => ({ ...BASE, lean: 30, hipF: 110, kneeF: 140, hipB: 100, kneeB: 140, shF: 175, elF: 140 + 4 * Math.sin(t * 9), shB: 170, elB: 145, head: 25 }),
  jump: (_p, t) => ({ ...BASE, anchor: "center", lean: 8, hipF: 70, kneeF: 100, hipB: 55, kneeB: 95, shF: 160 + 6 * Math.sin(t * 6), elF: 20, shB: 150, elB: 25 }),
  cheer: (p) => ({ ...BASE, shF: 168 + 10 * S(p, 2), elF: 15, shB: 192 - 10 * S(p, 2), elB: 15, lean: -3 }),
  look: (_p, t) => ({ ...BASE, lean: 3, shF: 140, elF: 150, shB: -6, head: -6 + 3 * Math.sin(t) }),
  tread: (p) => ({ ...BASE, anchor: "center", lean: 4, hipF: 30 * S(p), kneeF: 50, hipB: -30 * S(p), kneeB: 50, shF: 90 + 35 * S(p), elF: 40, shB: 90 - 35 * S(p), elB: 40, head: -4 }),
  hang: (_p, t) => ({ ...BASE, anchor: "hands", lean: 3 * Math.sin(t * 1.5), shF: 178, elF: 4, shB: 182, elB: 4, hipF: 8 * Math.sin(t * 1.5), hipB: -6 * Math.sin(t * 1.5), kneeF: 12, kneeB: 18 }),
};

export const POSE_NAMES = Object.keys(POSES);
const CYCLIC = new Set(["walk", "run", "crawl", "struggle", "swim", "dive", "climb", "wave", "carry", "pull", "push", "dig", "cheer", "tread"]);
export const isCyclic = (pose: string) => CYCLIC.has(pose);

export const dir = (phi: number): Pt => [Math.sin(phi * Math.PI / 180), -Math.cos(phi * Math.PI / 180)];
export const add = (a: Pt, d: Pt, l: number): Pt => [a[0] + d[0] * l, a[1] + d[1] * l];

/** Esqueleto en coordenadas locales (cadera en el origen). */
export function skeleton(pose: Pose) {
  const tφ = pose.body + pose.lean;
  const hip: Pt = [0, 0];
  const chest = add(hip, dir(tφ), L.torso);
  const shoulder = add(hip, dir(tφ), L.torso - 6);
  const head = add(chest, dir(tφ + pose.head), L.neck + L.head);
  const leg = (h: number, k: number) => { const a = pose.body + 180 - h; const knee = add(hip, dir(a), L.thigh); return { knee, foot: add(knee, dir(a + k), L.shin) }; };
  const arm = (s: number, e: number) => { const a = tφ + 180 - s; const elbow = add(shoulder, dir(a), L.upper); return { elbow, hand: add(elbow, dir(a - e), L.fore) }; };
  return { tφ, hip, chest, shoulder, head, legF: leg(pose.hipF, pose.kneeF), legB: leg(pose.hipB, pose.kneeB), armF: arm(pose.shF, pose.elF), armB: arm(pose.shB, pose.elB) };
}

/** Desplazamiento para que el ancla de la pose quede en (0,0). */
export function anchorOffset(pose: Pose): Pt {
  const k = skeleton(pose);
  if (pose.anchor === "center") return [0, 0];
  if (pose.anchor === "hands") return [-(k.armF.hand[0] + k.armB.hand[0]) / 2, -(k.armF.hand[1] + k.armB.hand[1]) / 2];
  const ys = [k.legF.foot[1], k.legB.foot[1], k.legF.knee[1], k.legB.knee[1], k.armF.hand[1], k.armB.hand[1], k.head[1] + L.head, k.chest[1] + W.torso / 2, k.hip[1] + W.torso / 2];
  return [0, -Math.max(...ys)];
}

export const mix = (hex: string, k: number, to = 0) => {
  const n = parseInt(hex.replace("#", ""), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (to - v) * k));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
};

export type Gear = "none" | "helmet" | "hardhat" | "cap" | "hair" | "long_hair" | "mask" | "hood" | "astronaut" | "gas_mask" | "headset" | "sailor" | "beanie" | "military";

/** Accesorio sobre la cabeza (en coordenadas locales; la cara mira a +x respecto al cuello). */
/** Gafas de sol (accesorio aparte del gorro): lente oscura sobre los ojos y patilla hacia la oreja. */
export function glassesEl(head: Pt, φ: number, key: string) {
  const r = L.head;
  return <g key={key} transform={`translate(${head[0]},${head[1]}) rotate(${φ})`}>
    <line x1={-r * 0.2} y1={-r * 0.22} x2={r * 0.45} y2={-r * 0.22} stroke="#14161a" strokeWidth={2.5} />
    <rect x={r * 0.35} y={-r * 0.42} width={r * 0.72} height={r * 0.42} rx={r * 0.16} fill="#14161a" />
    <rect x={r * 0.48} y={-r * 0.36} width={r * 0.22} height={r * 0.1} rx={2} fill="#ffffff" opacity={0.55} /></g>;
}

export function gearEl(gear: Gear | undefined, head: Pt, φ: number, base: string, grow: number, key: string, glasses?: boolean): React.ReactNode {
  if (glasses) return <g key={key}>{gearEl(gear, head, φ, base, grow, key + "i")}{glassesEl(head, φ, key + "s")}</g>;
  if (!gear || gear === "none") return null;
  const r = L.head + grow / 2;
  const tr = `translate(${head[0]},${head[1]}) rotate(${φ})`;
  const ink = grow ? base : undefined;
  switch (gear) {
    case "helmet": case "hardhat": {
      const c = ink ?? (gear === "hardhat" ? "#f2c230" : "#f4f4f0");
      return <g key={key} transform={tr}><path d={`M ${-r - 2} 2 A ${r + 2} ${r + 3} 0 0 1 ${r + 2} 2 Z`} fill={c} />
        <rect x={-r - 5} y={-1} width={2 * r + 14} height={6 + grow / 2} rx={3} fill={c} /></g>;
    }
    case "cap": { const c = ink ?? "#d23b2e"; return <g key={key} transform={tr}><path d={`M ${-r} 0 A ${r} ${r + 1} 0 0 1 ${r} 0 Z`} fill={c} /><rect x={r - 4} y={-3} width={14 + grow / 2} height={6 + grow / 2} rx={3} fill={c} /></g>; }
    case "hair": { const c = ink ?? "#2a1d14"; return <path key={key} transform={tr} d={`M ${-r} 2 A ${r} ${r} 0 0 1 ${r * 0.9} ${-r * 0.35} L ${r * 0.2} ${-r * 0.55} L ${-r * 0.2} ${r * 0.1} Z`} fill={c} />; }
    case "long_hair": { const c = ink ?? "#3a2414"; return <path key={key} transform={tr} d={`M ${-r - 1} ${r * 0.9} L ${-r - 2} 0 A ${r + 1} ${r + 1} 0 0 1 ${r * 0.9} ${-r * 0.4} L ${0} ${-r * 0.2} L ${-r * 0.4} ${r * 1.1} Z`} fill={c} />; }
    case "hood": { const c = ink ?? mix(base.startsWith("#") ? base : "#555555", 0.35); return <path key={key} transform={tr} d={`M ${-r - 3} ${r} A ${r + 3} ${r + 3} 0 1 1 ${r * 0.6} ${-r * 0.9} L ${r * 0.2} ${r * 0.2} Z`} fill={c} />; }
    case "mask": { const c = ink ?? "#1b1d22"; return <g key={key} transform={tr}><rect x={r * 0.25} y={-r * 0.55} width={r * 0.9 + grow / 2} height={r * 0.7 + grow / 2} rx={4} fill={c} />
      <rect x={r * 0.4} y={-r * 0.45} width={r * 0.6} height={r * 0.45} rx={3} fill={grow ? c : "#8fd0ee"} /><rect x={-r * 0.9} y={-r * 1.5} width={4 + grow / 2} height={r * 1.3} rx={2} fill={c} /></g>; }
    case "astronaut": { const c = ink ?? "#f4f4f0"; return <g key={key} transform={tr}><circle cx={1} cy={-1} r={r + 7 + grow / 2} fill={grow ? c : "#9fd4f0"} opacity={grow ? 1 : 0.35} stroke={grow ? undefined : c} strokeWidth={grow ? 0 : 5} />
      {grow ? null : <path d={`M ${r * 0.1} ${-r * 0.9} A ${r} ${r} 0 0 1 ${r + 2} ${-r * 0.1}`} fill="none" stroke="#fff" strokeWidth={3} opacity={0.8} />}</g>; }
    case "gas_mask": { const c = ink ?? "#3a4038"; return <g key={key} transform={tr}><rect x={-r * 0.2} y={-r * 0.75} width={r * 1.4 + grow / 2} height={r * 1.5 + grow / 2} rx={r * 0.5} fill={c} />
      {grow ? null : <><circle cx={r * 0.75} cy={-r * 0.25} r={r * 0.25} fill="#b8d4dc" /><circle cx={r * 0.95} cy={r * 0.6} r={r * 0.35} fill="#6a706a" stroke="#1b1d22" strokeWidth={2} /></>}</g>; }
    case "headset": { const c = ink ?? "#1b1d22"; return <g key={key} transform={tr}><path d={`M ${-r * 0.7} ${-r * 0.2} A ${r + 2} ${r + 2} 0 0 1 ${r * 0.7} ${-r * 0.9}`} fill="none" stroke={c} strokeWidth={4 + grow / 2} />
      <rect x={-r * 0.95} y={-r * 0.35} width={r * 0.55} height={r * 0.8} rx={3} fill={c} />{grow ? null : <path d={`M ${-r * 0.5} ${r * 0.3} Q ${r * 0.3} ${r * 0.9} ${r * 0.9} ${r * 0.4}`} fill="none" stroke={c} strokeWidth={2.5} />}</g>; }
    case "sailor": { const c = ink ?? "#f4f4f0"; return <g key={key} transform={tr}><path d={`M ${-r} -1 A ${r} ${r * 0.8} 0 0 1 ${r} -1 Z`} fill={c} /><rect x={-r - 3} y={-3} width={2 * r + 6} height={5 + grow / 2} rx={2} fill={grow ? c : "#1b2a44"} /></g>; }
    case "beanie": { const c = ink ?? "#2e6da4"; return <g key={key} transform={tr}><path d={`M ${-r - 1} 2 A ${r + 1} ${r + 2} 0 0 1 ${r + 1} 2 Z`} fill={c} /><circle cx={0} cy={-r - 3} r={5 + grow / 3} fill={c} /></g>; }
    case "military": { const c = ink ?? "#4a5a3a"; return <g key={key} transform={tr}><path d={`M ${-r - 4} 4 A ${r + 4} ${r + 5} 0 0 1 ${r + 4} 4 Z`} fill={c} /></g>; }
    default: return null;
  }
}

export const Figure: React.FC<{
  pose: Pose; color: string; style?: FigureStyle; scale?: number; facing?: 1 | -1;
  lamp?: boolean; tank?: boolean; uid: string; gear?: Gear; shadow?: boolean; skinTone?: string; pantsColor?: string; mood?: string; glasses?: boolean;
}> = ({ pose, color, style = "stick", scale = 1, facing = 1, lamp, tank, uid, gear, shadow = true, skinTone, pantsColor, mood, glasses }) => {
  if (style !== "solid" && style !== "neon") return <AltFigure pose={pose} color={color} style={style} scale={scale} facing={facing} lamp={lamp} tank={tank} uid={uid} gear={gear} shadow={shadow} skinTone={skinTone} pantsColor={pantsColor} mood={mood} glasses={glasses} />;
  const k = skeleton(pose);
  const [ox, oy] = anchorOffset(pose);
  const seg = (a: Pt, b: Pt, w: number, c: string, key: string) => <line key={key} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={c} strokeWidth={w} strokeLinecap="round" />;
  const nrm = dir(k.tφ + 90);
  const torsoPoly = (grow: number) => {
    const hw = 11 + grow / 2, cw = 15 + grow / 2;
    const p = [add(k.hip, nrm, hw), add(k.chest, nrm, cw), add(k.chest, nrm, -cw), add(k.hip, nrm, -hw)];
    return `M ${p[0][0]} ${p[0][1]} L ${p[1][0]} ${p[1][1]} L ${p[2][0]} ${p[2][1]} L ${p[3][0]} ${p[3][1]} Z`;
  };
  const foot = (knee: Pt, ft: Pt, w: number, c: string, key: string) => {
    const a = Math.atan2(ft[1] - knee[1], ft[0] - knee[0]); const fwd: Pt = [Math.sin(a + Math.PI / 2) * -1, Math.cos(a + Math.PI / 2)];
    const toe: Pt = [ft[0] + Math.cos(a - Math.PI / 2) * 18, ft[1] + Math.sin(a - Math.PI / 2) * 18];
    void fwd;
    return seg(ft, toe, w, c, key);
  };
  const body = (near: string, back: string, grow: number, skin?: string) => [
    seg(k.hip, k.legB.knee, W.thigh + grow, back, "tb"), seg(k.legB.knee, k.legB.foot, W.shin + grow, back, "sb"), foot(k.legB.knee, k.legB.foot, 11 + grow, back, "pb"),
    seg(k.shoulder, k.armB.elbow, W.upper + grow, back, "ub"), seg(k.armB.elbow, k.armB.hand, W.fore + grow, back, "fb"),
    <circle key="hb" cx={k.armB.hand[0]} cy={k.armB.hand[1]} r={7.5 + grow / 2} fill={back} />,
    <path key="to" d={torsoPoly(grow)} fill={near} stroke={near} strokeWidth={10} strokeLinejoin="round" />,
    <circle key="pv" cx={k.hip[0]} cy={k.hip[1]} r={13 + grow / 2} fill={near} />,
    seg(k.chest, add(k.chest, dir(k.tφ + pose.head), L.neck), 11 + grow, near, "nk"),
    <circle key="hd" cx={k.head[0]} cy={k.head[1]} r={L.head + grow / 2} fill={skin ?? near} />,
    gearEl(gear, k.head, k.tφ + pose.head, near, grow, "gr", glasses && !grow),
    seg(k.hip, k.legF.knee, W.thigh + grow, near, "tf"), seg(k.legF.knee, k.legF.foot, W.shin + grow, near, "sf"), foot(k.legF.knee, k.legF.foot, 11 + grow, near, "pf"),
    seg(k.shoulder, k.armF.elbow, W.upper + grow, near, "uf"), seg(k.armF.elbow, k.armF.hand, W.fore + grow, near, "ff"),
    <circle key="hf" cx={k.armF.hand[0]} cy={k.armF.hand[1]} r={7.5 + grow / 2} fill={near} />,
  ];
  const tankEl = tank ? (() => {
    const d = dir(k.tφ - 90); const a = add(add(k.hip, dir(k.tφ), 14), d, 20); const b = add(add(k.hip, dir(k.tφ), 58), d, 20);
    return <g>{seg(a, b, 24, "#16181c", "tk0")}{seg(a, b, 20, "#c9ccd2", "tk1")}{seg(a, b, 9, "#eef0f3", "tk2")}</g>;
  })() : null;
  const neon = style === "neon";
  const gid = `fg-${uid}`;
  const near = neon ? "#0d0e12" : `url(#${gid})`;
  const back = neon ? "#16181d" : mix(color, 0.3);
  const lampDir = 96;                       // siempre hacia delante (+x local), un poco hacia abajo
  const grounded = pose.anchor === "ground";
  return (
    <g transform={`scale(${facing * scale},${scale})`}>
      {shadow && grounded ? <ellipse cx={0} cy={-1} rx={pose.body > 45 ? 70 : 40} ry={7} fill="#000" opacity={0.32} /> : null}
      <g transform={`translate(${ox},${oy})`}>
        <defs>
          <linearGradient id={gid} gradientUnits="userSpaceOnUse" x1={-40} y1={-200} x2={45} y2={40}>
            <stop offset="0" stopColor={mix(color, 0.28, 255)} /><stop offset="0.55" stopColor={color} /><stop offset="1" stopColor={mix(color, 0.22)} />
          </linearGradient>
          {lamp ? <radialGradient id={`lamp-${uid}`} cx={k.head[0]} cy={k.head[1]} r={420} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#ffe9a0" stopOpacity="0.42" /><stop offset="1" stopColor="#fff6c8" stopOpacity="0" /></radialGradient> : null}
        </defs>
        {lamp ? (() => {
          const o = k.head; const d1 = dir(lampDir - 14), d2 = dir(lampDir + 14);
          return <path d={`M ${o[0]} ${o[1]} L ${o[0] + d1[0] * 420} ${o[1] + d1[1] * 420} L ${o[0] + d2[0] * 420} ${o[1] + d2[1] * 420} Z`}
            fill={`url(#lamp-${uid})`} style={{ mixBlendMode: "screen" }} />;
        })() : null}
        {tankEl}
        {neon
          ? <g opacity={0.9} style={{ filter: "blur(5px)" }}>{body(color, color, 9)}</g>
          : <g>{body("#0a0b0e", "#0a0b0e", 5)}</g>}
        {neon ? <g>{body(color, color, 4)}</g> : null}
        <g>{body(near, back, 0)}</g>
        {lamp ? <circle cx={add(k.head, dir(k.tφ + pose.head + 40), 13)[0]} cy={add(k.head, dir(k.tφ + pose.head + 40), 13)[1]} r={5.5} fill="#fffbe0" /> : null}
      </g>
    </g>
  );
};
