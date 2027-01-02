import * as THREE from "three";
import { has } from "./upgrades";
import { envelope, hits, seedOf } from "./Natural";
import { TAKE_OUT, takeTimes } from "./Keys";
import { buzzOf, puffyLids, tipsyEye } from "./Tipsy";

type Eyes = {
  x: number; y: number; rx: number; ry: number;
  iris: string; brow: string; thickness: number; dark?: boolean;   // `dark`: antifaz oscuro (Rocco): las líneas van en claro
  roof?: number; glass?: boolean;   // hasta dónde pueden subir las cejas, y si lleva gafas (Tipsy.ts)
  lashes?: boolean;   // pestañas que salen de la esquina de fuera del ojo y se mueven con el párpado (26-12-2026; antes, tres rayitas sueltas entre el ojo y la ceja)
};
type Cue = { pose: string; mood: string; bt: number; fx: number; glance?: string; pauses?: number[]; take?: string; /** lo que dura el plano: la reacción exagerada vuelve a su sitio (Cartoon.takeTimes) */ bd?: number; /** segundos desde que empezó a cambiar de pose (Body.heldPose) */ kx?: number; /** y cuándo cambia, los de alrededor de ahora (Keys.changesNear) */ kb?: number[]; /** en qué cambio de pose va, y si tiene a alguien al lado o solo escucha */ kn?: number; pair?: number; mute?: boolean };

/** Levanta dos casquetes en la misma superficie UV que ya sigue la cabeza.
 * Solo al construirla. La nariz, la boca y los límites de la cara quedan intactos. */
export function faceSurface(eyes: Eyes, radius: number, phi: number, width: number, theta: number, height: number) {
  const active = has("clay_depth");
  const g = new THREE.SphereGeometry(radius, active ? 48 : 24, active ? 40 : 16, phi, width, theta, height);
  // dónde caen los ojos y la boca pintados, en la propia superficie (24-12-2026): ahí van los ojos saltones, los corazones y los dólares
  const at = (u: number, v: number) => { const p = phi + (u / 256) * width, q = theta + (v / 256) * height; return [-radius * Math.cos(p) * Math.sin(q), radius * Math.cos(q), radius * Math.sin(p) * Math.sin(q)]; };
  g.userData.face = { eyes: [at(eyes.x, eyes.y), at(256 - eyes.x, eyes.y)], r: (eyes.ry / 256) * height * radius, mouth: at(128, 200), R: radius };
  if (!active) return g;
  const { position, uv } = g.attributes;
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i) * 256, v = (1 - uv.getY(i)) * 256;
    const dx = (Math.min(u, 256 - u) - eyes.x) / (eyes.rx + 9);
    const dy = (v - eyes.y) / (eyes.ry + 8);
    const falloff = 1 - dx * dx - dy * dy;
    if (falloff <= 0) continue;
    const k = 1 + 0.022 * falloff ** 2 / radius;
    position.setXYZ(i, position.getX(i) * k, position.getY(i) * k, position.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
}

function ease(t: number) {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
}

/** Actitud (Luis, 18-12-2026: «que tengan cara de enfadado, de estar contentos, expresiones faciales»): cada `mood` cambia párpados,
 *  mirada y cejas de forma clara, leíble en el móvil. Ver MOODS en Faces.ts. */
