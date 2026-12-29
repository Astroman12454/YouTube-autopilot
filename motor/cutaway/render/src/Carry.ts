/** CÓMO SE LLEVA ALGO ANDANDO (27-12-2026, medido objeto a objeto): con el brazo colgando, la bolsa de la compra se metía 13 cm en el suelo, la de basura 25, la maleta 16 y el palo de golf 30; el paraguas iba a la
 *  altura de la cadera y le tapaba la frente.
 *   - `hang`: cuelga de la mano con el brazo separado y algo doblado, siempre por encima del suelo, y el cuerpo se ladea hacia el otro lado para hacer contrapeso; sube y baja con el paso.
 *   - `up`: en alto, por encima de la cabeza (el paraguas). */
import * as THREE from "three";
import { handTo } from "./Gestures";
import { restHeight } from "./Hold2";
import type { BodyParts } from "./Body";

export const CARRY: Record<string, "hang" | "up"> = { bag: "hang", trash_bag: "hang", purse: "hang", watering_can: "hang", suitcase: "hang", briefcase: "hang", bucket: "hang", golf_club: "hang", broom: "hang", snow_shovel: "hang", baseball_bat: "hang", fishing_rod: "hang", cane: "hang", umbrella: "up" };
const HEAVY = new Set(["bag", "trash_bag", "suitcase", "bucket", "watering_can"]);
type Arm = { sh?: THREE.Object3D; el: THREE.Object3D };
const P = new THREE.Vector3(), D = new THREE.Vector3();
/** En alto ya tiene su sitio: quitarlo de delante de la cara (`clearFace`) lo bajaba a la cadera. */
export const ownPlace = (o: THREE.Object3D) => CARRY[String(o.userData.propName)] === "up";
/** El brazo que lo lleva (en `Pace.pace`). `f`: hacia delante o hacia atrás con el paso. */
export function carryArm(q: BodyParts, A: Arm, sd: number, prop: string, f: number, ph: number): void {
  const S = A.sh!.position;
  if (CARRY[prop] === "up") { handTo(A as never, new THREE.Vector3(S.x + sd * 0.03, S.y - 0.16 + 0.008 * Math.cos(2 * Math.PI * (ph - 0.35)), S.z + 0.26), sd, 1, new THREE.Vector3(0.35, -1, 0)); return; }
  A.sh!.rotation.set(0.05 - 0.06 * f, 0, sd * 0.3); A.el.rotation.set(-0.3, 0, 0); if (HEAVY.has(prop)) { q.torso.rotation.z += sd * 0.07; q.head.rotation.z -= sd * 0.05; }
}
/** Sube la mano lo que haga falta para que lo que cuelga no se meta en el suelo (en `uprightProps`, ya con el brazo puesto): andando o corriendo va por encima; de pie, la bolsa grande y el palo de golf se apoyan.
 *  `reach` acerca la mano a un punto. */
export function carryClear(o: THREE.Object3D, root: THREE.Object3D, lay: [number, number, number], reach: (to: THREE.Vector3) => void): void {
  const q = (root.userData.steady as { q: BodyParts } | undefined)?.q; if (CARRY[String(o.userData.propName)] !== "hang" || !q) return;
  const y0 = root.getWorldPosition(P).y, h = q.L.hip.position.y * (root.scale.y || 1), up = q.L.hip.getWorldPosition(D).y - y0, go = !!root.userData.walks; if (!go && up < 0.75 * h) return;   // sentado o agachado, no
  const low = restHeight(o, lay) + (go ? 0.05 + 0.6 * Math.max(0, up - 0.76 * h) : 0.028), soft = go ? 0.03 : 0.012, x = (o.getWorldPosition(P).y - y0 - low) / soft;
  if (x < 4) { P.y = y0 + low + soft * Math.log1p(Math.exp(Math.max(-30, x))); reach(P); }
}
