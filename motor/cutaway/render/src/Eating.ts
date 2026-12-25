/** DEL PLATO A LA BOCA (25-12-2026, Luis: «cómo coge las cosas… cómo se los come»). Comiendo de un recipiente, la mano libre bajaba a la cadera entre bocado y bocado y el trozo aparecía
 *  allí, en el aire. Ahora el cuenco, el plato, la lata o la bolsa van delante de la barriga en una mano, y la otra hace el viaje entero: moja, sube por un arco, entra en la boca y vuelve a
 *  por más; con cuchara, tenedor o palillos, el cubierto apunta siempre a donde va y la mano queda detrás. Mismo ciclo que la boca (1,6 s: `Toon3D.chew`). Función pura del tiempo. */
import * as THREE from "three";
import { armLengths, handTo } from "./Gestures";
import { DISHES } from "./FoodPlates";
import { bellyOf, boxOf, rigOf } from "./Hold2";
import { pinHand } from "./Limbs";
import { noise } from "./Natural";

type Arm = { sh?: THREE.Object3D; el: THREE.Object3D };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const sm = (u: number) => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); };
/** Los de siempre (cubo de palomitas, patatas, bolsa, galletas, pavo…): con la mano. `top`: a qué altura está lo de dentro. */
const HANDY: Record<string, { tool: "hand"; way: "under" | "side"; top: number }> = { popcorn: { tool: "hand", way: "side", top: 0.12 }, fries: { tool: "hand", way: "side", top: 0.06 }, bag: { tool: "hand", way: "side", top: -0.03 }, cookies: { tool: "hand", way: "under", top: 0.03 }, sample_tray: { tool: "hand", way: "under", top: 0.03 }, turkey: { tool: "hand", way: "under", top: 0.06 }, ham: { tool: "hand", way: "under", top: 0.05 } };
export const eatWay = (name: string) => DISHES[name] ?? HANDY[name];
export const CYCLE = 1.6, TOOL_TIP = 0.142, TOOL_END = 0.022, TOOL_BIG = 1.36;   // el cubierto, cogido por el final del mango y algo más grande que a escala: con la mano de dibujo a media asta no se veía
/** Cuánto está en la boca (0 en el plato, 1 en la boca) y cuánto está cogiendo, en el instante `u` del ciclo. */
export const trip = (u: number) => ({ up: u < 0.25 ? sm(u / 0.25) : u < 0.55 ? 1 : u < 0.76 ? 1 - sm((u - 0.55) / 0.21) : 0, dip: u > 0.74 ? Math.sin((Math.PI * (u - 0.74)) / 0.26) : 0, full: u < 0.4 || u > 0.9 });

