/** ACTUACIÓN DE CUERPO ENTERO (Luis, 24-12-2026: «quiero que veas cómo se ven los vídeos y lo mejores todo lo posible»).
 *  Visto en los vídeos reales fotograma a fotograma, no en capturas sueltas: pasado el primer medio segundo de cada gesto el personaje era
 *  una estatua que solo movía los brazos (piernas, cadera y tronco clavados), y al cambiar de gesto cada articulación arrancaba de cero.
 *  Dos piezas, comunes a Earl, Rocco, Gary, la familia y el reparto:
 *   1. `perform`: la cadera pasa el peso de un pie al otro, el tronco se adelanta y acompaña al brazo que gesticula, la cabeza llega un
 *      poco después, el cuerpo se hunde en los golpes de la frase y coge impulso antes de cada gesto. Con los PIES PLANTADOS (`plant`).
 *   2. `blended`: al cambiar de gesto, cada articulación sale de donde estaba de verdad (el gesto anterior en ese instante).
 *  Todo es función pura del tiempo: Remotion pinta los fotogramas sueltos y desordenados. */
import { has } from "./upgrades";
import * as THREE from "three";
import { accentCurve, hash, hearNod, hits, noise, PEAK, seedOf, strongBeat, VOICE, type Arms } from "./Natural";
import { braking, cycleOf, stepOf } from "./Gait"; import { pace, sway } from "./Pace";
import { attitudeBody, attitudeHands, freeHand, freeKey, seatLife, seatTurn, variantOf } from "./Attitudes";
import { ENTER, ANTIC, asideKeys, changesNear, takeBack, LEAD, lineOf, LIVE, MOVE, poseKeys, SPAN, SWAPS, swing, type Key } from "./Keys";
import { chairMove, climbLegs } from "./Moves";
import { HANDS as HAND_RIGS, pinHand, type HandPose } from "./Limbs";
import { buzzOf, gaitMood } from "./Tipsy"; import { RISE_S } from "./Spills";
import { CLAP_W, HANDS, WHOLE, armShot, blendArm, nudgeHand, offLap, swingArm, through, type ArmShot, chinUp, donHat, duo, enter, holdDoor, holdOne, laughFold, stretchArm, LIE, LYING, inBed, handTo } from "./Gestures";
const stretch = (A: ArmP, u: ArmShot, v: ArmShot, e: number) => stretchArm(A as never, u.s + (v.s - u.s) * e, u.f + (v.f - u.f) * e);

type LegP = { hip: THREE.Object3D; knee: THREE.Object3D };
type ArmP = { sh?: THREE.Object3D; el: THREE.Object3D };
export type BodyParts = { body: THREE.Object3D; torso: THREE.Object3D; head: THREE.Object3D; L: LegP; R: LegP; LA?: ArmP; RA?: ArmP; open?: number; inLeft?: boolean; big?: boolean };
type P = { /** qué baile (Reels.DANCES) */ dance?: string; /** el gesto ya puesto, sin su propia entrada: del paso de uno a otro se encarga `blended`, con una sola curva */ came?: boolean; nth?: number; vs?: number; mute?: boolean; rocco?: boolean; pose: string; pair?: number; knock?: number; bt: number; fx?: number; from?: string; mood?: string; dist?: number; gait?: string; prop?: string; holds?: boolean; /** en qué cambio de pose va (Keys.ts): `kn` = la figura del cuerpo, `kv` = la manera de hacer el gesto */ kn?: number; kv?: number; /** plano puesto a mano: cuánto se le puede ir la cabeza a un lado (m) al cambiar de figura */ room?: number; /** hacia los lados de la PANTALLA: cuánto puede irse a la izquierda y a la derecha, y hacia dónde cae la derecha visto desde él (x, z) */ span?: [number, number, number, number]; /** y dónde la tenía en la pose con la que lo compusieron */ at0?: THREE.Vector3; /** gesto que se mueve (celebrar, saludar): su vaivén, dentro del plano */ loose?: boolean; aside?: number; /** gente que es parte del sitio: cuánta figura (0 = la que le han puesto, y ya) */ stir?: number; /** el protagonista de un plano puesto a mano (Toon3D.setActor): actúa con la voz, con media figura y sin cambiar de gesto */ firm?: boolean; /** la mano estirada se queda donde está (sin ponerlo, en `TOUCH`) */ pin?: boolean; hold?: number };

/** Poses que ya mueven todo el cuerpo o no están de pie: aquí no se toca nada. */
export const OWN_BODY = new Set(["sit_down", "climb", "walk", "run", "jump", "fall", "dance", "lie", "hang", "sneak", "hide", "clench", "spin", "panic", "kneel", "touch", "stand_up"]);
/** De cintura para arriba sí, piernas no. */
export const UPPER_ONLY = new Set(["sit"]);
/** Gestos con fuerza: cogen más impulso. */
const STRONG = new Set(["cheer", "scream", "recoil", "point", "punch", "throw", "flex", "clap", "laugh", "pull"]);
/** Espera o impaciencia: tamborilea con la punta del pie. */
const TAP = new Set(["cross_arms", "think", "phone"]);

const smooth = (u: number) => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); };
const bell = (x: number, a: number, b: number) => (x <= a || x >= b ? 0 : Math.sin(((x - a) / (b - a)) * Math.PI));

/** Peso de un pie al otro: −1…1, cambia de lado cada 1,5–2,6 s y se queda ahí (la gente no se balancea como un péndulo). `move` = cuánto
 *  dura el cambio ahora mismo (0–1–0): en ese momento la cadera baja un poco, como al dar un paso en el sitio. */
export const WEIGHT_S = 2.1;
export function weight(t: number, seed: number): { w: number; move: number } {
  const x = t / WEIGHT_S + hash(seed, 91) + 0.12 * noise(t * 0.3, seed + 61), i = Math.floor(x), f = x - i, u = Math.min(1, f / 0.32);
  const side = (k: number) => (k % 2 ? 1 : -1) * (0.55 + 0.45 * hash(k, seed + 7)), a = side(i - 1), b = side(i);
  return { w: a + (b - a) * smooth(u), move: u < 1 ? Math.sin(u * Math.PI) : 0 };
}

/** Mueve la cadera (dx a un lado, dy hacia abajo) sin que los pies se muevan del suelo: las piernas compensan. */
export function plant(q: BodyParts, dx: number, dy: number, tap = 0, flat?: (knee: THREE.Object3D, ang: number, S: number) => void) {
  const len = q.L.hip.position.y || 0.7, down = Math.max(0, Math.min(0.3 * len, dy));
  q.body.position.x += dx; q.body.position.y -= down;
  const th = Math.asin(Math.max(-0.4, Math.min(0.4, dx / len))), a = Math.acos(1 - down / len);
  ([[q.L, 0], [q.R, tap]] as const).forEach(([lg, tp]) => {
    lg.hip.rotation.z -= th; lg.hip.rotation.x -= a; lg.knee.rotation.x += 2 * a;
    if (flat) flat(lg.knee, -(lg.hip.rotation.x + lg.knee.rotation.x) - tp, lg.hip.position.y + lg.knee.position.y);
  });
}

/** ANDAR Y CORRER CON CARÁCTER (24-12-2026): en «borracho a la carrera» corría 30 s con el mismo gesto en 14 planos. Las piernas son las de
 *  Gait.ts; aquí, brazos, tronco y cabeza según el ánimo. Con las manos ocupadas (bandeja, pavo…) los brazos no se tocan. */
export const BOTH_HANDS = new Set(["steering_wheel", "pie", "toaster", "turkey", "sample_tray", "ham", "cookies", "bomb", "trophy", "gift", "parcel", "laptop", "controller", "pillow", "bowling_ball", "piggy_bank", "plant_pot", "fishbowl"]);   // = Toon3D.TWO_HANDS
/** CORRER CON ALGO EN LA MANO (28-12-2026, «todo el mundo corre»: corría nueve días con el bol y el bol iba por detrás, colgando del brazo que bracea). La mano que lo lleva va quieta delante; con las dos, empuja o lo lleva en alto.
 *  [brazo derecho: hombro x, z, codo x, codo z; ¿los dos?]. `push_bar` no se ve: es el asa del cortacésped o del carrito, que van aparte. */
