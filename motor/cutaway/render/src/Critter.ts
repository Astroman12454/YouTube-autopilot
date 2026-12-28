import { has } from "./upgrades";
import * as THREE from "three";
import { noise } from "./Natural";
import { feelOf } from "./Tipsy";

/** COLA Y OREJAS QUE ACTÚAN (24-12-2026, Luis: «que parezca una serie de dibujos… las acciones, los personajes, hasta el más mínimo detalle»).
 *
 *  La cola del mapache eran siete bolas en fila que oscilaban igual pasara lo que pasara, y quedaba escondida detrás del cuerpo; las orejas no se
 *  movían nunca. En una serie, a un animal se le lee el humor en la cola y en las orejas antes que en la cara:
 *    cola    contento, la menea; con prisa, le ondea detrás; asustado, tiesa y erizada al doble; triste, por los suelos; enfadado, latigazos.
 *    orejas  contento, arriba; triste, caídas; enfadado o asustado, pegadas atrás; sorprendido, tiesas. Y a ratos una da un respingo sola.
 *  Todo sale del reloj y de la pose: cualquier fotograma se puede dibujar suelto. */

type Act = { /** fumado, borracho o de resaca (Tipsy.ts) */ state?: string; pose: string; mood: string; bt: number; from?: string; /** por qué lado asoma la cola: −1, la izquierda de la pantalla */ side?: number; /** giro del cuerpo: la cola se ve igual aunque esté de medio lado */ turn?: number };
/** a0, a1: hacia dónde mira la base y la punta (0 atrás, 1,57 arriba); side: cuánto asoma por un lado; wag, speed: meneo; puff: erizada; shake: temblor. */
type Tail = { a0: number; a1: number; side: number; wag: number; speed: number; puff: number; shake: number };
const CALM: Tail = { a0: -0.3, a1: 2, side: 1.32, wag: 0.2, speed: 2.4, puff: 1, shake: 0 };
export function tailFor(pose: string, mood: string): Tail {
  if (pose === "fall" && has("clean_frame")) return { a0: -0.5, a1: 0.3, side: 0.4, wag: 0.12, speed: 3, puff: mood === "shock" || mood === "scared" ? 1.4 : 1.1, shake: 0.02 };   // al caerse le vuela detrás y en el suelo queda tendida (28-12-2026)
  if (pose === "run" || pose === "slide") return { a0: 0.1, a1: 0.7, side: 0.6, wag: 0.35, speed: 9, puff: 1, shake: 0 };
  if (["panic", "scream", "recoil", "shiver"].includes(pose) || mood === "shock" || mood === "scared") return { a0: -0.1, a1: 1.5, side: 1.42, wag: 0.03, speed: 2, puff: 1.5, shake: 0.03 };
  if (pose === "sit" || pose === "sit_down" || pose === "stand_up") return { a0: 0.15, a1: 2, side: 1.45, wag: 0.14, speed: 2, puff: 1, shake: 0 };
  if (mood === "sad" || mood === "cry" || mood === "bored" || pose === "facepalm") return { a0: -0.85, a1: 0.35, side: 1.25, wag: 0.05, speed: 1.4, puff: 0.92, shake: 0 };
  if (mood === "angry" || mood === "evil" || pose === "cross_arms") return { a0: -0.15, a1: 1.5, side: 1.2, wag: 0.42, speed: 5, puff: 1.14, shake: 0 };
  if (["cheer", "dance", "jump", "clap", "hug", "laugh"].includes(pose) || mood === "love") return { a0: -0.1, a1: 2.1, side: 1.2, wag: 0.45, speed: 8, puff: 1.05, shake: 0 };
  if (pose === "walk" || pose === "sneak") return { a0: -0.15, a1: 1.6, side: 1, wag: 0.28, speed: 5, puff: 1, shake: 0 };
  return mood === "happy" || mood === "smug" ? { ...CALM, wag: 0.32, speed: 3.6 } : CALM;
}
const between = (a: Tail, b: Tail, u: number): Tail => Object.fromEntries((Object.keys(a) as (keyof Tail)[]).map((k) => [k, a[k] + (b[k] - a[k]) * u])) as Tail;

