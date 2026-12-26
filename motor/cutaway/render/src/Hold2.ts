/** COGIDO CON LAS DOS MANOS DE VERDAD (25-12-2026, hoja de los objetos con el acabado de serie). El regalo, el pavo, la tarta o el volante iban pegados a
 *  UNA mano, a un lado del cuerpo, y la otra quedaba abierta en el aire, sin tocarlos. Ahora van centrados delante de la barriga, por debajo de la barbilla
 *  y sin meterse en el cuerpo, y cada mano llega a su lado: por debajo del plato, a los costados de la caja o al aro del volante. Función pura del tiempo. */
import * as THREE from "three";
import { armLengths, handTo } from "./Gestures";
import { HANDS, pinHand } from "./Limbs";
import { noise } from "./Natural";

type Arm = { sh?: THREE.Object3D; el: THREE.Object3D };
type Way = "side" | "under" | "rim";
/** Por dónde se coge y a qué altura van las manos (en mitades de su alto: 0 el centro, −1 la base). */
const WAY: Record<string, [Way, number]> = { gift: ["side", -0.5], toaster: ["side", -0.35], bomb: ["side", -0.45], trophy: ["side", -0.1], pie: ["under", -1], pizza_box: ["under", -1], turkey: ["under", -1], ham: ["side", -0.35], cookies: ["under", -1],
  sample_tray: ["under", -1], steering_wheel: ["rim", 0.1], parcel: ["side", -0.35], laptop: ["under", -1], controller: ["side", -0.35],
  moving_box: ["under", -1], moving_box_gary: ["under", -1], plate_tower: ["under", -1], foil_plate: ["under", -1], salad_bowl: ["side", -0.3], salad_plain: ["side", -0.3], salad_bears: ["side", -0.3], ice_bag: ["side", -0.35], ice_baby: ["under", -1], mac_tray: ["side", -0.25], mac_tray_blue: ["side", -0.25], mac_tray_green: ["side", -0.25], reunion_tee: ["rim", 0.72] };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
type Box = { c: THREE.Vector3; h: THREE.Vector3 };
const BOXES = new WeakMap<THREE.Object3D, Box>(), BELLY = new WeakMap<THREE.Object3D, number>(), RIGS = new WeakMap<THREE.Object3D, THREE.Object3D | null>();
/** Centro y mitades del objeto en sus propias medidas (sin vapor, migas, sombra ni gotas). */
export function boxOf(o: THREE.Object3D): Box {
  const hit = BOXES.get(o); if (hit) return hit; o.updateWorldMatrix(true, true); const inv = o.matrixWorld.clone().invert(), M = new THREE.Matrix4(), all = new THREE.Box3(), one = new THREE.Box3();
  o.traverse((m) => { const q = m as THREE.Mesh; if (!q.isMesh || q.userData.blob || ["steam", "crumb", "splash", "rest"].some((n) => { for (let a: THREE.Object3D | null = q; a && a !== o; a = a.parent) if (a.userData[n] !== undefined || a.name === "palo") return true; return false; })) return;
    if (!q.geometry.boundingBox) q.geometry.computeBoundingBox(); all.union(one.copy(q.geometry.boundingBox!).applyMatrix4(M.multiplyMatrices(inv, q.matrixWorld))); });
  const b = all.isEmpty() ? { c: V(), h: V(0.1, 0.1, 0.1) } : { c: all.getCenter(V()), h: all.getSize(V()).multiplyScalar(0.5) }; BOXES.set(o, b); return b;
}
/** Hasta dónde sale la barriga por delante (medidas del tronco), a la altura de las manos. */
export function bellyOf(torso: THREE.Object3D, arms: Arm[], y: number): number {
  const hit = BELLY.get(torso); if (hit !== undefined) return hit; torso.updateWorldMatrix(true, true); const inv = torso.matrixWorld.clone().invert(), M = new THREE.Matrix4(), v = V(), skip = new Set<THREE.Object3D>(arms.map((A) => A.sh!)); let z = 0.12;
  const walk = (o: THREE.Object3D) => { if (!o.visible || skip.has(o) || o.userData.head || o.userData.addon) return; const m = o as THREE.Mesh; if (m.isMesh && m.geometry.attributes.position) { M.multiplyMatrices(inv, m.matrixWorld); const p = m.geometry.attributes.position, n = Math.max(1, Math.floor(p.count / 900));
    for (let i = 0; i < p.count; i += n) { v.fromBufferAttribute(p, i).applyMatrix4(M); if (Math.abs(v.x) < 0.16 && v.y > y - 0.22 && v.y < y + 0.22) z = Math.max(z, v.z); } } o.children.forEach(walk); };
  torso.children.forEach(walk); BELLY.set(torso, z); return z;
}
export const rigOf = (A: Arm) => { let h = RIGS.get(A.el); if (h === undefined) { h = A.el.children.find((c) => c.userData.handRig && HANDS.has(c)) ?? null; RIGS.set(A.el, h); } return h; };

