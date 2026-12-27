import * as THREE from "three";
import { handTo, type H } from "./Gestures";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Kit = any; type Arm = Parameters<typeof handTo>[0]; type LegG = { hip: THREE.Object3D; knee: THREE.Object3D };

/** MOVIMIENTOS QUE SE VEN HACER (27-12-2026, F-14 a F-17; Luis: «tiene que verse como un mundo real»). Con «te sientas» ya salía sentado; lo que cogía de una mesa le salía de detrás de la
 *  espalda, y las escaleras no existían. Todo son cuentas puras del tiempo del plano. */
const sm = (u: number) => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); }, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ---- sentarse y levantarse: los pies no se mueven del suelo; es la cadera la que va hacia atrás y baja hasta la silla
export const SIT_AT = 0.12, SIT_S = 0.62, RISE_S = 0.7, SEATED = 1.5, SEAT_DROP = 0.3;
/** Cuánto está sentado (0 de pie, 1 sentado). */
export const seatedK = (pose: string, bt: number) => pose === "sit_down" ? sm((bt - SIT_AT) / (SIT_S - SIT_AT)) : 1 - sm(bt / RISE_S);
/** Lo que la frase dice que hace (`does`, engine/moves.py). Con «te sientas», la primera parte del plano es el gesto de sentarse y después está sentado como siempre (lo funde `Body.blended`). */
export function acted<P extends { pose?: string; bt: number; from?: string; does?: string }>(p: P): P {
  if (p.does === "sit_down" && p.from !== "sit") return p.bt < SIT_S ? { ...p, pose: "sit_down" } : { ...p, from: "sit_down", fromBt: SIT_S, bt: p.bt - SIT_S };
  if (p.does === "stairs_up" || p.does === "stairs_down" || p.pose === "climb") return { ...p, pose: "climb", down: p.does === "stairs_down", hurry: p.pose === "run", fx: Math.min((p as { fx?: number }).fx ?? 0.5, 0.44) };
  return p.does?.startsWith("from_") && p.pose === "grab" ? { ...p, tabled: true, fx: Math.min((p as { fx?: number }).fx ?? 0.5, 0.4) } : p;   // un poco a la izquierda, para que el mueble quepa entero
}
export function chairMove(pose: string, { q, bt, t }: H): boolean {
  const k = seatedK(pose, bt), a = SEATED * k, T = -q.L.knee.position.y, lean = Math.sin(Math.PI * k), sit = pose === "sit_down", over = sit && bt > SIT_S - 0.1 ? 0.02 * Math.sin((bt - SIT_S + 0.1) * 30) : 0;
  for (const g of [q.L, q.R]) { g.hip.rotation.set(-a, 0, 0); g.knee.rotation.set(a, 0, 0); }
  const y = -SEAT_DROP * (1 - Math.cos(a)) / (1 - Math.cos(SEATED)) - over, fwd = T * (Math.sin(SEATED) - Math.sin(a)), yaw = q.body.rotation.y;
  q.body.rotation.x = q.body.rotation.z = 0; q.body.position.set(Math.sin(yaw) * fwd, y, Math.cos(yaw) * fwd); q.L.hip.userData.sitHip = true; q.L.hip.userData.seatOff = [fwd, -SEAT_DROP - y];
  q.torso.rotation.set(0.5 * lean + 0.02 * Math.sin(t * 2), 0, 0); q.head.rotation.x -= 0.32 * lean;
  for (const sd of [-1, 1]) { const A = sd < 0 ? q.LA : q.RA, side = V(0.36 * sd, -0.12, 0.06), thigh = V(0.2 * sd, 0.02, 0.32); handTo(A as Arm, sit ? side.lerp(k > 0.5 ? thigh : V(0.34 * sd, 0.0, 0.2), k) : side.lerp(thigh, sm(k * 1.6)), sd, 1, V(1, 0.1, -0.5)); }
  return true;
}