const RINGS = 7, PER = 5, M = 16;
/** Cola anillada de una pieza. */
export function bushyTail(material: THREE.Material, light: number, dark: number, len: number, fat: number) {
  const N = RINGS * PER, pos = new Float32Array(N * (M + 1) * 3), nor = new Float32Array(N * (M + 1) * 3), col = new Float32Array(N * (M + 1) * 3), idx: number[] = [], at: number[] = [], A = new THREE.Color(dark), B = new THREE.Color(light);
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < PER; j++) { const n = i * PER + j, c = i % 2 ? B : A; at.push((i + j / (PER - 1)) / RINGS); for (let q = 0; q <= M; q++) { col.set([c.r, c.g, c.b], (n * (M + 1) + q) * 3); if (j < PER - 1 && q < M) { const a = n * (M + 1) + q, b = a + M + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
  const mat = material.clone() as THREE.MeshToonMaterial; mat.color.set(0xffffff); mat.vertexColors = true; const mesh = new THREE.Mesh(g, mat); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.userData.limb = true;
  // de pelo: fina al nacer, gorda hacia el final, con un poco de barriga en cada anillo, y acabada en redondo
  const radius = (s: number) => { const body = 0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, 0.06 + s * 0.78)), tip = s > 0.86 ? Math.sqrt(Math.max(0, 1 - ((s - 0.86) / 0.14) ** 2)) : 1, tuft = 1 + 0.07 * Math.sin(Math.PI * ((s * RINGS) % 1)); return fat * body * tip * tuft; };
  const P = new THREE.Vector3(), D = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3();
  /** `floor`: de las medidas de la cola a las del personaje (con el suelo en y = 0): tumbado o sentado en el suelo, la cola se tiende encima en vez de meterse debajo. */
  const update = (act: Act, t: number, bounce = 0, floor?: THREE.Matrix4) => { const F4 = floor?.elements, tall = F4 ? Math.hypot(F4[1], F4[5], F4[9]) : 1;
    const u = Math.min(1, Math.max(0, act.bt / 0.28)), now = tailFor(act.pose, act.mood), k = act.from && act.from !== act.pose && u < 1 ? between(tailFor(act.from, act.mood), now, u * u * (3 - 2 * u)) : now;
    P.set(0, 0, 0); const base = Math.max(-1.5, Math.min(1.5, (act.side ?? -1) * k.side + (act.turn ?? 0))), F = 5, S = (N / PER) * (PER - 1) * F, ds = len / S; let w = 0, done = 0, way = base * 0.25;
    for (let n = 0; n < N; n++) { const s = at[n];
      for (; done < Math.round(s * S); done++) { const v = (done + 0.5) / S, e = Math.pow(v, 1.7), el = k.a0 + (k.a1 - k.a0) * e + 0.25 * bounce * v + k.shake * Math.sin(t * 61 + v * 9), yaw = base * Math.min(1, 0.25 + v * 2.6) + k.wag * Math.pow(v, 1.1) * Math.sin(t * k.speed - v * 2.4) + 0.1 * v * noise(t * 0.7, 31) + k.shake * Math.cos(t * 53 + v * 7);
        D.set(Math.sin(yaw) * Math.cos(el), Math.sin(el), -Math.cos(yaw) * Math.cos(el)); way = yaw; P.addScaledVector(D, ds); if (F4) { const y = F4[1] * P.x + F4[5] * P.y + F4[9] * P.z + F4[13], low = radius(v) * k.puff * tall + 0.01; if (y < low) { const u = (low - y) / (tall * tall); P.x += F4[1] * u; P.y += F4[5] * u; P.z += F4[9] * u; } } }
      const v = Math.min(0.999, Math.max(0.001, s)), h = 0.004, r = radius(s) * (1 + (k.puff - 1) * Math.min(1, s * 3)), slope = ((radius(Math.min(1, v + h)) - radius(v - h)) / (2 * h * len)) * k.puff;
      if (n === 0) D.set(Math.sin(way) * Math.cos(k.a0), Math.sin(k.a0), -Math.cos(way) * Math.cos(k.a0)); X.set(-Math.cos(way), 0, -Math.sin(way)); Y.crossVectors(D, X);   /* de lado, siempre hacia el mismo sitio: con la punta enroscada más allá de la vertical, el anillo se daba la vuelta */ const q0 = 1 / Math.hypot(1, slope);
      for (let j = 0; j <= M; j++, w += 3) { const f = (j / M) * Math.PI * 2, c = Math.cos(f), d = Math.sin(f), spike = k.puff > 1.05 ? 1 + (k.puff - 1) * 0.22 * (j % 2 ? 1 : -1) : 1, x = X.x * c + Y.x * d, y = X.y * c + Y.y * d, z = X.z * c + Y.z * d;
        pos[w] = P.x + x * r * spike; pos[w + 1] = P.y + y * r * spike; pos[w + 2] = P.z + z * r * spike; nor[w] = (x - D.x * slope) * q0; nor[w + 1] = (y - D.y * slope) * q0; nor[w + 2] = (z - D.z * slope) * q0; } }
    g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; g.boundingBox = null; g.boundingSphere = null;
  };
  update({ pose: "stand", mood: "neutral", bt: 9 }, 0); return { mesh, update };
}