export const canHoldBoth = (name: string) => name in WAY;
/** Coloca `o` delante del cuerpo y lleva las dos manos a él. `jolt`: bote del susto (m); `wob`: ladeo; `give`: cuánto lo ofrece hacia delante (0–1). Devuelve el sitio y el giro que le tocan (mundo). */
export function holdBoth(o: THREE.Object3D, arms: [Arm, Arm], head: THREE.Object3D, base: [number, number, number], t: number, jolt = 0, wob = 0, give = 0): void {
  const [LA, RA] = arms, torso = LA.sh?.parent; if (!torso || !RA.sh) return; const [way, at] = (o.userData.way as [Way, number] | undefined) ?? WAY[String(o.userData.propName)], L = armLengths(RA), S = RA.sh.position, B = boxOf(o);
  torso.updateWorldMatrix(true, true); const ts = torso.getWorldScale(V()).x || 1, os = o.getWorldScale(V()).x / ts, hw = B.h.x * os, hd = B.h.z * os, hh = B.h.y * os * Math.cos(base[0]) + (way === "under" ? 0.8 * hd * Math.sin(Math.abs(base[0])) : 0);   // todo en medidas del tronco; un plato vencido hacia el público baja por delante
  // el giro del cuerpo, sin la inclinación: el objeto se mantiene derecho y mira a donde mira él
  const f = V(0, 0, 1).transformDirection(torso.matrixWorld); const yaw = Math.atan2(f.x, f.z), turn = new THREE.Quaternion().setFromAxisAngle(UP, yaw);
  // sitio: a la altura del codo, por delante de la barriga y con lo de arriba por debajo de la barbilla
  const low = S.y - 0.86 * L[0] - 0.03 + 0.05 * give + 0.008 * noise(t * 0.9, 5), chin = torso.worldToLocal(head.localToWorld(V(0, 0.06, 0.2))).y, hold = way === "under" ? 1 : -at;   // `low`: dónde van las manos
  let y = low + hold * hh + (way === "under" ? 0.045 : 0); y = Math.max(y - 0.24, Math.min(y, chin - hh)); const hy = y - hold * hh - (way === "under" ? 0.045 : 0);
  const z = Math.max(bellyOf(torso, arms, low) + hd + 0.02, 0.36) + 0.13 * give, C = V(0.012 * noise(t * 0.7, 9), y, z);
  // manos: el lado de cada una, en el eje del objeto
  const inv = torso.getWorldQuaternion(new THREE.Quaternion()).invert(), ax = V(1, 0, 0).applyQuaternion(turn).applyQuaternion(inv), fw = V(0, 0, 1).applyQuaternion(turn).applyQuaternion(inv);
  ([[LA, -1], [RA, 1]] as const).forEach(([A, sd]) => {
    const p = C.clone().setY(hy); if (way === "under") { const sl = (o.userData.slope as number | undefined) ?? 0, far = Math.max(0.1, 0.62 * hw); p.addScaledVector(ax, sd * far).addScaledVector(fw, 0.1 * hd); if (sl) p.y += sd * sl < 0 ? 2 * far * Math.tan(Math.abs(sl)) : 0; }   // lo que va inclinado (el bebé): cada mano, a su altura
    else if (way === "rim") p.addScaledVector(ax, sd * hw * 0.93); else p.addScaledVector(ax, sd * (hw + 0.026)).addScaledVector(fw, 0.35 * hd);
    handTo(A, p, sd, 1, V(0.9, -0.75, -0.25)); const h = rigOf(A); if (!h) return; const inw = V(-sd, 0, 0).applyQuaternion(turn);
    pinHand(h, way === "under" ? { to: "flat", palm: [0, 1, 0] } : way === "rim" ? { to: "fist", palm: [inw.x, 0, inw.z] } : { to: "claw", palm: [inw.x, 0.15, inw.z] }); });
  // el objeto, en su sitio, derecho (y vencido lo que le toque al plato)
  const q = turn.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(base[0], base[1], base[2] + wob, "YXZ"))), W = torso.localToWorld(C.clone().add(V(0, jolt, 0))); W.sub(B.c.clone().multiplyScalar(os * ts).applyQuaternion(q));
  o.parent!.updateWorldMatrix(true, false); o.position.copy(o.parent!.worldToLocal(W)); o.quaternion.copy(o.parent!.getWorldQuaternion(new THREE.Quaternion()).invert()).multiply(q);
}