const APERTURE: Record<string, number> = { grin: 1.05, fake: 1.12, pain: 0.86, angry: 0.6, smug: 0.7, evil: 0.5, bored: 0.42, stoned: 0.58, sad: 0.8, cry: 0.7, love: 1, disgust: 0.75 };
const LOOK_Y: Record<string, number> = { stoned: 3, sad: 5, cry: 4, bored: 4, confused: -6, evil: 2 };
/** Cejas por actitud: arch > 0 = la parte interior sube (pena, miedo); < 0 = ceño (enfado). raise mueve las dos; side solo la del lado 1. */
const BROW: Record<string, { arch: number; raise: number; side?: number; flat?: boolean }> = {
  grin: { arch: -9, raise: 7, side: 6 }, fake: { arch: 12, raise: 9 }, pain: { arch: 13, raise: 1, side: -7 }, angry: { arch: -15, raise: -5, flat: true }, evil: { arch: -13, raise: -2, flat: true }, sad: { arch: 12, raise: 2 }, cry: { arch: 14, raise: 3 },
  scared: { arch: 9, raise: 0 }, shock: { arch: 7, raise: 4 }, happy: { arch: 0, raise: 5 }, love: { arch: 4, raise: 6 }, smug: { arch: 0, raise: 0, side: 8 },
  confused: { arch: 0, raise: 0, side: 12 }, disgust: { arch: -8, raise: -4, side: 10 }, bored: { arch: 0, raise: -5, flat: true },
  stoned: { arch: 3, raise: 7, side: -6 },   // fumado: cejas subidas y desparejas, cara de no enterarse
};
function heart(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  c.fillStyle = color; c.beginPath(); c.moveTo(x, y + r * 0.9);
  c.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.7, y - r * 1.3, x, y - r * 0.45);
  c.bezierCurveTo(x + r * 0.7, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r * 0.9); c.fill();
}

const hash = (n: number) => { const x = Math.sin(n * 78.233 + 12.9898) * 43758.5453; return x - Math.floor(x); };
/** Cierre del párpado (0 abierto … 1 cerrado) en el segundo t. Intervalos deterministas de 0,5–2,3 s, distintos por personaje (seed). `taken`: segundos en los que ya parpadea por otra cosa
 *  (el final de una frase); uno al azar a menos de medio segundo de esos se salta: dos seguidos eran un tic (26-12-2026). */
export function blinkAt(t: number, seed = 0, taken?: number[]) {
  let s = 0.3 + 0.9 * hash(seed * 7.1);
  for (let k = 0; s <= t && k < 2000; k++) {
    const f = Math.floor((t - s) * 30);   // fotograma dentro del parpadeo (a 30 por segundo)
    if (f >= 0 && f < 4 && !taken?.some((q) => Math.abs(q - s) < 0.55)) return f === 0 || f === 3 ? 0.5 : 1;
    s += 0.5 + 1.8 * hash(k + seed * 13.7);
  }
  return 0;
}

/** Cejas que acompañan al gesto (20-12-2026, Luis: «naturalidad»): antes subían y bajaban con cada sílaba; ahora se levantan en los
 *  mismos golpes de énfasis que los brazos (`Natural.hits`, misma semilla), a veces una más que la otra, y descansan en las pausas. */
export function browAccent(p: Cue, t: number, speech: number, side: number) {
  if (speech < 0.02) return 0;
  const seed = seedOf(p.fx, t - p.bt); let v = 0;
  for (const h of hits(p.bt, seed)) {
    if (h.kind === 5) continue;   // el gesto «quieto» tampoco mueve las cejas
    const lop = hash(h.at * 7.7 + seed) < 0.35 ? (side === (hash(h.at + seed) < 0.5 ? -1 : 1) ? 1.5 : 0.45) : 1;
    v = Math.max(v, envelope((p.bt - h.at) / h.dur) * h.amp * 6 * lop);
  }
  return Math.min(1, speech * 3) * v;
}
/** Mirada viva (20-12-2026, Luis: «naturalidad»): los ojos no se quedan clavados. Pequeños saltos de mirada cada 0,5–1,6 s (±2,5 px) y,
 *  cada pocos segundos, una mirada breve a un lado o hacia arriba (0,35–0,6 s), como quien piensa lo que va a decir. Sin estado. */