// ---- escaleras: cada pie se planta en su peldaño y no resbala; la cadera va por donde le dejan las piernas
export const STEPS = 5, STEP_D = 0.25, STEP_H = 0.17;
/** Peldaños andados. Un poco antes de acabar el plano ya está arriba. */
export const climbU = (bt: number, dur = 2.6, run = false) => Math.max(0, Math.min(STEPS + 1, (bt - 0.08) * Math.max(run ? 3.6 : 1.5, Math.min(run ? 5 : 3, (STEPS + 1) / Math.max(1, dur - 0.35)))));
export const stepY = (i: number, down: boolean) => (down ? STEPS - Math.max(0, Math.min(STEPS, i)) : Math.max(0, Math.min(STEPS, i))) * STEP_H;
/** Dónde está el pie `j` (0 el que sale primero) en metros desde el arranque: [x, y, en el aire 0–1]. */
export function footStep(u: number, j: number, down: boolean): [number, number, number] {
  const n = Math.floor(u), f = u - n, moves = n % 2 === j, clamp = (i: number) => Math.max(0, Math.min(STEPS, i));
  if (!moves) { const i = clamp(n); return [i * STEP_D, stepY(i, down), 0]; }
  const a = clamp(n - 1), b = clamp(n + 1); if (a === b) return [a * STEP_D, stepY(a, down), 0];
  const w = sm((f - 0.08) / 0.8), y0 = stepY(a, down), y1 = stepY(b, down), top = Math.max(y0, y1), up = Math.sin(Math.PI * w);
  return [mix(a, b, sm((w - 0.12) / 0.88)) * STEP_D, down ? mix(y0, y1, sm((w - 0.3) / 0.7)) + 0.07 * up : Math.min(top + 0.09, mix(y0, y1, sm(w * 1.7)) + 0.11 * up), up];
}
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** Avance del cuerpo, en peldaños: el peso va cayendo sobre el pie que ya está puesto. */
const bodyU = (u: number) => Math.min(STEPS, Math.max(0, u - 0.42 * sm(u * 1.5)) );
export function climbLegs({ p, q, bt, t }: H, flat?: (knee: THREE.Object3D, ang: number, S: number) => void): boolean {
  const c = p as unknown as { down?: boolean; dur?: number; hurry?: boolean }, down = !!c.down, sc = q.body.parent?.scale.x || 1, u = climbU(bt, c.dur, c.hurry), legsQ = [q.R, q.L] as unknown as LegG[];
  const T = -q.L.knee.position.y, h = q.L.hip.position.y, S = h - T, ank = 0.12 * S / 0.36, S1 = S - ank, Lw = (T + S1) * 0.995, x = bodyU(u) * STEP_D, yaw = 1.0;
  const hipY = (v: number) => { const X = bodyU(v) * STEP_D; let m = Infinity; for (const j of [0, 1]) { const [fx, fy, air] = footStep(v, j, down), dx = Math.abs(fx - X) / sc + 0.05; m = Math.min(m, fy / sc + ank + Math.sqrt(Math.max(0.02, Lw * Lw - dx * dx)) + 0.45 * air);   /* el pie que aún va por el aire tira poco a poco: la cadera ya baja con él y no de golpe al pisar */ } return m; };
  // lo que dejan las piernas, sin tirones: el mínimo de alrededor, promediado (nunca pasa de lo que la pierna alcanza), como en Gait.ts
  const N = 5, R = Array.from({ length: 4 * N + 1 }, (_, i) => hipY(Math.max(0, Math.min(STEPS + 1, u + (i - 2 * N) * 0.1)))); let H = 0;
  for (let i = -N; i <= N; i++) { let lo = Infinity; for (let j = -N; j <= N; j++) lo = Math.min(lo, R[i + j + 2 * N]); H += lo / (2 * N + 1); } H -= 0.004;
  q.body.rotation.set(0, yaw, 0); q.body.position.set((x - (STEPS * STEP_D) / 2) / sc, H - h, 0);
  legsQ.forEach((g, j) => { const [fx, fy, air] = footStep(u, j, down), dx = (fx - x) / sc - g.hip.position.x * Math.cos(yaw), dy = H - (fy / sc + ank), d = Math.min(T + S1 - 1e-4, Math.max(Math.abs(T - S1) + 1e-3, Math.hypot(dx, dy)));
    const knee = Math.PI - Math.acos(Math.max(-1, Math.min(1, (T * T + S1 * S1 - d * d) / (2 * T * S1)))), al = Math.acos(Math.max(-1, Math.min(1, (T * T + d * d - S1 * S1) / (2 * T * d))));
    g.hip.rotation.order = "YXZ"; g.hip.rotation.set(-(Math.atan2(dx, dy) + al), Math.PI / 2 - yaw, 0); g.knee.rotation.set(knee, 0, 0); flat?.(g.knee, 0.3 * air - (g.hip.rotation.x + knee), S); });
  const go = u > 0 && u < STEPS + 0.9 ? 1 : 0, s = Math.sin(Math.PI * u), lean = down ? -0.06 : 0.16; q.torso.rotation.set(lean * go + 0.02 * Math.sin(t * 2), -0.1 * s * go, 0); q.head.rotation.x += (down ? 0.16 : -0.1) * go;
  for (const sd of [-1, 1]) { const A = sd < 0 ? q.LA : q.RA; if (p.prop && (q.inLeft ? sd < 0 : sd > 0)) { handTo(A as Arm, V(0.32 * sd, 0.3, 0.36), sd, 1, V(0.9, -0.8, -0.2)); continue; } const w = s * sd * go; handTo(A as Arm, V(0.36 * sd, 0.0 + 0.14 * Math.abs(w), 0.08 + 0.3 * w), sd, 1, V(0.8, -0.4, -0.8)); }
  return true;
}
/** La escalera del plano: peldaños de madera con su contrahuella blanca, macizos hasta el suelo, y arriba el rellano, que sigue hasta salirse del cuadro. */
export function buildStairs(k: Kit, scene: THREE.Object3D, down: boolean) {
  const g = k.group(0, 0, 0, scene) as THREE.Group; g.visible = false; g.userData.air = true; const W = 1.15, x0 = -(STEPS * STEP_D) / 2, wood = 0xb9793f, wall = 0xe9e2d2;
  for (let i = 1; i <= STEPS; i++) { const n = down ? STEPS - i : i, last = n === STEPS, w = STEP_D, y = n * STEP_H, x = x0 + i * STEP_D; if (n <= 0) continue; if (last && !down) { land(x - w / 2, 1); continue; } k.box(w + 0.12, y - 0.045, W - 0.004 * n, wall, x + (down ? -0.06 : 0.06), (y - 0.045) / 2, 0, 0.004, g); k.box(w + 0.04, 0.045, W + 0.05, wood, x - (down ? -0.02 : 0.02), y - 0.0225, 0, 0.012, g); }
  if (down) land(x0 + STEP_D / 2, -1);
  function land(edge: number, dir: number) { const y = STEPS * STEP_H, L = 3; k.box(L, y - 0.045, W, wall, edge + dir * L / 2, (y - 0.045) / 2, 0, 0.006, g); k.box(L + 0.04, 0.045, W + 0.05, wood, edge + dir * (L / 2 - 0.02), y - 0.0225, 0, 0.012, g); }
  return { g, update(on: boolean, X: number, Z: number) { g.visible = on; g.position.set(X, 0, Z); } };
}

