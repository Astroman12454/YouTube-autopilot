/** TIRAR DE ALGUIEN, COGIÉNDOLO (1-1-2027, veinte planos de «tira de él»: los puños se quedaban a un palmo del brazo). Cuando dos están emparejados (`pair`, Footing.pairUp o escrito) y uno tira (`pull`), sus dos manos van al antebrazo del otro,
 *  esté donde esté en ese fotograma; y si el otro tiene el brazo libre, se le va hacia quien tira, estirado. Si tiran los dos, cara a cara, las manos se cogen en medio. Se hace después de posar a todos. */
import * as THREE from "three";
import { actorIn } from "./Footing";
import { handTo, type Arm } from "./Gestures";
import { HANDS, pinHand, type Grip } from "./Limbs";

type O3 = THREE.Object3D;
type Link = { a: O3; b: O3; both: boolean };
/** Con estos gestos el brazo del que se llevan no está haciendo otra cosa. */
const FREE = new Set(["stand", "stare", "look", "talk", "shrug", "recoil", "shake_head", "nod", "walk", "think", "scared", "explain", "shiver", "sit"]);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** Quién tira de quién en este sitio. Una vez, con el sitio montado. */
export function tugPairs(scene: O3): Link[] {
  const L = scene.children.filter((g) => g.visible && g.userData.pieza === "actor"), out: Link[] = []; scene.updateMatrixWorld(true);
  for (const g of L) { const T = g.userData.tiraDe as { pair: number; gap: number; dz: number } | undefined, a = T && actorIn(g); if (!T || !a) continue; const x = g.position.x + T.pair * T.gap, z = g.position.z + T.dz; let best: O3 | null = null, d = 0.3;
    for (const h of L) { if (h === g) continue; const D = Math.hypot(h.position.x - x, h.position.z - z); if (D < d) { d = D; best = h; } } const b = best && actorIn(best); if (!b) continue;
    out.push({ a, b, both: !!(best as O3).userData.tiraDe }); }
  scene.userData.tirados = out; return out;
}
const grab = (A: Arm, to: Grip) => { A.el.traverse((h: O3) => { if (h.userData.handRig && HANDS.has(h)) pinHand(h, { to, stay: true }); }); A.el.userData.held = true; };
const reach = (A: Arm, w: THREE.Vector3, sd: number, max: number) => { const T = A.sh?.parent; if (T) handTo(A, T.worldToLocal(w.clone()), sd, 1, V(0.6, -1, 0), 1, max); };
/** En cada fotograma, ya posados los dos. */
export function tugPass(scene: O3) {
  for (const { a, b, both } of (scene.userData.tirados ?? []) as Link[]) {
    const act = a.userData.act as { pose?: string; busy?: boolean } | undefined, his = b.userData.act as { pose?: string; busy?: boolean } | undefined, A = a.userData.arms as Arm[] | undefined, B = b.userData.arms as Arm[] | undefined; if (act?.pose !== "pull" || !A?.[0]?.sh || !A[1]?.sh || !B?.[0]?.sh || !B[1]?.sh) continue;
    a.updateMatrixWorld(true); b.updateMatrixWorld(true); const s = a.getWorldScale(V()).x, chest = A[0].sh.getWorldPosition(V()).lerp(A[1].sh.getWorldPosition(V()), 0.5), sh = B.map((q) => q.sh!.getWorldPosition(V())), i = sh[0].distanceTo(chest) < sh[1].distanceTo(chest) ? 0 : 1, N = B[i];
    if (both) { const m = chest.clone().lerp(sh[0].clone().lerp(sh[1], 0.5), 0.5); m.y -= 0.02; m.addScaledVector(sh[0].clone().lerp(sh[1], 0.5).sub(chest).normalize(), 0.06 * s); const side = A[0].sh.getWorldPosition(V()).distanceTo(m) < A[1].sh.getWorldPosition(V()).distanceTo(m) ? 0 : 1; reach(A[side], m, side ? 1 : -1, 1.5); grab(A[side], "grip"); continue; }
    const free = !his?.busy && FREE.has(String(his?.pose)) && !N.el.userData.held; if (free) { const to = sh[i].clone().lerp(chest, 0.6); to.y = Math.min(sh[i].y, chest.y) - 0.16 * s; reach(N, to, i ? 1 : -1, 1.25); N.el.traverse((h: O3) => { if (h.userData.handRig && HANDS.has(h)) pinHand(h, { to: "open", stay: true }); }); N.el.userData.held = true; b.updateMatrixWorld(true); }
    const wrist = N.el.localToWorld(V(0, -0.2, 0)), fore = N.el.localToWorld(V(0, -0.1, 0)); if (wrist.distanceTo(chest) > 0.95 * s) continue;   // no llega: se queda como estaba
    const near = A[0].sh.getWorldPosition(V()).distanceTo(wrist) < A[1].sh.getWorldPosition(V()).distanceTo(wrist) ? 0 : 1; reach(A[near], wrist, near ? 1 : -1, 1.45); reach(A[1 - near], fore, near ? -1 : 1, 1.45); grab(A[0], "grip"); grab(A[1], "grip"); }
}