export function saccade(bt: number, seed = 0): { x: number; y: number } {
  let s = 0.6 + 0.5 * hash(seed * 3.3 + 1), x = 0, y = 0;
  for (let k = 0; s <= bt && k < 400; k++) {
    const away = hash(k * 1.7 + seed * 5.9) < 0.16, dur = away ? 0.35 + 0.25 * hash(k + seed * 2.1) : 0;
    if (away) { if (bt < s + dur) { const up = hash(k * 2.3 + seed) < 0.4; return { x: up ? 2 : (hash(k * 4.1 + seed) < 0.5 ? -6 : 6), y: up ? -4 : 0.5 }; } }
    else { x = (hash(k * 3.1 + seed * 7.3) - 0.5) * 5; y = (hash(k * 5.7 + seed * 1.9) - 0.5) * 3; }
    s += dur + 0.5 + 1.1 * hash(k * 9.1 + seed * 13.3);
  }
  return { x, y };
}
/** Dormido (24-12-2026): con las zetas y tumbado, los ojos se quedaban abiertos de par en par. Lo pone Toon3D justo antes de su pose. */
let ASLEEP: boolean | number = false;
/** `2` = ya estaba dormido al entrar el plano: los ojos, cerrados desde el primer fotograma (28-12-2026: el padre los abría en cada corte). */
export const setAsleep = (v: boolean | number) => { ASLEEP = v; };
export const isAsleep = () => ASLEEP;
/** La cara se ha girado hacia el público `a` radianes menos de lo que mira el cuerpo (Cheat.ts): las pupilas se van a ese lado, que es donde está el otro. */
let SIDE = 0, TALL = 0, LID = 0;
export const sideLook = (a: number, up = 0, lid = 0) => { SIDE = a; TALL = up; LID = lid; };
/** Los ojos se anticipan al brazo y vuelven al público. Sin estado entre fotogramas. */
export function gaze({ pose, mood, bt, fx }: Cue, t: number) {
  if (ASLEEP) return { x: 0, y: 2, aperture: ASLEEP === 2 ? 0 : 1 - ease((bt - 0.55) / 0.35), iris: 14, lift: 0 };
  const fear = mood === "scared" || mood === "shock";
  const point = pose === "point" || pose === "wave";
  const think = pose === "think";
  const target = point ? 9 : think ? -7 : pose === "look" || mood === "scared" ? (fx <= 0.5 ? 8 : -8) : 0;
  const glance = ease((bt + 0.04) / 0.12) * (1 - ease((bt - 0.51) / 0.11));
  // Cierre rápido y reapertura más suave. Proteger tanto la portada como la reacción al corte.
  // Parpadeo como en los Shorts de dibujos virales (estudio de 20 vídeos, claude-shorts-skills, 18-12-2026): cada 0,5–2,3 s,
  // 4 fotogramas (medio, cerrado, cerrado, medio). Nunca en el primer segundo del plano (portada y reacción al corte).
  // 20-12-2026 (Luis: «naturalidad»): además, un parpadeo justo al acabar cada frase, como hace la gente en las pausas (gestures.py)
  const ps = (arguments[0] as Cue).pauses;
  const kb = (arguments[0] as Cue).kb, busyAt = (s: number, w: number) => !!kb?.some((q) => Math.abs(q - s) < w);   // ya parpadea al cambiar de postura: dos seguidos son un tic
  const atPause = ps?.some((s) => { const f = Math.floor((bt - s - 0.05) * 30); return f >= 0 && f < 4 && !busyAt(s + 0.05, 0.42); }) ? 1 : 0;
  const kx = (arguments[0] as Cue).kx, flick = kx !== undefined && kx > -0.02 && kx < 0.1 ? 1 : 0;   // al cambiar de pose, parpadea (27-12-2026): es lo que hace cualquiera al mover la cabeza, y en un dibujo tapa el fotograma de en medio
  const blink = mood === "grin" || mood === "pain" ? 0 /* el que te clava la mirada no parpadea, y el que se aguanta el dolor ya tiene un ojo cerrado (2-1-2027) */ : Math.max(Math.max(blinkAt(t, fx, ps || kb ? [...(ps ?? []).map((s) => s + 0.05 + t - bt), ...(kb ?? []).map((s) => s + t - bt)] : undefined), atPause) * ease((bt - 1.0) / 0.06), flick);
  const reaction = 1 - ease(bt / 0.34);
  const sc = fear || point || think ? { x: 0, y: 0 } : saccade(bt, fx * 97), sk = ease((bt - 0.6) / 0.1);   // nunca en el primer medio segundo
  // Mirada viva (19-12-2026): el motor le dice a dónde mirar (al otro personaje, a lo que cae, a cámara en el remate)
  const g = (arguments[0] as Cue).glance;
  if (g && !point && !think) {
    const gx = g === "left" ? -9 : g === "right" ? 9 : 0, gy = g === "up" ? -8 : g === "down" ? 6 : 0;
    const k = ease((bt - 0.12) / 0.14);
    return { x: gx * k + (mood === "confused" ? 5 : 0) + 0.5 * sc.x * sk, y: 1 + gy * k + (LOOK_Y[mood] ?? 0) + 0.5 * sc.y * sk, aperture: (1 - blink) * (APERTURE[mood] ?? 1) * (g === "up" ? 1.12 : 1),
      iris: fear ? 11.6 - 2.2 * reaction : 14, lift: fear ? 5 + 4 * reaction : 3 * reaction };
  }
  return {
    x: target * glance + (mood === "confused" ? 5 : 0) + sc.x * sk, y: 1 - (think ? 7 : point ? 5 : 0) * glance + (LOOK_Y[mood] ?? 0) + sc.y * sk,
    aperture: (1 - blink) * (APERTURE[mood] ?? 1),
    iris: fear ? 11.6 - 2.2 * reaction : 14,
    lift: fear ? 5 + 4 * reaction : 3 * reaction,
  };
}