/** Metido en algo cerrado, la cola no asoma: atravesaba el cubo y los ladrillos. */
export const TUCKED = new Set(["cart", "bumper", "golf", "chimney", "trashcan", "clothes", "clothes_big", "clothes_belt", "clothes_car", "car"]);
/** Orejas: [hacia fuera, hacia atrás, estiradas]. Se suma a cómo están puestas en la cabeza. */
export function earsFor(pose: string, mood: string): [number, number, number] {
  if (mood === "shock" || pose === "recoil") return [-0.2, 0, 1.28];
  if (mood === "scared" || pose === "shiver" || pose === "hide" || pose === "cover") return [1.0, -0.4, 0.92];
  if (mood === "angry" || mood === "evil") return [0.7, -0.55, 0.95];
  if (mood === "sad" || mood === "cry" || mood === "disgust" || pose === "facepalm") return [1.25, 0.15, 0.96];
  if (mood === "bored" || mood === "stoned" || mood === "confused") return [0.6, 0, 0.98];
  if (mood === "happy" || mood === "love" || mood === "smug") return [-0.08, 0.08, 1.06];
  return [0, 0, 1];
}
/** `ears`: grupos con `userData.ear` (−1, 1) y su giro de reposo en `userData.rest`. */
export function actEars(ears: THREE.Object3D[], act: Act, t: number, bounce = 0) {
  const u = Math.min(1, Math.max(0, act.bt / 0.2)), k = u * u * (3 - 2 * u), a = earsFor(act.from ?? act.pose, act.mood), b = earsFor(act.pose, act.mood);
  const loll = act.state && ["soft", "glad", "sleepy", "puzzled"].includes(feelOf(act.mood)) ? act.state : "";   // fumado, las dos a media asta; borracho, una tiesa y la otra caída; de resaca, por los suelos
  ears.forEach((ear) => { const s = ear.userData.ear as number, rest = (ear.userData.rest ??= ear.rotation.z) as number, m = loll === "stoned" ? [0.72 + 0.1 * Math.sin(t * 0.8 + s), 0.05, 0.97] : loll === "drunk" ? (s > 0 ? [1.3 + 0.08 * Math.sin(t * 1.9), 0.1, 0.96] : [0.12, 0, 1.02]) : loll ? [1.2, 0.15, 0.95] : b.map((v, i) => a[i] + (v - a[i]) * k), slot = Math.floor(t / 2.7), q = (t % 2.7) / 0.34, own = noise(slot, 17) > 0 ? 1 : -1;
    const flick = q < 1 && own === s ? 0.32 * Math.sin(q * Math.PI * 3) * (1 - q) : 0;   // un respingo de una sola oreja, cada pocos segundos
    ear.rotation.set(m[1] - 0.22 * bounce, 0, rest - s * (m[0] + 0.12 * bounce + flick)); ear.scale.set(1, m[2] * (1 + 0.1 * bounce), 1); });
}
