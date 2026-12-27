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
import { RUN_K, WALK_K } from "./Gait";
import { attitudeBody, attitudeHands, freeHand, variantOf } from "./Attitudes";
import { arrive, asideKeys, LEAD, LIVE, poseKeys } from "./Keys";
import { CLAP_W, HANDS, WHOLE, armShot, blendArm, chinUp, donHat, duo, enter, holdDoor, holdOne, laughFold, stretchArm, LIE, LYING, inBed } from "./Gestures";

type LegP = { hip: THREE.Object3D; knee: THREE.Object3D };
type ArmP = { sh?: THREE.Object3D; el: THREE.Object3D };
export type BodyParts = { body: THREE.Object3D; torso: THREE.Object3D; head: THREE.Object3D; L: LegP; R: LegP; LA?: ArmP; RA?: ArmP; open?: number; inLeft?: boolean; big?: boolean };
type P = { nth?: number; vs?: number; mute?: boolean; rocco?: boolean; pose: string; pair?: number; knock?: number; bt: number; fx?: number; from?: string; mood?: string; dist?: number; gait?: string; prop?: string; holds?: boolean };

/** Poses que ya mueven todo el cuerpo o no están de pie: aquí no se toca nada. */
export const OWN_BODY = new Set(["walk", "run", "jump", "fall", "dance", "lie", "hang", "sneak", "hide", "clench", "spin", "panic", "kneel", "touch", "stand_up"]);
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
export function stride(p: P, t: number, q: BodyParts, mood: string) {
  const run = p.pose === "run", c = p.dist !== undefined ? p.dist * (run ? RUN_K : WALK_K) + 0.9 : run ? t * 11 + 0.9 : t * 8.5, s = Math.sin(c), up = Math.abs(Math.cos(c));   // up = 1 al pisar
  const { torso, head, LA, RA } = q, who = Math.round((p.fx ?? 0.5) * 97), n = noise(t * 0.9, who + 5);
  if (p.gait === "waddle") return;
  const busy = BOTH_HANDS.has(p.prop ?? ""), arm = (A: ArmP | undefined, x: number, z: number, e: number, ez = 0) => { if (A?.sh && !busy) { A.sh.rotation.set(x, 0, z); A.el.rotation.set(e, 0, ez); } };
  const hx = head.rotation.x, lean = (x: number, look = 0.85) => { torso.rotation.x = x; head.rotation.x = hx - look * x; };   // la cabeza compensa: la visera tapaba los ojos en media carrera
  const w = Math.min(1, Math.max(0, p.bt / 0.18));   // en el arranque, del gesto normal al del ánimo
  if (run) {
    lean(0.24 + 0.05 * up); torso.rotation.y = 0.24 * s; torso.rotation.z = 0.04 * Math.cos(c); head.rotation.y -= 0.16 * s; head.rotation.z += 0.03 * Math.cos(c);
    const pump = (A: ArmP | undefined, d: number, sd: number) => arm(A, 0.12 - 1.15 * d, sd * (0.16 + 0.1 * Math.max(0, -d)), -1.45 - 0.35 * d, -sd * 0.25 * Math.max(0, d));
    if (mood === "scared" || mood === "shock") {   // huye con los brazos en alto, echado hacia atrás y mirando por encima del hombro
      lean(-0.06 + 0.04 * up, 0.4); torso.rotation.y = 0.12 * s;
      const fl = (sd: number, f: number) => [-3.05 + 0.42 * Math.sin(c + f), sd * (0.72 + 0.2 * Math.sin(c * 1.5 + f))] as const;
      const [lx, lz] = fl(-1, 0), [rx, rz] = fl(1, 2.6); arm(LA, lx * w, lz, -0.35 - 0.3 * Math.max(0, Math.sin(c + 1)), 0); arm(RA, rx * w, rz, -0.35 - 0.3 * Math.max(0, Math.sin(c + 3.6)), 0);
      const back = Math.max(0, noise(t * 0.8, who + 31)); head.rotation.y -= 0.55 * smooth(back * 2.2) * Math.sign(q.body.rotation.y || 1);
    } else if (mood === "stoned") {   // los brazos hacia atrás, el tronco delante y la cabeza flotando
      lean(0.5 + 0.03 * up, 0.95); torso.rotation.y = 0.07 * s; torso.rotation.z = 0.07 * Math.sin(t * 2.1);
      arm(LA, 0.95 * w + 0.07 * s, -0.2, -0.12, 0); arm(RA, 0.95 * w - 0.07 * s, 0.2, -0.12, 0); head.rotation.z += 0.12 * Math.sin(t * 2.1 - 0.7);
    } else if (mood === "happy" || mood === "love") {   // a saltos, con los brazos abiertos
      lean(0.1 + 0.05 * up); torso.rotation.z = 0.1 * Math.cos(c); const sw = (d: number, sd: number) => [-0.25 - 1.15 * d, sd * (0.62 + 0.2 * up), -0.75 - 0.3 * d] as const;
      const l = sw(s, -1), r = sw(-s, 1); arm(LA, l[0], l[1], l[2]); arm(RA, r[0], r[1], r[2]); head.rotation.z -= 0.09 * Math.cos(c);
    } else if (mood === "smug") {   // trote de presumido: pecho fuera, codos pegados, barbilla alta y saludo al público
      lean(-0.1 + 0.03 * up, 0.2); arm(LA, 0.25 - 0.55 * s, -0.12, -1.75, 0.2); const hi = smooth((((t + who) % 3.4) - 0.5) / 0.25) * smooth((2.1 - ((t + who) % 3.4)) / 0.25);
      arm(RA, (0.25 + 0.55 * s) * (1 - hi) - 0.5 * hi, 0.12 + 1.5 * hi, -1.75 * (1 - hi), hi * (1.7 + 0.35 * Math.sin(t * 11)));
    } else if (mood === "sad" || mood === "cry") {   // sin fuerzas: tronco vencido y brazos que cuelgan y se balancean
      lean(0.38, 0.35); arm(LA, -0.5 - 0.35 * Math.sin(c - 0.6), -0.1, -0.25); arm(RA, -0.5 + 0.35 * Math.sin(c - 0.6), 0.1, -0.25); head.rotation.z += 0.1 * Math.sin(c - 0.8);
    } else { pump(LA, s, -1); pump(RA, -s, 1); if (mood === "angry") lean(0.36 + 0.05 * up, 0.75); }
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
  const root = q.body.parent; if (root) { root.userData.steady = undefined; root.userData.bigDuo = false; }
  for (const A of [q.LA, q.RA]) A?.el.children.forEach((c) => { if (c.userData.pin) c.userData.pin = undefined; });   // manos sueltas otra vez: quien las fije a algo (Hold2, Rides) lo hace después
  stretchArm(q.LA, 1); stretchArm(q.RA, 1); if (root) { root.userData.arms = [q.LA, q.RA]; root.userData.legs = [q.L, q.R]; }
  if (root) root.userData.regrip = undefined;
  if (root && has("cel_look") && HOPS[ps] !== undefined) root.userData.steady = { q, lift: HOPS[ps] };
  if (ps === "walk" || ps === "run") return stride(p, t, q, mood);
  const H = { p: p.holds && !p.prop ? { ...p, prop: "door" } : p, q, t, bt: Math.max(0, p.bt), e: enter(p.bt), mood, who: Math.round((p.fx ?? 0.5) * 97), open: q.open ?? 0 };
  if (LIE.bed && !LYING.has(ps)) { inBed(H, ps); HANDS[ps]?.(H); return; }   // metido en la cama: el cuerpo tapado y el gesto, de cintura para arriba
  const vr = variantOf(H, ps);   // otra manera de hacer el mismo gesto (Attitudes.ts)
  if (vr?.whole) { vr.whole(H); chinUp(q, ps); return; }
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
  if (mood === "stoned") {   // flota: círculo lento de caderas, y tronco y cabeza que van llegando tarde
    dx += 0.055 * Math.sin(t * 1.25); torso.rotation.z += 0.075 * Math.sin(t * 1.25 - 0.55); head.rotation.z += 0.07 * Math.sin(t * 1.25 - 1.3); dy += 0.018 * (1 + Math.sin(t * 2.5)); }
  else if (mood === "happy" || mood === "love") dy += 0.03 * Math.abs(Math.sin(t * 4.6));
  else if (mood === "angry") { torso.rotation.x += 0.03 + 0.03 * Math.sin(t * 5.2); torso.scale.y *= 1 + 0.018 * Math.sin(t * 5.2); }   // resopla
  else if (mood === "sad" || mood === "cry") { dy += 0.03; torso.rotation.x += 0.05; const sob = Math.max(0, noise(t * 1.1, who + 3)); torso.position.y += 0.014 * sob * Math.sin(t * 24); head.rotation.x += 0.03 * sob * Math.sin(t * 24 - 0.8); }
  else if (mood === "scared") { dy += 0.035; torso.rotation.z += 0.012 * Math.sin(t * 47); }

  // 6) detalles de cada gesto que se quedaban en una foto
  if (ps === "point" && !vr) { const u = (bt % 1.25) / 1.25, jab = bt > 0.4 ? strongBeat(bt, seedOf(p.fx, t - p.bt)) ?? bell(u, 0, 0.3) : 0; torso.rotation.y += (r[2] > r[0] ? -1 : 1) * 0.12 * jab; torso.rotation.x += 0.09 * jab; dy += 0.04 * jab; const right = r[2] > r[0], A = right ? q.RA : q.LA; if (A) A.el.rotation.z += (right ? 1 : -1) * 0.6 * jab; }   // insiste con el dedo: recoge el brazo y lo vuelve a estirar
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
  const quiet = !D && !sit && (ps === "stand" || ps === "talk" || (ps === "open_door" && !!p.holds)),   /* ya la tiene abierta: espera, y se le nota */ mv = vr ? vr.body?.(H) : quiet ? attitudeBody(H) : null;
  if (mv) { dx += mv.dx ?? 0; dy += mv.dy ?? 0; }
  if (!sit) plant(q, dx, dy, tap, flat);
  if (mv?.bend) { const lg = (mv.side ?? 1) > 0 ? q.L : q.R, sg = (mv.side ?? 1) > 0 ? -1 : 1, b = mv.bend; lg.hip.rotation.x -= 0.55 * b; lg.knee.rotation.x += 1.1 * b; lg.hip.rotation.z += sg * 0.24 * b; lg.hip.rotation.y += sg * 1.1 * b; flat?.(lg.knee, -(lg.hip.rotation.x + lg.knee.rotation.x), lg.hip.position.y + lg.knee.position.y); }   // la pierna que no carga: rodilla floja y la punta hacia fuera
  chinUp(q, ps); head.userData.quick = 0; if (D) D.hands(); else if (vr) vr.hands?.(H); else { HANDS[ps]?.(H); if (!sit) freeHand(H, ps); } holdOne(H, ps); if (quiet) attitudeHands(H, ps); donHat(H);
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
/** Gestos con las manos en la cara o en la cabeza (en Gestures.HANDS se colocan respecto a la cabeza). */
export const ON_FACE = new Set(["facepalm", "cover", "scream", "look", "salute", "think"]);

/** Articulaciones de un personaje: los grupos (no las mallas ni los objetos que lleva en la mano, que tienen su propia lógica). */
function joints(root: THREE.Object3D): THREE.Object3D[] {
  const out: THREE.Object3D[] = [];
  const walk = (o: THREE.Object3D) => { for (const c of o.children) { if (c.userData.propName || c.userData.upright) continue; if (!(c as THREE.Mesh).isMesh && c.children.length) { out.push(c); walk(c); } } };
  walk(root); return out;
}
export const BLEND_S = 0.26, BLEND_FAR = 0.15;   // los giros grandes de una articulación tardan hasta BLEND_FAR más: del abrazo a los brazos en alto daba un latigazo (0,95 m en un fotograma)
const NO_BLEND = new Set(["walk", "run"]);
/** De un gesto al siguiente sin tirones: durante BLEND_S se calcula también el gesto anterior tal como iba y se pasa de uno a otro. */
/** Dos nombres para lo mismo: con `phone` salía una tablilla negra escondida en el puño. */
const SAME_PROP: Record<string, string> = { phone: "smartphone", mobile: "smartphone", cellphone: "smartphone", beer: "beer_mug", pizza: "pizza_slice", icecream: "ice_cream", cake: "cupcake",
  package: "parcel", box: "parcel", mail: "letter", envelope: "letter", bill: "receipt", fine: "ticket", keys: "car_keys", flowers: "bouquet", computer: "laptop", torch: "flashlight", pan: "frying_pan", shovel: "snow_shovel", tissue: "tissues", bear: "teddy", weights: "dumbbell", coat: "jacket", puffer: "jacket", jumper: "sweater", ugly_sweater: "sweater", timer: "stopwatch", coupons: "coupon", bat: "baseball_bat", club: "golf_club", pills: "pill_bottle", medicine: "pill_bottle", clock: "alarm_clock", piggybank: "piggy_bank",
  pump: "gas_nozzle", extinguisher: "fire_extinguisher", plant: "plant_pot", bulb: "lightbulb", goldfish: "fishbowl", lottery_ticket: "scratch_ticket" };
const AT_EAR = new Set(["phone", "call"]);
type Snap = { q: THREE.Quaternion; p: THREE.Vector3; s: THREE.Vector3 };
/** El gesto sostenido (Keys.ts): el mismo gesto calculado en dos instantes y, encima, un hilo del de ahora. `p.hold` = con cuánta boca se calculan esos instantes (sin él, el gesto de siempre). */
function heldPose<Q extends { bt: number; fx?: number; hold?: number; holdAt?: number; mute?: boolean; aside?: number }, A extends unknown[]>(root: THREE.Object3D, pose: (p: Q, ...a: A) => void) {
  const bones = (): THREE.Object3D[] | null => { const st = root.userData.steady as { q: BodyParts } | undefined; if (!st) return null; const q = st.q, out = [q.body, q.torso, q.head, q.L.hip, q.L.knee, q.R.hip, q.R.knee]; for (const A of [q.LA, q.RA]) if (A?.sh) out.push(A.sh, A.el); return out; };
  const snap = (L: THREE.Object3D[]): Snap[] => L.map((o) => ({ q: o.quaternion.clone(), p: o.position.clone(), s: o.scale.clone() })), T = new THREE.Quaternion();
  return (p: Q, ...a: A) => {
    const seed = Math.round((p.fx ?? 0.5) * 97), K = p.hold === undefined ? null : p.aside !== undefined ? asideKeys(p.bt, p.aside) : poseKeys(p.bt, seed, p.mute, p.holdAt); if (!K) return pose(p, ...a);
    const at = (s: number) => { const b = [...a] as unknown[]; b[0] = (a[0] as number) - (p.bt - s); b[1] = p.hold; pose({ ...p, bt: s }, ...(b as A)); const L = bones(); return L && snap(L); }, A = at(K[0].s), B = K[1] === K[0] ? A : at(K[1].s);
    pose(p, ...a); const L = bones(); if (!A || !B || !L || A.length !== L.length || B.length !== L.length) return; const e = K[1] === K[0] ? 1 : arrive(p.bt - (K[1].at - LEAD));
    L.forEach((o, i) => { const x = A[i], y = B[i]; T.slerpQuaternions(x.q, y.q, e); o.quaternion.copy(T.slerp(o.quaternion, LIVE)); x.p.lerp(y.p, e).lerp(o.position, LIVE); o.position.copy(x.p); x.s.lerp(y.s, e).lerp(o.scale, LIVE); o.scale.copy(x.s); });
  };
}
export function blended<Q extends { pose: string; bt: number; prop?: string; from?: string; fromBt?: number; nth?: number; fromNth?: number; fx?: number; hold?: number; holdFrom?: number; holdAt?: number; mute?: boolean; aside?: number }, A extends unknown[]>(root: THREE.Object3D, live: (p: Q, ...a: A) => void) {
  let js: THREE.Object3D[] | null = null; const pose = heldPose(root, live);
  return (p: Q, ...a: A) => {
    if (p.prop && SAME_PROP[p.prop]) p = { ...p, prop: SAME_PROP[p.prop] };
    if (p.prop && AT_EAR.has(p.pose) && /^phone_(?!light|dead)/.test(p.prop)) p = { ...p, prop: "smartphone" };   // a la oreja no se le ve la pantalla
    if (p.fromBt === undefined || p.from === undefined || p.bt >= BLEND_S + BLEND_FAR || p.bt < 0 || NO_BLEND.has(p.pose) || NO_BLEND.has(p.from)) return pose(p, ...a);
    const s0 = VOICE.start; if (p.holdFrom !== undefined) VOICE.start = VOICE.now - p.fromBt;   // el gesto del que viene, tal como estaba: con los golpes de voz de SU plano
    pose({ ...p, pose: p.from, bt: p.fromBt, nth: p.fromNth ?? p.nth, from: undefined, fromBt: undefined, hold: p.holdFrom, holdAt: undefined }, ...a); VOICE.start = s0;
    const arms = ((root.userData.arms as (ArmP | undefined)[] | undefined) ?? []).filter((A): A is ArmP => !!A?.sh), mine = new Set<THREE.Object3D>(arms.flatMap((A) => [A.sh!, A.el]));
    js ??= joints(root); const body = js.filter((o) => !mine.has(o));
    const was = body.map((o) => ({ q: o.quaternion.clone(), p: o.position.clone(), s: o.scale.clone() })), hands = arms.map((A) => armShot(A));
    pose(p, ...a);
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