export const RUN_HOLD: Record<string, [number, number, number, number, boolean?]> = { cereal: [-0.62, 0.12, -1.2, -0.25], clippers: [-2.55, 0.5, -0.4, 0], walker_frame: [-2.85, 0.5, -0.25, 0, true], push_bar: [-0.98, -0.02, -0.32, 0, true] };
export function stride(p: P, t: number, q: BodyParts, mood: string) {
  const run = p.pose === "run", c = cycleOf(p, t, run, stepOf(p)), s = Math.sin(c), up = Math.abs(Math.cos(c));   // up = 1 al pisar
  const { torso, head, LA, RA } = q, who = Math.round((p.fx ?? 0.5) * 97), n = noise(t * 0.9, who + 5);
  if (p.gait === "waddle") return; mood = gaitMood(p as never, mood);   // borracho corre como un borracho, esté contento o no
  if (!run && has("clean_frame")) return pace(p, t, q, mood, BOTH_HANDS.has(p.prop ?? ""));   // por capas y con la figura de su ánimo (Pace.ts)
  const busy = BOTH_HANDS.has(p.prop ?? ""), arm = (A: ArmP | undefined, x: number, z: number, e: number, ez = 0) => { if (A?.sh && !busy) { A.sh.rotation.set(x, 0, z); A.el.rotation.set(e, 0, ez); } };
  const hx = head.rotation.x, lean = (x: number, look = 0.85) => { torso.rotation.x = x; head.rotation.x = hx - look * x; };   // la cabeza compensa: la visera tapaba los ojos en media carrera
  const w = p.came ? 1 : Math.min(1, Math.max(0, p.bt / 0.18));   // en el arranque, del gesto normal al del ánimo
  if (run) {
    lean(0.24 + 0.05 * up); torso.rotation.y = 0.24 * s; torso.rotation.z = 0.04 * Math.cos(c); head.rotation.y -= 0.16 * s; head.rotation.z += 0.03 * Math.cos(c);
    const pump = (A: ArmP | undefined, d: number, sd: number) => arm(A, 0.12 - 1.15 * d, sd * (0.16 + 0.1 * Math.max(0, -d)), -1.45 - 0.35 * d, -sd * 0.25 * Math.max(0, d));
    if (mood === "scared" || mood === "shock") {   // huye con los brazos en alto, echado hacia atrás y mirando por encima del hombro
      lean(-0.06 + 0.04 * up, 0.4); torso.rotation.y = 0.12 * s;
      // de perfil, un brazo por delante de la cara y otro por detrás de la nuca: el de este lado, abierto hacia el público, se la tapaba en media carrera (31-12-2026)
      const pf = has("clean_frame") ? p.span?.[3] ?? Math.sin(q.body.rotation.y) : 0, k = Math.abs(pf), fl = (sd: number, f: number) => [-3.05 + 0.42 * Math.sin(c + f) + (sd * pf > 0 ? 0.6 : -0.72) * k, sd * (0.72 - 0.5 * k + 0.2 * (1 - 0.6 * k) * Math.sin(c * 1.5 + f))] as const;
      const [lx, lz] = fl(-1, 0), [rx, rz] = fl(1, 2.6); arm(LA, lx * w, lz, -0.35 - 0.3 * Math.max(0, Math.sin(c + 1)), 0); arm(RA, rx * w, rz, -0.35 - 0.3 * Math.max(0, Math.sin(c + 3.6)), 0);
      const back = Math.max(0, noise(t * 0.8, who + 31)); head.rotation.y -= 0.55 * smooth(back * 2.2) * Math.sign(pf || q.body.rotation.y || 1);   // hacia el público, corra hacia donde corra
    } else if (mood === "stoned") {   // los brazos hacia atrás, el tronco delante y la cabeza flotando
      lean(0.5 + 0.03 * up, 0.95); torso.rotation.y = 0.07 * s; torso.rotation.z = 0.07 * Math.sin(t * 2.1);
      arm(LA, 0.95 * w + 0.07 * s, -0.2, -0.12, 0); arm(RA, 0.95 * w - 0.07 * s, 0.2, -0.12, 0); head.rotation.z += 0.12 * Math.sin(t * 2.1 - 0.7);
    } else if (mood === "drunk") {   // va cayéndose hacia delante y corre para no caerse: los brazos, dos aspas de molino
      lean(0.44 + 0.03 * up + 0.07 * Math.sin(t * 1.9), 0.85); torso.rotation.y = 0.16 * s; torso.rotation.z = 0.13 * Math.sin(t * 2.6); head.rotation.z += 0.17 * Math.sin(t * 2.6 - 0.8); head.rotation.x += 0.06 * Math.sin(t * 5.1);
      arm(LA, -(c * 0.5) * w - 0.6, -0.42, -0.22, 0); arm(RA, -(c * 0.5 + Math.PI) * w - 0.6, 0.42, -0.22, 0);
    } else if (mood === "evil" && has("clean_frame")) {   // se escapa encogido, frotándose las manos y mirando atrás
      lean(0.4 + 0.03 * up, 0.95); torso.rotation.y = 0.06 * s; const rub = 0.07 * Math.sin(t * 13); arm(LA, -0.62 + rub, 0.06, -1.5, 0.42); arm(RA, -0.62 - rub, -0.06, -1.5, -0.42);
      head.rotation.y -= 0.6 * smooth(Math.max(0, noise(t * 0.9, who + 17)) * 2.2) * Math.sign(q.body.rotation.y || 1);
    } else if (mood === "happy" || mood === "love") {   // a saltos, con los brazos abiertos
      lean(0.1 + 0.05 * up); torso.rotation.z = 0.1 * Math.cos(c); const sw = (d: number, sd: number) => [-0.25 - 1.15 * d, sd * (0.62 + 0.2 * up), -0.75 - 0.3 * d] as const;
      const l = sw(s, -1), r = sw(-s, 1); arm(LA, l[0], l[1], l[2]); arm(RA, r[0], r[1], r[2]); head.rotation.z -= 0.09 * Math.cos(c);
    } else if (mood === "smug") {   // trote de presumido: pecho fuera, codos pegados, barbilla alta y saludo al público
      lean(-0.1 + 0.03 * up, 0.2); arm(LA, 0.25 - 0.55 * s, -0.12, -1.75, 0.2); const hi = smooth((((t + who) % 3.4) - 0.5) / 0.25) * smooth((2.1 - ((t + who) % 3.4)) / 0.25);
      arm(RA, (0.25 + 0.55 * s) * (1 - hi) - 0.5 * hi, 0.12 + 1.5 * hi, -1.75 * (1 - hi), hi * (1.7 + 0.35 * Math.sin(t * 11)));
    } else if (mood === "sad" || mood === "cry") {   // sin fuerzas: tronco vencido y brazos que cuelgan y se balancean
      lean(0.38, 0.35); arm(LA, -0.5 - 0.35 * Math.sin(c - 0.6), -0.1, -0.25); arm(RA, -0.5 + 0.35 * Math.sin(c - 0.6), 0.1, -0.25); head.rotation.z += 0.1 * Math.sin(c - 0.8);
    } else { pump(LA, s, -1); pump(RA, -s, 1); if (mood === "angry") lean(0.36 + 0.05 * up, 0.75); }
    const H = RUN_HOLD[p.prop ?? ""]; if (H) { const b = 0.05 * Math.sin(2 * c), tx = torso.rotation.x; arm(RA, H[0] - tx + b, H[1], H[2] - b, H[3]); if (H[4]) arm(LA, H[0] - tx + b, -H[1], H[2] - b, -H[3]); }
    if (has("clean_frame")) { const z = torso.rotation.z, h = head.rotation.z; sway(p, t, q); torso.rotation.z += z; head.rotation.z = h + 0.5 * (head.rotation.z - h); head.rotation.x += 0.05 * Math.cos(2 * (c - 0.9)); }   // el cuerpo se aplasta al pisar y la cabeza llega tarde
    const b = has("clean_frame") ? braking(p) : 0; if (b) { const go = (a: THREE.Euler, k: "x" | "z", to: number, w = 1) => { a[k] += (to - a[k]) * b * w; }; go(torso.rotation, "x", -0.36); go(torso.rotation, "z", 0); go(head.rotation, "x", hx + 0.24); if (!busy) ([[LA, -1], [RA, 1]] as const).forEach(([A, sd]) => { if (A?.sh && A.sh.rotation.x > -2) { go(A.sh.rotation, "x", -0.95, 0.85); go(A.sh.rotation, "z", sd * 0.42, 0.85); go(A.el.rotation, "x", -0.5, 0.85); } }); }   // frena: el cuerpo se queda atrás y los brazos se le van hacia delante
    return;
  }
  // andando
  const dip = 0.5 - 0.5 * Math.cos(2 * c);
  torso.rotation.y = 0.14 * s; torso.rotation.z = 0.045 * Math.cos(c); head.rotation.y -= 0.09 * s; head.rotation.x += 0.035 * dip;
  const swing = (k: number, open: number, e: number) => { arm(LA, 0.06 - k * s, -open, e - 0.3 * Math.max(0, s)); arm(RA, 0.06 + k * s, open, e - 0.3 * Math.max(0, -s)); };
  if (mood === "stoned") {   // flota: el tronco llega tarde a cada paso y los brazos cuelgan
    lean(-0.09, 0.3); torso.rotation.z = 0.13 * Math.sin(c - 0.5); head.rotation.z += 0.16 * Math.sin(c - 1.3); swing(0.4, 0.16, -0.12);
  } else if (mood === "happy" || mood === "love") { lean(-0.03, 0); torso.rotation.z = 0.08 * Math.cos(c); head.rotation.z -= 0.08 * Math.cos(c); swing(0.85, 0.2, -0.35); }
  else if (mood === "angry") { lean(0.17, 0.4); torso.rotation.y = 0.2 * s; swing(0.6, 0.24, -0.55); head.rotation.x += 0.06; }
  else if (mood === "sad" || mood === "cry" || mood === "bored") { lean(0.2, 0); swing(0.22, 0.03, -0.1); head.rotation.z += 0.05 * Math.sin(c - 0.6); }
  else if (mood === "smug") { lean(-0.1, 0.1); torso.rotation.z = 0.1 * Math.cos(c); torso.rotation.y = 0.24 * s; swing(0.5, 0.34, -0.5); }
  else if (mood === "scared") { lean(0.12, 0.2); torso.rotation.z += 0.015 * Math.sin(t * 43); arm(LA, -0.75 + 0.06 * n, -0.05, -1.75, 0.45); arm(RA, -0.75 - 0.06 * n, 0.05, -1.75, -0.45); head.rotation.y += 0.45 * weight(t * 1.7, who + 3).w; }
  else { torso.rotation.x = 0.03; swing(0.62, 0.08, -0.28); }
}