/** A qué altura queda el centro de un objeto apoyado sobre su base (m, ya con su tamaño): la bolsa de la compra esperaba hundida en el suelo y solo se le veían las barras de pan (26-12-2026). */
export const restHeight = (o: THREE.Object3D, base: [number, number, number] = [0, 0, 0]): number => {   // `base`: cómo se tumba (el perrito caliente va de lado)
  const B = boxOf(o), up = V(0, 1, 0).applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, base[1], base[2], "YXZ")).invert()); return (Math.abs(up.x) * B.h.x + Math.abs(up.y) * B.h.y + Math.abs(up.z) * B.h.z - up.dot(B.c)) * o.getWorldScale(V()).y;
};
/** RECOGER ALGO GRANDE (26-12-2026): espera en el suelo, delante de los pies; las dos manos bajan a sus costados, lo suben y acaba como siempre (`holdBoth`). Con una sola mano, la caja de la mudanza
 *  subía pegada a un puño. `reach`: cuánto han llegado las manos (0–1); `up`: cuánto lo ha levantado (0 en el suelo, 1 en brazos); `floor`: dónde apoya su base (mundo). */
export function liftBoth(o: THREE.Object3D, arms: [Arm, Arm], head: THREE.Object3D, base: [number, number, number], t: number, reach: number, up: number, floor: THREE.Vector3): void {
  const torso = arms[0].sh?.parent; if (!torso || !arms[1].sh) return; const was = arms.map((A) => ({ sh: A.sh!.quaternion.clone(), el: A.el.quaternion.clone() }));
  holdBoth(o, arms, head, base, t); if (up >= 1) return;
  const W1 = o.getWorldPosition(V()), q1 = o.getWorldQuaternion(new THREE.Quaternion()), s = o.getWorldScale(V()).x, B = boxOf(o), f = V(0, 0, 1).transformDirection(torso.parent!.matrixWorld), q0 = new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2(f.x, f.z)), q = q0.clone().slerp(q1, up);
  const at = V(floor.x, floor.y + (B.h.y - B.c.y) * s, floor.z).lerp(W1, up), side = V(1, 0, 0).applyQuaternion(q), mid = at.clone().add(B.c.clone().multiplyScalar(s).applyQuaternion(q));
  arms.forEach((A, i) => { const sd = i ? 1 : -1, p = mid.clone().addScaledVector(side, sd * (B.h.x * s * (1 - 0.3 * up) + 0.03)); p.y += B.h.y * s * (0.25 - 0.95 * up);   // de los costados, y por debajo cuando ya está arriba
    A.sh!.quaternion.copy(was[i].sh); A.el.quaternion.copy(was[i].el); handTo(A, torso.worldToLocal(p), sd, reach, V(0.9, -0.4, -0.35)); const h = rigOf(A); if (h) pinHand(h, reach > 0.55 ? { to: up > 0.8 ? "flat" : "claw", palm: up > 0.8 ? [0, 1, 0] : [-sd * side.x, 0.1, -sd * side.z] } : { to: "open", palm: [-sd * side.x, -0.4, -sd * side.z] }); });
  o.parent!.updateWorldMatrix(true, false); o.position.copy(o.parent!.worldToLocal(at)); o.quaternion.copy(o.parent!.getWorldQuaternion(new THREE.Quaternion()).invert()).multiply(q);
}

/** ESCRIBIR (25-12-2026, vídeo del jefe: el boli iba pegado a la hoja, la mano que escribía no lo tocaba y los dedos de la otra atravesaban el papel). La libreta, delante del pecho y
 *  vuelta hacia el público, sujeta por un lado; la otra mano lleva el boli y va escribiendo los renglones; al acabar la hoja, empieza otra. */