/** LA MIRADA AL PÚBLICO (27-12-2026): con alguien al lado le miraba a él todo el plano, y lo que cuenta te lo cuenta a ti. Como en una comedia de dibujos: en una palabra fuerte se vuelve hacia la cámara y en la
 *  siguiente, otra vez hacia el otro (el parpadeo del cambio tapa el salto). Solo el que habla; devuelve cuánto queda de la mirada de lado. */
export const usLook = (p: Cue): number => (p.kn && p.kn % 2 === 1 && p.pair !== undefined && !p.mute && (p.glance === "left" || p.glance === "right") ? 0.12 : 1);

/** OJOS QUE ACTÚAN (25-12-2026, Luis: «que parezca una serie de dibujos… hasta el más mínimo detalle»): en una serie los ojos hacen la mitad del gesto —apretados al gritar o al
 *  frotárselos, dos arcos al reírse, cerrados al besar, un guiño con el pulgar— y aquí seguían abiertos como platos hicieran lo que hicieran las manos.
 *  `shut`: 0 abiertos · 1 apretados (> <) · 2 de risa o de gusto (^ ^) · 3 cerrados en calma. `only`: un solo ojo (guiño). `wide`: de par en par (1 = un tercio más).
 *  Qué hace cada gesto, y cada versión suya, está en Attitudes.ts (`POSE_EYES`). */
export type EyeAct = { shut?: 0 | 1 | 2 | 3; only?: -1 | 1; wide?: number; /** en espiral, dando vueltas: el que acaba de darse el golpe (28-12-2026) */ swirl?: boolean };
let ACT: (p: Cue, t: number) => EyeAct | null = () => null;
export const setEyeAct = (f: typeof ACT) => { ACT = f; };