/** Lo que el cuerpo hace mientras los brazos gesticulan. `rigAt(d)` = los brazos dentro de `d` segundos (para que el tronco se adelante). */
export function perform(p: P, t: number, q: BodyParts, rigAt: (d: number) => Arms | number[], alias: (s: string) => string, mood: string,
                        flat?: (knee: THREE.Object3D, ang: number, S: number) => void) {
  const ps = alias(p.pose);
  q.torso.position.y = (q.torso.userData.y0 ??= q.torso.position.y) as number;   // se suma cada fotograma: siempre desde su altura
  q.body.position.z = 0; q.head.userData.sway = undefined;
  if (ps === "walk" || ps === "run") q.body.position.x = 0;
  const root = q.body.parent; if (root) { root.userData.doing = ps; root.userData.steady = undefined; root.userData.bigDuo = false; q.torso.userData.rear = undefined; root.userData.walks = ps === "walk" || ps === "run"; root.userData.seated = UPPER_ONLY.has(ps) && (p.firm || has("clean_frame")) ? q : undefined; }
  for (const A of [q.LA, q.RA]) if (A) { A.el.userData.held = false; A.el.children.forEach((c) => { if (c.userData.pin) c.userData.pin = undefined; if (c.userData.tilt) c.userData.tilt = c.userData.fit = undefined; }); }   // manos sueltas otra vez: quien las fije a algo (Hold2, Rides) lo hace después
  stretchArm(q.LA, 1); stretchArm(q.RA, 1); if (root) { root.userData.arms = [q.LA, q.RA]; root.userData.legs = [q.L, q.R]; }
  if (root) { root.userData.regrip = undefined; root.userData.rig = q; }
  if (root && has("cel_look") && liftOf(ps) !== undefined) root.userData.steady = { q, lift: liftOf(ps)! };
  if (ps === "walk" || ps === "run") return stride(p, t, q, mood);
  const H = { p: p.holds && !p.prop ? { ...p, prop: "door" } : p, q, t, bt: Math.max(0, p.bt), e: p.came ? 1 : enter(p.bt), mood, who: Math.round((p.fx ?? 0.5) * 97), open: q.open ?? 0, ...(UPPER_ONLY.has(ps) && has("clean_frame") ? { settle: () => { seatLife(H as never); sitTight(q, p); } } : {}) };
  if (LIE.bed && !LYING.has(ps)) { inBed(H, ps); HANDS[ps]?.(H); return; }   // metido en la cama: el cuerpo tapado y el gesto, de cintura para arriba
  const vr = variantOf(H, ps);   // otra manera de hacer el mismo gesto (Attitudes.ts)
  if (vr?.whole) { vr.whole(H); chinUp(q, ps); return; }
  q.L.hip.userData.seatOff = undefined; if (has("cel_look") && (ps === "stand_up" || ps === "sit_down")) { chairMove(ps, H); chinUp(q, ps); return; } if (ps === "climb") { climbLegs(H, flat); return; }   // sentarse, levantarse y escaleras (Moves.ts)
  if (UPPER_ONLY.has(ps) && seatTurn(H, ps)) return;   // sentado: en la palabra fuerte, otra postura (Attitudes.ts)
  if (WHOLE[ps]?.(H, flat)) { chinUp(q, ps); return; }
  if (OWN_BODY.has(ps)) { if (ps === "hang") HANDS.hang(H); return; }
  if (root && !UPPER_ONLY.has(ps)) root.userData.steady = { q, lift: ps === "cheer" ? 0.1 : 0 };   // el encuadre mide la cabeza en reposo (atRest)
  const bt = Math.max(0, p.bt), seed = seedOf(p.fx, t - p.bt) % 997, sit = UPPER_ONLY.has(ps), D = duo(H, ps);
  const { torso, head } = q; let dx = 0, dy = 0;

  // 1) el peso: cadera a un lado, hombros al contrario, cabeza que compensa
  const who = Math.round((p.fx ?? 0.5) * 97), W = weight(t, who);
  const calm = STRONG.has(ps) ? 0.5 : 1;
  dx += 0.07 * W.w * calm; dy += 0.035 * W.move * calm;
  torso.rotation.z += 0.03 * W.w * calm; head.rotation.z -= 0.07 * weight(t - 0.12, who).w * calm;

  // 2) el tronco acompaña al brazo, y va un poco POR DELANTE de él; la cadera contrapesa
  const own = vr ? 0 : 1, r = rigAt(0.07), d = own * Math.max(-1.2, Math.min(1.2, (r[2] - r[0]) / 100)), up = own * Math.max(0, Math.min(1, (r[0] + r[2]) / 300));   // las otras versiones del gesto traen su propio cuerpo
  torso.rotation.y += -0.26 * d; torso.rotation.z += 0.09 * d; dx -= 0.04 * d; torso.rotation.x -= 0.07 * up;
  const rh = rigAt(-0.07), dh = own * Math.max(-1.2, Math.min(1.2, (rh[2] - rh[0]) / 100));
  head.rotation.y += 0.13 * dh;   // la cara sigue hacia el público, y llega después

  // 3) golpes de la frase: el cuerpo se hunde y rebota con cada gesto al hablar (los mismos golpes que mueven las manos)
  if (VOICE.list) {   // los de la voz de verdad: el que habla se hunde y rebota en la vocal fuerte; el que escucha, un pelo después y menos
    if (p.mute) { const [n, z] = hearNod(bt, who * 7 + 3); head.rotation.x += n; head.userData.quick = ((head.userData.quick as number) ?? 0) + n; head.rotation.z += z; torso.rotation.x += 0.3 * n; }
    else for (const h of hits(bt + 0.12, seedOf(p.fx, t - p.bt))) { const c = accentCurve(bt - h.at - PEAK * h.dur) * h.amp; dy += 0.05 * Math.max(0, c); torso.rotation.x += 0.055 * c; torso.position.y += 0.022 * Math.max(0, -c); }
  } else for (const h of hits(bt, seedOf(p.fx, t - p.bt))) { const u = (bt - h.at) / 0.6; if (u <= 0 || u >= 1) continue;
    const s = Math.sin(u * Math.PI * 2) * (1 - u); dy += 0.075 * h.amp * Math.max(0, s); torso.rotation.x += 0.1 * h.amp * s; torso.position.y += 0.02 * h.amp * Math.max(0, -s); }

  // 4) impulso al empezar el gesto: se agacha un instante, sale y se asienta
  if (p.from !== undefined && p.from !== p.pose) { const k = STRONG.has(ps) ? 1 : 0.5; dy += k * (0.085 * bell(bt, 0, 0.16) + 0.035 * bell(bt, 0.27, 0.5)); torso.position.y += 0.03 * k * bell(bt, 0.12, 0.32); }

  // 5) el ánimo se nota en el cuerpo, no solo en la cara
  if (mood === "stoned" && !buzzOf(p as never)) {   // flota: círculo lento de caderas, y tronco y cabeza que van llegando tarde (con el acabado de serie, Tipsy.tipsyBody)
    dx += 0.055 * Math.sin(t * 1.25); torso.rotation.z += 0.075 * Math.sin(t * 1.25 - 0.55); head.rotation.z += 0.07 * Math.sin(t * 1.25 - 1.3); dy += 0.018 * (1 + Math.sin(t * 2.5)); }
  else if (mood === "happy" || mood === "love") dy += 0.03 * Math.abs(Math.sin(t * 4.6));
  else if (mood === "angry") { torso.rotation.x += 0.03 + 0.03 * Math.sin(t * 5.2); torso.scale.y *= 1 + 0.018 * Math.sin(t * 5.2); }   // resopla
  else if (mood === "sad" || mood === "cry") { dy += 0.03; torso.rotation.x += 0.05; const sob = Math.max(0, noise(t * 1.1, who + 3)); torso.position.y += 0.014 * sob * Math.sin(t * 24); head.rotation.x += 0.03 * sob * Math.sin(t * 24 - 0.8); }
  else if (mood === "scared") { dy += 0.035; torso.rotation.z += 0.012 * Math.sin(t * 47); }

  // 6) detalles de cada gesto que se quedaban en una foto
  if (ps === "point" && !vr && p.hold === undefined /* sostenida, se quedaba con el brazo recogido: señalando al techo (27-12-2026) */) { const u = (bt % 1.25) / 1.25, jab = bt > 0.4 ? strongBeat(bt, seedOf(p.fx, t - p.bt)) ?? bell(u, 0, 0.3) : 0; torso.rotation.y += (r[2] > r[0] ? -1 : 1) * 0.12 * jab; torso.rotation.x += 0.09 * jab; dy += 0.04 * jab; const right = r[2] > r[0], A = right ? q.RA : q.LA; if (A) A.el.rotation.z += (right ? 1 : -1) * 0.6 * jab; }   // insiste con el dedo: recoge el brazo y lo vuelve a estirar
  else if (ps === "look") { const s = weight(t * 1.5, who + 31).w; torso.rotation.y += 0.16 * s; head.rotation.y += 0.14 * weight(t * 1.5 + 0.12, who + 31).w; }   // busca a un lado y a otro
  else if (ps === "clap") dy += 0.03 * Math.abs(Math.sin(bt * CLAP_W));
  // gestos que, una vez hechos, se quedaban congelados (24-12-2026, «la casa equivocada» entera en movimiento)
  else if (ps === "facepalm") {   // niega con la cabeza, y de vez en cuando suspira: se hincha y se desploma
    const c = (bt % 2.4) / 2.4, sigh = bt > 0.5 ? bell(c, 0.1, 0.42) - 0.8 * bell(c, 0.42, 0.75) : 0;
    head.rotation.y += 0.17 * Math.sin(bt * 5.4) * smooth(bt / 0.4) * (0.45 + 0.55 * Math.abs(Math.sin(bt * 0.9))); torso.position.y += 0.025 * sigh; torso.rotation.x -= 0.07 * sigh; dy += 0.045 * Math.max(0, -sigh); }
  else if (ps === "think") {   // le da vueltas: ladea la cabeza a un lado y al otro, y a ratos mira al techo
    const s = weight(t * 1.35, who + 47).w; head.rotation.z += 0.13 * s; head.rotation.y += 0.12 * weight(t * 1.35 - 0.14, who + 47).w; head.rotation.x -= 0.1 * smooth(noise(t * 0.55, who + 5) * 2); torso.rotation.y += 0.07 * s; }
  else if (ps === "phone") {   // escucha y asiente, se gira un poco mientras habla
    head.rotation.x += 0.07 * Math.max(0, Math.sin(t * 5.6)) * (noise(t * 0.7, who + 23) > 0 ? 1 : 0.2); torso.rotation.y += 0.14 * weight(t * 0.8, who + 12).w; }
  dy += yesNo(p.pose, bt, head, torso);
  if (D) dx += D.body();   // con alguien al lado: girado hacia él
  if (ps === "hug") { const s = Math.sin(t * 2.5); dx += 0.06 * s; torso.rotation.z += 0.05 * Math.sin(t * 2.5 - 0.3); }   // se mecen (con `t`, los dos a la vez)
  else if (ps === "cross_arms") head.rotation.y += 0.13 * Math.sin(bt * 4.6) * (noise(t * 0.5, who + 77) > 0 ? 1 : 0) * Math.abs(noise(t * 0.5, who + 77));   // niega a ratos
  const tap = TAP.has(ps) && bt > 0.5 ? 0.3 * Math.max(0, Math.sin(t * 11)) * (noise(t * 0.5, who + 19) > -0.2 ? 1 : 0) : 0;

  if (ps === "laugh" && !vr) { const f = laughFold(bt), ha = Math.abs(Math.sin(bt * 10)); torso.rotation.x = -0.18 + 0.62 * f + 0.05 * ha; head.rotation.x = -0.04 * (1 - f) - 0.42 * f - 0.05 * ha; dy += 0.12 * f + 0.025 * ha; }   // se echa atrás a carcajadas y se dobla
  else if (ps === "scream" && mood === "angry") { torso.rotation.x = 0.2 + 0.08 * Math.max(0, Math.sin(bt * 9)); head.rotation.x -= 0.12; torso.rotation.z += 0.014 * Math.sin(t * 44); dy += 0.05 + 0.04 * Math.max(0, Math.sin(bt * 9)); }
  if (p.knock !== undefined && p.knock >= 0) { const im = Math.exp(-p.knock * 8) * Math.sin(Math.min(Math.PI, p.knock * 22) + 0.35); torso.rotation.x -= 0.2 * im; head.rotation.x -= 0.3 * im; head.rotation.z += (p.pair ?? 1) * 0.12 * im; }   // le acaba de llegar un golpe
  const quiet = !D && !sit && (ps === "stand" || ps === "talk" || (ps === "open_door" && !!p.holds)),   /* ya la tiene abierta: espera, y se le nota */ mv0 = vr ? vr.body?.(H) : quiet ? attitudeBody(H) : null; let mv = mv0;
  if (mv) { dx += mv.dx ?? 0; dy += mv.dy ?? 0; }
  const ln = p.kn && (!D || ps === "give") && (!sit || p.firm) ? lineOf(p.kn, seed, mood, p.pair !== undefined) : null, lk = ln ? lineK(p, ps, q) : 0, face = p.pair !== undefined ? 0.35 : p.firm ? 0.5 : 1, M0 = ln && (p.pin ?? (p.firm && TOUCH.has(ps))) ? torsoAt(q, dx, dy) : null;   // la figura de este cambio de pose (Keys.lineOf); con alguien al lado, sin darle la espalda
  if (ln && sit) Object.assign(ln, { dx: 0, dy: 0, up: 0, lean: 0.4 * ln.lean });   // sentado, de cintura para arriba
  if (ln && M0) { if (ln.dx * (r[2] > r[0] ? 1 : -1) > 0) for (const k of ["dx", "roll", "tilt", "turn", "twist"] as const) ln[k] *= -1; ln.lean = -0.7 * Math.abs(ln.lean); ln.dy *= 0.35; }   // hacia la mano que toca, el brazo se le doblaba y el dedo acababa mirando al techo: se aparta, con el brazo estirado
  if (ln) { torso.rotation.x += lk * ln.lean; torso.rotation.y += lk * face * ln.twist; torso.rotation.z += lk * ln.roll; torso.position.y += lk * ln.up; head.rotation.x += lk * ln.nod; head.rotation.y += lk * face * ln.turn; head.rotation.z += lk * ln.tilt; dx += lk * ln.dx * (p.pair !== undefined && ln.dx * p.pair > 0 ? 0.35 : 1); dy += lk * ln.dy; if (!mv?.bend && !vr && Math.abs(ln.dx) > 0.04) mv = { bend: 0.34 * lk, side: Math.sign(ln.dx) }; }
  if (p.at0 && !sit && (p.kn || p.loose)) [dx, dy] = inPlace(q, p, p.at0, dx, dy);
  if (!sit) plant(q, dx, dy, tap, flat);
  if (mv?.bend) { const lg = (mv.side ?? 1) > 0 ? q.L : q.R, sg = (mv.side ?? 1) > 0 ? -1 : 1, b = mv.bend; lg.hip.rotation.x -= 0.55 * b; lg.knee.rotation.x += 1.1 * b; lg.hip.rotation.z += sg * 0.24 * b; lg.hip.rotation.y += sg * 1.1 * b; flat?.(lg.knee, -(lg.hip.rotation.x + lg.knee.rotation.x), lg.hip.position.y + lg.knee.position.y); }   // la pierna que no carga: rodilla floja y la punta hacia fuera
  chinUp(q, ps); head.userData.quick = 0; if (D) { D.hands(); if (ps === "give" && p.kv) freeKey(H, ps); } else if (vr) vr.hands?.(H); else { HANDS[ps]?.(H); if (!sit) freeHand(H, ps); if (p.kv) freeKey(H, ps); } holdOne(H, ps); if (quiet) attitudeHands(H, ps); donHat(H);
  if (M0) stayPut(q, M0, r[2] > r[0] ? 1 : -1);
  // LA MANO, EN SU CARA (25-12-2026): con alguien al lado, la cabeza «hace trampa» hacia la cámara DESPUÉS de colocar las manos y se quedaban
  // donde habría estado la cara: el jefe que se tapaba los ojos le ponía el brazo delante a Earl. cheatToCamera las vuelve a llevar a la cara.
  if (p.holds) holdDoor(H, ps);
  if (root) root.userData.regrip = !D && ON_FACE.has(ps) ? () => { const keep = head.quaternion.clone(); if (vr) vr.hands?.(H); else HANDS[ps]?.(H); head.quaternion.copy(keep); if (p.holds) holdDoor(H, ps); } : undefined;
}
/** SÍ Y NO CON LA CABEZA (26-12-2026: «then he nods» era quedarse de pie). Asentir: dos cabezadas y una pequeña, con los hombros detrás; negar: tres vaivenes que se van apagando, con la barbilla baja. Se repite si el
 *  plano dura. Devuelve cuánto baja el cuerpo. */