export const LINE_S = 0.6, PAD_BIG = 1.4;
export function writeOn(o: THREE.Object3D, arms: [Arm, Arm], t: number, bt: number): void {
  const [LA, RA] = arms, torso = LA.sh?.parent; if (!torso || !RA.sh) return; torso.updateWorldMatrix(true, true); const ts = torso.getWorldScale(V()).x || 1, S = RA.sh.position, z = Math.max(bellyOf(torso, arms, S.y - 0.24) + 0.14, 0.42);
  const f = V(0, 0, 1).transformDirection(torso.matrixWorld), yaw = Math.atan2(f.x, f.z) * 0.62, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.3, yaw, 0.07 + 0.012 * noise(t * 1.1, 4), "YXZ")), C = V(-0.02, S.y - 0.17 + 0.008 * noise(t * 0.8, 8), z);
  if (!o.userData.s0w) o.userData.s0w = o.scale.x; const s0 = o.userData.s0w as number; o.scale.setScalar(s0 * PAD_BIG); const W = torso.localToWorld(C.clone());
  const os = s0 * PAD_BIG * (o.parent!.getWorldScale(V()).x || 1), pad = (x: number, y: number, zz: number) => torso.worldToLocal(V(x, y, zz).multiplyScalar(os).applyQuaternion(q).add(W));
  // renglones: los tres se escriben uno detrás de otro y la hoja vuelve a empezar
  const c = (Math.max(0, bt) / LINE_S) % 3.35, i = Math.min(2, Math.floor(c)), u = Math.min(1, (c - i) / 0.82), lines = o.children.filter((m) => m.userData.line !== undefined), pen = o.children.find((m) => m.userData.pen), ly = [0.03, -0.01, -0.05][i], back = Math.max(0, (c - i - 0.82) / 0.18), x = -0.06 + 0.12 * (c < 3 ? u * (1 - back) : 1);
  for (const m of lines) { const k = (m.userData.line as number) < i ? 1 : m.userData.line === i ? u : 0; m.visible = k > 0.02; m.scale.x = Math.max(0.02, k); m.position.x = -0.06 + 0.06 * k; }
  const tip = V(x, ly + 0.006 * Math.sin(bt * 46) * (back > 0 ? 0 : 1), 0.013 + 0.03 * Math.sin(Math.PI * back)), dir = V(0.42, 0.42, 0.8).normalize();
  if (pen) { pen.position.copy(tip).addScaledVector(dir, 0.068); pen.quaternion.setFromUnitVectors(UP, dir); }
  const at = tip.clone().addScaledVector(dir, 0.085); handTo(RA, pad(at.x + 0.012, at.y - 0.004, at.z + 0.01), 1, 1, V(0.9, -0.8, -0.2)); const hr = rigOf(RA), n = V(0, 0, 1).applyQuaternion(q); if (hr) pinHand(hr, { to: "grip", palm: [-0.45 - n.x * 0.5, -0.55, -n.z * 0.6] });
  handTo(LA, pad(-0.098, -0.05, -0.022), -1, 1, V(0.9, -0.75, -0.25)); const hl = rigOf(LA), inw = V(1, 0, 0).applyQuaternion(q); if (hl) pinHand(hl, { to: "claw", palm: [inw.x, 0.1, inw.z] });
  o.parent!.updateWorldMatrix(true, false); o.position.copy(o.parent!.worldToLocal(W.clone())); o.quaternion.copy(o.parent!.getWorldQuaternion(new THREE.Quaternion()).invert()).multiply(q);   // al final: cuelga del antebrazo que escribe, que se acaba de mover
}
/** La libreta, cuando ya no se escribe: a su tamaño, con sus renglones y el boli encima. */
export function padAtRest(o: THREE.Object3D): void {
  o.scale.setScalar(o.userData.s0w as number); for (const m of o.children) { if (m.userData.line !== undefined) { m.visible = true; m.scale.x = 1; m.position.x = 0; } else if (m.userData.pen) { m.position.set(0.06, -0.03, 0.03); m.quaternion.setFromEuler(new THREE.Euler(0, 0, -0.5)); } }
}
Object.assign(WAY, { pillow: ["side", -0.3], bowling_ball: ["under", -1], piggy_bank: ["side", -0.35], plant_pot: ["side", -0.6], fishbowl: ["side", -0.4] });   // Props29.ts