/** Tres pestañas en abanico en la esquina de fuera, con su curva. Con el ojo cerrado, hacia abajo desde la punta del arco. */
function lashFan(c: CanvasRenderingContext2D, rx: number, ry: number, side: number, y0 = 0) {
  c.save(); c.strokeStyle = "#191722"; c.lineWidth = 5; c.lineCap = "round";
  for (let j = 0; j < 3; j++) { c.beginPath();
    if (ry > 3) { const a = 0.32 + 0.4 * j, x = side * rx * Math.cos(a), y = -ry * Math.sin(a), L = 13 - 1.5 * j; c.moveTo(x, y); c.quadraticCurveTo(x + side * L * 0.75, y - L * 0.12 * (1 + j), x + side * L * (0.98 - 0.26 * j), y - L * (0.42 + 0.3 * j)); }
    else { const x = side * rx * (0.96 - 0.3 * j), y = y0 + 3 * j; c.moveTo(x, y); c.lineTo(x + side * (7 - 2 * j), y + 9); }
    c.stroke(); }
  c.restore();
}
/** La ceja, con su línea de tinta como la barba, el bigote y el pelo (26-12-2026, nivel de estudio): era lo único de la cara sin contorno y parecía pegada encima. */
function browStroke(c: CanvasRenderingContext2D, eyes: Eyes, k = 1) {
  if (has("clean_frame")) { c.strokeStyle = eyes.dark ? "#2a2430" : "#191722"; c.lineWidth = eyes.thickness * k + 6; c.stroke(); }
  c.strokeStyle = eyes.brow; c.lineWidth = eyes.thickness * k; c.stroke();
}

/** El tic del que sonríe por no matarte: dos o tres temblores seguidos, descansa y vuelve. */
const tic = (t: number) => { const u = (t * 0.95) % 1; return u < 0.5 ? Math.max(0, Math.sin(t * 52)) * Math.sin((u / 0.5) * Math.PI) : 0; };