export function yesNo(pose: string, bt: number, head: THREE.Object3D, torso: THREE.Object3D): number {
  if (pose === "nod") { const c = bt % 2.8, n = 0.42 * bell(c, 0.08, 0.42) + 0.34 * bell(c, 0.42, 0.76) + 0.16 * bell(c, 0.76, 1.04); head.rotation.x += n; head.userData.quick = ((head.userData.quick as number) ?? 0) + n; torso.rotation.x += 0.14 * n; return 0.05 * n; }
  if (pose === "shake_head") { const c = bt % 2.9, k = smooth((c - 0.06) / 0.14) * (1 - smooth((c - 0.95) / 0.5)), s = Math.sin((c - 0.06) * 2 * Math.PI * 2.1); const a = 0.4 * s * k; head.rotation.y += a; head.userData.sway = [a, 0.36 * k]; head.rotation.z += 0.05 * Math.sin((c - 0.14) * 2 * Math.PI * 2.1) * k; head.rotation.x += 0.09 * k; torso.rotation.y -= 0.07 * s * k; return 0.02 * k; }
  return 0;
}
/** LO QUE ESTÁ TOCANDO, LO SIGUE TOCANDO (27-12-2026): el dedo en el botón de un plano puesto a mano se queda en el botón aunque el cuerpo cambie de figura. Solo el brazo del gesto: la mano de la cadera va con ella. */
const TOUCH = new Set(["point", "give"]);
/** La cara (no el cuello: ladeada o vuelta hacia un lado, la nariz y la visera también se van) en el sitio del personaje. */
const headAt = (q: BodyParts, dx: number, dy: number) => new THREE.Vector3(0, 0.26, 0.27).applyQuaternion(q.head.quaternion).add(q.head.position).applyMatrix4(torsoAt(q, dx, dy));
const torsoAt = (q: BodyParts, dx: number, dy: number) => { const b = q.body.position, len = q.L.hip.position.y || 0.7; q.torso.updateMatrix(); return new THREE.Matrix4().compose(new THREE.Vector3(b.x + dx, b.y - Math.max(0, Math.min(0.3 * len, dy)), b.z), q.body.quaternion, q.body.scale).multiply(q.torso.matrix); };
/** EN UN PLANO PUESTO A MANO, EL SITIO LO DECIDIÓ QUIEN LO COMPUSO (27-12-2026, «You clicked I agree»: Earl, al teléfono junto al borde, se iba 15 cm a un lado con la figura y se le cortaba media cara). Cambia de figura sin
 *  salirse de su sitio: la cadera compensa lo que se va la cabeza (el peso en una pierna, los hombros al otro lado) y se inclina y se agacha menos. Y si está pegado a un borde, solo se mueve hacia dentro (`span`).
 *  En un gesto que es movimiento (`loose`: celebrar, saludar, reír), solo hacia los lados, con más sitio y sin tope en seco: doblarse de risa o botar es el gesto. */
