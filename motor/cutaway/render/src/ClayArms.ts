import * as THREE from "three";
import { ballTop, cartoonHand, limb, rings, type Ring } from "./Limbs";
import { has } from "./upgrades";

type Builder = {
  group(x: number, y: number, z: number, parent: THREE.Group): THREE.Group;
  mesh(geo: THREE.BufferGeometry, color: number, x: number, y: number, z: number, line: number, parent: THREE.Group): THREE.Mesh;
};

const turned = (rings: [number, number][]) =>
  new THREE.LatheGeometry(rings.map(([r,y]) => new THREE.Vector2(r, y)), 16);

/** Una sola superficie redondeada desde el hombro al codo. Se reutilizan
 * los dos perfiles sin añadir mallas, y la mano conserva su punto de agarre. */
function shapes(upper: number, lower: number) {
  return {
    sleeve: turned([[0,-upper-.062],[.031,-upper-.054],[.053,-upper-.031],[.062,-upper],
      [.067,-upper+.035],[.074,-upper+.04],[.074,-upper+.064],[.069,-upper+.069],
      [.089,-.085],[.098,-.04],[.103,0],[.095,.039],[.073,.073],[.039,.095],[0,.103]]),
    forearm: turned([[0,-lower+.042],[.048,-lower+.046],[.049,-lower+.083],
      [.061,-.09],[.062,0],[.054,.031],[.031,.054],[0,.062]]),
  };
}
const profiles = new Map<number, ReturnType<typeof shapes>>();
const handShape = new THREE.SphereGeometry(1, 18, 12);
/** Dedos de cada mano (fuera de userData: así el personaje se puede clonar). */
export const HAND_RIG = new WeakMap<THREE.Object3D, { index: THREE.Object3D; thumb: THREE.Object3D; sx: number; sy: number; sz: number; side: number }>();
const fingerShape = new THREE.CapsuleGeometry(1, 1, 4, 8);

export function clayArm(k: Builder, torso: THREE.Group, x: number, y: number, length: number,
                        sleeve: number, forearm: number, palm: number) {
  const grip = length + .01;
  if (has("cel_look")) return hoseArm(k, torso, x, y, length, grip, sleeve, forearm, palm);
  if (!profiles.has(length)) profiles.set(length, shapes(length, grip));
  const parts = profiles.get(length)!;
  const sh = k.group(x, y, 0, torso);
  k.mesh(parts.sleeve, sleeve, 0, 0, 0, .024, sh);
  const el = k.group(0, -length, 0, sh);
  k.mesh(parts.forearm, forearm, 0, 0, 0, .023, el);
  const hand = k.mesh(handShape, palm, 0, -grip, 0, .12, el);
  hand.scale.set(.075, .082, .071);
  // Manos con forma (19-12-2026): dedo índice y pulgar que aparecen según el gesto (puño, señalar, pulgar arriba, abierta)
  const index = k.mesh(fingerShape, palm, 0, -grip - .1, .015, .1, el); index.scale.set(.02, .022, .02); index.visible = false;
  const thumb = k.mesh(fingerShape, palm, .06 * (Math.sign(x) || 1), -grip + .02, .03, .1, el); thumb.scale.set(.02, .017, .02); thumb.rotation.z = -.6 * (Math.sign(x) || 1); thumb.visible = false;
  HAND_RIG.set(hand, { index, thumb, sx: .075, sy: .082, sz: .071, side: Math.sign(x) || 1 }); hand.userData.handRig = true;
  sh.userData.armSide = Math.sign(x) || 1;
  return { sh, el, hand };
}

/** ¿Es del color de la piel? Quien va sin camisa la lleva pintada de carne (`"top": "#f2b88f"`). */
export const skinLike = (a: number | undefined, skin: number, d = 16) => a !== undefined && [16, 8, 0].every((s) => Math.abs(((a >> s) & 255) - ((skin >> s) & 255)) <= d);
/** Brazo de dibujo (Limbs.ts, 24-12-2026): la manga y el antebrazo son un tubo que se curva, y la mano tiene dedos. Mismas articulaciones de siempre. */
function hoseArm(k: Builder, torso: THREE.Group, x: number, y: number, length: number, grip: number, sleeve: number, forearm: number, palm: number) {
  const side = Math.sign(x) || 1, sh = k.group(x - side * .022, y - .012, 0, torso), el = k.group(0, -length, 0, sh), hand = cartoonHand(k, el, grip, palm, side, true), L = length, W = L + grip;
  const wrist: Ring[] = [[W - .125, .0535, .7], [W - .1, .0506, 1], [W - .087, .0506, 1], [W - .079, .046, 1], [W - .07, .03, 1]];   // tan fina como la muñeca de la mano, que sale de dentro
  if (sleeve === forearm && skinLike(sleeve, palm)) limb(k, sh, el, hand, L, grip, sleeve, rings([...ballTop(.086, .95), [0, .087], [.1, .08], [L, .068], [L + .07, .064], ...wrist]));   // sin camisa: ni puño ni arrugas (en la playa le quedaba el de la chaqueta, del color de la piel)
  else if (sleeve === forearm) limb(k, sh, el, hand, L, grip, sleeve, rings([...ballTop(.09, .95), [0, .092], [.1, .087], [L, .076], [W - .1, .068], [W - .096, .075], [W - .052, .075], [W - .049, .035]]), { cloth: sleeve === palm ? undefined : "arm" });   // manga larga con su puño
  else { limb(k, sh, el, hand, L, grip, sleeve, rings([...ballTop(.09, .95), [0, .092], [.1, .087], [L - .052, .08], [L - .047, .089], [L - .002, .089], [L + .001, .05]]));   // manga corta con dobladillo
    limb(k, sh, el, hand, L, grip, forearm, rings([[L - .1, .045], [L - .06, .064], [L + .07, .063], ...wrist])).userData.antebrazo = true; /* el antebrazo va con la mano: perfilado delante de lo que sea (Cel.ts) */ }
  const none = () => { const o = new THREE.Object3D(); o.visible = false; return o; };
  HAND_RIG.set(hand, { index: none(), thumb: none(), sx: 1, sy: 1, sz: 1, side }); sh.userData.armSide = side;
  return { sh, el, hand };
}

type Arm = {sh: THREE.Group; el: THREE.Group};

/** Reserva espacio para la cabeza y el cinturón. El límite se aplica a la
 * orientación absoluta del antebrazo, no solo al giro relativo del codo. */
export function poseArm(arm: Arm, side: number, upper: number, bend: number, progress: number) {
  const aim = upper * progress;
  const angle = Math.max(5, Math.min(130, aim > 100 ? 100 + (aim - 100) * .5 : aim));
  const end = Math.max(5, Math.min(149, angle + bend * progress));
  const toRad = side * Math.PI / 180;
  arm.sh.rotation.set(0, 0, angle * toRad);
  arm.el.rotation.set(0, 0, (end - angle) * toRad);
}

/** Al pasar del gesto a la carrera se limpia también el giro lateral. */
export function strideArms(left: Arm, right: Arm, run: boolean, s1 = 0) {
  // el codo se dobla más cuando el brazo va hacia delante y se estira al ir atrás (como al andar de verdad), en la carrera bombea
  const bend = run ? -1.4 : -.3, sw = run ? .45 : .35;
  left.el.rotation.set(bend - sw * Math.max(0, s1), 0, 0);
  right.el.rotation.set(bend - sw * Math.max(0, -s1), 0, 0);
}