// ---- coger algo de una mesa
export const TABLE_AT = { x: 0.64, z: 0.12, y: 0.84 };
export function buildTable(k: Kit, scene: THREE.Object3D, kind: "table" | "counter") {
  const g = k.group(0, 0, 0, scene) as THREE.Group, top = TABLE_AT.y; g.visible = false; g.userData.air = true;
  if (kind === "table") { k.box(0.72, 0.05, 0.5, 0xb9793f, 0, top - 0.025, 0, 0.015, g); k.box(0.62, 0.1, 0.4, 0xa3672f, 0, top - 0.1, 0, 0.01, g); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.box(0.055, top - 0.05, 0.055, 0x9a5f2c, 0.28 * x, (top - 0.05) / 2, 0.18 * z, 0.012, g); }
  else { k.box(0.74, top - 0.13, 0.46, 0x6f93b4, 0, (top - 0.13) / 2 + 0.08, 0, 0.012, g); k.box(0.7, 0.08, 0.4, 0x3d4a5a, 0, 0.04, 0, 0.004, g); k.box(0.82, 0.05, 0.54, 0xf2ead8, 0, top - 0.025, 0, 0.016, g); for (const s of [-1, 1]) { k.box(0.32, top - 0.27, 0.02, 0x7fa3c4, 0.175 * s, (top - 0.13) / 2 + 0.08, 0.232, 0.01, g); k.box(0.018, 0.13, 0.03, 0xd9dee5, 0.05 * s, top - 0.3, 0.25, 0.006, g); } }
  return { g, update(on: boolean, X: number, Z: number, sd = 1) { g.visible = on; g.position.set(X + (TABLE_AT.x + 0.17) * sd, 0, Z + TABLE_AT.z - 0.16);   /* por detrás de la mano: lo que ya ha cogido va por delante del tablero */ } };
}