function inPlace(q: BodyParts, p: P, at: THREE.Vector3, dx: number, dy: number): [number, number] {
  const r = p.room!, [lo, hi, rx, rz] = p.span ?? [-r, r, 1, 0], sb = Math.sin(q.body.rotation.y), cb = Math.cos(q.body.rotation.y), H0 = q.head.position.y * q.torso.scale.y || 0.6, over = (v: number, a: number, b: number) => v - Math.max(a, Math.min(b, v));
  if (p.loose) { const h = headAt(q, dx, dy).sub(at), u = h.x * rx + h.z * rz, m = 2.2 * (u < 0 ? -lo : hi), o = u - Math.sign(u) * (m > 0.004 ? m * Math.tanh(Math.abs(u) / m) : 0); return [dx - o * rx, dy]; }
  for (let i = 0; i < 2; i++) { const h = headAt(q, dx, dy).sub(at), o = over(h.x * rx + h.z * rz, lo, hi), X = -o * rx - over(h.x - o * rx, -2 * r, 2 * r), Z = -o * rz - over(h.z - o * rz, -2 * r, 2 * r), L = X * sb + Z * cb; q.torso.rotation.x += L / H0; dx += X - L * sb; dy -= over(-h.y, -2 * r, 2 * r); }   // `L`: lo que se arregla inclinándose, hacia donde mira
  return [dx, dy];
}
/** …y sentado no hay cadera que mover: la cara vuelve a su sitio enderezando el tronco. Hacia delante tiene el doble de sitio, que en pantalla casi no se nota, pero sin meter la cara en lo que hay delante (27-12-2026: la
 *  tarjeta de seguridad del avión, la mesa). */
function sitTight(q: BodyParts, p: P) {
  const at = p.at0, r = p.room; if (!at || r === undefined) return; const [lo, hi, rx, rz] = p.span ?? [-r, r, 1, 0], over = (v: number, a: number, b: number) => v - Math.max(a, Math.min(b, v)), sb = Math.sin(q.body.rotation.y), cb = Math.cos(q.body.rotation.y);
  for (let i = 0; i < 3; i++) { const h = headAt(q, 0, 0), d = h.clone().sub(at), H0 = Math.max(0.4, h.y - q.body.position.y - q.torso.position.y), o = over(d.x * rx + d.z * rz, 1.3 * lo - 0.012, 1.3 * hi + 0.012), X = -o * rx, Z = -o * rz - over(d.z - o * rz, -3 * r, 2.2 * r); q.torso.rotation.x += (X * sb + Z * cb) / H0; q.torso.rotation.z -= (X * cb - Z * sb) / H0; }
}
function stayPut(q: BodyParts, M0: THREE.Matrix4, sd: number) {   // `sd`: con qué brazo toca
  const A = sd < 0 ? q.LA : q.RA; if (!A?.sh) return; const s = armShot(A as never), S = A.sh.position, m = S.clone().add(s.hand).multiplyScalar(0.5).sub(s.elbow).negate();
  handTo(A as never, s.hand.clone().applyMatrix4(torsoAt(q, 0, 0).invert().multiply(M0)), sd, 1, m.lengthSq() > 1e-5 ? new THREE.Vector3(m.x * sd, m.y, m.z) : undefined);
}
/** Cuánta figura admite cada gesto: con las manos en la cara o algo grande en brazos, menos; de pie ya cambia de postura; la gente de alrededor, la mitad. */
const lineK = (p: P, ps: string, q: BodyParts) => (p.aside !== undefined ? p.stir ?? 0.5 : p.firm ? 0.65 : ON_FACE.has(ps) ? 0.75 : q.big || SWAPS.has(ps) ? 0.7 : ps === "stand" || ps === "talk" ? 0.8 : 1);
/** Gestos con las manos en la cara o en la cabeza (en Gestures.HANDS se colocan respecto a la cabeza). */
export const ON_FACE = new Set(["facepalm", "cover", "scream", "look", "salute", "think"]);

/** Articulaciones de un personaje: los grupos (no las mallas ni los objetos que lleva en la mano, que tienen su propia lógica). */
function joints(root: THREE.Object3D): THREE.Object3D[] {
  const out: THREE.Object3D[] = [];
  const walk = (o: THREE.Object3D) => { for (const c of o.children) { if (c.userData.propName || c.userData.upright) continue; if (!(c as THREE.Mesh).isMesh && c.children.length) { out.push(c); walk(c); } } };
  walk(root); return out;
}
export const BLEND_S = 0.26, BLEND_FAR = 0.15;   // los giros grandes de una articulación tardan hasta BLEND_FAR más: del abrazo a los brazos en alto daba un latigazo (0,95 m en un fotograma)
const NO_BLEND = new Set(["walk", "run"]), FALL_IN = 0.12;
/** De un gesto al siguiente sin tirones: durante BLEND_S se calcula también el gesto anterior tal como iba y se pasa de uno a otro. */
/** Dos nombres para lo mismo: con `phone` salía una tablilla negra escondida en el puño. */
const SAME_PROP: Record<string, string> = { phone: "smartphone", mobile: "smartphone", cellphone: "smartphone", beer: "beer_mug", pizza: "pizza_slice", icecream: "ice_cream", cake: "cupcake",
  package: "parcel", box: "parcel", mail: "letter", envelope: "letter", bill: "receipt", fine: "ticket", keys: "car_keys", flowers: "bouquet", computer: "laptop", torch: "flashlight", pan: "frying_pan", shovel: "snow_shovel", tissue: "tissues", bear: "teddy", weights: "dumbbell", coat: "jacket", puffer: "jacket", jumper: "sweater", ugly_sweater: "sweater", timer: "stopwatch", coupons: "coupon", bat: "baseball_bat", club: "golf_club", pills: "pill_bottle", medicine: "pill_bottle", clock: "alarm_clock", piggybank: "piggy_bank",
  pump: "gas_nozzle", extinguisher: "fire_extinguisher", plant: "plant_pot", bulb: "lightbulb", goldfish: "fishbowl", lottery_ticket: "scratch_ticket" };
const AT_EAR = new Set(["phone", "call"]);
type Snap = { q: THREE.Quaternion; p: THREE.Vector3; s: THREE.Vector3 };
/** Dónde pisa (medidas del personaje) una pierna guardada. */
const footOf = (b: Snap, hip: Snap, knee: Snap) => new THREE.Vector3(0, knee.p.y, 0).applyQuaternion(knee.q).add(knee.p).applyQuaternion(hip.q).add(hip.p).applyQuaternion(b.q).add(b.p);
const FACE = new THREE.Vector3(0, 0.26, 0.2), SKULL = new THREE.Vector3(0, 0.3, 0), NEAR_FACE = 0.52;   // m de la cabeza: una mano más cerca que esto va con ella
/** Una mano cerca de la cara: dónde está respecto a la cabeza y cuánto va con ella (`k`, 0–1). Con un sí o un no, al cruzar la raya la mano saltaba de un fotograma a otro. */
type Near = { l: THREE.Vector3; k: number };
const nearFace = (head: THREE.Object3D, h: THREE.Vector3, M: THREE.Matrix4): Near | null => { head.updateMatrix(); const l = h.clone().applyMatrix4(M.copy(head.matrix).invert()), k = Math.max(smooth((NEAR_FACE - l.distanceTo(FACE)) / 0.16), has("clean_frame") ? smooth((0.23 - l.distanceTo(SKULL) + 0.31) / 0.12) : 0); return k > 0 ? { l, k } : null; };   // …y en la gorra, en la nuca o en las orejas (28-12-2026): iba con la cabeza solo a medias, y al ladearla la mano se rascaba el aire
const withHead = (n: Near | null | undefined, head: THREE.Object3D | null, own: THREE.Vector3) => (n && head ? own.clone().lerp(n.l.clone().applyMatrix4(head.matrix), n.k) : own);
/** EL DEDO INSISTE (27-12-2026): en cada palabra fuerte recoge la mano unos centímetros y la vuelve a clavar, justo en la palabra («You CLICKED»). `bt`: segundos del gesto. */
function poke(arms: Required<ArmP>[], bt: number) {
  let d = 0; for (const [t0, k] of VOICE.list ?? []) { const u = bt - (t0 - VOICE.start); if (k < 0.5 || u < -0.2 || u > 0.2) continue; const v = -0.06 * bell(u, -0.17, 0.005) + 0.014 * bell(u, -0.01, 0.16); if (Math.abs(v) > Math.abs(d)) d = v; } if (!d) return;
  const A = arms.reduce((a, b) => (armShot(a).hand.y > armShot(b).hand.y ? a : b)), sd = A.sh.position.x < 0 ? -1 : 1, s = armShot(A), m = A.sh.position.clone().add(s.hand).multiplyScalar(0.5).sub(s.elbow).negate();   // la mano que señala es la de arriba
  handTo(A as never, s.hand.clone().addScaledVector(s.hand.clone().sub(s.elbow).normalize(), d), sd, 1, m.lengthSq() > 1e-5 ? new THREE.Vector3(m.x * sd, m.y, m.z) : undefined);
}
/** `"calm": true`: puesto el gesto, ni un cambio de figura. */
const STATUE: [Key, Key] = (() => { const k: Key = { at: 0.55, s: 0.55, n: 0, v: 0 }; return [k, k]; })();
/** Cada ánimo cambia de postura a su paso: el triste se arrastra, el colocado flota, el que se da importancia no tiene prisa (27-12-2026: todos saltaban de una a otra en los mismos seis fotogramas). */
const PACE_OF: Record<string, number> = { sad: 1.45, cry: 1.35, stoned: 1.6, drunk: 1.3, hungover: 1.5, bored: 1.45, smug: 1.2, love: 1.15, scared: 0.92, shock: 0.92, angry: 0.92 };
/** El gesto sostenido (Keys.ts): el mismo gesto calculado en dos instantes y, encima, un hilo del de ahora. `p.hold` = con cuánta boca se calculan esos instantes (sin él, el gesto de siempre).
 *  De una pose a otra (27-12-2026) cada parte va a su tiempo: se echa atrás, se hunde, tira la cadera, llega el pecho, la cabeza un fotograma después haciendo un arco, y las manos las últimas, por su propio camino. */
