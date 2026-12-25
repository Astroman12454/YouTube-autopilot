/** LA GENTE DEL SITIO, DE LA MISMA SERIE (25-12-2026, Luis: «los personajes, los escenarios, mírala hasta el más mínimo detalle»). Los figurantes que pone cada
 *  sitio (los de la barra, los del banco del parque, los que pasan por la acera) tenían la cabeza pequeña, cuerpo de maniquí y un solo brazo que se movía: al lado
 *  del protagonista parecían de otra serie. El sitio se monta y se comprueba con ellos, y al terminar cada uno se cambia por alguien del reparto con su misma piel, su
 *  pelo, su ropa y lo que estaba haciendo. Aquí van su ficha y lo que hace en cada momento (función pura del tiempo); el cuerpo lo hace Toon3D (castFigures). */
import * as THREE from "three";
import { noise } from "./Natural";
import { onTrunk, stick, type Trunk } from "./Wear";

/* eslint-disable @typescript-eslint/no-explicit-any */
type O = Record<string, any>;
type P = THREE.Object3D;
export type FigInfo = { seed: number; ry: number; top: number; pants: number; skin: number; hairC: number; style: string; dress?: boolean; glasses?: boolean; beard?: boolean; mood?: number | string; wear?: number; wearC?: number;
  cap?: number; capKind?: "army" | "hard" | "ball"; medals?: boolean; elf?: boolean; veil?: boolean; phone?: boolean; ketchup?: boolean; act?: string; sit?: boolean; chairC?: number; still?: boolean; swat?: boolean; walk?: { off: number; sp: number; L: number; dir: number } };
const rnd = (n: number) => { const x = Math.sin(n * 91.3458 + 47.17) * 47453.5453; return x - Math.floor(x); };
const sm = (x: number) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); };
const tint = (c: number, k: number) => { const f = (s: number) => Math.max(0, Math.min(255, Math.round(((c >> s) & 255) * k))); return (f(16) << 16) | (f(8) << 8) | f(0); };
/** Cuántos se mueven de verdad en un sitio; los demás (los más lejanos) posan quietos y se funden en una sola malla. */
export const FIG_LIVE = 7;

