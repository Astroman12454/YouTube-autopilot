/** CÓMO ANDA CADA UNO, DE CINTURA PARA ARRIBA (27-12-2026, Luis: «sigue mejorando animaciones»; las piernas, en Gait.WALKS). Los brazos, el tronco y la cabeza iban clavados a la pierna contraria, todo a la vez: el
 *  andar de un robot. Un animador lo dibuja por capas: la cadera se va al pie que pisa, los hombros se inclinan al revés, el brazo sale un poco tarde, el antebrazo más tarde todavía y la cabeza cabecea la última. Al caer
 *  el peso el tronco se aplasta un pelo y al subir se estira. Y cada ánimo tiene su figura: el contento bota dos veces por paso, el chulo se pavonea, el enfadado va a pisotones con los puños apretados, el triste
 *  arrastra los pies con los brazos colgando, el asustado va de puntillas encogido y el que trama algo se frota las manos. Todo es función pura del ciclo y del reloj. */
import * as THREE from "three";
import { cycleOf, stepOf, weigh } from "./Gait";
import { at, handTo } from "./Gestures";
import { HANDS, pinHand, type Grip } from "./Limbs";
import { noise } from "./Natural";
import { gaitMood } from "./Tipsy";
import { CARRY, carryArm } from "./Carry";
import type { BodyParts } from "./Body";

type P = { pose: string; bt: number; fx?: number; dist?: number; heading?: number; mood?: string; mood0?: string; prop?: string; gait?: string; came?: boolean };
/** `k` cuánto balancea el brazo · `open` separado del cuerpo · `e0`/`e1` codo doblado siempre / y al ir delante · `lag`/`drag` lo tarde que llegan el brazo y el antebrazo (rad) · `lean` tronco adelante · `tw` hombros ·
 *  `nod` cabeceo · `chin` barbilla (− arriba) · `tilt` la cabeza se ladea a cada paso · `out` codos hacia fuera */
type Way = { k: number; open: number; e0: number; e1: number; lag: number; drag: number; lean: number; tw: number; nod: number; chin: number; tilt: number; out: number; grip: Grip; back: number };
const EASY: Way = { k: 0.62, open: 0.1, e0: 0.24, e1: 0.4, lag: 0.2, drag: 0.7, lean: 0.04, tw: 0.15, nod: 0.045, chin: 0, tilt: 0.02, out: 0, grip: "soft", back: 0.06 };
export const WAYS: Record<string, Partial<Way>> = {
  neutral: {},
  happy: { k: 0.95, open: 0.3, e0: 0.5, e1: 0.75, lag: 0.25, drag: 0.8, lean: -0.04, tw: 0.2, nod: 0.06, chin: -0.04, tilt: 0.11, grip: "open" },
  smug: { k: 0.5, open: 0.5, e0: 0.85, e1: 0.35, lag: 0.3, drag: 0.9, lean: -0.15, tw: 0.3, nod: 0.075, chin: -0.06, tilt: 0.05, out: 0.5, grip: "fist", back: 0.12 },
  angry: { k: 0.72, open: 0.3, e0: 0.55, e1: 0.25, lag: 0.02, drag: 0.15, lean: 0.24, tw: 0.24, nod: 0.02, chin: 0.05, tilt: 0, out: 0.15, grip: "fist" },
  sad: { k: 0.2, open: 0.02, e0: 0.08, e1: 0.06, lag: 0.7, drag: 1.2, lean: 0.27, tw: 0.05, nod: 0.05, chin: 0.13, tilt: 0.05, back: -0.22 },
  bored: { k: 0.3, open: 0.04, e0: 0.08, e1: 0.1, lag: 0.7, drag: 1.2, lean: 0.12, tw: 0.08, nod: 0.05, chin: -0.02, tilt: 0.09, back: -0.08 },
  stoned: { k: 0.42, open: 0.18, e0: 0.12, e1: 0.3, lag: 0.7, drag: 1.4, lean: -0.1, tw: 0.18, nod: 0.05, chin: -0.02, tilt: 0.17 },
  drunk: { k: 0.6, open: 0.46, e0: 0.35, e1: 0.5, lag: 0.95, drag: 1.6, lean: 0.12, tw: 0.28, nod: 0.085, chin: 0.02, tilt: 0.2, back: -0.05 }, hungover: { k: 0.16, open: 0.03, e0: 0.1, e1: 0.05, lag: 0.7, drag: 1.2, lean: 0.24, tw: 0.05, nod: 0.05, chin: 0.1, tilt: 0.07, back: -0.2 },
  scared: { lean: 0.17, tw: 0.04, nod: 0.02, chin: -0.08, tilt: 0 }, shock: { k: 0.12, open: 0.72, e0: 0.55, e1: 0.05, lean: -0.1, tw: 0.05, nod: 0.02, chin: 0.02, tilt: 0, grip: "open", back: -0.25 },
  evil: { lean: 0.3, tw: 0.08, nod: 0.03, chin: -0.16, tilt: 0.04 }, confused: { k: 0.35, lean: 0, tw: 0.1, nod: 0.03, tilt: 0.05 },
};
const LIKE: Record<string, string> = { love: "happy", cry: "sad", disgust: "angry" };
const hold = (A: { el: THREE.Object3D } | undefined, g: Grip) => { const h = A?.el.children.find((c) => HANDS.has(c)); if (h) pinHand(h, { to: g }); };
const ease = (u: number) => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); };