function heldPose<Q extends { bt: number; fx?: number; hold?: number; holdAt?: number; mute?: boolean; aside?: number; prop?: string; kn?: number; kv?: number; kx?: number; kj?: number; stir?: number; kb?: number[]; take?: string; bd?: number; swap?: boolean; firm?: boolean; pin?: boolean; calm?: boolean; room?: number; at0?: THREE.Vector3; loose?: boolean }, A extends unknown[]>(root: THREE.Object3D, pose: (p: Q, ...a: A) => void) {
  let home: { k: string; at?: THREE.Vector3 } = { k: "" };   // dónde tiene la cara en la pose con la que se compuso el plano (`room`)
  const parts = () => (root.userData.steady as { q: BodyParts } | undefined)?.q ?? (root.userData.seated as BodyParts | undefined), bones = (q: BodyParts) => [q.body, q.L.hip, q.L.knee, q.R.hip, q.R.knee, q.torso, q.head], T = new THREE.Quaternion(), M = new THREE.Matrix4();
  type Shot = { b: Snap[]; a: ArmShot[]; n: (Near | null)[]; /** la forma fijada de cada mano */ g: (HandPose | undefined)[] };
  const handOf = (A: ArmP) => A.el.children.find((c) => HAND_RIGS.has(c));
  const armsOf = (q: BodyParts) => [q.LA, q.RA].filter((A): A is Required<ArmP> => !!A?.sh), side = (A: ArmP) => (A.sh!.position.x < 0 ? -1 : 1);
  const onFace = (q: BodyParts, h: THREE.Vector3) => nearFace(q.head, h, M);
  const shot = (q: BodyParts): Shot => { const a = armsOf(q).map(armShot); return { b: bones(q).map((o) => ({ q: o.quaternion.clone(), p: o.position.clone(), s: o.scale.clone() })), a, n: a.map((s) => onFace(q, s.hand)), g: armsOf(q).map((A) => handOf(A)?.userData.pin as HandPose | undefined) }; };
  return (p: Q, ...a: A) => {
    const fix = !!p.firm && (p.pin ?? TOUCH.has((p as { pose?: string }).pose ?? ""));   // el gesto que toca algo, siempre en el mismo instante: el que se veía al ponerlo en su sitio
    if (p.room !== undefined && !p.calm && !p.at0) { const g = p as { pose?: string; mood?: string }, t0 = (a[0] as number) - p.bt, k = `${g.pose}|${g.mood}|${p.prop}|${t0.toFixed(1)}`; if (home.k !== k) { const b = [...a] as unknown[]; b[0] = t0 + ENTER; b[1] = p.hold ?? 0; pose({ ...p, bt: ENTER, kn: 0, kv: undefined }, ...(b as A)); const q = parts(); home = { k, at: q && headAt(q, 0, 0) }; } p = { ...p, at0: home.at, loose: p.hold === undefined }; }
    const seed = Math.round((p.fx ?? 0.5) * 97), keys = (bt: number) => (p.calm ? bt < 0.55 ? null : STATUE : p.aside !== undefined ? asideKeys(bt, p.aside, p.stir) : poseKeys(bt, seed, p.mute, p.holdAt)), moves = p.hold === undefined && !!p.swap, K = moves ? poseKeys(p.bt, seed, p.mute, undefined, true) : p.hold === undefined ? null : keys(p.bt), kb = p.hold === undefined ? undefined : [...changesNear(keys, p.bt), ...(p.take ? [0.05, takeBack(p.bd, p.take) + 0.12] : [])]; root.userData.kj = undefined; if (!K) return pose(kb ? { ...p, kb } : p, ...a);
    if (moves && (K[1] === K[0] || p.bt - (K[1].at - LEAD) >= SPAN)) return pose({ ...p, kn: K[1].n, kv: K[1].v }, ...a);   // un gesto que se mueve: el de siempre, con la manera que toca; solo se mezcla al pasar de una a otra
    const [k0, k1] = K, go = k1 !== k0, x = go ? p.bt - (k1.at - LEAD) : 9, vOf = (k: Key) => (p.aside !== undefined || p.firm ? undefined : k.v), now = go && x < 0.45 * MOVE ? k0 : k1;
    const at = (k: Key) => { const b = [...a] as unknown[]; if (moves) pose({ ...p, kn: k.n, kv: k.v }, ...a); else { const s = fix ? ENTER : k.s; b[0] = (a[0] as number) - (p.bt - s); b[1] = p.hold; pose({ ...p, bt: s, kn: k.n, kv: vOf(k) }, ...(b as A)); } const q = parts(); return q && shot(q); }, A = at(k0), B = go ? at(k1) : A;
    const nods = go ? A?.b[6].q.angleTo(B?.b[6].q ?? A.b[6].q) ?? 0 : 0;
    pose({ ...p, kn: now.n, kv: vOf(now), kx: go && (k1.v !== k0.v || nods > 0.18) ? x : undefined, kj: go ? x : undefined, kb }, ...a); root.userData.kj = go ? x : undefined; const q = parts(); if (!A || !B || !q) return; const L = bones(q), arms = armsOf(q); if (B.a.length !== arms.length) return;
    { const put = (s: Shot): HandsAt => ({ M: at2(s.b[0], s.b[5]), h: s.a.map((v) => v.hand.clone()) }), a = put(A); root.userData.hands = { a, b: go ? put(B) : a, e: go ? smooth((x + 0.02) / 0.3) : 0 } satisfies HandsFrom; }   // dónde se quedan las manos en esta figura, sin el vaivén: lo que decide si van en la mesa (Clear.restHand)
    const soft = p.aside !== undefined ? 0.5 : 1, big = go && k1.v !== k0.v, live = moves ? 0 : LIVE * (!go ? 1 : x < 0 ? 1 - smooth((x + ANTIC) / ANTIC) : smooth((x - MOVE - 0.1) / 0.25)), own = arms.map(armShot);   // de camino, ni un hilo del gesto de ahora: el de antes y el de después son otros
    const mv = (moves ? 1 : PACE_OF[buzzOf(p as never) ?? (p as { mood?: string }).mood ?? ""] ?? 1) * MOVE * (1 + 0.55 * smooth((A.b[0].q.angleTo(B.b[0].q) + A.b[5].q.angleTo(B.b[5].q) - 0.3) / 0.6)), eB = swing(x + 0.015, 0.04 * soft, 0.05 * soft, mv), glide = go && !moves ? smooth((x - 0.3) / 1.1) : 0, eT = swing(x, 0.1 * soft, 0.11 * soft, mv) + 0.05 * glide, eH = swing(x - 0.034, 0.12 * soft, 0.17 * soft, mv) + 0.07 * glide;   // darse media vuelta lleva algo más que ladear la cabeza. `glide`: y una vez puesto sigue cediendo un hilo hacia ese lado, que es lo que separa una pose sostenida de una foto
    const gap = go ? [1, 3].map((i) => footOf(A.b[0], A.b[i], A.b[i + 1]).distanceTo(footOf(B.b[0], B.b[i], B.b[i + 1]))) : [0, 0], late = gap[0] >= gap[1] ? [0, 0.06] : [0.06, 0], eF = late.map((d) => swing(x + 0.02 - d, 0, 0, mv));   // UN PASITO: el pie que cambia de sitio se levanta (primero uno y luego el otro), no resbala
    L.forEach((o, i) => { const u = A.b[i], v = B.b[i], e = i === 0 ? eB : i < 5 ? eF[i < 3 ? 0 : 1] : i === 5 ? eT : eH; T.slerpQuaternions(u.q, v.q, e); o.quaternion.copy(T.slerp(o.quaternion, live)); u.p.lerp(v.p, e).lerp(o.position, live); o.position.copy(u.p); u.s.lerp(v.s, e).lerp(o.scale, live); o.scale.copy(u.s); });
    [1, 3].forEach((i, j) => { const k = smooth((gap[j] - 0.025) / 0.09) * bell(x + 0.02 - late[j], 0.01, mv - 0.01); if (k > 0) { L[i].rotateX(-0.42 * k); L[i + 1].rotateX(0.84 * k); } });
    const much = go ? Math.min(1, (A.b[5].q.angleTo(B.b[5].q) + A.b[6].q.angleTo(B.b[6].q)) / 0.45) * soft : 0;   // cuánto cambia la figura: un cambio pequeño no se hunde
    if (much > 0.05 && x > -ANTIC && x < 0.36) { const down = bell(x, -0.07, 0.13), up = bell(x, 0.1, 0.34), k = much * (big ? 1 : 0.7), y = 1 - 0.055 * k * down + 0.035 * k * up; q.torso.scale.y *= y; q.torso.scale.x *= 1 + (1 - y) * 0.45; q.torso.scale.z *= 1 + (1 - y) * 0.45; q.head.rotateX(0.13 * k * bell(x, 0.0, 0.2)); }   // se hunde, se estira al llegar y se asienta; la cabeza pasa por abajo
    q.head.updateMatrix(); const tied = !!p.prop && BOTH_HANDS.has(p.prop);
    arms.forEach((R, i) => { const u = A.a[i], v = B.a[i], sd = side(R), a0 = withHead(A.n[i], q.head, u.hand), b0 = withHead(B.n[i], q.head, v.hand), far = a0.distanceTo(b0);
      if (tied) { R.sh.quaternion.slerpQuaternions(u.sh, v.sh, eT); R.el.quaternion.slerpQuaternions(u.el, v.el, eT); stretch(R, u, v, eT); }   // lo que lleva entre las dos manos no se le abre ni se le cierra
      else { const w = swing(x - 0.045, 0.05 * soft, 0.13 * soft, mv + 0.07 * Math.min(1, far) + 0.2 * Math.max(0, far - 0.6) + 0.26 * through(a0, b0)); swingArm(R, sd, u, v, a0, b0, w, swing(x - 0.015, 0, 0, mv), go ? smooth((x - mv - 0.1) / 0.24) : 1, (A.n[i]?.k ?? 0) * (B.n[i]?.k ?? 0));
        // LA MANO, LA DE SU FIGURA (31-12-2026): los dedos iban con el reloj y el brazo con la pose sostenida: a Earl se le estiraba un índice con los brazos cruzados, y al descruzarlos le quedaba la manita encogida de cuando iba escondida
        const h = has("clean_frame") && !moves ? handOf(R) : undefined; if (h) { const g0 = A.g[i], g1 = B.g[i], m = go ? Math.min(1, Math.max(0, w)) : 1, g = m < 0.5 ? g0 : g1; if (g) pinHand(h, { ...g, big: (g0?.big ?? 1) + ((g1?.big ?? 1) - (g0?.big ?? 1)) * m }); else h.userData.pin = undefined; } }
      if (live > 0) { R.sh.quaternion.slerp(own[i].sh, live); R.el.quaternion.slerp(own[i].el, live); } });
    if (root.userData.seated && go && x > -ANTIC && x < SPAN) arms.forEach((R) => { const h = offLap(q, armShot(R).hand); if (h) nudgeHand(R, h); });   // sentado: la mano pasa por encima de la pierna, no a través
    if ((p as { pose?: string }).pose === "point" && VOICE.list) poke(arms, p.bt);
    if (root.userData.regrip) { const keep = arms.map((R) => onFace(q, armShot(R).hand)); root.userData.regrip = () => { q.head.updateMatrix(); arms.forEach((R, i) => { if (keep[i]) nudgeHand(R, withHead(keep[i], q.head, armShot(R).hand)); }); }; }   // al volver la cara hacia el público, las manos que están en ella van con ella
  };
}
/** Dónde se quedan las manos en una figura: `M` pasa del tronco al personaje y `h` son las dos, en medidas del tronco. */
export type HandsAt = { M: THREE.Matrix4; h: THREE.Vector3[] };
/** Las manos de la figura de antes, las de la nueva y cuánto lleva hecho el cambio. */
export type HandsFrom = { a: HandsAt; b: HandsAt; e: number };
const at2 = (b: Snap, t: Snap) => new THREE.Matrix4().compose(b.p, b.q, b.s).multiply(new THREE.Matrix4().compose(t.p, t.q, t.s)), snapOf = (o: THREE.Object3D): Snap => ({ q: o.quaternion, p: o.position, s: o.scale });
/** Sentar a quien hace otro gesto (SitFit.seatBody, que se apunta aquí). */
export const SEATED: { body?: (root: THREE.Object3D) => void } = {};
export function blended<Q extends { pose: string; bt: number; prop?: string; from?: string; fromBt?: number; nth?: number; fromNth?: number; mood?: string; /** el ánimo del gesto anterior (27-12-2026): se calculaba con la cara nueva y, al cambiar de ánimo, la postura de antes ya era otra y saltaba en un fotograma */ fromMood?: string; fx?: number; hold?: number; holdFrom?: number; holdAt?: number; mute?: boolean; aside?: number; swap?: boolean; swapFrom?: boolean; came?: boolean; /** de qué caída se levanta: su clase, su lado y lo que duró (Spills.ts) */ fromSpill?: string; fromSide?: number; fromBd?: number; fromDx?: number; fromLead?: number; fromCover?: boolean; /** en los planos puestos a mano (KitSets.play, Toon3D.setActor): cómo se sostenía el gesto anterior y qué llevaba en la mano (31-12-2026: se partía de otra figura y, en dos de cada tres cambios, las manos pegaban un salto) */ wasLike?: { aside?: number; stir?: number; firm?: boolean }; fromProp?: string }, A extends unknown[]>(root: THREE.Object3D, live: (p: Q, ...a: A) => void) {
  let js: THREE.Object3D[] | null = null, hd: THREE.Object3D | null = null; const held = heldPose(root, live), pose = (p: Q, ...a: A) => { root.userData.hands = undefined; held(p, ...a); if (!(p as { seat?: boolean }).seat) return; SEATED.body?.(root); const f = root.userData.hands as HandsFrom | undefined, q = root.userData.rig as BodyParts | undefined; if (f && q) f.a.M = f.b.M = at2(snapOf(q.body), snapOf(q.torso)); }, M = new THREE.Matrix4(), TAIL = 0.3;   // `TAIL`: lo que tarda en asentarse después de llegar
  const onHead = (v: THREE.Vector3) => (hd ? nearFace(hd, v, M) : null);
  return (p: Q, ...a: A) => {
    if (p.prop && SAME_PROP[p.prop]) p = { ...p, prop: SAME_PROP[p.prop] };
    if (p.prop && AT_EAR.has(p.pose) && /^phone_(?!light|dead)/.test(p.prop)) p = { ...p, prop: "smartphone" };   // a la oreja no se le ve la pantalla
    const go = p as { dist?: number }, stops = has("clean_frame") && p.from !== undefined && NO_BLEND.has(p.from) && !NO_BLEND.has(p.pose) && go.dist !== undefined; if (stops && p.fromBt === undefined) p = { ...p, fromBt: 1 };   // AL LLEGAR Y AL ARRANCAR (27-12-2026): de la última zancada a estar de pie, los brazos y el tronco pasaban en un fotograma
    const drops = has("clean_frame") && p.pose === "fall"; if (drops && p.bt >= FALL_IN || has("clean_frame") && p.pose === "lie" && (LIE.across || LIE.bed) && !LYING.has(p.from ?? "")) return pose(p, ...a);   // y quien se tumba, se tira: cada plano es un corte, y de pie a tumbado pasaba por un tablón que gira
    const rises = has("clean_frame") && p.from === "fall" && p.pose !== "fall", late = rises ? RISE_S - 0.05 : 0;   // del suelo a otro gesto: primero en cuclillas (Spills.squat) y desde ahí se estira
    if (p.fromBt === undefined || p.from === undefined || p.bt >= BLEND_S + BLEND_FAR + late + (has("clean_frame") ? TAIL : 0) || p.bt < 0 || (has("clean_frame") ? NO_BLEND.has(p.pose) && NO_BLEND.has(p.from) && !(p.from === p.pose && (p.pose === "walk" || p.pose === "run") && p.fromMood !== undefined && p.fromMood !== p.mood) /* anda igual pero con otra cara: de una manera de andar a la otra, sin bote (31-12-2026) */ : NO_BLEND.has(p.pose) || NO_BLEND.has(p.from))) return pose(p, ...a);
    const acts = has("clean_frame"), s0 = VOICE.start; if (p.holdFrom !== undefined) VOICE.start = VOICE.now - p.fromBt;   // el gesto del que viene, tal como estaba: con los golpes de voz de SU plano
    pose({ ...p, pose: p.from, bt: p.fromBt + (p.from === "fall" ? p.fromLead ?? 0 : 0), ...(p.from === "fall" || p.pose === "fall" ? { spill: p.fromSpill, side: p.fromSide, bd: p.fromBd, dx: p.fromDx, cover: p.fromCover, thing: undefined, ...(p.from === "fall" ? { heading: undefined } : {}), rise: rises ? p.bt : undefined } : {}), nth: p.fromNth ?? p.nth, ...(p.fromMood && acts ? { mood: p.fromMood, mood0: p.fromMood } : {}), from: undefined, fromBt: undefined, seat: (p as { fromSeat?: boolean }).fromSeat, hold: p.holdFrom, swap: p.swapFrom, holdAt: undefined, ...(p.wasLike ?? {}) /* con su reloj y su manera de estar, no con los del gesto nuevo */, ...("fromProp" in p ? { prop: p.fromProp } : {}) /* y con lo que llevaba entonces en la mano */ }, ...a); VOICE.start = s0;
    const arms = ((root.userData.arms as (ArmP | undefined)[] | undefined) ?? []).filter((A): A is ArmP => !!A?.sh), mine = new Set<THREE.Object3D>(arms.flatMap((A) => [A.sh!, A.el]));
    js ??= joints(root); const body = js.filter((o) => !mine.has(o));
    const was = body.map((o) => ({ q: o.quaternion.clone(), p: o.position.clone(), s: o.scale.clone() })), hands = arms.map((A) => armShot(A)), homeOf = (L: ArmShot[]): HandsAt => { const f = root.userData.hands as HandsFrom | undefined, q = root.userData.rig as BodyParts | undefined; return f ? (f.e > 0.5 ? f.b : f.a) : { M: q ? at2(snapOf(q.body), snapOf(q.torso)) : new THREE.Matrix4(), h: L.map((s) => s.hand.clone()) }; }, homeF = homeOf(hands); if (acts && !hd) root.traverse((o) => { if (!hd && o.userData.head) hd = o; }); const was0 = new Map(body.map((o, i) => [o, was[i]])), near = acts ? hands.map((h) => onHead(h.hand)) : [];
    const feet = () => (root.userData.legs as LegP[] | undefined ?? []).map((g) => (g.knee.userData.ang as number | undefined) ?? 0), shoe = acts ? feet() : [];
    pose(acts ? { ...p, came: true } : p, ...a);   // con las dos entradas a la vez (el muelle de cada gesto y esta), la mano pegaba un salto de 35 cm a los seis fotogramas
    if (drops) {   // una caída arranca de golpe: con la mezcla larga de los gestos, los pies se le iban a cámara lenta (28-12-2026)
      const w = smooth((p.bt + 1 / 60) / FALL_IN); body.forEach((o, i) => { const b = was[i]; o.quaternion.copy(b.q.slerp(o.quaternion, w)); o.position.lerpVectors(b.p, o.position.clone(), w); o.scale.lerpVectors(b.s, o.scale.clone(), w); }); arms.forEach((A, i) => { const h = hands[i]; A.sh!.quaternion.copy(h.sh.clone().slerp(A.sh!.quaternion, w)); A.el.quaternion.copy(h.el.clone().slerp(A.el.quaternion, w)); }); return; }
    if (acts) {   // COMO LO DIBUJA UN ANIMADOR (27-12-2026; Keys.swing): se echa atrás, arranca, se pasa y se asienta; la cabeza sale un fotograma después que el pecho y las manos van las últimas, por su arco
      const st = (root.userData.steady as { q: BodyParts } | undefined)?.q, to = arms.map((A) => armShot(A)), off = NO_BLEND.has(p.pose), far = to.map((h) => onHead(h.hand)), B = p.bt - late, at = B - (off ? 0.01 : 0.06), len = (o: THREE.Object3D, b: Snap) => BLEND_S - 0.04 + BLEND_FAR * smooth((b.q.angleTo(o.quaternion) - 0.9) / 1.3);
      const now = (o: THREE.Object3D): Snap => ({ q: o.quaternion.clone(), p: o.position.clone(), s: o.scale }), step = !st ? [] : [st.L, st.R].map((g, i) => { const w = was0.get(st.body), h = was0.get(g.hip), n = was0.get(g.knee); return !w || !h || !n ? 0 : smooth((footOf(w, h, n).distanceTo(footOf(now(st.body), now(g.hip), now(g.knee))) - 0.025) / 0.09) * bell(B - 0.05 * i, 0, 0.2); });
      body.forEach((o, i) => { const b = was[i], T = len(o, b), w = o === hd ? swing(at - 0.034, 0.1, 0.15, T) : o === hd?.parent ? swing(at, 0.09, 0.1, T) : smooth((B + 1 / 60) / (T + 0.04)); o.quaternion.copy(b.q.slerp(o.quaternion, w)); o.position.lerpVectors(b.p, o.position.clone(), w); o.scale.lerpVectors(b.s, o.scale.clone(), w); });
      const now1 = feet(); root.userData.hands = { a: homeF, b: homeOf(to), e: smooth((at + 0.02) / 0.3) } satisfies HandsFrom;   // de dónde salen las manos y adónde van: para que pasen a la mesa sin saltos (Clear.restHand)
      (root.userData.legs as LegP[] | undefined ?? []).forEach((g, i) => { if (shoe[i] !== undefined && Math.abs(shoe[i] - now1[i]) > 0.01) (g.knee.userData.flat as ((a: number) => void) | undefined)?.(shoe[i] + (now1[i] - shoe[i]) * smooth((B + 1 / 60) / BLEND_S)); });   // y los zapatos, con ellas
      step.forEach((k, i) => { const g = i ? st!.R : st!.L; if (k > 0.01) { g.hip.rotateX(-0.42 * k); g.knee.rotateX(0.84 * k); } });   // un pasito, y no resbalar
      hd?.updateMatrix();
      arms.forEach((A, i) => { const sd = A.sh!.position.x < 0 ? -1 : 1, h = hd as THREE.Object3D | null, a0 = withHead(near[i], h, hands[i].hand), b0 = withHead(far[i], h, to[i].hand), T = (off ? 0.15 : 0.2) + 0.14 * Math.min(1, a0.distanceTo(b0) / 1.1) + 0.26 * through(a0, b0); swingArm(A as never, sd, hands[i], to[i], a0, b0, swing(at - (off ? 0 : 0.03), off ? 0 : 0.05, OWN_BODY.has(p.pose) || off ? 0.04 : 0.12, T), swing(at, 0, 0, T), smooth((at - T - 0.06) / 0.22), (near[i]?.k ?? 0) * (far[i]?.k ?? 0)); });
      if (root.userData.regrip) { const keep = arms.map((A) => onHead(armShot(A).hand)); root.userData.regrip = () => { hd!.updateMatrix(); arms.forEach((A, i) => { if (keep[i]) nudgeHand(A as never, withHead(keep[i], hd, armShot(A as never).hand)); }); }; }
      return; }
    body.forEach((o, i) => { const b = was[i], w = smooth((p.bt + 1 / 60) / (BLEND_S + BLEND_FAR * smooth((b.q.angleTo(o.quaternion) - 0.9) / 1.3))); o.quaternion.copy(b.q.slerp(o.quaternion, w)); o.position.lerpVectors(b.p, o.position.clone(), w); o.scale.lerpVectors(b.s, o.scale.clone(), w); });
    arms.forEach((A, i) => blendArm(A, A.sh!.position.x < 0 ? -1 : 1, hands[i], p.bt));
  };
}