/** Textura sobre el relieve. El recorte del párpado conserva redondos iris y reflejos al cerrar. */
export function drawEyes(c: CanvasRenderingContext2D, eyes: Eyes, p: Cue, t: number, speech: number) {
  const { mood } = p, bz = ASLEEP ? undefined : buzzOf(p as never), { x: x0, y: y0, aperture: a0, iris, lift } = gaze(p, t), aperture = a0 * (1 - LID), y = TALL ? Math.max(-9, Math.min(8, y0 - 15 * TALL)) : y0, toUs = usLook(p), x = (SIDE ? Math.max(-11, Math.min(11, x0 + 17 * SIDE)) : x0) * toUs;
  const fear = mood === "scared" || mood === "shock";
  const pop = fear && has("cartoon_face") ? 1 + 0.14 * Math.max(0, Math.sin(t * 13)) : 1;
  const act = has("cel_look") && !ASLEEP ? ACT(p, t) : null, wide = act?.wide ?? 0;
  const tk = p.take && TAKE_OUT.has(p.take) ? takeTimes(p.bt, p.bd, p.take) : null, took = tk && (!has("clean_frame") || tk.out > 0.04) ? p.take : undefined;   // `took`: lo que tiene fuera de la cara ahora mismo (Keys.takeTimes)
  const rx = (eyes.rx + (mood === "shock" ? 4 : mood === "stoned" ? 3 : 0)) * (1 + 0.14 * wide);
  const ry = (eyes.ry + (mood === "shock" ? 6 : 0)) * aperture * (1 + 0.3 * wide);
  const oval = (cx: number, cy: number, w: number, h: number, color: string) => {
    c.fillStyle = color; c.beginPath(); c.ellipse(cx, cy, w, h, 0, 0, Math.PI * 2); c.fill();
  };
  for (const side of [-1, 1]) {
    c.save();
    c.translate(side < 0 ? eyes.x : 256 - eyes.x, eyes.y);
    c.scale(pop, pop);
    c.lineCap = "round"; c.strokeStyle = "#191722"; c.lineWidth = 6;
    // Ojos saltones (Luis, 22-12-2026: «se separan los ojos del cuerpo, pero debajo sigue teniendo ojos y queda raro»): mientras los
    // ojos de `take: eyes_pop` están fuera, en la cara quedan las cuencas vacías, no un segundo par de ojos mirando.
    const shut = p.pose === "ears" && p.bt > 0.1 || (mood === "pain" && side === 1 && !bz) /* se aguanta el dolor: un ojo apretado */ || tk?.shut ? 1 : took === "eyes_pop" || took === "money_eyes" || took === "heart_eyes" || act?.only && act.only !== side ? 0 : act?.shut ?? 0;
    if (shut && bz) puffyLids(c, eyes, bz);
    if (shut >= 2) {   // de risa o de gusto, hacia arriba; en calma, hacia abajo
      const u = shut === 2 ? 1 : -1, y0 = eyes.ry * (u > 0 ? 0.3 : 0.02); c.lineWidth = 9; c.strokeStyle = eyes.dark ? "#f7f3ea" : "#191722"; c.beginPath(); c.moveTo(-rx * 0.86, y0); c.quadraticCurveTo(0, y0 - u * eyes.ry * (u > 0 ? 1.15 : 0.72), rx * 0.86, y0); c.stroke(); if (eyes.lashes) lashFan(c, rx * 0.9, 0, side, y0);
      c.beginPath(); if (mood === "sad" || mood === "cry" || mood === "scared") { c.moveTo(-20, -eyes.ry - 8 + side * 7); c.quadraticCurveTo(0, -eyes.ry - 16, 20, -eyes.ry - 8 - side * 7); } else { c.moveTo(-20, -eyes.ry - 11); c.quadraticCurveTo(0, -eyes.ry - 23, 20, -eyes.ry - 11); } browStroke(c, eyes);
      c.restore(); continue; }
    if (shut === 1) {   // «IT'S LOUD»: ojos apretados, > <
      c.lineWidth = 10; c.strokeStyle = eyes.dark ? "#f7f3ea" : "#191722"; c.lineJoin = "round"; c.beginPath(); c.moveTo(side * rx * 0.72, -eyes.ry * 0.46); c.lineTo(-side * rx * 0.62, eyes.ry * 0.08); c.lineTo(side * rx * 0.72, eyes.ry * 0.56); c.stroke(); c.restore(); continue; }
    if (act?.swirl) {   // ve las estrellas: la espiral de los dibujos de toda la vida, cada ojo hacia su lado
      const R = Math.min(rx, eyes.ry) * 1.02; oval(0, 0, rx * 1.02, eyes.ry * 1.02, "#f7f3ea"); c.stroke(); c.save(); c.rotate(side * t * 7); c.lineWidth = 5.5; c.lineJoin = "round"; c.beginPath(); for (let i = 0; i <= 44; i++) { const u = i / 44, a = u * Math.PI * 4.4; c.lineTo(Math.cos(a) * R * 0.84 * u, Math.sin(a) * R * 0.84 * u); } c.stroke(); c.restore();
      c.beginPath(); c.moveTo(-20, -eyes.ry - 9 + side * 5); c.quadraticCurveTo(0, -eyes.ry - 18, 20, -eyes.ry - 9 - side * 5); browStroke(c, eyes); c.restore(); continue; }
    if (took === "eyes_pop") { oval(0, 0, rx * 0.92, (eyes.ry + 4) * 0.92, "#3a2230"); c.stroke(); c.restore(); continue; }
    if (took === "money_eyes" || took === "heart_eyes") { oval(0, 0, rx, ry, "#f7f3ea"); c.stroke(); c.restore(); continue; }   // debajo del dólar o del corazón, solo el blanco del ojo
    if (bz) { tipsyEye(c, eyes, p, t, side, bz, [x, y - (LOOK_Y[mood] ?? 0)], browAccent(p, t, speech, side), (k) => browStroke(c, eyes, k), (r, y1) => lashFan(c, rx, r, side, y1)); c.restore(); continue; }   // fumado, borracho o de resaca (Tipsy.ts)
    const ryS = mood === "disgust" && side === 1 ? ry * 0.45 : mood === "grin" && side === 1 ? ry * (1 - 0.42 * tic(t)) /* el tic: sonríe y le tiembla un párpado */ : ry;   // asco: un ojo entornado
    if (eyes.lashes) lashFan(c, rx, ryS, side);
    if (ryS > 3) {
      c.save();
      oval(0, 0, rx, ryS, "#c4ccdd"); c.stroke(); c.clip();
      const st = mood === "stoned";
      // Fumado (Luis, 22-12-2026): el blanco del ojo ROJÍSIMO, con venas, y pupilas enormes mirando cada una a su aire
      oval(0, ryS * 0.12, rx - 2, ryS * 0.91, st ? "#ff1a1a" : "#fffdfa");
      if (st) {
        c.save(); c.strokeStyle = "#a8001a"; c.lineWidth = 2.2;
        for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2 + side, r0 = rx * 0.95;
          c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * ryS); c.quadraticCurveTo(Math.cos(a + 0.3) * r0 * 0.6, Math.sin(a + 0.3) * ryS * 0.6, Math.cos(a) * r0 * 0.38, Math.sin(a) * ryS * 0.38); c.stroke(); }
        c.restore();
      }
      const u = x - side * 1.8 + (st ? side * (6 + 3 * Math.sin(t * 0.9 + side)) : 0);
      if (mood === "love") {   // enamorado: corazones que laten en lugar de pupilas
        const b = 1 + 0.12 * Math.max(0, Math.sin(t * 9));
        heart(c, u, y, iris * 1.05 * b, "#e8304a"); oval(u - 4, y - 5, 3.2, 3.2, "#ffffff");
      } else {
        const ir = mood === "grin" || mood === "fake" ? iris * 0.66 : mood === "pain" ? iris * 0.8 : mood === "evil" ? iris * 0.72 : mood === "angry" ? iris * 0.85 : mood === "stoned" ? iris * 0.62 : iris;   // fumado: pupila pequeña para que se vea mucho rojo
        oval(u, y, ir, ir, "#181822");
        oval(u, y + 1, ir - 2, ir - 2, eyes.iris);
        oval(u, y - 1, ir * 0.63, ir * 0.67, "#100f1a");
        // Una luz principal y un pequeño rebote, en el mismo lado de las dos córneas.
        oval(u * 0.78 - 4, y * 0.8 - 5, 4.3, 4.3, "#ffffff");
        oval(u + 4, y + 5, 1.8, 1.8, "#cfebff");
      }
      c.restore();
      if (mood === "happy" || mood === "love" || mood === "grin" || mood === "fake") {   // mejillas que suben: párpado inferior curvado
        c.beginPath(); c.moveTo(-rx * 0.9, ryS * 0.55); c.quadraticCurveTo(0, ryS * 0.05, rx * 0.9, ryS * 0.55); c.stroke();
      }
      if (mood === "bored" || mood === "evil" || mood === "angry") {   // párpado superior recto y pesado
        c.beginPath(); c.moveTo(-rx - 2, -ryS * 0.55); c.lineTo(rx + 2, -ryS * 0.55 + (mood === "bored" ? 0 : side * 5)); c.stroke();
      }
      if (mood === "stoned") {   // párpados caídos hacia fuera y ojeras rojas por debajo
        c.beginPath(); c.moveTo(-rx - 3, -ryS * 0.5 + side * 4); c.lineTo(rx + 3, -ryS * 0.5 - side * 4); c.stroke();
        c.save(); c.strokeStyle = "#ff2a4a"; c.lineWidth = 7; c.beginPath(); c.moveTo(-rx * 0.85, ryS + 5); c.quadraticCurveTo(0, ryS + 11, rx * 0.85, ryS + 5); c.stroke(); c.restore();
      }
    } else {
      c.beginPath(); c.moveTo(-rx, 0); c.quadraticCurveTo(0, 6, rx, 0); c.stroke();
    }
    const B = BROW[mood] ?? { arch: 0, raise: 0 };
    const arch = B.arch, up = B.raise + (side === 1 ? B.side ?? 0 : mood === "confused" ? -5 : 0);
    const browY = -eyes.ry - 6 - lift - speech * 1.2 - browAccent(p, t, speech, side) - up + (mood === "angry" || mood === "evil" ? 3 : 0);
    c.beginPath(); c.moveTo(-20, browY - side * arch);
    c.quadraticCurveTo(0, browY - (B.flat ? 2 : 10), 20, browY + side * arch); browStroke(c, eyes, mood === "angry" ? 1.25 : 1);
    c.restore();
  }
}