/** Ficha de reparto con los rasgos del figurante. `base`: gente de los grupos (altura, complexión y zapatos de cada uno). */
export function figSpec(f: FigInfo, base: (seed: number, kind: string) => O): O {
  let s = 3 + (f.seed % 400); while (!!base(s, "").lashes !== !!f.dress) s++; const b = base(s, ""), style = f.style;
  const sp: O = { h: Math.min(1.84, b.h) * (f.elf ? 0.78 : 1), skin: f.skin, top: f.top, bottom: f.dress ? tint(f.top, 0.8) : f.pants, skirt: !!f.dress, shoes: b.shoes, belly: f.elf ? 1.0 : Math.min(1.16, b.belly), hair: style, hairC: f.hairC, glasses: !!f.glasses, lashes: !!f.dress, lips: b.lips, earrings: b.earrings, beard: f.beard && !f.dress ? f.hairC : undefined };
  if (f.cap !== undefined && f.capKind === "ball") { sp.hat = "cap"; sp.hatC = f.cap; } if (f.cap !== undefined || f.elf) { if (/^(spiky|puff|bun)$/.test(style)) sp.hair = "short"; }
  if (f.wear === 1 && !f.dress) sp.coat = f.wearC; else if (f.wear === 2 && !f.dress) { sp.hoodie = true; sp.top2 = tint(f.top, 0.82); } else if (f.wear === 3 && !f.dress) sp.tie = f.wearC; else if (f.wear === 4 && !f.dress) sp.stripe = f.wearC;
  if (sp.tie !== undefined && !sp.coat) sp.top = f.top; if (f.medals) sp.belly = 1.12; if (f.swat) Object.assign(sp, { swat: true, hair: "short", hat: undefined, coat: undefined, hoodie: false, tie: undefined, stripe: undefined });
  return sp;
}
/** Lo que no está en la ficha: casco de obra, gorra de plato con sus medallas, gorro y orejas de elfo, y el bote de kétchup del funeral. Devuelve el gorro de `hatPass`. */
export function dressFig(k: O, m: { head: P; torso: P; trunk: Trunk; RA: { el: P } }, f: FigInfo, plate: (color: number) => void): string | undefined {
  const { head, torso, trunk: T } = m;
  if (f.capKind === "army" && f.cap !== undefined) plate(f.cap);
  if (f.capKind === "hard" && f.cap !== undefined) { const h = k.group(0, 0.43, -0.01, head), d = k.mesh(new THREE.SphereGeometry(0.3, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), f.cap, 0, 0, 0, 0.024, h); d.scale.set(1, 0.82, 1.06); h.rotation.x = -0.08; const b = k.cyl(0.345, 0.36, 0.026, f.cap, 0, 0.004, 0.03, h, 34); b.scale.z = 1.12; [-0.09, 0, 0.09].forEach((x) => { const r = k.mesh(new THREE.TorusGeometry(0.285, 0.018, 8, 22, Math.PI), tint(f.cap!, 0.88), x, -0.005, 0, 0.004, h); r.rotation.y = Math.PI / 2; r.scale.set(1.06, 0.84 - Math.abs(x) * 0.5, 1); }); }
  if (f.elf) { const h = k.group(0, 0.45, -0.01, head); h.rotation.x = -0.12; const c = new THREE.LatheGeometry([[0.3, 0], [0.27, 0.12], [0.18, 0.28], [0.1, 0.42], [0.04, 0.54], [0.0005, 0.6]].map(([r, y]) => new THREE.Vector2(r, y)), 28), p = c.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), u = Math.max(0, (y - 0.12) / 0.48); p.setX(i, p.getX(i) + 0.34 * u * u); p.setY(i, y - 0.16 * u * u); } c.computeVertexNormals(); k.mesh(c, 0x2e9b4a, 0, 0, 0, 0.022, h); const t = k.mesh(new THREE.TorusGeometry(0.285, 0.05, 10, 32), 0xf6f6f2, 0, 0.01, 0, 0.012, h); t.rotation.x = Math.PI / 2; k.ball(0.05, 0xf2c84a, 0.35, 0.44, 0, h);
    [-1, 1].forEach((s) => { const e = k.mesh(new THREE.ConeGeometry(0.06, 0.22, 14), f.skin, s * 0.34, 0.33, 0, 0.014, head); e.rotation.z = -s * 1.15; e.scale.z = 0.6; }); }
  if (f.medals) [[-0.12, 0.47], [-0.06, 0.47], [0, 0.47], [-0.12, 0.4], [-0.06, 0.4], [0, 0.4]].forEach(([x, y], i) => { const g = k.group(0, 0, 0, torso); k.box(0.026, 0.03, 0.012, [0xd6262e, 0x2a6ad6, 0xf4f4f2][i % 3], 0, 0.022, 0, 0.004, g); const d = k.cyl(0.02, 0.02, 0.012, 0xf2c84a, 0, -0.006, 0.002, g, 14); d.rotation.x = Math.PI / 2; stick(g, T, x / T.sx / 0.2, y, 0.012); });
  void onTrunk; return f.veil ? "veil" : undefined;
}
export type FigDo = { pose: string; from: string; bt: number; mood: string; open: number; prop?: string; turn: number; head: number; film?: boolean };
const MOODS = ["happy", "neutral", "happy", "smug"], ACTS: Record<string, string> = { dance: "dance", cheer: "cheer", chant: "cheer", lift: "cheer", panic: "panic", laugh: "laugh", point: "point", follow: "walk" };
/** Qué hace alguien del sitio en el instante `t`. `him`: el protagonista, cuando hace algo gordo (KitSets.CROWD). `chat`: hacia dónde queda quien tiene al lado. */
export function figState(f: FigInfo, t0: number, him: { on: boolean; dx: number; dz: number; since: number; strong: boolean; stink: boolean; act: string }, weather: string, chat?: number): FigDo {
  const r = (j: number) => rnd(f.seed * 7 + j), ph = r(20) * 6.28, t = t0 + 1.2 * noise(t0 * 0.17, ph * 31), mood0 = typeof f.mood === "string" ? f.mood : MOODS[(f.mood ?? 0) % 4], look = (a: number) => 0.24 * Math.sin(a * 12.9898 + ph * 7.1);
  const T = 2.9 + 1.3 * r(21), u = t / T + r(22), i = Math.floor(u), bt = (u - i) * T, sway = look(i - 1) + (look(i) - look(i - 1)) * sm(bt / 0.7);
  const pick = (n: number): string => { const v = rnd(f.seed * 13 + n * 3.7); if (f.sit) return v < 0.4 ? "talk" : "stand"; return chat !== undefined && v < 0.42 ? "talk" : v < 0.56 ? "cross_arms" : v < 0.63 ? "think" : v < 0.68 ? "shrug" : v < 0.74 && mood0 === "happy" ? "laugh" : "stand"; };
  let q: FigDo = { pose: pick(i), from: pick(i - 1), bt, mood: mood0, open: 0, turn: f.ry + sway, head: 0 };
  if (q.pose === "talk") { q.open = 0.25 + 0.45 * Math.abs(Math.sin(t * 9.5 + ph)); if (chat !== undefined) q.head = chat; } else if (q.pose === "laugh") q.open = 0.5; else if (chat !== undefined && rnd(f.seed + i * 5.1) < 0.5) q.head = chat;
  if (f.act === "drink" || f.act === "eat") { const c = 3.6 + r(23), v = (t + ph) % c; q = { ...q, pose: f.act, from: f.act, bt: Math.min(v, 2.1), prop: f.act === "drink" ? "cup" : "burger", open: 0 }; }
  else if (f.act === "read") q = { ...q, pose: "stand", from: "stand", prop: "book", open: 0 }; else if (f.phone || f.ketchup) q = { ...q, pose: "stand", from: "stand", film: true, open: 0, turn: f.ry + 0.4 * sway };
  if (weather && !f.sit) { if (weather === "rain" || weather === "storm") q = { ...q, pose: "hide", from: "hide", bt: t0 + 3, mood: "sad", prop: undefined, film: false }; else if (weather === "snow") q = { ...q, pose: "shiver", from: "shiver", bt: t0 + 3, mood: "sad", prop: undefined, film: false }; }
  if (!him.on || f.still) return q; const d = Math.hypot(him.dx, him.dz); if (d > 13 || d < 0.6) return q;
  const lag = 0.16 + 0.3 * r(24) + 0.03 * d, e = t0 - him.since - lag; if (e <= 0) return q; const to = Math.atan2(him.dx, him.dz); let dy = to - q.turn; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); const w = sm(e / 0.32); q.turn += dy * w * (him.stink ? -0.5 : 0.85); q.head = 0;
  if (f.sit) return { ...q, mood: him.stink ? "disgust" : "shock", pose: "stand", open: him.strong && e < 1 ? 0.6 : 0 };
  const a = him.stink ? "cover" : ACTS[him.act]; if (a && a !== "walk") return { ...q, pose: a, from: q.pose, bt: e, mood: him.stink ? "disgust" : a === "panic" ? "scared" : "happy", open: a === "cheer" || a === "laugh" ? 0.4 + 0.4 * Math.abs(Math.sin(t * 7)) : a === "panic" ? 0.8 : 0, prop: undefined, film: false };
  return e < 1.1 && him.strong ? { ...q, pose: "recoil", from: q.pose, bt: e, mood: "shock", open: 0.55 } : { ...q, pose: q.prop ? q.pose : "stand", from: him.strong ? "recoil" : q.pose, bt: Math.max(0, e - 1.1), mood: him.strong ? "shock" : "confused", open: 0 };
}