/** EL ENCUADRE NO PERSIGUE LOS BOTES (24-12-2026): la cámara se recoloca en cada fotograma para que la cabeza no se meta bajo el titular;
 *  con el cuerpo en movimiento iría detrás de cada bote y lo anularía. Para medir, el personaje se pone un instante en reposo. */
export function atRest<T>(root: THREE.Object3D, f: () => T): T {
  const st = root.userData.steady as { q: BodyParts; lift: number } | undefined; if (!st) return f();
  const js = [st.q.body, st.q.torso, st.q.head], keep = js.map((o) => ({ q: o.quaternion.clone(), p: o.position.clone(), s: o.scale.clone() }));
  const yaw = st.q.body.rotation.y; st.q.body.rotation.set(0, yaw, 0); st.q.body.position.set(0, st.lift, 0);
  st.q.torso.rotation.set(0, 0, 0); st.q.torso.scale.setScalar(1); st.q.torso.position.y = st.q.torso.userData.y0 ?? st.q.torso.position.y; st.q.head.rotation.set(0, 0, 0);
  st.q.body.updateWorldMatrix(true, true); const out = f();
  js.forEach((o, i) => { o.quaternion.copy(keep[i].q); o.position.copy(keep[i].p); o.scale.copy(keep[i].s); }); st.q.body.updateWorldMatrix(true, true);
  return out;
}
/** Lo que salta y lo que bota (m). El cuadro se queda QUIETO, puesto para el punto más alto (26-12-2026, medido con el ensayo): la cámara iba detrás de la cabeza para que no se metiera en el titular
 *  y lo que saltaba era la casa entera, 270 px arriba y abajo por segundo, con él clavado en el sitio. El salto baja de 0,85 a 0,64 m para que quepa. */