/** El cuerpo se va al pie que pisa, se aplasta al caer el peso y la cabeza llega tarde (también corriendo). */
export function sway(p: P, t: number, q: BodyParts, amp = 1) {
  const run = p.pose === "run", st = stepOf(p), c = cycleOf(p, t, run, st), ph = c / Math.PI + 0.5, w = weigh(ph, st.two), lat = Math.cos(c - 0.12), r = st.roll * amp; const { body, torso, head } = q;
  const H = p.heading ?? body.rotation.y, Y = body.rotation.y, cy = Math.cos(Y), side = Math.abs(cy) < 0.2 || p.dist === undefined; body.rotation.z = r * lat * (side ? 1 : Math.cos(H) / cy); body.rotation.x = side ? 0 : r * lat * (Math.sin(H) - Math.cos(H) * Math.tan(Y));   // hacia los lados del CAMINO, no del cuerpo (que va girado hacia la cámara): si no, el pie de delante se hunde
  body.position.y += Math.abs(r * lat) * (0.1 + st.wide); torso.rotation.z = -1.55 * r * Math.cos(c - 0.4); head.rotation.z += 0.45 * r * Math.cos(c - 0.8);   // la cadera a un lado, los hombros al otro y la cabeza detrás
  const sq = (w - 0.5) * (run ? 0.05 * st.air : 0.95 * st.dip) * amp; torso.scale.y *= 1 - sq; torso.scale.x *= 1 + 0.55 * sq; torso.scale.z *= 1 + 0.55 * sq; return { st, c, ph, w, lat };
}
export function pace(p: P, t: number, q: BodyParts, mood: string, busy: boolean) {
  const m0 = gaitMood(p as never, mood), m = LIKE[m0] ?? m0, W: Way = { ...EASY, ...(WAYS[m] ?? {}) }, who = Math.round((p.fx ?? 0.5) * 97), { torso, head, LA, RA } = q, hx = head.rotation.x, { st, c, ph } = sway(p, t, q), k0 = p.came ? 1 : ease(p.bt / 0.2), left = p.prop && q.inLeft ? -1 : 1;
  torso.rotation.x = W.lean + 0.02 * Math.cos(2 * Math.PI * (ph - 0.3)); head.rotation.x = hx - 0.8 * W.lean + W.chin + W.nod * Math.cos(2 * Math.PI * (ph - 0.42));
  const tw = W.tw * Math.sin(c - 0.2); torso.rotation.y = tw; head.rotation.y -= 0.8 * tw; head.rotation.z -= W.tilt * Math.cos(c - 0.5);
  const u = ph - Math.floor(ph); if (m === "angry") { const j = Math.exp(-u * 6) * Math.cos(u * 15); torso.rotation.x += 0.05 * j; head.rotation.x += 0.05 * Math.exp(-u * 5) * Math.cos(u * 15 - 0.9); }   // cada pisotón le sacude
  if (busy) return;   // con algo entre las dos manos, los brazos no se mueven: lo llevan
  const arm = (sd: number) => { const A = sd < 0 ? LA : RA; if (!A?.sh) return; const f = -sd * Math.sin(c - W.lag), g = -sd * Math.sin(c - W.lag - W.drag);   // delante cuando va delante la otra pierna
    if (p.prop && sd === left) { if (p.prop in CARRY) carryArm(q, A as never, sd, p.prop, f, ph); else { A.sh.rotation.set(-0.42 - 0.06 * f + 0.03 * Math.cos(2 * Math.PI * (ph - 0.35)), 0, sd * 0.1); A.el.rotation.set(-1.0 + 0.05 * Math.cos(2 * Math.PI * (ph - 0.45)), 0, -sd * 0.2); } return; }
    A.sh.rotation.set(W.back - W.k * f, 0, sd * (W.open + 0.1 * W.k * Math.abs(f))); A.el.rotation.set(-(W.e0 + W.e1 * Math.max(0, g)), 0, -sd * W.out); hold(A, W.grip); };
  arm(-1); arm(1); const free = p.prop ? [-left] : [-1, 1], V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  if (m === "scared") {   // encogido, las manos juntas bajo la barbilla, y mira a un lado y a otro
    for (const sd of free) { const A = sd < 0 ? LA : RA; handTo(A, V(sd * 0.075, 0.44 + 0.006 * Math.sin(t * 47 + sd), 0.29), sd, k0, V(0.8, -1, -0.15)); hold(A, "claw"); }
    const s = noise(t * 1.3, who + 3), look = 0.62 * Math.sign(s) * ease(Math.abs(s) * 3); head.rotation.y += look; torso.rotation.y += 0.15 * look; torso.rotation.z += 0.012 * Math.sin(t * 43);
  } else if (m === "shock") { torso.rotation.z += 0.012 * Math.sin(t * 43);
  } else if (m === "evil") {   // se frota las manos
    const rub = 0.035 * Math.sin(t * 9); for (const sd of free) { const A = sd < 0 ? LA : RA; handTo(A, V(sd * 0.045, 0.43 + sd * rub, 0.37), sd, k0, V(1, -0.35, 0.1)); hold(A, "flat"); }
  } else if (m === "confused") {   // se rasca la cabeza y mira alrededor
    const sd = p.prop ? -left : 1, A = sd < 0 ? LA : RA; handTo(A, at(q, sd * 0.33, 0.46 + 0.015 * Math.sin(t * 15), 0.12), sd, k0, V(1, 0.12, -0.12)); hold(A, "claw"); const s = noise(t * 0.9, who + 9); head.rotation.y += 0.4 * Math.sign(s) * ease(Math.abs(s) * 2.6);
  }
  void st;
}