/** Coloca el recipiente `o` y lleva las dos manos. `tool`: el cubierto, o el trozo que se lleva en los dedos. */
export function eatFrom(o: THREE.Object3D, tool: THREE.Object3D | undefined, arms: [Arm, Arm], head: THREE.Object3D, base: [number, number, number], t: number, bt: number, name: string): void {
  const [LA, RA] = arms, torso = LA.sh?.parent; if (!torso || !RA.sh) return; const W = eatWay(name); if (!W) return; const L = armLengths(RA), S = RA.sh.position, B = boxOf(o), under = W.way === "under";
  torso.updateWorldMatrix(true, true); const ts = torso.getWorldScale(V()).x || 1, os = o.getWorldScale(V()).x / ts, hw = B.h.x * os, hd = B.h.z * os, hh = B.h.y * os * Math.cos(base[0]) + (under ? 0.8 * hd * Math.sin(Math.abs(base[0])) : 0);
  const f = V(0, 0, 1).transformDirection(torso.matrixWorld), turn = new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2(f.x, f.z)), inv = torso.getWorldQuaternion(new THREE.Quaternion()).invert(), dir = (x: number, y: number, z: number) => V(x, y, z).applyQuaternion(turn).applyQuaternion(inv);
  // el recipiente: algo a un lado, a la altura del codo, con lo de arriba por debajo de la barbilla
  const chin = torso.worldToLocal(head.localToWorld(V(0, 0.05, 0.2))).y, low = S.y - 0.8 * L[0] + 0.006 * noise(t * 0.9, 5), y = Math.min(low + (under ? hh + 0.045 : 0.35 * hh), chin - hh - 0.015), z = Math.max(bellyOf(torso, arms, low) + hd + 0.025, 0.36), C = V(-0.1 - Math.max(0, hw - 0.16) * 0.2, y, z);
  const q = turn.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(base[0], base[1], base[2] + 0.02 * noise(t * 1.1, 2), "YXZ"))), M = torso.localToWorld(C.clone()).sub(B.c.clone().multiplyScalar(os * ts).applyQuaternion(q));
  o.parent!.updateWorldMatrix(true, false); const put = () => { o.parent!.updateWorldMatrix(true, false); o.position.copy(o.parent!.worldToLocal(M.clone())); o.quaternion.copy(o.parent!.getWorldQuaternion(new THREE.Quaternion()).invert()).multiply(q); };
  const gl = C.clone(); if (under) gl.addScaledVector(dir(1, 0, 0), -0.32 * hw).add(V(0, -hh - 0.045, 0)).addScaledVector(dir(0, 0, 1), 0.05 * hd); else gl.addScaledVector(dir(1, 0, 0), -(hw + 0.02)).add(V(0, -0.25 * hh, 0)).addScaledVector(dir(0, 0, 1), 0.25 * hd);
  handTo(LA, gl, -1, 1, V(0.9, -0.75, -0.25)); const hl = rigOf(LA), inw = V(1, 0, 0).applyQuaternion(turn); if (hl) pinHand(hl, under ? { to: "flat", palm: [0, 1, 0] } : { to: "claw", palm: [inw.x, 0.12, inw.z] });
  // el viaje de la otra mano
  if (tool && W.tool !== "hand") tool.scale.setScalar(((tool.userData.s0t ??= tool.scale.x) as number) * TOOL_BIG);
  const u = (Math.max(0, bt) % CYCLE) / CYCLE, { up, dip, full } = trip(u), inside = torso.worldToLocal(V(0.02, W.top, 0.01).sub(B.c).multiplyScalar(os * ts).applyQuaternion(q).add(torso.localToWorld(C.clone())));
  const bite = u > 0.27 && u < 0.52 ? Math.sin((Math.PI * (u - 0.27)) / 0.25) : 0, mouth = torso.worldToLocal(head.localToWorld(V(0.012, 0.1, 0.375 - 0.045 * bite))), arc = Math.sin(Math.PI * up);
  const tip = inside.clone().add(V(0.028 * Math.sin(dip * 5), -0.02 * dip + 0.012, 0.018 * Math.cos(dip * 5) - 0.018)).lerp(mouth, up); tip.z += 0.09 * arc; tip.x += 0.03 * arc;
  const hand0 = W.tool === "hand", tl = hand0 ? 0.045 : (TOOL_TIP + TOOL_END) * (tool ? tool.getWorldScale(V()).x / ts : 0.3), away = V(0.86, 0.5, 0.1).lerp(V(0.94, -0.3, 0.2), up).normalize(), at = tip.clone().addScaledVector(away, tl);
  handTo(RA, at, 1, 1, V(0.95, -0.55, -0.15)); torso.updateWorldMatrix(false, true); const hr = rigOf(RA), pw = away.clone().negate().transformDirection(torso.matrixWorld);
  if (hr) pinHand(hr, { to: hand0 ? (u < 0.45 || u > 0.86 ? "grip" : "soft") : "grip", palm: hand0 ? [pw.x - 0.2, pw.y - 0.1, pw.z] : [-0.55 * inw.x - 0.35 * pw.x, -0.35, -0.55 * inw.z - 0.5] });
  put();   // al final: puede colgar del brazo que se acaba de mover
  if (!tool) return;
  // el cubierto sale de la mano (de donde haya llegado de verdad) y apunta a la comida; la cuchara, con la pala hacia arriba
  const from = hr ? hr.getWorldPosition(V()) : torso.localToWorld(at.clone()), to = torso.localToWorld(tip.clone()), Y = to.clone().sub(from).normalize(), Z = UP.clone().addScaledVector(Y, -UP.dot(Y)); if (Z.lengthSq() < 0.02) Z.set(0, 0, 1).addScaledVector(Y, -Y.z); Z.normalize();
  const wq = hand0 ? turn.clone() : new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(Y, Z), Y, Z)), wp = hand0 ? to : to.clone().addScaledVector(Y, -tl * ts * (TOOL_TIP / (TOOL_TIP + TOOL_END)));
  tool.parent!.updateWorldMatrix(true, false); tool.position.copy(tool.parent!.worldToLocal(wp)); tool.quaternion.copy(tool.parent!.getWorldQuaternion(new THREE.Quaternion()).invert()).multiply(wq);
  if (hand0) tool.visible = full; for (const c of tool.children) if (c.userData.load !== undefined) c.visible = c.userData.load === name && full;
}