export const JUMP_H = 0.64;
const HOPS: Record<string, number> = { walk: 0, run: 0.04, dance: 0.06, jump: JUMP_H };
/** Al caerse, el cuadro tampoco va detrás de la cabeza (28-12-2026): el que caía del cielo arrastraba consigo la casa entera, y los de detrás aparecían y desaparecían según por dónde le pasaba la cabeza. */
const liftOf = (ps: string): number | undefined => HOPS[ps] ?? (ps === "fall" && has("clean_frame") ? 0 : undefined);
/** CÁMARA VIVA (24-12-2026): en los vídeos reales la cámara estaba clavada en casi todos los planos (0,01 px por fotograma). Ahora se acerca
 *  despacio a la cara, sin moverla de su sitio en pantalla, y se desplaza un poco de lado para que el fondo se separe del personaje. */
export const DRIFT_IN = 0.026, DRIFT_MAX = 0.085, DRIFT_SIDE = 0.07;
/** CÁMARA DE SERIE (`clean_frame`, 26-12-2026). El acercamiento de arriba entra andando en el decorado y encima se va de lado: el fondo se despega del personaje y se nota que es 3D, como en un videojuego.
 *  En una serie la cámara está quieta, y cuando se acerca lo hace SOBRE EL DIBUJO: crece todo a la vez, sin que cambie la perspectiva. En los planos cortos, quieta; en los de más de `PUSH_AT` s, se acerca
 *  despacio a la cara (como mucho un 5,5 %), que sigue en el mismo punto de la pantalla. */
export const PUSH_AT = 1.7, PUSH_S = 0.02, PUSH_MAX = 0.055;
export function flatPush(c: THREE.PerspectiveCamera, target: THREE.Vector3, bt: number, bd: number, most = PUSH_MAX, speed = PUSH_S) {
  const k = 1 + Math.min(most, speed * Math.max(0, bt - 0.12)); if (bd < PUSH_AT || k <= 1) return; c.updateMatrixWorld(); const q = target.clone().project(c), e = c.projectionMatrix.elements;
  e[0] *= k; e[5] *= k; e[8] = k * e[8] + (k - 1) * q.x; e[9] = k * e[9] + (k - 1) * q.y; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
}
export function liveCamera(c: THREE.PerspectiveCamera, target: THREE.Vector3, bt: number, shot: number) {
  const b = Math.max(0, bt), k = Math.min(DRIFT_MAX, DRIFT_IN * b), D = c.position.distanceTo(target); if (!(D > 1.2)) return;
  const back = shot % 3 === 2, z = back ? Math.max(0, 0.05 - k) : k;   // uno de cada tres planos se aleja en vez de acercarse
  const side = (shot % 2 ? -1 : 1) * DRIFT_SIDE * Math.min(3.5, b) * (D / 6);
  c.position.lerp(target, z); c.updateMatrixWorld();
  const right = new THREE.Vector3(1, 0, 0).applyQuaternion(c.quaternion); c.position.addScaledVector(right, side);
  c.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), Math.atan2(side, D * (1 - z))); c.updateMatrixWorld();
}
