/** LOS OBJETOS SON SIEMPRE LOS MISMOS (26-12-2026, vídeo del móvil perdido; norma de Luis: mismos tamaños y proporciones en todos los planos).
 *  · Lo que está en el suelo no se mueve. Lo que se agacha a coger espera en el suelo y lo que se le cae se queda en él, pero su sitio se sacaba de donde estuviera la mano en CADA fotograma: mientras
 *    bajaba el brazo, el móvil daba la vuelta por el suelo, le atravesaba los pies y desaparecía. Ahora se coloca al personaje un momento en el instante en que lo agarra (o en que se le cae) y ahí se
 *    queda. Es función pura del tiempo, como las estelas (Smear.ts).
 *  · Lo que lleva no se estira con el brazo. En un gesto rápido el brazo da un tirón de dibujo (Cartoon.ts, hasta la mitad más largo) y la hamburguesa, el móvil o el billete se estiraban con él. */
import * as THREE from "three";

/** Segundos desde que empieza el gesto en que la mano y el objeto se separan (`drop`) o se juntan (`grab`). */
export const SPOT_AT = { grab: 0.38, drop: 0.2 } as const;
type O = THREE.Object3D; const V = new THREE.Vector3(), M = new THREE.Matrix4();
const ARMS = new WeakMap<O, O[]>(), armsOf = (root: O) => { let q = ARMS.get(root); if (!q) { q = []; const m = q; root.traverse((o) => { if (o.userData.armSide) m.push(o); }); if (m.length) ARMS.set(root, q); } return q; };
const isThing = (o: O) => !!(o.userData.propName || o.userData.thing);
/** Los brazos con su largo de verdad mientras se coloca lo que llevan. Devuelve lo que hay que ponerles después. */
export function armsPlain(root: O): THREE.Vector3[] {
  return armsOf(root).map((a) => { const s = a.scale.clone(); if (Math.abs(s.y - 1) > 1e-4) a.scale.set(1, 1, 1); for (const e of a.children) for (const o of e.children) if (isThing(o)) o.matrixAutoUpdate = true; return s; });
}
export function armsBack(root: O, was: THREE.Vector3[]) { armsOf(root).forEach((a, i) => { if (was[i]) a.scale.copy(was[i]); }); }
/** Con el tirón del brazo ya dado: cada objeto que cuelga de él vuelve a su forma; el de la mano va con la mano y el del suelo se queda donde estaba. */
export function thingsTrue(root: O) {
  for (const a of armsOf(root)) {
    if (Math.abs(a.scale.y - 1) < 0.004 || !a.visible) continue; const L: O[] = []; for (const e of a.children) for (const o of e.children) if (o.visible && isThing(o)) L.push(o); if (!L.length) continue;
    a.updateWorldMatrix(true, true); const at = L.map((o) => (((o.userData.floorK as number) ?? 0) > 0 && (o.userData.floorW as THREE.Vector3 | undefined)?.clone()) || o.getWorldPosition(new THREE.Vector3())), was = a.scale.clone();
    a.scale.set(1, 1, 1); a.updateWorldMatrix(false, true); const how = L.map((o) => [o.getWorldQuaternion(new THREE.Quaternion()), o.getWorldScale(new THREE.Vector3())] as const); a.scale.copy(was); a.updateWorldMatrix(false, true);
    L.forEach((o, i) => { M.compose(at[i], how[i][0], how[i][1]); o.matrix.copy(o.parent!.matrixWorld).invert().multiply(M); o.matrixAutoUpdate = false; o.updateMatrixWorld(true); });
  }
}
/** Deja en `root.userData.floorAt` dónde descansa el objeto, o nada si ahora mismo no está en el suelo. `pose(dt)` coloca al personaje como estaba hace `dt` segundos (negativo: como estará). */
/** `at`: cuándo se le va de la mano, si no es al principio (el que resbala corre antes en el sitio: Spills.ts). */
export function floorSpot(root: O, kind: "grab" | "drop" | null, bt: number, pose: (dt: number) => void, at?: number) {
  armsPlain(root); root.userData.floorAt = undefined; if (!kind || (kind === "grab" ? bt > SPOT_AT.grab + 0.12 : bt < (at ?? 0.12))) return;
  pose(bt - (kind === "drop" && at !== undefined ? at + 0.08 : SPOT_AT[kind])); let it: O | null = null; root.traverse((o) => { if (!it && o.visible && o.userData.propName && ((o.userData.floorK as number) ?? 0) > 0) it = o; });
  const o = it as O | null; if (!o?.parent) return; o.parent.updateWorldMatrix(true, false);
  root.userData.floorAt = o.parent.localToWorld(V.copy((o.userData.p0 as THREE.Vector3 | undefined) ?? o.position)).clone();
}
